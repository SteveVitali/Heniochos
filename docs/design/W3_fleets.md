# W3 — Fleets, immutable work and tracker reconciliation

**Stream:** W · **Kind:** design  
**Researched:** 2026-11-01  
**Author:** fresh W3 worker, GPT-6 Astra / xhigh  
**Ledger rows covered:** W3  
**Allocated REQ range:** REQ-ORC-300 … REQ-ORC-399  
**Pins:** `openai/symphony@be10a1b79df723d6d7612b5651c8522704dafb2e`, clone `/Users/stevenvitali/heniochos-audits/openai__symphony`; GitHub official documentation fetched 2026-11-01T20:59:55Z; accepted Heniochos contracts listed in §1.  
**Confidence overall:** high in the proposed safety/identity boundaries; medium in integration feasibility; no fleet runtime, tracker mutation, hosted participant or paid execution was performed.

## 0. Decision and scope

Propose an optional public `fleet` part that turns an admitted work-item observation into a bounded immutable snapshot, an isolated workspace, one finite root run, a verified candidate and a proposed PR. Its controller is deterministic; the participant produces candidate content inside that envelope. Tracker status expresses external intent. The ledger owns accepted revisions, operation identities, execution, retry history, authority decisions, resource holds and reconciliation. A tracker comment, label, document named `WORKFLOW.md`, model output or PR check cannot mint authority.

The initial C1 recipe is **explicit local items plus GitHub Issues through bounded polling, one local controller and local isolated workspaces**, composed with the native participant or an individually admitted H1/H3 participant. GitHub publication is a separately granted optional effect. C1 does not depend on a generic webhook server or the full recurring scheduler. C2 adds R5-backed webhook ingress, recurring reconciliation placement, additional tracker profiles such as Linear, remote workspaces and coordinated multiple controller placements. This is a tier proposal for X4, not implemented capability. Nothing here adds a cloud-agent account, downloads a harness or authorizes provider spend.

Four owned parts are specified below: W3-A sources/snapshots (§3); W3-B admission/queues/windows (§4); W3-C workspace/participant/candidate lifecycle (§5); W3-D external publication/reconciliation (§6). All TypeScript sketches are contracts, not product code. New control-stream transactions and window gates are explicitly pending X1/X3 convergence; absence refuses the associated guarantee.

## 1. Evidence boundary and source readout

Read window for pinned and accepted-note reads: **2026-11-01T20:58:09Z–2026-11-01T21:00:35Z**, bounded by actual `date -u` heartbeats in `docs/planning/work/W3/progress.md`. The research uses accepted notes as design contracts, not proof that Heniochos already runs. It does not republish their source claims as a fresh multi-project audit.

| Contract read | Boundary retained here |
|---|---|
| `docs/design/W1_subagents.md` §§3, 5–8 | Ordinary run identity; explicit derivation/carves; child cannot outlive parent; root-first recovery and bottom-up cancellation |
| `docs/design/R5_scheduling_triggers.md` §§2.3–2.6, 3.2–3.5, 4.2, 5.1–5.4 | Admitted ingress, durable source/occurrence/operation identities, periodic completeness, current fences, finite principal-scoped mandates and account continuity |
| `docs/research/P8_meta_harnesses.md` F3–F6, F14–F19, F35–F40, §6.4 and examination exclusions | Comparator findings and their limits; Symphony recipe question; Helix positioning-only/Q-34; OpenHands automation and cloud products remain leads |
| `docs/design/R3_effect_transaction_model.md` §§3.3, 4.2–4.6, 5.2–5.7, 6.2; `docs/design/R4_recovery_fork_replay.md` §§3.3–3.7, 3.13–3.14 | Intent/marker/result, stable effect key, probe limitations, actual compute stop, immutable plan and root-first recovery |
| `docs/design/S7_approvals_policy.md` §§4.2–4.5, 5.4–5.5 | Binding/current authority; unattended deny; unknown outcomes preserve holds; approval is distinct from domain input |
| `docs/design/L6_identity_auth.md` §§3, 6.2, 6.4–6.5 | Deployment/tenant/store-qualified identity; receipt reauthorization; first-write custody and scoped erasure/copy residuals |
| `docs/design/T3_accounting_budgets.md` §§3–5 | Exact quantities; once-only funding graph; canonical cursors; unknown holds; independent broker gates and finite concurrent exposure |
| `docs/design/H3_participant_governance.md` §§3.2–3.6, 4.1–4.4 | Scope-specific evidence grades, exact launch binding, all descendants in box, stop/effect/accounting distinctions |
| `docs/design/U4_server_api.md` trigger mapping and open question 11, REQ-DX-202/203 | Public start/control transport; definition tag resolves to a digest before fleet enablement |

Standing directions: DECISIONS Q-6/Q-47 release floor and reviewed security exception; Q-20 standalone parts; Q-21 public product seams/declared hosting fidelity; Q-34/Q-35 no copying or close paraphrase from restricted/copyleft sources; Q-41 sandbox on/fail-closed; Q-48 captured content encrypted from first write; Q-52/Q-53 execution mode. Meta-plan §8 supplies per-part depth. No dependencies were selected or installed.

### F1 — The current Symphony specification still leaves persistence and runner generality outside its core recipe

**Claim:** At the independently resolved current pin, Symphony remains Draft v1, specifies Codex app-server integration, and describes restart without restored retry timers or running sessions, with persistence still a TODO.
**Status:** VERIFIED (specification state only)
**Evidence class:** specification
**Evidence:** `openai/symphony@be10a1b79df7:SPEC.md#L1-L5`, `openai/symphony@be10a1b79df7:SPEC.md#L16-L45`, `openai/symphony@be10a1b79df7:SPEC.md#L950-L964`, `openai/symphony@be10a1b79df7:SPEC.md#L1690-L1704`, `openai/symphony@be10a1b79df7:SPEC.md#L2212-L2243`. Independently ran `git ls-remote https://github.com/openai/symphony.git HEAD refs/heads/main` and `node docs/planning/tools/delta-check.mjs --repo openai/symphony`; the latter reports no manifest delta (`W3_artifacts/symphony-delta.txt`). Full required §10 and §18 were read, not only these citation ranges.
**Retrieved:** pinned reads 2026-11-01T20:58:57Z–2026-11-01T21:00:35Z; current-head probe 2026-11-01T20:58:44Z; delta-check 2026-11-01T20:58:57Z.
**Counter-evidence:** The recipe is language-neutral and permits extensions; this is not proof that no third-party implementation offers persistence or another runner.
**Implication for the spec:** Adopt reconciliation as a composition, retain Heniochos durable state and participant contracts; keep OBS-P8-005 open at its original **After wave 3** readout.
**Outline delta:** EXTENDS OL-010 and OL-111 with durable execution around the recipe.

### F2 — The inspected Symphony implementation corroborates the narrow persistence and runner readout

**Claim:** The inspected reference orchestrator initializes claims/retries in a GenServer state, schedules retry messages with process timers, and its inspected runner directly starts Codex AppServer sessions.
**Status:** VERIFIED (static paths; not live behavior)
**Evidence class:** inspected-code
**Evidence:** `openai/symphony@be10a1b79df7:elixir/lib/symphony_elixir/orchestrator.ex#L24-L44`, `openai/symphony@be10a1b79df7:elixir/lib/symphony_elixir/orchestrator.ex#L55-L79`, `openai/symphony@be10a1b79df7:elixir/lib/symphony_elixir/orchestrator.ex#L1034-L1059`, `openai/symphony@be10a1b79df7:elixir/lib/symphony_elixir/orchestrator.ex#L1060-L1072`; `openai/symphony@be10a1b79df7:elixir/lib/symphony_elixir/agent_runner.ex#L1-L9`, `openai/symphony@be10a1b79df7:elixir/lib/symphony_elixir/agent_runner.ex#L88-L109`. The inspected initialization sends experimentalApi and awaits a response: `openai/symphony@be10a1b79df7:elixir/lib/symphony_elixir/codex/app_server.ex#L275-L296`.
**Retrieved:** 2026-11-01T20:58:57Z–2026-11-01T21:00:35Z.
**Counter-evidence:** A targeted refresh is not an exhaustive negative search of all extension implementations, tests or release binaries; nothing was executed.
**Implication for the spec:** Do not import in-memory retries, unrestricted executable configuration or runner identity as Heniochos semantics. The refresh record in `W3_artifacts/symphony-refresh.md` preserves this scope.
**Outline delta:** CONFIRMS OL-111's deterministic outer loop; EXTENDS its restart boundary.

### F3 — Repository workflow data cannot safely select its own authority

**Claim:** A repo document that can both request work and authorize execution would allow an untrusted contributor to widen the control plane, so recipe loading must separate bounded requests from independently admitted policy.
**Status:** VERIFIED (derivation, not an implemented defense)
**Evidence class:** derivation
**Evidence:** Suppose item text or a commit can change `shell`, credentials, egress or concurrency; an attacker who controls only that text then obtains those powers without a principal decision. Removing executable/policy-bearing fields from the data channel and requiring an externally admitted digest breaks this implication. §3.4 specifies the boundary. Comparator specification explicitly includes shell hooks and live configuration reload: `openai/symphony@be10a1b79df7:SPEC.md#L420-L442`, `openai/symphony@be10a1b79df7:SPEC.md#L535-L558`, `openai/symphony@be10a1b79df7:SPEC.md#L560-L578`, `openai/symphony@be10a1b79df7:SPEC.md#L903-L926`. S7 §4.2 and L6 §3 require current separate authority.
**Retrieved:** 2026-11-01T20:58:09Z–2026-11-01T21:00:35Z.
**Counter-evidence:** A trusted operator can explicitly admit executable preparation; prohibiting every preparation program would make useful work impossible. Its authority and effect record must come from that admission, never a file name.
**Implication for the spec:** Keep the versioned prompt/recipe idea, reject the original WORKFLOW contract as an authority source.
**Outline delta:** EXTENDS OL-111 and CONFIRMS OL-010's bounded orchestration.

### F4 — Immutable inputs and current authority serve different purposes

**Claim:** Recovery needs the exact accepted input/operation/plan binding while every new effect needs current authorization, so neither a mutable tracker record nor an immutable old permit can substitute for both.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** If a retry rereads changed issue text under the same operation identity, one logical operation has two meanings; if it reuses old authority, revocation is ineffective. Persist the first meaning and revalidate current rights separately (§§3.2–3.5/5.3/6.2). Derived from R5 §§2.5–2.6, R3 §4.4, R4 §3.4, S7 §4.2 and L6 §§3.1–3.3, read in §1.
**Retrieved:** 2026-11-01T20:58:09Z–2026-11-01T21:00:35Z.
**Counter-evidence:** Some source APIs expose no revision CAS or reliable ordering. In those profiles snapshot identity is local acceptance identity, not a fabricated provider revision; source-sensitive mutation refuses or requires reconciliation (§6.3).
**Implication for the spec:** Record accepted snapshots and typed changes; bind fresh grants to each root attempt and mediated effect.
**Outline delta:** EXTENDS OL-111 with explicit identity and authority linearization.

### F5 — A fleet cap requires all concurrent exposure and durable unknown holds

**Claim:** Summing finished runs or resetting a window on a new attempt cannot enforce a fleet cap; admission must reserve exact vectors for all live funding and preserve uncertain exposure across windows.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** With available A and two concurrent requests each observing A, independent checks admit up to 2A. A fenced reservation reduces available before dispatch, preventing that race. Releasing an unknown R on timeout permits another R while the first may still bill. §4 defines conservation, orthogonal time-window gates and exact examples from T3 §§3–5 and R5 §5.4; those are accepted design contracts, not measurements.
**Retrieved:** 2026-11-01T20:58:09Z–2026-11-01T21:00:35Z.
**Counter-evidence:** Reservation is conservative and can stall useful work; finite unreserved error is admissible only under an explicitly weaker bounded-exposure profile. Strict C1 fleet mode refuses unknown bounds.
**Implication for the spec:** A model cannot choose budgets/windows, refund holds or escape an account through retry, reopen or harness change.
**Outline delta:** CONFIRMS OL-111; EXTENDS OL-010's aggregate resource discipline.

### F6 — A local lease and a PR search do not establish external exactly-once behavior

