# ADR-346: The broker's consult on permitted credentialed routes, the decider's credential mode and the model route's stand-in

- **Status:** Accepted
- **Date:** 2026-12-07
- **Ticket:** T94n.4
- **Requirement ids:** REQ-DX-110, as a part: the broker's check on permitted credentialed routes, through the decider's credential mode, bound on the composed run's `exec` placement as `sdk` assembly code over the `egress` forms it adds. T94 and the other inserts stamp their own parts, and T94o closes the id. Bound, not stamped: REQ-SEC-712, REQ-SEC-202, REQ-SEC-203, REQ-SEC-413, REQ-SEC-421, REQ-SEC-406, REQ-SEC-447.
- **Spec:** closes, for the `exec` placement, ADR-326 decision 10's gap (D-T70-3; D-T94l.1-1 reading (5)). Builds on ADR-240, ADR-305 decision 12, ADR-318 decisions 1 to 3 and 8, ADR-323 decision 8, ADR-326 decisions 8 to 10, ADR-328, ADR-331, ADR-342 and ADR-345, and rewrites none of them.

## Context

At T94n.3's close a route reached the decider only when its loaded rule asked (`egress/src/broker.ts:542–565`). A route whose loaded rule permits went straight to `credentialPlan` and injected its binding with no `checkSecretUse`. The stub preset's route on the `exec` placement is such a route, and so is the model placement's Anthropic route. REQ-SEC-712 needs the check on both, and LV-05 COMPOSED (T104) re-checks it live.

The contract (`095n_T94n.4__egress-security-forms.md`) gave this ticket the consult, the decider's credential mode, the `exec` path, and, by the operator's answer to item 37, a request-bound authorization for each model request. These decisions shaped it. Each is a gitignored work file in `docs/planning/work/_coordinator/`:
- **The operator's decisions:** `2026-11-20-operator-decisions.txt`, SHA256 `a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101`. Addendum 25, item 37, chose "(a2) Request authorization".
- **Ruling 1 for T94n.4:** `2026-12-04-T94n.4-ruling-1.txt`, SHA256 `1290bcfd95fd7bc333079cf1ab7277f333c662e1aab3712c74cb00743d4c66c1`. Decision 1's mint moved to T94n.4a; candidate (c) was not taken.
- **Ruling 2 for T94n.4:** `2026-12-07-T94n.4-ruling-2.txt`, SHA256 `7cf9aca3c98f5d883009eee82311b923a9c24dc04dce58b790e8b3ab304ef3f8`. The operator's (a2), the two design points, the reading point, the size and the records.
- **Ruling 3 for T94n.4:** `2026-12-07-T94n.4-ruling-3.txt`, SHA256 `564df9db1463f53f4616693eb0ce972a4861df5f300ba3899169e708e05f7fe7`. Both design points accepted as drafted; `egress` 0.5.0 approved.
- **Ruling 4 for T94n.4:** `2026-12-07-T94n.4-ruling-4.txt`, SHA256 `ef0febf6542d44bd30995d6c3b305e9d375d95b7e7312616fcc38cb31838fbfa`. Review 1's fixes: the lease gate ahead of the consult, no permitted request on a resumed run's model route, and the consult's own `exact`.
- **Ruling 5 for T94n.4:** `2026-12-07-T94n.4-ruling-5.txt`, SHA256 `9b421c449d64f339d69e7ea3ea168cdbf76aba54434dbcfac1d319078ebdcff4`. The revision at T94n.3's close.
- **Ruling 6 for T94n.4:** `2026-12-07-T94n.4-ruling-6.txt`, SHA256 `a2868d32b5943089f36ddc9d48a4af2f9d51e335acadd4fbdc524aa912d7188b`. Review 2's disposition.
- **Worker ruling 1 for T94n.4:** `2026-12-07-T94n.4-worker-ruling-1.txt`, SHA256 `6ccc3ac40b1e127fea3b0896a7da6d2182c5f4225eaf445f7a8a30e564352731`. It answers the worker's checkpoint.

**The worker's finding at the checkpoint.** The contract's checkpoint assumed the `exec` check could stand alone. It cannot.
- Deliverable 1 consults on every permitted credentialed route, the model placement's among them.
- Until a `request` dependency is bound, deliverable 2's decider answers a no-origin consult `default_deny`, as it must.
- So all five `sdk/test/composed-lease.test.ts` cases that send model calls through the broker's metered route ended `failed`, the watched `:158` case among them.
- The checkpoint also measured about 573 changed lines against a price of 315, about 1.82 times, which put the whole near 1,820 against the read budget's 1,750.

Worker ruling 1 accepted the finding. It moved the model route's authorization whole to a new insert, T94n.4b, and named an interim stand-in for this ticket.

## Decision

