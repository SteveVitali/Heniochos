# ADR-351: The model route's request check: the enforcement point's comparison, the hook, the table and the stand-in's removal

- **Status:** Accepted
- **Date:** 2026-12-07
- **Ticket:** T94n.4c
- **Requirement ids:** REQ-DX-110, as a part: the model route's request check on the composed run. That is the enforcement point's check of the request authorization, each credentialed model request decided and recorded in the recorder's hook, the table and the request check over the call's own flow fact, and the stand-in's removal. T94 and the other inserts stamp their own parts, and T94o closes the id. Bound, not stamped: REQ-SEC-712 (T70's; its LV-05 leg is D-T70-3's, T104), REQ-SEC-202 and REQ-SEC-203 (T55's), REQ-SEC-421 (T59's), REQ-SEC-447 (T60's), REQ-RUN-208 (T33's) and REQ-DX-113 (T6's).
- **Spec:** SD-035 (the decision seam, extended additively by the operator's answer to item 37), SD-121 (the secret-use route's check) and SD-164. Builds on ADR-240, ADR-318, ADR-326, ADR-346 and ADR-349, and rewrites none of them.

## Context

T94n.4b landed the request-bound forms and the request decision (ADR-349), with no caller on the composed run. Worker ruling 1 for T94n.4b moved the wiring whole to this insert. Until now the model placement's credential consult, which has no origin, was answered by the listed interim stand-in `modelRouteStandIn` (ADR-346 decision 5). It permitted the model placement's own route binding and recorded nothing. These decisions shaped this ticket. Each is a gitignored work file in `docs/planning/work/_coordinator/`:
- **The operator's decisions:** `2026-11-20-operator-decisions.txt`, SHA256 `5d44199c215bf30650b34b3b2e0c6f8639338f9c714596ba3538859905537797`. Addendum 25, item 37, verbatim: "(a2) Request authorization (Recommended)".
- **Rulings 3, 4 and 6 for T94n.4:** `2026-12-07-T94n.4-ruling-3.txt` (SHA256 `564df9db1463f53f4616693eb0ce972a4861df5f300ba3899169e708e05f7fe7`), `-ruling-4.txt` (SHA256 `ef0febf6542d44bd30995d6c3b305e9d375d95b7e7312616fcc38cb31838fbfa`) and `-ruling-6.txt` (SHA256 `a2868d32b5943089f36ddc9d48a4af2f9d51e335acadd4fbdc524aa912d7188b`). They set (a2)'s form: decided in the recorder's hook after the flow bind, recorded before the request, single use, a retry decided under its own attempt, a pre-stop authorization never verifying on a resume.
- **Rulings 1 to 4 for T94n.4b:** `2026-12-07-T94n.4b-ruling-1.txt` (SHA256 `a691a3a5ac84874936738c83ee18aa7c7966d4257617c5f9602b7dfb996634fd`), `-ruling-2.txt` (SHA256 `77aac22c5da432417181ec588336efe255def490840daec27171c0dbc7e54c89`), `-ruling-3.txt` (SHA256 `93f6e19356fece4583d8d2a7e3a999d18c68f710a11536fd90a8140aba1acdbc`) and `-ruling-4.txt` (SHA256 `a40dcc390253c26635911d683d5ff27f88afc44b67b361c705648da537c90685`). They set `egress` 0.6.0, `modelRoute()`, the narrowed assertions, and AC4's guarded post with its positive guard.
- **Worker ruling 1 for T94n.4b:** `2026-12-07-T94n.4b-worker-ruling-1.txt`, SHA256 `96d102c884a723e4d4b489bbe6388cbdfc8df6c1b073270e93f32d48610c48e5`. This is the split.
- **Rulings 1 and 2 for T94n.4c:** `2026-12-07-T94n.4c-ruling-1.txt` (SHA256 `2fe0f327862ba94166425ee1c7caa56dd91fd5c98f5d2cbea2b2e0ceeae3e931`) and `-ruling-2.txt` (SHA256 `56f90961f741bfc604e4ddbcb8408cbd2b67aa6208af088043858fee2abdd6cf`). They rule the draft's points and review 1's two fixes.

