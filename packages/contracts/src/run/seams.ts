/**
 * The Run-plane seam interfaces (SD-031; ADR-050; spec §4.1, U1 §5.5 and §5.9, R2 §3.3, R3 §5.8,
 * X3 §5.1). A JSON Schema cannot state a method, so each seam is declared here over the generated
 * types of the records it carries (ADR-023). The `ledger` part implements them; `effects`, `budget`,
 * drivers and hosting adapters receive them injected.
 */
import type { CallOptions } from "../cancellation.js";
import type { Result } from "../result.js";
import type {
  AppendError,
  AppendReceipt,
  AttemptInfo,
  EventDraft,
  EventEnvelope,
  EventRef,
  EventSeq,
  FeatureRequirement,
  Head,
  Instant,
  LeaseRequest,
  LeaseStatus,
  MediationEvidence,
  ProducerRef,
  ResumeGateRequest,
  ResumeGateVerdict,
  RetryDecision,
  RetryPolicy,
  RunHeader,
  RunRef,
  RunResumedBody,
  StepFailure,
  StoreAdmission,
  StoreDescriptor,
  StoreScope,
  StreamRef,
  TakeoverRefusal,
  WriterFence,
} from "../generated/types.js";
import type { EventStream } from "../streams.js";
import type { RunContent } from "./content.js";

/**
 * The minimal append seam: a borrowed capability to append to one stream, what `budget`, hosting
 * adapters and observers need. It holds no fence and owns no lifecycle.
 */
export interface EventSink {
  /** Appends `group` as one atomic commit group; resolves only once the commit is durable, so nothing observes it first. */
  append(group: readonly EventDraft[], options?: CallOptions): Promise<AppendReceipt>;
}

/**
 * The fenced writer of one run: an `EventSink` that also owns the run's writer fence and head, what
 * the effect gate and drivers need. A part never hands it to an untrusted renderer or plugin; it
 * hands a separate `EventSink` instead.
 */
export interface RunWriter extends EventSink {
  readonly run: RunRef;
  readonly fence: WriterFence;
  /** The committed head after the last durable append. */
  readonly head: Head;
}

/** Reads of one store scope. A read-only reader never confers writer authority. */
export interface LedgerReader {
  readonly scope: StoreScope;
  head(run: RunRef, options?: CallOptions): Promise<Head>;
  /** Committed events after `after` and up to `until`, in position order, optionally of the given kinds only. */
  events(
    run: RunRef,
    options?: CallOptions & {
      readonly after?: EventSeq;
      readonly until?: EventSeq;
      readonly kinds?: readonly string[];
    },
  ): EventStream<EventEnvelope>;
  get(ref: EventRef, options?: CallOptions): Promise<EventEnvelope | undefined>;
}

/** A stream of the scope that no `RunWriter` holds (a control stream), at the head its group expects. */
export interface StreamAt {
  readonly stream: StreamRef;
  readonly expected: Head;
}
/** One group of a scope transaction: on a run writer's stream, or on another stream of the scope at its expected head. */
export interface ScopeGroup {
  readonly to: RunWriter | StreamAt;
  readonly group: readonly EventDraft[];
}
/** A refused scope transaction: the group that refused (its index) and why. Nothing was written. */
export interface ScopeRefusal {
  readonly at: number;
  readonly error: AppendError;
}
/**
 * One store scope's transaction across its streams (spec §2.6 D1; ADR-06; REQ-ARCH-903; T58, ADR-209):
 * every group commits, or none does, and each kind only on a stream its registry entry allows. It is
 * how a part with no `ledger` edge commits to a control stream, such as a run's authority journal, and
 * reads it back. The `ledger` part implements it over its own transaction; `authority` takes it injected.
 */
export interface ScopeJournal {
  readonly scope: StoreScope;
  commit(
    groups: readonly ScopeGroup[],
    options?: CallOptions,
  ): Promise<Result<readonly AppendReceipt[], ScopeRefusal>>;
  /** The stream's committed head (its empty head when it holds no record). */
  head(stream: StreamRef, options?: CallOptions): Promise<Head>;
  /** The stream's committed records after `after`, in position order. */
  read(
    stream: StreamRef,
    options?: CallOptions & { readonly after?: EventSeq },
  ): EventStream<EventEnvelope>;
}

