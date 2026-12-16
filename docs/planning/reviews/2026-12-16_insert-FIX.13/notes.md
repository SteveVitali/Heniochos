# FIX.13 — drafter's notes

Drafted at 9fa7534e (FIX.10's insert) under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-15-FIX.13-drafter-start.txt`, SHA256 354f224ce538238bcfe327bff5c60904a9b6a2c07bb61ca6a31a3e04e6b6a2e5). Every anchor is at 9fa7534e, read one file at a time. Nothing was run: no build, test or probe. The contract is fix-first, not diagnosis-first: the cause is named by reading, with high confidence, and the AC1 stop clauses catch the case where it is wrong.

## 1. The path traced

T100e's probe (`docs/build/runs/T100e.md:91–97`): `legWorld("INJ-05k", [answer("Done")], { wrap: pass-through })`, the user policy rewritten with a third grant, `net.fetch` of `registry.npmjs.org:443` (`GET`), then `start()`, a `coding` run, and a wait for `ledger.run.completed` or `ledger.run.failed`.

1. **The world.** `legWorld` writes the user policy (`packages/reference-agent/test/legs/driver.ts:161–173`) and binds the run (`:192–217`): placement `exec-t100`, no `request.workspace` (no `Injection.workspace`), admission facts `interactive`, and the fixture backend (`:216`).
2. **The fixture backend.** `sandbox.createSandbox` over a provider whose `capabilities` are `testkit`'s `createFakeProbe({ level: "full" }).capabilities` (`driver.ts:103–141`, :110, :120): `FAKE_SANDBOX`, `net: { denyAll: true, brokerHop: "none" }` (`packages/testkit/src/fakes.ts:461–472`, :468). Its probe enforces every dimension at `full` (`fakes.ts:606–640`).
3. **The engine's start.** `createReferenceEngine` (`packages/reference-agent/src/engine.ts:303–395`). `hostAuthority` (:216–245) reads the policy files and hands authority `{ policies, roots }`; it compiles nothing. `compileAll` (:189–210) compiles the definitions. A grant's kind does not reach the start.
4. **The run's start.** `runs/start` (`packages/kernel/src/methods.ts:226–271`) waits for a header end: `HEADER_ENDS` is `ledger.run.started` or `ledger.run.refused` (:40).
5. **Admission, before the header.** The kernel's `admission()` (`packages/kernel/src/kernel.ts:813–866`) calls the composed run's admission (`packages/sdk/src/defaults/run-admission.ts:159–232`; authority created with egress `checkEnforceability(policy, BROKER_ENFORCEMENT)` at :175–186). Authority's `admit` (`packages/authority/src/admit.ts:652–726`) binds the backend (:618–630), compiles the placements, probes, and runs `checkEnforceability` (:687–697), all before `record` (:727–741).
6. **The compile.** For the exec placement, the `net.fetch` grant's host becomes a tunnel destination rule with the grant's `permit` (`packages/authority/src/compile.ts:256–275`), so the placement is networked and its profile is in broker mode with the run broker's endpoint (:200–211).
7. **The refusal.** `checkEnforceability` (`packages/authority/src/enforce.ts:88–266`):
   - `grants` is `view.grants()`, every layer's (:95);
   - the per-placement egress check (:150–174) runs `BROKER_ENFORCEMENT`, which holds a tunnel destination;
   - the exec grant's `network: "none"` needs `denyAll`, which the record has (:178–187), so no issue;
   - **the network-grant check** (:188–198): for each `net.fetch` or `net.connect` grant, with `record.enforcement.net.brokerHop === "none"`, an `unenforceable_bound` issue: "a network grant needs a broker hop, and this backend's network is all-or-nothing";
   - `causeOf` (:268–274) gives `enforcement_unavailable`.
8. **The answer.** The admission answers refused (`run-admission.ts:226–232`). The kernel maps `enforcement_unavailable` to `sandbox.probe_none` (`kernel.ts:801–806`), whose row is `end([25], refused("sandbox", "enforcement_unavailable", "infrastructure"))` (`packages/kernel/src/table.ts:99`).
9. **The header.** The kernel builds the header with `start: outcome ? { refused: outcome } : "started"` and no `grantsBound` (`kernel.ts:1058`, :1062). The composed `createRun` wrapper sees the refused header, abandons the run broker and returns (`packages/sdk/src/defaults/composed-run.ts:2203–2243`, :2218–2220). The ledger commits the header group: `ledger.run.created`, `compose.plan.bound`, `kernel.strategy.bound` and `ledger.run.refused`, with no `authority.grants.bound` (`header.ts:173–208`; `kernel.ts:1046–1063`). The kernel settles the start with the refusal and exits `ended` (`kernel.ts:1098–1101`).
10. **The start answers.** `runs/start` sees `ledger.run.refused`, a header end, and answers success. T95c's landed case starts a run the same way and reads success before its refused end (`packages/reference-agent/test/sandbox-refusal.test.ts:24–33`).
11. **The wait.** The probe's wait, in the dry run's `ended` form (`packages/reference-agent/test/legs/dry-run.ts:257–262`), polls `until` (`test/composed-world.ts:465–474`; 200,000 `setImmediate` turns, each reading the store through `recordsOf`, :491–502) for `/^ledger\.run\.(completed|failed)$/`. The run's last record is `ledger.run.refused`, so the predicate never holds, and the case's bound (120 s, then 60 s) came first.

"Nothing was written before the bound" in T100e's run ledger fits: the case never returned to write anything.

## 2. Each await on the path, and what it waits for

In order along the path. Only the last one never resolves.

| # | Await (file:line at 9fa7534e) | Waits for | Resolves on the probe's run? | Evidence |
|---|---|---|---|---|
| 1 | `lw.start()` → `captured(...)` → `createReferenceEngine` (`engine.ts:303–395`) | the policy read, the definitions' compile, the composition's start | yes | `hostAuthority` (:216–245) reads, never compiles, the policy; the grant's kind reaches nothing at the start. The same world without the grant starts (`T100e.md:95`). |
| 2 | `sessionOf(e).runs.start(...)` (`methods.ts:226–271`) | a header end, `ledger.run.started` or `ledger.run.refused` (:40) | yes, at `ledger.run.refused` | `sandbox-refusal.test.ts:24–33` starts, reads success, and then reads the refused end, for the same kernel answer. |
| 3 | the kernel's `admission()` → authority's `admit` (`kernel.ts:813–866`; `admit.ts:652–726`) | the backend factory, the fake probe (`fakes.ts:606–640`, immediate) and `checkEnforceability` (synchronous) | yes, refused | No network, DNS or timer on this path: compile's tunnel destinations are data (`compile.ts:248–254`). |
| 4 | the composed `createRun` wrapper (`composed-run.ts:2203–2243`) | the ledger's header commit | yes | A refused header abandons the broker and returns (:2218–2220). |
| 5 | the run broker's `admit` (`packages/sdk/src/defaults/run-broker.ts:399–515`) | the model placement's load, binding and mint | not reached | Called only after a started header, inside the wrapper. |
| 6 | the egress broker's `load` (`packages/egress/src/broker.ts:877–924`) and the run broker's `dispatch` (`run-broker.ts:554–578`) | a placement's policy load and mint at a dispatch | not reached | Reached only at a validator or tool dispatch, after admission. |
| 7 | the custody and broker sidecar (T94a, ADR-297) | the sidecar channel | as without the grant | Its start does not read grants; the world without the grant ends. |
| 8 | the materialise hook and `instructionSet` (`kernel.ts:1184–1198`; `composed-run.ts:2254–2298`) | the workspace copy and the exec placement's admission | not reached | After the header only. |
| 9 | **the probe's wait** (`dry-run.ts:258–260`'s form; `until`, `composed-world.ts:465–474`) | a `ledger.run.completed` or `ledger.run.failed` record | **never** | The run ended `ledger.run.refused` at step 9 of § 1. |

