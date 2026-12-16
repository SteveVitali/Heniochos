/**
 * The ledger over a store adapter (SD-057, SD-058; ADR-111, ADR-112, ADR-114; spec §2.5, §2.6, §5.1;
 * R2 §3.3–§3.8, X3 §5.1), implementing `contracts`' `Ledger` seam. `createLedger(config, { store })`
 * checks at start that the store fences its writers, then gives:
 * - `createRun(header)`: the run's header group, committed atomically, and its fenced `RunWriter`;
 * - `append` and `tryAppend`: one atomic commit group, positioned by compare-and-set on the writer's
 *   (fence, expected head) inside the store's transaction, dense and gap-free, or nothing written;
 * - `transact`: one transaction across run, control and recovery streams of the store's one scope;
 * - `describe` and `admit`, the `StoreProfile` that refuses a feature whose capability is absent;
 * - `reader`, the `LedgerReader`, and `onCommit`, wake-ups that carry a head and never a fact;
 * - `verify`: a stream's hash chain recomputed up to its committed head (SD-059; ADR-115);
 * - the run lease (SD-061; ADR-118): `createRun` takes it with the header, `acquire` takes a run over
 *   only under REQ-RUN-331's four conditions, and a writer whose lease is lost refuses every append;
 *   a resume's takeover records the resumer's facts on `ledger.run.resumed` and its unpark first in
 *   the same group (T41; SD-073);
 * - `migrate`: the store's pending schema steps, under the maintenance fence with drain where a step
 *   raises a minimum version (REQ-ARCH-814, REQ-ARCH-920; ADR-119);
 * - the content store (SD-062 to SD-064; ADR-142 to ADR-145): each writer's `content` captures into
 *   the run's erasure scope, and the blobs a group references are committed in the group's own
 *   transaction; `reader.content` and `reader.request` read them back;
 * - the system stream (SD-071; T71): `system()` takes its writer fence, so an earlier holder is
 *   refused `superseded`; only maintenance kinds land there and nowhere else, and ciphertext is deleted
 *   only in the commit of the erasure or redaction record that removes it, after which reads answer
 *   `erased` or `redacted`. A fork's content shares its source's erasure scope.
 * Each draft is validated against its own producer, the producer of its kind's owner (ADR-103), so a
 * mixed group is checked draft by draft. Each record is chained as `sha256(prev ‖ JCS(record))`
 * before the store sees it. Intent kinds are unique per (run, correlation id, kind); a run is a line,
 * closed by its terminal event; committed records are frozen and never rewritten.
 */