1. **The broker's consult** (deliverable 1; `egress/src/broker.ts`, `onRequest`; design point 1).
   - **Which requests.** One consult per request whose loaded rule permits and whose route's `credential.binding` is held and not revoked. A route with no binding, a binding absent from `held`, a binding revoked at its third reflection (ADR-318 decision 8), and every tunnel consult nothing and run as before.
   - **The order.** The consult runs after the body is read. On a metered route the lease gate runs first (ruling 4, point 1). So a request the gate refuses consults nothing, and `composed-interrupt.test.ts`' re-issues stay `budget_exhausted`. The consult comes before `credentialPlan` and the dial.
   - **The facts.** The asked path's facts are built once (`facts(origin)`): placement, origin if any, `mode: "route"`, host, port, protocol and SNI. The consult adds `credential: { binding, request }`, where `request` is `sha256:` over the body's bytes. It sends no route id, header value, body or path.
   - **The answers.**
     - A permit naming the route's own binding pairs and injects.
     - A deny is refused with its basis through `refuse`, so it is counted.
     - An `ask` is refused `approval_required` with its approval id.
     - A permit naming another binding, or none, injects nothing, and `credentialPlan` refuses `placeholder_misplaced`.
     - No answer within `BROKER_LIMITS.decideMs` (2,000 ms, unchanged) is `decider_unavailable`, 503.
   - **After a refusal.** A lease taken before a refused consult, plan or dial is settled unused (`unused`), as a failed dial's was. Nothing is injected and nothing is dialled.
   - **`BROKER_VERSION`** stays 0.3.0. Its only users are the enforcement string and the lifecycle record, and no handshake compares the facts' form.