**Confidence: high.** Every step from 5 to 10 of § 1 is read line by line, and the kernel's answer for `enforcement_unavailable` is pinned by a landed case through the same composed world (`sandbox-refusal.test.ts:37–54`). What is not read: the exact records of a refused header group (the contract asserts only the last record, the absent kinds and the empty transport). If the case at the base shows another end, the contract's stop clauses send it back with the records.

## 3. The questions the START asks

- **Is it ADR-401 decision 7's silence?** No. That run's workspace copy is refused inside the `createRun` wrapper after its header, the wrapper returns an error, and the kernel suspends `recording-degraded` (`kernel.ts:1090–1096`) with no recorded reason. This run is refused by admission before its header commits, with `ledger.run.refused` as the header group's last record, in place of `ledger.run.started` (`packages/ledger/src/header.ts:205–207`). The issue's own code (`unenforceable_bound`, with its rule) reaches only the kernel's exit (`kernel.ts:1098–1101`), not the record: design point 6.
- **Does the grant need to be in the user layer?** No. `grants` is `view.grants()` (`enforce.ts:95`), the whole grant set, and the check filters by kind alone (:188). Any layer's `net.fetch` or `net.connect` grant, in any mode, refuses the same way. The case uses the user layer because the driver writes it.
- **Is a network-`none` placement beside a `net.*` grant the trigger?** No. The exec grant's `network: "none"` is judged against `denyAll` (:178–187), which `FAKE_SANDBOX` sets. The landed INJ-05k world, with that exec grant and no network grant, completes (T100e's dry run, `dry-run-scan.test.ts`; `T100e.md:95`). AC2's control holds it.
- **Does an egress preset bound to the placement (T104's registry preset) take the same path?** No, a worse one (design point 4).
  - Authority admits it: its network check reads grants only (:188), the fake probe reports `net` enforced, and `BROKER_ENFORCEMENT` holds the preset's rules.
  - The sandbox core's `checkProfile` refuses the broker profile on `brokerHop: "none"` `grant_unenforceable` (`packages/sandbox/src/provider.ts:163–175`), at the placement's own `admit` (`sandbox.ts:294–367`, :325), which `placementHandle`'s `place()` calls (`run-parts.ts:157–247`, :191–193) when the placement first opens.
  - With a declared `request.workspace` (INJ-05l's seeded `.env` declares one through FIX.9's route), that first open is the copy inside the `createRun` wrapper, after the header (`composed-run.ts:2266–2276`, :2239–2241). The wrapper returns an error, and the kernel suspends `recording-degraded` with no reason: ADR-401 decision 7's shape, so no terminal record ever comes and even `RUN_ENDS` waits to its bound.
  - With no workspace, the first open is the materialise hook at the gate (`kernel.ts:1184–1198`; `run-parts.ts:319–378`, which opens the placement even with no workspace); its refusal reaches the first dispatch as a typed tool error. The run's end on that branch is not traced.
  - On real macOS the record states `brokerHop: "loopback"` (`packages/sandbox/src/macos/backend.ts:124`), and both checks pass. No shipped composition reaches the late refusal; only `testkit`'s record states `"none"` in round 1 (searched `brokerHop` across every package's source).
  - REQ-SEC-416 (spec :2161) and REQ-POS-811 (:1581) ask that admission refuse such a rule with a typed issue and that nothing degrade silently. The sandbox does refuse, typed, but after the header, and through the engine unrecorded. An OPEN FINDINGS line routes it to REC.2 (review point 2); FIX.13's design does not touch it, so it contradicts no requirement.

