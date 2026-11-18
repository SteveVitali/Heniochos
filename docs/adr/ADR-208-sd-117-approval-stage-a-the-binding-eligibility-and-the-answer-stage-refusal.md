# ADR-208: SD-117 — approval stage A: the binding, eligibility, the answer-stage refusal and operation dedupe

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T57
- **Requirement ids:** REQ-ARCH-119, REQ-ARCH-1403, REQ-HST-218, REQ-RUN-625, REQ-SEC-217, REQ-SEC-218, REQ-SEC-219, REQ-SEC-610, REQ-SEC-611, REQ-SEC-612 (shared decision SD-117; hand-offs D-T11-5, D-T30-4)
- **Spec:** §8.1 (approvals A/B/C, SR-08, the `SubmissionRefusal` union); §0.3 SR-08; §0.1 item 1 and Appendix D.2 (`heniochos/approval-continuation@4`); approval-contract.md:61–96 (A), :289 (the use-stage `binding-mismatch`), :300–308 (`ApprovalContinuation`), :315 (an altered request conflicts), :433–446 (producers and groups); S3 §3.9 (S3:686–687), §4.7, §4.10, §4.11; S7 §4.1–§4.5 (S7:283–380); ADR-133, ADR-134, ADR-137, ADR-153, ADR-203, ADR-206, ADR-207

## Context

Stage A turns an `ask` into a durable pending approval and resolves it once. Building it over the landed seams forces these choices:
- **The v4 `ResolutionBody`** (approval-contract.md:72–81) is the overlay body of `authority.approval.resolved`. Each of its three branches names a record of its own commit group: the approved branch's `pending` and its receipt's `winner.answerReceipt`, the denied branch's `decision` and its receipt's `committed`, and the system branch's `decision`. ADR-153 shows that no producer can name a record of its own group under this build's hash-bearing `RecordRef`. ADR-203 met the same rule for `authority.decision.recorded`.
- **`SubmissionRefusal`** is referenced by the v4 `AnswerCallResult` (:85) and defined nowhere. SR-08 fixes its spelling at schema generation: the contract's named causes, with an answer-stage binding-digest mismatch distinct from the use-stage `binding-mismatch`.
- **The landed `AnswerCallResult`** (contracts authority/seams.ts:112) maps every typed reason to a `Reason`, as T11's approval sources do, so its `submission-refused` member reads `reason: Reason | "unsupported-revision"`.
- **T55's ask binding** (point.ts) digests S3 §4.7 rule 2's four fields. REQ-SEC-610 binds nine.
- **No graph edge.** `authority` imports `contracts` only, so `ledger`'s `approvalWait` and the run's writer and reader reach it injected. No `contracts` seam commits across streams (D-T36-6), so the C0 records go on the run's own stream, which the registry allows (`run|control`).

## Decision