import {
  type AmbientDeps,
  type ContentRef,
  type Digest,
  type EventCorrelation,
  type EventEnvelope,
  type EventSeq,
  type EventStream,
  type Head,
  HeniochosError,
  type KindSpec,
  type ProducerRef,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RequestCommitment,
  type Result,
  type RunRef,
  type RunResumedBody,
  type StoreScope,
  type StreamRef,
  type WriterFence,
  abortable,
  ambient,
  callSignal,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import type {
  AppendError,
  AppendReceipt,
  ArtifactRef,
  ContentResult,
  EventDraft,
  FeatureRequirement,
  LeaseHolder,
  LeaseRequest,
  LeasedRun,
  Ledger,
  LedgerReader,
  OperationRef,
  Redactor,
  RunContent,
  RunHeader,
  RunWriter,
  TakeoverRefusal,
} from "@heniochos/contracts/run";
import { validateDraft } from "./append.js";
import {
  type ChainAnchor,
  type ChainRecord,
  type ChainReport,
  chainHash,
  verifyChain,
} from "./chain.js";
import {
  CONTENT_EPOCH,
  type ContentStaging,
  type KeystoreProvider,
  type RunContentWriter,
  contentStaging,
  conversationScope,
  credentialRedactor,
  isArtifactRef,
  readContent,
  rebuildRequest,
  referencedDigests,
} from "./content.js";
import {
  CREATED,
  REFUSED,
  STARTED,
  TERMINAL_KINDS,
  headerGroup,
  headerOrderBreak,
  isSubmission,
  withSubmission,
} from "./header.js";
import { isUuidV7, uuidv7 } from "./ids.js";
import {
  DEFAULT_LEASE_MS,
  type HeldLease,
  LEASE_SCHEMAS,
  type LeaseHost,
  type LeaseTimers,
  holdLease,
  holderDead,
  opaqueHost,
  systemTimers,
} from "./lease.js";
import { type KindRegistry, type Tier, loadKindRegistry } from "./registry.js";
import { copyRefusal, frozenKeys, laneRefusal } from "./guard.js";
import {
  SYSTEM_KINDS,
  type SystemIndex,
  foldSystem,
  removedState,
  scopeKey,
  systemStream,
  systemStreamsOf,
} from "./system.js";
import {
  type LeaseRecord,
  type LeaseWrite,
  type MaintenanceState,
  type StoreAdapter,
  type StoreMigration,
  type StreamWrite,
  emptyHead,
  scopeOf,
  streamKey,
} from "./store.js";

const PART = "ledger";
const LEDGER_PRODUCER: ProducerRef = { part: PART };
/** The default mediation evidence: reported by the producer, its completeness unknown, never assumed mediated. */
const REPORTED = {
  origin: "reported",
  placement: "host",
  coverage: [],
  completeness: "unknown",
  missing: [],
} as unknown as EventEnvelope["evidence"];
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;

export interface LedgerConfig {
  /** How many writers may write this store's runs at once (default 1). More than one needs the store's atomic writer fence (REQ-POS-903). */
  readonly workers?: number;
  readonly tier?: Tier;
  /** An adopter's own `_<owner>.<noun>.<verb>` kinds. */
  readonly extensions?: readonly KindSpec[];
  /** The lease length of the runs this ledger creates or takes over (default 30 s, the local tier's; R3 §5.2). */
  readonly leaseMs?: number;
}
export interface LedgerDeps extends AmbientDeps {
  readonly store: StoreAdapter;
  /** A loaded registry (default: the generated table at `tier`, with `extensions`). */
  readonly registry?: KindRegistry;
  /** The lease renewal timer (default: an unreferenced interval). */
  readonly timers?: LeaseTimers;
  /** This host: the holding process and its probe of other holders (default: one that observes nothing). */
  readonly host?: LeaseHost;
  /** The `Keystore` port captured content is sealed through: one port, or one per erasure scope. Without one, capture is refused. */
  readonly keystore?: KeystoreProvider;
  /** The capture-time redactor (default: the credential-pattern set's, SD-175). */
  readonly redactor?: Redactor;
}
/** Who appends: the producers drafts are attributed to, and the run's conversation, keys and mediation evidence. */
export interface WriterContext {
  /** A draft is appended under its kind owner's producer, else a hand-rolled loop's `_<owner>` producer (ADR-103). */
  readonly producers: readonly ProducerRef[];
  readonly conversation: string;
  readonly correlate?: EventCorrelation;
  readonly evidence?: EventEnvelope["evidence"];
}
export interface LedgerWriter extends RunWriter {
  /** `append`'s outcome as a value: the receipt, or the `AppendError` of a group that wrote nothing. */
  tryAppend(
    group: readonly EventDraft[],
    options?: { readonly signal?: AbortSignal; readonly timeoutMs?: number },
  ): Promise<Result<AppendReceipt, AppendError>>;
  /** The writer's run lease, for the composer to hand to `effects` as the `RunLease` seam. */
  readonly lease: HeldLease;
  /** The run's content writer, at its erasure scope; what it captures is committed with the first append that references it. */
  readonly content: RunContentWriter;
}
/** The system stream's writer (SD-071; R2 §3.3 `system()`): the maintenance facts' one fenced writer. */
export interface SystemWriter {
  readonly stream: StreamRef;
  readonly fence: number;
  /** One group of maintenance kinds at the stream's head; `erase` deletes those blobs in the same commit, beside an erasure or redaction record only. */
  tryAppend(
    group: readonly EventDraft[],
    options?: { readonly erase?: readonly string[] },
  ): Promise<Result<AppendReceipt, AppendError>>;
  /** A content writer at `scope`, whose captures and copies commit with this writer's next append that references them. */
  content(scope: ErasureScopeRef): RunContentWriter;
}
/** The store's applied schema steps, and the maintenance generation they ran under. */
export interface MigrationReport {
  readonly applied: readonly number[];
  readonly generation?: number;
}
/** A migration that applied nothing, or stopped at a step; the maintenance fence is released either way. */
export type MigrationRefusal =
  | { readonly code: "maintenance_fence_required"; readonly step: number }
  | { readonly code: "drain_timeout"; readonly live: number; readonly generation: number }
  | { readonly code: "refused"; readonly error: AppendError; readonly step?: number };
/** One stream's group in a transaction: a run writer's stream, or another stream of the scope at the head the group expects. */
export interface StreamGroup {
  readonly to:
    LedgerWriter | { readonly stream: StreamRef; readonly expected: Head; readonly fence?: number };
  readonly group: readonly EventDraft[];
}
/** A failed transaction: the group that refused (its index) and why. Nothing was written. */
export interface TransactError {
  readonly at: number;
  readonly error: AppendError;
}
export interface LedgerStreamReader extends LedgerReader {
  /** Committed records of any stream of the scope. */
  stream(
    ref: StreamRef,
    options?: { readonly after?: number; readonly until?: number },
  ): EventStream<EventEnvelope>;
  /** The one committed intent of `kind` with `correlationId` in the run. */
  intent(run: RunRef, kind: string, correlationId: string): Promise<EventEnvelope | undefined>;
  /** An artifact's bytes, or the state that stands in for them (`ContentResult`). */
  content(ref: ArtifactRef, options?: { readonly signal?: AbortSignal }): Promise<ContentResult>;
  /** A request body rebuilt from its `request-manifest@1`, byte for byte. */
  request(
    ref: ContentRef,
    options?: { readonly signal?: AbortSignal },
  ): Promise<Result<Uint8Array, Refusal>>;
  /** Every stream of the store. */
  streams(): Promise<readonly StreamRef[]>;
  /** A run's erasure scope: its conversation's, or its parent's or fork source's (REQ-RUN-221, -487). */
  erasureScope(run: RunRef): Promise<ErasureScopeRef>;
}
/** A commit's wake-up: a stream and its new head. It carries no fact; a consumer reads facts from the ledger. */
export interface Wake {
  readonly stream: StreamRef;
  readonly head: Head;
}
/**
 * An open run (no terminal event) and its lease's standing on the store's clock and this host
 * (SD-061; T42): `live` while its holder may still be running; `released` by a clean stop;
 * `holder_dead` when this host observed the holding process gone, the one stop evidence a lease
 * gives; `expired`, which proves nothing about the holder's compute (REQ-PLAT-315).
 */
export interface OpenRun {
  readonly run: RunRef;
  readonly lease: "live" | "released" | "holder_dead" | "expired";
  readonly holder: LeaseHolder;
  readonly expiresAt: string;
}
/** The ledger over a store adapter: `contracts`' `Ledger` seam, with the part's own registry, multi-stream transaction and wake-ups. */
/**
 * The ledger's own run-creation input beside `RunHeader`: the header's envelope causes (T91), and the
 * run's submission when the engine's `runs/start` launched it (T94n.7; ADR-357), which `ledger.run.created`
 * records at revision 2 and the receipt journal rebuilds the start's receipt from.
 */
export interface CreateRunOptions {
  readonly causes?: readonly RecordRef[];
  readonly submission?: { readonly operation: OperationRef; readonly request: RequestCommitment };
  /**
   * The plan's canonical text as UTF-8 (ADR-402; REQ-KRN-207, REQ-RUN-224): committed as the structural
   * blob `header.plan.plan` names, in the header group's own transaction.
   */
  readonly plan?: Uint8Array;
}
export interface RunLedger extends Ledger {
  /** The store's open runs and their lease standing, read with no client and no writer: what a start-up sweep and a listing start from (REQ-PLAT-315, -316). */
  open(): Promise<readonly OpenRun[]>;
  readonly registry: KindRegistry;
  readonly reader: LedgerStreamReader;
  /**
   * Commits the header group (REQ-RUN-202), with the run's task captured and referenced from
   * `ledger.run.created`, and returns the run's writer, at fence 1. `options.causes` is every header
   * draft's envelope cause, each resolved at append like any cause in the scope (T91; SD-161).
   * `options.submission`, of the store's scope, writes `ledger.run.created` at revision 2 (ADR-357).
   * `options.plan`, the bytes `header.plan.plan` names, is committed as that structural blob with the
   * header; bytes it does not name, or no header plan, are refused `plan_artifact_mismatch` (ADR-402).
   */
  createRun(
    header: RunHeader,
    producers: readonly ProducerRef[],
    evidence?: EventEnvelope["evidence"],
    content?: RunContent,
    options?: CreateRunOptions,
  ): Promise<Result<LedgerWriter, AppendError>>;
  /** Commits `groups` in one transaction of the store's scope, or nothing (REQ-ARCH-903). A writer's group uses its own context. */
  transact(
    groups: readonly StreamGroup[],
    context: WriterContext,
  ): Promise<Result<readonly AppendReceipt[], TransactError>>;
  /** Registers a wake-up listener, called after each commit returns; returns its unsubscribe function. */
  onCommit(listener: (wake: Wake) => void): () => void;
  /** Takes the system stream's writer fence, superseding any earlier system writer (SD-071). */
  system(): Promise<Result<SystemWriter, AppendError>>;
  /**
   * Recomputes a stream's chain from its genesis, or from `anchor`, up to its committed head, and
   * reports the first bad position (SD-059; REQ-RUN-230). A live leg calls it on its run at run end.
   */
  verify(stream: StreamRef, options?: { readonly anchor?: ChainAnchor }): Promise<ChainReport>;
  acquire(
    run: RunRef,
    producers: readonly ProducerRef[],
    request?: LeaseRequest,
  ): Promise<
    Result<
      LeasedRun & { readonly writer: LedgerWriter; readonly lease: HeldLease },
      TakeoverRefusal
    >
  >;
  /**
   * Applies the store's pending schema steps, each recorded as `ledger.migration.step_applied` in its
   * own commit. With `fence`, it takes the maintenance fence (`ledger.maintenance.fence_taken`), drains
   * the live writers, whose appends and renewals are refused meanwhile, until every lease is released,
   * expired or a dead holder's, applies the steps and releases the fence (`…fence_released`); a fence
   * left taken by a migration that stopped is resumed under its generation. Without `fence`, a step
   * that raises a minimum version is refused and nothing is applied.
   */
  migrate(options?: {
    readonly fence?: boolean;
    readonly drainMs?: number;
    readonly pollMs?: number;
  }): Promise<Result<MigrationReport, MigrationRefusal>>;
}

/**
 * What an effect-capable run needs of its store before it is admitted (REQ-PLAT-303): the writer fence
 * and a durable profile whose settings read back (`durableCommit`). A model-only run needs the fence only.
 */
export const EFFECT_CAPABLE_RUN: FeatureRequirement = {
  feature: "run.effect-capable",
  needs: ["atomicFencedAppend", "durableCommit"],
};

/** The thrown form of an `AppendError`, for the `EventSink` seam's `append`: `ledger/<code or reason>`, with the typed error. */
export class AppendFailed extends HeniochosError {
  static {
    Object.defineProperty(this.prototype, "name", {
      value: "AppendFailed",
      writable: true,
      configurable: true,
    });
  }

  readonly error: AppendError;

  constructor(error: AppendError) {
    super(
      `${PART}/${error.code === "refused" ? error.reason : error.code}`,
      error.code === "refused" ? error.detail.reason : `the append wrote nothing (${error.code})`,
      { retryable: error.code === "unavailable" },
    );
    this.error = error;
  }
}

/**
 * The duplicate-execution fencing key of one step attempt (REQ-POS-903; P1r1 F6): the digest of its
 * ledger identity, (run, step, attempt). A transport message or delivery id is never an input, so a
 * redelivered or re-executed step keeps its key.
 */
export function fencingKey(identity: {
  readonly run: RunRef;
  readonly step: number;
  readonly attempt: number;
}): Result<Digest, Refusal> {
  const i = identity as unknown as Record<string, unknown> | null;
  const extra =
    typeof i === "object" && i !== null
      ? Object.keys(i).find((k) => !["run", "step", "attempt"].includes(k))
      : undefined;
  if (extra !== undefined) {
    return err(
      refusal(
        "fencing_key_not_ledger_identity",
        "a fencing key derives from the run, step and attempt only, never a transport id",
        [extra],
      ),
    );
  }
  const run = i?.run as RunRef | undefined;
  if (!isUuidV7(run?.run) || typeof run?.scope !== "object") {
    return err(
      refusal("fencing_identity_invalid", "the run is a ledger run: its scope and UUIDv7 id", [
        "run",
      ]),
    );
  }
  for (const k of ["step", "attempt"] as const) {
    if (!(Number.isSafeInteger(i?.[k]) && (i?.[k] as number) >= 1)) {
      return err(refusal("fencing_identity_invalid", "step and attempt are ordinals from 1", [k]));
    }
  }
  return digest({ run, step: identity.step, attempt: identity.attempt });
}

const sameScope = (a: StoreScope, b: StoreScope): boolean =>
  a.deployment === b.deployment &&
  a.tenant === b.tenant &&
  a.store === b.store &&
  a.storeEpoch === b.storeEpoch;
const runStream = (run: RunRef): StreamRef => ({ kind: "run", ref: run });
const refused = (
  index: number,
  reason: Extract<AppendError, { code: "refused" }>["reason"],
  code: string,
  why: string,
  path: readonly (string | number)[] = [],
): AppendError => ({ code: "refused", reason, index, detail: refusal(code, why, path) });
/** The digests of the keyed content references in `value` into erasure scope `own`: what its writer captures, which its store must hold. */
function ownContent(value: unknown, own: ErasureScopeRef, out = new Set<string>()): Set<string> {
  if (isArtifactRef(value)) {
    const o = (value as ContentRef).origin as StoreScope | undefined;
    const scope = own.scope;
    if (
      value.digestDomain === "keyed-content@1" &&
      (value as ContentRef).erasureScope === own.erasureScope &&
      o?.deployment === scope.deployment &&
      o.tenant === scope.tenant &&
      o.store === scope.store &&
      o.storeEpoch === scope.storeEpoch
    ) {
      out.add(value.digest);
    }
  } else if (typeof value === "object" && value !== null) {
    for (const x of Object.values(value)) {
      ownContent(x, own, out);
    }
  }
  return out;
}
const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const x of Object.values(Object.freeze(v))) {
      freeze(x);
    }
  }
  return v;
};
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    workers: { type: "integer", minimum: 1, maximum: 1024 },
    tier: { enum: ["C0", "C1", "C2", "C3"] },
    extensions: { type: "array", items: { type: "object" } },
    leaseMs: { type: "integer", minimum: 3, maximum: 86_400_000 },
  },
} as const;
/** A run header's links to the run whose erasure scope it shares: its parent's, else its fork source's. */
type CreatedLinks = {
  readonly conversation?: string;
  readonly parent?: { readonly run: string };
  readonly forkOf?: { readonly run: string };
};
const linkOf = (h: CreatedLinks | undefined): string | undefined =>
  h?.parent?.run ?? h?.forkOf?.run;