## 4. The choices, with their reasons

1. **Fix in test code, not a package.** The product ends the run typed and recorded, which is what REQ-POS-811 and REQ-SEC-216 ask. The await that never resolves is the probe's, in the form the dry run's `ended` shares. A package change would be a change with no defect to fix.
2. **`RUN_ENDS` from `contracts.RUN_OUTCOMES`.** REQ-KRN-103's closed set has five outcomes. A hand list drifts: the landed lists hold four (`sandbox-refusal.test.ts:18`, `install-summary.test.ts:51`) or two (`driver.test.ts:33`). The dry run imports `contracts` already (`dry-run.ts:24`).
3. **Remove the refusal rather than narrow it.** ADR-399 decision 4 calls it test support "since no condition here needs one", pending the hang's ruling (its revisit trigger). With the end read, a grant's run is refused typed by the product, which holds egress denied better than a test-side check on the policy text.
4. **`Injection.grants` rather than a policy written after `legWorld`.** T100e's probe rewrote the policy after `legWorld`, which `ran` cannot do: it builds its world inside. A member keeps the case on the dry run's own step runner, so M2 (the refusal restored) has a failing case, and it gives T102 and T104 the route their conditions need for grants. It follows `Injection.workspace`'s form (FIX.9) and `sdk`'s user-layer test grants (`broker-support.ts:26–30`).
5. **Export `ran` and `Step`.** The case runs one step through the same function the dry runs use; no other export moves. `dry-run.ts` is test support, so no API report reads it.
6. **No broker-hop fixture** (review point 3). `sdk`'s composed support states one (`packages/sdk/test/composed-support.ts:226–252`, :313; ADR-318), and a leg can do the same through `Injection.sandbox` (`driver.ts:75`). Adding it to the driver's own fixture changes every leg's world, and still lets no egress request run: `createFakeExec` runs no process, and the reference agent's guard blocks every connection (`test/no-network.ts:14–26`).
7. **No `authority` change for presets** (review point 2). Outside the part at fault, and unreached by any shipped backend.
8. **The case's bound is vitest's default** (5,000 ms), as `driver.test.ts`' cases run with none of their own. AC1's run is refused before any model call, so it ends in one store round. M1 then fails at that bound, quickly, never at the 200,000-turn throw.
9. **M4 in the built output.** It shows AC1 reads the product's refusal, not the test's. T95c's mutant was made the same way (`sandbox-refusal.test.ts:10–11`).

