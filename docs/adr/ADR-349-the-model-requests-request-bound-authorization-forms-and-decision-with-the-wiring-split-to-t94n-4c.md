# ADR-349: The model request's request-bound authorization: its forms and its decision, with the wiring split to T94n.4c

- **Status:** Accepted
- **Date:** 2026-12-07
- **Ticket:** T94n.4b
- **Requirement ids:** REQ-DX-110, as a part: only the request-bound forms and the request decision this ticket adds in `contracts` and `authority`, with `sdk` passing the decisions through. T94 and the other inserts stamp their own parts, and T94o closes the id. Bound, not stamped: REQ-SEC-202 and REQ-SEC-203 (T55's), REQ-SEC-712 (T70's), REQ-RUN-208 (T33's), REQ-DX-113 (T6's) and REQ-ARCH-815 (through `currentRevision`).
- **Spec:** SD-035 (the decision seam), extended additively by the operator's answer. Builds on ADR-203 (the decision record), ADR-240 (the secret-use route's check), ADR-326, ADR-346 (the broker's consult and the model route's interim stand-in) and ADR-348 (the revisions table), and rewrites none of them.

## Context

T94n.4's plan check moved the model route's authorization whole to this insert (worker ruling 1 for T94n.4). Since T94n.4, a permitted credentialed route consults the decider before its binding is injected (ADR-346). The model placement's consult has no origin, so no effect is decided for it, and the listed interim stand-in answers it: it permits the model placement's own route binding and records nothing. These decisions shaped this ticket. Each is a gitignored work file in `docs/planning/work/_coordinator/`:
- **The operator's decisions:** `2026-11-20-operator-decisions.txt`, SHA256 `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`. Addendum 25, item 37, verbatim: "(a2) Request authorization (Recommended)". That is an additive `contracts` body plus `decision-recorded@2` with a `model-request` subject, and a request decision in `authority` with its own `verify`, as a pre-1.0 major.
- **Worker ruling 1 for T94n.4:** `2026-12-07-T94n.4-worker-ruling-1.txt`, SHA256 `6ccc3ac40b1e127fea3b0896a7da6d2182c5f4225eaf445f7a8a30e564352731`. The move (point 3) and the stand-in (point 5).
- **Rulings 3, 4 and 6 for T94n.4:** `2026-12-07-T94n.4-ruling-3.txt` (SHA256 `564df9db1463f53f4616693eb0ce972a4861df5f300ba3899169e708e05f7fe7`), `-ruling-4.txt` (SHA256 `ef0febf6542d44bd30995d6c3b305e9d375d95b7e7312616fcc38cb31838fbfa`) and `-ruling-6.txt` (SHA256 `a2868d32b5943089f36ddc9d48a4af2f9d51e335acadd4fbdc524aa912d7188b`). They set (a2)'s form and the readers.
- **Rulings 1 to 3 for T94n.4b:** `2026-12-07-T94n.4b-ruling-1.txt` (SHA256 `a691a3a5ac84874936738c83ee18aa7c7966d4257617c5f9602b7dfb996634fd`), `-ruling-2.txt` (SHA256 `77aac22c5da432417181ec588336efe255def490840daec27171c0dbc7e54c89`) and `-ruling-3.txt` (SHA256 `93f6e19356fece4583d8d2a7e3a999d18c68f710a11536fd90a8140aba1acdbc`). They are the contract's.
- **Worker ruling 1 for T94n.4b:** `2026-12-07-T94n.4b-worker-ruling-1.txt`, SHA256 `96d102c884a723e4d4b489bbe6388cbdfc8df6c1b073270e93f32d48610c48e5`. This is the split (decision 7).

**The checkpoint.** START had the worker build deliverables 1 and 2 with their cases first, then measure. The count was 933 formatted changed lines (799 ignoring whitespace), past the stop figure of about 677. The whole projected to between about 1,814 and 2,390, past the read budget of 1,750. The worker committed the work green and returned PLAN-CHECK, and the coordinator split the ticket at that seam.

## Decision

