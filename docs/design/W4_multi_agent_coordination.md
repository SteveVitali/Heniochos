# W4 — Multi-agent coordination and shared state

**Stream:** W · **Kind:** design  
**Researched:** 2026-11-01  
**Author:** GPT-6 Astra xhigh · fresh W4 worker  
**Ledger rows covered:** W4  
**Allocated REQ range:** REQ-ORC-400 … REQ-ORC-499  
**Pins:** A2A v1.0.1, `a2aproject/A2A@3303592588e388e62e0f69f701af531d2f4e3991`; exact primary files fetched over HTTPS into W4 WIP because the manifest clone `~/heniochos-audits/a2aproject__A2A` is absent; wire revision `1.0`. Claude Code agent-team documentation is a dated, unversioned docs-only comparison. No SDK/package selected or executed.  
**Confidence overall:** high in the explicit derivations and pinned protocol distinctions; medium in composability pending X1/X3 schema convergence; runtime interoperability, enforcement, performance and adoption unverified.

## 1. Decision and evidence boundary

Choose five independently adoptable ports: **owner-scoped board**, **bounded mailbox**, **delegated task**, **provenance claim/reconciliation**, and **reviewed proposal/patch commit**. Each has one authoritative journal boundary, immutable operation identity, finite resource admission and typed uncertainty. They compose W1 children, W2 graph boundaries, L6 scoped identity/custody, S7 current authority and T3 accounting. They do not introduce another agent runtime, a truth-by-vote service, or a distributed transaction across arbitrary tools.

Local ports are C1/build round 2 hypotheses after the live C0 core. H2's ordinary A2A facade remains optional C2/build round 3. A qualified remote-parent path is a **separate C2 contract**, disabled until its complete capability, accounting and failure-conformance profile passes. An authenticated card, ordinary task or remote control session never supplies that path. W3 is concurrent unaccepted work and supplies no accepted premise here; independent fleet scheduling is outside this note.

All interfaces, state machines, numerical limits and acceptance tests below are **proposed design**, not implemented behavior. Source-only work: no installs, remote peer invocation, models, Docker, destructive fixtures or paid execution. Exact source locators and individual retrieval stamps are in §2 and `W4_artifacts/source-and-delta-readout.md`. Accepted-note derivations cite those notes rather than pretending to re-audit every underlying implementation.

## 2. Findings and alternatives

### F1 — A2A transport identity does not establish a durable child or effect

