# R5 — Scheduling, triggers and long-running agents

**Stream:** R · **Kind:** design
**Researched:** 2026-10-26
**Author:** R5 native worker · GPT-6 Astra, xhigh
**Ledger rows covered:** R5
**Allocated REQ range:** REQ-RUN-600 … REQ-RUN-699
**Pins:** Accepted-note anchors and targeted primary sources are recorded with the findings below; no product implementation or live scheduler was run.
**Confidence overall:** medium — proposed contracts derived from accepted durability, authority and deployment designs; runtime acceptance remains future work.

## 0. Scope and design decision

The scheduler is a library part that records trigger intentions and delivery outcomes, projects pending work, and asks an injected driver to advance an eligible run. A wait is durable state; a process is required to observe that it became due. Persistent approval and timer state works at C0 with explicit resume or an adopter-provided driver. The resident local daemon and single-host team server are C1 deployment compositions; the complete scheduler, recurring sources and cross-run inbox/goal service are proposed C2 pending X4 tier convergence. No due-time wake is promised when neither a process nor an external scheduler exists.

The run ledger remains authoritative. Signals carry references to already committed facts; leases fence writers; compute fencing must separately stop stale work. Automatic waking skips parked runs and all actively engine-bound runs. Backup restore starts in L5's recovery hold before any schedule is considered. Definitions, grants and budgets remain explicit across successive runs. This note proposes design only, not evidence of implemented behavior or a change to an accepted API.

## 1. Evidence, inheritance and limits

This is a design unit, not a new vertical audit. Targeted primary slices below were read independently. Accepted notes supply design contracts, not newly reproduced measurements. Their earlier external citations are not silently promoted into this note's inspected-code evidence. The public pins used here are the existing manifest pins, with no claim that every referenced default-branch behavior is in a released package:

- `cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206`, clone `~/heniochos-audits/cloudflare__agents`.
- `vercel/workflow@d9bcbf62d39a61eac070ca67111b90c425e04d05`, clone `~/heniochos-audits/vercel__workflow`; this older P7 pin is used only for the hook contract, not to contradict the later accepted engine-adapter findings.
- `mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f`, clone `~/heniochos-audits/mastra-ai__mastra`.
- `anomalyco/opencode@d898c048ae8513e333c5dc88fd3351f14be7d8fd`, clone `~/heniochos-audits/anomalyco__opencode`.
- `aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188`, clone `~/heniochos-audits/aaif-goose__goose`.
- `openai/symphony@be10a1b79df723d6d7612b5651c8522704dafb2e`, clone `~/heniochos-audits/openai__symphony`; specification at pin.

### F1 — A physical wake can be derived from persistent pending work

**Claim:** At the Cloudflare pin, the lifecycle stores jobs with due times and serializes recomputation of its one physical alarm; its task sleep uses the first recorded wake time on every retry.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/lifecycle/job-queue.ts#L1-L10` and `cloudflare/agents@fc7f59fb00e7:packages/agents/src/lifecycle/job-queue.ts#L202-L219` define the queue; `cloudflare/agents@fc7f59fb00e7:packages/agents/src/lifecycle/durable-object-lifecycle.ts#L790-L818` serializes rearming and sets/deletes the alarm; `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L354-L383` persists the first deadline and serves it on re-entry.
**Retrieved:** 2026-10-26T18:59:15Z
**Counter-evidence:** These mechanisms depend on a live Durable Object platform; no local-machine wake or exactly-once external action follows from these lines. This note ran neither platform nor timer.
**Implication for the spec:** Derive one earliest durable wake per store from reconstructible pending state; never make a process timer the only copy of a deadline.
**Outline delta:** EXTENDS OL-009 with a portable wake-index contract; confirms R1 family 8 without adopting the platform.

### F2 — Transport dedupe and lease TTLs do not supply durable execution fencing

**Claim:** The inspected Mastra event handler identifies duplicate deliveries by transport event id, proceeds on lease-backend error, and stores delivery counters in its handler map, while its Redis lease is an owner/TTL claim rather than a ledger generation.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `mastra-ai/mastra@bb9afad45846:packages/core/src/workflows/evented/workflow-event-processor/index.ts#L3559-L3590` (message key and fail-open error); `mastra-ai/mastra@bb9afad45846:packages/core/src/workflows/evented/workflow-event-processor/index.ts#L3592-L3625` (renewal and Noop fallback); `mastra-ai/mastra@bb9afad45846:packages/core/src/workflows/evented/workflow-event-processor/index.ts#L3627-L3658` (map lookup/increment); `mastra-ai/mastra@bb9afad45846:pubsub/redis-streams/src/index.ts#L998-L1013` (`SET NX PX`, same-owner refresh). Its retaining transport explicitly describes approximate trimming: `mastra-ai/mastra@bb9afad45846:pubsub/redis-streams/src/index.ts#L133-L138` and `mastra-ai/mastra@bb9afad45846:pubsub/redis-streams/src/index.ts#L943-L952`.
**Retrieved:** 2026-10-26T18:59:15Z
**Counter-evidence:** Renewal and stable delivery ids reduce duplicate deliveries. They do not establish a stable application occurrence after new transport messages, nor prevent a paused executor acting after its lease expires. The complete Redis implementation was not audited here.
**Implication for the spec:** Wake identity is a committed event reference; generations fence mutations; failure to acquire/renew refuses dispatch; attempts are counted durably before work. Transports are hints, not replay records.
**Outline delta:** CORRECTS the tempting reading of OL-009 as queue delivery semantics; lands the scheduler part of FND-P1r1-004 and FND-R6-013.

### F3 — Restart budgets and recurring authority must outlive their process

**Claim:** opencode's inspected recovery service records resume attempts before running and explicitly describes at-least-once recovery, while goose exposes schedule creation and control through a model-facing tool over persisted schedule records.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `anomalyco/opencode@d898c048ae85:packages/core/src/session/execution/restart.ts#L33-L62` and `anomalyco/opencode@d898c048ae85:packages/core/src/session/execution/restart.ts#L65-L99` show the durable counter and explicit external-effect limitation. `aaif-goose/goose@9920efa16d07:crates/goose/src/scheduler/mod.rs#L1-L7` gates the scheduler; `aaif-goose/goose@9920efa16d07:crates/goose/src/scheduler/full.rs#L281-L299` and `aaif-goose/goose@9920efa16d07:crates/goose/src/scheduler/full.rs#L302-L321` validate and copy the recipe; `aaif-goose/goose@9920efa16d07:crates/goose/src/scheduler/common.rs#L167-L187` defines persisted job fields; `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/platform_tools.rs#L4-L23` exposes create/run/pause/delete actions.
**Retrieved:** 2026-10-26T18:59:15Z–2026-10-26T19:00:03Z
**Counter-evidence:** A model-facing schedule tool can be safe if a distinct authority checks it. These slices do not independently establish goose's approval default; the routed P9 authority finding is handled by the accepted S3 contract, not a new claim about that default. opencode's source explicitly assumes confirmed death of its previous managed server, a stronger condition than lease expiry alone.
**Implication for the spec:** Preserve a schedule's immutable definition binding, independently authorize future unattended execution, and keep run-recovery and delivery budgets durable and separate.
**Outline delta:** EXTENDS OL-009 and OL-010; scheduler portion of the goose refresh uses the corrected module/feature path, not the old study path.

### F4 — A wake address is not approval authority, and external intent is not execution history

**Claim:** Vercel's pinned hook contract distinguishes durable registration and a stable resume id from webhook authentication, and Symphony's specification explicitly leaves scheduler timers and workers in memory across restart.
**Status:** VERIFIED for the inspected interface/specification statements
**Evidence class:** specification; inspected-code
**Evidence:** `vercel/workflow@d9bcbf62d39a:packages/core/src/create-hook.ts#L28-L57` states registration at suspension; `vercel/workflow@d9bcbf62d39a:packages/core/src/create-hook.ts#L111-L125` warns that a generated token is not a security contract; `vercel/workflow@d9bcbf62d39a:packages/world/src/queue.ts#L291-L300` defines a stable resume id. `openai/symphony@be10a1b79df7:SPEC.md#L16-L45`, `openai/symphony@be10a1b79df7:SPEC.md#L640-L661` and `openai/symphony@be10a1b79df7:SPEC.md#L1690-L1717` distinguish tracker intent, service claims and restart behavior.
**Retrieved:** 2026-10-26T18:59:15Z–2026-10-26T19:00:03Z
**Counter-evidence:** External intent plus reconciliation may be sufficient for stateless jobs. It cannot reconstruct which effect was acknowledged before a crash or who approved the exact arguments. The Vercel interface comments are not an independent runtime test of registration.
**Implication for the spec:** Persist the occurrence, authenticated source and outcome locally; input, approval, wake and authority are different records. Fleet/tracker adapters consume this seam instead of owning the only retry state.
**Outline delta:** EXTENDS OL-009/OL-010 with durable inbound admission; does not expand spec 1 into dedicated chat-channel products.

### F5 — Lease ownership, stopped compute and an elapsed deadline are three different facts

**Claim:** A new ledger fence alone cannot establish that an old external action will never finish; a deadline is adequate recovery evidence only when its enforcement contract proves the relevant execution cannot still apply an effect.
**Status:** VERIFIED as a derivation; proposed enforcement tightening, not a new live result
**Evidence class:** derivation
**Evidence:** R3 §5.3–§5.6 and R4 §3.3 require lease acquisition then compute fencing, with deadline fallback; R6 §5.6 repeats the fallback. Consider an old request paused outside the ledger: the new holder acquires, observes no external result, retries, and then the old request completes. Neither a newer ledger generation nor comparing the clock to an unenforced timestamp prevents that last transition. A confirmed process/session stop plus reconciliation, a target-enforced generation, or a proven target execution bound is needed. A local process kill does not retract an HTTP request already accepted by a remote service.
**Retrieved:** 2026-10-26T19:07:55Z
**Counter-evidence:** R3's idempotent-key class can tolerate overlapping attempts at a target that actually honors the same key. A local synchronous process-only effect may be fully fenced by killing its process group. The proposed tightening must be reconciled with accepted R3/R6 deadline wording by X3; it is not retroactively claimed as their measured guarantee.
**Implication for the spec:** Wake recovery preserves `unknown`/reconciliation-needed when a stale external effect remains possible; recorded deadlines remain earliest inspection times, not fabricated stop receipts.
**Outline delta:** EXTENDS OL-009 and the R3/R6 fence boundary; routes the enforcement-proof wording to X3/L7.

### F6 — Long HITL waits need an explicit clock and authority contract

**Claim:** An hours- or days-long approval can survive process restart only if its arguments, binding, decision race, absolute expiry, approval route and budget state are durable, and its declared profile actually permits that wait.
**Status:** VERIFIED as a derivation; design acceptance not executed
**Evidence class:** derivation
**Evidence:** S3 §4.7 and U4 §5.5 bind answers to the stored request, revalidate current grants and preserve an unanswered request until deadline only with an approval channel on resume. K1 §5.5 rule 6 counts live approval/tool waits in turn wall; §5.15 explicitly excludes suspended time from turn wall; §5.11 has short default limits. R3 §5.6 persists deadlines. Thus copying only a Promise or merely increasing approval timeout fails: a different run/step/guard deadline can still end the run. §4.3 below states the clocks without resetting any counter.
**Retrieved:** 2026-10-26T19:07:55Z
**Counter-evidence:** A disconnected approver is not necessarily an absent approval route; U4 permits a notification sink able to reach an approver. Conversely, restoring an old process/session token cannot prove current eligibility, and the default profile is not a days-long HITL profile.
**Implication for the spec:** Durable state at C0; explicit long-HITL profile and reachability validation; no timer can auto-approve or auto-unpark. Route clock/profile vocabulary and convergence to X1/X3/S7.
**Outline delta:** EXTENDS OL-009 with the unit's restart-safe HITL acceptance condition.

### F7 — Goals and successive runs cannot manufacture new budget or authority

**Claim:** Persistent agent identity and goal state can link several runs without weakening finite ceilings only if every successor obtains a recorded reservation from one durable parent account and a fresh, attenuated authority decision.
**Status:** VERIFIED as a derivation
**Evidence class:** derivation
**Evidence:** A3 OQ2, K1 OQ13, R2 §8.3 leave identity across runs to R5 while preserving run/turn/conversation distinctions; K1 §5.5 and W1 §5.3 require carve-before-dispatch and forbid child widening. Suppose each daily successor simply starts with a fresh USD ceiling: after N runs it can spend N times that ceiling, regardless of the intended goal cap. Charging usage only at completion also permits two concurrent successors to over-reserve. A common account with durable reservations, idempotent per-run usage cursors and explicit replenishment closes both gaps (§5).
**Retrieved:** 2026-10-26T19:07:55Z
**Counter-evidence:** An operator can explicitly authorize independent, funded recurring windows; such renewal is a distinct standing contract with limits and expiry, not an implicit reset caused by rollover. A goal is not a W1 child that can outlive its parent.
**Implication for the spec:** No autonomous new-run budget reset; no automatic carry-over of one-shot approvals. Persist the identity, goal, run selection and accounting links separately from the transient driver.
**Outline delta:** EXTENDS OL-010; resolves long-lived identity without redefining a run as an immortal process.

### F8 — Safety is persistent; wake liveness depends on an available placement

**Claim:** No algorithm can execute a due callback while all its processes and external wake services are absent; active native and engine drivers must also share one exclusion rule before they advance a run.
**Status:** VERIFIED as a derivation
**Evidence class:** derivation
**Evidence:** L5 §3.1 distinguishes embedded C0, resident C1 and later multi-engine placements; §4.3 requires restore hold; §5.2 orders the startup sweep; §7 forbids concurrent native wake of engine-bound work. R6 §5.3–§5.4 provides engine wake hints and `DurableRuntime.pending`; R4 §3.3/§3.6 skip parked runs and recover roots first. With no actor capable of performing a transition, only the recorded due state exists; returning later can reconcile it, not make its execution punctual retroactively.
**Retrieved:** 2026-10-26T19:07:55Z
**Counter-evidence:** An operator-provided OS scheduler or hosted engine can wake a stopped application, but that is a separately installed, available service with its own declared guarantee. Losing an engine signal can be repaired from the ledger only while a sweep eventually runs.
**Implication for the spec:** Report wake capability and lag honestly; native waker skips active engine bindings, including during outage; restored schedules remain held until reconciliation. Do not close FND-L5-007's tier question here.
**Outline delta:** CONFIRMS OL-009 as safety plus conditional liveness; supports the library-of-parts requirement.

### F9 — Calendar time and bounded recurrence are part of occurrence identity