## Decision

1. **The enforcement point's own check** (deliverable 3; `egress` 0.6.0).
   - `SecretUseDeciderDeps.request` answers `{ verdict: "permit", authorization: RequestAuthorization }` or `{ verdict: "deny" }`.
   - `createSecretUseDecider` permits a consult with no origin only when that answer is a permit whose `authorization.binding` is the consult's `credential.binding` and whose `authorization.request.digest` is its `credential.request`. Any other answer denies `default_deny`, and nothing is injected.
   - Every other path is unchanged: the loaded route's own binding check, the path with an origin, a missing `request` dependency and any fault (`decider_unavailable`).
   - The authorization stays in the orchestrator's process, where the decider runs, and the broker channel carries the verdict and the binding as before.
   - **`RequestAuthorization`'s admission row** (`contracts/api/admissions.json`, users `["authority", "egress", "sdk"]`) already named `egress`. `egress`' import makes that use true at this close, and the row is unchanged (ruling 1 for T94n.4c, point 2.5).
2. **The hook's decision and record** (deliverable 4; ruling 3 for T94n.4, design point 2).
   - The recorder's `named` hook (`run-model.ts`) also passes `start.request.digest`, the plain `sha256` of the bytes sent.
   - In `composed-run.ts`' hook, after `named.bind` has covered the request with its flow fact, `RunEgress.request(call, attempt, digest, body)` decides it. `body` is the stored body's reference. `named.request` is bound late, as `named.bind` is; until then it refuses `not_admitted`.
   - **`RunBroker.modelRoute()`** replaces `modelBinding()`. From the model placement's loaded route it gives `{ placement, binding, scope: { name, destination: ["<host>:<port>"], exposure: "header" } }`, the secret's name being the one the run's broker bound for that binding. A run whose model route has no binding makes no request decision.
   - The subject is a `RequestSubject` whose requirement is `{ kind: "secret.use", scope }` from `modelRoute()`. The decision is `decisions.requests.decide(subject, context)`, and its record is `decisions.requests.drafts(...)`, appended on the run's own writer, the one `handOver` binds. So it lands after the request's `flow.context.bound` and before its `model.call.requested`, before the model client's gate releases the request.
   - A deny, no draft, a failed append and any throw each return a refusal from the hook, so no `model.call.requested` follows and the call is not sent. A deny's refusal carries the decision's `code`.
3. **The table and the request check** (deliverable 4; ruling 2 for T94n.4c, point 1).
   - **The table.** `runEgress` keeps each permitted decision in memory, keyed by the plain digest, with its subject and authorization. A permit is kept only after its record's append has committed. Deciding an attempt of a call first retires every kept decision of that call with an earlier attempt, whatever its digest, whether the later attempt is then permitted or denied: it leaves the table and its authorization is consumed. A later permit with the same digest replaces the earlier entry the same way. The table dies with the run.
   - **The decider's `request` dependency** is built by `runEgress` itself from `use`. For each consult with no origin it:
     - takes the kept decision for the consult's digest out of the table before any wait, so a second or concurrent consult finds nothing;
     - denies when there is none, when the consult's placement is not `modelRoute()`'s, or when the binding has no `secret.use` scope;
     - runs `RunFlow.requestCheck`, with `secret` the name `secretUse` gives for the consult's binding, `destination` and `recipient` the facts' host and port, the subject's `binding` and `digest` the consult's own and only `call`, `attempt` and `requirement` the kept subject's, and `generation` and `at` the consult's decision context's;
     - on a pass, consumes the authorization and answers `{ verdict: "permit", authorization }`.
   - **`RunFlow.requestCheck(verify, verifyRequest)`** is `checkSecretUse`'s request form over the consulting call's own `byCall` fact, taken at entry and read after `refresh()` folds the erased scopes, never `latest`. `verifyRequest` is the run's `decisions.requests.verify` and `verify` the point's. With no fact for the call it denies `flow_fact_unbound`.
   - **`CheckedUse`** becomes a union: `{ effect }` or `{ call, attempt }`, with `verdict`, `failed` and an optional `code`. `checked()` keeps each request check beside the effect form's. It is in no API report.