**Claim:** The pinned A2A contract needs an additional qualified profile before it can carry Heniochos parent delegation.
**Status:** VERIFIED (specification distinctions); proposed integration unverified.  
**Evidence class:** specification  
**Evidence:** [A2A send idempotency](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L492-L496) is optional; [task identities](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L604-L615) are server-assigned; [cancellation](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L264-L283) attempts cancellation; [history/reconnect](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L747-L764) may omit messages. [Stream ordering](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L679-L700) is not a durable replay cursor. [Authentication/authorization](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L1871-L1906) leaves policy with the server. The [schema](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/specification/a2a.proto#L185-L207) defines terminal and interrupted task states.  
**Retrieved:** specification fetched 2026-11-01T21:03:24Z and schema fetched 2026-11-01T21:03:25Z; exact stamps independently retained in WIP source log.  
**Counter-evidence:** A peer can implement stronger deduplication, receipts and stop evidence; that needs separate scoped evidence, not inference from protocol support.  
**Implication for the spec:** §6.4 separates protocol observations from local run/effect/funding identities.  
**Outline delta:** EXTENDS OL-100 with bounded remote-delegation qualification; CONFIRMS OL-010.

### F2 — Agent-team UX is a useful alternative, with a narrower evidence boundary

**Claim:** Official Claude Code documentation supports a shared-task/mailbox pattern but does not establish Heniochos's durable ownership, authority or recovery guarantees.
**Status:** VERIFIED as documentation, runtime unverified.  
**Evidence class:** official-docs  
**Evidence:** [Agent teams](https://code.claude.com/docs/en/agent-teams), read task claiming, architecture, permissions and limitations: documents task claiming with file locking, direct teammate messaging and mailbox-write success; notes that task status can lag, in-process teammates are not restored by resume, and shutdown may wait for current work. No source internals were examined.  
**Retrieved:** 2026-11-01T21:04:11Z.  
**Counter-evidence:** The documented lock is meaningful for claims; it does not by itself prove fencing of unrelated filesystem writers or durable effect settlement.  
**Implication for the spec:** Keep the recognizable task/claim/message interaction, backed by explicit scoped receipts and resource enforcement. Product compatibility is not promised.  
**Outline delta:** EXTENDS OL-010 with a docs-only comparator and failure qualification.

### F3 — Authoritative coordination state requires serialized decisions, not arbitrary merge

**Claim:** A single-writer journal with revision CAS can serialize accepted changes while preserving competing proposals without pretending their external effects are mergeable.
**Status:** VERIFIED (derivation); implementation unverified.  
**Evidence class:** derivation  
**Evidence:** W1 §§3.8–3.9 and 6.2; W2 §§4.1–4.2 and 4.6; L6 §§3.1–3.3; S7 §4.2. If two updates both name revision r, the authoritative transaction accepts at most one r→r+1. The other remains an immutable proposal with a stale-base conflict. Replacing a writer must fence its mutation path, not merely give another process a later timestamp. This proves committed state consistency only at that store boundary.  
**Retrieved:** 2026-11-01T21:02:28Z–2026-11-01T21:04:11Z.  
**Counter-evidence:** CAS reduces availability during partitions and cannot stop a process that already holds an unmediated file descriptor. §8 therefore requires actual workspace isolation and publication control.  
**Implication for the spec:** No last-writer-wins board, automatic file CRDT or ambient-authority merge.  
**Outline delta:** EXTENDS OL-010; supports the Q-20 parts boundary.

### F4 — Delivery, acceptance and execution must remain distinct

**Claim:** Durable per-recipient message states prevent duplicate observations from becoming duplicate effect authority, but cannot make arbitrary recipient work exactly once.
**Status:** VERIFIED (derivation); implementation unverified.  
**Evidence class:** derivation  
**Evidence:** W2 §§4.2/4.6/5.4–5.5 and H2 §5.3. A sender retry with the same immutable ID can recover one receipt; an acknowledgement can prove a bounded handoff or adoption record, not completion of arbitrary code. A frozen broadcast recipient list gives one recoverable outcome per target without inventing all-or-nothing delivery.  
**Retrieved:** 2026-11-01T21:02:28Z–2026-11-01T21:04:11Z.  
**Counter-evidence:** Durable atomic inbox adoption can deduplicate local adoption, but a remote consumer without the required operation journal can still perform its work twice.  
**Implication for the spec:** §5 specifies deduplicated local adoption and at-least-once attempts only within finite expiry/retry bounds.  
**Outline delta:** EXTENDS OL-010; qualifies OL-100.

### F5 — Delegation preserves immutable binding while rechecking current eligibility

**Claim:** A delegated task can reuse W1's one child system only if parent identity, finite carve and attenuated authority are bound before dispatch and current eligibility is rechecked at every consequential transition.
**Status:** VERIFIED (derivation); integration unverified.  
**Evidence class:** derivation  
**Evidence:** W1 §§3.3–3.9,5.3–5.9,6.1–6.3,8.1–8.3; W2 §§4.2/5.1; T3 §§3.4,4.2–4.5,5.2–5.5; S7 §4.2; H3 §§3.2–3.4/4.2–4.4. Binding identifies the authorized request; it is not a perpetual permission. Usage and slot holds survive lost messages and cancellation until evidence allows release. Expiry cannot prove old compute stopped.  
**Retrieved:** 2026-11-01T21:02:28Z–2026-11-01T21:04:11Z; targeted T3 §4.4 read 2026-11-01T22:28:27Z.  
**Counter-evidence:** A remote service can offer useful observe-only work without a verifiable parent chain; call it an external task/effect, never a governed native child.  
**Implication for the spec:** §6 preserves H/P/O/none independently of native-emitter coverage and refuses missing required enforcement.  
**Outline delta:** CONFIRMS OL-010/OL-100 with explicit tier separation.

### F6 — Belief reconciliation is evidence management, not voting for truth

**Claim:** Keeping assertions, provenance, validity and acceptance decisions separate prevents repeated or dependent reports from silently becoming established facts.
**Status:** VERIFIED (derivation); calibration unverified.  
**Evidence class:** derivation  
**Evidence:** W1 §6.1 makes child output untrusted and schema-checked; W2 §4.2 admits results in a declared order. Suppose two agents repeat one source and a third reports an independent contrary measurement: counting agents would count the same evidence twice. An immutable claim graph with shared provenance roots preserves that dependence. An authorized deterministic rule can choose usable evidence for a particular decision while retaining disagreement and uncertainty.  
**Retrieved:** 2026-11-01T21:02:28Z–2026-11-01T21:04:11Z.  
**Counter-evidence:** A model can help cluster claims or suggest a reconciliation; neither supplies source verification, probability calibration or commit authority.  
**Implication for the spec:** §7 never updates truth by majority or multiplies correlated confidence values.  
**Outline delta:** EXTENDS OL-010 and supports T6's verification boundary.

### F7 — Patch acceptance needs a publication barrier and current evidence

**Claim:** An accepted patch must bind base, candidate head, diff, tests and current authority to the actual protected target state at publication.
**Status:** VERIFIED (derivation); filesystem implementation unverified.  
**Evidence class:** derivation  
**Evidence:** W1 §6.2 provides isolated worktrees and a decided merge precondition; S7 §§4.2/5.4 separates approval from dispatch; W2 F2/§4.2 says deterministic result order does not isolate external state. If a target changes after review, the reviewed diff no longer identifies the resulting tree. A prepared immutable candidate plus guarded publish CAS either commits the reviewed target or produces a conflict.  
**Retrieved:** 2026-11-01T21:02:28Z–2026-11-01T21:04:11Z.  
**Counter-evidence:** Textually disjoint edits may still conflict semantically; a passing test report from the proposer is not independent evidence. A normal Git worktree is not an OS security boundary.  
**Implication for the spec:** §8 requires protected commit capability, independent checks and typed review conflicts; W1 sharedWrites is insufficient by itself.  
**Outline delta:** EXTENDS OL-010; supports T2/T6.

### F8 — Shared memory and remote handoff are governed copies

**Claim:** Sharing a coordination payload requires first-write encryption and current recipient-specific read/disclosure decisions, with remote residual copies explicit.
**Status:** VERIFIED (derivation); custody deployment unverified.  
**Evidence class:** derivation  
**Evidence:** Q-48; L6 §§3.2,5.1,6.3–6.5. A message, proposal, claim or summary can reproduce captured content. Renaming it coordination metadata cannot remove its source scope, erasure dependencies or disclosure action. A local revoke stops controlled future handoffs; it cannot retract plaintext already delivered to a peer.  
**Retrieved:** 2026-11-01T21:02:28Z–2026-11-01T21:04:11Z.  
**Counter-evidence:** Structural opaque IDs may remain in protected audit without payload, but human labels, errors, paths, prompts and raw claims are content.  
**Implication for the spec:** §3.3 applies the same custody barrier to all five ports; no credentials in messages.  
**Outline delta:** CONFIRMS OL-010 under Q-48; qualifies remote erasure claims.

### F9 — Finite recovery requires a surviving owner and reserved closure capacity

**Claim:** Parent death or a partition must lead to bounded stopped/refused/held states with a named reconciliation owner, never unbounded retries or released uncertain reservations.
**Status:** VERIFIED (derivation); implementation unverified.  
**Evidence class:** derivation  
**Evidence:** T3 §§4.5/5.3–5.5; H3 §4; L6 §6.3; W2 §4.6. A stopped coordinator cannot perform reconciliation; persisting its owner and receipt paths before dispatch makes the obligation recoverable. Keeping finite holds and refusing new admissions bounds accumulation even when the external fact remains unknowable indefinitely.  
**Retrieved:** 2026-11-01T21:02:28Z–2026-11-01T21:04:11Z.  
**Counter-evidence:** Bounded local response time is not a bound on remote settlement, provider deletion or process-stop latency.  
**Implication for the spec:** Each primitive below returns an actionable held state and uses the same control-stream continuation; no append after a terminal run.  
**Outline delta:** EXTENDS OL-010/OL-100 with recovery and resource obligations.

## 3. Common public contract and invariants

### 3.1 Qualified identities, ownership and transaction boundary

All five ports consume L6 `StoreBinding`, `PrincipalRef`, `QualifiedRun/Content/Event`; bare foreign IDs never select tenant, authority or funding. Proposed types live under public `contracts/coordination`; executable parts depend on injected public ports, not the reference UI, kernel or an A2A SDK.

```ts
// Pseudo-interfaces only. Opaque caller proof is verified by the injected boundary.
type Revision = { epoch: number; seq: number } // no reset/reuse within an object
interface Owner { principal: PrincipalRef; scope: ErasureScopeRef;
  controller: QualifiedRun; recovery: PrincipalRef }
interface Operation { id: OperationId; requestDigest: ScopeKeyedDigest;
  issuedEpoch: number; notAfter: Instant }
interface CoordinationBinding { id: ObjectRef; owner: Owner; schema: Digest;
  profile: Digest; revision: Revision; limits: LimitsRef; authorityCeiling: Digest }
interface WriteCondition { object: ObjectRef; expected: Revision;
  writerFence: Fence; authorizationEpoch: number; operation: Operation }
type Outcome<T> = { kind: 'committed'; receipt: ReceiptRef; value: T }
 | { kind: 'conflict'; current: Revision; reason: ConflictCode; review?: ReviewRef }
 | { kind: 'refused'; reason: RefusalCode }
 | { kind: 'unknown'; operation: OperationId; reconcile: ReceiptRef }
interface CoordinationJournal {
 capabilities(): { atomicCAS: boolean; fencing: boolean; bounds: JournalLimits };
 transact(condition: WriteCondition, mutation: BoundedMutation): Promise<Outcome<ReceiptRef>>;
 receipt(operation: OperationId, proof: OpaqueCallerProof): Promise<AuthorizedReceipt>;
 read(object: ObjectRef, cursor: ScopedCursor, limit: BoundedPage): Promise<AuthorizedPage>;
}
interface CoordinationParts { journal: CoordinationJournal; authority: CurrentAuthority;
 content: ScopedEncryptedContent; meter: BudgetMeter; clock: AuthoritativeClock;
 effects?: EffectGate; spawner?: Spawner; workspace?: ProtectedWorkspace }
```

The **logical owner** is stable and accountable; the **writer** is a replaceable service instance with a current fencing generation. Agents receive scoped methods, never the owner's ledger writer or its credentials. Each object has one home coordination stream under the same logical ledger, backed by transactional append/CAS and rebuildable indexes. Mutation, idempotency receipt, expected revision and authoritative index changes commit together. A store without this transaction capability refuses the relevant port; a separate mutable database beside an asynchronously logged receipt is not equivalent.

A root/controller may own these facts while active. Before parent termination, outstanding work either settles or transfers through the accepted accounting/recovery control-stream seam to the pre-admitted recovery principal. The stream names the old run by reference; it cannot append to that terminal run or create new child work. X1/X3 must register this public seam before enabling post-terminal reconciliation. Missing handoff capability leaves the parent held, not falsely settled. No new product entity competes with ordinary runs; task/board/mailbox records are coordination records and projections.

Logical owner transfer requires current owner/admin authority, a new ownership revision, recipient acceptance, preserved content/authority ceilings and explicit funding/hold transfer. Controller reassignment cannot make another principal's work a W1 child. A crash takeover changes only the writer fence; it never widens the immutable request, erases history or reissues a grant. Cross-store ownership transfers are disabled until an explicit import/transfer protocol passes X1/X3; ordinary C1 coordination has one home store.

### 3.2 Immutable binding and current eligibility

Every mutation binds normalized semantic inputs, exact target, expected revision, payload refs/digests, schema/profile, finite expiry and stable operation ID. Canonical metadata uses bounded structural fields; secret/content-bearing strings use encrypted refs and scope-keyed digests. Same operation plus same binding returns its authorized original receipt. Same operation with changed input refuses `operation_conflict`. A retry cannot change base revision; a rebase is a new operation linked to the old one.

Current eligibility is a separate conjunction: authenticated caller; current scope/membership; unexpired operation; active object/erasure epoch; current floor/forbids/grants; required enforcement/fidelity; live writer fence; sufficient resource/closure capacity. Serialize authority-epoch validation against revoke and commit, and at the actual external send/publish/dispatch boundary. A permit computed earlier cannot cross that barrier after revocation. An immutable approval/receipt stays a historical fact when current eligibility later fails. Receipt reads themselves reauthorize and never replay permission.

Order is only `(qualified stream, seq)`. Cross-stream `causes` links express dependencies, not a global total order. When a workflow consumes coordination results, W2 freezes its frontier and adopts in its recorded slot order. Arrival order does not change that frontier. Journaling one accepted mutation does not promise exactly-once external execution.

### 3.3 Content, authority and erasure

Private memory is visible only to its granted owner/run; shared memory adds an explicit recipient set and purpose, never a tenant-wide default. All captured boards, messages, claims, proposals, diff/path lists, tests, errors, summaries, queues, durable spools and copy manifests are encrypted from their **first persistent write**, with keys in a separate custody service and controlled-buffer zeroization. Structural events contain opaque identities, small enums and qualified refs. No credentials, bearer tokens, provider keys or ambient authority travel in messages or artifacts; the broker supplies route-bound capabilities outside model content.

A recipient gets only currently authorized refs. Team membership, possession of a message ID and inclusion in an old recipient list confer no read right. Cross-scope local copies reserve provenance and destination scope before visibility. Remote plaintext handoff additionally needs an explicit recipient/route/purpose/selection-bound export decision plus current read and export authority at each bounded chunk. Revocation serializes with handoff; purge controlled queued plaintext, invalidate cursors and deny future handoffs. Already disclosed remote copies remain `out_of_control`, `acknowledged_unverified` or other L6 residual evidence; a peer delete acknowledgement is not verified erasure.

Erasure freezes source generations before writes, copies, adoption, resume or export, then quiesces holders and destroys/zeroizes keys. References to erased sources become typed inaccessible/suppressed; do not regenerate a claim/summary from a cached unauthorized copy. Mixed scopes require independently erasable items or explicit authorized collateral erasure. Local complete and remote residual are distinct. Missing custody or authority service fails closed, with metadata-only stop/reconciliation available under its narrow mandate.

### 3.4 Finite common profile and closure

These are **uncalibrated proposed ceilings**, always clipped by T3 storage/account capabilities and enclosing deadlines. A larger explicit profile is a new admitted binding. No measured throughput or optimality claim is made.

| Surface | Initial bound and exhaustion rule |
|---|---|
| One coordination request / metadata event | 64 KiB request; 8 KiB structural event; content refs for larger values; oversize refuses before commit |
| Board | 256 live cells, 64 KiB value/cell, 8 MiB live content; 100 entries/page; max 16 touched cells/atomic board transaction |
| Mailbox | 256 pending entries/recipient, 8 MiB pending bytes, 64 KiB payload/message, 16 recipients/broadcast, 32 deliveries/page |
| Messages/control | TTL ≤24 h, 60 message admissions/minute/sender, 8 transport attempts/recipient, backoff ≤30 s, request ≤30 s |
| Tasks | 128 outstanding/controller; local concurrency clipped by W1 and T3 (reference 4), remote default 2; queue ≤60 s; deadline ≤24 h and all enclosing expiries |
| Claims | 512 live claims/topic, 64 evidence refs/claim, 32 claims/reconciliation set, 256 KiB evidence-selection manifest |
| Proposals | 128 outstanding/owner, 16 conflicting candidates/review set, 4 MiB diff, 256 paths, 64 test-evidence refs; candidate/test execution separately admitted |
| Operation receipts | Retain through operation expiry plus 30-day retry horizon and longer while any unknown/hold exists; cap active receipt storage by T3, refuse new work when full |
| Recovery | 30-second bounded inspection attempt, ≤8 automatic probes per admitted recovery episode, then held with named owner; no busy retry or automatic reset |

Receipts may be compacted only after the replay window and after holds settle. A sealed epoch/high-water tombstone rejects old operations after detailed receipts expire; absence of a receipt never makes an old operation new. A restore uses new store identity/epoch and never revives old authority. Retry horizon is not new work authority. Unknown holds can persist indefinitely as facts while active execution/probing remains finite.

Before any admission, each producer supplies T3 a finite closure manifest: maximum remaining events/bytes/content, failure/expiry/conflict/skip/hold transitions and attempts. Reserve both total closure capacity and maximum atomic-group fit. Normal messages cannot consume this lane. If an oversized result arrives after work, preserve a bounded receipt/ref and close as typed oversize/unknown; never rerun its producer. Storage loss stops dispatch and retains uncertain receipts, even when space had been reserved.

## 4. W4-A — Owner-scoped shared board

### 4.1 Responsibility, alternatives and standalone adoption

The board stores a bounded collection of typed shared values and their accepted revision. It owns serialized state transitions, not task execution, truth, credentials or arbitrary files. Choose a **single-writer CAS state machine backed by the append-only coordination journal**; caches/projections are rebuildable. Alternative last-writer-wins loses concurrent intent (F3); a CRDT can merge a specially defined commutative value but does not preserve arbitrary preconditions, grants or code validity. An append-only assertion log is kept separately by §7. No general CRDT is selected; a future mergeable-set extension needs a declared algebra, causal/tombstone bounds and its own conformance profile.

A third-party application injects its transactional journal, identity/authority, encrypted content and meter and adopts only BoardPort. Its own deterministic controller owns the board; no model, kernel, task spawner or network service is required. Missing fencing/CAS refuses mutation; an explicitly read-only projection remains usable with current read authority.

```ts
interface BoardCell { key: OpaqueCellId; revision: Revision; schema: Digest;
 value: QualifiedContent; validUntil?: Instant; acceptedBy: ActorRef; source: QualifiedEvent[] }
interface BoardPort {
 create(owner: Owner, schema: Digest, limits: LimitsRef, op: Operation): Promise<Outcome<ObjectRef>>;
 read(board: ObjectRef, selection: BoundedCellSelection): Promise<AuthorizedPage<BoardCell>>;
 propose(board: ObjectRef, base: Revision, changes: CellDelta[], op: Operation): Promise<Outcome<ProposalRef>>;
 commit(board: ObjectRef, proposal: ProposalRef, condition: WriteCondition): Promise<Outcome<Revision>>;
 transfer(board: ObjectRef, nextOwner: Owner, condition: WriteCondition): Promise<Outcome<Revision>>;
 close(board: ObjectRef, condition: WriteCondition): Promise<Outcome<ReceiptRef>>;
}
```

### 4.2 State, events and actors

Creation records owner, schema/profile, initial revision, scope epoch and limits. Proposal contains immutable base revision and bounded replace/remove assertions, each with schema-valid content and optional evidence refs. Commit checks the board revision **and every selected cell precondition** within one home-store transaction; it appends accepted revision, selected proposal, decision receipt and resulting manifest. No partial multi-cell commit. Cross-board transactions are absent: callers either consolidate the invariant into one board or use an explicit workflow/saga with visible partial outcomes.

Events: `coord.board.created/proposed/committed/transferred/closed`, `coord.conflict.recorded`, linked operation receipts. Agents produce proposals; the eligible controller/principal or admitted deterministic rule accepts them; peers, workflows and views consume authorized revisions. Agent proposals are untrusted data. Rejected proposals remain inspectable within scope and quotas; they do not overwrite the current value.

```mermaid
stateDiagram-v2
  [*] --> Active: owner and revision committed
  Active --> Proposed: immutable delta against revision r
  Proposed --> Active: CAS r to r+1 accepts one delta
  Proposed --> Conflict: base changed or invalid predicate
  Conflict --> Proposed: explicit new proposal with new base
  Active --> Held: writer or authority unavailable
  Held --> Active: fenced takeover and current checks
  Active --> Closed: authorized close
  Proposed --> Closed: cancellation or scope freeze
  Closed --> [*]
```

### 4.3 Failure containment, security, resources and acceptance

Concurrent commits serialize: one succeeds; the loser gets a current revision and typed conflict with only authorized details. Crash before commit leaves a proposal; crash after commit/lost reply resolves the same operation receipt. A partitioned writer cannot write through its old fence; read replicas return a labeled stale view and cannot authorize commit. Invalid schema, unavailable content, expired value or erasure generation refuses acceptance. A controller restart folds the journal rather than trusting a mutable cache. Owner death holds new commits until the pre-admitted recovery path resolves ownership; it does not elect a model majority.

Authority scopes `coord.board.read/propose/commit/transfer` are **proposed registry actions**, not new ambient powers. `state.write` containment and principal control must converge in X1/X3 before use. Membership permits neither reading private cells nor accepting one's own proposal by default. No raw source strings in keys. Resources are §3.4 plus O(selected cells) validation; unknown schema-validator CPU/memory bounds refuse untrusted validators. A faulty proposer can exhaust only its own quota; it cannot consume closure reserve or force other agents to execute.

**Engineered:** AC-A1 defines owner/revision/schema and CAS/authority transaction capability. **Fixture-verified:** AC-A2 independently asserts one winner for same-base races; changed-ID replay, restore/old-epoch, crash/lost acknowledgement, invalid/erased content and stale writer negatives. **Live-executed:** AC-A3 two real processes on each supported store, kill/takeover and partition injection with no stale accepted write. **Public:** AC-A4 foreign hand-written controller adopts BoardPort alone. No layer is claimed executed here. C1/round 2; T1/T2/T7 supports, T9 conditional on store evidence, T10 supports a bounded optional board.

## 5. W4-B — Bounded messages and broadcast

### 5.1 Responsibility, alternatives and public adoption

The mailbox transports typed untrusted observations between admitted participants. It supplies finite delivery/adoption records; it does not execute message text, change grants, answer approvals, wake a terminal parent, or provide a general internet queue. Choose an **append-only outbox and per-recipient inbox state in the home journal**, with CAS receipt transitions. Direct callbacks/ephemeral signals lose crash recovery; shared editable mailbox files need their own lock/crash proof (F2); a global ordered bus adds unnecessary coupling. Transport pluggability does not change receipt meaning.

```ts
interface Envelope { id: MessageId; owner: Owner; from: ActorRef;
 recipient: ActorRef; recipientGeneration: number; topic: OpaqueTopicId;
 schema: Digest; body: QualifiedContent; digest: ScopeKeyedDigest;
 causes: QualifiedEvent[]; sentAt: Instant; expiresAt: Instant;
 operation: Operation; broadcast?: { id: BroadcastId; slot: number; manifest: Digest } }
type DeliveryState = 'queued'|'offered'|'adopted'|'rejected'|'expired'|'cancelled'|'unknown'|'held';
interface MailboxPort {
 send(target: ActorRef, value: TypedContent, bounds: MessageBounds, op: Operation): Promise<Outcome<MessageId>>;
 broadcast(recipients: ImmutableRecipientManifest, value: TypedContent, bounds: MessageBounds,
   op: Operation): Promise<Outcome<BroadcastId>>;
 receive(recipient: ActorRef, cursor: ScopedCursor, max: BoundedPage): Promise<AuthorizedPage<Envelope>>;
 adopt(message: MessageId, recipientRevision: Revision, op: Operation): Promise<Outcome<AdoptionRef>>;
 receipt(message: MessageId): Promise<AuthorizedDeliveryReceipt>;
}
```

Standalone: a custom application passes only journal/content/identity/meter and its own recipient loop; it polls committed envelopes and records adoption. A loop without an atomic input-adoption journal can receive observations but must declare `adoption: reported`, not exactly-once processing. Model context insertion is a separate K2/W2 boundary with original message ID and receipt; a mailbox read itself is not context adoption.

### 5.2 Ordering, delivery and partial broadcast

Admit the complete bounded recipient manifest, content-copy/disclosure reservations, per-recipient capacity and worst-case closure **before** exposing a broadcast. Freeze recipient identities and generations; later team members are not added. Each `(broadcast,slot)` has its own immutable envelope and outcome. Local creation can share one atomic manifest commit, but external delivery is not atomic. Return a bounded vector of queued/adopted/rejected/expired/unknown states and counts, never a global “all delivered” after one success. Partial admission failure admits no deliveries; after admission, one unreachable recipient does not block the others, and cancellation stops only not-yet-handed-off work.

The mailbox stream orders committed entries for that recipient. Across recipients/streams there is no total order. Explicit `causes`/reply-to may require a known predecessor; otherwise a message is independently visible. Per-source sequence gaps hold an ordered-consumer profile rather than silently skipping; a general mailbox can show a gap and continue unrelated messages. Admission reserves encrypted payload and metadata bytes; backpressure refuses new send before any success receipt.

Same ID/digest repeats the existing delivery. Same ID/different body is a conflict. Adoption CAS commits both the inbox adoption and the recipient's input reference in one supported journal transaction or an idempotent continuation keyed by the message; missing capability keeps adoption unsupported. Retry can re-offer only unadopted live envelopes within attempt/TTL caps. A transport write or remote acknowledgement means `offered`, never `adopted` or effect-complete. Receiver effects use their own durable intent/identity; processing an adopted message is not automatically safe to repeat.

Expiry is evaluated at authoritative adoption: at/after expiry, a new adoption refuses; a prior committed adoption remains historical and does not undo work. A crash between transport handoff and receipt yields `unknown`, reconciled by the same identity. After 8 attempts/TTL, stop active delivery and retain a terminal expired/unknown receipt and any handoff uncertainty. No retry with a fresh ID to evade expiry. Sensitive payload expiry does not mean crypto-erasure of old backups; §3.3 and L6 residuals apply.

```mermaid
stateDiagram-v2
  [*] --> Queued: bounded envelope committed
  Queued --> Offered: current recipient and handoff checks
  Offered --> Adopted: durable recipient input CAS
  Queued --> Expired: deadline before handoff
  Offered --> Expired: deadline before new adoption
  Queued --> Cancelled: owner stops undispatched delivery
  Offered --> Unknown: transport loss or ambiguous adoption
  Unknown --> Adopted: existing adoption receipt found
  Unknown --> Offered: proved unadopted and still eligible
  Unknown --> Held: attempts exhausted or no receipt capability
  Offered --> Rejected: schema recipient or authority refusal
  Adopted --> [*]
  Expired --> [*]
  Cancelled --> [*]
  Rejected --> [*]
```

### 5.3 Failure containment, authority, resources and acceptance

Producers are authorized agents/controllers/principals; consumers are named recipient loops and authorized receipt projections. Events: `coord.message.enqueued/offered/adopted/rejected/expired/held`, `coord.broadcast.bound/closed`; no full bodies in events. A malformed recipient message rejects that envelope, not the entire team. Sender quotas, per-recipient limits, parsing depth/schema caps and no implicit model wake prevent amplification; a model wake requires the recipient's existing task/turn authority and budget. Unknown remote delivery consumes its reserved disclosure budget. A recipient crash replays its cursor and adoption receipts; a sender/controller death cannot expand the manifest or renew TTL. A terminal recipient refuses new input; queued messages close as cancelled/expired without resurrecting it.

Siblings require explicit sender/recipient/topic permits bounded by the parent derivation; W1's default no sibling tools remains until this optional port is admitted. A message asking for more authority is only a proposal. Shared/private content and current revocation follow §3.3. Resources: one manifest plus O(recipients × attempts) bounded receipts, retained dedupe tombstones and capped encrypted payload storage; no global ordering service or model call per poll.

**Engineered:** AC-B1 defines receipt meanings, finite manifests and adoption capability. **Fixture-verified:** AC-B2 duplicate/changed payload, late expiry, stale recipient generation, partial broadcast, schema poison, capacity exhaustion and crash after handoff/adoption. **Live-executed:** AC-B3 two independent loops with process deaths and dropped acknowledgements; observe one committed adoption while separately proving effect safety only through its gate. **Public:** AC-B4 publish standalone mailbox and partial-broadcast receipt example. C1/round 2 locally; external transport C2/round 3 only under §6.4. T1/T2/T7 supports; T8 contingent on live integration; T10 supports bounded optional messaging.

## 6. W4-C — Delegated tasks and qualified remote parentage

### 6.1 Responsibility, alternatives and public interfaces

A task is an immutable work contract with assignment/claim and result-adoption records. **It is not a run**: W1 remains the only creator of parent-linked child runs. Task IDs correlate intent and assignment; the child run/effect identities determine execution/recovery. Choose single-owner CAS assignment plus append-only attempts/receipts. A work-stealing board without fenced claims risks duplicate dispatch; agent self-asserted completion confuses output with accepted result; an opaque remote task remains a useful external effect with declared fidelity, not automatically a child (F5).

```ts
interface TaskContract { task: TaskId; owner: Owner; base: Revision;
 parent: QualifiedRun; parentSpawnEffect: EffectRef; definition: Digest;
 input: QualifiedContent; inputDigest: ScopeKeyedDigest; resultSchema: Digest;
 domain: DomainScope; authorityCeiling: Digest; derivation: QualifiedEvent;
 funding: ReservationRef; limits: { expiry: Instant; attended: boolean;
   depthLeft: number; spawnsLeft: number; concurrencyPermit: PermitRef };
 placement: PlacementProfileRef; operation: Operation }
interface TaskAttempt { task: TaskId; assignmentRevision: Revision; assignee: ActorRef;
 childRun?: QualifiedRun; externalTask?: ScopedForeignTask; dispatch: EffectRef;
 admission: BindingDigest; result?: QualifiedContent; evidence: QualifiedEvent[] }
interface DelegationPort {
 offer(contract: TaskContract): Promise<Outcome<TaskId>>;
 claim(task: TaskId, expected: Revision, assignee: ActorRef, op: Operation): Promise<Outcome<ClaimRef>>;
 dispatch(task: TaskId, claim: ClaimRef, op: Operation): Promise<Outcome<TaskAttempt>>;
 observe(task: TaskId, cursor: ScopedCursor): Promise<AuthorizedTaskView>;
 adopt(task: TaskId, result: ResultBinding, expected: Revision, op: Operation): Promise<Outcome<ReceiptRef>>;
 cancel(task: TaskId, op: Operation): Promise<Outcome<StopReceipt>>;
}
```

Standalone adoption: inject an existing guarded W1 Spawner/child starter into DelegationPort, or use task offer/claim/receipt only with an application's own executor explicitly labeled foreign. No kernel/workflow dependency is necessary. Workflow→agent and agent→workflow retain W2's Participant/Spawner substitution and fixed-frontier adoption. A missing required spawn, budget, authority or placement seam refuses execution rather than running inline.

### 6.2 Binding, claim fencing, accounting and states

The task contract is immutable. A new assignee is a new assignment revision, not a mutation to the old invocation. Claim CAS checks current eligibility and a finite queue/claim deadline. Commit reservation, permitted lineage/definition/input, proposed pre-minted child ID and spawn intent before dispatch through W1. W2 pre-reservations transfer once through T3; do not carve twice. Two claims cannot both authorize one dispatch. A stale claimant can submit progress but cannot dispatch after assignment/fence revocation.

A claim timeout only expires *undispatched permission*. After any dispatch marker, reassignment holds until old compute is fenced and the effect/child is reconciled. No “lease expired, therefore restart” shortcut. A replacement attempt is explicit, retains earlier unknowns, consumes remaining lifetime/spawn/call caps, and is allowed only by class-specific recovery/current authority. A child output or completed wire task becomes `result_observed`; schema/evidence/current recipient checks plus task CAS produce `result_adopted`. Unknown effects are retained in the result and fail a requirement for settled success.

Parent identity and same-principal rule follow W1. Effective caps intersect parent, child, delegation and current remaining account; depth is a path constraint, concurrency is an atomic permit, money/calls are additive reservations, deadlines are not divided (T3 §3.4). Record attended status; remote presence is not human presence and background asks deny unless the independently admitted approval profile permits a specific route/class. Descendant charging unions original charge IDs/cursors; participant-inclusive totals are not added again. Cancellation acknowledgement releases neither money nor live slots. Only proven unused reservation releases; remaining uncertainty moves to the durable recovery owner before logical closure.

Events: `coord.task.offered/claimed/dispatch_bound/result_observed/result_adopted/cancel_requested/held/closed`, referencing W1 spawn/child, R3 effect and T3 accounting facts. No competing child or budget events are synthesized. Producers are eligible owner/claimants and mediated result observers; consumers are the assigned participant, owner/workflow and trace/eval/accounting projections.

```mermaid
stateDiagram-v2
  [*] --> Offered: immutable contract and capacity
  Offered --> Claimed: one current assignment CAS
  Claimed --> Offered: claim expired before dispatch
  Claimed --> Running: current checks plus existing spawn/effect gate
  Running --> ResultObserved: source result committed
  ResultObserved --> Adopted: schema evidence and owner CAS
  ResultObserved --> Review: invalid conflicting or unknown result
  Running --> StopRequested: cancel expiry parent end or revoke
  StopRequested --> Reconciling: actual stop evidence
  StopRequested --> Held: stop unknown or survivors
  Running --> Held: partition crash or fidelity loss
  Held --> Reconciling: same identity and new evidence
  Reconciling --> Closed: outcomes and retained holds accounted
  Offered --> Closed: cancel before dispatch
  Adopted --> Closed: final accounting receipt
  Review --> Closed: explicit reject with settlement
```

### 6.3 Failure containment and adoption security

Parent crash: child's independent bounded authority may continue only to its original deadline; root-first recovery reacquires the owner fence, reconciles reservations and reattaches the recorded child. Parent terminal/cancel/revoke: stop new sends/dispatches, propagate bottom-up stop, transfer surviving holds to the restricted recovery owner. Worker crash: reconcile that child/effect before any replacement. Coordinator restart: fold committed assignment/result/receipt state; notification loss changes latency only. A partition prevents new authority-dependent effects and publication; it never creates another owner. Pure result computation can be repeated only if its profile explicitly has no effects and still pays its bounded attempts.

Tasks may carry untrusted claims/patch candidates, never direct board commits, grants or approval answers. An accepted task plan authorizes no additional tool, workspace, content export or budget. If a peer cannot enforce a required dimension or cannot provide bounded stop/billing exposure, strict delegation refuses `unsupported_enforcement`. An explicit observe-only external-task profile is a new admitted contract with finite locally controllable cost/request/disclosure, visible remote unknowns and no claim of a parent-controlled remote child.

### 6.4 A2A exact profile and separate remote-delegation seam

The A2A facade follows accepted H2 §5: advertised wire **1.0** from spec v1.0.1; missing version means 0.3 and is refused by default; supported major.minor must match, patch spelling is normalized/ignored for compatibility as the pin requires; no silent downgrade after effects. 0.3 needs its own explicit loss/conformance profile. SDK package version is not protocol proof. No SDK support is claimed here.

Use explicitly `returnImmediately:true` for bounded nonblocking starts and finite `historyLength` (initially 0, explicitly bounded when requested). The source contains a generic immediate-return sentence in §3.1.1 and a default-blocking rule in §3.2.2/proto lines 153–161; the explicit setting avoids relying on that inconsistency. Likewise the generic task-stream rule and REST text differ on interrupted-state closure. Treat EOF in input/auth-required as interrupted/unknown transport, query current task, and never infer completion. These exact-profile ambiguities stay in X1/X3/X5 conformance, not silently resolved by a guessed SDK behavior. Primary anchors: [configured return mode](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L438-L454), [generic send text](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L159-L180), [generic stream close](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L205-L212), [REST interrupted close](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L2946-L2973).

| Wire observation or operation | W4 mapping and refusal/recovery rule |
|---|---|
| Card, skill, security scheme, signature or authenticated TLS connection | Discovery/authentication input only. Bind approved service identity, endpoint, transport, version and profile. Recheck current eligibility separately. Nothing establishes parent, grant, budget or human presence. |
| SendMessage returns Task or direct Message | Persist local operation/effect before send. Server task ID is attached to the existing local attempt; a direct Message is a bounded response, not a child/task lifecycle. Lost initial reply with no receipt lookup/dedup capability stays unknown; do not retry as a new task. |
| messageId / taskId / contextId | Scoped under deployment/peer/delegation/route; never substitute for local operation/effect/run ID. Context groups conversation only; mismatched task/context refuses. Bind remote ID changes as conflicts rather than silently redirecting lineage. |
| SUBMITTED / WORKING | Reported remote progress only; no native commit or enforceability inferred. |
| INPUT_REQUIRED / AUTH_REQUIRED | Durable typed domain/auth wait with original expiry. Domain data cannot answer effect approval. Auth flows use broker-mediated out-of-band authority; no credentials in A2A messages or forwarded chains. |
| COMPLETED / FAILED / CANCELED / REJECTED | Record peer-reported terminal state. Independently retain local result validation, compute-stop evidence, external effects and accounting holds. Peer CANCELED is not Heniochos host stop proof. A terminal task cannot receive more input. |
| SubscribeToTask | First Task snapshot, then ordered events within that task stream. No global order or guaranteed replay of missed events. On reconnect reconcile snapshot; a task already terminal uses GetTask. |
| Artifact updates | `artifactId` scoped to task; `append` extends that artifact and `lastChunk` closes its chunk sequence, not the task. Persist per-connection observation ordinal and bounded encrypted chunks. Snapshot starts a new assembly generation. Without durable peer chunk IDs/cursor, do not append retransmitted unknown chunks across reconnection; discard provisional assembly and fetch/reconcile a bounded complete snapshot, otherwise mark artifact incomplete. |
| CancelTask | Submit same cancel operation, record acknowledgement and peer state separately, then probe actual qualified stop/effect/accounting evidence. Not-found may mean purged/inaccessible, not not-executed. |
| Push/callback, file URL, extension metadata | Push initially disabled. No automatic URL fetch, redirect, credential forwarding or extension execution. An admitted file fetch is a separate bounded governed network/content effect. Unknown extensions cannot carry authority. |

The mapping above also uses the exact [message and artifact fields](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/specification/a2a.proto#L254-L291), [artifact chunk semantics](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/specification/a2a.proto#L308-L322), [subscribe request](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/specification/a2a.proto#L747-L755), [version rules](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L706-L743) and [in-task authorization](https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md#L1908-L1932). These are wire semantics; the local containment rules are W4 derivations.

A **qualified remote parent** additionally requires an agreed public `RemoteDelegationPort` with durable admission/dedup/recovery lookup, parent-chain verification, immutable child binding, all required dimension enforcement, scoped compute-stop evidence and reconciliation retention. This is an application profile, not an A2A standard capability. X1/X3 register its extension identifier/schema before advertisement; without that, no remote-parent feature is exposed.

```ts
interface RemoteDelegationBinding { parent: QualifiedRun; root: QualifiedRun;
 child: QualifiedRun; spawnEffect: EffectRef; operation: Operation;
 principal: PrincipalRef; parentDerivation: QualifiedEvent; authorityCeiling: Digest;
 task: TaskContract; peer: AdmittedServiceRef; endpoint: RouteRef; wire: '1.0';
 profile: Digest; peerGeneration: number; funding: ReservationRef;
 enforcement: RuleEvidence[]; nativeEmission: NativeEmissionCoverage;
 disclosure: DisclosureDecisionRef; recoveryOwner: PrincipalRef }
interface RemoteDelegationPort {
 qualify(peer: AdmittedServiceRef, requirements: RequiredCapabilities): PeerQualification | Refusal;
 admit(binding: RemoteDelegationBinding): Promise<DurableRemoteAdmission | UnknownReceipt>;
 lookup(operation: OperationId, binding: Digest): Promise<DurableRemoteAdmission | NotFoundProof | UnknownReceipt>;
 stop(binding: Digest, operation: OperationId): Promise<StopReceipt>;
 reconcile(binding: Digest, cursor: ScopedCursor): Promise<BoundedReconciliation>;
}
```

Transport credentials stay with the broker. The proof is audience/child/parent/task/definition/domain/funding/expiry/generation bound, attenuated from current parent authority and never accepted as a generic principal token. Remote host verifies the chain and local policy; both sides reject widening, replay, peer relocation, stale revocation epoch and incompatible store/identity restoration. Inability to query coherent current revocation fails closed. Short leases do not solve a partition after already dispatched work; stop/effect/billing uncertainty remains.

The remote host must maintain a durable mapping from its server-generated A2A task ID to the pre-bound local child identity and support operation lookup even if the first reply is lost. If it is a separately trusted Heniochos deployment, the explicit federation mapping must preserve the same authorized principal and parent chain; a different principal's run is an external delegation relation, not a W1 child. Never grant `runs.start(parent=...)` through the ordinary facade. Only W1's governed Spawner consumes an accepted qualification to create parentage.

Required grades are per rule and exact deployment/profile: **H** host-enforced at a named box/broker/store; **P** participant-enforced/reported through a qualified path; **O** observe-only; **none** unavailable. Record `nativeEmission` separately as complete/scoped/absent for host-owned event families. A native event emitter does not prove physical enforcement; H aggregate cost does not prove per-child carve; a remote terminal event is O unless the named evidence supports stronger scope. Immutable binding preserves the evidence snapshot; runtime drift immediately updates current eligibility, stops dependent dispatches and records downgrade without rewriting the old binding. No scalar promotion or auto-fallback.

### 6.5 Resources and acceptance

Local task work uses §3.4 and W1/T3; remote adds finite transport/disclosure bytes, rate, two concurrent tasks, eight bounded recovery probes, authenticated receipt retention, maximum declared in-flight exposure and stop billing delay. No infinite “poll until done”; return held after the admitted window. Whole remote request size is bounded before decode. Connection failure cannot refund spend or send bytes again under a fresh export decision automatically.

**Engineered:** AC-C1 task/assignment/child/effect/funding schemas; separate ordinary facade and parent profile; exact identity/expiry/current-authority transaction. **Fixture-verified:** AC-C2 duplicate claim/dispatch, lost admission reply, task-ID collision across peers, terminal/not-found ambiguity, incomplete artifact replay, revoke-after-approval, current fidelity drift, parent death and double-charge mutants. **Live-executed:** AC-C3 two real local participants using public Spawner, then a separately authorized independent pinned A2A 1.0 peer; drop initial reply/partition/kill peer, demonstrate requested grades and actual stop/usage/holds with finite manifests. Missing remote capabilities must refuse. **Public:** AC-C4 publish exact supported binding, qualified extension, SDK/peer versions, negative profile matrix and residuals. Local C1/round 2; remote and ordinary facade C2/round 3, separately qualified. T1/T2/T7 supports; T4 weakens strong equivalence; T8 remains unproved; T10 supports exclusion from C0.

## 7. W4-D — Provenance claims and belief reconciliation

### 7.1 Responsibility, alternatives and public adoption

This port preserves what agents believe, why, where it applies and which evidence a particular decision accepted. It does not certify truth, erase dissent, merge arbitrary prose or grant action authority. Choose an **append-only claim/evidence graph with CAS decision heads**. A board holding one overwritten “answer” loses disagreement; a numeric vote confuses repeated sources with independent evidence (F6); a general CRDT can preserve set membership but cannot choose a justified conclusion. Model-assisted clustering, summarization and hypothesis generation are candidate producers only.

```ts
interface Claim { id: ClaimId; topic: OpaqueTopicId; author: ActorRef;
 statement: QualifiedContent; statementDigest: ScopeKeyedDigest;
 proposition: { key: OpaquePropositionId; schema: Digest; domain: DomainScope;
   subject: OpaqueSubjectId; unit?: UnitId; validFrom?: Instant; validUntil?: Instant };
 confidence: { value?: number; kind: 'uncalibrated'|'calibrated'|'unknown';
   method?: Digest; calibrationEvidence?: EvidenceRef };
 provenance: { sources: EvidenceRef[]; derivedFrom: ClaimId[]; independenceRoots: EvidenceRef[] };
 status: 'asserted'|'supported'|'disputed'|'superseded'|'withdrawn'|'unavailable' }
interface EvidenceRecord { id: EvidenceRef; source: QualifiedContent;
 sourceIdentity: Digest; scope: DomainScope; observedAt?: Instant; retrievedAt: Instant;
 method: Digest; producer: ActorRef; validation: 'asserted'|'checked'|'accepted'|'rejected'|'unavailable';
 verifier?: ActorRef; decision?: ReceiptRef; limitations: QualifiedContent }
interface Reconciliation { id: ReconciliationId; base: Revision; claims: ClaimId[];
 evidenceSet: ImmutableEvidenceManifest; decisionRule: Digest;
 result: 'selected'|'bounded_synthesis'|'unresolved'|'needs_observation';
 selected?: ClaimId[]; dissent: ClaimId[]; applicability: DomainScope;
 expiresAt: Instant; acceptedBy: ActorRef; decision: ReceiptRef }
interface ClaimsPort {
 assert(claim: Claim, op: Operation): Promise<Outcome<ClaimId>>;
 addEvidence(claim: ClaimId, evidence: EvidenceRecord, op: Operation): Promise<Outcome<EvidenceRef>>;
 proposeReconciliation(value: ReconciliationCandidate, op: Operation): Promise<Outcome<ProposalRef>>;
 accept(proposal: ProposalRef, expected: Revision, op: Operation): Promise<Outcome<ReconciliationId>>;
 view(topic: OpaqueTopicId, cursor: ScopedCursor): Promise<AuthorizedPage<ClaimView>>;
}
```

Standalone: a research service injects its own evidence validator and journal/content/authority ports, records two claims and an unresolved decision, without running any agents or loading BoardPort. A claim ID can be used as a board value only through a separate board proposal. A system without verification may store `asserted` records; it cannot relabel them accepted evidence or expose them as verified facts.

### 7.2 Reconciliation, conflict and deterministic acceptance

Claim, evidence and reconciliation identities are immutable. Source confidence is author-specific and optional; `[0,1]` values are not probabilities unless a named calibration method/domain is supplied. Missing confidence remains unknown. Preserve original source identity, retrieval/observation time, exact qualifiers, evidence class and shared provenance roots. Repetition, copying, or three agents reading one source contributes one dependent evidence lineage, not three independent votes. A summary records every derived-from edge and limitations.

Conflicts are typed: `contradictory_value`, `different_scope`, `incompatible_unit`, `stale_validity`, `source_disagreement`, `provenance_missing`, `confidence_incomparable`, `evidence_unavailable`. Known typed proposition keys may trigger deterministic comparisons; natural-language semantic-equivalence suggestions stay proposals until an eligible reviewer validates the grouping. A forged claim key cannot collapse another subject. Different scope/time/unit may explain apparent disagreement; retain both with qualified applicability rather than picking a winner.

A deterministic accept validator checks immutable candidate/base, all referenced source visibility and evidence availability, provenance acyclicity/depth, supported schema, method/domain eligibility, validity interval, independent-review policy and current authority. Its rule may select a claim only when the named evidence threshold is satisfied, synthesize a scoped result with explicit caveats, or record unresolved/needs-observation. If model judgment is used, capture its bounded output as evidence, then apply the same deterministic commit gate. No peer majority or model text bypasses the gate. Accepted evidence means accepted **for the named decision and domain**, never universal truth or new effect authority.

Events: `coord.claim.asserted/evidence_linked/disputed/superseded/withdrawn`, `coord.reconciliation.proposed/accepted/unresolved/invalidated`; all bodies by encrypted reference. Agents/humans/sensors produce assertions and evidence; independent validators/eligible reviewers produce accept decisions; downstream planners consume the current authorized qualified view. A decision references a frozen set, so later evidence creates a new revision and may invalidate current eligibility without rewriting the old conclusion.

```mermaid
stateDiagram-v2
  [*] --> Asserted: bounded provenance claim
  Asserted --> Supported: eligible evidence accepted
  Asserted --> Disputed: conflicting claim or source
  Supported --> Disputed: contrary evidence or validity change
  Disputed --> ReconciliationProposed: frozen claims and evidence set
  ReconciliationProposed --> Selected: current deterministic gate and CAS
  ReconciliationProposed --> Unresolved: evidence insufficient or incomparable
  Selected --> Invalidated: source erased expired or revoked
  Supported --> Unavailable: source inaccessible
  Unresolved --> ReconciliationProposed: new bounded evidence proposal
  Invalidated --> ReconciliationProposed: explicit new evidence set
  Asserted --> Withdrawn: authorized author retraction
```

### 7.3 Failure containment, security, resources and acceptance

Duplicate evidence links deduplicate by immutable identity/digest; a changed body under one ID conflicts. Concurrent reconciliation proposals name the same head: one wins CAS, the other stays reviewable. A crashed verifier resumes from its captured evidence/input and bounded attempt identity; it does not fabricate a passed check. Partition or source outage yields unavailable/unresolved and blocks any requirement for accepted evidence. Expired or erased sources suppress dependent summaries/decisions for new use under L6; historical decision metadata survives only within authorized retention. Cycles/deep provenance or excessive evidence sets refuse admission, rather than recursively walking unbounded content.

Read rights are per source as well as per claim; a shared claim cannot leak private evidence, confidence labels or membership through error details. A valid but inaccessible supporting source is displayed only as an authorized limitation; it is not silently assumed supportive. The proposing agent cannot self-approve when the binding requires independent verification. A low-confidence value never overrides a security floor; an accepted factual claim is still not authority.

Resources: §3.4 plus bounded provenance depth 32 and 1,024 traversed edges per verification; larger manifests require an explicit paged profile with finite total cap. Model-assisted reconciliation, if chosen, uses separately admitted inference/judge budgets; no hidden calls at read time. **Engineered:** AC-D1 defines evidence classes, scope/validity/confidence semantics and deterministic gate. **Fixture-verified:** AC-D2 dependent duplicate sources, contradictory scoped values, stale evidence, confidence drift, forged grouping, self-review, cycles and concurrent accepts. **Live-executed:** AC-D3 two actual independent agents submit conflicting claims; an independent observation settles or explicitly leaves disagreement, using only public ports and a finite model plan. **Public:** AC-D4 publish the full dissent/provenance receipt without an unsupported accuracy claim. C1/round 2; T1/T3/T6/T7 supports, T5 supports explicit uncertainty; T8 unproved.

## 8. W4-E — Reviewed proposals and patch publication

### 8.1 Responsibility, alternatives and standalone adoption

This port owns immutable candidate proposals, conflict review and a bounded protected commit transaction. It does not let a model merge grants, silently resolve code conflicts or mutate a shared workspace by declaring a lease. Proposal records use **append-only storage and CAS acceptance**; the workspace is a **protected external resource**, not a CRDT or an append-only board. W1 §6.2 supplies isolated child candidates and a decided merge precondition. W4 tightens the required publisher capability: `sharedWrites:true` is a declaration, not evidence of enforced isolation.

Alternatives: serial edits in one workspace are simpler but still need actual exclusion at publication; optimistic locks alone cannot block stale open descriptors; generic text/AST merge may be useful to generate a new candidate but proves neither semantic correctness nor authority. Choose immutable isolated candidates plus one protected publisher. No general distributed merge engine or arbitrary multi-file atomicity claim.

```ts
interface PatchCandidate { id: ProposalId; owner: Owner; author: ActorRef;
 base: { target: WorkspaceRef; revision: Revision; tree: Digest };
 head: { isolatedWorkspace: WorkspaceRef; immutableTree: Digest };
 diff: { ref: QualifiedContent; digest: ScopeKeyedDigest; pathsManifest: QualifiedContent };
 testPlan: Digest; tests: TestEvidenceRef[]; provenance: QualifiedEvent[];
 resultTree: Digest; expiresAt: Instant; operation: Operation }
interface TestEvidence { candidateTree: Digest; testPlan: Digest; runner: Digest;
 environment: Digest; inputs: Digest; output: QualifiedContent;
 outcome: 'pass'|'fail'|'unknown'; producer: ActorRef; source: QualifiedEvent }
interface ProtectedWorkspace {
 capabilities(): { isolation: IsolationEvidence; enforcedPublisher: boolean;
   atomicPublication: boolean; idempotentReceiptProbe: boolean; scope: PathScope };
 prepare(candidate: PatchCandidate, conditions: PublicationConditions): Promise<PreparedPatch | Refusal>;
 publish(prepared: PreparedPatch, effect: EffectRef, condition: WriteCondition): Promise<PublicationReceipt | UnknownReceipt>;
 probe(effect: EffectRef, expectedTree: Digest): Promise<PublicationEvidence>;
 stopWriter(writer: WorkspaceWriterRef): Promise<ScopedStopEvidence>;
}
interface ProposalsPort {
 submit(candidate: PatchCandidate): Promise<Outcome<ProposalId>>;
 review(proposals: ProposalId[], expected: Revision, op: Operation): Promise<Outcome<ReviewRef>>;
 accept(proposal: ProposalId, evidence: AcceptanceEvidence, condition: WriteCondition): Promise<Outcome<PublicationReceipt>>;
 reject(proposal: ProposalId, reason: ConflictCode, condition: WriteCondition): Promise<Outcome<ReceiptRef>>;
}
```

A third-party CI/research system adopts ProposalsPort with its existing isolated workspace/publisher and evidence runner; no agents, graph or kernel are necessary. It may use proposal/review records without publication support; `accept` then refuses `publication_unsupported`. The public interface is the same for the reference agent and external adopters; no private direct Git/filesystem fallback.

### 8.2 Isolation, evidence and commit algorithm

1. Bind base target revision/tree and exact permitted path scope before creating a child candidate. Each worker writes only its own enforced sandbox/workspace. Git worktrees alone do not isolate common repository metadata, object stores, hooks, credentials, symlink escapes or host processes: deny child mutation of publisher/common metadata and mediate necessary operations through the workspace service. Secret/ambient files are excluded. Tests run on an immutable candidate snapshot under a separately admitted sandbox/profile.
2. Freeze candidate head/result tree, base, diff/path manifest, schema and test plan. A completed child cannot later mutate the accepted snapshot. Recompute diff at the trusted boundary; reject path traversal, unsafe link targets, oversized changes, out-of-scope paths, unexpected deletes/modes and changed head. Binary changes require explicit supported representation, not textual guessing.
3. Verify independently produced test evidence matches exact candidate tree, test plan/runner/environment/input digests. A proposer-controlled stdout saying pass is untrusted. Changes to tests, runners or acceptance policy require independent trusted checks or explicit principal review; modified tests cannot validate themselves. Passed tests are scoped evidence, not a proof of correctness.
4. Produce an immutable review request naming base/head/diff/tests, conflict set, intended target and current authority requirements. A review answer follows S7's one binding/first valid answer semantics; domain acceptance is not a grant. Eligible independent reviewer requirements are explicit. Any new candidate or changed tests require a new binding and revalidation.
5. The effect gate reserves finite publication/closure resources and records intent. Acquire the **enforced** sole-publisher boundary; ensure stale workers lack all write paths to the target, or stop/fence them with evidence first. Recheck actual target revision/tree including uncommitted/user state, candidate identity, current authority/erasure/fidelity, path scope and budget. An advisory file lock or optimistic lease is insufficient if another process can bypass it. If exclusion/atomicity cannot be established, refuse publication or require a new explicit isolated target; never overwrite user state.
6. Prepare immutable result without mutating the live target. Publish by the adapter's admitted atomic compare-and-swap mechanism (for example a protected immutable repository-ref update, **not a claim of atomic checkout over arbitrary working files**). Include stable effect/publication identity and before/after trees in the receipt. Candidate Git hooks or arbitrary commands never execute inside the privileged publisher. Updating an ordinary multi-file working directory needs an adapter with its own recoverable, exclusive transaction; without it only reviewed export/isolated commit is supported.
7. Record receipt and acceptance by an idempotent continuation keyed to the original effect. Journal and filesystem are not assumed one transaction. Crash after external publication/before settle probes the protected target's receipt and expected tree; known applied settles once, proved not-applied may retry under the same effect/preconditions, and ambiguous or partial state stays held/unknown. No blind reapply, global reset or overwriting unrelated edits.

Typed review conflicts include `stale_base`, `overlapping_paths`, `semantic_conflict`, `test_evidence_stale`, `policy_changed`, `scope_violation`, `publisher_unfenced`, `partial_publication`, `unknown_effect`. A deterministic merge/rebase tool may produce a **new** candidate from explicit inputs; it is a separately governed effect if it executes code and reruns required independent tests before a new acceptance. Disjoint path edits do not imply semantic compatibility. An LLM may suggest resolution, never approve its own conflict away or mutate the frozen candidate in place.

### 8.3 Events, states, failure containment and acceptance

Events: `coord.proposal.submitted/review_requested/review_resolved/rejected`, `coord.patch.prepared/publication_observed/accepted/held`; reference existing effect/authority/accounting facts and encrypted base/head/diff/tests/path manifests. Workers and human editors produce candidates; independent test services and reviewers produce evidence; the protected publisher consumes one currently authorized candidate; workflow/board projections consume the settled accepted receipt. No acceptance event precedes observed applied publication.

```mermaid
stateDiagram-v2
  [*] --> Proposed: immutable candidate
  Proposed --> Reviewing: bounded evidence and conflict set
  Reviewing --> Rejected: evidence or scope fails
  Reviewing --> NeedsRevision: stale base or conflict
  NeedsRevision --> Proposed: new candidate and tests
  Reviewing --> Approved: exact binding accepted
  Approved --> Preparing: current gate and enforced publisher
  Preparing --> NeedsRevision: target changed
  Preparing --> Publishing: immutable result and dispatch marker
  Publishing --> Applied: qualified receipt or probe
  Publishing --> Held: acknowledgement lost or partial target
  Held --> Applied: authoritative applied proof
  Held --> NeedsRevision: proved not applied and new review required
  Applied --> Accepted: durable receipt and acceptance continuation
  Approved --> Rejected: authority revoked before publication
  Accepted --> [*]
  Rejected --> [*]
```

Worker crash preserves its candidate as incomplete; never treats partial files as a patch. Coordinator restart recovers the effect before accepting another candidate for that target. Parent death stops new proposals/publication and leaves prepared/unknown work to the bounded recovery owner. Partitioned/stale publisher cannot cross the actual resource fence. Fencing that cannot be proved yields held/refused, with unaffected agents continuing in isolated workspaces. A candidate conflict does not cancel unrelated tasks unless the controller's explicit recorded policy does so.

Resources are §3.4; one prepared snapshot per admitted proposal, finite test wall/call/CPU/output budget, O(touched paths) diff checks within caps, and one serialized publication per target. Queued candidates cannot consume publisher closure reserve. **Engineered:** AC-E1 declares actual platform isolation/exclusion/atomic publish/probe capabilities and evidence matching. **Fixture-verified:** AC-E2 same-base races, ABA/revision reuse, mutated head/tests, symlink/common-metadata escape, stale writer, revoke-before-publish and crash-before/after publish/settle. **Live-executed:** AC-E3 two real processes plus an unrelated user edit on each claimed workspace adapter; demonstrate exclusion, preserved user state and receipt reconciliation under kill/fault. **Public:** AC-E4 foreign CI publishes only through these ports and documents unsupported ordinary-directory transactions. C1/round 2 for local isolated proposal/publish; remote workspace C2/round 3 with independent qualification. T1/T2/T6/T7 supports; T9 and T10 weaken if enforcement is hidden behind optimistic APIs.

## 9. Concrete traces and cross-primitive failure matrix

### 9.1 Two-agent conflict: preserve disagreement, publish one reviewed result

This is an **engineered trace**, not a live observation. Controller P owns board B@r10 and target tree T0. Workers A and B are distinct W1 children with isolated workspaces, explicit sibling mailbox grants and separately carved budgets. Both are given the same typed task/domain and base snapshot; neither receives P's writer.

| Step | Durable fact and resulting decision |
|---|---|
| 1 | A claims “retry twice is sufficient” with source E1; B claims “retry twice loses a terminal response” with independent fixture E2. Both immutable claims share the same qualified proposition, remain visible as disputed, and cannot overwrite the board conclusion. |
| 2 | A's proposed patch PA and B's PB both bind T0, their own heads/diffs and independent test evidence. A broadcasts a summary to P and B using a two-recipient manifest. P adopts; B disconnects. Broadcast receipt is partial, not complete; PA's evidence does not become stronger by repetition. |
| 3 | P's deterministic rule accepts E2 for the defined scenario and records reconciliation R1 with A's dissent. This decision authorizes no publication. PA is rejected for failed required evidence; PB reaches exact-bound review. |
| 4 | A previously submitted a board delta at r10; B submits another at r10. One authorized acceptance commits r11. The other receives stale_base and a review ref; no silent last-writer overwrite. A new synthesis proposal names r11 and R1. |
| 5 | An unrelated human edit changes target T0→T1 before PB publication. The protected publisher compares actual target, rejects stale_base, and preserves the human edit. Earlier positive review remains historical; it is not permission for T1. |
| 6 | B produces PB2 from T1, with a new head/diff/test binding. Current eligible review and publisher fence pass; the gate publishes T2 and records the original effect receipt. A delayed stale process cannot write the target. |
| 7 | P crashes after publication but before acceptance append. Recovery probes the same publication ID, sees T2 applied, commits one acceptance continuation and folds canonical child usage once. No rerun/reapply. The broadcast's second leg later expires without undoing P's earlier adoption. |

The conflict is contained to the named claim, board revision and target. Neither sibling gains grant/approval authority by messaging. If the publisher cannot prove exclusion, step 6 refuses and the patches remain reviewable artifacts.

### 9.2 Remote failure: cancel acknowledgement leaves unknown work held

This is an **engineered trace**, not a peer test. P qualifies remote host R for an exact profile, derives a child-bound authority ceiling, reserves a finite T3 carve and obtains recipient-bound disclosure permission. Binding D fixes parent/root/child/spawn effect, definition/input, remote identity/route, wire 1.0, profile, expiry, attendance=false, depth=0, concurrency permit and recovery principal.

| Step | Durable fact and resulting decision |
|---|---|
| 1 | P commits D and local dispatch intent before sending. R admits D once, starts its bound child, assigns server task Q, and persists operation→D→Q. The first response is lost. P records unknown admission and retains full reservation. |
| 2 | P asks R's qualified receipt port for the same operation/binding. It receives Q and reattaches. Without that capability P would remain held and would not resend a start—even with the same A2A messageId, because base A2A deduplication is optional. |
| 3 | A task stream reports WORKING and artifact chunk 1. Partition follows. Local assembly is incomplete. Reconnect begins with a current Task snapshot; P starts a new assembly generation, never blindly appends an indistinguishable repeated chunk. |
| 4 | Parent authority is revoked. Local broker immediately denies further disclosure/dispatch; cancel is requested. R responds with CANCELED, but no qualified compute-stop receipt is available. Record peer terminal=reported, compute=unknown, external effects=unknown, accounting=held. No green stopped status, slot reuse or refund. |
| 5 | P process dies. Restricted recovery principal takes over the fenced control stream, retaining original expiry/operation/account and only stop/probe/settlement powers. It cannot spawn a replacement or reacquire broader authority. |
| 6 | Later R supplies scoped stop proof and a canonical usage receipt. Fold unique charge identities once; release only proven unused balance. If an external write remains unknown, retain that effect/hold with explicit next evidence. Logical task closure transfers the unresolved record rather than losing it. |
| 7 | An old stream/card/message arrives after restore or expiry. Current store/peer/authority generations fail; historical binding remains readable only with current rights. Remote copies already disclosed remain recorded residuals after local scope erasure. |

### 9.3 Exhaustive failure containment summary

| Failure | Containment and recovery owner |
|---|---|
| Stale revisions / concurrent proposals | Owner CAS accepts one exact candidate; loser receives typed conflict and new-revision workflow. Claims/diffs survive as immutable evidence. |
| Duplicate delivery / ambiguous append | Same operation/binding and receipt probe; no new child/effect ID. Deduplicated adoption does not imply exactly-once external action. |
| Partial broadcast / expiry | Frozen finite recipients; one receipt each; no global success on partial outcome; no new adoption after authoritative expiry. Sender/recipient quotas contain amplification. |
| Worker crash | Reconcile recorded child/effect and candidate snapshot; fence old compute before effect-capable replacement; controller owns decision, T3 owns holds. |
| Parent death / parent terminal | Existing bounded child authority only until original bounds; cancel/revoke and transfer restricted reconciliation before closure. No new work through a dead parent. |
| Partition | Home CAS owner unavailable means no mutation; current authority unavailable means no dispatch/disclosure; remote prior actions stay unknown. Read replicas never authorize writes. |
| Coordinator restart | Acquire new writer fence, fold committed journal/receipts, recover effects before new publication, then resume bounded work from original identities/deadlines. |
| Malicious content / proposal / claim | Schema/size/provenance/recipient gates; content remains untrusted; no credentials, ambient permissions, arbitrary reducers or implicit message execution. |
| Revocation / erasure / eligibility drift | Immutable old facts remain; new actions fail current generation checks; controlled queues purge; remote copies/unknown work retain explicit residuals. |
| Budget/storage/receipt capacity exhaustion | Stop new admissions, use protected closure capacity, keep uncertainty held, refuse when finite retention capacity fills. No dropped receipt that re-enables spend. |
| Unfenced shared filesystem | No publication promise; isolate candidate and refuse commit until actual exclusion/protected atomic target capability exists. Advisory leases never justify overwrite. |

## 10. Acceptance ladder, integration gates and theses

All primitives specify engineered → fixture-verified → live-executed → public criteria above. This unit supplies **engineered design only**. Mechanical note checks are local measurements of documentation hygiene, not fixture verification of a nonexistent product. X4 must schedule finite manifests and preserve N≥5 for any timing claim, with warmups separate; live model/provider legs need their then-current authorization. All paid/remote legs remain unexecuted.

| Primitive | Minimal dependencies and release gate | Placement |
|---|---|---|
| Board | scoped journal CAS/fence, current authority, encrypted content, finite meter; independent stale-writer fixture | C1 / round 2 |
| Mailbox | same plus recipient adoption transaction/continuation; partial-broadcast and expiry fixture | C1 / round 2 |
| Task | same plus public W1 Spawner/effects and T3 once-only transfer; owner/recovery and current-policy gates | C1 / round 2 |
| Claims | same plus bounded provenance/evidence validator; independent/conflicting-source fixture | C1 / round 2 |
| Patch | same plus actual isolated workspace/protected publisher and independent test evidence | C1 / round 2; unsupported platform refuses |
| Ordinary A2A facade | accepted H2 public Engine profile and exact wire fixtures | C2 / round 3; optional |
| Qualified remote parent | distinct public extension/admission/receipt/stop/accounting/identity/disclosure capability; independent peer evidence per required grade | C2 / round 3; default disabled |

X1 owns canonical action/event/type registration and current-auth transaction seams; X3 owns cross-part contract convergence, protected publisher capability and parent/recovery semantics; X4 owns execution and tier sizing; X5 owns remaining standards/SDK deltas; O1 carries these gates into synthesis. No accepted unit is assigned new work. Product/UI clients use the public ports and display typed partial/unknown/refused states; backend implementation is not smuggled into user flows.

| Thesis | W4 judgment and practical limit |
|---|---|
| T1 one ledger | **Supports:** immutable coordination receipts refer to ordinary runs/effects and one logical journal; no second task execution ledger. Requires X1/X3 control-stream convergence. |
| T2 enforced safety | **Supports:** current barriers, bounded delegation and protected publication; **weakens** any claim based only on advisory lease or peer acknowledgement. |
| T3 harness factor | **Supports:** actor/profile/evidence provenance and declared fidelity allow comparison without treating consensus as truth; no comparative result measured. |
| T4 hosted participants | **Supports** typed external/child integration; **weakens** equivalence of opaque remote tasks with native children or host stop. |
| T5 profiles/debt | **Supports:** finite named profiles, uncertainty and per-rule residuals remain visible and cannot silently widen. |
| T6 verification runtime | **Supports:** exact candidate/evidence/current-policy gates and durable dissent; no test pass proves complete correctness. |
| T7 library of parts | **Supports:** five separate public adopters, no required kernel/UI/A2A SDK. Still unproved in external use. |
| T8 integration moat | **Supports** a testable conjunction design; live/public integration advantage remains unverified. |
| T9 TS-first | **Supports** typed protocol/control seams; **weakens** a pure TypeScript-only physical fencing claim without platform adapters. |
| T10 small live core | **Supports:** C0 emits no W4 runtime and all optional coordination is staged; **weakens** any round-2 plan that bundles unqualified federation. |

No thesis is refuted solely by this design. Unsupported fidelity and runtime claims remain limitations, not invented evidence.

## 11. Routed findings, obligations and accepted-note questions

The dispatch listed no routed finding/obligation rows. `node docs/planning/tools/coordinator/rows.mjs W4` was refreshed at source reading and again at closure; the resulting empty categories are recorded in `W4_artifacts/source-and-delta-readout.md`. There is therefore no inherited claim to supersede and no observation to mark satisfied. All new execution obligations below remain **open**; design completeness is not an observation.

| Incoming item | Disposition and resolution anchor |
|---|---|
| Routed open/defer findings naming W4 | None at dispatch/readout; no terminal disposition invented. |
| Open obligations owned/shared/landing/blocking W4 | None at dispatch/readout; no satisfaction claimed. |
| W1 Open question 13: sibling messaging, shared boards and signals | Design answered in §§4–5: explicit bounded ports, sibling authority and receipts; W1 parent-only baseline remains default until these optional features are admitted. New public schema/runtime gates stay open in FND-W4-002 and OBS-W4-001. |
| H2 §4.2 remote-spawn exclusion and §5 optional facade | Preserved in §§1/6.4/10. Qualified remote parentage is a separate disabled C2 contract; FND-W4-001 and OBS-W4-003 remain open. |
| Standards start-of-W4 recheck | A2A release unchanged; current metadata and new documentation-only commits inspected, no re-pin. Other changed standards/SDK observations are explicitly routed to X5 in FND-W4-008; detailed changelogs outside W4 were not examined. |

## Question coverage

| # | Unit question / deliverable / acceptance (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Shared-state ownership, merge/conflict resolution, belief reconciliation and failure containment | §§3–9; F3–F9 | answered |
| Q2 | A2A and agent-team pattern interoperation | F1–F2; §§5–6.4/9.2/10 | answered as design and primary-source profile; runtime not claimed |
| D1 | Design note with coordination primitives | five standalone ports §§4–8 | answered |
| AC1 | Each primitive has a failure-containment rule | §§4.3/5.3/6.3/7.3/8.3 and §9.3 | answered |
| OL-010 | Complex multi-agent orchestration | owner/claim/message/proposal parts; W1/W2 reuse; §9 traces | answered |
| OL-100 | A2A interoperation | exact pinned semantics and separately qualified remote contract §6.4 | answered; OBS-W4-003 remains open for execution |
| Depth | Boundary, alternatives, TypeScript pseudo-interfaces and standalone adopter per part | §§4.1/5.1/6.1/7.1/8.1 | answered |
| State | Data/events, Mermaid, producers and consumers per part | §§4.2/5.2–5.3/6.2/7.2/8.2–8.3 | answered |
| Authority | Owner/revision/CAS, immutable binding and current eligibility; no credential/ambient authority | §3 and every primitive | answered |
| Failure | Stale/concurrent/duplicate/partial/expiry/crash/partition/restart | §§4–9, explicit summary §9.3 | answered |
| Workspace | Actual isolation/fence/lock capability and base/head/diff/test publication | §8; trace §9.1 | answered; physical evidence still open |
| Privacy | Private/shared memory, first-write encryption, scoped disclosure and remote residual copies | §§3.3/5.3/6.4/7.3 | answered; deployment execution still open |
| Delegation | Parent/domain/expiry/attendance/depth/concurrency/carve/child accounting and remote limits | §§6.1–6.5/9.2 | answered |
| Fidelity | H/P/O/none separate from native emission; cancellation acknowledgement separate from stop | §§6.4/9.2 | answered |
| Acceptance | Engineered/fixture/live/public, finite resources, tiers/rounds and theses | every part and §10 | answered; design layer only |
| Routing | Every provided row and accepted question dispositioned; unexecuted evidence kept open | §11 and Proposed register entries | answered |
| Standards | Scheduled recheck plus delta dispositions | source readout; §11; FND-W4-008 | partial outside W4 scope, explicitly deferred to X5 |

## What I did not examine

- **No implementation, unit fixtures, stores under fault, workspace kill tests, actual agent tasks or live A2A peer:** prohibited by source-only dispatch; observation obligations OBS-W4-001–003, owned by X4 with X1/X3 schema/conformance prerequisites. No fixture/live/public acceptance is claimed.
- **No A2A SDK runtime or package artifact compatibility:** no installs authorized; deferred to X3/X4 exact-profile selection and OBS-W4-003. Package latest-version metadata is not support evidence.
- **No A2A 0.3 shim, push callbacks, arbitrary file-URL fetch or other wire binding parity:** out of initial profile; X3 may propose a separate bounded capability/fixture gate, O1 retains unsupported behavior until then. No silent fallback.
- **No unreleased A2A main semantics adopted:** release pin remains v1.0.1. Compared metadata and read current release body; X5 owns broader upcoming-spec delta review. No new code/spec pin proposed.
- **Changed ACP, MCP SDK and OTel changelogs/protocol implications not read:** deferred to X5 by FND-W4-008; observed metadata only, not no-impact claims. Other unchanged probe rows are recorded as unchanged, not freshly re-audited specifications.
- **Agent-team products beyond the one official Claude Code documentation page:** out of scope for a fresh multi-product audit. F2 is docs-only; no closed-source snapshot, leaked source or internal implementation examined. Mastra-style signals are addressed as the generic ephemeral-signal alternative, without a new Mastra behavior claim.
- **CRDT libraries, general distributed consensus and offline multi-master editing:** out of initial C1 profile; board/commit authority is single-home CAS. X3 may add a proved type-specific algebra later; arbitrary files/grants remain nonmergeable.
- **Natural-language semantic equivalence, confidence calibration and superior multi-agent answer quality:** no accuracy claim; O1 must retain asserted/uncalibrated/unresolved labels. Any later empirical quality claim requires an independently authorized evaluation plan through X4.
- **Cross-principal federation, cross-store atomic transfer and remote key/erasure proof:** ordinary external-task relation remains separate from W1 parentage; X1/X3 contract convergence and OBS-W4-003; remote copies retain L6 residuals. No legal-compliance claim.
- **W3's concurrent draft and fleet internals:** deliberately not used as accepted evidence; X1/X3 integrate only after separate acceptance. W4 supplies bounded public coordination contracts, not an assumed fleet scheduler.
- **Performance, capacity calibration, real tariffs or stop-latency distributions:** out of source-only work; X4 acceptance manifests must measure any future claim. §3.4 limits are engineering candidates, not observed optima. No timing or cost-per-message estimate inferred from older notes.

## Open questions

1. **X1/X3:** Converge the exact coordination action/type/event registry, authority-epoch CAS boundary, receipt/adoption continuation and surviving control-stream identity with existing contracts. Until each capability exists, its mutating feature refuses; FND-W4-002/003/009.
2. **X3/X4:** Which local protected workspace adapters can prove isolation, exclusive publication and receipt recovery on each claimed platform? No ordinary-directory atomicity or advisory-lock fallback; FND-W4-006 and OBS-W4-002.
3. **X1/X3/X4:** Register and qualify the separate remote-delegation extension, same-principal federation binding, receipt lookup, stop/accounting proof and exact A2A profile/SDK. Ordinary facade remains separate; FND-W4-001/004 and OBS-W4-003.
4. **X5:** Read and disposition the seven changed metadata rows in the scheduled standards readout, especially non-W4 changelogs and the pinned A2A textual inconsistencies. No feature is widened by latest-version metadata; FND-W4-008.
5. **X4/O1:** Size these optional C1/C2 parts and execute finite manifests before publishing interoperation, physical enforcement, quality or performance claims. No operator decision is required to keep the proposed features gated; existing Q-20/Q-21/Q-41/Q-48 constraints stand.

## Spec requirements emitted

All requirements are proposals within W4's allocation; synthesis may adopt/refine them without treating this note as runtime evidence.

- REQ-ORC-400 — Provide independently adoptable board, mailbox, task, claim and proposal ports through typed public contracts without a mandatory kernel or UI. · engineered → public · C1 · F3–F7
- REQ-ORC-401 — Qualify every coordination identity by deployment/tenant/store and immutable owner/controller, with current authorized lookup. · engineered → fixture-verified · C1 · F3/F8
- REQ-ORC-402 — Commit owner-scoped coordination mutations, revisions and operation receipts through one fenced atomic CAS journal boundary. · engineered → live-executed · C1 · F3
- REQ-ORC-403 — Separate immutable request/evidence bindings from current authority, scope, expiry, fidelity and resource eligibility at every mutation and external handoff. · engineered → live-executed · C1 · F5/F8
- REQ-ORC-404 — Reuse same operation identities and compare canonical request digests on retry, retaining receipt/tombstone protection through the declared replay horizon and unknown holds. · fixture-verified · C1 · F3/F4/F9
- REQ-ORC-405 — Record ordering only within a named stream and causal links across streams, preserving W2 fixed-frontier result adoption. · fixture-verified · C1 · F3/F4
- REQ-ORC-406 — Encrypt every captured coordination payload and durable queue from first write, with separate custody, controlled-key destruction/zeroization and source-copy provenance. · live-executed · C1 · F8
- REQ-ORC-407 — Require current recipient read/disclosure authority and explicit remote plaintext export decisions, reporting remote residual copies and revocation boundaries. · fixture-verified → live-executed · C1 locally/C2 remotely · F8
- REQ-ORC-408 — Admit finite object, byte, queue, attempt, time and closure capacities before starting coordination work and refuse unsupported bounds. · fixture-verified · C1 · F9
- REQ-ORC-409 — Serialize board commits on exact base and cell preconditions, retaining conflicting proposals instead of silently overwriting accepted state. · fixture-verified → live-executed · C1 · F3
- REQ-ORC-410 — Require an explicitly proved algebra before treating any state type as mergeable, and never merge arbitrary code/files/authority by CRDT or model consensus. · engineered → fixture-verified · C1 · F3/F6/F7
- REQ-ORC-411 — Keep mailbox enqueue, transport handoff, durable adoption and effect execution distinct, with stable per-recipient deduplication. · fixture-verified → live-executed · C1 · F4
- REQ-ORC-412 — Freeze bounded broadcast recipient manifests and report each partial/expired/unknown outcome without implying atomic delivery. · fixture-verified · C1 · F4
- REQ-ORC-413 — Enforce original message expiry and current recipient generation at adoption, bound retries and refuse implicit wake/resurrection or authority-bearing messages. · fixture-verified · C1 · F4/F5
- REQ-ORC-414 — Bind task assignments and claims by CAS and route all native parent-linked execution through W1's governed Spawner. · fixture-verified → live-executed · C1 · F5
- REQ-ORC-415 — Include explicit parent/root/task/domain/definition/input/authority/funding/expiry/attendance/depth/spawn/concurrency fields in delegated contracts. · engineered → fixture-verified · C1 · F5
- REQ-ORC-416 — Transfer pre-reservations once, account original child charge identities once, and retain all uncertain usage/slot holds until qualified reconciliation. · fixture-verified → live-executed · C1 · F5/F9
- REQ-ORC-417 — Never reassign effect-capable work solely because a claim/lease expired; require old compute fencing and class-specific effect reconciliation. · live-executed · C1 · F5/F7/F9
- REQ-ORC-418 — Validate and explicitly adopt child results, preserving failures, unknown effects, untrusted content and schema evidence. · fixture-verified · C1 · F5/F6
- REQ-ORC-419 — Keep ordinary A2A facade discovery/authentication separate from the separately qualified remote-parent contract. · engineered → live-executed · C2 · F1/F5
- REQ-ORC-420 — Negotiate exact A2A major.minor semantics, default to wire 1.0, refuse missing/legacy 0.3 without an explicit profile and never silently downgrade after effects. · fixture-verified → live-executed · C2 · F1
- REQ-ORC-421 — Map A2A task/message/context/artifact identifiers to scoped durable local operation/run/effect identities without inferring parent or grant authority. · fixture-verified · C2 · F1/F5
- REQ-ORC-422 — Require qualified remote admission lookup/deduplication before safe retry of an unknown start; otherwise retain unknown and do not create another task. · fixture-verified → live-executed · C2 · F1/F9
- REQ-ORC-423 — Reconcile A2A reconnect snapshots and incomplete artifact assemblies without inventing durable cursor replay or blindly reappending ambiguous chunks. · fixture-verified → live-executed · C2 · F1/F4
- REQ-ORC-424 — Treat cancel acknowledgement, reported terminal state, observed compute stop, external effect settlement and accounting closure as separate evidence. · live-executed · C1/C2 · F1/F5/F9
- REQ-ORC-425 — Record H/P/O/none enforcement per rule and native-emitter coverage separately, denying dependent actions when current evidence loses eligibility. · fixture-verified → live-executed · C1/C2 · F5
- REQ-ORC-426 — Preserve provenance-bearing claims, confidence type, applicability/validity and dissent, without counting dependent reports as independent evidence. · fixture-verified · C1 · F6
- REQ-ORC-427 — Accept a reconciliation only against a frozen bounded claim/evidence set under a deterministic current-authority gate, retaining unresolved and needs-observation outcomes. · fixture-verified → live-executed · C1 · F6
- REQ-ORC-428 — Suppress new use of erased/expired/revoked evidence and derived summaries while retaining authorized historical decision provenance. · fixture-verified → live-executed · C1 · F6/F8
- REQ-ORC-429 — Bind patch review to exact base/head/diff/path/test/runner/environment/result-tree evidence and require new review/evidence after a rebase or changed candidate. · fixture-verified · C1 · F7
- REQ-ORC-430 — Publish only through an enforced isolated workspace and protected current-authority CAS mechanism that stale processes cannot bypass. · live-executed · C1 · F3/F7
- REQ-ORC-431 — Detect stale, textual, semantic, authority and evidence conflicts as typed review requests, never automatic overwrite or model-approved merge. · fixture-verified → live-executed · C1 · F6/F7
- REQ-ORC-432 — Reconcile crash-after-publication through the original effect receipt/probe, preserving unrelated edits and retaining partial/unknown outcomes without blind reapply. · live-executed · C1 · F7/F9
- REQ-ORC-433 — Preserve bounded recovery obligations across parent death and coordinator restart using a pre-admitted restricted recovery owner/control stream without post-terminal appends or renewed work authority. · fixture-verified → live-executed · C1/C2 · F9
- REQ-ORC-434 — Refuse unsupported remote callbacks, credential-in-message exchange, arbitrary URL fetching and unqualified extension authority. · fixture-verified · C2 · F1/F8
- REQ-ORC-435 — Publish each coordination guarantee only at its attained acceptance layer and exact tested profile, keeping C0 independent of W4 runtime. · public · C1/C2 · F1–F9

## Proposed register entries

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-W4-001,https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/docs/specification.md,A2A pinned normative operation and binding text,A2A Project,2026-11-01T21:03:24Z,a2aproject/A2A@3303592588e388e62e0f69f701af531d2f4e3991,specification,Exact selected sections read; source-only; no SDK or peer execution; generic and binding text inconsistencies retained
SRC-W4-002,https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/specification/a2a.proto,A2A pinned task message artifact and discovery schema,A2A Project,2026-11-01T21:03:25Z,a2aproject/A2A@3303592588e388e62e0f69f701af531d2f4e3991,specification,Exact selected schema ranges read; no generated SDK compatibility claim
SRC-W4-003,https://code.claude.com/docs/en/agent-teams,Claude Code official agent-team documentation,Anthropic,2026-11-01T21:04:11Z,unversioned page read 2026-11-01,official-docs,Docs-only task claiming mailbox permission and limitation sections; no runtime or source audit
SRC-W4-004,docs/design/W4_artifacts/source-and-delta-readout.md,W4 source and scheduled standards delta readout,W4 worker,2026-11-01T22:29:19Z,A2 baseline compared with dated readout,local-measurement,Artifact created at retrieved_at; standards probe ran 2026-11-01T21:03:17Z to readout by 21:04:05Z; non-W4 changelogs deferred; no SDK support inferred
SRC-W4-005,docs/design/W1_subagents.md,Accepted child ownership attendance and carve contracts,Heniochos,2026-11-01T21:03:17Z,accepted note at W4 dispatch,derivation,Selected anchors read; no underlying harness re-audit
SRC-W4-006,docs/design/W2_workflows_graphs.md,Accepted fixed-frontier and bidirectional invocation contracts,Heniochos,2026-11-01T21:04:11Z,accepted note at W4 dispatch,derivation,Selected anchors read; no new workflow runtime claim
SRC-W4-007,docs/design/H2_being_hosted.md,Accepted facade and explicit remote-spawn exclusion,Heniochos,2026-11-01T21:03:17Z,accepted note at W4 dispatch,derivation,Sections4.2 and5 plus F7-F8 read; no facade runtime claim
SRC-W4-008,docs/design/L6_identity_auth.md,Accepted scoped identity disclosure and custody contracts,Heniochos,2026-11-01T21:04:05Z,accepted note at W4 dispatch,derivation,Sections3 and5.1 and6.3-6.5 read; no legal or custody execution claim
SRC-W4-009,docs/design/S7_approvals_policy.md,Accepted immutable approval binding and current eligibility contracts,Heniochos,2026-11-01T21:04:05Z,accepted note at W4 dispatch,derivation,Sections4.2-4.5 and5.4 read; no new approval flow execution
SRC-W4-010,docs/design/T3_accounting_budgets.md,Accepted dimension accounting holds and bounded closure contracts,Heniochos,2026-11-01T22:28:27Z,accepted note at W4 dispatch,derivation,Selected dimension transfer and closure anchors read; no cost benchmark
SRC-W4-011,docs/design/H3_participant_governance.md,Accepted per-rule fidelity and actual stop reconciliation contracts,Heniochos,2026-11-01T21:04:05Z,accepted note at W4 dispatch,derivation,Sections3.2-3.4 and4 read; no hosted-participant equivalence claim
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-W4-001,W4,high,A2A facade and authentication do not establish a bounded parent-child delegation contract,open,Separate exact-profile remote contract designed; schema and independent peer evidence still required,X1 remote-delegation schemas; X3 contract qualification; X4 execution; O1 tier gate,docs/design/W4_multi_agent_coordination.md F1 and sections6.4-6.5
FND-W4-002,W4,high,Coordination state requires qualified owners fenced CAS receipts and current eligibility separate from immutable binding,open,Board and common transaction contracts designed; public registry and cross-part atomic capabilities remain to converge,X1 action event and receipt schemas; X3 transaction convergence; X4 local conformance,docs/design/W4_multi_agent_coordination.md F3 and sections3-4
FND-W4-003,W4,high,Messages need bounded recipient manifests expiry and distinct handoff adoption and execution receipts,open,Local mailbox design complete; atomic adoption continuation and delivery fault evidence remain open,X1 mailbox receipt schemas; X3 adoption transaction; X4 execution,docs/design/W4_multi_agent_coordination.md F4 and section5
FND-W4-004,W4,high,Delegation must preserve parent authority and once-only funding while retaining uncertain compute and effects after cancellation,open,Task contract and per-rule fidelity designed; current-policy stop and accounting evidence remain unexecuted,X1 task and recovery bindings; X3 current eligibility convergence; X4 execution,docs/design/W4_multi_agent_coordination.md F5 and sections6 and9.2
FND-W4-005,W4,medium,Competing beliefs require provenance confidence validity dissent and deterministic evidence acceptance rather than majority truth,open,Claim graph and acceptance semantics designed; schemas and independent conformance remain pending,X1 claim and evidence schemas; X3 deterministic acceptance contract; X4 fixtures; O1 claim limits,docs/design/W4_multi_agent_coordination.md F6 and section7
FND-W4-006,W4,high,Patch acceptance requires actual writer exclusion protected publication and exact base head diff test evidence,open,Protected workspace design and conflict trace complete; platform capability and crash evidence remain unexecuted,X3 workspace publication capability; X4 live adapter verification; X1 receipt schemas,docs/design/W4_multi_agent_coordination.md F7 and sections8 and9.1
FND-W4-007,W4,high,Shared coordination content and remote handoff remain governed encrypted copies with explicit recipient and erasure residuals,open,First-write and current disclosure barriers applied to every primitive; deployment evidence remains pending,X1 content and coordination schemas; X3 custody convergence; X4 deployment evidence; O1 residual wording,docs/design/W4_multi_agent_coordination.md F8 and section3.3
FND-W4-008,W4,medium,Scheduled W4 standards recheck observed seven metadata deltas and exact-pin A2A timing or interruption wording differences requiring scoped disposition,open,A2A release unchanged and three latest documentation-only commits do not change chosen pin; non-W4 changelogs and exact binding fixtures remain unexamined,X5 standards and SDK delta review; X1 exact A2A mapping; X3 profile qualification; X4 fixtures; O1 version declaration,docs/design/W4_artifacts/source-and-delta-readout.md and docs/design/W4_multi_agent_coordination.md section6.4
FND-W4-009,W4,high,Finite recovery needs reserved closure and a surviving restricted owner without post-terminal appends or renewed authority,open,Common recovery and per-primitive holds designed; existing control-stream seam and fault evidence remain to converge,X1 recovery control-stream schemas; X3 lifecycle integration; X4 fault execution,docs/design/W4_multi_agent_coordination.md F9 and sections3.1 and3.4 and9.3
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-W4-001,Do all five local public coordination ports preserve bounded ownership receipts authority custody and recovery under adversarial concurrency?,X4 with X1/X3 contract prerequisites,Build round2 before C1 coordination claims,Independent fixtures and actual two-process supported-store runs covering all AC-A through AC-E local cases including current revoke and erasure barriers partial broadcast duplicate adoption parent death fixed-frontier adoption and once-only accounting; finite manifests and preserved raw receipts; no quality or timing claim without its own evidence,REQ-ORC-400 through REQ-ORC-418 and REQ-ORC-425 through REQ-ORC-428 and REQ-ORC-433 at claimed runtime layers,docs/design/W4_multi_agent_coordination.md sections3-10; X4 execution manifest and X1/X3 schema convergence,open
OBS-W4-002,Can each claimed workspace adapter enforce isolation and protected publication against stale writers and preserve unrelated edits?,X4 with X3 capability qualification,Build round2 before patch publication is enabled,Actual independent stale process and unrelated user edit on each claimed adapter; exact base head diff test runner and environment receipts; kill before and after publication and settlement; prove real exclusion atomic target scope and idempotent receipt probe; retain refusal for unsupported ordinary-directory transaction,REQ-ORC-429 through REQ-ORC-432 live and public acceptance,docs/design/W4_multi_agent_coordination.md section8 and trace9.1; X3 adapter admission; X4 live conformance,open
OBS-W4-003,Does an independent pinned A2A1.0 peer satisfy the separately qualified remote-parent contract and exact facade profile?,X4 with X1/X3 profile prerequisites and X5 pins,Build round3 before C2 remote-parent or interoperation claims,Independent real peer with exact SDK executable transport and extension bindings; lost initial start reply operation lookup duplicate start and message tests; partition restart terminal not-found incomplete artifact and cancel-ack races; actual scoped stop effect and canonical usage evidence; current revoke and recipient disclosure negatives; unsupported profiles refused; finite authorized execution manifest,REQ-ORC-419 through REQ-ORC-425 and REQ-ORC-434 plus OL-100 runtime claims,docs/design/W4_multi_agent_coordination.md sections6.4-6.5 and9.2; X1/X3 qualified contract; X4 execution; X5 pin verification,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
W4,paid_execution,0,USD,actual,No paid experimental provider or peer execution; native worker inference separately unmeasured; STOP-PAID respected,2026-11-01T22:29:57Z
W4,native_worker_inference,,USD,not-measured,Native worker inference usage or billing not exposed to this unit,2026-11-01T22:29:57Z
W4,elapsed_minutes,,minutes,not-measured,Observed inactivity/wall-clock gap of undiagnosed cause prevents reliable active-duration accounting; source and work heartbeats retained in W4 WIP,2026-11-01T22:29:57Z
```
