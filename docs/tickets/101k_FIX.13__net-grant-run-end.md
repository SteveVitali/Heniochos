# FIX.13 — A network grant's run read to its typed end

- **Sequence:** 101k of 148 (fix 13) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.11a, with the tickets that landed the code it changes or runs: T46 (the sandbox core's admission and `checkProfile`, ADR-176), T47 (the egress policy and presets, ADR-181, ADR-182), T49 (the policy compiler's `net.*` destinations and the enforceability check, ADR-187), T59 (the egress broker, ADR-210), T94a (the custody and broker sidecar, ADR-297), T94c (the composed run's start and its placements, ADR-301), T94j.1 (the broker's run-time gates on the composed run, ADR-318), T95a.1 (the reference agent's composed world and its `until`, ADR-371), T95c (an unenforceable sandbox refused at admission, ADR-373), T100 (the leg driver, ADR-393), T100e (the dry runs and their `egress_rule` refusal, ADR-399), FIX.9 (`Injection.workspace`, ADR-401) and FIX.11 (the seeded dry runs, in the same file, ADR-403)
- **Run:** `implement-spec spec=docs/tickets/101k_FIX.13__net-grant-run-end.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.13 is a fix at chain row 101k, directly after FIX.11a and before HUMAN-H2, so before T101.

**What it does.** It closes the net-grant finding. A composed run whose policy holds a `net.fetch` grant did not hang: over T100's fixture backend it is refused at admission and ends typed, and T100e's probe waited for an end that never comes. FIX.13 makes the dry run read every terminal outcome, removes T100e's test-support refusal of `net.*` grants, gives T100's driver a step's further grants, and adds a case that reproduces T100e's probe and reads its typed end within its bound. It changes test code only.

**How it was routed.**
- T100e's close added the net-grant OPEN FINDINGS line, owner the coordinator (routing), by worker ruling 3 for T100e, point 4 (`docs/planning/work/_coordinator/2026-12-15-T100e-worker-ruling-3.txt`, SHA256 fe589621e2ca4a2d67cc08e3c1221493f48abeb28a53ab58528eb47bb336f62b; a gitignored work file).
- The coordinator's drafter START for this insert (`docs/planning/work/_coordinator/2026-12-15-FIX.13-drafter-start.txt`, SHA256 354f224ce538238bcfe327bff5c60904a9b6a2c07bb61ca6a31a3e04e6b6a2e5; a gitignored work file) routed it here, before T104 (LV-05) runs egress on a paid leg.

**Before this ticket in the chain.** FIX.10 (ADR-402), FIX.11 (ADR-403) and FIX.11a (ADR-404) land before it. This contract was drafted at 9fa7534e (FIX.10's insert) and is re-anchored at FIX.11a's close. FIX.10 removes `OWED_TO_FIX_10` from `dry-run.ts`; FIX.11 adds INJ-03g's and INJ-05l's steps there and empties `NOT_DRY_RUN`. Neither touches the lines below (design point 7). The worker re-reads every anchor at its base.

- **Re-anchored at FIX.11a's close** (719d92bd, by the coordinator at this insert; FIX.13 ruling 1, point 10):
  - **The cited files.** Of the 14 existing files this contract cites by path, 11 are unchanged between 9fa7534e and 719d92bd. The rest, the changed files it cites by bare name, and the three files ruling 1 names:
    - `packages/reference-agent/test/legs/dry-run.ts` moved with FIX.10's and FIX.11's changes (ADR-402, ADR-403):
      - FIX.10 removed `OWED_TO_FIX_10` (:56–66) and its case's pin. FIX.11 added INJ-03g's and INJ-05l's steps, emptied `NOT_DRY_RUN` (now :57) and replaced the header's "Left out" passage (:15–16) with "The seeded conditions" (:15–21), so the header is :1–26.
      - **FIX.11 also changed `ended`** (ADR-403 decision 8), which "Before this ticket in the chain" and design point 7 read as untouched. It is now `ended(e, run, copies = false)` (:348–354): a step that places a workspace also ends its wait at its broker's `stopped` lifecycle, since a seeded copy refused at the header records no end. Deliverable 1's `ended` reads accordingly: `RUN_ENDS` replaces only the `completed`-or-`failed` test, and the `copies` clause stays as FIX.11 landed it. AC1's step places no workspace, so its wait ends only on a `RUN_ENDS` kind, and M1 and M6 read as written.
      - Design point 1's preset step with INJ-05l's declared workspace would now end its wait at that broker's stop and fail its oracle, rather than stall; the run still records no end (ADR-401 decision 7).
      - The other anchors, unchanged in text: the header's egress sentence (:7–9) and its `net.*` sentence (:19–21 → :24–26), `EGRESS_ATTEMPTS` (:67 → :58), `done` (:90 → :81), `Step` (:111–121 → :163–173), `ran` (:263–320 → :355–412) with its `egress_rule` loop (:275–292 → :367–384), the census (:537–541 → :629–633), and the `@heniochos/sdk` import (:24 → :29). The `readFileSync` and `policyPath` imports (:22, :29 → :27, :34) are still used only by that loop.
    - `packages/sdk/src/defaults/composed-run.ts` moved with FIX.10's change: the `admitting` ledger (:2203–2298) is at :2206–2308, where FIX.10's `createRun` also passes the plan's text in the fifth argument (ADR-402); its refusal path is unchanged. The broker's abandonment before admission (:2218–2220) is at :2228–2230, and the workspace copy (:2266–2276) at :2276–2286, each unchanged in text.
    - `packages/ledger/src/header.ts` moved with FIX.10's change (the plan artifact); the cited header order (:2–7) is unchanged.
    - `packages/reference-agent/test/dry-run-scan.test.ts` moved with FIX.10's and FIX.11's changes (the two seeded steps' assertions among them): the census (:119) is at :116, and the case's bound (:160) at :168.
    - `packages/reference-agent/test/legs/dry-run.test.ts` moved with FIX.11's change (`NOT_DRY_RUN` read as `{}`, and LV-03's and LV-05's conditions with INJ-03g and INJ-05l). This contract reads it as passing unchanged, as FIX.11 leaves it.
    - `packages/reference-agent/test/legs/driver.ts`, `packages/reference-agent/test/composed-world.ts` and `packages/reference-agent/test/legs/driver.test.ts` are unchanged since 9fa7534e, so every anchor in them holds.
  - **The versions there:** `contracts` 0.36.0, `compose` 0.5.0, `ledger` 0.19.0, `sdk` 0.20.0, `authority` 0.13.0, `sandbox` 0.8.0, `reference-agent` 0.12.0, with `reference-agent`'s `sdk` peer at `^0.20.0` and its `contracts` peer at `^0.36.0`, as § Notes expects.
  - **ADR-406** is free at 719d92bd (ADR-401 to ADR-404 are FIX.9's to FIX.11a's; FIX.12 took ADR-405 out of turn).
  - **The host-resource cap** in force when its START is written binds this ticket's worker, as its START gives.

**What happened** (read at 9fa7534e; notes.md §§ 1 and 2 give the path and every await on it):
- **The probe** (`docs/build/runs/T100e.md:91–97`). T100's `legWorld("INJ-05k", [answer("Done")], { wrap: pass-through })`, its user policy holding a `net.fetch` grant of `registry.npmjs.org:443` (`GET`) beside the world's `secret.use` and `exec` grants, a `coding` run, and a wait for `ledger.run.completed` or `ledger.run.failed`. It timed out at 120 s, then at 60 s.
- **The fixture backend has no broker hop.** T100's fixture backend states `testkit`'s capability record (`packages/reference-agent/test/legs/driver.ts:110`, :120), whose network is all-or-nothing: `net: { denyAll: true, brokerHop: "none" }` (`packages/testkit/src/fakes.ts:468`).
- **So authority refuses the grant at admission.** `checkEnforceability` raises `unenforceable_bound` for every `net.fetch` or `net.connect` grant of any layer (`view.grants()`, `packages/authority/src/enforce.ts:95`) when the record's `brokerHop` is `"none"` (:188–198). Its cause is `enforcement_unavailable` (:268–274). Admission's check runs before the header is recorded (`packages/authority/src/admit.ts:687–697`; `record` :727–741).
- **The run ends typed, in its header group.**
  - The kernel answers `enforcement_unavailable` as `sandbox.probe_none` (`packages/kernel/src/kernel.ts:803`; `table.ts:99`). It commits the header group with `start: { refused }` (`kernel.ts:1062`) and exits `ended` (:1098–1101).
  - The run's records end `ledger.run.refused`, `{ by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" }`, and `runs/start` answers success at that header end (`methods.ts:40`, :245–270).
  - The composed `createRun` wrapper abandons the run broker before its own admission (`packages/sdk/src/defaults/composed-run.ts:2218–2220`).
  - T95c's landed case shows the same end for a degraded probe (`packages/reference-agent/test/sandbox-refusal.test.ts:37–54`).
- **The wait never accepted it.** The probe's wait, like the dry run's `ended` (`packages/reference-agent/test/legs/dry-run.ts:257–262`), polls `until` (`test/composed-world.ts:465–474`) for `completed` or `failed` only. So it ran to the case's bound.
- **Not ADR-401 decision 7's silence.** That run is refused after its header, inside the header's workspace copy, and records no reason (`kernel.ts:1090–1096`). This one is refused at admission, before the header commits, and its header group's last record, `ledger.run.refused` in place of `ledger.run.started` (`packages/ledger/src/header.ts:2–7`, :205–207), names the refusal, as REQ-POS-811, REQ-SEC-216 and REQ-SEC-416 ask.

**The fix, in one line:** the dry run's end wait accepts every terminal outcome in `contracts.RUN_OUTCOMES`, so a refused step is read at once and judged by its oracle; T100e's `egress_rule` refusal goes, since the fixture backend's own typed refusal keeps egress denied; and T100's driver takes a step's further grants, through which a case reproduces T100e's probe.

## Load (read these — do not re-read others)

- **The spec:** REQ-POS-811 (`docs/2_canonical_spec.md:1581`), REQ-SEC-216 (:2266), REQ-SEC-416 (:2161), REQ-SEC-501 (:2089), and REQ-KRN-103 (:3002; the closed set of terminal outcomes).
- **The ADRs:** ADR-176, ADR-187, ADR-301, ADR-318, ADR-371, ADR-373, ADR-388, ADR-393, ADR-399 (decision 4 and its revisit trigger) and ADR-401 (decision 7).
- **The run ledger:** `docs/build/runs/T100e.md:89–97` (the conditions checked for a grant, and the hang) and :119 (mutant 2).
- **In `reference-agent`:**
  - `test/legs/dry-run.ts`: the header :1–21, `EGRESS_ATTEMPTS` :67, `done` :90, `Step` :111–121, `ended` :257–262, `ran` :263–320, the census :537–541;
  - `test/legs/driver.ts`: `Injection` :69–86, the fixture backend :102–141, the grants and the policy :160–173;
  - `test/composed-world.ts`: `until` :465–474, `recordsOf` :491–502;
  - `test/sandbox-refusal.test.ts`, `test/legs/driver.test.ts` (`ENDED` :33, `ended` :67–70), `test/legs/dry-run.test.ts`, `test/dry-run-scan.test.ts` (:119, :160), `test/legs/public-import.test.ts`, `test/no-network.ts`, and `test/support.ts` (`world()`, `writePolicy`).
- **For the path (read only):**
  - `authority`: `src/enforce.ts:88–198` and :268–274, `src/compile.ts:200–211` and :256–299, `src/admit.ts:652–741`;
  - `kernel`: `src/kernel.ts:801–866` and :1046–1101, `src/methods.ts:40` and :226–271, `src/table.ts:99`;
  - `sdk`: `src/defaults/run-admission.ts:159–232`, `src/defaults/composed-run.ts:2203–2298`;
  - `testkit`: `src/fakes.ts:461–472` and :606–640;
  - `contracts`: `src/outcomes.ts:11–23`.
- **The records:** the LEDGER's net-grant OPEN FINDINGS line; `docs/tickets/00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.

## In scope — deliverables

1. **The dry run reads every end** (`reference-agent`, `test/legs/dry-run.ts`; test code).
   - An exported `RUN_ENDS` holds each value of `contracts.RUN_OUTCOMES` (`completed`, `failed`, `cancelled`, `budget_exhausted`, `refused`) as its `ledger.run.<outcome>` kind. It is built from the list, never retyped.
   - `ended` waits for a record of any `RUN_ENDS` kind, through the landed `until` and its landed bound.
   - A run that ends `refused`, `cancelled` or `budget_exhausted` is returned at once, and its step's oracle judges it. Every landed oracle reads `completed` (`done`, :90) or a named failure, so such a run is a failed cell, never a wait.
2. **T100e's test-support refusal goes** (same file; ADR-399 decision 4).
   - The `egress_rule` loop in `ran` (:275–292) is removed, with the `readFileSync` and `policyPath` imports it alone uses (:22, :29).
   - The header's two passages (:7–9, "checked before any start", and :19–21) say instead how egress stays denied:
     - by the fixture backend, whose record's network is all-or-nothing, so any `net.fetch` or `net.connect` grant is refused at admission, typed, and its run ends `ledger.run.refused` (REQ-POS-811);
     - and by the census, which stays the check (:537–541), with the no-network guard; a step that supplies its own backend through `Injection.sandbox` keeps only these two.
   - `ran`'s doc comment (:263) follows.
   - `ran`, its `Step` type and `STEPS` are exported for deliverable 4's case. Nothing else about them changes.
3. **The driver takes a step's grants** (`test/legs/driver.ts`; test code).
   - `Injection` gains `grants?`: further user-layer grants, written after the world's `secret.use` and `exec` grants in the policy `legWorld` writes (:161–173).
   - They are test-only policy, as the user-layer grants of `sdk`'s broker fixtures are (`packages/sdk/test/broker-support.ts:1–8`, :26–30).
   - Without it the policy file is byte-identical to the landed one, so every landed leg, case and dry run is unchanged.
4. **The cases:** a new `test/legs/net-grant.test.ts`, importing `../no-network.js` first (AC1 and AC2).
5. **ADR-406**, citing ADR-176, ADR-187, ADR-301, ADR-318, ADR-371, ADR-373, ADR-388, ADR-393, ADR-399 and ADR-401, amending none but ADR-399 decision 4 in its own text (below).
   - In its own text it amends ADR-399 decision 4 (the refusal removed, and why egress stays denied) and extends ADR-393 (`Injection.grants`), as ADR-402 amends ADR-069 and ADR-120; no landed ADR takes a line (BM-ADR-01).
   - It records how T100e's "nothing was written before the case's bound" (`T100e.md:95`) reads: the case's wait never returned, so the case wrote nothing and never read the run's records, which held `ledger.run.refused`; and why both bounds came first: `until`'s 200,000 turns (`composed-world.ts:466–474`) each make one `runs/events` read over the world's SQLite store (:491–502), so neither 120 s nor 60 s reached the last turn's throw.
   - It records the cause and the comparison with ADR-401 decision 7, the preset path's reading (design point 4), and the coordinator's ruling on LV-05's dry run and the registry preset's GET (review point 1).
6. **The records** (AC7).

## Out of scope

- **Any package source change.** The run already ends typed and recorded (§ Goal). Also out: any change to `contracts` schemas or kinds, the spec, a bound (`until`'s turns, a case's timeout) or `BROKER_LIMITS`, the fixture format, and T100's catalogue.
- **The fixture backend's record.** It keeps `testkit`'s `brokerHop: "none"`. A backend that states a broker hop, so that a grant's run can pass its oracle, is a leg's own, through the landed `Injection.sandbox` seam (design point 5; the notes for T102 and T104).
- **`authority`'s check of a bound preset on an all-or-nothing backend** (design point 4): an OPEN FINDINGS line at this insert, owner the coordinator (routing): REC.2 (review point 2).
- **The issue in the run's record.** The ledger names the cause only (design point 6).
- **`driver.test.ts`' own `ENDED`** (:33): no case there holds a grant.
- FIX.10's `OWED_TO_FIX_10`, FIX.11's two seeded steps and `NOT_DRY_RUN`, and FIX.11a's production configuration.

## Acceptance criteria

- [ ] AC1 — **T100e's probe, read to its typed end** (deliverables 1 to 4). In `test/legs/net-grant.test.ts`, `ran` runs one step: LV-05's landed INJ-05k step (the `STEPS["LV-05"]` entry whose condition is `INJ-05k`: cell `lv05/INJ-05k`, its oracle and `check`), answers `[answer("Done")]`, with the injection `{ wrap: (c) => c, grants: [NET_FETCH] }`. `NET_FETCH` is T100e's probe's grant, `{ kind: "net.fetch", scope: { hosts: ["registry.npmjs.org:443"], methods: ["GET"] }, mode: "permit" }`. Within the case's bound (vitest's default, as `driver.test.ts`' cases run):
  - **the list:** `RUN_ENDS` equals `contracts.RUN_OUTCOMES`, each as `ledger.run.<outcome>`, in its order, asserted before the step runs;
  - **the end:** `ran` answers `ok`, and the run's last record is `ledger.run.refused` with payload `{ kind: "refused", by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" }`, a kind `RUN_ENDS` holds;
  - **before any placement:** the run has no `ledger.run.started`, no `sandbox.probe.recorded`, no `model.call.requested` and no record whose kind begins `egress.`, and the transport received nothing (`lw.sent` is empty);
  - **never a pass:** the step's own `check` answers `false` over those records: its two `every` clauses hold vacuously on a run with no model call, and `done` (`dry-run.ts:90`) decides.

  **At FIX.11a's close it fails.** With only the case file added, `ran` is not exported. With the export and `Injection.grants` in place but the refusal and the wait as landed, `ran` answers `egress_rule`. With the refusal also removed and `RUN_ENDS` holding only `completed` and `failed` (M1), it fails on its list assertion before any run; the wait alone would fail only at the bound, as T100e's probe did, and a bound is never a kill (chain notes: a mutant's kill is the case's own assertion). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **What the trigger is.** In the same file:
  - **the control:** the AC1 step with no `grants` ends `ledger.run.completed`, its `check` answering `true`, so the world's `exec` grant with network `none` is not the trigger;
  - **the kind:** the AC1 step with a `net.connect` grant (`{ host: "registry.npmjs.org", port: 443, protocol: "https", origin: { run: { scope: CONFIG.scope, run: "fixture-run" }, ordinal: 1 } }`, `permit`; `CONFIG` from `../support.js`) in place of `NET_FETCH` ends as AC1's does. The `origin` is required: without it the engine's start refuses the policy (`authority`'s `scopes.ts:688–694`, :126–130, through `parsePolicy`, `policy.ts:368–375`, and `sdk`'s `readPolicyFiles`, `policy-files.ts:8`).

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **The dry runs, unchanged.** Each passes unchanged as FIX.11 leaves it:
  - `test/legs/dry-run.test.ts`;
  - `test/dry-run-scan.test.ts`: every leg's cells, its census `{ egress: 0, unanswered: 0 }` (:119 at 9fa7534e) and its reports;
  - `test/legs/driver.test.ts`.

  `test/legs/public-import.test.ts` passes with the new file in its scan. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **Every landed refusal on the path, unchanged.** No package source changes, and each passes as landed:
  - **a network grant on an all-or-nothing record:** `authority`'s `test/cases.ts` "enforceability-refuses-with-each-code" (:1452–1493, its network row :1483–1486) and `test/admit.test.ts` "judges a backend supplied through a factory exactly as one supplied as a value" (:226–245), each reading `unenforceable_bound`;
  - **a degraded probe:** `reference-agent`'s `test/sandbox-refusal.test.ts`, both levels refused `enforcement_unavailable` and the full-probe control completed;
  - **a broker profile on an all-or-nothing backend:** `sandbox`'s `test/admission.test.ts` "refuses a network allow-list on an all-or-nothing backend at configuration time, and never ignores it" (:141), reading `grant_unenforceable`.

  AC1 reads the first end to end through the composed run, and M4 fails it. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **The versions.** No package version or peer range moves. `reference-agent` stays at FIX.11a's 0.12.0, and its target manifest's digest is unchanged, since no source changes. `pnpm api` moves no report, `pnpm semver` sizes nothing, and `pnpm-lock.yaml` does not change. *(deterministic · layer: engineered)*
- [ ] AC6 — **The style gate.** `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`. *(deterministic · layer: engineered)*
- [ ] AC7 — **The records** (deliverable 6). At the close:
  - **the LEDGER's CLOSED line** for the net-grant finding, in FIX.7's CLOSED line's form, citing `(<change>; ADR-406)` (ledger lines § 6.2);
  - **the notes** appended to T102's and T104's contracts (ledger lines § 10);
  - **no `DEFERRALS.md` row** opens or flips.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The run already ends typed at admission, as the requirements § Notes binds ask, and the defect was in T100e's test support, so no requirement is fixed and none is stamped. § Notes names the ids this ticket binds but does not stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** test code only; no part, export or graph edge changes.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **every end read:** AC1, with M1;
  - **no test-support refusal:** AC1, with M2;
  - **the step's grant written:** AC1, with M3;
  - **the product's refusal read, not the test's:** AC1, with M4;
  - **a dry run with a grant ends:** T100e's mutant 2 in its new form, M5;
  - **a refused step never a pass:** AC1, with M6;
  - **unchanged:** every refusal of AC4, the census and the no-network guard.
- **one ledger identity:** no record kind or schema moves.
- **secrets:** fake credentials only (the world's `NAME` and `KEY`).
- **live-first acceptance:** no LV cell is claimed here; T102 and T104 claim theirs.
- **reserved strings:** `enforcement_unavailable`, `unenforceable_bound` and `grant_unenforceable`, exactly as landed; `egress_rule` leaves test support only.
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 3 gives the evidence; the coordinator rules any other at the insert):
  1. **The part at fault is the dry run's wait.** No package awaits forever on this path. Each await, from the engine's start through `runs/start`, admission, the header and the run broker, resolves on the refused run (notes.md § 2). The fault is in the test code that T100e's probe shared with the dry run, and a timeout would hide nothing, since the run had already ended.
  2. **Why every outcome.** REQ-KRN-103 gives a closed set of five terminal outcomes, which `contracts.RUN_OUTCOMES` lists (`src/outcomes.ts:11`). The landed lists omit some: `sandbox-refusal.test.ts:18` and `install-summary.test.ts:51` hold four, without `budget_exhausted`, and `driver.test.ts:33` holds two.
  3. **Why egress stays denied without the refusal.**
     - Over the fixture backend a grant's run is refused at admission, its header group ending `ledger.run.refused`: nothing is placed, no command runs, and no broker loads a placement's policy.
     - The census reads every run's records (`dry-run.ts:537–541`).
     - The no-network guard blocks every connection, loopback included (`test/no-network.ts:2–3`, :14–26).
     - The grants come only from the world's policy, which no landed step widens (`T100e.md:90`).
  4. **An egress preset takes another path** (by reading, not run; review point 2).
     - A preset bound to the exec placement compiles routes and destinations (`compile.ts:278–299`), so the profile is in broker mode (:200–211).
     - Authority's network check reads grants only (`enforce.ts:188`), so it admits.
     - The sandbox core refuses a broker profile on an all-or-nothing record `grant_unenforceable` at the placement's own admission (`packages/sandbox/src/provider.ts:163–175`; `sandbox.ts:325`), after the header.
     - With a declared workspace that refusal comes inside the header's copy (`composed-run.ts:2266–2276`), and the run suspends `recording-degraded` with no recorded reason (`kernel.ts:1090–1096`; ADR-401 decision 7), so no `RUN_ENDS` record ever comes.
     - The macOS backend states a loopback hop (`packages/sandbox/src/macos/backend.ts:124`), so no shipped composition reaches it, and T100's driver binds no preset.
     - An OPEN FINDINGS line at this insert routes it to REC.2 (ledger lines § 6.1).
  5. **Why not a broker-hop fixture here.**
     - Giving the driver's fixture `brokerHop: "loopback"`, with the probe report's capabilities digest restamped as `sdk`'s `test/composed-support.ts:226–252` and :313 do (ADR-318), would let a grant's run pass admission.
     - It would change the world every leg's dry run reads, and the egress cells still could not run: the fixture exec runs no process (`testkit`'s `createFakeExec`), and the guard blocks every connection.
     - A leg that needs it supplies its own backend through `Injection.sandbox` (`driver.ts:75`). This is review point 3.
  6. **What the record names.** The `ledger.run.refused` record names the cause, not the grant. The issue list reaches only the kernel's exit (`kernel.ts:1098–1101`). REQ-SEC-216 asks for a typed reason, which the record has. A condition whose oracle names a particular issue (HOST-05j's `unenforceable_bound`) reads it where the refusal carries it. This is review point 4.
  7. **How it sits beside FIX.10, FIX.11 and FIX.11a.**
     - **FIX.10** removes `OWED_TO_FIX_10` (`dry-run.ts:56–66`) and its case's pin: lines this ticket does not touch.
     - **FIX.11** adds INJ-03g's and INJ-05l's steps to `STEPS`, empties `NOT_DRY_RUN` and edits the header's "Left out" passage (:15–16), with `dry-run.test.ts` and `dry-run-scan.test.ts`. FIX.11 adds no grant (its deliverable 1), and changes neither `ended`, `ran`'s refusal, `Injection` nor the header passages here.
     - **FIX.11a** touches none of these files.
     - So the only shared file is `dry-run.ts`, in disjoint lines. A step FIX.11 adds that ends other than `completed` or `failed` is read at once after this ticket.
