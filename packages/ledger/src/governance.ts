/**
 * The ledger's governance module (SD-071; T71; spec §2.6 and §5.1; R2 §7.1, §7.4; REQ-RUN-222, -225,
 * -227, REQ-ARCH-929). Every fact it records is on the system stream, through `RunLedger.system()`:
 * - **The scope freeze/quiesce primitive** (`quiesce`), the only one, which T83's erase coordinator
 *   calls. It refuses a scope with open runs unless `cancelRuns` is given; otherwise it records the
 *   freeze (`data.erase.frozen`) first, then takes over and cancels each released or dead holder's run,
 *   asks each live holder to stop, and stays `blocked` while any stop is unobserved.
 * - **`erase`**: once quiesced, destroys each scope's keys (the scope and every scope the provenance
 *   index copied it to) through `Keystore.destroy`, whose recorder appends `ledger.erasure.applied` from
 *   the injected body builder and deletes the scope's reachable ciphertext in the same commit, before
 *   custody answers (D-T50-4). Reads of the scope then answer `erased`.
 * - **`redact`**: a post-capture redaction; the target's ciphertext is deleted beside
 *   `ledger.redaction.applied`, and the old ref reads `redacted` with its replacement.
 * - **The provenance index at C0** (gap MAP-RUN G-3): the system stream's `data.copy.published` records.
 *   `copy` commits an in-store copy's blobs with its record, and `exportRuns` records every export with
 *   its destination, its profile's digest and its loss report's digest.
 * - **Retention policy changes** (T84; SD-125): `override` and `restrict`, each an authorized,
 *   versioned `data.policy.changed` over `retention.ts`'s finite defaults, under the deployment ceilings.
 * - **The recovery hold** (T84; REQ-PLAT-514): a restored store's `holdRestored` records its fresh
 *   installation and credential generations, its source's fence and the latest deletion journal it
 *   carried in, and `releaseHold` records the operator's release, both on the store's one exempt lane.
 * With T83's erase coordinator (`erase.ts`) it is the governance module, the one writer of the `data.*`
 * facts (gap MAP-AUTH R6): it appends through the ledger's governance writer, which no other writer holds.
 */