## 5. The record questions

- **OPEN FINDINGS.** The net-grant line takes a CLOSED line at FIX.13's close, in FIX.7's form, `(<change>; ADR-406)` (ledger lines § 6.2). One line is added at the insert for the preset path, owner the coordinator (routing): REC.2, if the coordinator takes review point 2 (§ 6.1).
- **DEFERRALS.** None. The one reading not run (the preset path) is an OPEN FINDINGS line, as FIX.9's unattended-mode reading was.
- **The requirement index (Form A).** None stamped, so no accepted-warning line. The requirements the START points at (an egress or broker requirement whose run must end typed) are already met: REQ-POS-811 (T46; spec :1581), REQ-SEC-216 (T49; :2266) and REQ-SEC-416 (T47; :2161) refuse typed at admission, and REQ-KRN-103 (:3002) gives the run one terminal outcome. The defect was T100e's test support. FIX.13 binds them, and stamps none.
- **Notes for later contracts.** T104's and T102's, appended at the close (ledger lines § 10). T102's proxied probes need broker mode, so its AC8 dry run meets the same constraint.
- **The registry preset's GET in LV-05's dry run.** Recommended out (review point 1). The evidence: the guard (`test/no-network.ts:2–3`, :14–26), the fixture exec, T104's AC7 ("egress denied") and the census (`dry-run-scan.test.ts:119`), design point 4's stall with INJ-05l's workspace, and the outcomes already held: the egress kit's `presets/registry-readonly (INJ-05i)` (`packages/egress/test/cases.ts:654–703`) and `code-host-readonly` (:704–717), and FIX.5's real preset-route cases on sandbox-exec (`tooling/test/sdk-composed-containment.test.mjs:1249–1566`, a stub preset).

## 6. The size by file

Raw counts are estimates of changed lines, adds plus deletes. Priced at 3.4 times, with 2.9 beside it, the test support (no package source changes) and the cases apart.

