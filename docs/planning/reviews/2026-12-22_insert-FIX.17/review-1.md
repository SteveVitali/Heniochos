REVIEW REVISE FIX.17

All input hashes matched, and the START matched a65695d7…. I read the code at c8c0fd4e only, through the main repository; I did not touch the build worktree. I ran the validator once on an archive of 539636b2, then deleted my directory, and `test ! -e` confirmed it is gone.

**The cause, checked against c8c0fd4e.** Confirmed step by step. Nothing contradicts it.
1. `lv03-world.ts:113` adds the grant, which `lv03.ts:104` and :136 pass on and `lv01.ts:413` writes into the user layer. `policy.ts:760–780` binds every operator and user grant, and `admit.ts:573–577` resolves `config.policies` for every admission, the scoring run included.
2. `eval-path.ts:542–547` hands the scorer `runs.authority`, which `engine.ts:314–318` builds with no broker. `eval-scorer.ts:254–270` passes it on unchanged. Only the subject run adds its own broker (`composed-run.ts:945`).
3. `compile.ts:256–277` gives every exec placement the grant's destinations, :365–373 raises the issue, and `compile.test.ts:235–241` pins it. One nuance: the verifier's profile is already `none` with no broker (`compile.ts:207–210`), so only its egress and the issue change, not its profile or probe.
4. The refusal path: `admit.ts:652–697`, then `enforce.ts:93`, `fromIssues` (`admit.ts:289–299`) and :761–762, then sdk's `run-admission.ts:227–231`, then `eval-scorer.ts:293–294`, whose code is `unavailable`. `scoring.ts:222–228` reports "not opened: unavailable", matching the finding's text. `refuse` throws (`scoring.ts:128`), so the runner stops.
5. The masking: `lv01.ts:251–258`, :509–512 and the step at :642–648; `lv03.test.ts:348` never asserts `report.ok`. The probe files agree: plain K=4 registers 4 runs; grants with the preset register 1 run and `scoring_run_refused`.

Not confirmed: the real backend (`macos/backend.ts:124`, which I did not re-read) and probe c's 120 s hang (`j2diag-run.txt`). The hang may be ADR-423 decision 7's stall class (owner REC.2), but nothing I read settles it.

**The fix.** `network: "none"` on `PlacementInput`, given by sdk's scorer, is the right and smallest fix. It only narrows: no destination, no issue, the profile was already `none`, and nothing new is recorded. It matches ADR-290 decision 3 (separate placement, network `none`), REQ-EVAL-303's verifier phase and `scoring.ts:251`. It also closes a latent widening: today, a host that sets `AuthorityConfig.broker` would admit the verifier in broker mode with the host grants' destinations while it records `network: "none"`, against REQ-EVAL-325. AC1's broker-configured assertion covers that.

The alternatives each lose:
- **Giving the scoring run a broker** widens the verifier's network, makes its record false, and adds a sidecar per scoring run.
- **Filtering grants per placement in `authority`** changes the per-run grant model, so its blast radius is far larger.
- **Not binding host grants into the scoring run** fails because ADR-313 decision 8 needs the host layers to cover the verifier's exec request. Rewriting those layers would break the recorded policy digests.
- **A leg-side change** fails because LV-03 needs the grant: its stub's literal is admitted only through a `net.fetch` grant (`lv03-world.ts:111–112`). It would also leave the defect in the package.

Grant-level checks stay as they are (`enforce.ts:188–197`). The subject's oracle placement keeps the broker hop, which is REQ-EVAL-303's allowance for the subject phase.

**Other landed paths.** No landed test besides LV-03 meets the defect. Of the test files that grant network, only `lv03.test.ts` scores an eval; the containment eval at `sdk-composed-containment.test.mjs:2112` grants no network. In the product, every eval on a reference-agent host whose policy files grant `net.fetch` or `net.connect` is refused. Among future legs, T104 (LV-05) would meet it, so it should take a note (L4).

**Deliverable 3.** It is needed as defense in depth: any early eval end would still read `completed` with K steps at USD 0. It belongs in `runLv01Job`'s step, keyed on `pacer.runs.get(at.run) === undefined`, and the order is sound because runs register at launch. It is safe for LV-01's landed jobs and the paid LV-01/4 to /6, each of whose steps ran. For T102g it adds no call, but there are two traps the contract should name (C8):
- an unpaid admission ignores usage (`testkit` `jobs.ts:558–560`), and a paid one ends `held` with `reservation_held` and keeps its reservation;
- a step released by `stop()` is not runless.