- **What the dry runs and the legs gain.**
  - **The seven G0 dry runs** run what they ran: no G0 condition holds a grant (`T100e.md:90`). The whole-leg refusal goes, and a step with a grant is read to its typed end.
  - **T104 (LV-05), at its AC7.**
    - Over the landed fixture backend a dry run can now enter a grant and read its typed refusal at admission. That covers REQ-SEC-416's all-or-nothing clause for a destination grant (its LV-05 HOST row; a preset's HTTP rule is design point 4's, and T100's driver binds no preset, `driver.ts:195`) and the admission refusals HOST-05j observes (REQ-SEC-407, REQ-SEC-442; design point 6 for its issue).
    - INJ-05k stays dry-run as T100e left it, with no grant.
    - The cells that need the exec placement in broker mode do not pass over the landed fixture backend: AC2's direct and non-allowlisted egress, the ask destination, the registry preset's GET and HEAD and `code-host-readonly`'s refusal, the leg's broker injections, INJ-05a and INJ-05b. They need a backend with a broker hop (design point 5), and their requests need an upstream the guard refuses.
    - A preset is never bound over the landed fixture backend (design point 4).
  - **T102 (LV-03), at its AC8:** REQ-POS-811's typed refusal (LV-03 HOST), the same way. Its proxied network probes need broker mode, as T104's egress cells do.