1. **The request-bound forms** (deliverable 1; `contracts` 0.35.6, `export-added`). No existing form changes.
   - **`heniochos/authority/request-authorization@1`** (`RequestAuthorization`). Its fields are `{ scope, decision, request: { call, attempt, digest }, binding, requirements, generation, expiresAt, singleUse }`.
     - `decision` names the run's committed `authority.grants.bound`.
     - `request.digest` is the sent body's plain `sha256`, and `binding` is an `id("binding")`.
     - It is never recorded.
   - **`heniochos/authority/decision-recorded@2`** (`DecisionRecordedV2`) has three members.
     - The first two are revision 1's, built by the same builders: `effectDecision()` and `weakeningDecision()`, each extracted from revision 1's union. `decision-recorded.1.json` did not move, and a case holds revision 2's first two members deep-equal to revision 1's.
     - The third is `subject: "model-request"`, with these fields:
       - `request: { call, attempt, digest }`, where the digest is the stored body's keyed digest (`contentDigest()`, `hmac-sha256:`), so it dies with its erasure scope (REQ-RUN-208);
       - `binding`, `verdict` (`permit` or `deny`) and `basis`;
       - `kinds`, `requirementDigest`, `grantSetVersion`, `grantSetDigest`, `floorDigest`, `grantIds` and `ruleIds`, bounded as revision 1's effect member;
       - an optional `code`, `monitorVersion`, `evaluatedAt` and `inputDigest`.

       It has no `consumed` and no effect scope.
   - **Registration.**
     - One group, `requestDecisionSources`, registered after `issuedRevisionSources` in `SchemaSources` and `schemaSources`.
     - Two `api/admissions.json` rows: `DecisionRecordedV2` (`["authority", "trace"]`, `ledger-payload`) and `RequestAuthorization` (`["authority", "egress", "sdk"]`, `seam`).
     - `kind-fields.json:7` reads `versions: [1, 2]`, its basis extended. `maxBodyBytes` stays 43,336.
2. **The request decision** (deliverable 2; `authority` 0.10.0). `AuthorityDecisions` gains `requests: RequestDecisions`. The exported types are `RequestSubject`, `RequestExact`, `RequestDecision` and `RequestDecisions`.
   - **`decide(subject, context)`.** The subject is the call and attempt, the plain digest, the stored body, the binding and the one `secret.use` requirement. The internal `judgeRequest` (`decide.ts`) judges it.
     - It normalizes the requirement, then applies the floor, the forbids and the match through `combine`. A requirement that is not one `secret.use` is a monitor fault.
     - The budget, fidelity and class steps are not applied: the lease gate meters a model request.
     - **It never asks.** An `ask` grant, or the unmatched default `ask` with a channel, is recorded as a deny with basis `no-approver` and code `no_approver`.
     - `inputDigest` covers the call, the attempt, the binding, the stored body's keyed digest, the requirement, the context, the grant set and the floor. It never covers the plain digest.
     - A permit mints the authorization. Its `expiresAt` is the context's instant plus `permitTtlMs`, and it is `singleUse: true`. It is held in the point's own map, keyed by call and attempt.
     - Any fault is a `monitor-fault` deny.
   - **`verify(authorization, exact)`** is pure. It holds only when all of these hold:
     - the authorization is the very object this point minted for that call and attempt (identity, not canonical text);
     - it is unconsumed;
     - `exact`'s call, attempt, digest, binding, requirement digest and generation are its own;
     - `exact.at` is strictly before its `expiresAt`.

     The authorization never crosses a process or the broker channel. So an authorization from another point never verifies, even when equal in content: another run's, or one minted before a stop.
   - **`consume(authorization)`** marks a minted, unconsumed authorization used and answers `true` once. Any other call answers `false`.
   - **`drafts(decision, subject, context)`** gives the revision-2 record, with no effect scope, through the internal `requestDecisionDraft` beside `decisionRecordedDraft`. A decision this point did not make gets none.