**Claim:** Recomputing a relative deadline after every restart or enumerating a recurrence under changed timezone rules can move work or duplicate it unless the chosen due instant, schedule revision and time-rule identity are persisted.
**Status:** VERIFIED as a derivation
**Evidence class:** derivation
**Evidence:** F1's first-persist-wins sleep is precedent. For a relative delay D, replacing recorded `t0 + D` with `restartTime + D` postpones the occurrence after every restart. For a local clock label with two UTC interpretations, choosing an offset anew can create a second occurrence; for a gap it can silently move the action. Persisting the revision, local label/offset, resolved UTC instant and deterministic occurrence ordinal makes those choices reviewable (§2.4).
**Retrieved:** 2026-10-26T19:07:55Z
**Counter-evidence:** UTC-only one-shot timers avoid timezone ambiguity, but do not solve repeating jobs, missed fires, cancellation races or changed definitions. This note chooses a bounded cron dialect; it does not claim compatibility with every cron library.
**Implication for the spec:** Version the calendar evaluator; explicit DST/misfire/overlap policies; bounded catch-up; no deadline recalculation on resume.
**Outline delta:** EXTENDS OL-009 with deterministic time semantics.

## 2. Part R5-A — trigger definitions and durable admission

### 2.1 Responsibility, boundaries and alternatives

The `scheduler` part owns declarative trigger revisions, occurrence identity, inbound admission, due-time policy and delivery receipts. It does not run a model, execute arbitrary callback names, decide approval, own credentials, replace R3 effects, or implement W3's fleet prioritization. A trigger targets a public start/input/resume seam, not a closure serialized into the database.

| Alternative | Source and decision |
|---|---|
| One process-local cron plus a job file | Goose F3: useful persisted definition pattern, insufficient for durable outcomes and multi-worker recovery; retain immutable definition binding only |
| External tracker is the execution record | Symphony F4: retain reconciliation of external intent, keep occurrences/attempts/effects in the ledger |
| Queue message or secret callback URL is the authority | F2/F4: reject; authenticate source, persist accepted fact, then send a hint |
| Durable trigger and occurrence log over public parts | Chosen: R2 append/fence, R3 effects, S3 authority, U4 idempotent controls; no mandatory external queue or kernel |

### 2.2 Trigger catalogue and scope

| Trigger | Source and target | Proposed availability / semantics |
|---|---|---|
| One-shot timer / relative sleep | Run appends `scheduler.timer.set`; after the recorded instant, wake that run | C0 record/fold/manual or adopter-driven resume; narrow C1 deadline driver; full scheduler C2 |
| HITL response | Authenticated `approvals/answer` resolves the exact pending request; wake is a consequence of that committed decision | C0 persistent resource; C1 remote channel/daemon; never a general message interpreted as approval |
| Follow-up / generic inbox message | Principal or admitted adapter submits content with stable operation identity; enqueue to fixed run or agent inbox | C0 existing `runs/send`; durable cross-run inbox and routing C2 |
| Cron / fixed interval | Authorized revision emits due occurrences for a pinned definition or explicit inbox target | C2; dialect/timezone/missed-fire rules below |
| Webhook | Admitted ingress adapter verifies authentication, normalizes source identity, persists payload and occurrence, then acknowledges | C2 generic seam; U4 start/control transport remains the public dispatch path; W3 owns fleet mapping |
| Repository / file event | Admitted source emits immutable revision/event identity or a reconciled snapshot diff; payload never treated as instruction authority | C2 adapter seam; local watcher only a hint, source scan/cursor repairs misses; a specific forge connector is optional |
| Child completion / queued-spawn deadline | Child terminal event or parent's existing spawn intent/deadline | W1 receipt/result semantics; C2 durable child wake; deadline correctness still checked by the next parent driver |
| Lifecycle/counter event | Committed event such as turn close, compaction or a declared counter crossing | C2 generic predicate over event kinds and bounded fields; learning policy belongs downstream, not an unbounded model-written hook |

Generic message ingress does not promise dedicated Slack/Discord/Telegram or other chat-channel adapters in spec 1. It is an SDK input contract that embedders can map to their own channel. File/repo events neither grant filesystem access nor rerun shell hooks outside the sandbox. The P9 Hermes/Letta trigger lessons are consumed as accepted research context (P9 F1/F2/F14/F20): represent work as governed runs and candidate changes, not unrecorded background execution. No new claim about those projects' implementations is emitted here.

### 2.3 Public pseudo-interfaces and standalone adoption

These are proposed signatures, not production code. Names/schemas go to X1, behavioral ownership to X3, package/tier placement to X4. Existing U4 methods are used as accepted; proposed resume/unpark APIs in concurrent U2 are not presumed accepted.

```ts
interface TriggerService {
  put(spec: TriggerSpec, control: { principal: PrincipalRef; operationId: OperationId;
    expectedRevision: number | null }): Promise<TriggerReceipt | TriggerRefusal>;
  change(id: TriggerId, change: 'pause' | 'enable' | 'cancel', control: ControlCAS): Promise<TriggerReceipt>;
  accept(input: InboundEnvelope, context: AuthenticatedIngress): Promise<IngressReceipt | TriggerRefusal>;
  get(id: TriggerId): Promise<TriggerView>;
}
interface TriggerSpec {
  schema: 'heniochos/trigger@1'; id: TriggerId; owner: PrincipalRef;
  source: OneShot | Cron5 | FixedInterval | AdmittedEventSource;
  target: { kind: 'start'; definitionDigest: Digest; conversationPolicy: ConversationPolicy }
    | { kind: 'input'; runId: RunId; whenBusy: 'follow_up' | 'steer' }
    | { kind: 'inbox'; agentId: AgentId };
  templateRef?: ArtifactRef; approvalRoute?: ApprovalRouteRef;
  authority: SchedulingMandateRef; budget: AccountAllocationRef;
  limits: { activeOccurrences: number; queuedOccurrences: number; payloadBytes: number;
    deliveryAttempts: number; expiresAt: Instant; catchUp: number };
  overlap: 'skip' | 'queue' | 'allow'; missed: MissedFirePolicy;
}
interface InboundEnvelope {
  source: SourceId; sourceEpoch: string; logicalId: string; payload: ContentInput;
  schema: string; occurredAt?: Instant; target: TriggerId; revision: number;
}
interface IngressReceipt { event: EventRef; occurrence: EventRef; replayed: boolean;
  disposition: 'queued' | 'coalesced' | 'ignored' }
interface TriggerRefusal { code: 'unauthenticated' | 'forbidden' | 'revision_conflict'
  | 'identity_conflict' | 'paused' | 'cancelled' | 'quota' | 'expired'
  | 'clock_untrusted' | 'restore_hold' | 'unsupported_source' | 'unavailable' }
interface RunDelivery { // injected; implementation uses existing accepted public controls
  start(operationId: OperationId, request: StartRun): Promise<ControlOutcome<{ runId: RunId; header: Cursor }>>;
  input(operationId: OperationId, run: RunId, input: PrincipalInput): Promise<ControlOutcome<Receipt>>;
}
```

A hand-rolled loop adopts ledger/effects/authority/budget plus `TriggerService` and supplies `RunDelivery` that calls its own driver or U4 `runs/start`/`runs/send`. It can call `pump()` from an already existing process manager or OS scheduler, with no kernel, reference agent, browser, queue service or dedicated chat connector. A timer-only adopter needs the C0 wait contract in §4, not recurring triggers. Public product controls use this same seam; an unregistered private Engine method is not an escape hatch.

### 2.4 Time, recurrence and missed work

1. **One-shot times.** Store an absolute UTC instant in the deciding commit. Relative delay resolves once from the accepted store-clock reading; restart never adds the delay again. Due means `now >= dueAt`, never equality. A run's internal timeout cannot be skipped as a stale cron occurrence.
2. **Calendar dialect.** Proposal `cron5@1`: five fields (minute, hour, day-of-month, month, day-of-week), numeric `*`, lists, ranges and positive steps; minute resolution. No shell command, seconds/year field, embedded `TZ`, macros or parser-specific extensions. To avoid ambiguous day-of-month/day-of-week OR/AND semantics, at least one must be `*`. Validation returns the next five resolved occurrences before enablement. Parser/library selection is not made here; any dependency goes through Q-6/Q-47 and the admitted release process.
3. **Timezone.** Default UTC. A named zone is explicit; persist zone id, evaluator version and timezone-data digest/version with the revision, plus local label/UTC offset on each materialized occurrence. Pin the time-rule artifact needed to generate future occurrences; if unavailable after restart, hold `time_rules_unavailable`. An OS timezone change does not rewrite a schedule. A rules upgrade creates an authorized revision with an explicit cutover, never recomputes existing occurrences.
4. **DST.** Default nonexistent local time: skip and record the missing label; repeated local time: earlier offset once. Optional `gap: 'next_valid'` and `fold: 'both' | 'later'` must be explicit. Under `both`, the offsets have distinct ordinals; under `next_valid`, two labels landing on one UTC instant remain distinct occurrences subject to overlap policy. This is the proposed contract, not borrowed cron-library behavior.
5. **Intervals.** Fixed-rate recurrence is `anchorAt + ordinal * intervalMs`, with a finite minimum interval/admission quota and expiry. No `lastActualFinish + interval` drift unless a separately named fixed-delay source is selected; spec 1's base interval mode is fixed-rate. Retry delay never changes the intended scheduled instant.
6. **Missed fires.** Default for recurring start triggers: coalesce to the latest eligible occurrence within `maxLatenessMs` (proposal 5 minutes); record the skipped ordinal range and count, and do not invent model runs for skipped fires. Explicit alternatives `skip` or `catch_up(maxCount,maxAge)`; proposed maximum 10 deliverable catch-up occurrences per schedule per pump. Internal run deadlines/HITL resolutions are not governed by this policy and remain due until processed or explicitly superseded.
7. **Bounded enumeration.** `evaluatedThrough` and the next ordinal are durable. Enumeration has candidate-count and CPU-time caps; an unfinished range yields a durable continuation. It does not silently drop the unvisited interval. Fixed-rate ranges use arithmetic; calendar adapters must expose bounded seek/next behavior. Overflow beyond admitted queue/catch-up limits records skipped/coalesced ranges, with reason. No years-long minute scan blocks effect deadlines.
8. **Overlap.** Default `queue` with active limit 1 and finite backlog, then explicit reject/coalesce policy. `skip` records `overlap`; `allow` still uses finite concurrent allocations. Terminal run outcome releases its active slot after durable reconciliation. A stuck run retains the slot or consumes an explicitly authorized cancellation path; a timer cannot assume it ended.
9. **Clock anomalies.** Store-clock timestamps are comparable instants; within-process sleeping uses a monotonic timer, then rechecks the store clock on firing. Backward jumps do not re-emit committed ordinals. Forward jumps invoke bounded misfire handling. If clock health/offset uncertainty exceeds the declared tolerance, stop new occurrence admission with `clock_untrusted`; record uncertainty and preserve due state. Local clocks provide no trusted elapsed-time proof across a hostile clock rollback. Deadlines and external expiry checks remain fail-closed, with operator reconciliation if time cannot be established.

### 2.5 Durable data, identity and linearization

**Authoritative records.** Run-local timers/waits belong in that run's event stream. Cross-run schedules, identities, goals and inbox records are proposed typed records in R2's trusted system/control stream, partitioned by owner and protected by its writer; they are not synthetic model runs. Captured templates/messages/goal text are content references encrypted from the first write under an explicit conversation/control erasure scope. The projection may keep IDs, counters, due instants and keyed digests only. X1/X3 must converge the control-stream namespace and conditional append extension; this note does not claim R2's current `SystemWriter` already exposes it.

| Record | Required structural fields and invariant |
|---|---|
| Trigger revision | trigger id, revision, owner, source schema, resolved policy digest, definition digest, mandate/account refs, effective cutover, expiry; immutable after commit |
| Source acceptance | source/epoch, keyed logical-id fingerprint, payload digest/ref, authenticated principal or service identity, trigger revision, acceptedAt, original timestamp as untrusted metadata |
| Occurrence | creation `EventRef`, source cause or schedule revision/ordinal/local label/UTC offset, `dueAt`, target binding, minted stable `OperationId`, policy digest, expiresAt, retry policy |
| Delivery state | occurrence ref, claim generation, holder, lease expiry, attempt counter, nextEligibleAt, authorization decision ref, budget reservation, stable operation id, optional target run/receipt, result code |
| Calendar cursor | trigger revision, last resolved ordinal/time, evaluatedThrough, bounded continuation; rebuildable from durable evaluated/emitted/skipped records |

**Three identities, not one accidental transport key.** External delivery key `(source, sourceEpoch, logicalId)` identifies one accepted source event; compare its keyed payload digest on duplicate, returning the original receipt or `identity_conflict`. The occurrence's identity is its committed `(controlStreamId, seq)` EventRef. Its stable target `OperationId` is minted and persisted once, so U4's UUIDv7 contract is retained without pretending a digest is UUIDv7. Delivery attempts/generations and transport-message ids are never ingredients of the logical target identity. R3's effect idempotency key remains `(runId,effectOrdinal)`; it is a separate key for a separate side effect.

A provider with no stable logical id must require a caller operation id or declare that distinct deliveries are distinct inputs. Identical payloads are not automatically duplicates: a user may intentionally send the same sentence twice. Source IDs are bound to the authenticated adapter/principal and tenant; one principal cannot preempt another's dedupe key. Reusing a logical id with different content is refused, never last-write-wins.

**Proposed conditional control commit.** An append commits events and a compare-and-set on `(controlFence, expectedHead, triggerRevision, occurrenceState)` together. Unique acceptance and occurrence keys are derived indexes maintained synchronously with this append; rebuilding may recreate them but may not serve admissions until verified. No unrelated component writes these tables. C1 has one control writer per deployment; C2 claims use store transactions/generations. Unsupported stores refuse concurrent mode. This explicit seam is routed to X1/X3 rather than inventing a second authoritative mutable queue.

**Publish/ack order.** Authenticate and authorize before decrypting/admitting payload; enforce quotas; commit accepted source event plus occurrence and its operation id; only then acknowledge the webhook or publish a wake hint. If the response is lost, retry returns the original receipt. Raw payloads never enter ingress access logs, cleartext temporary files, URLs or the wake transport. A crash after acceptance but before wake is repaired from the ledger.

**Run creation is a recoverable two-stream protocol.** Under the control fence, reserve budget and commit `delivery.started` with target operation id and immutable request digest. Invoke `runs/start` with that id. Its header commit is the target's authority; after it, record the returned run/receipt in control state. If the response/control acknowledgement is lost, retry that identical operation id; do not create another id or another run. A target without persistent idempotent start/input refuses this delivery mode. Neither this protocol nor a source dedupe record promises exactly-once external effects inside the run; those remain R3's class-specific guarantees.