1. **`authority.approval.resolved` takes `authority`'s own C0 body**, `heniochos/authority/approval-resolved@1` (`ApprovalResolved`), following ADR-203's route. It is S3:687's source body, the registry's payload contract: `approval`, `answer`, `scope`, `decider: { kind, id }` and `bindingDigest`. To these it adds the stage-A facts the spec asks for:
   - the effect ordinal, and the request's record, `requested` (an earlier group, so nameable);
   - the class;
   - for an answer: the operation and its request commitment (the receipt a retry is answered from, REQ-SEC-612), the answer id, the policy and generations it was accepted under;
   - `deadline` (the request's original due time) and `processedAt` (the authoritative processing instant) as separate members (REQ-RUN-625);
   - for a denial, a snake_case `code` (`approval_denied`, `approval_expired`, `cancelled`, `run_ended`, `resume_invalidated`).

   Three branches mirror the v4 body's: `approved`, `denied` and `system-denied`. A system branch has no operation, answer or presence member. The body has no array and no `ContentRef` member, so it has no content slot and no structural position. Retention is `audit`, tier C0, and the derived `maxBodyBytes` is 6,546. It is stated through `tooling/registry/kind-fields.json`. The policy reference's schema id is bounded at `SCOPE_BOUNDS.label`, as `grants.bound`'s references are.
2. **`SubmissionRefusal`** is `SUBMISSION_REFUSALS` in `contracts/authority` and the generated `heniochos/approval-continuation/submission-refusal@1`. Its values, spelled as the v4 contract's other values are, kebab-case:
   - `malformed-submission`: the submission's members are not the closed `AuthenticatedSubmission`, it names no approval of this run or another store, it selects a scope the ask did not offer, or it names an argument pattern (C0 offers none);
   - `stale-submission`: its request commitment names an older store epoch, or the approval's recorded binding no longer equals the digest of its request over the run's route;
   - `ineligible-answerer`: the mediator holds no current rights for the operation's principal, or the class table refuses the answer;
   - `answer-binding-mismatch`: the answer-stage binding-digest mismatch (REQ-ARCH-1403), distinct from `UseRefusalBody`'s `binding-mismatch`;
   - `operation-conflict`: an operation id already committed with another request commitment (S7 §4.2 "same ID with a changed payload refuses"; approval-contract.md:315 "an altered request conflicts").

   A `submission-refused` result carries one as its `Reason`'s `code`, with the submission-refusal schema as the reason's `schema`. `AnswerCallResult` is unchanged, which keeps the `contracts` move additive (0.27.1).
3. **`approvalBinding`** (SD-117) digests, in its own domain `heniochos/authority/approval-binding@1`, the approval id and every REQ-SEC-610 field: the run, the effect ordinal, the argument digest, the requirement digest, the complete preview reference (its digest and byte length among its members), the class, the offered scopes, the route and the original deadline. The route is the run's designated principal and the decision context's approver eligibility (S7 §4.1). The decision point now records this as each ask's `binding`, and stage A recomputes it from the committed request.
4. **The preview** (REQ-SEC-217; S3 §4.7 rule 7). `checkPreview` refuses `preview_incomplete` when the preview's recorded byte length is less than the executed payload's. The point's drafts builder then gives an ask no drafts, so the gate commits nothing for it (its existing `decision_drafts_invalid`). A preview that must be shorter pages its content by reference.
5. **Eligibility** (REQ-SEC-218). `APPROVER_ELIGIBILITY` follows S3 §4.7's table:
   - `routine` is approved by a human, a human with verified presence, a policy rule or an automated reviewer;
   - `principal` by a human or a human with verified presence;
   - `human-interactive` by a human with verified presence only.

   Any kind may deny, but only on the route: a human only for the route's principal, a reviewer only when the route admits `routine-reviewer`, a policy rule always. C0 admits no presence verifier, so any approval that needs one, a `human-interactive` answerer or a `human-interactive` ask, is refused `presence_verifier_not_admitted`, through T31's `checkApprovalClass` and `verifierNotAdmitted`. A `sandbox.weaken` ask needs `human-interactive` with scope `once` (`scope_not_once` otherwise), and `decide` already refuses that ask at C0. The decider's kind and id are recorded in the resolution. The kind comes from the injected `approver(operation)`, the trusted mediator's authentication, never from a submission.
6. **`createApprovalStage(deps)`** serves one run.
   - **One serial queue.** Every call runs on one queue over the state folded from the run's committed `effects.effect.intended`, `authority.decision.recorded`, `authority.approval.requested` and `authority.approval.resolved` records, re-read after each call's last position. That makes "the first valid committed answer, expiry and cancellation" one guarded state: every later answer gets `already-resolved`, and a refused submission commits nothing.
   - **`answer`'s order.** It follows S7 §4.2: current rights; an operation's committed receipt, before any current mutable check; well-formedness and store; the approval; already resolved; the binding's integrity; eligibility; the binding digest; the offered scope. Then the original deadline at the authoritative clock: at or after it no answer wins, and the expiry is committed as the resolution. Only then does it commit.
   - **The receipt.** The committed result is the v4 `AnswerReceipt` rebuilt from the record, so a retry after a process loss returns the same receipt:
     - the target `EffectBinding` from the intent and request records;
     - the selection: `once` the exact target; `run` and `standing` the requirement's own scope by reference, the only pattern C0 offers;
     - `standing`'s tool identity from the intent's recorded tool;
     - `presence` `not-required` (T31's `resolvePresence`);
     - the fidelity from the intent's recorded mediation evidence.
   - **`lookupAnswer`** authorizes current rights first: revoked rights read `not-visible`, another request `binding-conflict`, and no receipt `absent`, with a digest of the run head as its proof.
   - **`pending` and `outcome`.** `pending` gives each open approval with its wait, built through the injected `ApprovalWait`, which the composition binds to `ledger`'s `approvalWait`. `outcome` gives `awaiting_decision` while one is pending.
   - **`expire` and `cancel`.** `expire` records the deadline's typed deny once it is due. `cancel` records `cancelled`, `run-terminal` or `resume-invalidated`.
   - **`revalidate`** (REQ-SEC-219, REQ-HST-218) appends nothing. It requires an approved resolution, the original deadline not passed, and the same effect and argument digest. It then calls the injected `DecisionPoint.decide` against the grants current at that moment:
     - a deny wins;
     - an ask with the same approval id at no higher class is `revalidated`;
     - a permit is `revalidated`;
     - anything else is `binding_changed`.

   It never mints an authorization: issuance and use are stages B and C (T58).

## Consequences

- **Deviations for REC.2.**
  - `authority.approval.resolved`'s body is not the v4 `ResolutionBody`, which approval-event-overlays.csv:2 makes its sole full body and ADR-134 kept. Every v4 branch names a record of its own group.
  - The approved resolution is the A→B hand-off itself. Its issuance key `{approval, answer, ordinal: 1}` derives from its own members, and `authority.issuance.pending` (owner `authority/issuance`) stays with stage B (T58).
  - A denial's typed deny is the resolution's `code`, not a separate `resolution-denial` decision record in the group (approval-contract.md:96): that record would need decide's facts, which a valid deny does not run.
  - The denial settlement `effects.effect.settled{denied}` is the effect gate's, through its `answer` path (T42), in a later group.
  - The answer-stage values are kebab-case, as the v4 union's other member `unsupported-revision` is, where `heniochos/refusal@1` codes are snake_case.
  - `SUBMISSION_REFUSALS` adds `operation-conflict` to SR-08's four named causes.
  - The C0 preview-completeness check is by byte length.
- **Versions.** `contracts` 0.27.1 is additive, as `pnpm semver` sizes it: new vocabulary values and sources, registered last, so no earlier type reprints. No peer range moves. `authority` 0.5.0 is breaking-sized (`AUTHORITY_KINDS`' and `AUTHORITY_EVENT_SCHEMAS`' literals changed) and has no dependent with a version range. `ledger` and `testkit` are unchanged; `ledger`'s stated-draft fixture gains the resolved draft. No graph edge is added.
- **Wiring is T64's.** The kernel's mapping of `RunSettings` and the run writer to the stage's deps, the turn closing on `awaiting_decision` and suspending with the stage's waits, and the gate answering through `revalidate` are owned by T64, with T94's composed run.
- **Bounds.** S7:380's proposed bound of at most 100 pending approvals per run is not enforced at C0: an ask is one per intended effect, and the run's own budgets limit those. Its rejection-audit counters (S7:380) are not built either, because no kind carries them.

## Alternatives considered

- **The v4 `ResolutionBody`, bounded.** Each branch would have to name a record of its own group, which ADR-153 shows is impossible. A placeholder reference would be a fabricated fact.
- **Narrowing `AnswerCallResult`'s reason to `SubmissionRefusal | "unsupported-revision"`.** It is the contract's literal shape, but a breaking `contracts` move for every peer range. The additive `Reason` mapping carries the same value, its schema naming the closed union.
- **A rejection-audit event for refused submissions.** No registered kind carries one: the registry has no submission-audit kind, and the v4 contract says the bounded audit "is not `approval.resolved`". So a refusal is the typed result and is never written.
- **Minting a single-use authorization after an approved re-check.** It would be stage B's issuance inside stage A (T58's scope).
- **A per-approval lock** in place of one queue per run. Expiry, cancellation and the fold share the run's record, and one queue keeps the order of resolutions the order of commits.

## Revisit trigger

- T58 states `authority.issuance.pending` and the B and C bodies, or a store that can name a record of its own group lands.
- A presence verifier is admitted (C1).
- A renderer needs a shorter preview with completeness proven another way than byte length.
- A registered kind for the bounded rejection audit appears.
- A wiring ticket (T64, T94) needs a second stream for the authority journal.