**Findings**
- **B1, blocking (citation).** The Depends-on line credits "T48" with `authority`'s compile and broker issue. Both are T49's (ADR-186 and ADR-187; T64a's own contract says so). Fix: C1.
- **B2, blocking (citation).** ADR-314 is the sdk S0 stage, not the scoring run. The ADRs that hold are ADR-290 decision 3 and ADR-313 decision 8. Fix: C2.
- **A1.** The version rule is ADR-040's; ADR-340 decision 11 is the precedent. Name the move: `authority` 0.13.0 → 0.14.0, a signature-changed major, with sdk's peer range following. Fix: C3, L2.
- **A2.** `run-admission.ts` is listed under `authority` in the re-anchor list, but it is sdk's. `egressFor` spans :219–323, not :219–276. AC5's case is at :342–391. Add `eval-path.ts:542–547` and `composed-run.ts:945` to the list. Fix: C4.
- **A3.** The validator warns that FIX.17 "stamps REQ-EVAL-303": its reqindex check reads every id inside the Requirement IDs section. Fix: C5.
- **A4.** The sdk case must use `composed-support`'s `brokerHop` backend. Without it, the grant-level check refuses the subject first and the case never reaches the scoring run. Fix: C6.
- **A5.** AC5's "byte-identical" clause has no case. Fix: C7.
- **A6.** Deliverable 3's traps, as above. Fix: C8.
- **A7.** Return 2 does not exist yet and has no hash. Probe c is unexplained. T102a's AC4 fixture run of `j2` would start runs 2 to 4 under the fix if it runs at K=4. Fix: C9, L3.
- **A8.** The PHASE LOG line lacks the `chainTip → … · next →` tail that every insert line carries; `<chainTip>` is defined but unused. Fix: L1.
- **Minor, no exact text given.** Consumed decisions should add SD-161 (T91). Cite ADR-423 decision 6 (`hopBackend`) beside decision 7. The checkpoint "stop past 300" sits only 6% over D1+D2's 282 at 3.4; 400 would still fit the budget.
- **Checked, no change.** The row, the OPEN FINDINGS close line (add `<change sha>` to the placeholder list), the D-T102-1 note, the CURRENT STATE edit, the refusal codes, the out-of-scope list and the mutants (each killed by its case once C6 to C8 are applied). No host path appears.

**Validator.** Tree mode on 539636b2 with FIX.17 placed: `✓ no violations (148 warning(s))`. The only line that names FIX.17 is the reqindex warning in A3. The PHASE LOG line is 1,250 bytes, under 2 KiB.

**Exact-text changes**

C1 — old: `T48 and T64a (\`authority\`'s compile and its broker issue)` → new: `T49 (\`authority\`'s \`createAuthority\`, compile, enforceability check and broker issue, ADR-186 and ADR-187), T64a (the kernel's authority and sandbox wiring)`

C2
- Line 6 — old: `T94i (the composed eval path and its scoring run, ADR-313 and ADR-314)` → new: `T91 (the verifier's separate placement with network \`none\`, ADR-290 decision 3), T94i (the composed eval path and its scoring run, ADR-313 decision 8)`
- Line 43 — old: `ADR-313 and ADR-314 (the eval path and its scoring run)` → new: `ADR-290 (decision 3: the verifier's placement, network \`none\`), ADR-313 (decision 8: the verifier's authority over the host's layers), ADR-186 and ADR-187 (the compile and its broker issue)`
- Line 60 — old: `It builds on ADR-313, ADR-314, ADR-406, ADR-409, ADR-423 and ADR-424.` → new: `It amends ADR-313 decision 8 by one member of the verifier's placement, and builds on ADR-187, ADR-290, ADR-406, ADR-409, ADR-423 and ADR-424.`

C3 — old: `\`authority\` moves as ADR-340 gives for an added optional member of an exported interface (its \`api\` report drifts); \`sdk\` and \`reference-agent\` move only as their \`api\` reports and ADR-340 give.` → new: `\`authority\` moves by ADR-040's rule as ADR-340 decision 11 applied it to an added optional member: \`PlacementInput\`'s text changes, a \`signature-changed\` major, 0.13.0 → 0.14.0 as \`pnpm api\` and \`pnpm semver\` size it, which this contract approves; \`sdk\`'s peer range on \`authority\` follows (\`^0.13.0\` → \`^0.14.0\`); \`sdk\` and \`reference-agent\` move only if their own reports drift.`

C4
- old: `\`admit.ts:761\`; \`run-admission.ts:227–231\`;` → new: `\`admit.ts:761\`;`
- old: `the refusal at :293–294);` → new: `the refusal at :293–294), \`defaults/run-admission.ts:227–231\`, \`defaults/eval-path.ts:542–547\` and \`defaults/composed-run.ts:945\`;`
- old: `(:219–276, the \`exec\` branch at :256)` → new: `(:219–323, the \`exec\` branch at :256–277)`
- old: `lv03.test.ts:341–390` → new: `lv03.test.ts:342–391`

C5
- old: `None. REQ-EVAL-303 is deferred to round 2 in the manifest's index; this fix cites its reading for the verifier phase and stamps nothing.` → new: `None. The verifier phase's network row is round 2's in the manifest's index, and the scoring run's round-1 rows are stamped at their own tickets; § Goal names the rows this fix cites.`
- old: `which this fix neither stamps nor narrows).` → new: `which this fix neither stamps nor narrows; ADR-290 decision 3), so the scoring run of REQ-EVAL-117, REQ-EVAL-306 and REQ-EVAL-532 is no longer refused under a host network grant.`

C6 — old: `(\`sdk\`'s \`test/eval-path.test.ts\`, or a new file the worker names);` → new: `(\`sdk\`'s \`test/eval-path.test.ts\`, or a new file the worker names), over \`composed-support\`'s backend with \`brokerHop\` (\`test/composed-support.ts:227\`, :243–249), since \`testkit\`'s record states \`brokerHop: "none"\` and the grant-level check (\`enforce.ts:188–197\`) would refuse the subject first (ADR-406 decision 1); the verifier's profile is \`none\` with or without the fix (\`compile.ts:207–210\`), so \`report.ok\` and \`scored\` kill AC2's mutant;`

C7
- old: `a preset on it is refused with its registered code. Mutants: the \`network\` member ignored; the preset check dropped.` → new: `a preset on it is refused with its registered code; under a grant set with no network grant, one placement with and without \`network: "none"\` compiles to equal profile and egress digests (AC5's clause). Mutants: the \`network\` member ignored; the preset check dropped; the member carried into the profile or the egress policy.`
- Notes table — old: `| the scoring run scores under a host network grant |` → new: `| with no network grant, the member changes no digest | AC1, AC5 | the member carried into an artifact |` + newline + `| the scoring run scores under a host network grant |`

C8 — old: `LV-01's landed jobs, each of whose steps ran, read as before.` → new: `LV-01's landed jobs, each of whose steps ran, read as before. The hold rests on the step's missing run, never on its cost alone: \`runJob\` ignores usage on an unpaid admission (\`testkit\`'s \`jobs.ts:558–560\`), and on a paid one a missing cost ends it \`held\` (\`reservation_held\`), its reservation kept until reconciled. A step released by the job's own stop (the pacer's \`close\`, \`lv01.ts:264–268\`) is not runless: the stop's ending stands, and \`legs/lv01-fixture.test.ts:169–266\` reads as before.`

C9
- old: `and confirmed it by probes at T102a's close (\`K2-diagnosis-return-2.md\`; see the re-anchor below).` → new: `and its probes at T102a's close (\`K2-diagnosis-return-2.md\`, SHA256 <filled at insert>) confirm it; without that confirmation this contract is not inserted.`
- old: `  - the versions (\`authority\` 0.13.0, \`sdk\` 0.20.0 at c8c0fd4e) and the next free ADR.` → new: `  - return 2's readings: probe c's 120 s hang (K = 2, the grants and no preset; \`j2diag-run.txt\`) re-run with the diff applied; and T102a's AC4 fixture run of job 2 read for its K: at K = 4 this fix starts its runs 2 to 4, which is this contract's to absorb or a stop;` + newline + `  - the versions (\`authority\` 0.13.0, \`sdk\` 0.20.0 at c8c0fd4e) and the next free ADR.`
- Stop clauses — old: `  - a landed case grants the verifier phase a network;` → new: `  - a landed case grants the verifier phase a network;` + newline + `  - probe c's hang persists with the fix on LV-03's own request shape (the preset bound);`

L1 — old: `· **Deviations:** none` → new: `· **Deviations:** none · chainTip → <chainTip> (unchanged) · next → FIX.17`

L2
- Row — old: `nothing else changes; \`authority\` moves as ADR-340 gives; ADR-425 |` → new: `nothing else changes; \`authority\` moves 0.13.0 → 0.14.0 by ADR-040's rule (ADR-340 decision 11's form); ADR-425 |`
- Plan extensions — old: `Offline, on the fixture backend; \`authority\` moves as ADR-340 gives.` → new: `Offline, on the fixture backend; \`authority\` moves 0.13.0 → 0.14.0 by ADR-040's rule (ADR-340 decision 11's form), \`sdk\`'s peer range with it.`

L3
- old: `80846fdd573656552db97d515504e4ed112785c009b91a7bc07071f1a6902a4e, and its return 2)` → new: `80846fdd573656552db97d515504e4ed112785c009b91a7bc07071f1a6902a4e, and its return 2, SHA256 <filled at insert>)`
- old: `` `<rounds>` is the review rounds as a bare number. `` → new: `` `<rounds>` is the review rounds as a bare number; `<change sha>` is FIX.17's change commit. ``

L4 (§5) — old: `T102b to T102g's contracts read FIX.17 at their own inserts' re-anchors.` → new: `T102b to T102g's contracts read FIX.17 at their own inserts' re-anchors. At FIX.17's close, T104's contract takes a dated note: a host \`net.fetch\` or \`net.connect\` grant no longer refuses an eval's scoring run (FIX.17; ADR-425).`