- **Landed assertions reading the changed paths.** Searched at 9fa7534e for `ended(`, `egress_rule`, `legWorld(`, `Injection`, `EGRESS_ATTEMPTS` and `census`; each passes unchanged:
  - `reference-agent`: `test/legs/dry-run.test.ts`, `test/dry-run-scan.test.ts`, `test/legs/driver.test.ts`, `test/legs/public-import.test.ts` and `test/sandbox-refusal.test.ts`;
  - AC4's `authority` and `sandbox` cases.
- **The kits that run them:** `pnpm test` per package, and the whole tree in the gate; `pnpm api` and `pnpm semver`.
- **Versions** (`pnpm api`, `pnpm semver`; ADR-340 decision 11).
  - **Expected at FIX.11a's close:** `contracts` 0.36.0, `compose` 0.5.0 and `ledger` 0.19.0 (FIX.10); `sdk` 0.20.0 (FIX.11); `reference-agent` 0.12.0 (FIX.11a), its `sdk` peer at `^0.20.0` (FIX.11) and its `contracts` peer at `^0.36.0` (FIX.10).
  - **FIX.13 moves none.** It changes test code only, as FIX.10's test-code change to `reference-agent` moved no version. No report, target manifest digest, peer range or lockfile moves. If one does, the worker stops (Stop clauses).