### 2.6 Update/cancel races, security and resource obligations

- Every revision change uses expected revision and operation id. A change committed before `delivery.started` invalidates the old candidate; the delivery CAS rechecks the current revision and records cancellation/supersession. A change committed after that boundary cannot pretend the target never started: it queues an authorized target cancel if requested and retains its receipt/uncertain outcome. Pause defaults to future starts only; `cancel(active:true)` explicitly includes active targets. Same id/same command is idempotent; same id/different command refuses.
- The target of an accepted occurrence is fixed. A definition tag may be convenient at registration, but resolves to a digest before enablement; explicit `follow_tag` is a later separately authorized revision policy, not the default. Namespace/secret-route/working-directory authority is revalidated at delivery; a changed file is not authorized merely because its path is unchanged.
- `state.write{store:'schedules'}` is necessary but insufficient authority for future starts. A scheduling mandate records the issuer, allowed source/target/definition, principal, validity, occurrence/aggregate budget, secret-route allowlist, maximum frequency/concurrency and unattended posture. The creator must be entitled to delegate that future work. The agent's request or repository document can request a mandate, never mint one. Run-scoped authority dies with its run; an enduring schedule needs an explicitly authorized principal-scoped mandate.
- Each fire rechecks the current mandate, revocations, expiry, admitted definition/components and finite account balance. New effects still pass S3/R3 and Q-41 sandbox enforcement. Unattended schedules apply typed deny to asks unless a separately admitted attended/HITL route is configured; a scheduler itself is not a human-interactive approver. Credentials are broker handles, never long-lived tokens copied into the schedule.
- Bound ingress payloads, accepted events per principal/source, queue count/bytes, active targets, history and retries. Reject overload before acknowledgement. Compact payloads only under retention policy; keep durable dedupe tombstones through the declared source replay horizon. After that horizon, reject expired source epochs or require re-enrollment; never silently accept an old event as new because its tombstone was deleted.

### 2.7 Transitions, producers/consumers and acceptance

```mermaid
stateDiagram-v2
  [*] --> configured: authorized revision committed
  configured --> enabled: mandate and budget valid
  enabled --> paused: revision CAS
  paused --> enabled: authorized enable
  enabled --> cancelled: cancel future occurrences
  enabled --> expired: mandate or schedule expiry
  enabled --> enabled: occurrence emitted or missed range recorded
  cancelled --> [*]
  expired --> [*]
```

```mermaid
stateDiagram-v2
  [*] --> accepted: source fact and occurrence durable
  accepted --> ready: due and target policy eligible
  ready --> delivering: fenced CAS plus attempt reservation
  delivering --> delivered: target durable receipt
  delivering --> retry_wait: transient infrastructure failure
  retry_wait --> ready: recorded backoff due
  ready --> superseded: revision or cancel wins
  delivering --> reconciliation: outcome unknown and target cannot prove receipt
  reconciliation --> delivered: original operation receipt found
  reconciliation --> refused: explicit terminal resolution
  ready --> refused: authority budget expiry or attempt cap
  delivered --> [*]
  superseded --> [*]
  refused --> [*]
```

Producers are principals, admitted ingress adapters, calendar evaluator and run-local wait creators. Consumers are the waker (§3), U4-compatible controls, W3's future fleet reconciler, authorized listings, and audit/trace projections. A lost transport notification changes latency only; unavailable authority/store/custody refuses new delivery. No external call is necessary just to record or inspect a wait.

| Criterion | Acceptance layer | Proposed tier |
|---|---|---|
| AC-R5-A1: public schemas, documented clock/dedupe/race policies and kernel-free adapter example | engineered → public | C0 waits; C2 recurring/source API |
| AC-R5-A2: crash before/after acceptance, before/after target header and before receipt; N repeated source deliveries produce one logical occurrence and one target input/run | fixture-verified | C2 |
| AC-R5-A3: changed payload under same source id refuses; revision/cancel races obey the delivery boundary; unauthorized self-schedule, revoked mandate and stale epoch never start work | fixture-verified | C2 |
| AC-R5-A4: DST gaps/folds, rules upgrade, forward/backward clock, year-long outage and full backlog remain bounded with explicit missed ranges | fixture-verified | C2 |
| AC-R5-A5: actual daemon restart and authenticated test ingress deliver recorded work with sandbox/budget enforcement and no plaintext capture | live-executed → public | C2; not executed by this unit |

**Resources/tier/theses.** One acceptance group plus bounded delivery groups per occurrence, indexes O(pending occurrences), bounded calendar work per pump; throughput and latency are unmeasured. C2 after the C1 server, with C0 wait schema reused rather than a mandatory scheduling package. T1 **supports** (one record), T2 **supports** (future work is authorized), T7 **supports** (injected target), T10 **weakens** if recurrence enters C0; keep it out. T8 **supports** only as an integration seam, not a novelty claim.

## 3. Part R5-B — pending work, native wake and reconciliation

### 3.1 Responsibility, alternatives and standalone seam

The waker owns candidate discovery, one earliest physical wake, bounded claim/delivery, startup reconciliation and lag reporting. It does not own the run lease, compute-stop mechanism, effect retry policy or approval verdict. R3's independent per-holder heartbeat continues to renew the run lease every `leaseMs / 3`; centralizing persistent deadlines does not turn lease renewal into a queued background job that can starve behind model work.

A process timer per effect is useful inside a live driver but loses future work on exit. A timer per stored row scales poorly and permits stale rearm races. A mandatory hosted engine violates the local-first boundary (R6 §4.1). The chosen design combines a rebuildable pending projection with one earliest alarm and a periodic reconciliation pass; optional engines consume the same run facts through their own adapter. Cloudflare F1 is the mechanism precedent; R6/L5 define placement constraints.

```ts
interface PendingWork {
  scan(q: { owner?: PrincipalRef; afterPage?: PageToken; limit: number }): Promise<PendingPage>;
  plan(run: RunId, head: Seq): Promise<WakePlan>; // pure fold over committed facts
  verifyReady(): Promise<{ complete: true; cursors: ProjectionCursor[] } | PendingRefusal>;
}
interface WakePlan {
  runId: RunId; root: RunId; head: Seq; fence: Fence;
  driver: 'native' | { binding: EngineBinding; at: EventRef };
  state: 'idle' | 'suspended' | 'waiting' | 'parked' | 'terminal' | 'restore_hold';
  reasons: { cause: EventRef; kind: WakeKind; dueAt: Instant; target?: EventRef }[];
  earliest?: Instant; after?: Seq;
}
type WakeKind = 'input' | 'approval_answer' | 'approval_deadline' | 'timer'
  | 'attempt_deadline' | 'retry' | 'child_terminal' | 'spawn_deadline' | 'run_deadline';
interface NativeWaker {
  pump(o: { now: Instant; maxRuns: number; maxOccurrences: number; maxMillis: number }): Promise<PumpReport>;
  changed(hint: { runId: RunId; after: Seq }): void; // optional hint, never the fact
  stop(): Promise<void>;
}
interface WakeBackend {
  capabilities: { resident: boolean; survivesProcessExit: boolean; clockDomain: string;
    dueWake: 'while_running' | 'external_service' | 'none'; maxDeclaredLagMs?: number };
  arm(input: { store: StoreId; generation: number; dueAt: Instant }): Promise<void>;
  disarm(input: { store: StoreId; generation: number }): Promise<void>;
}
interface WakeAdvance { // behavioral seam over accepted Resumer; not a newly ratified Engine method
  resume(run: RunId, cause: EventRef, policy: ResumeOptions): Promise<ResumeReport | ResumeRefusal>;
}
```

A standalone adopter passes a `Resumer` and its own loop/advance function, calls bounded `pump` on startup and when its timer fires, and implements `WakeBackend` with its existing scheduler. Without a resident backend, `plan` still gives the next due instant and `pump` reconciles on demand. `createDurableRuntime` and an engine adapter remain separately adoptable without importing the native waker, as R6 requires.

### 3.2 One pending projection and earliest wake

`P-wake` is proposed as an R2-compliant projection: per-run cursors, declared lag, idempotent replay, no independent source of truth. It folds timer/wait events; authority requests/resolutions; effect markers and settles; K1 retry/cancel/run state; W1 child terminal/spawn state; and active `engine.binding.*`. The cross-run control stream adds occurrences and inbox reservations. Rows contain structural references, eligibility/deadline and revision/fence/head—not content or capabilities. An index on `(eligibleAt, root, runId)` serves bounded scans; run state determines driver ownership before dispatch.

For native eligible work, the next physical wake is the minimum of pending internal deadlines, due occurrences, recorded retry eligibility, queued-spawn expiry, and the safety-reconciliation deadline. All reasons due for one run are coalesced into one candidate; the winning driver folds and consumes each due reason once. Do not arm an immediate repeated callback for a parked/held/engine-bound/restore-held row: expose its overdue state, apply bounded backoff or its owning driver's path.

**No lost rearm.** A writer commits durable work, then signals a generation change. The waker serializes recomputation: read generation/head set, calculate earliest, arm under that generation, and reread; if anything changed, recompute. A stale callback rechecks durable state and has no authority to execute its old candidate. A commit during rearm either appears in the reread or in the independent reconciliation pass. Timer creation does not depend on the notification succeeding. The index's cursor can never be advanced ahead of the committed events it applied.

On startup, rebuild/validate pending state before declaring scheduling ready. Missing projections cannot mean “nothing pending.” Run admission and timer registration fail closed if their required pending fact cannot be recovered. A store-wide timestamp or sequence is not a cross-run cursor; use R2 per-run heads and bounded pages, with periodic full coverage so old runs cannot disappear behind a time watermark. Candidate scans may be stale; acquisition always checks the authoritative fold and current fences again.

**Engine reconciliation.** `DurableRuntime.pending({bound, since})` remains the R6 source for bound-run reconciliation, and shares the same P-wake/P-search facts. Treat `since` as an optimization hint, never the sole completeness proof; periodically cover all bound rows. A committed input/approval/child fact is signalled with `{runId, after}` through `EngineAdapter.wake`, then the engine reads it. A lost signal retries the same position. Engine `wait.until` owns bound-run deadlines. Extending the pending seam to explicitly enumerate overdue bound waits/processed heads is a proposal for X1/X3; until present, the adapter's durable timer and a full binding reconciliation provide the available contract. No fallback calls native `resume` while the binding is active.

### 3.3 Claim and advance algorithm

1. **Deployment gate first.** Healthy custody/store/admitted code; no L5 restore hold or read-only mirror. A restored old occurrence may already have run after the backup; new StoreId does not authorize reissue. Read scheduling authority and budget account state; reject unavailable/uncertain state.
2. **Read and classify.** Fold current root and target heads. Drop already-consumed causes, terminal targets and superseded occurrences. Parked targets/ancestors remain parked. An active engine binding routes to its adapter only. No routing decision is taken from an unverified stale projection.
3. **Root before child.** Recover the root through R4, then descendants. If the root refuses, parks or cancels, do not independently resume a suspended child. Reattach live children; do not steal their healthy lease. A child result already committed remains available to the parent regardless of notification loss.
4. **Claim before work.** Claim a scheduler delivery under its own control generation and count its delivery attempt durably before any target call. Acquire the target's existing R3 lease through `Resumer`; a live holder returns `held` with retry time, never unfenced fallback. Scheduler claim and run lease are different: the former prevents duplicate dispatch work; the latter fences run writes. Neither replaces the other.
5. **Fence compute.** R4/R3 perform stop/reconciliation before in-doubt effects. Cooperative abort is recorded as cooperative. Confirm local process/session termination where that contains the effect; remote actions already accepted require target evidence, real fence or reconciliation. Merely passing a marker's deadline is not proof of stop (§3.5).
6. **Advance once.** The resumed driver revalidates authority/budgets/approval route; processes due facts and pending inputs under the run fence; executes only via R3; returns at terminal, durable wait, idle or bounded slice. A new model call needs its normal reservation. A wake hint alone is not a synthetic user instruction, progress fact or reason to make a model call.
7. **Commit observation/receipt, release and rearm.** Persist delivery result/backoff and target receipt, release unused reservation/claim, and recompute earliest. Crash between target commit and receipt re-enters using the same operation/cause. Release the run lease only after a committed suspension/wait boundary and confirmation that no unfenced in-flight execution has been abandoned.

`held` before a target invocation does not consume the run's effect/model retry budget. Infrastructure delivery attempts are finite and separate from R4's durable `resumesWithoutProgress`, K1 model retries and R3 effect attempts. A crash after `delivery.started` counts; refusal before it does not mint an attempt. After delivery-attempt exhaustion, mark the occurrence `needs_attention`/failed with a typed reason and stop automatic redelivery; do not terminalize an otherwise healthy run merely because its hint transport failed. R4 alone decides run parking. An authorized retry of the same occurrence preserves the cause, target operation and spent attempt history; increasing a cap is a recorded control decision.

### 3.4 Child completion and queued-spawn deadlines

For W1 `notify:'wake'`, the child's terminal EventRef is the dedupe cause. The projection records an obligation to inform the parent; no attempt is made to append into a parent without its writer fence. A live parent is notified at its next step boundary. An idle unowned parent is an eligible wake candidate; acquisition/fold then appends W1 `subagents.child.finished` and the result/input with the stable operation identity, before opening a follow-up turn. W1 names the EventRef as operation identity, whereas U4 names UUIDv7 `OperationId`: preserve the EventRef as **causal/dedupe identity**, mint the wire operation id once in the durable obligation, and route the vocabulary reconciliation to X1. Do not generate a new UUID on every delivery.

If the parent is suspended, recover the root/tree first. If parked, record an outstanding delivery and alert through L5; never unpark it. If engine-bound, signal its adapter, never the native waker. If terminal, do not append after its terminal event (R2); record `delivery_closed_target` in control state and keep the child result inspectable. This also diagnoses a child that completed after parent cancellation without claiming it was authorized to outlive the parent. `notify:'none'`/`'append'` never creates an unsolicited wake turn. Background children retain W1's unattended, carved authority and lifetime rules.

A queued spawn stores its absolute deadline and pre-start reservation in the parent's existing intent. The earliest-wake fold includes that deadline. Slot availability and deadline expiry race under the parent fence: a durable child-start marker before the deadline wins; otherwise the spawn settles `spawn_refused` with reason `queue_deadline`, releases its unused carve and creates no child. Once the child header exists, it is an actual child: timeout/cancel uses W1's cancellation and accounting, never “release everything because it was queued.” No-driver expiry is processed on the next eligible wake/resume; while no driver exists the status may read overdue, but it does not fabricate a historical child stop.

### 3.5 Failure/recovery and stop evidence