4. **`use`'s required members** (ruling 2 for T94n.4c, point 2). `RunEgressInputs.use` keeps `secretUse` and `check`, and in place of `request` takes three required members: `requests` (the run's `RequestDecisions`), `modelRoute` and `requestCheck`. `use` itself stays optional. Without it the decider denies every credentialed consult `default_deny`, and `RunEgress.request` refuses `not_admitted`, so the hook sends nothing. No permit path depends on an absent member.
5. **The stand-in's removal.** `modelRouteStandIn`, its import, `RunEgressInputs.use.request` and `RunBroker.modelBinding()` are removed. Nothing outside `runEgress` can answer the decider's `request`. `run-egress.ts`' header names the request check in the stand-in's place.
6. **The landed assertions** (deliverable 6; ruling 1 for T94n.4b). A model-request decision is an `authority.decision.recorded` on the run's stream. So three landed assertions over every decision of a run whose model route is credentialed narrow to `payload.subject === "effect"`, each with its expected value unchanged:
   - `composed-run.test.ts`: before, every decision's `producer.part` equals `["authority"]`; after, the effect decisions' do;
   - `composed-takeover-cases.test.ts`: before, no decision since `ledger.run.resumed`; after, no effect decision since then;
   - `composed-restart.test.ts`: before, every decision since the stop at the resumed run's first model request is 1; after, its effect decisions are 1.

   The one call-site change is `egress`' own stub (`secret-use.test.ts`), whose permit now carries an authorization binding the consult's binding and digest.
7. **Versions.** `egress` 0.5.0 → 0.6.0, a pre-1.0 major approved by ruling 1 for T94n.4b (`signature-changed` on `SecretUseDeciderDeps` alone). `sdk`'s peer range on `egress` moves `^0.5.0` → `^0.6.0`. `sdk` stays 0.15.0: its API report names none of the changed internals. `contracts` 0.35.6 and `authority` 0.10.0 do not move, and `pnpm-lock.yaml` is unchanged, since it records no peer range.
8. **The points left to the worker.**
   - **The names:** `RunEgress.request`, the table `kept` of `Kept` entries, `RunFlow.requestCheck`, `RequestUse`, `RequestCheck`, `ModelRouteCredential`, and `use`'s members `requests`, `modelRoute` and `requestCheck`.
   - **The case files:** `sdk/test/composed-request-check.test.ts` (AC3, AC6), `sdk/test/composed-request-attempts.test.ts` (AC4, AC6) and their support `sdk/test/request-check-support.ts`. AC5's cases replace the stand-in's in `sdk/test/run-egress.test.ts`, and AC2's case joins `egress/test/secret-use.test.ts`.
   - **How test support posts on the model route under the run's own token:**
     - in AC3, a `leaseWorld` transport wrapper re-posts through the loopback helper with the request's own URL and headers, after the first answer;
     - in AC4, the watched broker's minted credentials give the resumed run's route base, with its token, and its placeholder header. The restarted broker's `flush()` commits the refusal's record before the run ends. `lease-support.ts`' model stub also records each request's headers.
   - **`BROKER_VERSION` stays 0.3.0.** The broker process is unchanged. Its consult frame carries the facts and the credential's binding and digest, and its answer the verdict and the binding, exactly as before. The authorization is compared on the orchestrator's side, so the handshake compares no form this ticket changes.

## Consequences