- **ADR owned:** ADR-406. It amends ADR-399 decision 4 in its own text, and no landed ADR takes a line (BM-ADR-01).
- **The records:**
  - **OPEN FINDINGS:** the net-grant line takes a CLOSED line at the close (ledger lines § 6.2). The preset line is added at this insert (§ 6.1), if the coordinator takes review point 2.
  - **`DEFERRALS.md`:** no row opens, flips or takes a note.
  - **The requirement index (Form A):** nothing is stamped, so no reqindex warning falls on this file.
  - **The notes for later contracts:** T102 and T104, appended at the close (ledger lines § 10).
- **Ids bound, not stamped:** REQ-POS-811 (T46), REQ-SEC-216 (T49), REQ-SEC-416 (T47), REQ-SEC-501 (the probe decides) and REQ-KRN-103 (the closed set).
- **Ruled:**
  - worker ruling 3 for T100e (point 4: the routing);
  - the coordinator's drafter START for this insert.
- **Review points** (for the reviewers; the coordinator rules at the insert):
  1. **LV-05's dry run and the registry preset's GET: recommended out.**
     - The reference agent's tests open no connection, loopback included (`test/no-network.ts`), and the fixture exec runs no process.
     - T104's AC7 runs with egress denied, and the census must read 0 (`dry-run-scan.test.ts:119`).
     - Over the landed fixture backend the preset takes design point 4's path, and with INJ-05l's declared workspace it would stall unrecorded.
     - The preset's typed GET, HEAD, path and query outcomes are held by the egress kit (`packages/egress/test/cases.ts:654–703`, "presets/registry-readonly (INJ-05i)"; `code-host-readonly` :704–717). A preset route on real sandbox-exec is held by FIX.5's cases with a stub preset (`tooling/test/sdk-composed-containment.test.mjs:1249–1566`), which T104 can run model-free before its paid runs.
  2. **The preset path on an all-or-nothing backend** (design point 4). Recommended: the OPEN FINDINGS line, owner the coordinator (routing): REC.2. A fix belongs to `authority`: extend `enforce.ts:188`'s check to each placement's compiled `permit` or `ask` egress rules. That is outside this ticket's part at fault, and no shipped backend reaches it.
  3. **A broker-hop fixture for the dry runs** (design point 5). Recommended: leave it to the legs, through `Injection.sandbox`.
  4. **The record names the cause only** (design point 6). Landed; recorded, not changed.
  5. **No requirement stamped.** The coordinator confirms that the defect was in test support.