| Fault or race | Required outcome |
|---|---|
| Two wakers receive unrelated transport messages for the same cause | Same occurrence/operation; one conditional claim; one target logical input; all duplicates point to its receipt |
| Claim/run-lease backend unavailable or renewal fails | No new target/effect dispatch; hard-stop procedure for owned live work; visible infrastructure reason, no Noop provider |
| Old holder pauses past lease, then resumes | New generation rejects its writes; abort/kill/fence old compute and reconcile any accepted remote effect before a dangerous retry |
| Only a cooperative timeout has elapsed | Eligible for inspection, not safe automatic retry of at-most-once work; retain uncertain outcome, reconcile/probe under valid stop evidence |
| Target enforces expiry/generation with a proven bound | Record capability/receipt and bound used; after the bound, recover per R3's effect class; a successful local abort is not claimed to enforce the remote target |
| Process exits with a durable wait | State and absolute deadlines persist; release lease once safe; next available driver folds them, no Promise/callback reconstruction |
| Lost wake or crashed waker | Startup/periodic full coverage finds unconsumed causes; stored attempts/backoff remain unchanged |
| Code/keys/approval route no longer valid | Typed resume refusal or S3 invalidation; leave suspended by R4 default; alert once on meaningful state change |
| Engine unavailable | Keep active binding and hold native wake; adapter/operator recovery or explicit safe detach, never automatic double driving |
| Detach/attach races with native claim | Binding change under run lease plus control generation; recheck after acquire; new owner only after old driver stopped/settled; if proof unavailable, hold |
| Restored backup predates accepted source/start/effect | Recovery hold; source/log/target reconciliation; restore alone neither clears dedupe nor rearms recurring work |

An engine's `cancelStep` acknowledgement must state what was stopped. “Cancellation requested” is insufficient; a running remote request may outlive the engine attempt. An unenforced deadline never becomes a guaranteed execution bound simply because the record calls it `deadline`. F5 is a convergence requirement, routed to X3/L7 alongside R6's existing engine-handoff crash-loop question. R5 does not exempt clean wakes from R4's guard itself. It avoids no-op resumes by coalescing/deduping before acquisition; actual acquisitions still use the accepted guard until X3 decides the classification.

### 3.6 Transitions, roles, resources and acceptance

```mermaid
stateDiagram-v2
  [*] --> rebuilding: healthy store opens
  rebuilding --> held: restore hold or incomplete projection
  rebuilding --> armed: pending facts verified
  armed --> scanning: earliest alarm or committed change or safety scan
  scanning --> armed: no eligible work
  scanning --> bound_route: active engine binding
  bound_route --> armed: adapter signal or recorded retry
  scanning --> skipped: parked terminal or held parent
  skipped --> armed
  scanning --> acquiring: native root eligible
  acquiring --> armed: held or typed refusal
  acquiring --> fencing: exclusive run lease
  fencing --> reconciliation: stop not proven
  fencing --> advancing: safe class or sufficient stop evidence
  advancing --> armed: durable wait idle or terminal
  advancing --> stopped: lease lost
  reconciliation --> armed: later evidence or operator resolution
  held --> rebuilding: explicit recovery release
```

Producers: committed run/control events and advisory change notifications. Consumers: native `Resumer`, engine adapter, deadline owners (authority/effects/budget/spawner), and L5 status/notification surfaces. Pending indexes and hints carry no raw content; reading an approval preview still requires the principal's `content.read`. Principal/tenant filtering applies to scans and observed status. The system-service identity can wake within recorded mandates; it cannot grant authority, increase ceilings or answer approvals.

Resource hypotheses: O(log N) earliest-index lookup, O(batch) reconciliation, one arm per store not per waiting run. Proposed pump caps are 100 runs/100 occurrences or 50 ms of planning work before yielding; these are configurable uncalibrated defaults for fixtures, not measured throughput. Model/tool work executes outside the index scan under run concurrency limits. Safety scan interval proposal 30 s, with observed lag/oldest due item exported; no latency promise during overload, process absence or restore hold. Active run heartbeat traffic remains R3's O(active holders / lease interval), not O(all waiting runs).

| Criterion | Acceptance layer | Proposed tier |
|---|---|---|
| AC-R5-B1: remove all projections and notifications, rebuild from events and recover identical pending work; insert an earlier deadline during rearm without losing it | fixture-verified | C0 fold; C1 deadline service; C2 full waker |
| AC-R5-B2: duplicate/stale wakes, concurrent claims, lease partition and paused holder produce no unfenced write or unsafe external retry | fixture-verified | C1 single-owner, C2 distributed claims |
| AC-R5-B3: overdue approval, attempt and queued-spawn deadlines are handled on next available drive; no-process case reports overdue without promising punctual execution | fixture-verified | appropriate wait owner tier |
| AC-R5-B4: child completion wakes idle parent once; parked parent stays parked; roots precede children; parent ends and active child cancels bottom-up | fixture-verified | C2 durable child wake |
| AC-R5-B5: engine binding/outage/attach-detach races never cause native advance; lost engine signal is recovered through pending reconciliation | fixture-verified → live-executed | C2 adapter gate |
| AC-R5-B6: actual process kill/restart during durable wait, plus blocked stale process and remote accepted-but-unsettled request, preserve bounds and uncertainty | live-executed | C1/C2; future L7 leg |
| AC-R5-B7: publish standalone waker guide with wake capability, no-process limits, lag/hold status and recovery steps | public | C1/C2 |

**Tier/build/theses.** C0 owns the wait fold and manual resume correctness; a C1 narrow deadline service can live in the resident server composition over public wait APIs, subject to X4 confirming its package boundary. U1's full `scheduler` package and W1 durable wake remain proposed C2, before optional engines' live acceptance. T1/T2/T7 **supports**; T9 **supports conditionally** (state machine/index possible in TS, OS stop proof delegated); T10 **weakens** as operational breadth and **supports** the small C0 boundary.

## 4. Part R5-C — restart-safe waits and the long-running run lifecycle

### 4.1 Boundary, alternatives and interfaces

A wait is an unresolved durable condition in a run's existing effect/input lifecycle. `WaitPlanner` owns registration/folding and what can make the condition ready; S3 owns approval validity, K1 owns turn/run guards, R3 owns attempt outcomes, W1 owns joins, and R4 owns resume. Waiting never requires a model call, open HTTP request, live Promise, retained credential value or running sandbox. Nor is it R4's `parked` crash-loop substate; this note uses “waiting” only as a projection of pending conditions.

Alternatives are a suspended JavaScript stack (not recoverable by R2), a replay-to-wait program (Vercel's hook contract, F4, but unnecessary for Heniochos's event fold), and the selected explicit wait record over the existing effect state. Cloudflare F1's persisted wake instant is retained; its platform-specific handler recovery is not required.

```ts
interface WaitPlanner {
  create(request: WaitRequest, writer: RunWriter): Promise<{ wait: EventRef }>;
  fold(events: AsyncIterable<LedgerEvent>): Promise<WaitView[]>;
  readiness(wait: WaitView, facts: WaitFacts, now: Instant): WaitReadiness;
}
interface WaitRequest {
  kind: 'timer' | 'approval' | 'input' | 'child' | 'attempt' | 'spawn_slot';
  binding: EventRef; until?: Instant; // approval/attempt deadlines refer to their owner's recorded deadline
  resolution: 'first_valid'; route?: ApprovalRouteRef;
  policyDigest: Digest; operationId: OperationId;
}
interface WaitView { id: EventRef; binding: EventRef; kind: WaitRequest['kind'];
  state: 'pending' | 'resolved' | 'cancelled'; dueAt?: Instant;
  resolvedBy?: EventRef; resolution?: 'answer' | 'elapsed' | 'input' | 'child' | 'invalidated' }
type WaitReadiness = { ready: false; next?: Instant }
  | { ready: true; cause: EventRef; action: 'continue' | 'expire' | 'revalidate' | 'reconcile' };
```

Registration of an approval/attempt wait refers to the authority request/effect marker rather than inventing a second mutable expiry. If `scheduler.wait.created` is separate, commit it in the same owner group where possible; if absent, the projection derives the wait from the authoritative request/marker. A missing advisory wait event must not suppress an approval expiry. Pure `sleep` records `scheduler.timer.set` once, and its fired fact never invokes user code already executed before the wait.

A hand-rolled loop can append a wait, exit, and later fold the run through `Resumer`/`WaitPlanner`; it provides its own continuation from state and adopts no kernel or recurring scheduler. A plain `runs/send` follow-up opens a turn in an idle run under `keepOpenAfterTurn`; otherwise a new run in the same conversation is explicit, preserving K1/R2's accepted granularity.

### 4.2 Approval resolution and restart order

The pending effect retains authoritative encrypted arguments, preview ref, `approvalId`, binding digest, requirement/policy identity, requester principal, requestedAt, absolute deadline, allowed approver classes, route reference and deny-on-expiry policy. No credential, websocket id or ephemeral session token is persisted as future authority.

1. Stop at the durable boundary after the approval request commits. If no work is in flight, release the lease and process/box resources. Preserve the logical pending approval and run state; a driver stop can be `suspended` while its wait projection remains pending.
2. Bring custody/store and configured approval routing up before the recovery sweep. On a manual local resume, the authenticated principal's attached surface provides the route; on a daemon, a configured functioning notification/approval route can do so. A mere stale client id does not.
3. Revalidate every unresolved approval and recorded-but-undispatched permit against current grants, revocations, scope, expiry, definition/tool binding and the route. Under accepted S3/U4 rules, an unanswered approval with no eligible route at actual resume becomes typed deny `resume-invalidated`. R5 does not silently preserve it as approved, or replace the missing human with the scheduler.
4. Serialize answer, expiry and cancel against the pending request under the run's current writer/control operation path. The winning committed resolution is final. A positive answer must be authenticated and eligible, match the binding, and reach the deciding transaction while its deadline is still valid; an old sender timestamp cannot backdate approval. At `now >= deadline`, expiry/deny wins over a newly arriving positive answer. A reply already committed before expiry remains a recorded answer but must still pass fresh pre-dispatch checks.
5. Repeated identical answer operation ids return the existing receipt; later competing answers return `already_resolved`. Wrong binding, superseded request, wrong principal and late approval refuse with a typed reason. A general inbox message or wake signal can neither resolve nor extend the request.
6. Any subsequent effect dispatch obtains a fresh permit from the current decision point; one-shot approval is consumed at its existing R3 boundary. A fork/successor does not inherit it. Human-interactive classes still require a qualifying live surface at answer, even after a multi-day wait.

When all processes are off, the stored deadline continues to exist. At its time nothing can append; an authorized reader later reports “overdue, not yet processed,” and the next driver records the real resolution time and original deadline. It does not forge an expiry event timestamp as if a daemon had been running. If the deadline expired while the machine was off, the approval is denied on recovery, not discarded or refreshed.

### 4.3 Explicit clock contract and a long-HITL profile

The ordinary K1 `default@1` is not a days-long wait configuration: it proposes a 15-minute approval timeout, a 15-minute step timeout, 30-minute turn wall and a 10-minute no-progress guard. This design does not raise those defaults. An hours/days acceptance fixture binds a distinct reviewed policy whose resolved values are written before execution and whose authority/budget bindings remain unchanged after restart.

| Clock/counter | Across durable waiting and restart | Source/required decision |
|---|---|---|
| Approval deadline | Absolute UTC instant from original request; never paused or recalculated | R3 §5.6, S3 §4.7 |
| Attempt deadline | Original marker deadline plus declared enforcement semantics; expiry schedules inspection and does not establish stop by itself | R3 §5.5–§5.6, F5; X3 tightening |
| `turn_wall_ms` | Live approval/tool waits count; idle between turns does not. K1 §5.15 explicitly excludes time in `suspended`, unlike live waiting. Preserve accumulated time; do not reset at resume | K1 §5.5/§5.15; residency-sensitive distinction goes to X3 |
| Step/no-progress limits | Keep their recorded policy and accumulated state; do not exempt a HITL wait unless the converged policy expressly says so. Use values large enough in the long-wait fixture | K1 §5.3/§5.5/§5.8; precise suspension treatment goes to X1/X3 |
| Optional `run_wall_ms` | Lifetime cap from the run's recorded start; R5 proposes absolute enforcement across idle/suspended time, as K1's lifetime intent suggests; do not silently change accepted clock vocabulary | K1 §5.5 “optional lifetime cap”; X3 confirms absolute semantics |
| Goal/mandate expiry | Absolute wall instant; bounds autonomous reach independently of driver residency or successor runs | §5 proposal |
| Tokens/cost/steps/retries | Durable usage/reservations and counters survive every wake/resume; no wait/refire/rollover resets them | K1/R3, §5 |

For a graceful durable suspension, record the boundary and accumulated active time before releasing resources. For an unobserved crash, the exact stop instant may be uncertain: retain the last confirmed clock/heartbeat evidence, record the uncertainty, and conservatively bound/charge the unknown active interval until reconciliation. Never label the whole unknown gap idle for free. Physical absolute deadlines are unaffected. A hostile/local clock rollback cannot be solved by event bookkeeping; clock uncertainty holds deadline-sensitive approval/dispatch rather than extending authority.

**Concrete 48-hour fixture profile, not a product default:** approval deadline 72 h; step timeout 73 h; turn wall 74 h; no-progress window 74 h; run lifetime 96 h; fixed finite token/model/cost/tool budgets. Tool-execution timeouts remain short and separate—the long approval wait does not authorize a 73-hour uncontrolled command. Fixture steps: open turn and approval; durably suspend with no in-flight work; kill/restart the host process; advance a fake clock 48 h; restore the approved route; answer exact binding; revalidate; dispatch once. Separately keep a driver live for the whole simulated wait and show the same profile allows it without resetting turn time. At 72 h unanswered, deny; at 96 h run lifetime, terminate per the guard even if an approval route returns later.

This makes the critical acceptance feasible without interpreting process death as permission to bypass a limit. A user who chooses the ordinary profile gets its ordinary timeout, even though the denied request remains historically durable. X3 must converge a single explicit wall-clock policy across K1, R5 and surface defaults; X1 names its recorded fields; S7 owns the profile/approval-route presentation. R5 does not silently “fix” frozen K1 wording or concurrent U2 proposals.

### 4.4 Lifecycle and concrete failure timelines

```mermaid
stateDiagram-v2
  [*] --> running: admitted run and turn
  running --> waiting: durable timer approval or join condition
  waiting --> suspended: safe resource release or driver stop
  suspended --> validating: authorized wake through R4
  validating --> parked: crash-loop guard
  validating --> waiting: valid unresolved condition and route
  validating --> running: committed resolution consumed
  waiting --> running: answer elapsed timer or child fact
  waiting --> running: approval expiry yields typed denial
  running --> idle: turn closes and keepOpenAfterTurn
  idle --> running: durable follow-up input
  running --> terminal: K1 outcome
  waiting --> terminal: cancel or applicable run budget expiry
  suspended --> terminal: authorized cancel after recovery
  parked --> validating: explicit authorized unpark only
  terminal --> [*]
```