- **The cases.** Each fails without its check.
  - **AC2:** a permit carrying another binding's or another digest's authorization denies `default_deny`; the skip-the-comparison mutant fails it.
  - **AC3, over the real sidecar and a loopback stub:**
    - each request's permit commits between its flow fact and its `model.call.requested`;
    - the stub receives the fake key on the run's own requests only;
    - an undecided body and a completed request's exact replay, each posted under the run's own token and placeholder, are refused `default_deny`;
    - after the run's `secret.use` grant is revoked mid-run, the next request is denied in the hook, recorded and never sent.

    The single-use mutant and the unrecorded mutant each fail it.
  - **AC4:**
    - a retried attempt (a scripted context-window overflow, retried by the kernel) is decided under its own call and attempt;
    - a resumed run's first request is decided after `ledger.run.resumed`;
    - a completed pre-stop body, posted on the restarted broker's model route under the resumed run's token, is refused `default_deny` before anything is injected or dialled. It is posted only after its positive guard holds: an undecided body refused on a fresh run's loopback route, a `model-request` record after the resume naming the resumed run's first request, and none naming the pre-stop body's keyed digest.

    No mutant runs against the resumed case.
  - **AC5, at the unit layer:**
    - single use;
    - the concurrent duplicate;
    - another run's and another placement's consult;
    - same- and other-digest retiring, with the later attempt permitted or denied;
    - the case without `use`;
    - the failed append;
    - review 1's own-fact and own-binding cases;
    - the stand-in's absence.

    Eight mutants each fail their case.
  - **AC6:** no fake key in a record, a store file, or a model request's body or headers.
- **Every composed run whose model route is credentialed** now records one revision-2 `model-request` decision per model request. The composition census gains those records and no entry; no oracle reads them.
- **Its consumers:**
  - T94n.5, whose `egress` and `sdk` versions size from this ticket's, and whose MCP placements meet the request check's placement rule;
  - T94n.6, whose `model.call.requested` revision 2 keeps the stored body's keyed digest that the hook's record names, and the plain digest the hook passes;
  - T94n.7, whose resume work meets this ticket's resume rule;
  - T94n.8, whose credential handle is admitted on the model route this ticket checks;
  - T104, whose LV-05 leg re-checks REQ-SEC-712 live on the model route (D-T70-3);
  - T94o, whose docs page describes the check;
  - REC.2, for the readings below.
- **The readings for REC.2** (the row this ticket opens, D-T94n.4c-1):
  - (1) the request decision never asks;
  - (2) a superseded unused attempt's permit is recorded and never used;
  - (3) the census's and every scripted world's recorded permits are never consulted;
  - (4) the landed assertions read decisions by `subject`;
  - (5) `recompute` passes a `model-request` record by;
  - (6) an orphan record is inert on a resume, whose table is fresh;
  - (7) revision 2 is current at the folds;
  - (8) the request record carries no `consumed`;
  - (9) the enforcement point compares the binding and digest `verify` has already bound;
  - (10) the authorization expires at its decision's instant plus the step's timeout, read on the host clock at the consult;
  - (11) the hook decides each attempt once, so the table's retiring is the only replacement on a run;
  - (12) the request check folds the erased scopes before it reads currency, which no cheap case shows.

## Alternatives considered

- **Keep the stand-in beside the request check.** Not possible: the stand-in cannot answer with an authorization, and it would leave a permit path unchecked.
- **Retire only a same-digest earlier attempt.** Not taken (ruling 2 for T94n.4c, point 1). An earlier body's consult would then be checked against the later attempt's `byCall` fact, which has replaced its own.
- **Each `use` member optional, each absence denying.** Not taken (ruling 2 for T94n.4c, point 2): the contract takes the form where only `use` as a whole can be absent, so no permit path can depend on an absent member.
- **Keep a permit before its append.** Not taken: a consult could then be permitted on a decision with no record.
- **Read `latest` in the request check.** Not taken: a later call's bind would replace the consulting call's own fact.
- **Move `BROKER_VERSION`.** Not needed: the broker's frames do not change.

## Revisit trigger

Reopen when any of these happens:
- a model request gains an approval path or an origin;
- an authorization must cross the broker channel;
- a placement other than the model placement consults with no origin (T94n.5's MCP placements);
- T94n.7's resume work carries a request decision over a stop;
- REC.2 rules a reading above otherwise.