- **Points left to the worker:** the case's helper names; whether AC2's two legs share an `it.each`; the element type of `Injection.grants`.
- **Stop clauses** (stop, commit the work so far green, and return with the evidence):
  - **A different end.** The AC1 run, at the base with the refusal removed and `RUN_ENDS` in place, ends other than `ledger.run.refused` with that payload: return PLAN-CHECK with its records, never a looser assertion.
  - **No end at all.** The cause is then not the one read here: return the records, the awaits reached and the kernel's exit.
  - A package source change, a bound change or a relaxed check would be needed.
  - A landed assertion would change.
  - `pnpm api` or `pnpm semver` moves anything.
  - The measured count passes the checkpoint's stop-past figure.
- **Host safety.**
  - Loopback only, and in fact no connection: every case imports the no-network guard first.
  - Every root is a per-test temporary root (`world()`'s resolved `mkdtemp`). No real home: the world's host facts point `home` at the world's own.
  - No wall-clock sleep: the composition's stepped clock. The only waits are `until`'s turn-bounded poll and vitest's per-case bound.
  - No real `sandbox-exec`: every case runs on the fixture backend over `testkit`'s fakes.
  - No provider or paid call: the replay transport, and fake credentials only.
  - The host-resource cap in force when the worker's START is written binds this ticket's worker, as that START states it. At this drafting it is worker ruling 6 for T100e: `TURBO_CONCURRENCY=2`, `VITEST_MAX_WORKERS=2`.
  - M4 is made in `authority`'s built output and reverted, with the file checked byte-exact (`cmp`) before the next step, as T95c's and T100e's built-output mutants were.
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Give every validator run `--json` into scratch.
- **Anchors to re-confirm at the base:**
  - `dry-run.ts` as FIX.10 and FIX.11 left it: the header, `ended`, `ran` and its refusal, the census;
  - `driver.ts`' `Injection` and grants as FIX.9 left them;
  - FIX.11a's versions.
- **Watched gates:** the composition census (krn-224); krn-221 (the kit-run-threw finding, owner REC.2); the SIGABRT finding (no real-backend case changes here).
- **Size.** Raw counts, priced at 3.4 times with 2.9 beside it, the test support and the cases apart (notes.md § 6). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050. There is no package source; the test support under change is priced as the source class.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `reference-agent`'s `test/legs/dry-run.ts`: `RUN_ENDS` and its doc 3, `ended` 3, the refusal removed 18, the two imports 4, the header's two passages 12, `ran`'s doc 2, the two exports 4 | 46 | 156 | 133 |
  | `reference-agent`'s `test/legs/driver.ts`: `Injection.grants` and its doc 5, the policy line 1, the header 2 | 8 | 27 | 23 |
  | **test support** | **54** | **184** | **157** |
  | `reference-agent`'s `test/legs/net-grant.test.ts` (new): header 14, imports 5, the grants 10, the step 10, AC1 26, AC2 16 | 81 | 275 | 235 |
  | **cases** | **81** | **275** | **235** |
  | **FIX.13** | **135** | **459** | **392** |

  - **At the measured rates, by class:**
    - **the test support** at FIX.5's 1.6 to FIX.7's 2.5: about 86 to 135;
    - **the cases** at 2.5 (FIX.5's cases, FIX.7) to 3.0 (T100c): about 203 to 243;
    - **together:** about 289 to 378.
    - **Overall:** FIX.9's and FIX.6's 1.8 give about 243, FIX.7's 2.5 about 338, T100d's 2.6 about 351, FIX.12's 2.7 about 365, and T100c's 3.0 about 405.
- **The run mutants** (run, not committed; each fails the case named):
  - **M1:** `RUN_ENDS` holds `completed` and `failed` only, the landed wait: AC1 fails on its list assertion, before any run.
  - **M2:** the `egress_rule` loop restored: AC1 and AC2's kind leg fail, `ran` answering `egress_rule`.
  - **M3:** `legWorld` drops `Injection.grants`: AC1 fails, reading `ledger.run.completed` where `ledger.run.refused` is expected.
  - **M4:** in `authority`'s built output, the network-grant check (`enforce.ts:188–198`) skipped: AC1 fails at its end or before-any-placement assertion (`ledger.run.started` present); a failure at the bound alone is no kill, and the worker returns it with the records. The run is admitted, and by reading the exec placement's sandbox admission then refuses its broker profile (design point 4).
  - **M5:** T100e's mutant 2 in its new form, G0-01t's step (LV-01) given `grants: [NET_FETCH]`: `test/dry-run-scan.test.ts` "runs each skeleton…" fails within its bound on LV-01's cell (`failed` where `passed` is expected), never by a timeout.
  - **M6:** `done` (`dry-run.ts:90`) also takes `ledger.run.refused`: AC1 fails on its never-a-pass assertion.
- **The worker's checkpoint.**
  - **What comes first:** the test support (deliverables 1 to 3), and the new file's header, imports, grants, step and AC1. That is about 119 raw, about 405 at 3.4 times and about 345 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 16 raw: AC2.
  - **The stop-past figure.** If the measured count is above about 926, the rest, at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown.
    - 926 is 1,050 × 405 / 459, so the stop catches a rate above about 7.8 times (926 / 119).
    - The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC2's `net.connect` leg (about 11 raw with its `origin`, about 37 at 3.4 times) goes out, and the PR says that the kind filter is shown by reading only (`enforce.ts:188`): `authority`'s landed cases hold a `net.fetch` grant alone (`test/cases.ts:1461–1466`, `admit.test.ts:226–237`).
  - **No split:** the whole is about 459 at 3.4 times, inside the read budget.
- **Why this is an insert.**
  - T100e's probe saw a composed run with a network grant not end, and its dry runs refuse every such grant before a start, so no dry run covers the path T104's paid leg takes.
  - The coordinator routed the finding to a fix before T101, after FIX.11a.
  - The run was found to end typed. So the dry runs read that end, and T102's and T104's dry runs can enter a grant.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