3. **The current revision.** `kinds.ts`' `DECISION_RECORDED_V2` (`sha256:3ab3af667964d84d448446212e97d1d586b7162edcc65c325701f5f8cbccdb1c`, the committed file's) joins ADR-348's module-internal `REVISIONS`. So `currentRevision` holds for revisions 1 and 2 of `authority.decision.recorded` and for no other. `AUTHORITY_EVENT_SCHEMAS`, `AUTHORITY_KINDS` and `ADMISSION_SCHEMAS` are unchanged.
4. **`checkSecretUse`'s request form.**
   - `SecretUse` is a union: the effect form as before, and a request form. The request form carries a `RequestAuthorization`, the subject's call, attempt, digest, binding and requirement, the generation and the instant. The route, request, exports and signals are shared through the internal `SecretUseRoute`.
   - `SecretUseDeps.verifyRequest?` is called with an exact built from those.
   - The authority predicate holds only when `verifyRequest` passes and the subject's requirement contains the route's secret and destination (ADR-240's predicate). Without `verifyRequest`, the request form is denied `secret_use_unauthorized`.
   - Integrity and flow are read as before.
5. **The readers pass a `model-request` record by** (ruling 3 for T94n.4). Each reader is unchanged.
   - **Shown by `authority/test/request.test.ts`' readers case:**
     - B's `foldRun` keeps `subject: "effect"` decisions only (`continuation.ts:333`), and `foldJournal` reads the authority journal only. The issuance and a restarted stage's `continue` are equal with the record on the run stream.
     - Stage A's fold (`stage.ts:393`).
     - `checkAuthorityBody`: `no-approver` is an `authority.basis@1` value, and the kind has no content slot.
     - The census: a dispatch after only a model request's permit is `dispatch_without_permit`.
     - `recompute`, which passes every non-effect subject by (`census.ts:131`).
   - **Named, each re-read at the base:**
     - The mediator reads requests and resolutions only (`mediator.ts:202`).
     - `revalidate.ts` names the kind only as a reason's schema (:118–122).
     - The effects fold ignores a decision with no effect scope (`effects/src/fold.ts:81–84`), and `inspect` reads through it (`replay.ts:259`).
     - `sdk`'s `foldPresented` keeps decisions with an effect scope only (`run-egress.ts:251–255`).
     - The composed engine matches a decision by its approval id (`composed-engine.ts:279–283`), which a `model-request` record lacks.
     - `testkit`'s `STAND_IN_DECISION_SCHEMAS` names revision 1, which stays.
   - T94n.4a's ceiling is not met: a request decision records and mints no grant, and admission's change check judges grant-set changes only.
6. **`sdk`'s part, the one the compiler forces.**
   - `AuthorityDecisions` now requires `requests`. So `RunDecisions` (`run-decide.ts`) passes the point's through: `verify` and `consume` answer `false` before the point is built, and `decide` and `drafts` defer to it.
   - The continuation's decisions in `composed-run.ts` carry it.
   - **The request decision has no caller on the composed run yet.** No `model-request` record is written there, and the model route's consult is still answered by the interim stand-in exactly as T94n.4 landed it (`modelRouteStandIn`, its case and its mutant). The stand-in permits only the model placement's own route binding, and the model route's injection follows no request check until T94n.4c.
7. **The split** (worker ruling 1 for T94n.4b).
   - **To T94n.4c,** a new insert after DOC.0:
     - deliverable 3: `egress`'s own check of the authorization's binding and digest, `egress` 0.6.0, and the egress stub's call site;
     - deliverable 4 except decision 6's part: the hook and its digest, `RunBroker.modelRoute()`, the table, the request check over the call's own flow fact, the stand-in's removal, `CheckedUse`'s union, and `sdk`'s `egress` range;
     - deliverable 5, deliverable 6, and deliverable 8's `TESTS` entries;
     - AC2 to AC7.

     D-T94n.4b-1 holds them.
   - **Here:** deliverables 1 and 2, decision 6's part, and the versions of `contracts`, `authority` and `sdk`'s `authority` range. `egress` stays 0.5.0, and `sdk`'s `egress` range stays `^0.5.0`.
8. **The points left to the worker.**
   - The case files: `contracts/test/authority.test.ts`' "the request-bound forms" and `authority/test/request.test.ts`.
   - The internal names: `judgeRequest`, `RequestInput`, `RequestJudgment`, `requestDecisionDraft`, `DECISION_RECORDED_V2`, `effectDecision`, `weakeningDecision` and `SecretUseRoute`.
   - Identity, not canonical text, as `verify`'s brand.
   - `BROKER_VERSION` does not move here: `egress` is unchanged. Whether it moves is T94n.4c's to decide.

## Consequences

- **The cases.** Each fails without its check.
  - **`contracts`:** the forms are sourced and committed. Revision 2 carries revision 1's members, takes the `model-request` member by its keyed digest only, and refuses an `ask`, a `consumed` or an `effect`. Revision 1 refuses that member. The authorization refuses a keyed digest and an `effect`.
  - **`authority`, the decision:**
    - It permits under a `secret.use` grant, including under a spent budget, which denies the same point's effect.
    - It denies the unmatched default `default-deny` and a forbid `forbid`.
    - An `ask` grant and the unmatched default `ask` are each denied `no-approver` / `no_approver`. The asking mutant, without the ask-to-deny step, fails.
  - **`authority`, the record:**
    - It is at revision 2, with the committed file's digest, no scope and the keyed digest.
    - A second point reproduces its verdict, basis, requirement digest and `inputDigest` (REQ-SEC-203).
    - `currentRevision` holds at @1 and @2 only.
  - **`authority`, `verify` and `consume`:** `verify` refuses another call, attempt, digest, binding, requirement or generation, the expiry instant, and another point's content-equal authorization. `consume` answers once, and a consumed authorization never verifies.
  - **The request form:** it denies `secret_use_unauthorized` without `verifyRequest`, with a failing one, with no authorization, and at another destination. The skip-`verifyRequest` mutant fails.
  - **The readers' case** (decision 5).
- **No landed assertion changes.** No `model-request` record is written on a composed run yet, so deliverable 6's three narrowings move with T94n.4c, and the composition census is unchanged.
- **Versions.**
  - `contracts` 0.35.6 (`export-added`).
  - `authority` 0.10.0 (`signature-changed` on `AuthorityDecisions`, `SecretUse` and `SecretUseDeps`; `export-added` for the four request types), the operator's approved pre-1.0 major.
  - `sdk`'s `authority` range is `^0.10.0`; its version stays as the gate sizes it.
  - `pnpm-lock.yaml` is unchanged.
- **Its consumers:**
  - T94n.4c, which wires the decision into the model route's hook, the table and the request check, adds `egress`'s check and removes the stand-in;
  - T94n.5, whose `authority` and `sdk` versions are sized from this ticket's;
  - T94n.6, whose `model.call.requested` revision 2 keeps the stored body's keyed digest that this record names;
  - T94n.8, whose credential handle is admitted on the model route T94n.4c checks;
  - T104, whose LV-05 leg re-checks REQ-SEC-712 live after T94n.4c;
  - T94o, whose docs page describes the check;
  - REC.2.
- **The readings for REC.2.** These go with D-T94n.4b-1 to the row T94n.4c opens at its close:
  - (1) the request decision never asks, and the budget, fidelity and class steps are not applied to it;
  - (5) `recompute` passes a `model-request` record by;
  - (7) revision 2 is current at the folds;
  - (8) the record carries no `consumed`, so a finite-use `secret.use` grant's use is not recorded by a model request.

  The contract's readings (2), (3), (4), (6) and (9) are of the wiring and move with it.

## Alternatives considered

- **`RequestAuthorization` as `authority`'s own type,** with `egress` unmoved. Not taken (ruling 1 for T94n.4b, point 1): it departs from (a2)'s "additive `contracts` body".
- **`verify` by canonical text, as the effect form's.** Two points over the same grant view and context mint content-equal authorizations, so a pre-stop or another run's authorization could verify. The effect form needs the text because its authorization crosses to the sandbox; this one never crosses.
- **The plain `sha256` in the record.** It would outlive the body's erasure scope (REQ-RUN-208). It stays in memory only.
- **The budget step.** A model request is metered by the broker's lease gate (ADR-328), not decided on the budget.
- **A cut inside the scope at the plan check** (AC4's resumed form to T94n.7). It is too small to bring the projection under the budget, so the coordinator split at the checkpoint's seam instead.

## Revisit trigger

Reopen when any of these happens:
- T94n.4c's wiring needs another subject or `exact` form;
- a model request gains an approval path;
- a request authorization must cross a process boundary, which would need a minted-text brand like the effect form's;
- REC.2 rules a reading above otherwise.