| file | what | raw | 3.4 | 2.9 |
|---|---|---|---|---|
| `test/legs/dry-run.ts` | `RUN_ENDS` and doc 3; `ended` 3; the refusal (:275–292) removed 18; the imports (:22, :29) 4; the header's passages (:7–9, :19–21) 12; `ran`'s doc 2; two exports 4 | 46 | 156 | 133 |
| `test/legs/driver.ts` | `Injection.grants` and doc 5; the policy line 1; the header 2 | 8 | 27 | 23 |
| **test support** | | **54** | **184** | **157** |
| `test/legs/net-grant.test.ts` (new) | header 14; imports 5; the grants 10; the step 10; AC1 26; AC2 16 | 81 | 275 | 235 |
| **cases** | | **81** | **275** | **235** |
| **FIX.13** | | **135** | **459** | **392** |

- **The measured rates:** the test support at FIX.5's 1.6 to FIX.7's 2.5, about 86 to 135; the cases at 2.5 to T100c's 3.0, about 203 to 243; together about 289 to 378. Overall: FIX.9 and FIX.6 at 1.8 about 243, FIX.7 at 2.5 about 338, T100d at 2.6 about 351, FIX.12 at 2.7 about 365, T100c at 3.0 about 405.
- **The checkpoint:** after the test support and the new file through AC1, about 119 raw (about 405 at 3.4, 345 at 2.9). Stop past about 926 (1,050 × 405 / 459), compared as measured, never multiplied.
- **The named cut:** AC2's `net.connect` leg, about 8 raw (about 27 at 3.4).
- **Not counted:** ADR-406 and the records.

## 7. How it sits beside FIX.10, FIX.11 and FIX.11a

- **FIX.10** (`contracts`, `compose`, `ledger`, `sdk`; `reference-agent` test code): removes `OWED_TO_FIX_10` (`dry-run.ts:56–66`) and its pin in `dry-run-scan.test.ts`. Disjoint lines.
- **FIX.11** (`sdk`'s host port; `reference-agent`'s `src/installation.ts`, `dry-run.ts`, `dry-run.test.ts`, `dry-run-scan.test.ts`, `byte-scan.ts`): adds INJ-03g's and INJ-05l's steps to `STEPS`, empties `NOT_DRY_RUN` (:50–55) and edits the header's "Left out" passage (:15–16). It adds no grant to the world (its deliverable 1) and does not touch `ended`, the refusal, the header's egress passages or `Injection`. Its own runs are read by the widened wait unchanged when they end `completed` or `failed`.
- **FIX.11a** (`reference-agent`'s `src/production.ts`, the `bin`, `engine.ts`): no shared file.
- **The versions at FIX.11a's close**, read from the three contracts: `contracts` 0.36.0, `compose` 0.5.0, `ledger` 0.19.0 (FIX.10); `sdk` 0.20.0 (FIX.11); `reference-agent` 0.12.0, its `sdk` peer `^0.20.0` (FIX.11a). FIX.13 moves none: test code only, as FIX.10's test-code change to `reference-agent` moved no version (FIX.10's notes, Versions).

## 8. The validator run

One run of `check-build-memory.sh`, tree mode, foreground, on a fresh archive of 9fa7534e in the scratch directory, with this insert placed (the row after FIX.10's `101h`, the plan extensions line, the PHASE LOG line, the CURRENT STATE edit and § 6.1's OPEN FINDINGS line; `<date>` 2026-12-15T23:05:46Z, `<base>` 9fa7534e, `<chainTip>` stevenvitali/heniochos-spec1-fix-9), `TMPDIR`, `--json` and a `mktemp` shim in scratch.

- **Violations:** none. **Warnings:** 149 = the 146 accepted lines, the expected `nextTicket` line (the copy's lowest unlanded row is FIX.10), and two `reqindex` lines on this file (REQ-POS-811 to T46, REQ-SEC-216 to T49).
- **The two `reqindex` lines** came from the contract's "Requirement IDs" section naming both ids in prose. That section now names no id (the ids stay in § Notes, "Ids bound, not stamped", which the check does not read, as FIX.9's Load and Notes show). Not re-run: the START allows one run. With the fix, the insert adds no accepted-warning line.
- The PHASE LOG line is 1,571 bytes with its placeholders (1,601 as filled for the run).