**Claim:** A local fence cannot revoke an already accepted remote write, and a search result proving only absence so far cannot authorize repeating an uncertain non-idempotent write.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** Controller A dispatches create-PR, pauses before response, controller B searches before remote visibility, then repeats; both creations may land. R3 §4.6 requires probe consistency and stop evidence; R5 §3.5 qualifies deadline-only recovery; H3 §4.2 separates stop/effect/accounting. §6 applies those rules to branch, PR, tracker and cleanup ports.
**Retrieved:** 2026-11-01T20:58:09Z–2026-11-01T21:00:35Z.
**Counter-evidence:** A proven target idempotency key or atomic compare-and-set can give a stronger operation-specific contract. W3 requires such evidence in the admitted adapter profile rather than assuming every forge provides it.
**Implication for the spec:** Native operations record intents/markers/receipts; unknown publication is held and reconciled, never retried through a new model proposal.
**Outline delta:** EXTENDS OL-111 with external-effect reconciliation.

### F7 — GitHub is a bounded initial source choice, not proof of an idempotent forge

**Claim:** GitHub documents issue reads and PR list/create surfaces and a webhook HMAC check, but these docs alone do not establish the fleet's complete revision, replay, or uncertain-write guarantees.
**Status:** PARTIALLY VERIFIED (documented surfaces; conformance unexecuted)
**Evidence class:** official-docs
**Evidence:** [Issues REST](https://docs.github.com/en/rest/issues/issues#get-an-issue) notes that issue endpoints may also return PRs and exposes paginated reads; [Pull requests REST](https://docs.github.com/en/rest/pulls/pulls#create-a-pull-request) documents head/base list filters and create operations; [Webhook validation](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries) requires signature validation over payload bytes with a secure comparison. These are source selection/ingress evidence only.
**Retrieved:** 2026-11-01T20:59:55Z (each page in the same fetch batch).
**Counter-evidence:** No authenticated endpoint was called, conditional-write contract established, or webhook replay tested. HMAC authenticity does not itself provide freshness, actor authorization or durable deduplication.
**Implication for the spec:** Start C1 with local explicit items and GitHub polling to limit integration scope; qualify every mutation capability separately; C2 webhook admission adds R5 replay/epoch bounds.
**Outline delta:** EXTENDS OL-010; CONFIRMS OL-111's admitted external control boundary.

## 2. Comparator disposition and proof limits

| Alternative / source actually read | Decision |
|---|---|
| Symphony specification and targeted implementation (F1/F2); P8 F35–F40 | Adopt issue-to-workspace reconciliation and explicit handoff; replace volatile execution bookkeeping with public durable parts. Participant is injected, not bound to a vendor protocol. No claim of Symphony compatibility or implementation copying. |
| Omnigent findings as accepted research, P8 F3–F6 | Consider declared harness capabilities and policy hooks, but choose H3's current scoped evidence and T3's deterministic cap. Do not infer a universal pre-tool or launch guarantee from a capability declaration. No new Omnigent behavior claim or code audit. |
| Helix positioning, P8 F14–F19; Q-34 | Relevant competitor/future host target, never a dependency. Capacity-before-dispatch, immutable step binding and unknown-cost handling are independently derived in F4/F5. No Helix source or text was copied/closely paraphrased. |
| OpenHands automation/backend and cloud-agent products, P8 examination exclusion 4 | Research leads only. W3 does not infer a cloud lifecycle, cost bound, durable handle or security guarantee from the Canvas UI or marketing. A future adapter must satisfy §§5–6 at its actual service/version; route to X5/O1 before expanding scope. |
| Tracker as sole database / controller arbitrary shell / model-chosen queue | Rejected by F3–F6: loses accepted identity, current authority or deterministic resource admission. |
| A large hosted fleet product first | Rejected for C1 scope: adds deployment/credentials/provider stop evidence before the local public composition is proved. C2 remote placement remains a separate gate, not free safety from a cloud label. |

The fresh code read is a targeted **one-project** Symphony refresh; it is not a multi-project vertical-slice audit. P8's accepted comparator readouts retain their original limitations. The design makes no performance, task-success, production-readiness or actual live conformance claim.

## 3. Part W3-A — admitted sources and immutable work snapshots

### 3.1 Responsibility, alternatives and standalone seam

This part normalizes external observations, binds sources to tenant/principal/mandate, accepts exact revision snapshots and emits bounded eligible work. It owns neither provider truth nor run execution. It uses R5 source acceptance rather than a second webhook inbox. The alternative of reading the issue afresh for every retry is rejected by F4; accepting webhook order as provider revision order is rejected because transport order is a different fact. Poll-only C1 is deliberately sufficient for local adoption; webhook hints later improve latency without becoming completeness proof.

```ts
// Proposed public fleet contracts; all *Ref identities are L6 qualified.
interface WorkSource {
  capabilities(): SourceProfile; // schema, auth, revision/order, pagination, replay and rate bounds
  scan(cursor: SourceCursor | null, cap: PageCap): Promise<ObservationPage>;
  read(keys: SourceItemKey[], cap: ReadCap): Promise<ObservationPage>;
}
interface SourceBinding {
  id: SourceId; scope: StoreBinding; epoch: string; adapter: Digest;
  endpoint: AdmittedEndpoint; repositoryAllowlist: RepoRef[];
  authenticatedAs: PrincipalRef; credentialRoute: CredentialRouteRef;
  mandate: MandateRef; recipe: Digest; account: AccountId;
  replayHorizon: Duration; limits: SourceLimits; expiresAt: Instant;
}
interface WorkObservation {
  source: SourceId; epoch: string; logicalEvent?: string; item: SourceItemKey;
  providerRevision?: OpaqueRevision; occurredAt?: Instant; // never authorization/ordering clocks
  fetch: { operation: OperationId; consistency: ReadEvidence; authenticatedAt: Instant };
  content: ContentInput; normalized: BoundedWorkFields; // labels/title/path-like data still content
}
interface WorkSnapshot {
  id: QualifiedControlEvent; item: ItemId; acceptedOrdinal: UInt;
  sourceBinding: Digest; sourceEvidence: QualifiedControlEvent[];
  content: QualifiedContent; payloadDigest: KeyedDigest;
  repo: RepoRef; base: CommitId; recipeBlob: BlobId; recipeDigest: Digest;
  definition: Digest; verification: Digest; proposedParticipant: Digest;
  decisionBinding: Digest; inputManifest: Digest; // immutable meaning, not a lasting permit
}
interface FleetInputs {
  accept(observation: WorkObservation, ingress: AuthenticatedSourcePort): Promise<Receipt | Refusal>;
  proposeLocal(input: LocalWorkInput, control: AuthenticatedControl): Promise<Receipt | Refusal>;
  revise(item: ItemId, expected: ItemVersion, control: AuthenticatedControl): Promise<Receipt | Refusal>;
}
```

A service with its own tracker calls `FleetInputs.accept` through an admitted source port, or a local owner submits an explicit item with an operation ID. The adopter supplies its own `WorkSource`, identity/content/ledger ports and pump; no kernel, browser, server or scheduler daemon is needed. A volatile fixture port is useful for tests but cannot advertise durable dedupe.

### 3.2 Authoritative facts and exact identities

Every identity is scoped by deployment, tenant, store and store epoch. Bare provider IDs, issue numbers, branch labels and repository names are not global IDs or capabilities. Repository identity includes admitted forge endpoint and immutable repository ID; moves/renames are observations, while a change of repository identity requires a new binding. User-facing source text, human names and paths are encrypted content, not plaintext index labels. Scoped keyed fingerprints support dedupe without global content-equality leakage.

| Fact | Authority and durable identity |
|---|---|
| Current issue existence/content/state and source permissions | Authenticated source read; record retrieval/consistency evidence. The tracker is authoritative only for that external fact, not for grants or whether Heniochos completed work. |
| Delivery identity | R5 `(SourceBinding.id, sourceEpoch, logicalEvent)` plus keyed payload digest; duplicate same binding returns authorized receipt; different payload refuses `identity_conflict`. A provider without stable delivery ID uses an admitted caller operation ID or explicitly distinct inputs. |
| Poll observation | Mint fetch operation once; record each page/cursor and local observation event. Identical content may coalesce as no change, but independent actions are never inferred duplicate solely from text. |
| Local item | Persist an opaque ItemId mapped to scoped provider item identity; numbering/title changes do not create a new item. Cross-source links do not silently merge funding or authority. |
| Accepted revision | Immutable control EventRef plus payload digest, accepted ordinal and provider revision if supported. No timestamp is promoted to a monotone provider version without profile evidence. |
| Activation | Mint `ActivationId` once from an accepted snapshot under item CAS; contains ordinal, original deadline, account, plan and input binding. Retries do not change it. |
| Root run start | Mint U4 UUIDv7 `OperationId` once at activation intent; persist request digest and target RunId/receipt. Retry same ID and same request; never derive a new wire ID from a retry counter. |
| Attempt/plan | New attempt ordinal is durable; a changed model/harness/definition/input creates an explicitly admitted new plan binding and, where required, successor activation/root run. Causes link history, no fictitious equivalent session. |
| Authority and spend | Current identity/grant/mandate generations and T3 journal, respectively. The snapshot records what was requested; it never grants it permanently. |
| Execution, verification and publication | Run/effect/verification/receipt ledger facts. A tracker `done` label or participant success message cannot replace these. |

The trusted control stream is the R5/X1/X3 proposal, not a model run or an unregistered writable queue. Conditional append checks control fence, expected head, item revision and activation state. Unique source acceptance/activation indexes update in the same transaction; unavailable or rebuilding indexes refuse admission. Every payload is encrypted in an explicit item/control erasure scope **before its first persistent write**, including initial webhook bytes, poll captures, prompt rendering, manifests and errors. No cleartext ingress log, spool, queue URL or temporary file is allowed. The scope uses a separate keystore; destruction/zeroization and copy inventory follow L6/Q-48. A worker receives authorized plaintext only in its confined execution context; persistent captured transcripts require admitted encrypted custody, and deliberate external content disclosure gets an explicit export decision.

### 3.3 Reconciliation and source authentication

C1 GitHub profile selects exact repositories and a declared issue eligibility mapping; it filters PR objects out of issue candidates. Poll `since`/ETag/cursor values optimize reads, not completeness: periodically enumerate the admitted candidate set plus all locally nonterminal item IDs, with bounded page continuation and recorded coverage. The API snapshot is not assumed atomic across pages. A scan cannot infer deletion/closure from one omitted page or an authorization-masked not-found response. Incomplete pages retain prior facts, record stale coverage, and block source-sensitive new activation/publication until a targeted fresh read succeeds.

A source reports a monotone revision only where verified. With no such revision, webhook events are **hints**: after validating source identity, fetch current state and accept that bounded observation. Serialize overlapping reads per item or discard responses begun before a later accepted read-generation; an old in-flight read cannot overwrite a newer local observation. This does not create linearizable provider reads. If an operation needs a revision precondition the provider cannot enforce, its adapter must refuse that strong guarantee or expose a separately authorized best-effort profile. C1 strict publication blocks when required preconditions cannot be established.

C2 webhook path: authenticate exact endpoint/tenant/source binding; validate the signature against raw bounded bytes before interpreting fields; bind credential generation and declared source epoch; enforce payload/event/queue quotas; persist R5 acceptance/occurrence and its wire operation ID; acknowledge only after commit. Verify repository/installation/organization membership against the admitted binding, not attacker-supplied headers or a `principal` body field. A valid HMAC authenticates delivery custody, not the issue author as an authorized Heniochos controller. Webhook replies, comments and labels cannot approve effects. Retain durable dedupe tombstones for the declared replay horizon; after expiry require source epoch reenrollment/cutover or reconcile current state, never automatically replay a deleted event identity. Signing alone has no freshness guarantee; expired ambiguous deliveries cannot directly start work. Authentication failure, missing keys, revocation or identity outage refuses. U4 `runs/start` receives the already resolved definition digest and stable operation ID after this acceptance; it is not a public unauthenticated webhook target.

State/source changes are accepted facts with the following default policy, selected in the admitted fleet definition:

| Change | Before activation marker | After a root has started |
|---|---|---|
| Body/title/acceptance-relevant label or dependency edit | Supersede pending snapshot; fresh review/admission under current recipe, same item account/history | Record new revision; block publication, request safe stop for material edit; new plan/activation only after old effects/compute are reconciled. Cosmetic fields may remain display-only under a closed field policy. Never silently alter running task text. |
| Source closure / terminal mapping | Cancel candidate | Stop future dispatch/continuation, cancel root/tree, retain uncertain effects and workspace until safe cleanup. Tracker closure is not success evidence. |
| Source reopening | New accepted revision/reopen ordinal; no implicit budget reset | Requires current mandate and finite remaining item/fleet account; old unresolved publication/cleanup holds block overlapping work. Old run does not resurrect. |
| Unassigned/routing removed | Hold/cancel pending | Safe stop; preserve candidate/human edits; no automatic deletion. |
| Source permission denied / principal revoked | Refuse | Revoke future mediated effects immediately; reconcile accepted remote work under separately authorized recovery principal. No fallback identity. |
| Temporary source read failure | Backoff, no new dispatch once freshness bound is exceeded | Stop source-sensitive writes immediately if freshness cannot be established; current already-admitted local compute can finish only to a private candidate within original deadline/budget and explicit stale-read policy, otherwise stop. No guessed “still open.” |

### 3.4 WORKFLOW loading and precedence

Keep a **versioned recipe**, not Symphony's executable configuration contract as-is. The binding names exact repository identity, base commit, allowed blob path and digest. Read it from the admitted base before exposing the workspace to participant edits; never discover it from an arbitrary current directory, symlink, untrusted submodule or changed candidate branch. Changing the recipe yields a new proposed immutable revision for future activations. Last-good parsing may preserve display/inspection; a newly invalid or revoked required recipe pauses new starts rather than silently using obsolete authority.

| Layer / field | Permitted effect |
|---|---|
| Machine floor and admitted executable/package registry | Sets non-negotiable sandbox, credential, code and dependency policy; never stored in repo-controlled recipe |
| Tenant/owner mandate, current grants and finite funding | Selects sources/repos/definition allowlist, deadlines, budgets, publication actions and disclosure destination; can only be narrowed below floor |
| Exact admitted fleet definition and verification policy | Closed schema for state mapping, queue weights, retry/cleanup policy, required evidence and named component digests; principal-controlled, independently admitted |
| Repo `WORKFLOW.md` front matter | Version; requested definition alias inside allowlist; bounded task variables; optional narrower limits and declared acceptance hints. Unknown security/runtime fields refuse. Requests are not policy. |
| Markdown body and issue fields | Untrusted prompt/data, tagged by origin. Strict bounded substitution only; unknown variable/filter fails; no arbitrary template function/import, secret expansion, network include or expression execution |
| Runtime operator control | Authorized CAS revision/cancel/pause under current scope; cannot rewrite prior snapshot or receipt |

Reject `hooks`, raw command strings, `codex.command`, environment inheritance, credential literals/references, workspace roots, sandbox weakening, approval policy, arbitrary URLs and executable YAML tags in repo input. Parse with a data-only bounded parser (bytes/depth/aliases/node count); no package is chosen here. An optional `prepareComponentDigest` is only a **request** to an already admitted component; execution requires a separate exact definition/authority binding, sandboxed effect port and bounded resources. Dependency preparation respects Q-6/Q-47 and script admission. No auto-install on item receipt. Repo-provided tests/commands cannot redefine the trusted verifier or make an absent check a pass.

### 3.5 Events, transitions, failure and acceptance

Proposed control facts: `fleet.source.bound/revoked`, `fleet.observation.accepted/ignored`, `fleet.snapshot.accepted/superseded`, `fleet.item.held/cancel_requested`, `fleet.scan.checkpointed`. They carry scoped IDs, schema/digests, bounded reason codes, acceptance sequence, fetch evidence and encrypted refs; cursor advances only with accepted page facts. Source adapters and authorized local principals produce them; admission, viewer, recovery and audit consume them. State is a ledger projection, rebuilt before readiness.

```mermaid
stateDiagram-v2
  [*] --> Observed: authenticated bounded input
  Observed --> Rejected: identity schema or quota failure
  Observed --> Accepted: content custody and source event commit
  Accepted --> Eligible: exact snapshot and current mandate
  Accepted --> Held: stale source or unavailable policy
  Eligible --> Superseded: material revision before activation
  Eligible --> Cancelled: closure revoke or expiry
  Eligible --> Assigned: activation CAS
  Assigned --> Held: later material change or uncertainty
  Held --> Eligible: explicit fresh reconciliation and admission
```

Resource proposal: 256 KiB source payload, 64 KiB recipe, 100 items/page, 1 MiB scan page, 10,000 queued items/16 MiB structural queue per fleet, finite configured source replay horizon, finite source freshness bound (default 60 seconds for sensitive dispatch), no recursive attachment fetching. Reject oversized work with a reason, not a truncated task that appears complete. These are engineered initial caps, unmeasured. Data expiry invokes L6's stop/read barrier; active work does not silently extend capture retention. Inaccessible content holds activation; erased content cannot be reconstructed from an old raw webhook.

Acceptance: **engineered** closed schemas/field precedence and receipt bindings; **fixture-verified** duplicate/conflicting delivery, reordered poll, partial pagination, scoped-ID collision, recipe injection, changed base blob, erasure-before-start and replay-horizon cases; **live-executed** actual admitted source reads/webhook signature and revoked credential tests, with no write until separately authorized; **public** independent adopter using local items and custom source without kernel. These are planned criteria, not passing results. C1/round 2: local/GitHub polling and exact snapshot contract; C2/later round: webhook/additional tracker/recurring source placement. Supports T1/T2/T5/T7/T8; weakens T10 if additional trackers enter the first slice without evidence.

## 4. Part W3-B — deterministic admission, fair queues and cost windows

### 4.1 Responsibility, alternatives and interfaces

Admission owns eligibility, capacity permits, queue choice and binding of finite aggregate funding to an activation. T3 owns quantities, prices, funding transfers/corrections and enforcement; R5 owns wake placement. The controller never asks a model whether a slot, budget or retry is available. Symphony's priority/global/per-state slot pattern is a comparator (`openai/symphony@be10a1b79df7:SPEC.md#L754-L789`), not a spend control. Reject finished-run summation and per-harness fresh budgets (F5); prefer durable reservations and multidimensional gates. A simple one-at-a-time pump remains valid and exercises the same code as later parallel placement.

```ts
interface FleetController {
  pump(input: { fleet: FleetId; maxTransitions: UInt; deadline: Instant }): Promise<PumpReceipt>;
  inspect(query: ScopedFleetQuery): Promise<FleetView>;
  control(command: Pause | Resume | Cancel | RetryReconciled | Revise,
          context: AuthenticatedControl): Promise<Receipt | Refusal>;
}
interface AdmissionBinding {
  activation: ActivationId; snapshot: QualifiedControlEvent; requestDigest: Digest;
  scope: StoreBinding; principal: PrincipalRef; mandate: MandateRef;
  definition: Digest; participant: Digest; governance?: Digest; verification: Digest;
  lifetimeFunding: ReservationRef; windowGateSet: WindowPolicyRef;
  permits: PermitRef[]; controlGeneration: UInt; notAfter: Instant;
}
interface FleetPorts {
  source: WorkSource; content: ScopedContentPort; ledger: FencedControlJournal;
  authority: CurrentAuthorityPort; identity: ScopedIdentityPort; budget: BudgetMeter;
  windows: WindowGate; slots: CapacityGate; clock: TrustedClock;
  workspace: WorkspacePort; effects: EffectPort; participant: ParticipantPort;
  delivery: PublicRunDelivery; verification: VerificationPort;
}
interface WindowGate {
  reserve(request: WindowReservation, context: CurrentGateContext): Promise<GateReceipt | Refusal>;
  account(charge: CanonicalChargeRef, expected: GateVersion): Promise<GateReceipt | Refusal>;
  settle(receipt: GateReceipt, proof: ClosureEvidence): Promise<GateReceipt | Refusal>;
}
```

`createFleetController(definition, ports)` is a public factory proposal, with capability validation. A foreign service can inject its own loop/participant and durable journal and call `pump` on demand. It need not adopt the kernel, reference UI, cron service or cloud deployment. `pump` returns typed stopped/held/idle/progress receipts and finite continuation cursors. A missing durable/fenced journal permits a separately labelled simulation only, never the governed reference recipe. Product CLI/web call these exact methods (§7).

### 4.2 Dispatch linearization and live capacity

1. Fold verified source/item/queue/account heads; check custody/store readiness, restore holds, current principal/mandate, exact admitted code/profile, source freshness, item openness/routing, snapshot/base, original expiry and retry count. Missing authoritative facts refuse/hold.
2. Choose an eligible candidate by §4.3. Create an immutable activation-preparation binding and stable keys for funding and each capacity permit; reserve T3 lifetime vector including closure capacity. Obtain global, source, repository and phase permits under a fenced capacity transaction. No external work starts here.
3. Obtain any required initial window/launch-resource reservations. Partial acquisition persists its receipts; release only demonstrably unused prepared permits/reservations, and record skipped dispositions. A crash recovers these same keys, never a second carve.
4. Under current control CAS, recheck the same snapshot/revision, pause/revoke flags, generation, deadline and all receipt bindings; append `fleet.activation.admitted` plus durable start operation ID. This is the dispatch selection linearization point. Failures release only unused preparation; an ambiguous target-start state remains held.
5. Call U4/public idempotent `runs/start` using that persisted request/operation. Record target header receipt before exposing running state. A lost start reply probes/replays the same idempotent start; changing participant/input requires a new explicit plan, not changed arguments under the old ID.
6. Every later model/tool/git/tracker operation rechecks current rights and the real execution gate. A controller's prior admitted event is not a reusable bypass token.

The capacity and T3 journals may be separate public services: this is a **prepare/conditional-activate protocol**, not an unsupported distributed atomic transaction. Prepared holdings are unavailable throughout. Capability negotiation must prove durable idempotent receipts, current-generation validation and a single winning activation CAS. No effect may launch from `preparing`; if the composition cannot prove that boundary, it refuses parallel mode. X1/X3 converge the public transaction schema and crash fixtures.

Global/source/repository counts include preparing, executing, verifying, publishing and **stop-unknown** activations. A separate per-source-state permit uses the normalized source-state bucket pinned at admission; limits are configured for each admitted bucket, with an explicit default. State remapping is a definition revision, never a model decision. Observing a different active source state requires atomic acquisition of its destination bucket before releasing the original; if unavailable, stop or hold under policy while the old permit stays occupied. Terminal/nonroutable transitions request stop and retain the old permit until proven safe. Optional phase counts use closed admitted execution-phase identifiers, not mutable raw tracker labels. Moving phases atomically acquires the next permit before releasing the previous one; while waiting, the item remains charged to its current phase and global/source/repo slots. A source state edit cannot shed a slot. All dimensions must allow dispatch, and no negative availability is clamped into success. Reducing a cap below occupancy blocks new admissions and drains; it never invents released permits or kills unrelated work.

Human review after proven compute stop can release live compute/phase permits while retaining a separate bounded review backlog slot, workspace storage allocation and all effect/money holds. Unknown live compute retains its live slot until actual scoped stop evidence, not lease expiry. A known-stopped root with uncertain PR outcome can release compute permits but retains a publication-uncertainty slot and the same item lock; it cannot admit another overlapping publisher. Gauge permits are not additive consumption and do not refund already used sandbox milliseconds.

### 4.3 Fair selection, retries and bounds

Use a persisted weighted round-robin over admitted source IDs; within each source use cyclic repository selection; inside each repository use bounded priority aging, then local accepted sequence and opaque ItemId as deterministic ties. Weights are positive bounded integers set by principal policy (default 1); one service opportunity consumes one quantum. A failed eligibility/budget/phase gate is skipped with a reason and the scanning cursor advances, preventing head-of-line blocking. Search work is bounded; a subsequent pump resumes at the persisted cursor rather than restarting at the first source.

Aging uses recorded local queue age in a trusted clock domain, never the issue's editable creation date. Example engineered policy: priority classes 0–3; every 5 minutes of eligible waiting promotes one class to floor 0, preserving acceptance FIFO there. Queue persistence retains age across restart; clock uncertainty holds deadline/aging-sensitive selection or conservatively preserves older age without extending expiry. This guarantees eventual service opportunities only for continuously eligible work under finite bounded execution and available quotas; it does not promise service to work whose budget or authorization never fits. Policy cannot grant one source arbitrary priority text.

Finite defaults proposed for the local C1 recipe: global 2 active; per-source 2; per-repo 1; prepare/run/verify/publish each at most global 2 and per-repo 1; review backlog 20; max 3 root attempts/item activation; max 3 delivery attempts; max 5 no-progress recoveries inherited from R4; bounded effect-specific retries per R3; 30-minute queue deadline and 60-minute root lifetime clipped by mandate. These are **uncalibrated engineered defaults**, not optimal measurements. Root retry, infrastructure redelivery, model retry and effect retry are distinct persisted counters but all charge the same funding hierarchy; every class has its own finite cap and original deadline.

Failure backoff is deterministic `min(base × 2^(n−1), cap)` with saturating arithmetic and optional deterministic keyed jitter recorded in the decision; proposed base 10s/cap 5min. Honor an authenticated rate-limit retry time only within original deadlines, not an arbitrary extension. Capacity waiting does not consume a participant attempt until durable launch, but it does consume finite queue time and bounded scan/delivery work. A crash after the start marker counts. Exhaustion or repeated same-state/no-progress returns `needs_attention`; fresh controller process, reopened issue or changed model cannot reset counters. Operator `retry` uses an explicit new authorized cap revision with historical spend intact; pause/resume does not replenish.

### 4.4 T3 quantities, funding graph and concurrency exposure

Use T3's canonical integer-string counts and exact decimal/rational money; one declared account currency (initially USD), source-price precision preserved, charges rounded once to account quantum and reservations upward. No floating-point USD, missing-to-zero normalization, cross-currency sum, provider-cache double count or inclusive-parent-plus-child sum. Preserve `known/missing/unknown`, evidence channel, accumulation scope/epoch, usage purpose, model/config/price identity and coverage. The fleet view shows known subtotal **and** pending/unknown coverage, not a false precise total.

Funding path: principal allocation → finite fleet account → item allocation → activation/root reservation → child/broker reservations. This is an acyclic funding graph, distinct from run lineage. One charge has one effective funding owner; controller/root totals union canonical charge IDs. W1 children remain inside their root's carve and are included once, not charged again as fleet roots. Verification/judge work has an explicit purpose and separately bounded allocation inside the same fleet total; verification is not free merely because it is outside the coding participant.

For each consumable dimension/currency, `available = A − C − R`, where A is authorized ceiling, C posted enforcement consumption and R unconsumed held reserve. Gauge permits, recursion depth and deadlines use T3's separate laws. Reserve before dispatch; transfer the **same** reservation to the target binding without another debit. With nonnegative accounted d, `C += d; R -= min(d, remainingReserved)`; uncovered excess is deficit, blocks new admission and is never erased. Cursor and balance update atomically from the canonical committed suffix. Lost/missing/out-of-order usage leaves its remaining reserve unavailable; parent notifications are a freshness aid, not an admission source.

Corrections reference original charge, prior correction head, evidence and exact per-dimension delta. Same correction is applied once. An active validated credit restores only still-authorized original carve to R; a post-release credit returns eligible balance to the account and never resurrects the old activation. A call counter is not refunded with a monetary credit. Positive late charges on a closed activation record deficit in the designated post-terminal accounting stream and cannot rewrite its terminal event. Unknown effects/usage retain holds with a current reconciliation owner; no owner/capability means explicit held state, not settled closure.

Let I be the set of **all unique simultaneous in-flight attempts**, including participant internal calls when admitted, descendants and broker requests; finite unreserved exposure is `Σ(i∈I) E_i` plus separately bounded unmediated exposure. Fully reserved lease funds are not counted again. Strict fleet mode reserves that entire finite uncertainty buffer inside A and every applicable window, and refuses when tariff/input/output/tool-fee bounds, hidden concurrency or mediation are unsupported. A hosted turn report alone is observe-only, not pre-call enforcement. Changing a model/harness invalidates estimator/price/config bindings and requires new admission; it cannot select a fresh account or forgive old exposure.

### 4.5 Fixed and rolling windows without replenishment tricks

A window is an **additional gate over the same canonical charges**, not another funding owner or duplicate spend. A finite standing mandate names currency, quantum, trusted clock/uncertainty, fixed epoch/duration or rolling duration, every applicable fleet/source/repo scope, finite expiry and lifetime total. Window caps never replace the lifetime/item/root ceilings. No model chooses window index or timestamps. Clock uncertainty that could choose a looser window refuses sensitive dispatch; it does not shift old spend forward/backward.

Each charge's durable intended attempt identity has an immutable dispatch instant and fixed-window index, assigned at the real budget/effect forwarding gate. Billing/correction arrival time never moves that charge to a cheaper window. Requests queued across a boundary revalidate at actual dispatch; an unused pre-reservation can migrate only with proof of no dispatch and one atomic old-release/new-reserve transition, retaining its original operation ID. Unknown requests cannot migrate. Price/charge corrections recompute the original gate line, not a new billable attempt.

- **Fixed gate:** for current window k, evaluate current-window C and R **plus unresolved exposure carried from older windows**, each canonical charge/hold once. A known final charge remains recorded in its original window; an unresolved old charge/hold continues to reduce the current gate until resolved, even if represented as conservative C rather than R. Resolved old charges do not count as fresh current consumption. This deliberately conservative carry prevents turnover from laundering unknown spend.
- **Rolling gate at t:** include finalized enforcement charges whose dispatch instants are in `(t−duration,t]`, plus **all active/unresolved exposure regardless of age**. For each charge include its posted portion and remaining hold once; do not add its full original reserve again. Old unresolved conservative posted charges age out only after authoritative resolution, never merely because their timestamp leaves the interval. Future dispatches reserve against this same current set under CAS.
- **Concurrent new requests:** the canonical account and every applicable gate must reserve before forwarding. An independent broker lease already consumes the account carve, and its window authorization is bounded to the admitted interval/exposure. Renewal overlapping an old lease needs a new finite reservation; old live calls remain carried. A ledger/window outage denies new forwards. No renewal grants new lifetime money.
- **Finite replenishment:** a scheduled allocation is a principal-issued, finite set of funded windows or a finite lifetime cap with expiry, not an infinite daily reset. Unused funds do not roll over unless that standing contract explicitly says so; rollover records an allocation, not an estimate correction. Item/attempt ceilings remain unchanged.

Worked **exact design fixture**, not a measurement: account A=100.00 USD. Item/root holds 40.00 and 30.00 give C=0.00/R=70.00/available=30.00. A 10.00 usage receipt from the first root gives C=10.00/R=60.00/available=30.00. An unknown 8.00 call is a disjoint portion of its remaining R, not an extra 8.00 charge. If a 20.00 rolling gate contains finalized recent 5.00 and that unknown 8.00, only 7.00 is gate-available; two parallel 4.00 requests cannot both reserve. When the 5.00 ages out, unknown 8.00 remains. In a new 20.00 fixed window that same old unknown leaves 12.00 gate capacity. A final 6.00 receipt for that old call transfers 6.00 R→C and releases only proven unused 2.00; because its dispatch is old, its resolved charge belongs to the old fixed window (and only a still-containing rolling window). A receipt replay changes nothing. An authoritative credit cannot revive the old run. The fixture must assert this at every gate and lifetime account independently.

### 4.6 Data, transitions, failure, acceptance and tier

Proposed `fleet.queue.enqueued/selected/deferred/expired`, `fleet.activation.preparing/admitted/started`, `fleet.capacity.acquired/released`, `fleet.retry.scheduled/exhausted` record policy digest, source/repo/phase permit IDs, fair cursor, original deadlines, selection reason and T3 receipt refs. Proposed `budget.window.reserved/accounted/held/released` belongs to T3's public journal convergence, not fleet-authored balance SQL. Source observations/current authority produce candidates; fleet chooses; meter and capacity gate authorize; public run delivery consumes. Viewer/alerts read projections only.

```mermaid
stateDiagram-v2
  [*] --> Queued
  Queued --> Preparing: fair eligible selection
  Queued --> Expired: original queue deadline
  Preparing --> Queued: proven unused partial acquisition released
  Preparing --> Held: ambiguous receipt or authority state
  Preparing --> Admitted: all receipts and activation CAS
  Admitted --> Running: idempotent root header receipt
  Admitted --> Held: start reply uncertain
  Running --> Backoff: reconciled retryable failure
  Backoff --> Queued: same funding history and bounded retry
  Running --> Held: stop or effect or spend unknown
  Running --> Closed: terminal receipt and retained reconciliation disposition
  Held --> Closed: authoritative settlement or transferred durable hold
```

Resource bounds: finite queues/permits and window charge indexes, bounded page folds and reconciliation work, no unbounded scan in one pump (default 100 transitions/1-second scheduling slice excluding admitted I/O, each I/O separately bounded). Window expiry is an indexed optimization; authoritative admission reads current canonical charge/hold coverage. Tombstones/unknowns cannot be GC'd to free funds. At capacity, refuse new work and surface reconciliation debt. No latency/RSS or hard real-time guarantee was measured.

Acceptance: **engineered** dimension algebra, exact gate membership and public transaction capabilities; **fixture-verified** two-controller reservation race, fair-service trace, cap reduction, boundary-crossing request, unknown over rollover, duplicate correction, child-inclusive dedupe, broker generation loss and partial prepare crash with independent oracle; **live-executed** actual store/process/broker failover with finite manifests and preexisting T3/H3 gates; **public** foreign-loop controller using only injected ports. C1/round 2: finite accounts, all required gates and one active local controller; C2: coordinated placement, scheduled allocations and remote enforcement. Supports T1/T2/T3/T7; weakens T9/T10 until transaction and small-core execution evidence exists.

## 5. Part W3-C — isolated workspaces, admitted participants and verified candidates

### 5.1 Responsibility, alternatives and public contracts

This part creates a workspace bound to an immutable snapshot, runs a participant under the admitted envelope and validates its candidate. The root run header exists **before** workspace preparation so preparation itself can be a recorded R3 effect. The participant has not started at that boundary. Reject a shared mutable checkout and “done because agent said done.” W1 worktree/result contracts, R4 world-binding/recovery and H3 scoped supervision are the accepted design alternatives; Symphony's reusable directory recipe remains source context (`openai/symphony@be10a1b79df7:SPEC.md#L851-L886`; `openai/symphony@be10a1b79df7:SPEC.md#L888-L901`). W3 chooses a new isolated workspace generation for a changed activation; reuse is explicit, not an automatic dirty-directory shortcut.

```ts
interface WorkspacePort {
  prepare(request: { workspace: WorkspaceId; repo: RepoRef; base: CommitId;
    inputManifest: Digest; preparation: AdmittedComponentRef | null;
    expected: 'absent' | WorkspaceReceipt }, effect: CurrentEffectContext): Promise<WorkspaceReceipt>;
  inspect(ref: WorkspaceId, cap: InspectCap): Promise<WorkspaceState>;
  seal(request: SealRequest, effect: CurrentEffectContext): Promise<CandidateReceipt>;
  retire(request: CleanupRequest, effect: CurrentEffectContext): Promise<CleanupReceipt>;
}
interface CandidateReceipt {
  candidate: CandidateId; activation: ActivationId; root: QualifiedRun;
  workspace: WorkspaceId; generation: UInt; base: CommitId; head: CommitId;
  tree: Digest; diff: QualifiedContent; result: QualifiedContent;
  verificationBinding: Digest; manifest: Digest; unknownEffects: QualifiedEffectRef[];
}
interface VerificationPort {
  verify(candidate: CandidateReceipt, contract: VerificationContractRef,
         envelope: VerificationBudget, context: CurrentEffectContext): Promise<VerificationReceipt>;
}
interface ParticipantPort {
  admit(binding: AdmissionBinding, workspace: WorkspaceReceipt): Promise<ParticipantBinding | Refusal>;
  start(binding: ParticipantBinding, run: QualifiedRun, input: QualifiedContent): Promise<ParticipantHandle>;
  stop(handle: ParticipantHandle, reason: StopReason, operation: OperationId): Promise<ScopedStopReceipt>;
}
```

Standalone: an adopter supplies a custom coding loop as `ParticipantPort`, a filesystem/workspace provider and verifier, receiving a candidate receipt without any PR connector or product UI. Workspace-only adoption is allowed through its effect port with explicit absent features; it cannot claim fleet admission merely from successful directory creation. A no-write participant can submit a patch artifact, which is applied only as a separately decided preconditioned workspace effect before verification.

### 5.2 Workspace identity, creation and preparation

Persist WorkspaceId and generation before prepare. Domain uniqueness is `(StoreBinding, FleetId, ItemId, ActivationId, workspaceGeneration)`; a scoped opaque directory name maps to it. Display issue identifiers never become raw paths. The R3 create intent has `(rootRunId,effectOrdinal)` and immutable argument digest; its same key survives retry/takeover. The workspace service uses a durable create receipt/index, atomically claims the intended generation and probes its exact ownership manifest. Existing identical owned state returns its receipt. A directory with no matching manifest, mismatched input/base, symlink/reparse ambiguity or another owner's identity is a conflict, never adopted/deleted because its name looks right.

The workspace is outside control/ledger/keystore/config roots, has a canonical confined root, separate participant HOME and explicit environment allowlist. Git repository/commit identity, submodule and large-file fetch policy are admitted inputs; remote URLs/redirects and config aliases cannot bypass allowed origins. Creation/population uses bounded `WorkspacePort`/`GitPort` operations, not a controller shell that interprets issue strings. Disable unadmitted repo hooks, credential helpers, external filters, arbitrary Git configuration and inherited global system/user configuration; an admitted feature requiring one names its executable digest, authority and resource bound. Secrets never enter the workspace clone or participant environment by default. Temporary capture/manifests use encrypted custody; provider/participant persistent files must meet H3/L6's declared capture boundary.

A preparation component has explicit input tree/digest, permitted paths/egress, exact dependencies with release-age review, finite time/network/storage limits and decided effects. A repo script is not trusted because the work item requests it. Failure holds/quarantines the partial workspace for bounded reconciliation; deletion needs its own current cleanup authority and ownership proof. Do not run a privileged hook to repair it. Read-only base cache sharing may be admitted only with a proven immutable boundary; participants never write one another's working trees.

Workspace reuse is allowed only when the same accepted binding and expected manifest/head/cleanliness are verified and there are no live writers or unresolved effects. A changed plan/input/base normally creates a fresh workspace generation. Carrying a candidate into a new attempt is an explicit provenance-qualified input with current read/export rights, not “same task, therefore same state.” A dirty/untracked/human-modified workspace produces `workspace_conflict` and retains content; never hard-reset, clean, force-checkout or delete to make a test pass.

### 5.3 Participant admission and lifetime ownership

A fleet activation starts a finite **root** run for its authorized principal, with causes/correlation to the item and activation. It has no fake parent pointing at the long-running controller process. Ending the CLI/pump or another submitting run does not terminate an independently mandated root, nor does it authorize continuing an ordinary child after its parent. Durable independent work needs the explicit principal-scoped finite mandate before submission (R5 §5); a model/child cannot detach itself into a fleet job to evade W1 carving. Nested work inside that root uses W1 children and terminates/cancels bottom-up with the root. Recovery first folds the activation and root via R4/R5, then reattaches children; fleet never independently wakes a suspended descendant.

Before launch, bind exact native/hosted participant executable, adapter, model/config, protocol revision, sandbox/backend, authority generation, secret route, price snapshot and verification contract. Required H3 rule evidence must match that tuple and operation scope. A digest proves identity, not current permission. Hosting launches the whole harness and descendants inside the admitted sandbox with independent broker/resource enforcement; observe-only caps or unknown hidden concurrency cannot satisfy hard fleet limits. Missing enforcement refuses, never fallback to a looser harness. Model traffic and external effect credentials use host-side bounded ports; foreign internal tools remain reported effects with their stated fidelity, never silently relabelled native R3 effects.

Unattended approval defaults remain typed deny; requests cannot stall indefinitely. A configured principal approval route is an explicit profile with original absolute deadlines; comment text `approved`, issue assignment or a model reviewer cannot become a principal/human-interactive answer. Every forward rechecks current grants/fidelity/budget. H3's named weaker modes require separate admission and cannot waive Q-41/Q-48 floors. A paused event loop does not disable the independent broker or deadline gate.

Switching harness/model is a named new attempt/plan with an explicit handoff artifact listing source run/session, accepted snapshot, verified candidate state, known/unknown effects, provenance, missing context, trust label and remaining funding. Stop/fence the old placement and reconcile effects before the new effect-capable attempt. Foreign session state is never declared equivalent to the new participant's state; exact compatible reattach is different from a handoff. Historical approvals do not transfer. Preserve old spend/counters/holds and inherited comparison annotations; a “cheaper model” choice cannot restart windows. Native in-plan persona changes can retain W1's narrower semantics only when identity, authority and budget truly remain within that bound plan; fleet-level participant replacement uses the new-attempt rule.

### 5.4 Verification and candidate binding

The participant may produce a structured candidate result or typed failure. A natural-language success is only content. Seal the workspace only after scoped writer stop/quiescence and a matching expected head/tree. Candidate names source snapshot, base/head, diff manifest, plan and verification-policy digests, produced artifacts and unresolved effects. Content is encrypted by reference; the view renders only through current scoped authority.

The verifier comes from the independently admitted definition, not candidate-edited tests or a repo prompt. It checks schema, allowed file/change scope, resolved path/diff integrity, required bounded tests/build/static checks and policy-specific evidence against the exact sealed commit/tree. Test commands still run through sandboxed admitted execution with their own counters and cost. Baseline trusted verifier assets are separated from candidate-controlled assets; changes to tests do not redefine required pass criteria. No PR secret or publisher grant enters the participant/verifier merely to run tests. Failed, unavailable, timed-out and not-run checks are distinct; none becomes pass. No full test/tool implementation is selected here.

A verification receipt binds candidate digest, verifier/code/environment digest, actual input tree, tests selected, bounded results/evidence, time, budget and outcome. New candidate HEAD, human edit, base HEAD movement, recipe/verification change or material work-item revision invalidates dependent publication eligibility. For C1, pause and propose a new snapshot/reverification; no automatic rebase or blind merge. A policy may permit a known base moving forward without rebase only if its admitted verification contract explicitly proves the required comparison still applies; absence defaults to stale candidate. A signature on an old report cannot approve different bytes.

### 5.5 Events, transitions, failures, resources and acceptance

Fleet control links to native `effects.*`, `hosting.*`, `budget.*` and root terminal facts rather than duplicating them. New linking events: `fleet.workspace.bound/conflicted`, `fleet.participant.bound/handoff`, `fleet.candidate.sealed`, `fleet.verification.recorded`, `fleet.candidate.invalidated`. Fields are qualified IDs/digests, finite reason enums and encrypted artifact references. Workspace/participant/verifier ports produce scoped receipts; admission, publisher, recovery, T3 and authorized inspection consume them.

```mermaid
stateDiagram-v2
  [*] --> RootCreated: durable start receipt
  RootCreated --> PreparingWorkspace: admitted prepare effect
  PreparingWorkspace --> WorkspaceHeld: dirty wrong owner or uncertain creation
  PreparingWorkspace --> ParticipantAdmitted: manifest and governance pass
  ParticipantAdmitted --> Running: current launch gate
  Running --> Stopping: completion cancel revoke deadline or failure
  Stopping --> Held: compute or external outcome unknown
  Stopping --> Candidate: stopped and sealed exact tree
  Candidate --> Verifying: admitted verifier
  Verifying --> Verified: required checks pass on same tree
  Verifying --> Rejected: fail unavailable or not run
  Verified --> Stale: changed source base or candidate
  Verified --> PublicationProposed: fresh checks and publish intent
```

A crash after root header before workspace prepare recovers the same root and intent. A crash after workspace creation before receipt uses exact create manifest/probe; no duplicate directory or deletion of unrelated data. A revoked principal stops later effects; a separately authorized recovery owner may inspect/reconcile without acquiring blanket task authority. Root terminal status never proves a hosted command or provider job stopped. Keep H3 stop receipt fields separate: turn, actual compute, external effects, accounting and reconciliation owner. Failure transfers surviving holds through the converged control stream or remains held; no post-terminal append to the run.

Resources: finite root/child/model call/time/byte bounds from admission; one isolated writable workspace per active generation; storage remains charged while retained or quarantined; preparation/verification have separate finite allocations; at most one writer per workspace/repository lane in the initial recipe. Startup latency, worker memory, correctness and task success are unmeasured. No downloads, Docker or hosted jobs ran in W3.

Acceptance: **engineered** exact workspace/participant/verification binding; **fixture-verified** wrong ownership, path escapes, hostile config/hooks, dirty workspace, changed base/head, revoked grants after approval, lost create receipt, participant switch and creator-exit versus parent-exit traces; **live-executed** actual local sandbox and admitted participant tuple, including descendant-stop and verification-tamper tests; **public** custom loop/workspace/verifier adopter with no product-private API. C1/round 2 local workspace/native and individually gated hosted participant; C2 remote lifecycle. Supports T1/T2/T3/T4/T6/T7; weakens universal T4 equivalence and T9 performance claims; supports T10 only with the bounded local slice.

## 6. Part W3-D — publication, tracker mutation and cleanup reconciliation

### 6.1 Responsibility, alternatives and effect ports

This part takes a current verified candidate to a **proposed** PR, records its external receipt and synchronizes bounded tracker state. It does not decide the candidate is good by model vote, auto-merge by default, or treat remote success as local receipt. Arbitrary `gh`/Git shell strings in the controller are rejected; admitted ports expose normalized operations and finite resource scopes. An adopter can use `publish.propose` to obtain an immutable reviewable intent without executing external writes, then bind a custom forge implementation to the same effect/reconciliation kit.

```ts
interface GitPort {
  createOrAdvanceRef(request: { repository: RepoRef; ref: BoundRef;
    expectedHead: CommitId | 'absent'; candidateHead: CommitId; operation: DomainOperationId },
    gate: CurrentEffectContext): Promise<GitReceipt | EffectUnknown>;
  inspectRef(request: BoundRefQuery, gate: CurrentEffectContext): Promise<RefObservation>;
}
interface ForgePort {
  profile(): ForgeCapabilities; // idempotency, CAS, consistency, lookup, rate/size bounds
  propose(candidate: CandidateReceipt, checks: VerificationReceipt): PublicationIntent;
  createProposal(intent: PublicationIntent, gate: CurrentEffectContext): Promise<PRReceipt | EffectUnknown>;
  reconcile(intent: PublicationIntent, gate: CurrentEffectContext): Promise<Applied | NotApplied | Indeterminate>;
}
interface TrackerMutationPort {
  mutate(request: BoundTrackerMutation, gate: CurrentEffectContext): Promise<TrackerReceipt | EffectUnknown>;
  reconcile(request: BoundTrackerMutation, gate: CurrentEffectContext): Promise<Applied | NotApplied | Indeterminate>;
}
interface CurrentEffectContext {
  effect: QualifiedEffectRef; argumentDigest: Digest; recoveryPlan: Digest;
  operation: DomainOperationId; controller: CurrentControlGeneration;
  runFence: CurrentRunFence; authority: CurrentDecisionRef;
  funding: ReservationRef; windowGates: GateReceipt[]; deadline: Instant;
}
```

The references above are trusted injected capabilities, not client-constructed bearer structs. Ports reauthenticate/revalidate through current authority and journals. Final names/schema belong to X1. Forge profiles are operation-specific: a reliable read API does not establish idempotent create/comment/merge behavior. GitHub C1 mutation support cannot advertise any unverified strong precondition; the live conformance gate selects the actually supportable operation subset. Read-only and proposal-only adoption remain useful if write support is unavailable.

### 6.2 Stable domain operations and actual forwarding authority

| Operation | Immutable domain identity and binding | Recovery guarantee required |
|---|---|---|
| Workspace create | `(scope,fleet,item,activation,workspaceGeneration,create)`; exact repo/base/input/preparation manifest | Service-owned unique manifest/receipt with create-if-absent; different arguments conflict. R3 effect key is separately `(root,effectOrdinal)`. |
| Remote branch create | `(scope,activation,publicationGeneration,branchCreate)` plus admitted forge/repository and opaque chosen ref, expected absent and candidate SHA | Target atomic ref precondition or proven idempotent same-target behavior. Existing ref must match owned mapping and exact expected content; branch name alone proves no ownership. |
| Branch advance | New domain operation linked to publication with expected old SHA and exact new SHA | Atomic compare/update or supported safe fast-forward plus current expected-state contract; human edit/conflict refuses. No unconditional force push. |
| PR create | `(scope,activation,publicationGeneration,proposalCreate)` bound to repository IDs, head ref/SHA, base ref/SHA, candidate/verifier, body digest and exact audience | Documented target key if available; otherwise R3 irreversible at-most-once dispatch, receipt/reconciliation and durable uncertainty. A metadata marker enables lookup, not target dedupe. |
| Tracker status/link/comment | `(scope,item,acceptedRevision,publicationGeneration,mutationKind,ordinal)` plus expected provider state/revision, target object and full payload digest | Prefer idempotent desired-state + actual CAS. Non-idempotent append/comment remains at-most-once with lookup/hold; never classify all `update` endpoints idempotent. |
| Cleanup | `(scope,workspace,generation,retirementOrdinal)` plus exact owned path/object/manifest, expected head and no-live-writer proof | Decided scoped effect; stale manifest or human changes refuse, no broad filesystem deletion. |

Domain operation IDs are opaque persisted values with a unique semantic key, not new UUIDs on retry; user-visible ref names can encode opaque IDs but not sensitive titles. Persist the operation→R3 effect mapping and immutable arguments before dispatch. A recovery attempt keeps the original effect ordinal/key and domain identity. A model re-proposal is recognized against the item's unresolved-operation index; it cannot bypass the hold with a new effect ordinal. Changed arguments require a new explicitly admitted intent only after the old operation's world outcome is reconciled or an explicitly permitted non-overlapping path is proved.

**Actual mediated boundary:** before forwarding any credentialed bytes or starting Git, the port checks current tenant/principal generation, mandate, controller generation, run fence, exact operation/arguments, item/publication state, approval binding, required fresh source/base observations, window/account receipt, sandbox/egress enforcement and original deadline. The gate serializes authorization with revocation/generation changes using the admitted authority journal; stale prepared callers are refused even if their local lease timer says valid. The broker never gives the controller/participant a reusable raw credential. Ref/PR/tracker scopes are target-specific; redirects or repo changes need new admission.

R3 intent/decision and dispatch marker commit before the external call; target receipts settle before dependent action or claimed success. Authority is evaluated at the **actual forwarding admission point**, not just the earlier marker. A revoke after forwarding cannot retroactively undo remote acceptance: record the race, block later work and reconcile. Local generation checks cannot fence an already transmitted request at a provider that has no generation support. Independent gate failure is deny; it never falls back to unmediated controller shell. These constraints are part of the X1/X3 implementation gate, not proof that a local lease alone solves TOCTOU.

### 6.3 Proposed PR and tracker lifecycle

1. Require exact verified candidate, no unresolved effect that invalidates it, current source eligibility, admitted repository/base/ref and explicit publication/disclosure grants. Resolve current target HEADs through bounded observe effects. An approval preview names source revision, candidate diff, verification, head/base, target visibility, body and effect scope; changing those bindings requires fresh review.
2. Create/advance only the owned branch through its preconditioned operation. Record actual remote SHA/receipt. Human edits, branch deletion/recreation or changed base conflict; do not overwrite or silently verify a different tree.
3. Create a draft/proposal PR only where the adapter's admitted capability supports it. If draft capability is unavailable, default to proposal-only unless a principal separately authorizes the supported ordinary-PR mode. Commit the PR identity/URL as scoped encrypted content plus structural opaque receipt; a request sent is not `PR created`.
4. Perform tracker link/status changes only as separately scoped effects with the accepted revision/expected-state precondition. This is a saga: PR success with tracker failure is `proposal_created_tracker_pending`, not rollback or duplicate PR creation. A remote human close/merge/edit is observed as external action, preserving actor/provenance where available.
5. The workflow reaches `awaiting_review` after durable PR/proposal receipt and required tracker disposition, with any unresolved nonessential mutation shown separately. It reaches `completed` only under the admitted completion policy (for example verified proposal delivered or principal-accepted external merge). Tracker `closed` alone is cancellation intent, not this completion evidence.

Automatic merge is **absent from C1 defaults**. A later explicitly granted scoped merge policy must name repository, exact candidate/base expectations, required verified checks/reviews, authority class and finite effect/budget bounds, with its own idempotency/reconciliation evidence. An item mentioning “merge when green” cannot enable it. Merging, rebasing, closing someone else's PR, deleting remote refs and undoing settled writes are distinct consequential effects, not cleanup side effects.

A lost PR/comment response remains unknown. Bounded probes can positively identify the exact operation through receipt, immutable marker, target identity and payload/head/base match. Multiple matches or a human-edited marker yields conflict/indeterminate. An eventually consistent empty search never proves not-applied. Retry is allowed only with sound unaccepted proof **and** proof the old request cannot still apply, or with target idempotency under the original key. Merely killing the local Git/client process, passing a timeout or observing no branch yet does not supply remote proof. Otherwise `needs_attention` retains publication lock, accounting/resource holds and the original intent. Principal reconciliation is a recorded evidence-bearing attestation under S7, not a model conclusion or permission to contradict known remote evidence.

### 6.4 Cleanup while work is live and custody limits

Workspace retention is independent of tracker state and run terminal status. Default cleanup waits for scoped compute stop, all child writers stopped/reconciled, no live publish/verify reader, no unresolved effect whose evidence needs the workspace, successful candidate/receipt retention under custody, and a fresh manifest/head/ownership check. A terminal source event merely requests retirement. Dirty or human-edited workspaces quarantine for review, with a bounded storage allocation and finite review deadline; expiry blocks new storage/starts and escalates, not destructive garbage collection of uncertain evidence.

Cleanup is its own effect with a receipt; a failed removal remains retained/charged. Post-terminal cleanup/accounting belongs in the fenced recovery/control stream linked to the root; never append after its terminal event or fabricate a child that outlives it. Release only proven stopped/unused capacity; remote sandbox stop billing, unknown provider jobs or undeleted artifacts retain their respective holds. An authorized cleanup operator has narrow deletion/reconciliation rights, not blanket plaintext access. Never prune shared Docker/resources, broad-reset a repository or remove paths based only on a tracker label.

Publication is explicit plaintext disclosure to a named forge/audience, with content.export decision, payload/diff scope, recipient and retention residual. Encryption at rest in Heniochos does not erase provider copies or human downloads. Record copy/export lineage before bytes leave; local erasure destroys/zeroizes scope keys and applies L6 copy governance, while external deletion remains verified/acknowledged/unsupported/unknown as evidenced. A private-to-public repository visibility change invalidates the prior disclosure binding; no automatic wider export.

### 6.5 Events, transitions, failure, resources and acceptance

Linking events: `fleet.publication.proposed/recorded/held`, `fleet.tracker_sync.recorded/held`, `fleet.review.observed`, `fleet.cleanup.requested/recorded/held`, `fleet.item.completed`. Actual side-effect authority remains `effects.*` plus adapter receipts and T3 holds. Body text/diffs/remote identifiers that disclose user information use encrypted refs. Event consumers cannot turn `proposed` or `sent` into settled success. The reconciler produces read evidence; only the effect/control authority resolves it.

```mermaid
stateDiagram-v2
  [*] --> Proposed: exact candidate and preview
  Proposed --> Refused: current authority or precondition fails
  Proposed --> BranchReady: branch effect settled
  BranchReady --> SendingPR: durable irreversible marker
  SendingPR --> PRRecorded: exact remote receipt committed
  SendingPR --> PublicationHeld: lost or conflicting result
  PublicationHeld --> PRRecorded: positive authoritative reconciliation
  PublicationHeld --> BranchReady: sound not-applied and old attempt fenced
  PRRecorded --> TrackerPending: separate mutation intent
  TrackerPending --> AwaitingReview: receipt or explicit pending disposition
  TrackerPending --> TrackerHeld: uncertain mutation
  AwaitingReview --> Completed: admitted completion evidence
  AwaitingReview --> Stale: human source head or base change
  Completed --> Retiring: no-live-writer and retention checks
  Retiring --> Retained: conflict unknown or custody obligation
  Retiring --> Retired: scoped cleanup receipt
```

Resources: finite network requests/bytes, output/ref/body sizes, target-rate quotas, max three reconciliation probes per automatic cycle and finite absolute reconciliation deadline; then meaningful attention with durable held state. Future authorized evidence may resolve a hold after automatic retry stops. Do not quietly discard unknown records to meet storage cap. Proposed PR body/diff limits use bounded references and explicit disclosure; an oversized candidate is rejected/split only through a new task plan, not silently truncated.

Acceptance: **engineered** per-operation capability/class/probe tables and exact key/argument bindings; **fixture-verified** crash before/after each marker/remote commit/local receipt, stale forwarding generation, eventual empty search, duplicate PR/comment attempt, human branch edit, tracker conflict and cleanup-with-live-child mutants; **live-executed** an operator-authorized disposable repository/tracker at the exact adapter version, with actual receipt loss and revocation/stop evidence; **public** separate forge adopter demonstrating proposal-only and governed writes through public ports. C1/round 2: proposal/PR under demonstrated adapter subset, no auto-merge; C2+: additional forges, remote cleanup and separately admitted merge automation. Supports T1/T2/T6/T7/T8; weakens any exactly-once or universal cloud-agent claim; T10 supports only the narrow initial recipe.

## 7. Public surfaces, event envelope and tier boundary

Proposed CLI commands `fleet validate`, `fleet inspect`, `fleet pump`, `fleet pause`, `fleet cancel`, `fleet reconcile` and `fleet proposal` are thin clients of the public contracts, not a separate execution engine. Validation never installs or launches work. Pump explicitly starts admitted work under the chosen finite mandate. A web table shows item/snapshot/attempt, source freshness, queue reason, root/run link, candidate/verification, PR state, known cost plus holds, original expiry and required action. The UI separates “source closed,” “run stopped,” “proposal created,” “tracker sync pending,” and “reconciled.” A held row has no misleading retry button that creates a new operation. Reconcile and retry controls need current principal authority and exact immutable review content; display metadata is tenant/store scoped.

```ts
interface FleetEventBody {
  schema: 'heniochos/fleet-event@1'; fleet: FleetId; item?: ItemId;
  snapshot?: QualifiedControlEvent; activation?: ActivationId; attempt?: UInt;
  binding: Digest; cause: QualifiedEventRef[]; operation?: OperationId;
  state: FleetState; reason: FleetReason; receipt?: QualifiedEventRef;
  content?: QualifiedContent; // no arbitrary user strings in structural reason/state fields
}
interface FleetView {
  through: QualifiedControlCursor; lag: ProjectionLag; policy: Digest;
  items: BoundedItemViews; budget: BudgetView; windowViews: WindowView[];
  sourceCoverage: CoverageView[]; holds: BoundedHoldViews; next?: Instant;
}
```

The R2 envelope remains authoritative for schema/sequence/causality/mediation; this is a proposed body schema for the R5 trusted control stream, not a competing ledger. Event kinds enumerated in §§3–6 require X1 registration and bounded serializer/closure sizing. Source results stay reported/observed, admission decisions mediated, and pure queue derivations labelled derived. No sensitive item title, raw branch name, token or payload is placed into trace labels. Per-run sequence is not a global cross-stream order; links and conditional transactions carry causality. Subscriptions acknowledge committed events and reauthorize scoped cursor/receipt access after revocation. T3 canonical cursors, not UI freshness, govern dispatch.

| Slice | C1 / round 2 | Later boundary and reason |
|---|---|---|
| Source | Explicit local input and one GitHub Issues polling profile with bounded scan/target refresh | Linear/GitLab/Jira/Asana need their own revision/auth/rate/mutation evidence; no inherited Symphony adapter proof |
| Control | One local active controller, persisted CAS/queues/holds; manual or adopter-owned pump | C2 generic R5 webhook/recurring daemon and distributed placements after control/fencing conformance |
| Workspace | Local isolated workspace; native participant; individually admitted Codex/Claude/ACP tuple only after H3 gates | C2 remote sandbox/cloud-agent job with evidenced identity, credential, billing/stop/reconciliation capabilities; unsupported service remains refused |
| Cost | Finite lifetime account, fixed/rolling gates and exact concurrent exposure; no unpriced hard-budget claim | C2 scheduled finite replenishment and broader resource/provider billing; never infinite auto-renew |
| Output | Verified candidate and proposal; optional preconditioned branch/draft PR and bounded tracker link in proved adapter subset | Further forges, automatic merge or cross-repository campaigns need separate scoped policy and evidence |
| Product | Public SDK first; small CLI/table inspection/control | Full Kanban editor/visual workflow designer, hosted fleet SaaS and multi-tenant hostile-host isolation are outside this C1 recipe |

C0 receives no fleet dispatcher and no automatic external tracker writes; existing ledger/authority/effects/budget/sandbox parts remain reusable. C1 is gated by **minimum real composition**, not an assertion all listed connectors have shipped. X4 may defer optional tracker mutation/hosted participant cells while retaining explicit proposal-only mode; it must not relax first-write custody, actual effect gates or aggregate budgets to label a larger slice C1.

## 8. Concrete failure traces and verification ladder

These are **engineered traces and planned assertions**, not executed fixtures or measured results.

| Trace | Sequence and required terminal/held facts |
|---|---|
| FT-1 duplicate controllers | A and B select one item; A reserves, B sees binding/CAS conflict; one activation/start operation wins. A dies after target header before control receipt; recovery retries the identical operation and binds the existing root. No second root/carve. Losing prepared receipts release only with no-dispatch proof. |
| FT-2 stale holder at effect | A holds an old marker and pauses; B raises generation and begins recovery; A resumes at Git/broker port. Port's current-generation gate refuses A before forwarding. If A forwarded before cutover, B records in-flight uncertainty and never treats local lease expiry as remote stop proof. |
| FT-3 crash after remote PR commit | Branch receipt exists; create marker commits; provider creates PR; reply lost; root/controller crashes. Reconciler keeps item/publication/cost hold, positively finds exact PR and settles original intent once. Eventual empty search stays indeterminate; it cannot trigger another POST. |
| FT-4 issue edit/close/reopen | Root runs snapshot S1; source edit yields S2 and invalidates publication; close requests root/children stop; reopen S3 has no automatic new money. Old uncertain write blocks overlapping S3 publisher; new plan uses remaining same item/fleet account only after reconciliation. |
| FT-5 revoked principal after approval | Human approves exact PR preview; principal/grant revoked before forwarding; current gate refuses. Successful approval receipt remains historical. A recovery service can record later target evidence only under its own scoped authority, never reuse revoked publication permission. |
| FT-6 human branch/base/workspace edits | Verified candidate H1/base B1; human advances branch to H2 or base to B2, or changes untracked workspace files. Expected-state check rejects publication/cleanup; preserve human changes; new admitted candidate/reverification required. No force push/reset. |
| FT-7 unknown across cost window | Two requests race at 7.00 available; only one 4.00 reservation wins. One old 8.00 hold crosses both rolling age and fixed boundary; remains carried, no new-window wash. Late final/correction applies once to original charge; lifetime and window oracle agree. |
| FT-8 hosted child survives interrupt | Participant reports turn ended; a descendant command remains. Actual scoped stop is unknown/surviving, live slot and resource holds stay; hard-stop/reconcile under H3. Root cannot claim all stopped or clean workspace from the acknowledgement alone. |
| FT-9 controller off / restart | Stored queue/retry/deadline persists while no pump runs. On return, evaluate current time/authority/cursors; record real late processing time, no fabricated historical timer event. Expired work cannot renew its deadline. Recover root before child. |
| FT-10 restore or key loss | Restored StoreId/epoch invalidates old sessions and schedules; reconcile remote accepted operations before activation. Lost/erased content refuses reconstruction; historical digest/PR URL is not authority to fetch private payload back. Existing holds survive backup divergence until evidenced. |
| FT-11 full journal at failure | Admission reserved exact closure profile; oversized result is retained behind bounded encrypted manifest/ref and fails typed, never reruns tool for a smaller result. Storage outage blocks new dispatch and holds same commit identity. Missing post-terminal stream prevents claimed settlement. |
| FT-12 source outage / queue fairness | One source times out and another is eligible. Persist bounded backoff and rotate fair cursor; do not hold global scheduling loop on the failing source. Existing local work follows explicit stale policy; no source-sensitive publish with stale eligibility. |

| Verification gate | Layer and evidence required | Owner / status |
|---|---|---|
| VF-1 contracts and independent oracles | **engineered:** schema/state/authority review; exact money/window membership oracle and unique-operation model; closure size against actual schema bounds | W3 proposal supplied; X1/X3 convergence open |
| VF-2 deterministic protocol fixtures | **fixture-verified:** source permutations, conflicting IDs, poll omissions, two controller CAS races, every FT trace; injected kill points before/after durable commit and external commit; negative mutants must be caught | X3/X4 future execution, not run here |
| VF-3 actual ports and recovery | **live-executed:** real durable store, separate controller/gate processes, sandbox and installed participant tuple; actual process loss, lease revocation, descendant stop, finite accounting and custody evidence | X4 plans bounded C1 round; inherited R3/R4/T3/H3/L6 obligations remain independent and open where not satisfied |
| VF-4 authorized forge/tracker | **live-executed:** operator-approved disposable repo/item, exact admitted API profile, read/edit/close/reopen, PR receipt loss, conflicting human branch update, tracker mutation reconciliation, cleanup; finite call/cost/time/byte manifest | OBS-W3-001; no external writes or test accounts authorized in this unit |
| VF-5 public standalone composition | **public:** separately installed consumer supplies custom participant/source or proposal-only forge using documented public ports; CLI/web exercise same endpoints, published fidelity/uncertainty limits | OBS-W3-002; no public release claim before live gates |
| VF-6 landscape currency | Current W3 targeted read retained; **after-wave-3** delta and required Symphony sections at then-current pin | OBS-P8-005 remains open to X5; this pre-gate readout is not a substitute |

No new executable test harness was necessary for this source/design-only unit. Citation/CSV/hygiene checks validate the note's provenance and routing, not runtime semantics. O1 must preserve that distinction when converting acceptance criteria to canonical requirements.

## 9. Routed rows, accepted-note questions and theses

| Routed row / original obligation | Disposition and resolution anchors |
|---|---|
| FND-R5-005 — authenticated source identity/bounded replay before finite run admission | W3 integration design supplied in §§3.2–3.4/4.2/4.4–4.5/7; keep **open**, preserving the original claim and W3 landing while routing remaining control/window/effect transaction convergence to X1/X3. No terminal disposition for unfinished downstream work. |
| OBS-P8-005 — Draft v1, retry/session persistence, non-Codex runner; earliest **After wave 3** | Current independent delta/readout in F1/F2 and refresh artifact: no manifest delta; inspected scope unchanged. Recipe adopted with changed authority/durability contract. Proposed owner X5 for required after-wave-3 readout; **open**, original question/readout/evidence/blocked recipe scope preserved. Re-ownership is not satisfaction. |

| Accepted-note question | Answer |
|---|---|
| P8 open question 6, first sources and WORKFLOW contract | §0/§3.4/§7: local explicit items + GitHub Issues polling first; additional trackers later; retain exact versioned prompt/data recipe, reject executable/policy-bearing WORKFLOW-as-authority. |
| R5 open question 5, source/cursor/definition/quota/goal binding | §§3.2–3.3/4.2–4.5: source/epoch/tenant identity, immutable snapshot, finite principal mandate, exact account/window/permit receipts; no second execution state. |
| W1 open question 12, independent run lifetime | §5.3: finite mandated fleet root can outlive its submitting process; background child cannot outlive parent; no detach escape. |
| U4 open question 11, trigger start/auth | §3.3: admitted authenticated ingress, durable receipt before ACK, digest resolved before enablement; stable U4 start operation after acceptance. Generic webhook daemon remains C2 with R5. |

| Thesis | Design effect and limit |
|---|---|
| T1 | **supports** one ledger/control/run/effect/account record with qualified causal links; physical transactional seam still needs proof |
| T2 | **supports** independent deterministic current gates, sandbox/custody floors and conservative holds |
| T3 | **supports** harness/model/config as named plan/attempt factors with continuous funding; no outcome advantage measured |
| T4 | **supports** governed hosting; **weakens** claims of equivalent opaque internal state/stop/approval fidelity |
| T5 | **supports** explicit profile assumptions, stale-source policy and unknown capability debt |
| T6 | **supports** independent candidate verification as a publication prerequisite, rather than model success text |
| T7 | **supports** injected ports and independent proposal-only/source/workspace/controller adoption |
| T8 | **supports** a narrow integration recipe; differentiation/live usefulness remains an unexecuted public gate |
| T9 | **weakens** any unqualified systems claim until real CAS/gate/custody/stop tests pass; pseudo-types are not performance evidence |
| T10 | **supports** a one-source local C1 slice; **weakens** a first-round all-trackers/cloud-fleet scope because its gates multiply |

## Question coverage

| # | Unit question or required deliverable/acceptance | Answered in | Status |
|---|---|---|---|
| Q1 | How issue → workspace → PR fleets work, including admission/concurrency/cost/reconciliation and comparator patterns | §§2–8; F1–F7 | answered as proposed design; runtime/API guarantees stay explicitly gated |
| Q2 | Which parts are C1 versus later | §0, per-part acceptance/tier paragraphs, §7 | answered; X4 final sizing pending |
| D1 | Design note with fleet controller model and tiering | Four parts, public ports, events/state diagrams, lifecycle and tier matrix | answered |
| A1 | Admission and cost controls are deterministic code, not model judgment | §§3.4/4.2–4.5/6.2; REQ-ORC-300–334 | answered as design requirement; no product code created |
| D2 | Per-part responsibility/alternatives/interfaces/standalone/data/state/producers/failure/security/resources/acceptance/tier/theses | §§3–6, each full part | answered |
| R1 | Every dispatched finding/observation and accepted-note question | §9 and exact proposed superseding rows | answered; outstanding readout/transaction work remains open |
| O1 | OL-010 and OL-111 | F1–F7; root/child ownership, deterministic gates and finite typed exits | answered as proposed requirements |

## What I did not examine

1. **Live tracker/forge/PR mutations, authenticated end-to-end read permissions and cloud agents.** No calls were authorized/executed. Observation obligation OBS-W3-001 to X4; exact provider capabilities must be proved before a write profile ships.
2. **After-wave-3 Symphony refresh.** Current read is preliminary within wave 3, not the required future readout. Preserve OBS-P8-005 open to X5 with original earliest readout and evidence text.
3. **Symphony alternative tracker adapters, Phoenix dashboard, HTTP handlers, all tests and repo agent skills.** P8's exclusion stays; W3 does not reuse their implementations. Out of scope for this narrow recipe; X5 may re-read only paths material to its original refresh, and additional adapter adoption goes through O1 scope rather than assigning completed units new work.
4. **OpenHands automation/extensions, hosted OpenHands/DigitalOcean/cloud-agent internals and new Omnigent/Helix source audits.** Accepted P8 findings are comparator context, not implementation proof. Deferred to X5 discovery/current-source check and O1 scope decision if needed; no C1 claim depends on these unexamined services. Q-34 restrictions remain.
5. **Actual store CAS, independent broker/current-gate implementation, fixed/rolling windows, custody/zeroization, local/remote stop behavior and verifier tamper resistance.** Engineered only. Deferred to X1/X3 contract convergence and X4 planned execution, OBS-W3-002; inherited evidence gates are unchanged, not satisfied by this note.
6. **Performance, fairness throughput, hardware capacity, task-success/cost benefit and dependency selection/install.** Unmeasured/out of scope for source/design-only W3. X4 sizes the finite C1 slice; no extrapolation from prior synthetic timings or claim of optimal defaults.
7. **Auto-merge, hosted SaaS fleet service, visual builder, arbitrary executable workflow import and mutually hostile shared-host tenants.** Out of scope for initial C1; optional future scope requires explicit admitted policy and its own evidence, never implicit adoption through a tracker item.
8. **Active elapsed duration across the observed inactivity/wall-clock gap.** Coordinator reported observed inactivity/wall-clock gap; cause not diagnosed; the same context was retained and a fresh heartbeat recorded at 2026-11-01T22:22:48Z. Active elapsed time is not recoverable reliably and is logged not-measured; the inactive interval is not presented as research/audit effort.

## Open questions

1. **X1:** Converge qualified fleet/control/event identities, activation preparation receipts, window-gate schema, post-terminal reconciliation owner/stream and public CLI/web methods with the accepted R5/T3/L6 contracts. No private SQL or new model-writable control stream is acceptable.
2. **X3:** Prove the prepare/conditional-activate protocol and actual forwarding gate under current authority/control generations, including orthogonal window membership, uncertain old requests and finite closure sizing. Until the capability exists, the associated parallel/write profile refuses; it is not assumed implemented.
3. **X4:** Size and schedule the narrow C1 local/GitHub-polling recipe, actual port/stop/custody/verification tests and public independent-adopter evidence. Keep optional write/hosted modes visibly unavailable where their live gates have not passed.
4. **X5:** Execute OBS-P8-005 at its original after-wave-3 readout, compare with the exact current read captured here, and route any changed Symphony contract. OpenHands automation/cloud leads matter only if scope expansion is proposed; no fresh implementation proof is inferred here.
5. **O1:** Preserve the proposal-only fallback and the distinction between engineered requirement, fixture/live evidence and public release; integrate the remaining transaction/tier decisions without promoting a held operation into success. No new operator ruling is required to finish this design note.

## Spec requirements emitted

All are proposed until synthesis. Each named layer is the required acceptance target, not evidence executed by W3.

- REQ-ORC-300 — Fleet eligibility, concurrency, fair selection, retry, verification gating and cost admission shall be deterministic outside the participant. · fixture-verified · C1 · F3/F5
- REQ-ORC-301 — Every source shall bind authenticated scoped identity, admitted repositories, epoch, finite mandate, definition digest, quotas and funding before accepting work. · fixture-verified · C1 · F4/F7
- REQ-ORC-302 — Source delivery IDs shall deduplicate within source/epoch/scope with immutable payload binding and conflict refusal; receipt reaccess shall reauthorize. · fixture-verified · C1 · F4
- REQ-ORC-303 — Tracker revisions and accepted snapshots shall remain distinct, with immutable source evidence, input/base/recipe/plan digests and local acceptance order. · fixture-verified · C1 · F4
- REQ-ORC-304 — Bounded polling shall periodically cover active local items and the admitted candidate set; omissions or partial scans shall not imply closure. · fixture-verified · C1 · F1/F4
- REQ-ORC-305 — Work-item and repo recipe content shall never grant policy, credentials, budgets, executable hooks or runtime configuration authority. · fixture-verified · C1 · F3
- REQ-ORC-306 — Recipe loading shall bind an exact admitted base blob, use bounded data-only parsing/rendering and reject executable/secret/security fields absent separate component admission. · fixture-verified · C1 · F3
- REQ-ORC-307 — Every captured item/recipe/prompt/receipt shall enter scoped encrypted custody from its first write, with separate keys, erase barriers and explicit plaintext disclosure. · live-executed · C1 · F3/F4
- REQ-ORC-308 — Material issue edits, closure, reopening and routing changes shall produce typed revisions without mutating active snapshot meaning, resetting budgets or resurrecting runs. · fixture-verified · C1 · F4
- REQ-ORC-309 — Generic webhook ingress shall authenticate raw payload delivery and source membership, persist bounded R5 acceptance before acknowledgement and enforce durable replay/epoch limits. · live-executed · C2 · F4/F7
- REQ-ORC-310 — Activation admission shall durably prepare funding/permits and perform one current conditional activation before idempotent public run start, retaining ambiguous partial holdings. · fixture-verified · C1 · F4/F5
- REQ-ORC-311 — Root start operations shall retain one persisted UUIDv7 operation ID and immutable request binding across retries and lost receipts. · fixture-verified · C1 · F4
- REQ-ORC-312 — Global/source/repository/source-state/phase concurrency shall use atomic permits including unresolved live work; tracker state edits and cap reduction shall not release capacity. · fixture-verified · C1 · F5
- REQ-ORC-313 — The fair queue shall persist source/repository service order and bounded priority aging, skip ineligible heads and retain original deadlines across restart. · fixture-verified · C1 · F5
- REQ-ORC-314 — Retry classes and delivery attempts shall have separate finite durable counters and bounded backoff while sharing original aggregate funding and expiry. · fixture-verified · C1 · F4/F5
- REQ-ORC-315 — Fleet accounting shall use T3 exact quantities, canonical charge identities/cursors and acyclic once-only funding without double-counting inclusive roots/children. · fixture-verified · C1 · F5
- REQ-ORC-316 — Admission shall preserve A−C−R conservation, every concurrent finite exposure and unknown component hold; unbounded hard-budget requests shall refuse. · fixture-verified · C1 · F5
- REQ-ORC-317 — Signed corrections shall reference original per-dimension charges and prior lineage, apply once and never resurrect settled allocations or expired authority. · fixture-verified · C1 · F5
- REQ-ORC-318 — Fixed/rolling cost windows shall gate the same canonical charge set at actual dispatch, with exact clock/index semantics and carried unresolved old exposure. · fixture-verified · C1 · F5
- REQ-ORC-319 — Window rollover, retry, reopening and participant change shall never replenish lifetime/item/root budgets without a finite recorded principal allocation. · fixture-verified · C1 · F5
- REQ-ORC-320 — Fleet operation and failure admission shall reserve exact finite journal/closure capacity and retain unresolved reconciliation records at capacity. · fixture-verified · C1 · F5/F6
- REQ-ORC-321 — A workspace shall have a durable scoped activation/generation identity and ownership manifest, with stable create effect key and conflict-safe recovery. · fixture-verified · C1 · F4/F6
- REQ-ORC-322 — Workspace population and Git operations shall use admitted bounded effect ports, confined paths and explicit config/environment/credential controls instead of arbitrary controller shell. · live-executed · C1 · F3/F6
- REQ-ORC-323 — Dirty or human-modified workspace/ref/base state shall refuse stale verification/publication/cleanup without destructive reset or silent overwrite. · fixture-verified · C1 · F4/F6
- REQ-ORC-324 — An independent fleet item shall own a finite mandated root run; nested children shall retain W1 ownership, carve and root-first/bottom-up lifecycle rules. · fixture-verified · C1 · F4/F5
- REQ-ORC-325 — Participant admission shall bind exact scoped H3 evidence and current authority, require the sandbox/broker floors and refuse unsupported required controls. · live-executed · C1 · F3/F5
- REQ-ORC-326 — Harness/model replacement shall create an admitted named attempt/plan with qualified handoff, stop/reconciliation evidence and uninterrupted accounting history. · fixture-verified · C1 · F4/F5/F6
- REQ-ORC-327 — Candidate verification shall bind independently admitted verifier evidence to the exact snapshot/base/head/tree and invalidate publication when those bindings change. · live-executed · C1 · F3/F4
- REQ-ORC-328 — Workspace/branch/PR/tracker/cleanup domain operations shall persist stable immutable identities separately from R3 effect keys and reject changed arguments under reused keys. · fixture-verified · C1 · F4/F6
- REQ-ORC-329 — Each mediated external forward shall recheck current control/run/authority generations, scope, arguments, deadline, account and window gates at the actual execution boundary. · live-executed · C1 · F4/F6
- REQ-ORC-330 — Non-idempotent uncertain publication/tracker writes shall retain holds until authoritative reconciliation; eventual absence or local timeout shall not authorize repetition. · live-executed · C1 · F6
- REQ-ORC-331 — PR creation and tracker synchronization shall be separate receipt-bearing effects with explicit partial success, conflict and held states. · fixture-verified · C1 · F6
- REQ-ORC-332 — Automatic merge shall be disabled unless an explicit scoped policy separately admits its exact authority, candidate checks and reconciliation semantics. · fixture-verified · C1 default; later optional mode · F3/F6
- REQ-ORC-333 — Cleanup shall require current ownership/manifest and no-live-writer evidence, retain human edits/unknown effects and distinguish compute stop from external/account settlement. · live-executed · C1 · F6
- REQ-ORC-334 — Post-terminal receipts/corrections shall append only to the designated qualified recovery/accounting stream with durable owner and original causal links. · fixture-verified · C1 · F4/F5/F6
- REQ-ORC-335 — Fleet controller/source/workspace/publication seams shall be independently adoptable through injected public ports, and product CLI/web shall use those same APIs. · public · C1 · F3/F4
- REQ-ORC-336 — Initial C1 shall prove local explicit/GitHub-polling composition before optional additional trackers, generic webhook service or remote/cloud placement. · live-executed · C1/C2 boundary · F1/F7
- REQ-ORC-337 — Fleet status shall distinguish source intent, accepted snapshot, verified candidate, external receipt, stop proof and known/unknown accounting without upgrading evidence layers. · public · C1 · F4/F5/F6
- REQ-ORC-338 — Source currency and inherited observation gates shall retain their original required evidence and readout, including the after-wave-3 Symphony refresh. · public · C1 recipe release gate · F1/F2

## Proposed register entries

CSV fragments are proposals only. They preserve routed claim/question wording and active downstream work. No shared register was edited.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-W3-001,https://github.com/openai/symphony,Symphony current targeted specification and runner refresh,OpenAI,2026-11-01T20:58:57Z,openai/symphony@be10a1b79df723d6d7612b5651c8522704dafb2e,specification; inspected-code,Same manifest pin independently resolved; targeted reads only; no live execution; does not satisfy after-wave-3 gate
SRC-W3-002,https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries,Validating webhook deliveries,GitHub,2026-11-01T20:59:55Z,unversioned documentation fetched at stamp,official-docs,Signature mechanism only; replay freshness and actor admission remain Heniochos obligations; no endpoint called
SRC-W3-003,https://docs.github.com/en/rest/issues/issues#get-an-issue,REST API endpoints for issues,GitHub,2026-11-01T20:59:55Z,unversioned documentation fetched at stamp,official-docs,Read surface and issue-versus-PR distinction; no authenticated or conditional-write conformance
SRC-W3-004,https://docs.github.com/en/rest/pulls/pulls#create-a-pull-request,REST API endpoints for pull requests,GitHub,2026-11-01T20:59:55Z,unversioned documentation fetched at stamp,official-docs,Documented surface and lookup filters do not prove idempotent create or eventual absence soundness
SRC-W3-005,docs/design/W3_artifacts/symphony-refresh.md,W3 Symphony refresh method and evidence limits,Heniochos,2026-11-01T22:27:50Z,local readout,local-measurement,Static source and metadata probe only; no product behavior measurement; original after-wave-3 gate remains open
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-R5-005,R5,minor,"External trigger adapters must admit authenticated source identity and bounded replay before starting finite runs under explicit definition, authority and aggregate budget bindings",open,Generic ingress seam is designed; external tracker/webhook/fleet eligibility and priority remain integration policy; no dedicated chat-channel expansion; W3 source/fleet integration designed with exact snapshots and deterministic gates; control/window/current-forwarding transaction convergence remains unfinished,W3 (external source and fleet integration); W3 completed design contribution §§3-4/7; X1 (schemas); X3 (transactions),"docs/design/R5_scheduling_triggers.md §§2.2-2.6/5.3-5.4; REQ-RUN-614, REQ-RUN-616, REQ-RUN-629, REQ-RUN-637; docs/design/W3_fleets.md §§3.2-3.4/4.2-4.5/7"
FND-W3-001,W3,major,Fleet accepted snapshots and activation/operation identities must remain immutable while actual mediated dispatch rechecks current scoped authority and generations,open,Design supplied; public control transaction and effect forwarding gate still require convergence,X1 (qualified schema and public seams); X3 (activation and forwarding atomicity),docs/design/W3_fleets.md F3/F4; §§3.2-3.4/4.2/6.2
FND-W3-002,W3,major,Fleet fixed and rolling window gates must use exact canonical charges and carry unresolved old exposure without duplicate funding or budget reset,open,T3 funding adopted and precise window extension proposed; real journal and broker proof not executed,X1 (window schema); X3 (gate and correction oracle); X4 (execution plan),docs/design/W3_fleets.md F5; §§4.4-4.6/8
FND-W3-003,W3,major,Uncertain workspace publication tracker and cleanup effects retain stable operation identities and holds until authoritative reconciliation rather than local lease or timeout inference,open,Operation-specific recovery designed; adapter capability and live fault evidence absent,X3 (effect capability/reconciliation convergence); X4 (live recipe verification),docs/design/W3_fleets.md F6; §§5.2/6/8
FND-W3-004,W3,minor,The initial fleet recipe should be local explicit items and GitHub Issues polling with optional proved publication while broader trackers webhooks and cloud placement remain later gated scope,open,Narrow C1 design candidate; tier sizing and public standalone proof remain downstream,X4 (tier sizing and live/public gates); O1 (canonical recipe scope),docs/design/W3_fleets.md F7; §§0/7/8
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P8-005,"Has Symphony's SPEC.md left Draft v1, persisted the retry queue and session metadata (§18.2 TODO), or added a non-Codex runner?",X5,After wave 3,"delta-check on openai/symphony; re-read SPEC.md §1, §10, §14.3 and §18 at the then-current pin",REQ-POS-1011 recipe scope,X5; W3; X5; original owner X5 (W3 if the recipe is adopted); W3 preliminary read at F1/F2 and W3_artifacts/symphony-refresh.md retained without satisfying the future gate,open
OBS-W3-001,Does the admitted initial tracker/forge recipe preserve one operation and truthful holds through real write receipt loss source changes human branch edits and cleanup?,X4,C1 round 2 before write-profile release,Operator-authorized disposable repo/item and exact adapter/API profile; finite call/cost/time/byte manifest; actual PR/tracker write receipts and injected loss; conflicting human edits; current authority revocation and scoped stop/cleanup evidence; report unsupported cases,REQ-ORC-322; REQ-ORC-329; REQ-ORC-330; REQ-ORC-333; REQ-ORC-336,X4 (live verification plan and release gate); O1 (retain evidence limits),open
OBS-W3-002,Does a separately adopted public fleet composition enforce exact concurrent lifetime/window accounting and current effect gates across crashes without kernel-private APIs?,X3; X4,C1 round 2 before public fleet claim,Qualified schemas and prepare/activation/current-forwarding capability proof; independent exact balance/window oracle over FT-1 to FT-12; actual durable store/broker process kills and scoped custody/stop/verifier checks; separate installed custom-loop/source/proposal-only consumer using public ports; preserve every inherited live gate,REQ-ORC-310; REQ-ORC-315; REQ-ORC-318; REQ-ORC-325; REQ-ORC-327; REQ-ORC-335,X3 (contract oracle); X4 (fixture/live/public execution planning),open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
W3,paid_api_cost,0,USD,actual,No paid API or hosted participant calls authorized or made; STOP-PAID respected,2026-11-01T22:27:50Z
W3,worker_inference_cost,,USD,not-measured,Native research-worker inference unavailable; not represented as zero,2026-11-01T22:27:50Z
W3,elapsed_minutes,,,not-measured,Observed inactivity/wall-clock gap; cause not diagnosed; reliable active elapsed measure unavailable; inactive gap excluded from effort claims,2026-11-01T22:27:50Z
```
