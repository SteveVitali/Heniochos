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
  LeaseStatus,
  MediationEvidence,
  ProducerRef,
  ResumeGateRequest,
  ResumeGateVerdict,
  RetryDecision,
  RetryPolicy,
  RunHeader,
  RunRef,
  StepFailure,
  StoreAdmission,
  StoreDescriptor,
  StoreScope,
  WriterFence,
} from "../generated/types.js";
import type { EventStream } from "../streams.js";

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
  events(run: RunRef, options?: CallOptions & { readonly after?: EventSeq; readonly until?: EventSeq; readonly kinds?: readonly string[] }): EventStream<EventEnvelope>;
  get(ref: EventRef, options?: CallOptions): Promise<EventEnvelope | undefined>;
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
  onLost(observer: (why: Extract<LeaseStatus, { readonly kind: "lost" }>["why"]) => void): () => void;
  /** The pre-dispatch check: an effect dispatches only when the lease is `held` with at least `minRemainingMs` left. */
  assertDispatchable(minRemainingMs: number, options?: CallOptions): Promise<LeaseStatus>;
}

/**
 * The run ledger (SD-057, SD-058; ADR-111, ADR-112; R2 §3.3, U1 §5.5): it opens a run by committing
 * its header group, reads the store's runs, and states its store's profile. `ledger` implements it
 * over a store adapter; T25 adds the lease.
 */
export interface Ledger extends StoreProfile {
  readonly reader: LedgerReader;
  /**
   * Commits `header` as the run's header group and returns its writer at fence 1, or the
   * `AppendError` of a header that wrote nothing. Each draft is appended under the producer of its
   * kind's owner among `producers`, or a hand-rolled loop's `_<owner>` producer, and every event
   * records `evidence` (default: reported, completeness unknown).
   */
  createRun(header: RunHeader, producers: readonly ProducerRef[], evidence?: MediationEvidence): Promise<Result<RunWriter, AppendError>>;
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
export type DecideRetry = (failure: StepFailure, attempt: AttemptInfo, policy: RetryPolicy) => RetryDecision;

/**
 * The injected start-up and resume gate (SD-195; ADR-078): before the engine's start-up access to a
 * run and before a resume, it admits or refuses by the run's current retention and erasure
 * generations. A check never extends an expiry. `ledger` governance implements it (T84).
 */
export interface ResumeGate {
  check(request: ResumeGateRequest, options?: CallOptions): Promise<ResumeGateVerdict>;
}
