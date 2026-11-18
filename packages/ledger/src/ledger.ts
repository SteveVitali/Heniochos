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
 * - `verify`: a stream's hash chain recomputed up to its committed head (SD-059; ADR-115).
 * Each draft is validated against its own producer, the producer of its kind's owner (ADR-103), so a
 * mixed group is checked draft by draft. Each record is chained as `sha256(prev ‖ JCS(record))`
 * before the store sees it. Intent kinds are unique per (run, correlation id, kind); a run is a line,
 * closed by its terminal event; committed records are frozen and never rewritten.
 */
import {
  type AmbientDeps,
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
  type Result,
  type RunRef,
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
import type { AppendError, AppendReceipt, EventDraft, FeatureRequirement, Ledger, LedgerReader, RunHeader, RunWriter } from "@heniochos/contracts/run";
import { validateDraft } from "./append.js";
import { type ChainAnchor, type ChainRecord, type ChainReport, chainHash, verifyChain } from "./chain.js";
import { CREATED, REFUSED, STARTED, TERMINAL_KINDS, headerGroup, headerOrderBreak } from "./header.js";
import { isUuidV7, uuidv7 } from "./ids.js";
import { type KindRegistry, type Tier, loadKindRegistry } from "./registry.js";
import { type StoreAdapter, type StreamWrite, emptyHead, scopeOf, streamKey } from "./store.js";

const PART = "ledger";
const LEDGER_PRODUCER: ProducerRef = { part: PART };
/** The default mediation evidence: reported by the producer, its completeness unknown, never assumed mediated. */
const REPORTED = { origin: "reported", placement: "host", coverage: [], completeness: "unknown", missing: [] } as unknown as EventEnvelope["evidence"];
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;

export interface LedgerConfig {
  /** How many writers may write this store's runs at once (default 1). More than one needs the store's atomic writer fence (REQ-POS-903). */
  readonly workers?: number;
  readonly tier?: Tier;
  /** An adopter's own `_<owner>.<noun>.<verb>` kinds. */
  readonly extensions?: readonly KindSpec[];
}
export interface LedgerDeps extends AmbientDeps {
  readonly store: StoreAdapter;
  /** A loaded registry (default: the generated table at `tier`, with `extensions`). */
  readonly registry?: KindRegistry;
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
  tryAppend(group: readonly EventDraft[], options?: { readonly signal?: AbortSignal; readonly timeoutMs?: number }): Promise<Result<AppendReceipt, AppendError>>;
}
/** One stream's group in a transaction: a run writer's stream, or another stream of the scope at the head the group expects. */
export interface StreamGroup {
  readonly to: LedgerWriter | { readonly stream: StreamRef; readonly expected: Head; readonly fence?: number };
  readonly group: readonly EventDraft[];
}
/** A failed transaction: the group that refused (its index) and why. Nothing was written. */
export interface TransactError {
  readonly at: number;
  readonly error: AppendError;
}
export interface LedgerStreamReader extends LedgerReader {
  /** Committed records of any stream of the scope. */
  stream(ref: StreamRef, options?: { readonly after?: number; readonly until?: number }): EventStream<EventEnvelope>;
  /** The one committed intent of `kind` with `correlationId` in the run. */
  intent(run: RunRef, kind: string, correlationId: string): Promise<EventEnvelope | undefined>;
}
/** A commit's wake-up: a stream and its new head. It carries no fact; a consumer reads facts from the ledger. */
export interface Wake {
  readonly stream: StreamRef;
  readonly head: Head;
}
/** The ledger over a store adapter: `contracts`' `Ledger` seam, with the part's own registry, multi-stream transaction and wake-ups. */
export interface RunLedger extends Ledger {
  readonly registry: KindRegistry;
  readonly reader: LedgerStreamReader;
  /** Commits the header group (REQ-RUN-202) and returns the run's writer, at fence 1. */
  createRun(header: RunHeader, producers: readonly ProducerRef[], evidence?: EventEnvelope["evidence"]): Promise<Result<LedgerWriter, AppendError>>;
  /** Commits `groups` in one transaction of the store's scope, or nothing (REQ-ARCH-903). A writer's group uses its own context. */
  transact(groups: readonly StreamGroup[], context: WriterContext): Promise<Result<readonly AppendReceipt[], TransactError>>;
  /** Registers a wake-up listener, called after each commit returns; returns its unsubscribe function. */
  onCommit(listener: (wake: Wake) => void): () => void;
  /**
   * Recomputes a stream's chain from its genesis, or from `anchor`, up to its committed head, and
   * reports the first bad position (SD-059; REQ-RUN-230). A live leg calls it on its run at run end.
   */
  verify(stream: StreamRef, options?: { readonly anchor?: ChainAnchor }): Promise<ChainReport>;
}

/**
 * What an effect-capable run needs of its store before it is admitted (REQ-PLAT-303): the writer fence
 * and a durable profile whose settings read back (`durableCommit`). A model-only run needs the fence only.
 */
export const EFFECT_CAPABLE_RUN: FeatureRequirement = { feature: "run.effect-capable", needs: ["atomicFencedAppend", "durableCommit"] };

/** The thrown form of an `AppendError`, for the `EventSink` seam's `append`: `ledger/<code or reason>`, with the typed error. */
export class AppendFailed extends HeniochosError {
  static {
    Object.defineProperty(this.prototype, "name", { value: "AppendFailed", writable: true, configurable: true });
  }

  readonly error: AppendError;

  constructor(error: AppendError) {
    super(`${PART}/${error.code === "refused" ? error.reason : error.code}`, error.code === "refused" ? error.detail.reason : `the append wrote nothing (${error.code})`, { retryable: error.code === "unavailable" });
    this.error = error;
  }
}

/**
 * The duplicate-execution fencing key of one step attempt (REQ-POS-903; P1r1 F6): the digest of its
 * ledger identity, (run, step, attempt). A transport message or delivery id is never an input, so a
 * redelivered or re-executed step keeps its key.
 */
export function fencingKey(identity: { readonly run: RunRef; readonly step: number; readonly attempt: number }): Result<Digest, Refusal> {
  const i = identity as unknown as Record<string, unknown> | null;
  const extra = typeof i === "object" && i !== null ? Object.keys(i).find((k) => !["run", "step", "attempt"].includes(k)) : undefined;
  if (extra !== undefined) return err(refusal("fencing_key_not_ledger_identity", "a fencing key derives from the run, step and attempt only, never a transport id", [extra]));
  const run = i?.["run"] as RunRef | undefined;
  if (!isUuidV7(run?.run) || typeof run?.scope !== "object") return err(refusal("fencing_identity_invalid", "the run is a ledger run: its scope and UUIDv7 id", ["run"]));
  for (const k of ["step", "attempt"] as const) if (!(Number.isSafeInteger(i?.[k]) && (i?.[k] as number) >= 1)) return err(refusal("fencing_identity_invalid", "step and attempt are ordinals from 1", [k]));
  return digest({ run, step: identity.step, attempt: identity.attempt });
}

const sameScope = (a: StoreScope, b: StoreScope): boolean => a.deployment === b.deployment && a.tenant === b.tenant && a.store === b.store && a.storeEpoch === b.storeEpoch;
const runStream = (run: RunRef): StreamRef => ({ kind: "run", ref: run });
const refused = (index: number, reason: Extract<AppendError, { code: "refused" }>["reason"], code: string, why: string, path: readonly (string | number)[] = []): AppendError => ({ code: "refused", reason, index, detail: refusal(code, why, path) });
const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) for (const x of Object.values(Object.freeze(v))) freeze(x);
  return v;
};
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: { workers: { type: "integer", minimum: 1, maximum: 1024 }, tier: { enum: ["C0", "C1", "C2", "C3"] }, extensions: { type: "array", items: { type: "object" } } },
} as const;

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
    throw new RefusedError(PART, (c.workers ?? 1) > 1 ? refusal("fence_unavailable", "more than one worker needs the store's atomic writer fence; the ledger refuses to start rather than run unfenced", ["deps", "store"]) : refusal("store_unfenced", "every append carries a writer fence the store checks atomically, and this store declares none", ["deps", "store"]));
  }
  if (descriptor.store !== store.scope?.store || descriptor.epoch !== store.scope.storeEpoch) throw new RefusedError(PART, refusal("store_descriptor_mismatch", "the store's descriptor names another store or epoch than its scope", ["deps", "store"]));
  const registry = deps.registry ?? loadKindRegistry({ tier: c.tier ?? "C0", extensions: c.extensions ?? [] });
  const { clock, random } = ambient(deps);
  const ids = deps.ids ?? uuidv7({ clock, random });
  const listeners = new Set<(wake: Wake) => void>();
  const writers = new WeakMap<object, { stream: StreamRef; head: Head; context: WriterContext }>();

  const attribute = (kind: unknown, producers: readonly ProducerRef[]): ProducerRef => {
    const k = registry.admit(kind);
    const owner = k.ok ? k.value.ownerPart : undefined;
    return producers.find((p) => p?.part === owner) ?? producers.find((p) => p?.part?.startsWith("_")) ?? producers[0] ?? LEDGER_PRODUCER;
  };
  const recordAt = async (stream: StreamRef, seq: number): Promise<EventEnvelope | undefined> => {
    for await (const e of store.read(stream, { after: seq - 1, until: seq })) return e;
    return undefined;
  };

  /** Validates, positions and chains one stream's group after `expected`, or refuses it. */
  async function prepare(stream: StreamRef, fence: number, expected: Head, group: readonly EventDraft[], ctx: WriterContext, stamp: { commit: string; at: string }, earlier: ReadonlyMap<string, readonly EventEnvelope[]>, producerOf?: (i: number) => ProducerRef): Promise<Result<StreamWrite, AppendError>> {
    if (!sameScope(scopeOf(stream), store.scope)) return err(refused(0, "envelope_invalid", "scope_mismatch", "every stream of a transaction is in the store's one scope", ["stream"]));
    // The fence, the head and a closed run are the store's to check, atomically with the write.
    if (stream.kind === "recovery") {
      const subject = (await store.state(runStream(stream.ref.subject))).terminal;
      const bound = stream.ref.terminal;
      if (!subject || !sameScope(bound.run.scope, store.scope) || bound.run.run !== stream.ref.subject.run || subject.seq !== bound.seq || subject.hash !== bound.hash) {
        return err(refused(0, "ref_unresolved", "recovery_subject_open", "a recovery stream is bound to its subject's exact terminal event", ["stream", "ref", "terminal"]));
      }
    }
    if (group.length === 0) return err(refused(0, "envelope_invalid", "group_empty", "a commit group holds at least one draft"));
    const limits = caps.limits;
    if (group.length > limits.maxEventsPerGroup) return err(refused(limits.maxEventsPerGroup, "envelope_invalid", "group_over_limit", "the group holds more events than the store's journal limit"));
    const admitted = [];
    for (const [i, d] of group.entries()) {
      const r = validateDraft(d, { registry, producer: producerOf?.(i) ?? attribute((d as { kind?: unknown } | null)?.kind, ctx.producers), conversation: ctx.conversation, ...(ctx.correlate ? { correlate: ctx.correlate } : {}) }, i);
      if (!r.ok) return r;
      if (!(r.value.kind.spec.streams as readonly string[]).includes(stream.kind)) return err(refused(i, "envelope_invalid", "stream_not_allowed", "the kind is not registered for this kind of stream", ["kind"]));
      admitted.push(r.value);
    }
    const kinds = admitted.map((a) => a.kind.kind);
    const isRun = stream.kind === "run";
    const broken = isRun ? headerOrderBreak(kinds, expected.kind === "empty") : -1;
    if (broken >= 0) return err(refused(broken, "header_order", "header_order", expected.kind === "empty" ? "a run's first group is its header, in REQ-RUN-202's order" : "header kinds appear only in a run's header group", ["kind"]));
    const terminal = isRun ? kinds.findIndex((k) => TERMINAL_KINDS.includes(k)) : -1;
    if (terminal >= 0 && terminal < kinds.length - 1) return err(refused(terminal + 1, "envelope_invalid", "after_terminal", "a run's terminal event is its last", ["kind"]));
    const intents: { index: number; key: string }[] = [];
    for (const [i, a] of admitted.entries()) {
      if (!a.kind.intent) continue;
      const id = (a.payload as { readonly correlationId?: unknown } | null)?.correlationId;
      if (typeof id !== "string" || !ID.test(id)) return err(refused(i, "envelope_invalid", "intent_correlation_missing", "an intent kind's body names its correlation id", ["payload", "correlationId"]));
      const key = JSON.stringify([a.kind.kind, id]);
      if (intents.some((x) => x.key === key)) return err(refused(i, "intent_duplicate", "intent_duplicate", "an intent is unique per run, correlation id and kind", ["payload", "correlationId"]));
      intents.push({ index: i, key });
    }
    const records: EventEnvelope[] = [];
    let previous = expected.hash;
    let bytes = 0;
    for (const [i, a] of admitted.entries()) {
      const seq = expected.seq + i + 1;
      if (!Number.isSafeInteger(seq)) return err(refused(i, "envelope_invalid", "position_exhausted", "a position stays below 2^53"));
      for (const [j, cause] of a.causes.entries()) if (sameScope(scopeOf(cause.stream), store.scope) && !(await resolves(cause, stream, records, earlier))) return err(refused(i, "ref_unresolved", "cause_unresolved", "a cause in this scope names a committed record by its position and hash", ["causes", j]));
      const record = { schema: a.schema, kind: a.kind.kind, stream, seq, commit: stamp.commit, at: stamp.at, producer: a.producer, scope: a.scope, ...(a.correlate ? { correlate: a.correlate } : {}), causes: a.causes, evidence: ctx.evidence ?? REPORTED, attrs: a.attrs, payload: a.payload };
      // Every member is I-JSON by construction (ADR-114): ledger numbers are safe integers and bodies were refused unless I-JSON.
      const text = canonicalize({ ...record, previous });
      if (!text.ok) return err(refused(i, "envelope_invalid", "record_not_canonical", "the record has no canonical JSON form", ["payload"]));
      const size = new TextEncoder().encode(text.value).length;
      if (size > limits.maxRecordBytes) return err(refused(i, "body_too_large", "record_over_limit", "the record exceeds the store's per-record limit", ["payload"]));
      if ((bytes += size) > limits.maxMetadataBytesPerGroup) return err(refused(i, "envelope_invalid", "group_over_limit", "the group's metadata exceeds the store's journal limit"));
      // The chain link (SD-059): sha256(prev ‖ JCS(record)), over the record without `previous` and `hash`.
      const link = unwrap(await chainHash(previous, record as unknown as ChainRecord), PART);
      records.push(freeze({ ...structuredClone(record), previous, hash: link } as EventEnvelope));
      previous = link;
    }
    return ok({ stream, fence, expected, records, intents, closes: terminal >= 0 });
  }

  /** Whether a cause resolves: to a record of this group, of an earlier group of the transaction, or committed. */
  async function resolves(cause: RecordRef, stream: StreamRef, current: readonly EventEnvelope[], earlier: ReadonlyMap<string, readonly EventEnvelope[]>): Promise<boolean> {
    const pending = streamKey(cause.stream) === streamKey(stream) ? current : earlier.get(streamKey(cause.stream));
    const hit = pending?.find((e) => e.seq === cause.seq) ?? (await recordAt(cause.stream, cause.seq));
    return hit?.hash === cause.hash;
  }

  async function transact(groups: readonly StreamGroup[], context: WriterContext, producerOf?: (i: number) => ProducerRef): Promise<Result<readonly AppendReceipt[], TransactError>> {
    if (groups.length === 0) return err({ at: 0, error: refused(0, "envelope_invalid", "transaction_empty", "a transaction holds at least one group") });
    if (groups.length > 1 && caps.multiStreamAtomicCommit !== true) return err({ at: 1, error: refused(0, "envelope_invalid", "store_capability_missing", "the store lacks multiStreamAtomicCommit: it cannot commit several streams in one transaction") });
    const stamp = { commit: ids.next(), at: new Date(clock.now()).toISOString() };
    const writes: StreamWrite[] = [];
    const earlier = new Map<string, readonly EventEnvelope[]>();
    for (const [g, { to, group }] of groups.entries()) {
      const w = writers.get(to);
      const target = w ? { stream: w.stream, fence: (to as LedgerWriter).fence.fence as number, expected: w.head, ctx: w.context } : { ...(to as { stream: StreamRef; expected: Head; fence?: number }), fence: (to as { fence?: number }).fence ?? 1, ctx: context };
      if (earlier.has(streamKey(target.stream))) return err({ at: g, error: refused(0, "envelope_invalid", "stream_repeated", "a transaction writes each stream once", ["stream"]) });
      const r = await prepare(target.stream, target.fence, target.expected, group, target.ctx, stamp, earlier, groups.length === 1 ? producerOf : undefined);
      if (!r.ok) return err({ at: g, error: r.error });
      writes.push(r.value);
      earlier.set(streamKey(target.stream), r.value.records);
    }
    const outcome = await store.commit({ commit: stamp.commit, writes, blobs: [] }).catch(() => ({ kind: "unavailable" as const, cause: "store_error" }));
    if (outcome.kind === "unavailable") return err({ at: 0, error: { code: "unavailable", cause: outcome.cause } });
    if (outcome.kind !== "committed") {
      const w = writes[outcome.index] as StreamWrite;
      const error: AppendError =
        outcome.kind === "superseded" ? { code: "superseded", fence: w.fence, current: outcome.current }
        : outcome.kind === "closed" ? { code: "closed", terminal: outcome.terminal as EventSeq }
        : outcome.kind === "conflict" ? { code: "conflict", expected: w.expected.seq, actual: outcome.actual.seq }
        : refused(outcome.record, "intent_duplicate", "intent_duplicate", "an intent is unique per run, correlation id and kind; the committed one stands", ["payload", "correlationId"]);
      return err({ at: outcome.index, error });
    }
    const receipts = writes.map((w, i): AppendReceipt => {
      const head = outcome.heads[i] as Head;
      const writer = groups[i]?.to;
      const state = writer ? writers.get(writer) : undefined;
      if (state) state.head = head;
      return { commit: stamp.commit, first: (w.records[0] as EventEnvelope).seq, last: head.seq, head } as AppendReceipt;
    });
    // Durable before visible: a wake-up follows the commit, and carries only the stream and its head.
    for (const [i, w] of writes.entries()) for (const l of listeners) try { l({ stream: w.stream, head: outcome.heads[i] as Head }); } catch { /* a listener never affects the commit */ }
    return ok(receipts);
  }

  function writer(stream: StreamRef & { readonly kind: "run" }, context: WriterContext, head: Head): LedgerWriter {
    let queue: Promise<unknown> = Promise.resolve();
    const fence = { stream, fence: 1 } as WriterFence;
    const w: LedgerWriter = {
      run: stream.ref,
      fence,
      get head() {
        return (writers.get(w) as { head: Head }).head;
      },
      tryAppend(group, options) {
        const signal = callSignal(options);
        // One append at a time per writer, each positioned after the last committed head.
        const work = queue.then(() => (signal?.throwIfAborted(), transact([{ to: w, group }], context))).then((r) => (r.ok ? ok(r.value[0] as AppendReceipt) : err(r.error.error)));
        queue = work.catch(() => undefined);
        return abortable(work, signal);
      },
      async append(group, options) {
        const r = await w.tryAppend(group, options);
        if (!r.ok) throw new AppendFailed(r.error);
        return r.value;
      },
    };
    writers.set(w, { stream, head, context });
    return w;
  }

  const reader: LedgerStreamReader = {
    scope: store.scope,
    async head(run) {
      return sameScope(run.scope, store.scope) ? (await store.state(runStream(run))).head : emptyHead(runStream(run));
    },
    events(run, options = {}) {
      return reader.stream(runStream(run), options) as EventStream<EventEnvelope>;
    },
    async *stream(ref, options: { after?: number; until?: number; kinds?: readonly string[]; signal?: AbortSignal } = {}) {
      if (!sameScope(scopeOf(ref), store.scope)) return;
      for await (const e of store.read(ref, options)) {
        options.signal?.throwIfAborted();
        if (!options.kinds || options.kinds.includes(e.kind)) yield e;
      }
    },
    async get(ref) {
      if (!sameScope(ref.run.scope, store.scope)) return undefined;
      const e = await recordAt(runStream(ref.run), ref.seq);
      return e?.hash === ref.hash ? e : undefined;
    },
    intent: async (run, kind, correlationId) => (sameScope(run.scope, store.scope) ? store.intent(runStream(run), JSON.stringify([kind, correlationId])) : undefined),
  };

  return {
    registry,
    reader,
    describe: () => store.describe(),
    admit(requirement) {
      // The descriptor is read afresh, so a durable profile's settings are read back at each admission (REQ-PLAT-303).
      const now = store.describe();
      const missing = (requirement?.needs ?? []).filter((n) => now.capabilities[n] !== true);
      return missing.length ? { kind: "refused", code: "store_capability_missing", reason: `the store lacks ${missing.join(", ")}, which ${requirement.feature} needs`, missing } : { kind: "admitted", profile: now.profile };
    },
    async createRun(header, producers, evidence) {
      const id = header?.run ?? ids.next();
      if (!isUuidV7(id)) return err(refused(0, "envelope_invalid", "run_id_invalid", "a run id is a UUIDv7 its creator mints", ["run"]));
      if (!producers?.length) return err(refused(0, "envelope_invalid", "producer_missing", "a writer names the producers its drafts are appended under", ["producers"]));
      for (const name of ["parent", "forkOf", "continues"] as const) {
        const link = header[name] as { run?: unknown; before?: unknown } | undefined;
        if (!link) continue;
        const source = isUuidV7(link.run) ? (await store.state(runStream({ scope: store.scope, run: link.run } as RunRef))).head : undefined;
        const before = link.before as number;
        if (!source || source.kind === "empty" || (name === "forkOf" && !(Number.isSafeInteger(before) && before >= 1 && before <= source.seq + 1))) {
          return err(refused(0, "ref_unresolved", "header_link_unresolved", "a header link names a run of this scope, and a fork a position up to its head", ["payload", name]));
        }
      }
      const run = { scope: store.scope, run: id } as RunRef;
      const stream = { kind: "run", ref: run } as const;
      const state = await store.state(stream);
      if (state.head.kind !== "empty") return err({ code: "conflict", expected: 0, actual: state.head.seq });
      const ctx: WriterContext = { producers, conversation: header.conversation, ...(header.correlate ? { correlate: header.correlate } : {}), ...(evidence ? { evidence } : {}) };
      const w = writer(stream, ctx, state.head);
      const group = headerGroup(header, run);
      const own = (i: number) => [CREATED, STARTED, REFUSED].includes(group[i]?.kind as string);
      const r = await transact([{ to: w, group }], ctx, (i) => (own(i) ? LEDGER_PRODUCER : attribute(group[i]?.kind, ctx.producers)));
      return r.ok ? ok(w) : err(r.error.error);
    },
    transact: (groups, context) => transact(groups, context),
    onCommit(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async verify(stream, options = {}) {
      const anchor = options.anchor ?? emptyHead(stream);
      if (!sameScope(scopeOf(stream), store.scope)) return { kind: "broken", from: anchor.seq, firstBad: anchor.seq + 1, reason: "scope_mismatch", checked: 0 };
      // The head is read first and the records up to it, so a commit landing meanwhile is not read as a break.
      const head = (await store.state(stream)).head;
      return verifyChain(store.read(stream, { after: anchor.seq, until: head.seq }), anchor, head);
    },
  };
}