const RESUMED = "ledger.run.resumed";
const UNPARKED = "ledger.run.unparked";
/** A resume's facts and unpark are the resumer's (T41), recorded as given: `heniochos/resume-facts@1` and `heniochos/ledger/run-unparked@1`, each bounded by its kind's body cap. */
const REQUEST_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    leaseMs: { type: "integer", minimum: 3, maximum: 86_400_000 },
    force: {
      type: "object",
      additionalProperties: false,
      required: ["operator"],
      properties: { operator: { type: "string", pattern: ID.source } },
    },
    resume: {
      type: "object",
      required: ["code", "resumesWithoutProgress"],
      properties: { resumesWithoutProgress: { type: "integer", minimum: 1 } },
    },
    unpark: {
      type: "object",
      additionalProperties: false,
      required: ["by", "operation"],
      properties: { by: { type: "object" }, operation: { type: "string", pattern: ID.source } },
    },
  },
} as const;
/** What a commit carries beyond its groups: a new lease on the first write, or a maintenance move and schema step. */
interface CommitExtras {
  readonly lease?: LeaseWrite;
  readonly maintenance?: MaintenanceState;
  readonly migration?: StoreMigration;
  /** A new run's content staging, before its writer exists. */
  readonly staging?: ContentStaging;
  /** A system writer's stagings. */
  readonly stagings?: readonly ContentStaging[];
  /** Blob digests the commit deletes (SD-071). */
  readonly erase?: readonly string[];
  /** The governance module's system writer: the one writer of the `data.*` facts (T83; gap MAP-AUTH R6). */
  readonly governance?: boolean;
}
/** Each ledger's governance writer, held off the package's export map: only the governance module takes it. */
const GOVERNANCE_WRITERS = new WeakMap<
  RunLedger,
  () => Promise<Result<SystemWriter, AppendError>>
>();
/**
 * The system writer the governance module (`governance.ts`, `erase.ts`) appends the `data.*` facts
 * through (T83; gap MAP-AUTH R6). Every other writer and producer is refused those kinds
 * `owner_mismatch{governance_writer_only}`. Internal to the package: `index.ts` does not export it.
 */
export function governanceSystem(ledger: RunLedger): Promise<Result<SystemWriter, AppendError>> {
  const take = GOVERNANCE_WRITERS.get(ledger);
  return take
    ? take()
    : Promise.resolve(err({ code: "unavailable", cause: "governance_writer_unavailable" }));
}
/** Each ledger's system index at its committed head: its recovered system streams', then its own (T84). */
const SYSTEM_INDEXES = new WeakMap<RunLedger, () => Promise<SystemIndex>>();
/**
 * The ledger's system index, the one its content reads answer from: the deletion journal, freezes
 * and copies of a restored store's recovered system streams and of its own. The recovered streams
 * name another store, so its reader does not read them. Internal: `index.ts` does not export it.
 */
export function systemIndexOf(ledger: RunLedger): Promise<SystemIndex> {
  const read = SYSTEM_INDEXES.get(ledger);
  return read ? read() : Promise.resolve(foldSystem([]));
}

/**
 * Opens the ledger over `deps.store`. A store that declares no atomic writer fence is refused at
 * start: `fence_unavailable` when more than one worker is configured (REQ-POS-903), `store_unfenced`
 * otherwise, because every append carries a fence the store must check (REQ-RUN-101).
 */