| Timeline | Required facts and result |
|---|---|
| Approval requested Monday, driver exits after committed wait, host restarts Wednesday, human answers | Same run/effect/approval/binding and original deadline; route and grants checked; one resolution/permit; no replay of earlier tool calls |
| Answer commits, response drops, driver dies before dispatch | Retry answers return same decision; resume revalidates permit; intent without marker follows R3's never-started branch |
| Deadline and answer race at Wednesday noon | Pending-state conditional resolution, store-clock validity; at/after deadline new approve refuses; one recorded winner |
| Grant revoked while no process runs | Next answer or dispatch revalidation denies; wake itself cannot restore the grant |
| Human closes browser, local driver remains | A durable request remains pending until expiry; browser connection is not its identity; actual resume still applies route rules |
| Parent awaits child, both drivers stop, child later has durable completion | Root resumes first; child terminal ref yields one parent input; no restarted child after terminal and no auto-unpark |
| Crash after an external request was accepted remotely but before settle | Stop/prove/reconcile; no “timeout passed so retry” shortcut; unknown remains visible |
| Backup was taken before Monday's accepted request/effect, restored Wednesday | Entire restored scheduling domain held before resume; latest-head/source/target reconciliation, not normal crash restart |

### 4.5 Security, resource expectations, acceptance and tier

Authority/secret obligations apply for the whole wait: access to pending previews is authorized; content is encrypted from first write; no cleartext timeout/job payloads; route tokens are reissued from current custody/grants, not resurrected from saved process state. Erasure follows S4's live-scope guard: cancel/close affected runs before destroying scope keys, then retained structural waits cannot decrypt/restart them. Pending waits hold content by reference only and do not block key zeroization indefinitely. A wait cannot keep a principal's revoked authority alive.

Producers are timer/authority/effect/spawn/input owners. Consumers are the waker, `Resumer`, authority channel and authorized surfaces. Memory is O(active drivers), not O(wait duration): waiting state resides as bounded durable records, and a suspended waiting run need not keep a sandbox or model session allocated. Storage grows with state changes, not heartbeat ticks over days. Holding a live driver deliberately retains its normal lease heartbeat cost; detached waits do not. No wake latency or provider billing saving was measured here.

| Criterion | Acceptance layer | Proposed tier |
|---|---|---|
| AC-R5-C1: 48-hour simulated approval survives process/store reopen with identical identity, encrypted arguments, deadline, counters and authority binding; answer resumes once | fixture-verified | C0 durable state/manual resume |
| AC-R5-C2: expiry, revocation, missing route, simultaneous answers, cancel and changed bindings produce the specified single outcome | fixture-verified | C0 core; C1 multi-client |
| AC-R5-C3: ordinary short profile expires; explicit long profile succeeds; live waiting and graceful suspension preserve declared clock behavior; crash interval uncertainty never resets a counter | fixture-verified | C0 clock contract; convergence gate |
| AC-R5-C4: actual host/process restart after a multi-hour wait, authenticated answer and real sandboxed harmless effect; include one multi-day elapsed wait before claiming that duration publicly | live-executed | C1 operational claim; not executed here |
| AC-R5-C5: public manual/daemon examples distinguish pending, overdue, suspended, parked, restore hold and route invalidation | engineered → public | C0/C1 |

**Tier/build/theses.** C0 round 1: durable waits and explicit resume with encrypted state; C1 first server round: remote approval routes and unattended deadline processing when a process exists; C2 full scheduler integrates them. T1/T2/T7 **supports**; T10 **supports** (no resident daemon required for durable C0 state), with explicit operational limits. T4 **weakens equivalence**: a hosted participant's own wait/resume fidelity remains declared by its adapter; the ledger cannot create foreign resumability.

## 5. Part R5-D — durable agent identity, goals, inbox and background runs

### 5.1 Responsibility and alternatives

An `AgentId` is a stable owned routing identity, not a process, model conversation, principal, run or new authority source. A `GoalId` identifies an explicitly authorized work objective and its accounting contract across a finite sequence of runs. An inbox stores accepted inputs while no run can consume them. These are scheduler control entities whose durable facts project over the same ledger; they do not replace K2 memory or K7 definitions, and they do not implement W2 graphs or W3 fleet selection.

The immortal-run alternative eventually accumulates history and entangles lifecycle with process uptime. A fresh independently funded run for every tick loses the goal's aggregate bound (F7). A W1 background child cannot be used as an immortal independent agent because it never outlives its parent. Chosen: a stable identity with explicit goals and inbox entries, linking ordinary finite runs with `continues`/causes and durable account reservations. K1/R2's `keepOpenAfterTurn` remains available when one open run is appropriate. Symphony F4's distinction between intent and worker claim is useful; its in-memory execution state is not adopted.

### 5.2 Interfaces, data and standalone adoption

```ts
interface DurableAgents {
  register(spec: { id: AgentId; owner: PrincipalRef; definitionDigest: Digest;
    inbox: InboxPolicy; mandate: SchedulingMandateRef }, control: ControlCAS): Promise<AgentReceipt>;
  setGoal(agent: AgentId, spec: GoalSpec, control: ControlCAS): Promise<GoalReceipt>;
  deliver(agent: AgentId, input: InboundEnvelope, auth: AuthenticatedIngress): Promise<IngressReceipt>;
  view(agent: AgentId): Promise<AgentView>;
  pauseGoal(goal: GoalId, control: ControlCAS): Promise<GoalReceipt>;
  cancelGoal(goal: GoalId, o: { activeRuns: boolean }, control: ControlCAS): Promise<GoalReceipt>;
}
interface GoalSpec {
  goal: GoalId; objective: ContentInput; conversation: ConversationId;
  definitionDigest: Digest; mandate: SchedulingMandateRef; account: AccountAllocationRef;
  completion: { kind: 'principal' } | { kind: 'verified'; contractDigest: Digest };
  limits: { maxRuns: number; maxConcurrentRuns: number; expiresAt: Instant; maxQueuedInputs: number };
  continuation: 'explicit' | { on: ('input' | 'timer' | 'verified_progress')[]; policyDigest: Digest };
}
interface InboxPolicy { maxEntries: number; maxBytes: number; ttlMs: number;
  ordering: 'acceptance_order'; busy: 'follow_up' | 'reject'; overflow: 'reject' | 'coalesce_declared_key' }
interface GoalView { goal: GoalId; state: 'active' | 'waiting' | 'paused' | 'needs_attention'
  | 'completed' | 'cancelled' | 'expired' | 'budget_exhausted';
  runs: { runId: RunId; ordinal: number; reservation: EventRef }[];
  remaining: BudgetView; next?: Instant; lastProgress?: EventRef }
interface CrossRunAccount {
  reserve(key: EventRef, request: BudgetVector, expected: AccountVersion): Promise<Reservation | Refusal>;
  charge(run: RunId, through: Seq, expectedAccounted: Seq): Promise<ChargeReceipt | AccountConflict>;
  reconcile(key: EventRef, outcome: ChargeEvidence): Promise<BudgetView>;
}
```

A team using its own loop/issue tracker registers an identity, binds a finite mandate/account, and supplies the same `RunDelivery`/`WakeAdvance` seams. It may adopt only the inbox and manually drain it. No native kernel, model, hosted engine, memory service or UI is required. These account methods express required semantics for downstream accounting convergence; R5 does not claim an accepted meter already implements them.