/**
 * A run's lease, kept by the ledger beside the writer fence. Renewal is conditional on the fence and
 * is never an event. Expiry permits a takeover; it never revokes the lease or proves a stop.
 */
export interface RunLease {
  readonly fence: WriterFence;
  readonly expiresAt: Instant;
  renew(options?: CallOptions): Promise<LeaseStatus>;
  /** A clean stop: the next process may take over at once. */
  release(options?: CallOptions): Promise<void>;
  /** Registers an observer of loss; returns its unsubscribe function. */
  onLost(
    observer: (why: Extract<LeaseStatus, { readonly kind: "lost" }>["why"]) => void,
  ): () => void;
  /** The pre-dispatch check: an effect dispatches only when the lease is `held` with at least `minRemainingMs` left. */
  assertDispatchable(minRemainingMs: number, options?: CallOptions): Promise<LeaseStatus>;
}

/** A run taken over: its writer at the raised fence, its lease, and the `ledger.run.resumed` body committed with the takeover. */
export interface LeasedRun {
  readonly writer: RunWriter;
  readonly lease: RunLease;
  readonly resumed: RunResumedBody;
}

/**
 * The run ledger (SD-057, SD-058, SD-061; ADR-111, ADR-112; R2 §3.3, R3 §5.8, U1 §5.5): it opens a run
 * by committing its header group under a new lease, takes a run over under the takeover rules, reads
 * the store's runs, and states its store's profile. `ledger` implements it over a store adapter.
 */
export interface Ledger extends StoreProfile {
  readonly reader: LedgerReader;
  /**
   * Commits `header` as the run's header group and returns its writer at fence 1, or the
   * `AppendError` of a header that wrote nothing. Each draft is appended under the producer of its
   * kind's owner among `producers`, or a hand-rolled loop's `_<owner>` producer, and every event
   * records `evidence` (default: reported, completeness unknown). `content.task` is captured into the
   * run's erasure scope and referenced from `ledger.run.created`, in the header's own commit.
   */
  createRun(
    header: RunHeader,
    producers: readonly ProducerRef[],
    evidence?: MediationEvidence,
    content?: RunContent,
  ): Promise<Result<RunWriter, AppendError>>;
  /**
   * Takes `run` over (REQ-RUN-331): only when its lease expired on the store's clock, its holder
   * released it, its holder is a dead process on this host, or `request.force` names an operator. The
   * fence is raised by compare-and-set in the commit that records `ledger.run.resumed` with the reason
   * (and a resume's `request.resume` facts, after its `request.unpark` recorded first in the same
   * group; T41); a live holder's lease is refused `held`, and a refusal writes nothing.
   */
  acquire(
    run: RunRef,
    producers: readonly ProducerRef[],
    request?: LeaseRequest,
  ): Promise<Result<LeasedRun, TakeoverRefusal>>;
}

/** A store's declared capabilities and its feature admission: a feature needing a capability the store lacks is refused, never weakened. */
export interface StoreProfile {
  describe(): StoreDescriptor;
  admit(requirement: FeatureRequirement): StoreAdmission;
}

/**
 * The `decideRetry` contract (SD-191; ADR-072; K1 §3.3 and §5.7): pure, total and deterministic over
 * the failure, the durable attempt and the policy, so the kernel's default and a hand-rolled loop
 * decide alike. Only `policy.retryable` classes retry; the kernel never retries a side effect.
 */
export type DecideRetry = (
  failure: StepFailure,
  attempt: AttemptInfo,
  policy: RetryPolicy,
) => RetryDecision;

/**
 * The injected start-up and resume gate (SD-195; ADR-078): before the engine's start-up access to a
 * run and before a resume, it admits or refuses by the run's current retention and erasure
 * generations. A check never extends an expiry. `ledger` governance implements it (T84).
 */
export interface ResumeGate {
  check(request: ResumeGateRequest, options?: CallOptions): Promise<ResumeGateVerdict>;
}