import {
  type AmbientDeps,
  type CallOptions,
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type EventRef,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  type StreamRef,
  ambient,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type {
  CopyPublishedBody,
  EraseFrozenBody,
  ErasureAppliedBody,
  ErasureScopeRef,
  KeyDestructionProof,
  PolicyChangedBody,
  PrincipalAuthSession,
  ScopeFreeze,
} from "@heniochos/contracts/authority";
import type { ContextCompactionRecordedBody } from "@heniochos/contracts/harness";
import type { ContentResult, ErasureScope, EventDraft, Redactor } from "@heniochos/contracts/run";
import {
  CONTENT_EPOCH,
  type KeystoreProvider,
  REQUEST_MANIFEST_MEDIA_TYPE,
  credentialRedactor,
  isArtifactRef,
} from "./content.js";
import { HEADER_SCHEMAS, TERMINAL_KINDS } from "./header.js";
import { uuidv7 } from "./ids.js";
import {
  type LedgerWriter,
  type OpenRun,
  type RunLedger,
  type SystemWriter,
  governanceSystem,
  systemIndexOf,
} from "./ledger.js";
import {
  DEFAULT_RETENTION_CEILINGS,
  type GovernanceAuthorize,
  type GovernancePolicy,
  type OverrideRequest,
  type PolicyChange,
  type RestrictionRequest,
  type RetentionCeilings,
  checkOverride,
  checkRestriction,
  foldPolicy,
  nextPolicyVersion,
  readGovernance,
} from "./retention.js";
import { type SystemIndex, scopeKey, systemStream } from "./system.js";

const PART = "ledger";
const LEDGER = [{ part: PART }];
const CODE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u;
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
/** The C0 caps the bodies state: holders a freeze inventories, scopes it reaches, refs a copy holds. */
export const GOVERNANCE_LIMITS = Object.freeze({ holders: 128, scopes: 16, copies: 16 });
/** The committed bodies of the kinds this module appends (`packages/contracts/schemas/ledger/`). */
export const GOVERNANCE_SCHEMAS = {
  "data.erase.frozen": {
    id: "heniochos/ledger/erase-frozen@1",
    digest: "sha256:51f5147a8963bbc6f4c3f0bfc08a74776f0e3ea1132306b3134b059c2c85870c",
  },
  "data.copy.published": {
    id: "heniochos/ledger/copy-published@1",
    digest: "sha256:5bcab2556a5abdd4ff63390dac8d4cd7413223ed48fae26b78a3021b7cd393c9",
  },
  "ledger.redaction.applied": {
    id: "heniochos/ledger/redaction-applied@1",
    digest: "sha256:b2632c7f9039d9c5d734eddc591634273828f279fd4a05665df1460fd396c69a",
  },
  "ledger.erasure.applied": {
    id: "heniochos/ledger/erasure-applied@1",
    digest: "sha256:d2620cb4e8f70f36fce3a46658b1ca8e2d9f963484ef32ccb2bc8e6dcf2cc21a",
  },
  "data.policy.changed": {
    id: "heniochos/ledger/policy-changed@1",
    digest: "sha256:586fc4f136223312d93b34d28589aafaa422231379543397215d880cdebec85c",
  },
} as const;
/** The rule a covering summary's suppression records, beside the redaction of an item it covers (L6 §6.5). */
export const SUMMARY_SUPPRESSED_RULE = "heniochos/redaction/summary-suppressed@1";
/**
 * An export profile (R2 §7.1 item 3): content `none` (the default) carries no captured content;
 * `include` reads it, passes it through `redactors` in order and needs T70's release decision.
 */
export interface ExportProfile {
  readonly id: string;
  readonly content: "none" | "include";
  readonly redactors?: readonly { readonly rule: string; readonly redactor: Redactor }[];
}
export const DEFAULT_EXPORT_PROFILE: ExportProfile = Object.freeze({
  id: "heniochos/export-profile/no-content@1",
  content: "none",
});
/** The profile a content export's provenance names (`recordContentExport`; ADR-324). */
const CONTENT_EXPORT_PROFILE = "heniochos/export-profile/content-release@1";
/** One field an export left out or changed: the record's run and position, the field's path, and why. */
export interface ExportLoss {
  readonly run: string;
  readonly seq: number;
  readonly path: readonly (string | number)[];
  readonly action: "dropped" | "redacted";
  readonly reason: string;
}
/** An export: the runs' metadata records, the included content, its loss report and its provenance record. */
export interface ExportBundle {
  readonly profile: string;
  readonly records: readonly EventEnvelope[];
  readonly content: readonly {
    readonly ref: ContentRef;
    readonly mediaType: string;
    readonly bytes: Uint8Array;
  }[];
  readonly losses: readonly ExportLoss[];
  readonly record: RecordRef;
}
/**
 * A restored store's ports (T84; REQ-PLAT-514; L6 §4.4), bound by the composition: custody's restore,
 * which regenerates the masters so no credential minted before it verifies; the original installation's
 * fence; and the latest deletion journal, the source store's system-stream records.
 */
export interface RestorePorts {
  credentials(
    installation: string,
    options?: CallOptions,
  ): Promise<Result<{ readonly generation: number }, Refusal>>;
  source(
    options?: CallOptions,
  ): Promise<
    { readonly kind: "fenced"; readonly evidence: Digest } | { readonly kind: "unproven" }
  >;
  journal(options?: CallOptions): Promise<readonly EventEnvelope[] | "unavailable">;
}
/** What a redaction claims: current reads denied and the controlled ciphertext deleted; backups keep a residual (L6 §6.5). */
export interface RedactionAssurance {
  readonly reads: "denied";
  readonly ciphertext: "deleted";
  readonly backups: "residual";
}
export interface GovernanceDeps<Receipt> extends AmbientDeps {
  /** The custody port each scope's keys are destroyed through: one port, or one per scope. */
  readonly keystore: KeystoreProvider;
  /** Builds `ledger.erasure.applied` from custody's receipt; the composition binds keystore's `erasureAppliedBody` (D-T50-4). */
  readonly erasureBody: (
    receipt: Receipt,
    record: { readonly reason: string; readonly by: string },
  ) => Result<ErasureAppliedBody, Refusal>;
  /** Asks a live run's holder to stop (the kernel's cancel, bound by the composition). */
  readonly stop?: (run: RunRef) => void | Promise<void>;
  /** T70's release decisions: whether a current plaintext export decision covers a ref for a recipient and route. */
  readonly release?: {
    covers(ref: ContentRef, to: { readonly recipient: string; readonly route: string }): boolean;
  };
  /** Current authority for a policy change (T31's ports, bound by the composition); without it every change is refused. */
  readonly authorize?: GovernanceAuthorize;
  /** The deployment ceilings (default `DEFAULT_RETENTION_CEILINGS`). */
  readonly ceilings?: RetentionCeilings;
  /** A restored store's ports, for its recovery hold. */
  readonly restore?: RestorePorts;
}
export interface QuiesceRequest {
  readonly scope: ErasureScopeRef;
  /** A snake_case reason code. */
  readonly reason: string;
  readonly by: string;
  /** Cancel the scope's live and suspended runs (REQ-ARCH-929); without it an in-use scope is refused. */
  readonly cancelRuns?: boolean;
  /** T83's erase operation, when one runs it. */
  readonly operation?: string;
}
/** One holder's observed stop: the record that fenced it out (or its run's own end) and the cancel that released the run. */
export interface HolderStop {
  readonly holder: string;
  readonly run: RunRef;
  readonly stopped: RecordRef;
  readonly released: RecordRef;
}
export type QuiesceOutcome =
  | {
      readonly kind: "quiesced";
      readonly freezes: readonly ScopeFreeze[];
      readonly stops: readonly HolderStop[];
    }
  | {
      readonly kind: "blocked";
      readonly freeze: ScopeFreeze;
      readonly unresolved: readonly RunRef[];
    };
export type EraseOutcome =
  | {
      readonly kind: "erased";
      readonly erased: readonly {
        readonly scope: ErasureScopeRef;
        readonly record: RecordRef;
        readonly deleted: number;
      }[];
      /** Exports that carried the scope's content out of the store, which erasure cannot reach (R2 §7.4). */
      readonly external: readonly RecordRef[];
    }
  | { readonly kind: "blocked"; readonly unresolved: readonly RunRef[] };
export interface Governance {
  quiesce(request: QuiesceRequest, options?: CallOptions): Promise<Result<QuiesceOutcome, Refusal>>;
  erase(
    request: QuiesceRequest & { readonly rootExclusion: KeyDestructionProof["rootExclusion"] },
    options?: CallOptions,
  ): Promise<Result<EraseOutcome, Refusal>>;
  /**
   * Redacts one captured item, and suppresses in the same commit every summary whose covered span
   * holds it. A `backup_wide` claim is refused `shared_key_retained`: the scope's shared key still
   * decrypts old copies of the item, so a redaction claims only denied reads and deleted ciphertext.
   */
  redact(request: {
    readonly target: { readonly run: RunRef; readonly seq: number; readonly hash: Digest };
    readonly ref: ContentRef;
    readonly rule: string;
    readonly by: string;
    readonly redactor?: Redactor;
    readonly claim?: "current" | "backup_wide";
  }): Promise<
    Result<
      {
        readonly replacement: ContentRef;
        readonly record: RecordRef;
        readonly suppressed: readonly RecordRef[];
        readonly assurance: RedactionAssurance;
      },
      Refusal
    >
  >;
  copy(
    refs: readonly ContentRef[],
    to: ErasureScope,
    record: { readonly by: string; readonly purpose: string },
  ): Promise<Result<{ readonly refs: readonly ContentRef[]; readonly record: RecordRef }, Refusal>>;
  exportRuns(request: {
    readonly runs: readonly RunRef[];
    readonly destination: {
      readonly id: string;
      readonly recipient: string;
      readonly route: string;
    };
    readonly profile?: ExportProfile;
    readonly by: string;
    readonly purpose: string;
  }): Promise<Result<ExportBundle, Refusal>>;
  /** The store's governance policy now: its version, the class expiries, ceilings, restrictions and any recovery hold. */
  policy(): Promise<GovernancePolicy>;
  /** Sets one class's finite expiry, an authorized decision on the version it names, recorded as `data.policy.changed`. */
  override(
    request: OverrideRequest,
    options?: CallOptions,
  ): Promise<Result<{ readonly version: Digest; readonly record: RecordRef }, Refusal>>;
  /** Holds one scope until a finite review instant: a separate decision from an override, with its own authority. */
  restrict(
    request: RestrictionRequest,
    options?: CallOptions,
  ): Promise<Result<{ readonly version: Digest; readonly record: RecordRef }, Refusal>>;
  /** Records a restored store's recovery hold, once: its fresh generations, source fence and carried deletion journal. */
  holdRestored(
    request: { readonly session: PrincipalAuthSession },
    options?: CallOptions,
  ): Promise<Result<NonNullable<GovernancePolicy["hold"]>, Refusal>>;
  /** Records the operator's release of the hold, refused while the journal was unavailable or the source unfenced. */
  releaseHold(
    request: { readonly session: PrincipalAuthSession; readonly reason: string },
    options?: CallOptions,
  ): Promise<Result<RecordRef, Refusal>>;
}

const no = <T>(
  code: string,
  why: string,
  path: readonly (string | number)[] = [],
): Result<T, Refusal> => err(refusal(code, why, path));
const failed = (e: { readonly code: string }) =>
  refusal("system_append_failed", `the system stream refused the record (${e.code})`);
const scopeOfRef = (r: ContentRef): ErasureScopeRef =>
  ({ scope: r.origin, erasureScope: r.erasureScope }) as ErasureScopeRef;
const same = (a: ErasureScopeRef, b: ErasureScopeRef): boolean => scopeKey(a, 0) === scopeKey(b, 0);
const at = (stream: StreamRef, head: { readonly seq: number; readonly hash: Digest }): RecordRef =>
  ({ stream, seq: head.seq, hash: head.hash }) as RecordRef;
/** A request manifest's chunk digests; any other read, and a manifest that is not JSON, names none. */
function chunksOf(read: ContentResult): string[] {
  if (read.state !== "ok" || read.mediaType !== REQUEST_MANIFEST_MEDIA_TYPE) {
    return [];
  }
  try {
    const m = JSON.parse(new TextDecoder().decode(read.bytes)) as {
      readonly chunks?: readonly { readonly digest?: unknown }[];
    };
    return (m.chunks ?? []).flatMap((c) => (typeof c.digest === "string" ? [c.digest] : []));
  } catch {
    return [];
  }
}
/** Every captured-content ref in `value`, with its path. */
function refsIn(
  value: unknown,
  path: (string | number)[] = [],
  out: { path: (string | number)[]; ref: ContentRef }[] = [],
): typeof out {
  if (isArtifactRef(value)) {
    if (value.digestDomain === "keyed-content@1") {
      out.push({ path, ref: value as ContentRef });
    }
  } else if (Array.isArray(value)) {
    value.forEach((x, i) => refsIn(x, [...path, i], out));
  } else if (typeof value === "object" && value !== null) {
    for (const [k, x] of Object.entries(value)) {
      refsIn(x, [...path, k], out);
    }
  }
  return out;
}

/** Takes over a stopped holder's run and cancels it, its reason captured; a run that turned live or closed meanwhile is left as it is. Whether the cancel committed. */
export async function cancelRun(ledger: RunLedger, run: RunRef, reason: string): Promise<boolean> {
  const t = await ledger.acquire(run, LEDGER);
  if (!t.ok) {
    return false;
  }
  const w: LedgerWriter = t.value.writer;
  const why = await w.content.capture({
    bytes: new TextEncoder().encode(`erasure: ${reason}`),
    mediaType: "text/plain",
  });
  if (!why.ok) {
    return false;
  }
  const done = await w.tryAppend([
    {
      kind: "ledger.run.cancelled",
      schema: HEADER_SCHEMAS.terminal,
      payload: { kind: "cancelled", by: "operator", reason: why.value.ref, cause: "operator" },
    } as EventDraft,
  ]);
  return done.ok;
}

/**
 * Records one content export in the provenance index (T94l; D-T79-7; REQ-RUN-227; ADR-324): the
 * engine's `content/export`, a selection released to an external destination under T70's recorded
 * decision, as one `data.copy.published` on the system stream through the governance writer. Its
 * sources are the delivered items' erasure scopes (the first `items` of the selection), none for a
 * reference-only export; its `profile` digest binds the content-release profile, the delivery and the
 * decision record; its `lossReport` digest names each selected item that did not leave as plaintext.
 * A selection over the body's 16 source scopes is refused `bounds_exceeded` before any append.
 */
export async function recordContentExport(
  ledger: RunLedger,
  record: {
    readonly decision: RecordRef;
    readonly destination: string;
    readonly delivery: "plaintext" | "reference-only";
    readonly selection: readonly ContentRef[];
    readonly items: number;
    readonly by: string;
    readonly purpose: string;
  },
): Promise<Result<RecordRef, Refusal>> {
  if (
    !ID.test(record?.destination ?? "") ||
    !ID.test(record.by ?? "") ||
    !CODE.test(record.purpose ?? "") ||
    (record.delivery !== "plaintext" && record.delivery !== "reference-only") ||
    !Array.isArray(record.selection) ||
    record.selection.length === 0 ||
    !Number.isSafeInteger(record.items) ||
    record.items < 0 ||
    record.items > (record.delivery === "plaintext" ? record.selection.length : 0)
  ) {
    return no(
      "request_invalid",
      "an export's provenance names its destination, principal, purpose code and delivered items",
    );
  }
  const selection: readonly ContentRef[] = record.selection;
  const { items, delivery } = record;
  const scopes = (refs: readonly ContentRef[]) =>
    refs.map(scopeOfRef).filter((s, i, a) => a.findIndex((x) => same(x, s)) === i);
  if (scopes(selection).length > GOVERNANCE_LIMITS.scopes) {
    return no("bounds_exceeded", "a C0 export's selection reaches at most 16 erasure scopes", [
      "selection",
    ]);
  }
  const { stream, seq, hash } = record.decision;
  const losses = selection.slice(items).map((ref, n) => ({
    item: items + n,
    digest: ref.digest,
    reason: delivery === "plaintext" ? "not_delivered" : "reference_only",
  }));
  const body = {
    sources: scopes(selection.slice(0, items)),
    destination: {
      kind: "external",
      id: record.destination,
      profile: unwrap(
        digest({ id: CONTENT_EXPORT_PROFILE, delivery, decision: { stream, seq, hash } }),
        PART,
      ),
      lossReport: unwrap(digest(losses), PART),
    },
    copies: [],
    items,
    by: record.by,
    purpose: record.purpose,
  } as unknown as CopyPublishedBody;
  const w = await governanceSystem(ledger);
  if (!w.ok) {
    return err(failed(w.error));
  }
  const kind = "data.copy.published";
  const r = await w.value.tryAppend([
    { kind, schema: GOVERNANCE_SCHEMAS[kind], payload: body } as EventDraft,
  ]);
  if (!r.ok) {
    const frozen = r.error.code === "refused" && r.error.detail.code === "scope_frozen";
    return err(frozen ? r.error.detail : failed(r.error));
  }
  return ok(at(systemStream(ledger.reader.scope), r.value.head));
}

/** The governance module over `ledger`, destroying keys through `deps.keystore`. */
export function createGovernance<Receipt>(
  ledger: RunLedger,
  deps: GovernanceDeps<Receipt>,
): Governance {
  const { reader } = ledger;
  const { clock } = ambient(deps);
  const ids = deps.ids ?? uuidv7({ clock });
  const ceilings = deps.ceilings ?? DEFAULT_RETENTION_CEILINGS;
  const sys = systemStream(reader.scope);
  // A restored store's index also folds its recovered system streams, the backup's deletion journal (T84).
  const index = (): Promise<SystemIndex> => systemIndexOf(ledger);
  const current = async (): Promise<GovernancePolicy> =>
    foldPolicy((await readGovernance(ledger)).own, ceilings);
  /** A stream as this store reads it: a run or recovery stream a restore carried here is read by its run id under this scope. */
  const readable = (s: StreamRef): StreamRef | undefined =>
    s.ref.scope.store === reader.scope.store
      ? s
      : s.kind === "control"
        ? undefined
        : ({ ...s, ref: { ...s.ref, scope: reader.scope } } as StreamRef);
  const writer = async (): Promise<Result<SystemWriter, Refusal>> => {
    const w = await governanceSystem(ledger);
    return w.ok ? w : err(failed(w.error));
  };
  /** Appends one group of `kind` records, one per payload, and answers their positions in order. */
  const appendAll = async (
    w: SystemWriter,
    kind: keyof typeof GOVERNANCE_SCHEMAS,
    payloads: readonly unknown[],
    erase?: readonly string[],
  ): Promise<Result<RecordRef[], Refusal>> => {
    const r = await w.tryAppend(
      payloads.map(
        (payload) => ({ kind, schema: GOVERNANCE_SCHEMAS[kind], payload }) as EventDraft,
      ),
      erase ? { erase } : {},
    );
    if (!r.ok) {
      // The generation guard's refusal is the caller's to read (T83): a copy of a frozen scope.
      const frozen = r.error.code === "refused" && r.error.detail.code === "scope_frozen";
      return err(frozen ? r.error.detail : failed(r.error));
    }
    if (payloads.length === 1) {
      return ok([at(sys, r.value.head)]);
    }
    const out: RecordRef[] = [];
    for await (const e of reader.stream(sys, { after: r.value.first - 1, until: r.value.last })) {
      out.push(at(sys, e));
    }
    return ok(out);
  };
  const append = async (
    w: SystemWriter,
    kind: keyof typeof GOVERNANCE_SCHEMAS,
    payload: unknown,
    erase?: readonly string[],
  ): Promise<Result<RecordRef, Refusal>> => {
    const r = await appendAll(w, kind, [payload], erase);
    return r.ok ? ok(r.value[0] as RecordRef) : r;
  };
  const valid = (r: { readonly reason?: string; readonly by: string; readonly purpose?: string }) =>
    ID.test(r.by) && [r.reason, r.purpose].every((c) => c === undefined || CODE.test(c));
  /** Current authority for a policy change, or its refusal: nothing is appended on a refusal. */
  const authorized = async (
    session: PrincipalAuthSession | undefined,
    change: PolicyChange["kind"],
    scopes: readonly ErasureScopeRef[],
    options?: CallOptions,
  ): Promise<Result<{ readonly principal: string }, Refusal>> =>
    deps.authorize && session
      ? deps
          .authorize({ session, action: "data.policy", change, scopes }, options)
          .catch(() => err(refusal("authority_unavailable", "the authority port failed")))
      : no("authority_unavailable", "a policy change needs current authority for data.policy");
  /** Records one policy change on version `base`, refused stale when another change landed first. */
  async function decide(
    base: Digest,
    change: PolicyChange,
    by: string,
    erase?: readonly string[],
  ): Promise<Result<{ readonly version: Digest; readonly record: RecordRef }, Refusal>> {
    const w = await writer();
    if (!w.ok) {
      return w;
    }
    if ((await current()).version !== base) {
      return no("policy_version_stale", "the policy changed since the decision's version", [
        "base",
      ]);
    }
    const version = nextPolicyVersion(base, change);
    const body: PolicyChangedBody = { version, previous: base, change, by } as PolicyChangedBody;
    const r = await append(w.value, "data.policy.changed", body, erase);
    return r.ok ? ok({ version, record: r.value }) : r;
  }
  /** The summaries fed by `target` (L6 §6.5): each compaction of its run whose covered span holds it, or holds one of those, with its still-readable summary. */
  async function summariesOver(target: {
    readonly run: RunRef;
    readonly seq: number;
  }): Promise<{ target: EventRef; ref: ContentRef }[]> {
    const fed = new Set([target.seq]);
    const out: { target: EventRef; ref: ContentRef }[] = [];
    for await (const e of reader.events(target.run)) {
      const b = e.payload as ContextCompactionRecordedBody;
      const span = e.kind === "context.compaction.recorded" ? b.covered : null;
      if (span?.from.event.run.run !== target.run.run) {
        continue;
      }
      if (!span || ![...fed].some((x) => x >= span.from.event.seq && x <= span.through.event.seq)) {
        continue;
      }
      fed.add(e.seq);
      for (const r of b.replacement) {
        if (r.kind === "summary" && (await reader.content(r.ref)).state === "ok") {
          out.push({
            target: { run: target.run, seq: e.seq, hash: e.hash } as EventRef,
            ref: r.ref,
          });
        }
      }
    }
    return out;
  }
  /** The scopes the provenance index copied `scope` into, transitively. */
  const copiesOf = (ix: SystemIndex, scope: ErasureScopeRef): ErasureScopeRef[] => {
    const out: ErasureScopeRef[] = [];
    const queue = [scope];
    for (let s = queue.shift(); s; s = queue.shift()) {
      for (const c of ix.copies) {
        const d = c.body.destination;
        if (
          d.kind === "scope" &&
          c.body.sources.some((x) => same(x, s)) &&
          !same(d.scope, scope) &&
          !out.some((x) => same(x, d.scope))
        ) {
          out.push(d.scope);
          queue.push(d.scope);
        }
      }
    }
    return out;
  };
  /** A holder's observed stop, from its run's records: the takeover that fenced it out, or the run's own end, and the run's terminal event. */
  async function stopOf(run: RunRef, holder: string): Promise<HolderStop | undefined> {
    let stopped: RecordRef | undefined;
    let last: EventEnvelope | undefined;
    for await (const e of reader.events(run)) {
      last = e;
      const previous = (e.payload as { readonly previous?: { readonly instance?: string } })
        .previous;
      if (e.kind === "ledger.run.resumed" && previous?.instance === holder) {
        stopped = at(e.stream, e);
      }
    }
    return last && TERMINAL_KINDS.includes(last.kind)
      ? { holder, run, stopped: stopped ?? at(last.stream, last), released: at(last.stream, last) }
      : undefined;
  }

  async function quiesce(request: QuiesceRequest): Promise<Result<QuiesceOutcome, Refusal>> {
    const scope = request?.scope;
    if (
      !scope ||
      scopeKey(scope, 0) !== scopeKey({ ...scope, scope: reader.scope }, 0) ||
      !valid(request) ||
      (request.operation !== undefined && !ID.test(request.operation))
    ) {
      return no(
        "request_invalid",
        "a quiesce names a scope of this store, a reason code and a principal",
      );
    }
    const inScope: OpenRun[] = [];
    for (const r of await ledger.open()) {
      if (same(await reader.erasureScope(r.run), scope)) {
        inScope.push(r);
      }
    }
    const ix = await index();
    let frozen = ix.frozen.get(scopeKey(scope, CONTENT_EPOCH));
    // Every pass needs the explicit cancelRuns while a run is open, a frozen scope's included.
    if (inScope.length > 0 && request.cancelRuns !== true) {
      return no(
        "scope_in_use",
        `the scope has ${inScope.length} open run(s); erasing it needs an explicit cancelRuns`,
        ["cancelRuns"],
      );
    }
    if (!frozen) {
      const copies = copiesOf(ix, scope);
      if (inScope.length > GOVERNANCE_LIMITS.holders || copies.length > GOVERNANCE_LIMITS.scopes) {
        return no(
          "bounds_exceeded",
          "a C0 freeze inventories at most 128 runs and 16 copied scopes",
        );
      }
      const body = {
        scope,
        epoch: CONTENT_EPOCH,
        copies,
        holders: inScope.map((r) => ({ holder: r.holder.instance, run: r.run.run })),
        cancelRuns: request.cancelRuns === true,
        reason: request.reason,
        by: request.by,
        ...(request.operation ? { operation: request.operation } : {}),
      } as unknown as EraseFrozenBody;
      const w = await writer();
      const by = w.ok ? await append(w.value, "data.erase.frozen", body) : w;
      if (!by.ok) {
        return by;
      }
      frozen = { by: by.value, body };
    }
    // Quiesce: a released or dead holder's run is taken over and cancelled; a live holder is asked to stop.
    const unresolved: RunRef[] = [];
    for (const r of inScope) {
      if (r.lease === "released" || r.lease === "holder_dead") {
        await cancelRun(ledger, r.run, request.reason);
      } else {
        await Promise.resolve(deps.stop?.(r.run)).catch(() => undefined);
      }
    }
    const holders = [
      ...frozen.body.holders.map((h) => ({
        holder: h.holder,
        run: { scope: reader.scope, run: h.run } as RunRef,
      })),
      ...inScope
        .filter((r) => !frozen.body.holders.some((h) => h.run === r.run.run))
        .map((r) => ({ holder: r.holder.instance, run: r.run })),
    ];
    const stops: HolderStop[] = [];
    for (const h of holders) {
      const s = await stopOf(h.run, h.holder);
      if (s) {
        stops.push(s);
      } else {
        unresolved.push(h.run);
      }
    }
    const freezeOf = (s: ErasureScopeRef): ScopeFreeze =>
      ({
        scope: s.scope,
        erasureScope: s.erasureScope,
        epoch: CONTENT_EPOCH,
        freeze: (frozen as { by: RecordRef }).by,
        holders: same(s, scope) ? holders.map((h) => h.holder) : [],
        registeredCopies: [],
        inFlightReservations: [],
      }) as ScopeFreeze;
    const freezes = [scope, ...frozen.body.copies].map(freezeOf);
    return ok(
      unresolved.length > 0
        ? { kind: "blocked", freeze: freezes[0] as ScopeFreeze, unresolved }
        : { kind: "quiesced", freezes, stops },
    );
  }

  /** The digests of every captured blob the store's records reach in `scope`, request chunks included, read before the keys go. */
  async function reachable(scope: ErasureScopeRef): Promise<string[]> {
    const out = new Set<string>();
    for (const stream of (await reader.streams()).flatMap((s) => readable(s) ?? [])) {
      for await (const e of reader.stream(stream)) {
        for (const { ref } of refsIn(e.payload)) {
          if (!same(scopeOfRef(ref), scope) || out.has(ref.digest)) {
            continue;
          }
          out.add(ref.digest);
          chunksOf(await reader.content(ref)).forEach((d) => out.add(d));
        }
      }
    }
    return [...out];
  }

  return {
    quiesce: (request) => quiesce(request),
    async erase(request, options) {
      const q = await quiesce(request);
      if (!q.ok || q.value.kind === "blocked") {
        return q.ok && q.value.kind === "blocked"
          ? ok({ kind: "blocked", unresolved: q.value.unresolved })
          : (q as Result<never, Refusal>);
      }
      const { freezes, stops } = q.value;
      const ix = await index();
      const w = await writer();
      if (!w.ok) {
        return w;
      }
      const erased: { scope: ErasureScopeRef; record: RecordRef; deleted: number }[] = [];
      for (const f of freezes) {
        const s = { scope: f.scope, erasureScope: f.erasureScope } as ErasureScopeRef;
        const done = ix.erased.get(scopeKey(s, f.epoch));
        if (done) {
          erased.push({ scope: s, record: done, deleted: 0 });
          continue;
        }
        const digests = await reachable(s);
        let record: RecordRef | undefined;
        // The receipt is recorded, with the ciphertext deleted, before custody answers the destroy.
        const evidence = {
          holders: stops
            .filter((h) => (f.holders as readonly string[]).includes(h.holder))
            .map((h) => ({ holder: h.holder, stopped: h.stopped, released: h.released })),
          rootExclusion: request.rootExclusion,
          record: async (receipt: Receipt): Promise<RecordRef | Refusal> => {
            const body = deps.erasureBody(receipt, { reason: request.reason, by: request.by });
            if (!body.ok) {
              return body.error;
            }
            const r = await append(w.value, "ledger.erasure.applied", body.value, digests);
            record = r.ok ? r.value : undefined;
            return r.ok ? r.value : r.error;
          },
        };
        const port = typeof deps.keystore === "function" ? deps.keystore(s) : deps.keystore;
        const destroyed = port
          ? await port
              .destroy(f, { ...options, evidence } as CallOptions)
              .catch(() => refusal("keystore_unavailable", "the Keystore port failed"))
          : refusal(
              "keystore_unavailable",
              "a scope's keys are destroyed through its Keystore port",
            );
        if (destroyed.kind !== "destroyed" || !record) {
          return err(destroyed.kind === "destroyed" ? failed({ code: "unrecorded" }) : destroyed);
        }
        erased.push({ scope: s, record, deleted: digests.length });
      }
      const reached = erased.map((e) => e.scope);
      const external = ix.copies
        .filter(
          (c) =>
            c.body.destination.kind === "external" &&
            c.body.sources.some((x) => reached.some((y) => same(x, y))),
        )
        .map((c) => c.by);
      return ok({ kind: "erased", erased, external });
    },
    async redact(request) {
      const { target, ref } = request ?? {};
      if (!valid(request) || !/^[a-z][a-z0-9./_@-]{0,127}$/u.test(request.rule ?? "")) {
        return no("request_invalid", "a redaction names its rule and principal");
      }
      // Per-item redaction cannot erase an old backup copy while the scope's shared key is retained (L6 §6.5).
      if (request.claim === "backup_wide") {
        return no(
          "shared_key_retained",
          "a redaction claims denied reads and deleted ciphertext only: the scope's retained shared key still decrypts old backup copies, and whole-scope erasure is the strong mechanism",
          ["claim"],
        );
      }
      const event = await reader.get(target as EventRef);
      if (!event || !refsIn(event.payload).some((x) => x.ref.digest === ref?.digest)) {
        return no(
          "redaction_target_invalid",
          "the target is a committed event that references the ref",
          ["target"],
        );
      }
      const old = await reader.content(ref);
      if (old.state !== "ok") {
        return no("content_unreadable", `the ref reads ${old.state}`, ["ref"]);
      }
      if (old.mediaType === REQUEST_MANIFEST_MEDIA_TYPE) {
        return no(
          "redaction_unsupported",
          "a request body is redacted chunk by chunk, not by its manifest",
          ["ref"],
        );
      }
      const w = await writer();
      if (!w.ok) {
        return w;
      }
      const out = await (request.redactor ?? credentialRedactor()).redact(old.bytes);
      const captured = await w.value
        .content(scopeOfRef(ref))
        .capture({ bytes: out.bytes, mediaType: old.mediaType });
      if (!captured.ok) {
        return captured;
      }
      const replacement = captured.value.ref as ContentRef;
      if (replacement.digest === ref.digest) {
        return no("redaction_noop", "the redactor left the content unchanged", ["redactor"]);
      }
      const body = { target, ref, replacement, rule: request.rule, by: request.by };
      // Every summary over the item is suppressed in the same commit, before any new assembly, read or export.
      const over = await summariesOver(target);
      const suppress = over.map((x) => ({ ...x, rule: SUMMARY_SUPPRESSED_RULE, by: request.by }));
      const r = await appendAll(
        w.value,
        "ledger.redaction.applied",
        [body, ...suppress],
        [ref.digest, ...over.map((x) => x.ref.digest)],
      );
      return r.ok
        ? ok({
            replacement,
            record: r.value[0] as RecordRef,
            suppressed: r.value.slice(1),
            assurance: { reads: "denied", ciphertext: "deleted", backups: "residual" },
          })
        : r;
    },
    async copy(refs, to, record) {
      if (!valid(record) || refs.length === 0 || refs.length > GOVERNANCE_LIMITS.copies) {
        return no("request_invalid", "a copy names 1 to 16 refs, a principal and a purpose code");
      }
      const w = await writer();
      if (!w.ok) {
        return w;
      }
      const out: { from: ContentRef; to: ContentRef }[] = [];
      let target: ErasureScopeRef | undefined;
      for (const ref of refs) {
        const c = await w.value.content(scopeOfRef(ref)).copy(ref, to);
        if (!c.ok) {
          return c;
        }
        target = c.value.provenance.scope;
        out.push({ from: ref, to: c.value.ref });
      }
      const sources = refs
        .map(scopeOfRef)
        .filter((s, i, a) => a.findIndex((x) => same(x, s)) === i);
      const body = {
        sources,
        destination: { kind: "scope", scope: target },
        copies: out,
        items: out.length,
        by: record.by,
        purpose: record.purpose,
      } as unknown as CopyPublishedBody;
      const r = await append(w.value, "data.copy.published", body);
      return r.ok ? ok({ refs: out.map((c) => c.to), record: r.value }) : r;
    },
    async exportRuns(request) {
      const profile = request.profile ?? DEFAULT_EXPORT_PROFILE;
      const { destination } = request;
      if (!valid(request) || !ID.test(destination?.id ?? "") || request.runs.length === 0) {
        return no(
          "request_invalid",
          "an export names its runs, a destination, a principal and a purpose code",
        );
      }
      const records: EventEnvelope[] = [];
      for (const run of request.runs) {
        for await (const e of reader.events(run)) {
          records.push(e);
        }
      }
      const found = records.flatMap((e) =>
        refsIn(e.payload, ["payload"]).map((x) => ({ e, ...x })),
      );
      const include = profile.content === "include";
      // Content-bearing exports are governed by T70's decision: every included ref needs one, or nothing leaves.
      const uncovered = found.find(
        (x) => include && deps.release?.covers(x.ref, destination) !== true,
      );
      if (uncovered) {
        return no(
          "release_required",
          "a content-bearing export needs a current release decision for every item",
          ["runs", uncovered.e.seq],
        );
      }
      const losses: ExportLoss[] = [];
      const content: ExportBundle["content"][number][] = [];
      const loss = (x: (typeof found)[number], action: ExportLoss["action"], reason: string) =>
        losses.push({
          run: (x.e.stream.ref as { run?: string }).run ?? "",
          seq: x.e.seq,
          path: x.path,
          action,
          reason,
        });
      for (const x of found) {
        const read = include ? await reader.content(x.ref) : undefined;
        if (read?.state !== "ok") {
          loss(x, "dropped", read ? read.state : "profile_excludes_content");
          continue;
        }
        let bytes = read.bytes;
        for (const { rule, redactor } of profile.redactors ?? []) {
          const r = await redactor.redact(bytes);
          if (r.losses.length > 0) {
            loss(x, "redacted", rule);
          }
          bytes = r.bytes;
        }
        content.push({ ref: x.ref, mediaType: read.mediaType, bytes });
      }
      // The sources are the scopes whose content left: a metadata-only export carried none.
      const sources = content
        .map((x) => scopeOfRef(x.ref))
        .filter((s, i, a) => a.findIndex((y) => same(y, s)) === i);
      if (sources.length > GOVERNANCE_LIMITS.scopes) {
        return no("bounds_exceeded", "a C0 export reads at most 16 erasure scopes");
      }
      const w = await writer();
      if (!w.ok) {
        return w;
      }
      const body = {
        sources,
        destination: {
          kind: "external",
          id: destination.id,
          profile: unwrap(
            digest({
              id: profile.id,
              content: profile.content,
              rules: (profile.redactors ?? []).map((r) => r.rule),
            }),
            PART,
          ),
          lossReport: unwrap(digest(losses), PART),
        },
        copies: [],
        items: content.length,
        by: request.by,
        purpose: request.purpose,
      } as unknown as CopyPublishedBody;
      const r = await append(w.value, "data.copy.published", body);
      return r.ok ? ok({ profile: profile.id, records, content, losses, record: r.value }) : r;
    },
    policy: current,
    async override(request, options) {
      const who = await authorized(request?.session, "retention", [], options);
      if (!who.ok) {
        return who;
      }
      const policy = await current();
      const change = checkOverride(policy, request ?? {});
      return change.ok ? decide(policy.version, change.value, who.value.principal) : change;
    },
    async restrict(request, options) {
      const scope = request?.scope;
      if (!scope || scopeKey(scope, 0) !== scopeKey({ ...scope, scope: reader.scope }, 0)) {
        return no("request_invalid", "a restriction holds a scope of this store", ["scope"]);
      }
      const who = await authorized(request.session, "restriction", [scope], options);
      if (!who.ok) {
        return who;
      }
      const policy = await current();
      const change = checkRestriction(policy, request, clock.now());
      return change.ok ? decide(policy.version, change.value, who.value.principal) : change;
    },
    async holdRestored(request, options) {
      const policy = await current();
      if (policy.hold) {
        return ok(policy.hold);
      }
      const ports = deps.restore;
      const restoredFrom = [
        ...new Set((await reader.streams()).map((s) => s.ref.scope.store as string)),
      ].filter((x) => x !== reader.scope.store);
      if (!ledger.describe().recoveryHold || restoredFrom.length === 0 || !ports) {
        return no(
          ports ? "not_restored" : "seam_missing",
          "a recovery hold is recorded once, by a restored store in hold, through its restore ports",
        );
      }
      const who = await authorized(request?.session, "recovery_hold", [], options);
      if (!who.ok) {
        return who;
      }
      // The fresh installation generation, then custody's regenerated credentials, the source's fence and the latest journal.
      const installation = ids.next();
      const minted = await ports
        .credentials(installation, options)
        .catch(() => err(refusal("credentials_unavailable", "custody's restore failed")));
      if (
        !minted.ok ||
        !Number.isSafeInteger(minted.value.generation) ||
        minted.value.generation < 1
      ) {
        return minted.ok
          ? no("credentials_unavailable", "custody named no new generation")
          : minted;
      }
      const source = await ports.source(options).catch(() => ({ kind: "unproven" }) as const);
      const latest = await ports.journal(options).catch(() => "unavailable" as const);
      const ofSource = (e: EventEnvelope) =>
        e.stream.kind === "control" &&
        restoredFrom.includes(e.stream.ref.scope.store) &&
        e.stream.ref.stream === "maintenance";
      if (latest !== "unavailable" && !latest.every(ofSource)) {
        return no("journal_mismatch", "the deletion journal is the source store's system stream");
      }
      // Every erasure and redaction the latest journal holds that the backup lacks is carried in, its restored ciphertext deleted.
      const ix = await index();
      const erased: { scope: ErasureScopeRef; epoch: number }[] = [];
      const redacted = new Set<string>();
      for (const e of latest === "unavailable" ? [] : latest) {
        if (e.kind === "ledger.erasure.applied") {
          const b = e.payload as ErasureAppliedBody;
          const key = scopeKey(b.scope, b.epoch);
          if (!ix.erased.has(key) && !erased.some((x) => scopeKey(x.scope, x.epoch) === key)) {
            erased.push({ scope: b.scope, epoch: b.epoch });
          }
        } else if (e.kind === "ledger.redaction.applied") {
          const d = (e.payload as { readonly ref: ContentRef }).ref.digest;
          if (!ix.redacted.has(d)) {
            redacted.add(d);
          }
        }
      }
      if (erased.length > GOVERNANCE_LIMITS.scopes || redacted.size > 64) {
        return no(
          "bounds_exceeded",
          "a C0 hold carries at most 16 erased scopes and 64 redactions",
        );
      }
      const removed = [...redacted];
      for (const x of erased) {
        removed.push(...(await reachable(x.scope)));
      }
      const change = {
        kind: "recovery_hold",
        restoredFrom,
        installation,
        credentials: minted.value.generation,
        source:
          source.kind === "fenced"
            ? { state: "fenced", evidence: source.evidence }
            : { state: "unproven" },
        journal:
          latest === "unavailable"
            ? { state: "unavailable" }
            : {
                state: "checked",
                head: latest.at(-1)?.hash ?? unwrap(digest([]), PART),
                erased,
                redacted: [...redacted],
              },
        open: (await ledger.open()).filter((r) => r.run.scope.store !== reader.scope.store).length,
      } as unknown as PolicyChange;
      const r = await decide(policy.version, change, who.value.principal, [...new Set(removed)]);
      const hold = r.ok ? (await current()).hold : undefined;
      return hold ? ok(hold) : r.ok ? no("hold_unrecorded", "the hold was not read back") : r;
    },
    async releaseHold(request, options) {
      const policy = await current();
      const hold = policy.hold;
      if (!hold || hold.released) {
        return hold?.released
          ? ok(hold.released)
          : no("hold_missing", "a release names a recorded recovery hold");
      }
      const who = await authorized(request?.session, "recovery_release", [], options);
      if (!who.ok) {
        return who;
      }
      // No write-capable admission before the journal is checked and the source installation fenced (L6 §4.4).
      if (hold.change.journal.state !== "checked") {
        return no("journal_unavailable", "the latest deletion journal was unavailable at restore");
      }
      if (hold.change.source.state !== "fenced") {
        return no("source_unfenced", "the source installation is not proven fenced or retired");
      }
      if (!CODE.test(request.reason ?? "")) {
        return no("request_invalid", "a release names a reason code", ["reason"]);
      }
      const change = { kind: "recovery_release", hold: hold.record, reason: request.reason };
      const r = await decide(policy.version, change as PolicyChange, who.value.principal);
      return r.ok ? ok(r.value.record) : r;
    },
  };
}