export function createLedger(config: LedgerConfig, deps: LedgerDeps): RunLedger {
  const c = validateConfig<LedgerConfig>(PART, CONFIG_SCHEMA, config);
  requireSeams(PART, deps, ["store"]);
  const store = deps.store;
  const descriptor = store.describe();
  const caps = descriptor?.capabilities;
  if (caps?.atomicFencedAppend !== true) {
    throw new RefusedError(
      PART,
      (c.workers ?? 1) > 1
        ? refusal(
            "fence_unavailable",
            "more than one worker needs the store's atomic writer fence; the ledger refuses to start rather than run unfenced",
            ["deps", "store"],
          )
        : refusal(
            "store_unfenced",
            "every append carries a writer fence the store checks atomically, and this store declares none",
            ["deps", "store"],
          ),
    );
  }
  if (descriptor.store !== store.scope?.store || descriptor.epoch !== store.scope.storeEpoch) {
    throw new RefusedError(
      PART,
      refusal(
        "store_descriptor_mismatch",
        "the store's descriptor names another store or epoch than its scope",
        ["deps", "store"],
      ),
    );
  }
  const registry =
    deps.registry ?? loadKindRegistry({ tier: c.tier ?? "C0", extensions: c.extensions ?? [] });
  const { clock, random } = ambient(deps);
  const ids = deps.ids ?? uuidv7({ clock, random });
  const listeners = new Set<(wake: Wake) => void>();
  const writers = new WeakMap<
    object,
    {
      stream: StreamRef;
      head: Head;
      context: WriterContext;
      lease: HeldLease;
      staging: ContentStaging;
    }
  >();
  const redactor = deps.redactor ?? credentialRedactor();
  const staging = (scope: ErasureScopeRef) => contentStaging(store, deps.keystore, redactor, scope);
  const timers = deps.timers ?? systemTimers;
  const host = deps.host ?? opaqueHost;
  const leaseMs = c.leaseMs ?? DEFAULT_LEASE_MS;
  const iso = (ms: number) => new Date(ms).toISOString();
  const system = systemStream(store.scope);
  const systemKey = streamKey(system);

  const attribute = (kind: unknown, producers: readonly ProducerRef[]): ProducerRef => {
    const k = registry.admit(kind);
    const owner = k.ok ? k.value.ownerPart : undefined;
    return (
      producers.find((p) => p?.part === owner) ??
      producers.find((p) => p?.part?.startsWith("_")) ??
      producers[0] ??
      LEDGER_PRODUCER
    );
  };
  const recordAt = async (stream: StreamRef, seq: number): Promise<EventEnvelope | undefined> => {
    for await (const e of store.read(stream, { after: seq - 1, until: seq })) {
      return e;
    }
    return undefined;
  };
  /** A run's erasure scope (REQ-RUN-221, -487): its conversation's, or, for a child or a fork, its parent's or source's, through at most 64 links. */
  async function erasureScopeOf(
    conversation: string,
    parent: string | undefined,
    depth = 0,
  ): Promise<ErasureScopeRef> {
    if (parent === undefined || depth >= 64) {
      return conversationScope(store.scope, conversation);
    }
    const created = (await recordAt(runStream({ scope: store.scope, run: parent } as RunRef), 1))
      ?.payload as CreatedLinks | undefined;
    return created?.conversation
      ? erasureScopeOf(created.conversation, linkOf(created), depth + 1)
      : conversationScope(store.scope, conversation);
  }

  /** Validates, positions and chains one stream's group after `expected`, or refuses it. */
  async function prepare(
    stream: StreamRef,
    fence: number,
    expected: Head,
    group: readonly EventDraft[],
    ctx: WriterContext,
    stamp: { commit: string; at: string },
    earlier: ReadonlyMap<string, readonly EventEnvelope[]>,
    producerOf?: (i: number) => ProducerRef,
    governance = false,
  ): Promise<Result<StreamWrite, AppendError>> {
    if (!sameScope(scopeOf(stream), store.scope)) {
      return err(
        refused(
          0,
          "envelope_invalid",
          "scope_mismatch",
          "every stream of a transaction is in the store's one scope",
          ["stream"],
        ),
      );
    }
    // The fence, the head and a closed run are the store's to check, atomically with the write.
    if (stream.kind === "recovery") {
      const subject = (await store.state(runStream(stream.ref.subject))).terminal;
      const bound = stream.ref.terminal;
      if (
        !subject ||
        !sameScope(bound.run.scope, store.scope) ||
        bound.run.run !== stream.ref.subject.run ||
        subject.seq !== bound.seq ||
        subject.hash !== bound.hash
      ) {
        return err(
          refused(
            0,
            "ref_unresolved",
            "recovery_subject_open",
            "a recovery stream is bound to its subject's exact terminal event",
            ["stream", "ref", "terminal"],
          ),
        );
      }
    }
    if (group.length === 0) {
      return err(
        refused(0, "envelope_invalid", "group_empty", "a commit group holds at least one draft"),
      );
    }
    const limits = caps.limits;
    if (group.length > limits.maxEventsPerGroup) {
      return err(
        refused(
          limits.maxEventsPerGroup,
          "envelope_invalid",
          "group_over_limit",
          "the group holds more events than the store's journal limit",
        ),
      );
    }
    const admitted = [];
    for (const [i, d] of group.entries()) {
      const r = validateDraft(
        d,
        {
          registry,
          producer:
            producerOf?.(i) ?? attribute((d as { kind?: unknown } | null)?.kind, ctx.producers),
          conversation: ctx.conversation,
          ...(ctx.correlate ? { correlate: ctx.correlate } : {}),
          maxRecordBytes: limits.maxRecordBytes,
        },
        i,
      );
      if (!r.ok) {
        return r;
      }
      if (!(r.value.kind.spec.streams as readonly string[]).includes(stream.kind)) {
        return err(
          refused(
            i,
            "envelope_invalid",
            "stream_not_allowed",
            "the kind is not registered for this kind of stream",
            ["kind"],
          ),
        );
      }
      // One stream per record (SD-071): a maintenance fact lands on the system stream, which takes nothing else.
      if (SYSTEM_KINDS.includes(r.value.kind.kind) !== (streamKey(stream) === systemKey)) {
        return err(
          refused(
            i,
            "envelope_invalid",
            streamKey(stream) === systemKey ? "system_kind_required" : "system_stream_only",
            "maintenance facts are appended to the store's system stream, and only they are",
            ["kind"],
          ),
        );
      }
      // One writer of the governance facts (T83; gap MAP-AUTH R6): the governance module's system writer.
      if (r.value.kind.kind.startsWith("data.") && !governance) {
        return err(
          refused(
            i,
            "owner_mismatch",
            "governance_writer_only",
            "the data.* governance facts are appended by the ledger's governance module only",
            ["kind"],
          ),
        );
      }
      admitted.push(r.value);
    }
    const kinds = admitted.map((a) => a.kind.kind);
    const isRun = stream.kind === "run";
    const broken = isRun ? headerOrderBreak(kinds, expected.kind === "empty") : -1;
    if (broken >= 0) {
      return err(
        refused(
          broken,
          "header_order",
          "header_order",
          expected.kind === "empty"
            ? "a run's first group is its header, in REQ-RUN-202's order"
            : "header kinds appear only in a run's header group",
          ["kind"],
        ),
      );
    }
    const terminal = isRun ? kinds.findIndex((k) => TERMINAL_KINDS.includes(k)) : -1;
    if (terminal >= 0 && terminal < kinds.length - 1) {
      return err(
        refused(
          terminal + 1,
          "envelope_invalid",
          "after_terminal",
          "a run's terminal event is its last",
          ["kind"],
        ),
      );
    }
    const intents: { index: number; key: string }[] = [];
    for (const [i, a] of admitted.entries()) {
      if (!a.kind.intent) {
        continue;
      }
      const id = (a.payload as { readonly correlationId?: unknown } | null)?.correlationId;
      if (typeof id !== "string" || !ID.test(id)) {
        return err(
          refused(
            i,
            "envelope_invalid",
            "intent_correlation_missing",
            "an intent kind's body names its correlation id",
            ["payload", "correlationId"],
          ),
        );
      }
      const key = JSON.stringify([a.kind.kind, id]);
      if (intents.some((x) => x.key === key)) {
        return err(
          refused(
            i,
            "intent_duplicate",
            "intent_duplicate",
            "an intent is unique per run, correlation id and kind",
            ["payload", "correlationId"],
          ),
        );
      }
      intents.push({ index: i, key });
    }
    const records: EventEnvelope[] = [];
    let previous = expected.hash;
    let bytes = 0;
    for (const [i, a] of admitted.entries()) {
      const seq = expected.seq + i + 1;
      if (!Number.isSafeInteger(seq)) {
        return err(
          refused(i, "envelope_invalid", "position_exhausted", "a position stays below 2^53"),
        );
      }
      for (const [j, cause] of a.causes.entries()) {
        if (
          sameScope(scopeOf(cause.stream), store.scope) &&
          !(await resolves(cause, stream, records, earlier))
        ) {
          return err(
            refused(
              i,
              "ref_unresolved",
              "cause_unresolved",
              "a cause in this scope names a committed record by its position and hash",
              ["causes", j],
            ),
          );
        }
      }
      const record = {
        schema: a.schema,
        kind: a.kind.kind,
        stream,
        seq,
        commit: stamp.commit,
        at: stamp.at,
        producer: a.producer,
        scope: a.scope,
        ...(a.correlate ? { correlate: a.correlate } : {}),
        causes: a.causes,
        evidence: ctx.evidence ?? REPORTED,
        attrs: a.attrs,
        payload: a.payload,
      };
      // Every member is I-JSON by construction (ADR-114): ledger numbers are safe integers and bodies were refused unless I-JSON.
      const text = canonicalize({ ...record, previous });
      if (!text.ok) {
        return err(
          refused(
            i,
            "envelope_invalid",
            "record_not_canonical",
            "the record has no canonical JSON form",
            ["payload"],
          ),
        );
      }
      const size = new TextEncoder().encode(text.value).length;
      if (size > limits.maxRecordBytes) {
        return err(
          refused(
            i,
            "body_too_large",
            "record_over_limit",
            "the record exceeds the store's per-record limit",
            ["payload"],
          ),
        );
      }
      if ((bytes += size) > limits.maxMetadataBytesPerGroup) {
        return err(
          refused(
            i,
            "envelope_invalid",
            "group_over_limit",
            "the group's metadata exceeds the store's journal limit",
          ),
        );
      }
      // The chain link (SD-059): sha256(prev ‖ JCS(record)), over the record without `previous` and `hash`.
      const link = unwrap(await chainHash(previous, record as unknown as ChainRecord), PART);
      records.push(freeze({ ...structuredClone(record), previous, hash: link } as EventEnvelope));
      previous = link;
    }
    return ok({ stream, fence, expected, records, intents, closes: terminal >= 0 });
  }

  /** Whether a cause resolves: to a record of this group, of an earlier group of the transaction, or committed. */
  async function resolves(
    cause: RecordRef,
    stream: StreamRef,
    current: readonly EventEnvelope[],
    earlier: ReadonlyMap<string, readonly EventEnvelope[]>,
  ): Promise<boolean> {
    const pending =
      streamKey(cause.stream) === streamKey(stream)
        ? current
        : earlier.get(streamKey(cause.stream));
    const hit =
      pending?.find((e) => e.seq === cause.seq) ?? (await recordAt(cause.stream, cause.seq));
    return hit?.hash === cause.hash;
  }

  /**
   * The append-time generation guard (SD-124; T83; gap MAP-AUTH R7; src/guard.ts), over the system
   * stream's freezes at its committed head, or at the head a system group expects, so a copy and a
   * freeze serialize on that stream's compare-and-set. A run group in a frozen scope must be on the
   * bookkeeping lane; a copy may name no frozen scope. A run group racing a freeze's commit is
   * covered by the freeze's holder inventory, whose observed stop precedes any key destruction.
   */
  async function guard(
    writes: readonly StreamWrite[],
    groups: readonly StreamGroup[],
    extras: CommitExtras,
  ): Promise<TransactError | undefined> {
    const at = writes.find((w) => streamKey(w.stream) === systemKey)?.expected;
    const frozen = frozenKeys(await systemIndex(at));
    for (const [g, w] of frozen.size > 0 ? writes.entries() : []) {
      let hit;
      if (w.stream.kind === "run") {
        const scope =
          writers.get(groups[g]?.to as object)?.staging.scope ??
          (g === 0 ? extras.staging?.scope : undefined) ??
          (await reader.erasureScope(w.stream.ref));
        hit = frozen.has(scopeKey(scope, CONTENT_EPOCH)) ? laneRefusal(w.records) : undefined;
      } else if (streamKey(w.stream) === systemKey) {
        hit = copyRefusal(w.records, frozen);
      }
      if (hit) {
        return {
          at: g,
          error: refused(hit.index, "envelope_invalid", hit.code, hit.why, ["kind"]),
        };
      }
    }
    return undefined;
  }

  /** A lost lease's refusal: `superseded` at the run's current fence, or `unavailable` with why the holder stopped. */
  const lostError = async (stream: StreamRef, lease: HeldLease): Promise<AppendError> =>
    lease.lost === "superseded"
      ? { code: "superseded", fence: lease.fence.fence, current: (await store.state(stream)).fence }
      : { code: "unavailable", cause: lease.lost === "released" ? "lease_released" : "lease_lost" };

  async function transact(
    groups: readonly StreamGroup[],
    context: WriterContext,
    producerOf?: (i: number) => ProducerRef,
    extras: CommitExtras = {},
  ): Promise<Result<readonly AppendReceipt[], TransactError>> {
    if (groups.length === 0) {
      return err({
        at: 0,
        error: refused(
          0,
          "envelope_invalid",
          "transaction_empty",
          "a transaction holds at least one group",
        ),
      });
    }
    if (groups.length > 1 && caps.multiStreamAtomicCommit !== true) {
      return err({
        at: 1,
        error: refused(
          0,
          "envelope_invalid",
          "store_capability_missing",
          "the store lacks multiStreamAtomicCommit: it cannot commit several streams in one transaction",
        ),
      });
    }
    const stamp = { commit: ids.next(), at: new Date(clock.now()).toISOString() };
    const writes: StreamWrite[] = [];
    const earlier = new Map<string, readonly EventEnvelope[]>();
    for (const [g, { to, group }] of groups.entries()) {
      const w = writers.get(to);
      // A lost lease is a hard stop (REQ-SCOPE-307): its writer appends nothing more, through any path.
      if (w?.lease.lost) {
        return err({ at: g, error: await lostError(w.stream, w.lease) });
      }
      const target = w
        ? {
            stream: w.stream,
            fence: (to as LedgerWriter).fence.fence as number,
            expected: w.head,
            ctx: w.context,
          }
        : {
            ...(to as { stream: StreamRef; expected: Head; fence?: number }),
            fence: (to as { fence?: number }).fence ?? 1,
            ctx: context,
          };
      if (earlier.has(streamKey(target.stream))) {
        return err({
          at: g,
          error: refused(
            0,
            "envelope_invalid",
            "stream_repeated",
            "a transaction writes each stream once",
            ["stream"],
          ),
        });
      }
      const r = await prepare(
        target.stream,
        target.fence,
        target.expected,
        group,
        target.ctx,
        stamp,
        earlier,
        groups.length === 1 ? producerOf : undefined,
        extras.governance === true,
      );
      if (!r.ok) {
        return err({ at: g, error: r.error });
      }
      writes.push(g === 0 && extras.lease ? { ...r.value, lease: extras.lease } : r.value);
      earlier.set(streamKey(target.stream), r.value.records);
    }
    const held = await guard(writes, groups, extras);
    if (held) {
      return err(held);
    }
    const { maintenance, migration, erase } = extras;
    // Ciphertext is deleted only beside the system-stream record that erases or redacts it (SD-071),
    // or a restore's recovery hold, which carries in the latest deletion journal's entries (T84).
    const removes = (r: EventEnvelope) =>
      ["ledger.erasure.applied", "ledger.redaction.applied"].includes(r.kind) ||
      (r.kind === "data.policy.changed" &&
        (r.payload as { readonly change?: { readonly kind?: string } }).change?.kind ===
          "recovery_hold");
    if (
      erase?.length &&
      !(
        writes.length === 1 &&
        streamKey(writes[0]?.stream as StreamRef) === systemKey &&
        writes[0]?.records.some(removes)
      )
    ) {
      return err({
        at: 0,
        error: refused(
          0,
          "envelope_invalid",
          "erase_without_record",
          "ciphertext is deleted only in the commit of the erasure or redaction record that removes it",
        ),
      });
    }
    // The blobs the records reference that no committed append has confirmed (REQ-RUN-219), staged by this transaction's writers.
    const stagings = [
      ...(extras.staging ? [extras.staging] : []),
      ...(extras.stagings ?? []),
      ...groups.flatMap(({ to }) => writers.get(to)?.staging ?? []),
    ];
    const keys = [...referencedDigests(writes.map((w) => w.records.map((r) => r.payload)))];
    const sent = stagings.map((st) => st.blobs(keys));
    const blobs = [...new Map(sent.flat().map((b) => [b.digest, b])).values()];
    // No record names captured content that no commit holds (REQ-RUN-207, REQ-RUN-219): a reference
    // into the writer's own erasure scope is sent with the group or already committed, so a writer
    // that took over cannot name a blob its predecessor staged and never committed (T72; ADR-245).
    const sending = new Set(blobs.map((b) => b.digest));
    for (const [g, w] of writes.entries()) {
      const own = (
        writers.get(groups[g]?.to as object)?.staging ?? (g === 0 ? extras.staging : undefined)
      )?.scope;
      for (const [i, r] of own ? w.records.entries() : []) {
        for (const d of ownContent(r.payload, own as ErasureScopeRef)) {
          if (!sending.has(d) && (await store.blob(d).catch(() => undefined)) === undefined) {
            return err({
              at: g,
              error: refused(
                i,
                "ref_unresolved",
                "content_unresolved",
                "a content reference names a blob this store holds or the group commits",
                ["payload"],
              ),
            });
          }
        }
      }
    }
    if (
      blobs.reduce((n, b) => n + b.bytes.byteLength, 0) >
      caps.limits.maxEncryptedContentBytesPerGroup
    ) {
      return err({
        at: 0,
        error: refused(
          0,
          "envelope_invalid",
          "group_over_limit",
          "the group's content exceeds the store's journal limit",
        ),
      });
    }
    const outcome = await store
      .commit({
        commit: stamp.commit,
        writes,
        blobs,
        ...(maintenance ? { maintenance } : {}),
        ...(migration ? { migration } : {}),
        ...(erase?.length ? { erase } : {}),
      })
      .catch(() => ({ kind: "unavailable" as const, cause: "store_error" }));
    if (outcome.kind === "unavailable") {
      return err({ at: 0, error: { code: "unavailable", cause: outcome.cause } });
    }
    if (outcome.kind === "refused") {
      return err({ at: 0, error: { code: "unavailable", cause: outcome.code } });
    }
    if (outcome.kind === "lease_changed") {
      return err({ at: outcome.index, error: { code: "unavailable", cause: "lease_changed" } });
    }
    if (outcome.kind !== "committed") {
      const w = writes[outcome.index] as StreamWrite;
      let error: AppendError;
      if (outcome.kind === "superseded") {
        error = { code: "superseded", fence: w.fence, current: outcome.current };
      } else if (outcome.kind === "closed") {
        error = { code: "closed", terminal: outcome.terminal as EventSeq };
      } else if (outcome.kind === "conflict") {
        error = { code: "conflict", expected: w.expected.seq, actual: outcome.actual.seq };
      } else {
        error = refused(
          outcome.record,
          "intent_duplicate",
          "intent_duplicate",
          "an intent is unique per run, correlation id and kind; the committed one stands",
          ["payload", "correlationId"],
        );
      }
      if (error.code === "superseded") {
        writers.get(groups[outcome.index]?.to as object)?.lease.lose("superseded");
      }
      return err({ at: outcome.index, error });
    }
    // Committed: these digests are confirmed. A refused or failed group's were discarded with it, and are sent again.
    sent.forEach((b, i) => stagings[i]?.confirm(b.map((x) => x.digest)));
    const receipts = writes.map((w, i): AppendReceipt => {
      const head = outcome.heads[i] as Head;
      const writer = groups[i]?.to;
      const state = writer ? writers.get(writer) : undefined;
      if (state) {
        state.head = head;
      }
      // A closed run needs no lease: its timer stops, and a closed run is never taken over.
      if (state && w.closes) {
        state.lease.stop();
      }
      return {
        commit: stamp.commit,
        first: (w.records[0] as EventEnvelope).seq,
        last: head.seq,
        head,
      } as AppendReceipt;
    });
    // Durable before visible: a wake-up follows the commit, and carries only the stream and its head.
    for (const [i, w] of writes.entries()) {
      for (const l of listeners) {
        try {
          l({ stream: w.stream, head: outcome.heads[i] as Head });
        } catch {
          /* a listener never affects the commit */
        }
      }
    }
    return ok(receipts);
  }

  function writer(
    stream: StreamRef & { readonly kind: "run" },
    context: WriterContext,
    head: Head,
    lease: HeldLease,
    content: ContentStaging,
  ): LedgerWriter {
    let queue: Promise<unknown> = Promise.resolve();
    const w: LedgerWriter = {
      run: stream.ref,
      fence: lease.fence,
      lease,
      content: content.api,
      get head() {
        return (writers.get(w) as { head: Head }).head;
      },
      tryAppend(group, options) {
        const signal = callSignal(options);
        // One append at a time per writer, each positioned after the last committed head.
        const work = queue
          .then(() => (signal?.throwIfAborted(), transact([{ to: w, group }], context)))
          .then((r) => (r.ok ? ok(r.value[0] as AppendReceipt) : err(r.error.error)));
        queue = work.catch(() => undefined);
        return abortable(work, signal);
      },
      async append(group, options) {
        const r = await w.tryAppend(group, options);
        if (!r.ok) {
          throw new AppendFailed(r.error);
        }
        return r.value;
      },
    };
    writers.set(w, { stream, head, context, lease, staging: content });
    return w;
  }

  /** The writer of `stream` at `fence`, under the lease the commit that returned `receipt` just took. */
  async function leased(
    stream: StreamRef & { readonly kind: "run" },
    ctx: WriterContext,
    head: Head,
    fence: number,
    holder: LeaseRecord["holder"],
    content: ContentStaging,
  ): Promise<LedgerWriter> {
    const expiresAt = (await store.state(stream)).lease?.expiresAt ?? store.now() + leaseMs;
    return writer(
      stream,
      ctx,
      head,
      holdLease({
        store,
        stream,
        fence: { stream, fence } as WriterFence,
        holder,
        leaseMs,
        expiresAt,
        timers,
      }),
      content,
    );
  }

  /** Records one maintenance fact on the system stream, at its current fence, in the commit that moves the maintenance fence or applies a step. */
  async function maintain(
    kind: keyof typeof LEASE_SCHEMAS,
    payload: unknown,
    extras: CommitExtras,
  ): Promise<Result<readonly AppendReceipt[], TransactError>> {
    const { head: expected, fence } = await store.state(system);
    return transact(
      [
        {
          to: { stream: system, expected, fence },
          group: [{ kind, schema: LEASE_SCHEMAS[kind], payload } as EventDraft],
        },
      ],
      { producers: [LEDGER_PRODUCER], conversation: store.scope.store },
      () => LEDGER_PRODUCER,
      extras,
    );
  }

  /** Waits, on `timers`, until no open run holds a live lease or `deadline` passes on the store's clock; resolves to the live count. */
  async function drain(deadline: number, pollMs: number): Promise<number> {
    const live = async () =>
      (await store.leases()).filter(
        ({ lease }) =>
          !lease.released && lease.expiresAt > store.now() && !holderDead(host, lease.holder),
      ).length;
    const first = await live();
    if (first === 0 || store.now() >= deadline) {
      return first;
    }
    return new Promise((resolve) => {
      let busy = false;
      const cancel = timers.every(pollMs, () => {
        if (busy) {
          return;
        }
        busy = true;
        return live().then(
          (n) => (
            (busy = false),
            n === 0 || store.now() >= deadline ? (cancel(), resolve(n)) : undefined
          ),
          () => void (busy = false),
        );
      });
    });
  }

  /**
   * The system stream's index at `at` (default its committed head), folded again only when that head has
   * moved. A restored store's recovered system streams are folded first: they keep the backup's deletion
   * journal, and no write reaches them (T84).
   */
  let index: { readonly hash: string; readonly value: SystemIndex } | undefined;
  let recovered: Promise<readonly EventEnvelope[]> | undefined;
  async function systemIndex(at?: Head): Promise<SystemIndex> {
    const head = at ?? (await store.state(system)).head;
    if (index?.hash !== head.hash) {
      recovered ??= (async () => {
        const out: EventEnvelope[] = [];
        for (const s of systemStreamsOf(await store.streams(), store.scope).slice(0, -1)) {
          for await (const e of store.read(s)) {
            out.push(e);
          }
        }
        return out;
      })();
      const records: EventEnvelope[] = [...(await recovered)];
      for await (const e of store.read(system, { until: head.seq })) {
        records.push(e);
      }
      index = { hash: head.hash, value: foldSystem(records) };
    }
    return index.value;
  }
  const removed = async (ref: ContentRef): Promise<ContentResult | undefined> =>
    removedState(await systemIndex(), ref);
  /** The system writer at `fence`, the governance module's when `governance`: each group at the stream's current head, one at a time. */
  function systemWriter(fence: number, governance: boolean): SystemWriter {
    const stagings: ContentStaging[] = [];
    let queue: Promise<unknown> = Promise.resolve();
    const ctx: WriterContext = { producers: [LEDGER_PRODUCER], conversation: store.scope.store };
    return {
      stream: system,
      fence,
      content(scope) {
        const st = staging(scope);
        stagings.push(st);
        return st.api;
      },
      tryAppend(group, options = {}) {
        const work = queue.then(async () => {
          const expected = (await store.state(system)).head;
          const r = await transact(
            [{ to: { stream: system, expected, fence }, group }],
            ctx,
            () => LEDGER_PRODUCER,
            { stagings, governance, ...(options.erase ? { erase: options.erase } : {}) },
          );
          return r.ok ? ok(r.value[0] as AppendReceipt) : err(r.error.error);
        });
        queue = work.catch(() => undefined);
        return work;
      },
    };
  }

  const reader: LedgerStreamReader = {
    scope: store.scope,
    async head(run) {
      return sameScope(run.scope, store.scope)
        ? (await store.state(runStream(run))).head
        : emptyHead(runStream(run));
    },
    events(run, options = {}) {
      return reader.stream(runStream(run), options) as EventStream<EventEnvelope>;
    },
    async *stream(
      ref,
      options: {
        after?: number;
        until?: number;
        kinds?: readonly string[];
        signal?: AbortSignal;
      } = {},
    ) {
      if (!sameScope(scopeOf(ref), store.scope)) {
        return;
      }
      for await (const e of store.read(ref, options)) {
        options.signal?.throwIfAborted();
        if (!options.kinds || options.kinds.includes(e.kind)) {
          yield e;
        }
      }
    },
    async get(ref) {
      if (!sameScope(ref.run.scope, store.scope)) {
        return undefined;
      }
      const e = await recordAt(runStream(ref.run), ref.seq);
      return e?.hash === ref.hash ? e : undefined;
    },
    intent: async (run, kind, correlationId) =>
      sameScope(run.scope, store.scope)
        ? store.intent(runStream(run), JSON.stringify([kind, correlationId]))
        : undefined,
    content: (ref, options) => readContent(store, deps.keystore, ref, options, removed),
    request: (ref, options) => rebuildRequest(store, deps.keystore, ref, options),
    streams: () => store.streams(),
    async erasureScope(run) {
      const created = (await recordAt(runStream(run), 1))?.payload as CreatedLinks | undefined;
      return erasureScopeOf(created?.conversation ?? "", linkOf(created));
    },
  };

  /** Takes the system stream's writer fence by compare-and-set: of two takers one wins, and the other reads its fence and retries. */
  async function takeSystem(governance: boolean): Promise<Result<SystemWriter, AppendError>> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { fence } = await store.state(system);
      const r = await store.raiseFence(system, fence).catch(() => undefined);
      if (!r) {
        return err({ code: "unavailable", cause: "store_error" });
      }
      if (r.kind === "raised") {
        return ok(systemWriter(r.fence, governance));
      }
    }
    return err({ code: "unavailable", cause: "fence_contended" });
  }

  const ledger: RunLedger = {
    registry,
    reader,
    describe: () => store.describe(),
    admit(requirement) {
      // The descriptor is read afresh, so a durable profile's settings are read back at each admission (REQ-PLAT-303).
      const now = store.describe();
      const missing = (requirement?.needs ?? []).filter((n) => now.capabilities[n] !== true);
      return missing.length
        ? {
            kind: "refused",
            code: "store_capability_missing",
            reason: `the store lacks ${missing.join(", ")}, which ${requirement.feature} needs`,
            missing,
          }
        : { kind: "admitted", profile: now.profile };
    },
    async createRun(header, producers, evidence, content, options = {}) {
      const id = header?.run ?? ids.next();
      if (!isUuidV7(id)) {
        return err(
          refused(
            0,
            "envelope_invalid",
            "run_id_invalid",
            "a run id is a UUIDv7 its creator mints",
            ["run"],
          ),
        );
      }
      if (!producers?.length) {
        return err(
          refused(
            0,
            "envelope_invalid",
            "producer_missing",
            "a writer names the producers its drafts are appended under",
            ["producers"],
          ),
        );
      }
      if (options.causes !== undefined && !Array.isArray(options.causes)) {
        return err(
          refused(0, "envelope_invalid", "causes_invalid", "causes are record references", [
            "causes",
          ]),
        );
      }
      if (options.submission !== undefined && !isSubmission(options.submission, store.scope)) {
        return err(
          refused(
            0,
            "envelope_invalid",
            "submission_invalid",
            "a submission is the run's operation and request commitment, both of the store's scope",
            ["submission"],
          ),
        );
      }
      const misplanned = refused(
        0,
        "envelope_invalid",
        "plan_artifact_mismatch",
        "the plan's bytes are the structural artifact the header's plan binding names",
        ["plan"],
      );
      if (options.plan !== undefined && !header.plan) {
        return err(misplanned);
      }
      for (const name of ["parent", "forkOf", "continues"] as const) {
        const link = header[name] as { run?: unknown; before?: unknown } | undefined;
        if (!link) {
          continue;
        }
        const source = isUuidV7(link.run)
          ? (await store.state(runStream({ scope: store.scope, run: link.run } as RunRef))).head
          : undefined;
        const before = link.before as number;
        if (
          !source ||
          source.kind === "empty" ||
          (name === "forkOf" &&
            !(Number.isSafeInteger(before) && before >= 1 && before <= source.seq + 1))
        ) {
          return err(
            refused(
              0,
              "ref_unresolved",
              "header_link_unresolved",
              "a header link names a run of this scope, and a fork a position up to its head",
              ["payload", name],
            ),
          );
        }
      }
      const run = { scope: store.scope, run: id } as RunRef;
      const stream = { kind: "run", ref: run } as const;
      const state = await store.state(stream);
      if (state.head.kind !== "empty") {
        return err({ code: "conflict", expected: 0, actual: state.head.seq });
      }
      const ctx: WriterContext = {
        producers,
        conversation: header.conversation,
        ...(header.correlate ? { correlate: header.correlate } : {}),
        ...(evidence ? { evidence } : {}),
      };
      // The run's task is captured content (D-T23-5): sealed into the run's erasure scope and committed with the header.
      const own = staging(await erasureScopeOf(header.conversation, linkOf(header)));
      const task = content?.task
        ? await own.api.capture({ ...content.task, class: "content" })
        : undefined;
      if (task && !task.ok) {
        return err({ code: "unavailable", cause: task.error.code });
      }
      // The plan is a structural artifact (REQ-RUN-224), staged so that it commits with the header group
      // whose `compose.plan.bound` names it, or not at all (REQ-RUN-203; ADR-402).
      const named = header.plan?.plan;
      const plan = options.plan
        ? await own.api.capture({
            bytes: options.plan,
            mediaType: "application/json",
            class: "structural",
          })
        : undefined;
      if (plan && !plan.ok) {
        return err({ code: "unavailable", cause: plan.error.code });
      }
      if (
        plan &&
        (plan.value.ref.digest !== named?.digest || plan.value.ref.byteLength !== named.byteLength)
      ) {
        return err(misplanned);
      }
      const drafts = headerGroup(
        header,
        run,
        task?.value.ref as ContentRef | undefined,
        options.causes,
      );
      // A run the engine's `runs/start` launched records its submission at revision 2 (ADR-357).
      const group = options.submission
        ? [withSubmission(drafts[0] as EventDraft, options.submission), ...drafts.slice(1)]
        : drafts;
      const ledgerOwns = (i: number) =>
        [CREATED, STARTED, REFUSED].includes(group[i]?.kind as string);
      // The header takes fence 1 and the run's first lease in one commit (R3 §5.2 "Acquire").
      const holder = { ...host.process, instance: ids.next() } as LeaseHolder;
      const r = await transact(
        [{ to: { stream, expected: state.head, fence: 1 }, group }],
        ctx,
        (i) => (ledgerOwns(i) ? LEDGER_PRODUCER : attribute(group[i]?.kind, ctx.producers)),
        { lease: { holder, leaseMs, from: 1, expected: null }, staging: own },
      );
      if (!r.ok) {
        return err(r.error.error);
      }
      const w = await leased(stream, ctx, (r.value[0] as AppendReceipt).head, 1, holder, own);
      if (header.start !== "started") {
        w.lease.stop();
      }
      return ok(w);
    },
    async acquire(run, producers, request = {}) {
      const ask = validateConfig<LeaseRequest>(PART, REQUEST_SCHEMA, request);
      if (!producers?.length) {
        throw new RefusedError(
          PART,
          refusal(
            "producer_missing",
            "a writer names the producers its drafts are appended under",
            ["producers"],
          ),
        );
      }
      const stream = runStream(run) as StreamRef & { readonly kind: "run" };
      if (!sameScope(run?.scope ?? ({} as StoreScope), store.scope) || !isUuidV7(run.run)) {
        return err({ code: "not_found" });
      }
      const ms = ask.leaseMs ?? leaseMs;
      // A lost compare-and-set re-reads the run: the winner's live lease then refuses this one as held.
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const state = await store.state(stream);
        if (state.head.kind === "empty") {
          return err({ code: "not_found" });
        }
        if (state.terminal) {
          return err({ code: "closed", terminal: state.terminal.seq as EventSeq });
        }
        const l = state.lease;
        const lapsed = (lease: LeaseRecord) =>
          store.now() >= lease.expiresAt
            ? "lease_expired"
            : holderDead(host, lease.holder)
              ? "holder_dead"
              : undefined;
        const reason = ask.force ? "operator" : !l || l.released ? "released" : lapsed(l);
        if (!reason) {
          return err({
            code: "held",
            holder: (l as LeaseRecord).holder,
            expiresAt: iso((l as LeaseRecord).expiresAt),
          });
        }
        const first = await recordAt(stream, 1);
        const ctx: WriterContext = {
          producers,
          conversation: first?.scope.conversation as string,
          ...(first?.correlate ? { correlate: first.correlate } : {}),
        };
        const holder = { ...host.process, instance: ids.next() } as LeaseHolder;
        const fence = state.fence + 1;
        const resumed = {
          fence,
          previousFence: state.fence,
          reason,
          ...(l ? { previous: l.holder } : {}),
          holder,
          ...(ask.force ? { operator: ask.force.operator } : {}),
          ...(ask.resume ? { resume: ask.resume } : {}),
        } as RunResumedBody;
        // A resume's recorded unpark is the first record of the takeover group it allows (T41; R4 §3.3 step 4).
        const group = [
          ...(ask.unpark
            ? [
                {
                  kind: UNPARKED,
                  schema: LEASE_SCHEMAS[UNPARKED],
                  payload: ask.unpark,
                } as EventDraft,
              ]
            : []),
          { kind: RESUMED, schema: LEASE_SCHEMAS[RESUMED], payload: resumed } as EventDraft,
        ];
        const r = await transact(
          [{ to: { stream, expected: state.head, fence }, group }],
          ctx,
          () => LEDGER_PRODUCER,
          {
            lease: {
              holder,
              leaseMs: ms,
              from: state.fence,
              expected: l ?? null,
              ...(ask.force ? { force: true } : {}),
            },
          },
        );
        if (r.ok) {
          // A writer that takes over starts from the store's committed set, never the old writer's staging (REQ-RUN-219).
          const w = await leased(
            stream,
            ctx,
            (r.value[0] as AppendReceipt).head,
            fence,
            holder,
            staging(await erasureScopeOf(ctx.conversation, linkOf(first?.payload as CreatedLinks))),
          );
          return ok({ writer: w, lease: w.lease, resumed });
        }
        const e = r.error.error;
        if (!(
          e.code === "superseded" ||
          e.code === "conflict" ||
          (e.code === "unavailable" && e.cause === "lease_changed")
        )) {
          // A resume or an unpark in a frozen scope waits on the erasure's cancellation hold (T83).
          const hold = e.code === "refused" && e.detail.code === "erasure_hold";
          return err({
            code: "unavailable",
            cause: e.code === "unavailable" ? e.cause : hold ? "erasure_hold" : e.code,
          });
        }
      }
      return err({ code: "unavailable", cause: "takeover_contended" });
    },
    async migrate(options = {}) {
      const versions = store.versions?.();
      const pending = versions?.pending ?? [];
      const current = versions?.current;
      const raising = current
        ? pending.find((m) => m.minWriter > current.minWriter || m.minReader > current.minReader)
        : undefined;
      if (raising && !options.fence) {
        return err({ code: "maintenance_fence_required", step: raising.version });
      }
      const step = (m: StoreMigration, generation?: number) =>
        maintain(
          "ledger.migration.step_applied",
          {
            version: m.version,
            from: m.version - 1,
            minWriter: m.minWriter,
            minReader: m.minReader,
            fenced: generation !== undefined,
            ...(generation !== undefined ? { generation } : {}),
          },
          {
            migration: m,
            ...(generation !== undefined ? { maintenance: { generation, fenced: true } } : {}),
          },
        );
      if (!options.fence) {
        const applied: number[] = [];
        for (const m of pending) {
          const r = await step(m);
          if (!r.ok) {
            return err({ code: "refused", error: r.error.error, step: m.version });
          }
          applied.push(m.version);
        }
        return ok({ applied });
      }
      const drainMs = options.drainMs ?? 2 * leaseMs;
      // A fence still taken is a migration that stopped between its commits: it resumes under that generation, from the committed step (X3 §5.1).
      const now = await store.maintenance();
      const generation = now.fenced ? now.generation : now.generation + 1;
      const taken = now.fenced
        ? ok([])
        : await maintain(
            "ledger.maintenance.fence_taken",
            { generation, purpose: "migration", drainMs },
            { maintenance: { generation, fenced: true } },
          );
      if (!taken.ok) {
        return err({ code: "refused", error: taken.error.error });
      }
      const release = (outcome: "completed" | "drain_timeout" | "step_refused", steps: number) =>
        maintain(
          "ledger.maintenance.fence_released",
          { generation, outcome, steps },
          { maintenance: { generation, fenced: false } },
        );
      const live = await drain(
        store.now() + drainMs,
        options.pollMs ?? Math.min(1000, drainMs || 1),
      );
      if (live > 0) {
        return (
          await release("drain_timeout", 0),
          err({ code: "drain_timeout", live, generation })
        );
      }
      const applied: number[] = [];
      for (const m of pending) {
        const r = await step(m, generation);
        if (!r.ok) {
          return (
            await release("step_refused", applied.length),
            err({ code: "refused", error: r.error.error, step: m.version })
          );
        }
        applied.push(m.version);
      }
      const released = await release("completed", applied.length);
      return released.ok
        ? ok({ applied, generation })
        : err({ code: "refused", error: released.error.error });
    },
    transact: (groups, context) => transact(groups, context),
    async open() {
      const now = store.now();
      const unreleased = (l: LeaseRecord) =>
        holderDead(host, l.holder) ? "holder_dead" : now >= l.expiresAt ? "expired" : "live";
      return (await store.leases()).flatMap(({ stream, lease: l }) =>
        stream.kind !== "run"
          ? []
          : [
              {
                run: stream.ref,
                lease: l.released ? "released" : unreleased(l),
                holder: l.holder,
                expiresAt: iso(l.expiresAt),
              } as OpenRun,
            ],
      );
    },
    onCommit(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    system: () => takeSystem(false),
    async verify(stream, options = {}) {
      const anchor = options.anchor ?? emptyHead(stream);
      if (!sameScope(scopeOf(stream), store.scope)) {
        return {
          kind: "broken",
          from: anchor.seq,
          firstBad: anchor.seq + 1,
          reason: "scope_mismatch",
          checked: 0,
        };
      }
      // The head is read first and the records up to it, so a commit landing meanwhile is not read as a break.
      const head = (await store.state(stream)).head;
      // A recovered stream chains from the genesis of the stream as first written, in its origin store (REQ-PLAT-306).
      let from = anchor;
      if (!options.anchor) {
        for await (const e of store.read(stream, { until: 1 })) {
          from = emptyHead(e.stream);
        }
      }
      return verifyChain(store.read(stream, { after: from.seq, until: head.seq }), from, head);
    },
  };
  GOVERNANCE_WRITERS.set(ledger, () => takeSystem(true));
  SYSTEM_INDEXES.set(ledger, () => systemIndex());
  return ledger;
}