Control records include `scheduler.agent.registered/revised`, `scheduler.goal.created/revised/paused/completed/cancelled`, `scheduler.inbox.accepted/assigned/consumed/expired`, and goal-run reservation/start/outcome links. Body text and inputs live only in encrypted content refs. A goal has an explicit conversation erasure scope; successor runs normally share it. An inbox item accepted before a target exists is assigned an explicit scope immediately (the goal's or an inbox conversation), never written in plaintext while waiting for run creation. A run reuses that scope by default; cross-scope movement requires an authorized copy/provenance contract and is held where L5's content-movement convergence remains unresolved. Agent deletion is not silently equivalent to deleting every conversation it ever referenced; scope inventory and explicit erase determine that action.

### 5.3 Inbox delivery and single-run selection

1. Authenticate and admit the input, commit content reference/accepted fact and immutable identity, then acknowledge. Record external timestamp as source data; order by local acceptance position within this inbox, not timestamps from different senders. Cross-inbox/run ordering is not promised.
2. Under the agent control fence, choose the target once: an eligible open run with matching goal/definition/scope, or a newly reserved successor under the goal's continuation contract. Persist `inbox.assigned` and target operation id before sending/starting. This routing decision cannot be recomputed differently after a crash.
3. If a matching open run is idle, `runs/send` queues a follow-up/open turn. If running, default `follow_up`; steer requires explicit source authority and target policy. If awaiting approval, input queues and cannot answer it. If parked or restore-held, the item stays queued/held and cannot force unpark. Engine-bound delivery signals the engine after the input commits.
4. Mark consumed only after the target's durable input receipt, not after a network send or a model response. A crash retries the same operation; repeated delivery cannot open another turn. A lost target receipt is reconciled through operation identity, never by sending a new input id.
5. If the chosen target closes before input acceptance, record that refused outcome. Retargeting to a successor is a new explicit assignment generation under the goal contract, with old operation proved unaccepted/closed; an unknown outcome is reconciled first. No automatic new run bypasses exhaustion, denied authority, erased content or parent/goal cancellation.
6. Inbox TTL expiry is an absolute deadline; expiry before assignment prevents delivery. After target acceptance, expiry does not retract consumed input. Reclaim payloads/tombstones only under declared retention/source replay horizon. Coalescing is allowed only on a declared semantic key and records which entries were represented; never silently collapse arbitrary human text.

### 5.4 Budget and authority continuity

Every goal/schedule has a finite lifetime and funding contract. Default: one finite aggregate account covering all successive/concurrent runs, effect retries and model retries, plus `maxRuns` and concurrency limits. A reservation commits before a new run is started; its maximum request cannot exceed available balance on any dimension. A process restart, new run id, calendar window, crash retry or history rollover cannot replenish it.

Account equations use durable confirmed consumption C and **unconsumed outstanding** reservations R: `available = authorizedCeiling − C − R`. A reservation is keyed by the occurrence/assignment EventRef and reused on retry. The account keeps one monotone `accountedThrough` cursor and accounted cumulative vector per run, plus each reservation's remaining vector. A charge request names a committed target head and the expected old cursor; the meter reads/folds the canonical ledger suffix `(accountedThrough, through]`, including every usage correction in order, rather than trusting an arbitrary caller-supplied total. A request at/below the cursor is a no-op; a mismatched expected cursor retries from current state. A forward request with unavailable/missing suffix refuses—it cannot skip a gap. The transaction CASes the account version and per-run cursor, applies only the new delta, records its source range, and advances the cursor together. Overlapping or out-of-order cumulative reports therefore cannot be charged as independent new totals.

For **nonnegative newly accounted consumption d ≥ 0 only**, that same transaction moves the funded amount from its reservation into consumption: `C += d`, `R -= min(d, remainingReserved)`, and `remainingReserved` shrinks by that amount on each dimension. This transfer leaves availability unchanged for spend already reserved; spend exceeding the reservation reduces availability and records the accepted meter's explicit overshoot, never subtracting reserved spend twice. Release reduces R only by the still-unconsumed remainder and is itself a once-only state transition. Estimated consumption already transferred into C is reconciled by a referenced correction, not charged again in full. A signed correction never blindly enters the nonnegative transfer formula above. Unpriced/unknown work retains the conservative reserve or charge specified by the meter policy, never both for the same amount and never assumed zero. A terminal target releases unused reserve only after final usage/child reconciliation, including W1's already carved children. For nested trees, the successor's account charge is the parent run's inclusive accounted usage; do not charge its children a second time. The source/correction rules and vector transaction are T3/X1/X3 accounting-convergence requirements, not an implementation claim.

A correction is an immutable adjustment event referencing the original usage/estimate EventRef, its prior adjustment lineage, account and run. Its identity and the per-run cursor/account CAS make application once-only; a reused id with changed evidence refuses. A negative correction may reverse only the still-reversible amount of the referenced estimate under the recorded meter policy, cannot make accounted consumption negative, and cannot erase other committed usage. For an **active** reservation, the proposed conservative policy first lowers C by the validated credit and restores only the corresponding still-authorized unconsumed carve to R in the same transaction, capped by `max(0, originalAuthorizedCarve − correctedRunConsumption − explicitlyReleasedCarve)`; any credit outside that original carve returns to the account. It does not increase the run's authorized ceiling. For a **settled/released** reservation, the adjustment lowers C and returns the credit to account availability while R remains unchanged: it cannot resurrect the reservation or authorize new work in that run. Positive corrections consume any active outstanding reserve under the nonnegative rule and record uncovered overrun; a settled reservation remains settled. A correction cannot undo a previously committed release or refund it twice. Exact vector comparability, price revisions, rounding, correction ordering and permitted estimate reversals belong to the still-open accounting owner T3, with X1/X3 schema/transaction convergence. Until that policy admits the evidence, retain the conservative prior charge/hold; do not issue a speculative credit.

A permitted run may use only its carved vector. A new successor gets a new vector no larger than the durable account remainder, not the old initial vector. Rollover transfers the existing obligation/history and remaining allocation; it is not an authorized budget extension. `run_wall_ms` remains each run's declared cap, while goal/mandate absolute expiry and aggregate compute/spend limits span successors. Scheduling another occurrence at exhaustion moves the goal to `budget_exhausted`/`needs_attention`, not a fresh autonomous goal.

An operator may authorize replenishment or recurring funded windows only by an explicit standing contract: window definition, per-window cap, maximum occurrences, finite mandate expiry, concurrency and lifetime/total bound or explicit finite set of funded windows. Window rollover records a new allocation with the authorizing decision; unused funds do not silently roll over, and overlapping runs reserve against the applicable window chosen once. The model cannot choose a new window/account to evade a cap. Detailed meter ownership and correction-vector policy go to T3, with cross-run schema/atomicity at X1/X3; unavailable accounting refuses continuation.

The new run rederives required grants from the currently valid mandate and definition under S3's floor/forbids; it does not copy one-shot permits, approval answers, run-capability tokens or past credentials. A changed definition is a new revision and authorization check. Revocation/cancel prevents future starts at the durable delivery boundary and cancels active runs when requested; external effects already started retain R3 uncertainty/compensation rules. A run's own `state.write` permission does not delegate power to outlive that run unless the principal explicitly authorized the durable mandate.

### 5.5 Goal completion, transitions and failures

Completion is a durable objective decision: explicit principal confirmation or a verifier result named by the goal's recorded completion contract. Free text saying “done,” a process exit, a child finish or an exhausted budget is not goal success. A run can end successfully while its goal remains active/waiting. Goal revision preserves prior objective versions and consumption. A pause stops future admissions without erasing the queue or cancelling accepted effects; cancel names whether active runs are included. Terminal goals require explicit new authorization to start new work.

```mermaid
stateDiagram-v2
  [*] --> active: goal mandate and allocation committed
  active --> waiting: run ended with more authorized work pending
  waiting --> active: admitted occurrence and reserved successor
  active --> paused: principal pause
  waiting --> paused: principal pause
  paused --> active: authorized enable under current limits
  active --> needs_attention: authority accounting or uncertain effect blocks
  waiting --> needs_attention: no valid route or refused continuation
  needs_attention --> active: recorded resolution and valid admission
  active --> completed: recorded completion contract satisfied
  active --> budget_exhausted: aggregate limit reached
  active --> expired: absolute mandate lifetime passed
  waiting --> expired: absolute mandate lifetime passed
  active --> cancelled: explicit cancellation
  paused --> cancelled: explicit cancellation
  completed --> [*]
  cancelled --> [*]
  expired --> [*]
  budget_exhausted --> [*]
```

If a crash lands between reservation and start, the same assignment resumes; unstarted reservations cannot be released until the target operation outcome is known. If it lands between usage append and charge, per-run cursor replay charges once. If an active identity is erased/revoked, new inputs refuse, pending assignments are cancelled/held and current runs are stopped under the selected lifecycle policy before keys are destroyed. If multiple new inputs arrive with no active run, one control CAS chooses the successor; later inputs attach to that persisted selection within limits. W3 may schedule independent goal runs across a fleet but cannot bypass this ledger/account protocol.

### 5.6 Roles, resources, verification and tier

Principals/admitted sources produce inbox events and goal revisions; the router/calendar produces assignments; runs/verifiers produce progress/outcomes and usage. Consumers are the injected target driver, authority/meter, W3 and read projections. Operational events expose IDs and statuses; objective/message content remains governed. Inboxes have bounded bytes/entries/TTL, active-run limits, pagination and explicit refusal; no unbounded resident history. An identity with no pending input/wait consumes no model calls and needs no process. Control-history compaction requires verified folds and retained dedupe/mandate/account evidence; it cannot prune away spent budget.

| Criterion | Acceptance layer | Proposed tier |
|---|---|---|
| AC-R5-D1: one identity spans two finite runs with explicit `continues`/goal links and same aggregate ceiling; opening a new run or restarting cannot increase available balance | fixture-verified | C2 |
| AC-R5-D2: two concurrent occurrences reserve once each without over-allocation; overlapping/out-of-order usage and duplicate terminal events cannot double-charge or refund; nonnegative consumption transfers atomically from reserved to consumed; negative corrections cannot overfill an active carve or resurrect a released reservation; unknown target outcome keeps funds reserved | fixture-verified | C2 |
| AC-R5-D3: input before start, during busy turn/approval, after target close and at TTL/cancel race is delivered once, held or explicitly refused under persisted routing | fixture-verified | C2 |
| AC-R5-D4: expired/revoked mandate, old approval or model-created goal cannot create new authority; new definition/version requires the recorded check | fixture-verified | C2 |
| AC-R5-D5: own-loop standalone inbox/goal example survives a real restart with fixed test inputs and no reference kernel; documented account and erasure limitations | live-executed → public | C2; future build |

**Tier/build/theses.** C2 after C1 durable server controls/accounting and before full fleet autonomy; C0 keeps ordinary conversations/runs/turns and manual inputs. T1/T2/T7 **supports**; T5 **supports** (profile/limits visible); T10 **weakens** as additional lifetime/account state, bounded outside C0. T3/T4/T6/T8/T9 are not independently tested by this part; completion verification uses T6's existing seam without proving it.

## 6. Deployment, event inventory and operational visibility

### 6.1 Placement and readiness

| Placement | What runs | Durable behavior and honest limit |
|---|---|---|
| C0 embedded/manual | Public ledger/effects/recovery/wait fold in caller process | Waits/deadlines survive restart; explicit resume reconciles them. Closed process has no wake guarantee. An adopter may supply a scheduler without making it a first-party C0 service |
| C1 local daemon | One engine/control writer, SQLite, custody/broker; narrow pending-deadline driver | Same wait state; deadline processing while daemon exists; local process exit/restart reuses store. No need for a second cron service or mandatory external engine |
| C1 self-host team | One active engine/control writer, Postgres, custody/broker and admitted projection workers | Same contract; cold standby acquires only through fencing/recovery. Team identities/approval routes do not change dedupe or clocks |
| C2 complete scheduler | Recurrence, generic ingress, inbox/goals, durable child wake; optionally several fenced workers | Full §§2–5; shared projection/fence semantics; finite queues/accounts; concurrency does not weaken refusal rules |
| C2+ engine attachment | R6 adapter and engine-owned timers/signals | Active binding excludes native advance; identifiers-only payloads and independent engine reconciliation; outage does not silently migrate execution |

Readiness order: validate release/dependencies and enforcement → custody and authenticated route capabilities → store identity/durability/restore status → projection coverage → root recovery/pending reconciliation → ingress/listener scheduling readiness. An external ingress listener may authenticate and return unavailable while scheduling is held; it cannot accept/ack work it cannot durably preserve. A paused schedule is not a deployment recovery hold, and releasing one does not release the other.

Restore is especially strict: before schedule enablement, fence or prove retirement of the original deployment, identify lost-head intervals, reconcile source event receipts/run starts/external effects, rotate custody/control authority as L5 requires, and obtain the explicit recovery-release record. If post-backup external history is unavailable, remain held. This applies wherever restore is supported. FND-L5-007 remains open for X3/X4 to either give the invariant C0/C1 scope or explicitly refuse C0 restore; R5 does not claim that “C1 only” makes a C0 restored schedule safe.

### 6.2 Event inventory and retention

All names below are proposals for the central kind registry, with existing owner kinds reused. Every durable event uses R2 `(runId,seq)`, fence, commit id, schema version, causes and first-write encrypted content slots. No second event bus becomes authoritative. Exact family/group/schema placement and principal system-stream writes are X1/X3 convergence work.

| Family / kinds | Authority and content | Commit/retention/tier |
|---|---|---|
| `scheduler.timer.set/fired/cancelled`; `scheduler.wait.created/completed/cancelled` | run-local, immutable due/binding; no raw argument body | timer/wait changes under run fence; replay retention; C0 record, higher-tier resident wake |
| Existing `authority.approval.requested/resolved`, `effects.effect.dispatched/settled`, K1 retry/input/cancel facts | owner decides; P-wake derives deadline/readiness without a second mutable verdict | existing owner group/retention/tier preserved |
| `scheduler.trigger.created/revised/paused/enabled/cancelled/expired` | principal/mandate/definition/account refs; template content slot encrypted | conditional control append; audit retention; C2 |
| `scheduler.signal.received`, `scheduler.occurrence.created/skipped/superseded` | authenticated source ref, logical-key fingerprint, encrypted payload ref, ordinal/time-rule identity | source acceptance + occurrence atomic where one stream; audit plus replay until settled; C2 |
| `scheduler.delivery.started/retried/completed/failed` | stable target operation, claim generation, attempt/budget reservation, target receipt or typed uncertainty | start durable before target call; outcome after target receipt; audit retention; C2 |
| `scheduler.agent.*`, `scheduler.goal.*`, `scheduler.inbox.*` from §5.2 | principal scope, content refs, run/account/mandate causes | conditional control append; audit/replay, no expiry that erases live budget obligations; C2 |
| `scheduler.calendar.evaluated`, `scheduler.wake.held` | evaluation cursor/skipped range; meaningful hold transition and reason only | bounded state-change events; no event for every poll/heartbeat; C1 narrow holds/C2 calendar |
| Existing run-resume/park/unpark, child finished/joined and engine binding kinds | R4/W1/R6 owners unchanged; causal link from consumed wake | existing run-stream groups; no post-terminal append |

A projection carries the last applied per-run position, not an independent mutable verdict. `timer.fired` means the owning driver consumed the deadline, not that an external effect succeeded. A wake receipt means the target accepted/advanced the cause, not that the objective completed. Unknown effects, held deadlines and failed notifications stay different statuses.

### 6.3 Status, security and resources

Authorized status surfaces expose oldest due/overdue item, next wake, projection coverage/lag, active claims, retry count, parked/restore/engine holds, goal account remainder and backlog count. Show `wakeCapability` from the actual backend: resident only, external service, or none. Do not display “runs at 09:00” as a guarantee when the only backend is a closed CLI. Late processing records scheduled time, actual observed/start time and reason; lateness does not get hidden by overwriting `dueAt`.

L5's durable notification queue handles actionable transitions and sink failures; wake loops do not send messages every poll. A status notification cannot unpark, approve, cancel or replenish anything. Outbound notifications are governed effects, and their authenticated links expose no captured content. Serving the actual approval preview still requires a separate content decision.

Dependency/packaging stance: no runtime downloads or service accounts are implied; calendar/adapter dependencies are admitted under Q-6/Q-47, exact versions recorded in the definition/deployment manifest. No production dependency was selected or installed here. Resource knobs (scan batch, retry count, queue bytes, lateness, overlap, active work, history/dedupe horizon) each have an observable fixture effect and explicit overflow outcome. Tier counts are design hypotheses, not claims of an implemented scheduler's footprint.

## 7. Routed findings and dependency questions

### 7.1 All eight routed findings

The following dispositions describe R5's contribution. Proposed `accept` rows become final only through coordinator acceptance; other open responsibilities are preserved verbatim in the superseding CSV's landing text.

| Routed id | R5 resolution and anchor | Overall proposed disposition |
|---|---|---|
| FND-P4-009 | F3, §2.5, §3.3: durable attempt before advance, stable target operation and existing R3 idempotency/effect gate; no exactly-once effect claim from waking. Accepted R3 §4.4/§5 covers effect keys/fencing | accept after R5 acceptance; both named parts covered |
| FND-P1r1-004 | F2, §2.5, §3.3: ledger occurrence identity, persistent attempt counts and refusal of unfenced multi-worker dispatch. Accepted R6 §5.5–§5.6 and R3 §4.4/§5 already cover their portions | accept after R5 acceptance; retain prior landings as coverage |
| FND-P9-008 | F3/§2.1–§2.2: scheduler mechanism evaluated at corrected feature-gated path; old path not copied into design | defer; other K1/K3/H1 portions not independently closure-audited here; preserve their historical landings and route closure verification to X3 |
| FND-P9-009 | §2.6/§5.4: schedule creation requires explicit durable mandate and per-fire current authority; no self-grant. Accepted S3 §3.3/§8/§9.8 covers deny-first/unattended posture and schedule write authority | accept after R5 acceptance |
| FND-R3-007 | §3.1–§3.3: existing timer heartbeat remains independent; waker acquires only through R3 takeover, then fences compute and counts attempts durably | open; preserve R2 store reference and X3 lease-ownership convergence; R5 timers landed |
| FND-W1-007 | §3.4/§5.1: terminal child EventRef is durable wake cause; idle parent gets one boundary input, no unpark, roots first, no independent-child lifetime extension | accept after R5 acceptance; W1 §6.3 remains authoritative |
| FND-R6-005 | §3.2/§3.5/§6.1: native waker skips active binding, including outages; shared pending source; actual stop evidence required | open; X3 crash-loop/stop-proof ruling and L7 engine fixtures remain |
| FND-R6-013 | F2/§2.5/§3.3: no Redis TTL or approximate message history substitutes for a generation-fenced ledger and durable attempts | accept after R5 acceptance; no new transport dependency |

No observation obligation was owned/shared by R5 at dispatch; none is falsely marked satisfied. New build evidence obligations below remain open. FND-L5-007 was read and preserved, not closed or reassigned.

### 7.2 Addressed questions from accepted notes

| Input question | R5 answer |
|---|---|
| A3 OQ2 / K1 OQ13 / R2 §8.3: durable identity and run granularity | §5: stable owned identity/goal across finite runs; `keepOpenAfterTurn` still uses new turns in an open run; no immortal process, implicit fresh authority or reset budget |
| R3 OQ4: no-driver approval/attempt deadlines and single earliest wake | §3.2/§4: durable absolute deadlines, one derived earliest alarm, check on next drive, conditional liveness, real stop evidence |
| R4 OQ14: suspended/parked/tree wake | §3.3–§3.4: public Resumer behavior, roots first, automatic parked skip; no hidden unpark call |
| R6 OQ4: bound skip and `DurableRuntime.pending` | §3.2/§3.5: common underlying projection, bound-only adapter signal/reconciliation; no native takeover while binding active |
| W1 OQ4: idle-parent wake and queued spawn expiry | §3.4: terminal-ref dedupe, persisted wire operation mapping, deadline/slot race under parent fence |
| U4 OQ11: inbound triggers with W3 | §2.2/§2.5/§2.6: authenticated source acceptance, definition digest and idempotent `runs/start`; W3 owns external work-item/fleet adapter policy; public API additions go to X1/X3 |
| L5 §§3/5/7: daemon/server/restore/engine placement | §6.1: same part in both resident compositions; narrow C1 deadline service versus C2 full scheduler; restore hold and engine exclusivity preserved |

## 8. Verification ladder, convergence and theses

No scheduler implementation, fixture, live webhook, resident daemon, remote engine, paid model call or multi-day wait was executed in this unit. The deliverable is the engineered design and read evidence. Fixture/live/public labels name future acceptance gates, never tests claimed to have passed today. Text/schema/citation/hygiene checks at handoff validate the note only.

Build ordering proposal: C0 wait schema/fold/clock/authority fixtures with the ledger/effects core; C1 deadline service with actual resident daemon/team startup and approval channels; C2 source admission/calendar/identity/goal/inbox/full waker; optional engine adapters then pass the same wake/effect conformance before a public adapter promise. X4 decides final tiers/rounds; W3 may consume the seam later without moving its own fleet tier. Keep U1 §3.4's scheduler C2 and fleet C3, S3 schedule authority C2, W1 durable wake C2, and R3's C1 idle deadline service visible rather than silently selecting one as if all agreed.

| Thesis | Disposition for R5 |
|---|---|
| T1 one logical ledger | supports: accepted input, deadline, occurrence, account and outcome share durable identity; projections/transport remain replaceable |
| T2 enforced safety | supports: schedule cannot self-authorize; current grants and real compute fence/reconciliation precede work |
| T3 harness as factor | supports structurally: definition digest/participant remains explicit across starts; no new empirical comparison |
| T4 hosted participants | supports routing; weakens equivalence because foreign resume/approval fidelity is declared and cannot be manufactured by a timer |
| T5 profiles/assumption debt | supports: long-HITL clocks, misfire and resource knobs are recorded; defaults remain uncalibrated |
| T6 verification as runtime | supports contract: objective success may require a recorded verifier; no verifier outcome is inferred from process exit |
| T7 library of parts | supports: timers, waker and inbox have own-loop stories; native kernel and engine adapters optional |
| T8 integration | supports only the seam: generic ingress and external engines can join the same record; broad channel claims excluded |
| T9 TS-first systems layers | supports design feasibility for folds/indices and typed seams; weakens any pure-TS enforcement claim because stop proofs depend on OS/target mechanisms |
| T10 small live core first | supports the C0 persistent-state boundary; weakens if recurring calendar, cross-run accounting or resident scheduling is pulled into C0 |

## Question coverage

| # | Unit question, deliverable or acceptance item | Answered in | Status |
|---|---|---|---|
| 1 | Which triggers ship and how do agents wake on events? | §2.2 catalogue/time policy; §3 wake path; §6 tier matrix | answered; proposed tier split awaits X4, no dedicated chat-channel adapter promised |
| 2 | Background runs, persisted goals and agent-inbox mapping to ledger/effects? | §3.4, §5, §6.2 | answered; transactional control/account/public vocabulary converges in X1/X3 |
| 3 | Local daemon, self-host server or both? | §3.1, §6.1 | answered: both resident compositions, same part; C0 durable state is independent of residency |
| D1 | Design note with trigger model and long-running lifecycle | §§2–6, Mermaid transitions | answered |
| A1 | HITL waits of hours/days survive restart | §4.2–§4.5, AC-R5-C1/C4 | answered as a design contract; fixture/live duration evidence intentionally remains open |
| R | Eight routed findings and dependency questions | §7.1–§7.2 | answered; no owned observation obligation at dispatch |

## What I did not examine

- Production code or live scheduler/webhook/daemon/engine behavior: prohibited in this design session; fixture/live acceptance deferred to L7 through OBS-R5-001/002/003 and X4's build plan.
- Real multi-day wait, power loss, storage loss or a remote provider's cancellation/expiry guarantee: not measured; OBS-R5-001/003 remain open. A deadline label is not used as substitute evidence.
- Calendar library, timezone database distribution or exact performance benchmark: no dependency selected/downloaded; evaluator admission/clock schema goes to X1/X3, release policy to the synthesis/build process, resource calibration to OBS-R5-002. No factual library DST claim is made.
- Dedicated chat-channel adapters or new service accounts: outside this unit's generic input seam and spec-1 dispatch scope; optional future integration needs its own authority/connector contract, not implied here.
- Full new audits or release checks of six prior-art repositories: only listed targeted slices at existing manifest pins were read; no newly claimed shipped/released behavior. Other slices remain with accepted research and any future landscape delta, not re-audited here.
- Redis/Valkey stream runtime reliability or Mastra Inngest/Temporal execution: accepted R6 finding was read; targeted Redis source corroborates the design boundary, but no new transport/engine promise or adoption decision is made.
- Detailed fleet work-item policy, workflow graph scheduling, learned-memory changes, notification UX and identity-service design: W3, X1/X3 and S7 downstream integration questions respectively; R5 supplies durable generic seams, not those full products.
- Automatic cross-custody content transfer: blocked by the accepted deployment note's unresolved content-identity gate; default goal/inbox routing stays in its declared scope. Convergence remains X1/X3.

## Open questions

No operator §Q ruling is requested by this note. The following are explicit downstream convergence/build questions; accepted notes are not assigned new work.

1. **X1/X3, with T3 for accounting:** Converge `heniochos/trigger@1`, wait/cause/operation identity, conditional control append, control-stream principal partition, goal account reservation/usage cursors, and public wake/resume integration. Existing U4 `runs/start`/`send`/approval operations are used; concurrent U2 resume/unpark/fork additions remain proposals. The scheduler must not obtain a private product hook or hidden mutable queue to evade this convergence.
2. **X3 with X1/S7:** Reconcile K1's live-wait versus suspended turn-wall wording, step/no-progress suspension clocks, absolute run lifetime, crash-time uncertainty and the explicit long-HITL profile. Default short limits remain unchanged; no counter resets or silent wait exemption is authorized.
3. **X3/L7:** Tighten R3/R6 deadline fallback to distinguish cooperative timeout, local process stop, remote accepted action and a proven target-enforced execution bound. Keep unknown effects held/reconciled without sufficient evidence. Decide R6's engine-handoff/crash-loop guard issue; R5 has not exempted handoffs itself.
4. **X4:** Confirm the C0 persisted-wait/manual-resume floor, C1 narrow resident deadline service, C2 full scheduler/identity/goals/inbox and W1 wake, and later fleet placement. Preserve FND-L5-007: apply recovery hold wherever restore is supported or refuse C0 restore explicitly.
5. **W3:** Bind tracker/repo/webhook sources to admitted source identities, cursors, definition digests, quotas and goal accounts through §2.3; select fleet priority/eligibility without duplicating execution state or widening authority.
6. **L7:** Execute the crash/race/time/clock/restore/compute-stop matrix and the real elapsed-wait legs in §2–§5 before their claimed acceptance layers. Fake-clock fixtures establish semantics, not days of operational availability.

## Spec requirements emitted

All are proposals, inside the allocated range, awaiting synthesis. “Fixture-verified” and “live-executed” below are required acceptance layers, not this unit's achieved evidence.

- REQ-RUN-600 — Every trigger occurrence derives its logical identity from a committed ledger EventRef and retains one persisted target operation id across attempts, transports and restarts · fixture-verified · C2 · source finding F2
- REQ-RUN-601 — Timer and HITL wait state shall persist original identities, bindings, encrypted content references, deadlines and accumulated counters independently of process lifetime · fixture-verified · C0 · source findings F1, F6
- REQ-RUN-602 — Each wake backend shall declare whether it can wake after process exit, and surfaces shall promise no due-time execution when no process or external scheduler exists · fixture-verified · C0/C1/C2 by backend · source finding F8
- REQ-RUN-603 — The trigger schema shall cover one-shot timers, HITL responses, generic inputs, cron/intervals, admitted webhook/file/repo sources and coordination events with explicit target/tier contracts · engineered · C0 wait/input; C2 source service · source findings F1, F4
- REQ-RUN-604 — The native waker shall derive one earliest physical wake from durable eligible deadlines/retries and serialize rearming so stale calculations cannot suppress earlier work · fixture-verified · C1 deadline service/C2 full waker · source finding F1
- REQ-RUN-605 — Pending-work projection and reconciliation shall track per-run cursors, recover lost notifications and include periodic complete coverage rather than rely solely on a timestamp watermark · fixture-verified · C1/C2 · source finding F8
- REQ-RUN-606 — Every advance shall acquire the existing run lease/fence and refuse unavailable or unfenced ownership; lease renewal and lost-lease hard-stop semantics remain independent of queued scheduling · fixture-verified · C0 lease/C1–C2 waker · source findings F2, F5
- REQ-RUN-607 — Recovery of in-doubt at-most-once effects shall require adequate stop/fence or target-enforced bound evidence, retaining uncertainty when only a cooperative deadline elapsed · fixture-verified → live-executed · C0 local/C1 remote/C2 engines · source finding F5
- REQ-RUN-608 — Waking shall preserve R3's per-effect ledger idempotency keys and class-specific recovery, never infer exactly-once external effects from a delivery receipt · fixture-verified · C0/C2 · source findings F2, F3
- REQ-RUN-609 — Delivery attempts/backoff and limits shall commit before work, survive restart, remain separate from model/effect/resume budgets and stop automatic retry on exhaustion · fixture-verified · C2 · source findings F2, F3
- REQ-RUN-610 — Automatic wakes and sweeps shall skip parked runs and ancestors, and only an explicit authorized unpark/cancel may move that recovery substate · fixture-verified · C0 recovery/C1–C2 waker · source finding F8
- REQ-RUN-611 — Recovery of child work shall process roots before descendants and shall not resume suspended children when their parent cannot continue · fixture-verified · C1 children/C2 durable wake · source finding F8
- REQ-RUN-612 — Active engine bindings shall exclude native advance even during engine outage, with signal/reconciliation through the bound adapter and safe serialized ownership transfer only · fixture-verified → live-executed · C2 · source finding F8
- REQ-RUN-613 — Backup-restored scheduling domains shall remain in recovery hold until original execution is fenced/retired and lost-history/external-effect gaps are reconciled wherever restore is supported · fixture-verified · C0/C1 support decision pending X4 · source finding F8
- REQ-RUN-614 — Inbound sources shall authenticate and authorize before durable acceptance, scope stable source identity to principal/source/epoch and reject identity reuse with changed payload · fixture-verified · C2 · source finding F4
- REQ-RUN-615 — Trigger, inbox, approval and goal captured content shall be encrypted from its first write under an explicit erasure scope and never appear in wake payloads or raw ingress logs · fixture-verified · C0 wait/C2 triggers · source findings F6, F7
- REQ-RUN-616 — Creating or enabling recurring work shall require an explicit finite scheduling mandate beyond a model request or schedule-write permission, revalidated at every fire · fixture-verified · C2 · source finding F3
- REQ-RUN-617 — Enabled trigger revisions shall bind immutable definition/policy/time-rule identities; changes use authorized revision CAS and never silently follow mutable source files/tags · fixture-verified · C2 · source findings F3, F9
- REQ-RUN-618 — Calendar schedules shall record dialect, zone/rules identity, resolved UTC instant and explicit gap/fold semantics, and relative delays shall resolve once · fixture-verified · C0 relative timer/C2 calendar · source findings F1, F9
- REQ-RUN-619 — Missed recurring fires shall follow explicit bounded skip/coalesce/catch-up policy with durable evaluated/skipped ranges, while internal deadlines remain due until processed or superseded · fixture-verified · C2 · source finding F9
- REQ-RUN-620 — Overlap, backlog and active work shall remain finitely bounded with explicit queue/skip/allow outcomes and no inferred termination of stale targets · fixture-verified · C2 · source findings F7, F9
- REQ-RUN-621 — Revision, pause and cancel shall linearize against the durable delivery-start boundary, preserve unknown/started outcomes and never claim that already accepted work did not happen · fixture-verified · C2 · source findings F2, F5
- REQ-RUN-622 — Cross-stream run creation/input shall persist a stable public operation id before dispatch and mark delivery complete only after a durable target receipt · fixture-verified · C2 · source findings F2, F4
- REQ-RUN-623 — Approval answers shall bind the original request and current eligible principal, revalidate grants before dispatch, and never derive permission from an inbox message or wake signal · fixture-verified · C0/C1 · source findings F4, F6
- REQ-RUN-624 — A long-HITL profile shall declare clocks/limits sufficient for its intended wait, preserve accumulated budgets across restart and record uncertain crash intervals without silently relaxing ordinary defaults · fixture-verified · C0 core/C1 profile surface · source finding F6
- REQ-RUN-625 — Answer, deadline and cancel races shall resolve one pending wait once, reject new positive answers at/after expiry and record actual processing time separately from original due time · fixture-verified · C0/C1 · source finding F6
- REQ-RUN-626 — Child-completion wake shall use the child's terminal EventRef as causal dedupe identity and deliver one parent boundary input without auto-unparking, native-driving a bound parent or extending child lifetime · fixture-verified · C2 · source findings F7, F8
- REQ-RUN-627 — Queued spawns shall keep an absolute deadline and durable reservation, with start/expiry serialized under the parent fence and unused carve released only before a proved absent child start · fixture-verified · C1 spawn correctness/C2 no-driver wake · source findings F5, F7
- REQ-RUN-628 — Durable agent identity shall remain distinct from principal, process, conversation and run, with ordinary finite runs linked through explicit goal/continuation records · engineered → fixture-verified · C2 · source finding F7
- REQ-RUN-629 — A persisted goal shall retain explicit authority, finite lifetime, continuation/completion policy and aggregate budget across all successors, never replenish itself by new run creation · fixture-verified · C2 · source finding F7
- REQ-RUN-630 — Successor admission shall reserve each budget dimension durably and charge only canonical unaccounted deltas under a per-run cursor CAS while atomically transferring reserved amounts to nonnegative consumption and applying once-only referenced corrections without resurrecting released reservations, retaining unknown allocations and preventing double refund or nested-child double charge · fixture-verified · C2 · source finding F7
- REQ-RUN-631 — Inbox routing shall persist target assignment before sending/starting, consume only after durable target input receipt and reconcile unknown outcomes before any retarget · fixture-verified · C2 · source findings F4, F7
- REQ-RUN-632 — Goal/inbox expiry, pause, cancel and erasure shall retain the distinction between preventing future admission and stopping/reconciling already accepted work · fixture-verified · C2 · source findings F5, F7
- REQ-RUN-633 — Wait, wake, trigger and inbox parts shall offer public typed seams and kernel-free adoption examples with no required reference UI, hosted engine or dedicated channel adapter · engineered → public · C0 waits/C2 complete parts · source finding F8
- REQ-RUN-634 — Scheduling shall bound scan time/count, ingress bytes/rate, queue/history, retries and active targets and expose meaningful lag/hold/overflow status without poll-driven alert storms · fixture-verified · C1/C2 · source findings F8, F9
- REQ-RUN-635 — Public durability claims shall pass the declared crash/race/time/restore/authority matrix and an actual elapsed-wait leg at the claimed duration; fake-clock fixtures alone shall not claim operational uptime · live-executed → public · C1/C2 · source findings F5, F6, F8
- REQ-RUN-636 — Scheduling readiness shall require verified pending-projection coverage and deployment recovery readiness; missing or stale indexes shall not be interpreted as no pending work · fixture-verified · C1/C2 · source finding F8
- REQ-RUN-637 — Source dedupe records shall survive the admitted replay horizon, and older epochs shall be refused or explicitly re-enrolled rather than silently treated as new after retention · fixture-verified · C2 · source findings F2, F4
- REQ-RUN-638 — Future runs shall obtain current scoped broker handles and grants rather than persisted session tokens, prior one-shot approvals or credential values copied into scheduling state · fixture-verified · C1/C2 · source findings F6, F7

## Proposed register entries

The coordinator alone merges these fragments. Existing finding claims below are copied verbatim from each latest register row; accepted predecessor landing text is historical coverage, not newly assigned work. No existing observation is superseded. All new observation statuses are `open`.

sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-R5-001,https://github.com/cloudflare/agents/tree/fc7f59fb00e7ae0045086b094b94a22abc760206,Lifecycle job queue; alarm serialization; recorded sleep deadline,cloudflare/agents,2026-10-26T18:59:15Z,cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206,inspected-code,Existing manifest pin; targeted slices independently read through one-file git show and cited in R5 F1-F4; no full re-audit or released/runtime behavior claim
SRC-R5-002,https://github.com/vercel/workflow/tree/d9bcbf62d39a61eac070ca67111b90c425e04d05,Hook registration and token contract; stable resume id,vercel/workflow,2026-10-26T18:59:15Z,vercel/workflow@d9bcbf62d39a61eac070ca67111b90c425e04d05,inspected-code,Existing manifest pin; targeted slices independently read through one-file git show and cited in R5 F1-F4; no full re-audit or released/runtime behavior claim
SRC-R5-003,https://github.com/mastra-ai/mastra/tree/bb9afad45846a9c128af08aa01f712619f44359f,Evented delivery dedupe; Redis lease and retention slices,mastra-ai/mastra,2026-10-26T18:59:15Z,mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f,inspected-code,Existing manifest pin; targeted slices independently read through one-file git show and cited in R5 F1-F4; no full re-audit or released/runtime behavior claim
SRC-R5-004,https://github.com/anomalyco/opencode/tree/d898c048ae8513e333c5dc88fd3351f14be7d8fd,Durable restart counter and at-least-once restart semantics,anomalyco/opencode,2026-10-26T18:59:15Z,anomalyco/opencode@d898c048ae8513e333c5dc88fd3351f14be7d8fd,inspected-code,Existing manifest pin; targeted slices independently read through one-file git show and cited in R5 F1-F4; no full re-audit or released/runtime behavior claim
SRC-R5-005,https://github.com/aaif-goose/goose/tree/9920efa16d078777a4d9715b2f00d8800a4da188,Feature-gated scheduler and platform tool routing,aaif-goose/goose,2026-10-26T19:00:03Z,aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188,inspected-code,Existing manifest pin; targeted slices independently read through one-file git show and cited in R5 F1-F4; no full re-audit or released/runtime behavior claim
SRC-R5-006,https://github.com/openai/symphony/tree/be10a1b79df723d6d7612b5651c8522704dafb2e,Tracker intent; service claims; restart reconciliation specification,openai/symphony,2026-10-26T19:00:03Z,openai/symphony@be10a1b79df723d6d7612b5651c8522704dafb2e,specification,Existing manifest pin; targeted slices independently read through one-file git show and cited in R5 F1-F4; no full re-audit or released/runtime behavior claim
SRC-R5-007,docs/design/R5_scheduling_triggers.md §1; §7.2,Accepted dependency contracts and explicit first-principles scheduling derivations,Heniochos program,2026-10-26T19:07:55Z,Accepted anchors enumerated in R5 F5-F9 and §7.2; U1 §3.4 read 2026-10-26T19:23:14Z,prior-program; derivation,Accepted designs are not ratified product behavior; no predecessor measurement reproduced; own source-read log in docs/planning/work/R5/progress.md
```

findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P4-009,P4,major,opencode restart recovery is explicitly at-least-once with no effect idempotency; Heniochos effect seam must close the gap,accept,R5 F3 and §§2.5/3.3 close durable scheduler retries with ledger identities and existing effect fencing; accepted effect design §§4.4/5 covers its part; no exactly-once external claim,"R3; R5 (REQ-POS-405); R5 part landed at R5 F3 and §§2.5/3.3 (REQ-RUN-600, REQ-RUN-606, REQ-RUN-608, REQ-RUN-609)",docs/research/P4_opencode_kilo_qwen_gemini.md#F5; docs/design/R5_scheduling_triggers.md §7.1
FND-P1r1-004,P1r1,minor,Evented duplicate-delivery fence is keyed by transport event id and best-effort (Noop lease provider or lease backend error runs the step unfenced); delivery-attempt budget (3) is process-local,accept,R5 F2 and §§2.5/3.3 close scheduler identity and refusal of unfenced execution; accepted engine and effect designs cover remaining named parts,"R5 (scheduler part: dedupe from ledger identity and refusal of unfenced multi-worker waking); R6 engine-adapters part landed at R6 §5.5-§5.6 (REQ-RUN-504, -506, -507); R3 part covered at R3 F5, §4.4, §5.3-§5.4; REQ-POS-903; R5 part landed at R5 F2 and §§2.5/3.3 (REQ-RUN-600, REQ-RUN-606, REQ-RUN-609)",docs/research/R6_durable_engine_adapters.md#6-routed-findings-dispositions; docs/design/R5_scheduling_triggers.md §7.1
FND-P9-008,P9,minor,goose study refresh: loop is now an explicit state-machine operation pipeline; scheduler moved and feature-gated; rmcp 3.4.1 and ACP 2.2.0; subagent default turn limit rose from 25 to 1000,defer,R5 read corrected scheduler path and feature gate; scheduler portion closed in F3 and §2.1; other compound-claim portions were not independently closure-audited here,"K1; R5; K3; H1; W1 part landed at W1 F3, F15 and §8.3 (REQ-ORC-120, REQ-ORC-126); R5 scheduler part landed at R5 F3/§2.1; X3 verifies remaining compound-row closure without reassigning accepted predecessors",docs/design/W1_subagents.md §8.3; docs/design/R5_scheduling_triggers.md §7.1
FND-P9-009,P9,minor,Default authority postures to avoid: goose Auto approves every tool call and runs recipe checks on the host; agent can self-schedule; Hermes host backend default,accept,Accepted authority design §§3.3/8/9.8 covers deny-first unattended operation; R5 §§2.6/5.4 requires explicit schedule mandate and fresh per-fire authority without model self-grant,"S3; R5 (REQ-POS-1108, REQ-POS-1111); R5 part landed at R5 §§2.6/5.4 (REQ-RUN-616, REQ-RUN-629, REQ-RUN-638)",docs/research/P9_learning_loop_harnesses.md#f27--gooses-permission-default-auto-approves-every-tool-call-at-both-pins-and-nothing-confines-the-shell; docs/design/R5_scheduling_triggers.md §7.1
FND-R3-007,R3,major,"Run lease with a timer heartbeat (leaseMs/3), takeover on expiry, release, dead same-host holder or operator force; a lost lease is a hard stop; measured takeover 537-575 ms for a 600 ms lease and immediate for a dead holder",open,R5 keeps heartbeat independent of queued scheduling and acquires through existing fenced takeover; prior measurement is inherited not reproduced; store reference and convergence remain,"R2 store (via REQ-RUN-356); X3 (lease ownership); R5 (timers); R5 timers landed at R5 §§3.1-3.3 (REQ-RUN-604, REQ-RUN-606); X3 retains lease-ownership convergence",docs/design/R3_effect_transaction_model.md#52-the-run-lease-and-its-timer-heartbeat; docs/design/R5_scheduling_triggers.md §7.1
FND-W1-007,W1,major,"Background children are ledger runs, not model-visible state: the spawn effect settles at start with a receipt, completion is a coordination fact delivered at a step boundary per notify, they are unattended and carved, and never outlive the parent run",accept,Accepted child contract §6.3 plus R5 §§3.4/5.1 cover durable terminal-event wake without live driver; no auto-unpark or independent-child lifetime extension,"W1 §6.3 (REQ-ORC-130 to REQ-ORC-133); R5 (wake without a live driver); R5 wake part landed at R5 §§3.4/5.1 (REQ-RUN-626, REQ-RUN-627)",docs/design/W1_subagents.md#f7; docs/design/R5_scheduling_triggers.md §7.1
FND-R6-005,R6,major,"Each engine step that writes to the ledger holds the run lease; a live holder yields held and engine backoff; compute fencing uses engine cancellation where declared, else recorded deadlines; engine handoffs would trip R4's crash-loop guard unless excluded",open,R5 skips active bindings even on outage and uses shared pending source; elapsed cooperative deadline is not proof old external compute stopped; engine crash-loop and live conformance remain downstream,"X3 (ruling on the R4 crash-loop guard, R6 open question 1); L7 (AC-R6-2, AC-R6-7); R5 (waker skips bound runs); R5 bound-run skip landed at R5 §§3.2/3.5/6.1 (REQ-RUN-607, REQ-RUN-612); X3 retains stop-proof and crash-loop convergence; L7 retains fixtures",docs/research/R6_durable_engine_adapters.md#56-leases-fences-and-compute-fencing-under-an-engine; docs/design/R5_scheduling_triggers.md §7.1
FND-R6-013,R6,note,"Mastra's Redis and Valkey transports lease with SET NX PX (no generation) and keep only a bounded approximate stream history (MAXLEN ~ 10000, idle TTL, trimTopic by run); Mastra's Inngest adapter owns its retries with non-retriable attempts (answers P1r1 open question 1 and its R6 deferrals)",accept,R5 F2 and §§2.5/3.3 use ledger generation and durable attempt identity; transport TTL and approximate history never become execution or replay guarantees,"R5 (waker lease design); R5 part landed at R5 F2 and §§2.5/3.3 (REQ-RUN-600, REQ-RUN-606, REQ-RUN-609, REQ-RUN-637)",docs/research/R6_durable_engine_adapters.md#8-answers-to-open-questions-addressed-to-r6; docs/design/R5_scheduling_triggers.md §7.1
FND-R5-001,R5,minor,"Persistent waits and manual resume fit C0; a narrow resident deadline service is C1; full triggers and cross-run identity/goals/inbox are C2, while every supported restore path must hold scheduling until reconciliation",open,"Preserve deployment, package, authority, child and timer tier differences for explicit synthesis; no-process wake guarantee is impossible; FND-L5-007 remains open",X4 (tiers and restore support); X3 (restore invariant),"docs/design/R5_scheduling_triggers.md F8; §§3.1/6.1/8; REQ-RUN-601, REQ-RUN-602, REQ-RUN-613"
FND-R5-002,R5,major,Long HITL waits require a declared clock/profile contract preserving authority and original deadlines without resetting consumed budgets or silently excluding suspended time,open,Live-wait turn-wall and explicit suspended-time wording need one schema; short ordinary defaults remain; long profile and conservative crash-time accounting proposed,X1 (profile and event schema); X3 (clock convergence); S7 (profile surfaces),"docs/design/R5_scheduling_triggers.md F6; §§4.2-4.5; REQ-RUN-601, REQ-RUN-623, REQ-RUN-624, REQ-RUN-625"
FND-R5-003,R5,major,An elapsed cooperative deadline or new ledger fence does not prove an old remote accepted effect cannot finish; recovery must keep uncertainty unless stop or target-enforced bound evidence is sufficient,open,Explicit derivation tightens deadline fallback without rewriting accepted notes; local process kill cannot retract an accepted remote request,X3 (compute-fencing wording); L7 (delayed accepted-action recovery fixture),docs/design/R5_scheduling_triggers.md F5; §3.3; REQ-RUN-607
FND-R5-004,R5,major,"Durable scheduling needs conditional control-stream transitions, stable public target operations, and canonical per-run usage cursors with atomic reservation-to-consumption transfer",open,Do not infer these additions from accepted append interfaces or concurrent SDK proposals; target receipts close cross-stream gaps and accounting CAS prevents overlap double charge,"T3 (meter and correction-vector policy); X1 (typed schemas and public seams); X3 (identity, transaction and accounting convergence)","docs/design/R5_scheduling_triggers.md §§2.3/2.5/3.2/5.2-5.4; REQ-RUN-600, REQ-RUN-622, REQ-RUN-630, REQ-RUN-631"
FND-R5-005,R5,minor,"External trigger adapters must admit authenticated source identity and bounded replay before starting finite runs under explicit definition, authority and aggregate budget bindings",open,Generic ingress seam is designed; external tracker/webhook/fleet eligibility and priority remain integration policy; no dedicated chat-channel expansion,W3 (external source and fleet integration),"docs/design/R5_scheduling_triggers.md §§2.2-2.6/5.3-5.4; REQ-RUN-614, REQ-RUN-616, REQ-RUN-629, REQ-RUN-637"
```

observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-R5-001,"Do persisted HITL waits preserve authority, original deadlines and clock/budget state across hours or days and process/host restart?",L7,C0 semantics fixture then C1 actual elapsed-wait leg before the duration claim,"AC-R5-C1/C4: fake-clock 48-hour profile race fixtures plus actual elapsed wait at claimed duration and restart; expiry, revocation, absent route, crash-time uncertainty and no-process overdue behavior","Public hours/days wait durability claims; REQ-RUN-601, REQ-RUN-624, REQ-RUN-635",L7 (wait matrix); X4 (build acceptance gate),open
OBS-R5-002,"Do scheduling and goal accounting stay deterministic and bounded through duplicate, concurrent, reordered, missed-fire and restore transitions?",L7,C1 deadline driver fixtures then C2 full scheduler/goal build,AC-R5-A/B/D matrix: earliest alarm race; DST and missed ranges; durable attempts; engine and parked exclusion; roots first; inbox receipt crash; account cursor overlap and atomic R-to-C; negative correction after active charge and after release; restore hold; meaningful knob effects and bounded lag under declared capacity,"Scheduler and goal fixture/live/public claims; REQ-RUN-604 through REQ-RUN-606, REQ-RUN-612, REQ-RUN-613, REQ-RUN-618 through REQ-RUN-622, REQ-RUN-630",L7 (scheduler and account conformance); T3 (accounting policy); X4 (capacity and build gate),open
OBS-R5-003,Does takeover preserve uncertainty when an old accepted external action can outlive a lease and cooperative timeout?,L7,Recovery/effect conformance build before any live stop-bound claim,"AC-R5-B3: controlled delayed-action fixture; lease expires and cooperative timeout elapses while old action can still apply; assert no unsafe replay; separate proven stop, target-fence, target-enforced expiry and reconciliation cases; actual backend evidence only under separate runtime authorization","Proven compute-stop and safe takeover claims; REQ-RUN-607, REQ-RUN-635",L7 (compute-fence conformance); X3 (required evidence semantics),open
```

resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
R5,elapsed_minutes,34.18,,actual,Worker first-read heartbeat through final validation preparation; exact start 2026-10-26T18:56:23Z; source reads and incremental writing in docs/planning/work/R5/progress.md; no subagents,2026-10-26T19:30:34Z
R5,spike_spend,0,USD,actual,"No spike, paid provider, hosted service, live scheduler or webhook call; STOP-PAID honored",2026-10-26T19:30:34Z
R5,inference_usd,,USD,not-measured,"Native GPT-6 Astra xhigh worker inference not metered; no paid API inference calls; blank is unknown, never zero",2026-10-26T19:30:34Z
```