2. **The decider's credential mode** (deliverable 2; `egress/src/client.ts`; design point 1). `createSecretUseDecider` passes a consult that carries `credential` to the unexported `credentialConsult`. A consult without `credential` decides exactly as at 0.4.2.
   - **The binding check.** In every mode, a facts binding other than `deps.binding?.(facts)` (the loaded route's own) is denied `default_deny`.
   - **With an origin** (an `exec` placement's route).
     - The decider reads the binding's scope through `secretUse`. It builds an effect for the origin that requires only that `secret.use`, since the loaded policy already permitted the route, a preset's routes being compiled into it (`authority/src/compile.ts:253–270`). Its stored arguments are `{ kind: "secret.use", scope, origin }`.
     - It decides the effect through `point`, commits it through `record` before the verdict, then runs `check` (T94l.1's secret-use check). It permits `{ binding }` only on the check's pass.
     - An `ask` is answered `{ verdict: "ask", approval }`. A deny or a failed check is `default_deny`.
   - **With no origin** (the model placement). The decider calls the new optional dependency `SecretUseDeciderDeps.request` with the binding, the digest, the facts and the context, and permits `{ binding }` only on its `permit`. A missing `request` denies `default_deny`.
   - **Faults.** Any fault is `decider_unavailable`.
   - `createEgressDecider` is unchanged.
3. **The `exec` path's binding** (`sdk/src/defaults/run-egress.ts`). The decider's `binding`, `secretUse` and `check` dependencies serve the credential mode unchanged. Each permitted request on the stub preset's route records one egress-origin decision whose `kinds` are `["secret.use"]`, scoped to the origin's ordinal, before its binding is injected.
   - **The resume fold's pass-by** (ruling 3, point 1; ruling 4, point 3). `foldPresented` keeps each decision's `origin` and `kinds`. It passes by an egress-origin ask whose `kinds` hold no `net.connect`, so a credential consult's ask is never rebuilt as `EGRESS_BUILD.effect`'s `net.connect` effect, and on a resume it is unpresented (`authority/src/revalidate.ts:314–317`). A decision with no effect scope is passed by, as before.
4. **What moved to T94n.4b** (worker ruling 1, points 3 and 4). Nothing of the operator's (a2) changes; it lands whole in T94n.4b.
   - **Deliverable 3 whole:**
     - `request-authorization@1` and `decision-recorded@2`, with their registration and `kind-fields.json` line;
     - `authority`'s request decision, `verify` and `consume`;
     - `checkSecretUse`'s request form.
   - **Deliverable 4's model-route binding:**
     - the recorder hook's decision;
     - `decisions.requests`;
     - `RunEgress`'s table and its request check;
     - `CheckedUse`'s union.
   - **The cases:**
     - AC3, AC4 and AC5 whole, and AC7's model-route part;
     - deliverable 6's landed-assertion changes, which arise only from `model-request` records;
     - review 1's `RunFlow` later-fact case and its consult's own-binding case.
   - **The readers.** Every reader the contract names for a `model-request` record (`foldPresented`, `continuation.ts:89`, `revalidate.ts:49`, `stage.ts:76`, `composed-engine.ts`, `testkit`'s stand-in schema, the `currentRevision` folds, the effects fold, the draft builder and `recompute`) is checked there, against the record it adds. This ticket adds no decision without an effect scope.
5. **The model route's interim stand-in** (worker ruling 1, point 5), a listed stand-in in ADR-305 decision 12's form, removed by T94n.4b.
   - **The binding.** `sdk` binds the decider's `request` dependency as `modelRouteStandIn(() => broker.modelBinding())` (`run-egress.ts`, bound in `composed-run.ts`). `RunBroker.modelBinding` is the one internal member beside T94n.3's `fingerprints`. It reports the model placement's route binding once `admit` has loaded it.
   - **What it answers.** It answers `permit` for a no-origin credential consult only when the consult's binding is the one `modelBinding` reports, and `deny` for any other. It records nothing and mints nothing.
   - **What it means.** This is the landed behaviour, with no check on the model route's injection (ADR-326 decision 10; D-T94l.1-1 reading (5)), now reached through the consult. It widens nothing: no route that injected nothing before injects now.
   - **Its case** (`run-egress.test.ts`). The model placement's binding is permitted, and an `exec` placement's no-origin consult with another binding is denied `default_deny`, with nothing recorded. The permit-any-binding mutant fails it. `composed-lease.test.ts` passes with its assertions unchanged: a credentialed model request through the broker still reaches the loopback stub with the fake key.
6. **Versions** (ruling 3, point 3; worker ruling 1, point 6).
   - `egress` 0.4.2 → 0.5.0, a pre-1.0 major. `pnpm semver` sizes it `signature-changed` on `EgressRequestFacts` and `SecretUseDeciderDeps` alone, each by one optional member, with a `doc-changed` patch on `createSecretUseDecider`.
   - `sdk`'s range on `egress` moves to `^0.5.0`. Its version stays 0.15.0, since its API report is unchanged: every new member is on an internal module.
   - `contracts` and `authority` do not move. `pnpm-lock.yaml` is unchanged, since it records no peer range.

## Consequences

- **What the composed run now does.**
  - Every request on the `exec` placement's permitted credentialed route is checked against a recorded `secret.use` decision for its origin, and the secret-use check runs before its binding is injected (AC6).
  - With the stub's grant revoked mid-run, the request is refused with nothing injected.
  - The model route's requests reach the decider too, answered by the stand-in.
  - No LV-05 cell is claimed: REQ-SEC-712's leg stays D-T70-3's (T104).
- **The cases.**
  - AC1: `egress/test/credential-consult.test.ts`, with the no-consult mutant, which fails all five.
  - AC2: `egress/test/secret-use.test.ts`' credential-mode cases, with the skip-the-check mutant.
  - AC6 and AC7 for the `exec` cases: `sdk/test/composed-exec-credential.test.ts`. Its scan finds the fake key in no record, store file, model request body or header. The egress no-consult mutant fails both cases.
  - The pass-by: `sdk/test/run-egress.test.ts`, with the pass-by-removed mutant.
  - T94j.1's reflection cases pass unchanged.
- **The landed fixtures' deciders** (test support).
  - `secretWorld` pairs unless `pairs: false`.
  - Its one call-site change is the unpaired leg at `secret-cases.ts:767`, which gains `pairs: false` with its assertions unchanged.
  - `orchestrator.child.mjs` and `sdk/test/sidecar.test.ts` each gain a stand-in decider permitting with the consult's binding.
  - No landed assertion changes.
- **The census** passes unchanged, with no entry. Its broker stand-in listens on nothing (`sdk/test/census-world.ts:6–11`), so no consult reaches it, and the model route's stand-in records no decision.
- **Marked for REC.2** (the spec, R3 and K1 are silent; D-T94n.4-1):
  1. the consult's form, and an `ask` on a credential consult answered `approval_required`;
  2. a credential-mode deny answered `default_deny`, not the decision's code;
  3. the lease gate ahead of the consult, and the unused settle;
  4. the `exec` path's `secret.use`-only effect and its stored arguments;
  5. a credential consult's `ask` unpresented on a resume;
  6. the landed fixtures' deciders;
  7. the model route's stand-in;
  8. `BROKER_VERSION` unchanged.
- **Readings dropped to T94n.4b with the model route.**
  - The request decision never asking.
  - A superseded unused attempt's decision.
  - The census's recorded, unconsulted decisions.
  - The landed assertions read by `subject`.
  - `recompute` passing a `model-request` record by.
- **The mutant runs.** No mutant run is committed. They are named in the run ledger.

## Alternatives considered

- **Commit the checkpoint red, or consult only on placements with an origin.** Rejected. A red commit breaks the build rules. An origin-only consult would leave the model route outside the check that deliverable 1 names, and the coordinator ruled the stand-in instead.
- **Take AC5's resumed form as the cut** (the contract's named candidate). Not taken by worker ruling 1: about 1,770 would still be past the read budget, with the rate as likely to rise as to fall.
- **Rebuild a credential consult's `ask` on a resume as a `net.connect` effect.** Rejected: ruling 3, point 1 rebuilds no ask from the `exec` path's decision, and the decided effect requires no `net.connect`, so a rebuilt one would re-validate an effect never decided.
- **Move `BROKER_VERSION`.** Rejected: no handshake compares the facts' form.

## Revisit trigger

- T94n.4b lands the model route's request-bound authorization and removes the stand-in.
- T94n.4a's mint meets an approved `secret.use` ask from a credential consult.
- REC.2 rules the readings in D-T94n.4-1.
- T104 observes REQ-SEC-712 live on the model route.
