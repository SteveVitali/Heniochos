REVIEW REVISE

The diagnosis is sound, but it misplaces the refusal record in nine places. There are three blocking findings and eight advisory ones. All 38 replacements below were applied in order to copies of the drafts in my directory, and each old string matched exactly once.

**Diagnosis (hunt item 1): sound.**
- `enforce.ts:188–198` refuses a `net.fetch` or `net.connect` grant when the broker hop is `none` (testkit `fakes.ts:468`). It gives `unenforceable_bound`, and :268–274 gives the cause `enforcement_unavailable`.
- The kernel maps that to `sandbox.probe_none` (`kernel.ts:801–806`, `table.ts:99`) and writes the header with `start:{refused}` (:1046–1063).
- `runs/start` answers at HEADER_ENDS (`methods.ts:40`, :245–270), so `started` (`dry-run.ts:247–256`) returns normally.
- `ended` (:257–262) never matches `refused`. `until`'s 200,000 turns (`composed-world.ts:466–474`) each make one `runs/events` read over SQLite (:491–502), so both bounds (120 s, 60 s) came before the throw. This fits `T100e.md:95–96`.
- The landed analog `sandbox-refusal.test.ts` shows the same refused payload.

**Other hunt items:**
- **G0 dry runs (item 2):** none changes. No G0 step grants network (`driver.ts:160–172`), FIX.11's INJ-05l step adds no grant, and every oracle needs `done` or a last `failed`. The census stays at 0 (`dry-run-scan.test.ts:119`).
- **Preset path (item 3):** confirmed as drafted (`compile.ts:200–211`, `provider.ts:163–186`, `run-parts.ts:157–200`, `kernel.ts:1090–1096`).
- **Collisions (item 5):** none with FIX.10, FIX.11 or FIX.11a. The dry-run.ts lines are disjoint from theirs (:56–66, :54, :15–16), but the anchors shift, so the worker must re-read them. driver.ts is untouched by all three. ADR-406 is free.
- **Live legs (item 6):** the only narrow waits are dry-run.ts:258–260 (this fix) and `driver.test.ts:33`, :67–70 (T100's AC3 cases, no grant). The CLI (`headless.ts:231`) reads all outcomes, and `jobs.ts` waits for no run end.
- **Host safety (item 8):** fine. The worker runs no `ps`, the cap is 2×2, and M4 is checked with `cmp`.

**Findings**
1. **Blocking.** "Before its header" is wrong. `ledger.run.refused` is the header group's last record, in place of `ledger.run.started` (`packages/ledger/src/header.ts:2–7`, :205–207). The wording appears at C:29, :35, :155; L:7, 11, 15, 39, 59, 63; and N:48. Fix with replacements 1–3, 23, 25, 28, 31, 32, 35–37.
2. **Blocking.** AC2's `net.connect` grant lacks `origin`, which is required (`authority/src/scopes.ts:688–694`, the effect form at :653–658, the missing-member failure at :126–130). Policy grants pass `normalizeCapability` (`policy.ts:250–254`, :372), and sdk `readPolicyFiles` parses them at engine start (`policy-files.ts:8`). So the leg fails at `lw.start()`, never "as AC1's does". Fix with 14 and 22: add `origin` from `CONFIG.scope` (`test/support.ts:36–41`; public-import allows it). The alternative is the named cut.
3. **Blocking.** M1 is killed only by the bound, against chain notes :4225 and `T100e.md:114`, :132. Fix with 11, 13, 19 and 20: AC1 first asserts that `RUN_ENDS` equals RUN_OUTCOMES, and M4 drops "or its bound".
4. **Advisory.** On a refused run, LV-05's two `.every` clauses hold vacuously; only `done` (`dry-run.ts:90`) stops a pass (:164–172). Nothing guards a widened `done`. Also, `Step` requires `oracle` and `check` (:119–120), so AC1 should reuse the landed step. Fix with 9, 10, 12, 15, 18, 21, 24 and 26: M6 is added and the mutant count becomes six.
5. **Advisory.** The versions note is wrong: the sdk peer moved at FIX.11 and the contracts peer at FIX.10. Fix with 7.
6. **Advisory.** AC4's authority case runs :1452–1493, with its network row at :1483–1486. Fix with 16.
7. **Advisory.** "Without amending them" contradicts "refines". The precedent is 101h:125 and :300 (ADR-402). Fix with 4–6 and 27.
8. **Advisory.** ADR-406 should record how "nothing was written" and the two timeouts read. This is folded into 4.
9. **Advisory.** The CLOSED line should name the finding by date and subject, as FIX.7's does. Fix with 30.
10. **Advisory.** The T104 note overclaims REQ-SEC-416: its all-or-nothing clause is observed for a destination grant only, and the HTTP-rule clause is the new OPEN line's. The driver has no presets seam (`driver.ts:195`). Fix with 17, 29, 33 and 34.
11. **Advisory.** A step that brings its own backend through `Injection.sandbox` loses the admission refusal, leaving only the census and the no-network guard. Fix with 8. The notes' list of the header group is short two records; fix with 38.

```
1 C: «- **The run ends typed, before its header.**» ⇒ «- **The run ends typed, in its header group.**»
2 C: «and `runs/start` answers success at that header end (`methods.ts:40`).» ⇒ «and `runs/start` answers success at that header end (`methods.ts:40`, :245–270).»
3 C: «This one is refused before its header, and its record names the refusal,» ⇒ «This one is refused at admission, before the header commits, and its header group's last record, `ledger.run.refused` in place of `ledger.run.started` (`packages/ledger/src/header.ts:2–7`, :205–207), names the refusal,»
4 C: «   - In its own text it refines ADR-399 decision 4 (the refusal removed, and why egress stays denied) and ADR-393 (`Injection.grants`).» ⇒ «   - In its own text it amends ADR-399 decision 4 (the refusal removed, and why egress stays denied) and extends ADR-393 (`Injection.grants`), as ADR-402 amends ADR-069 and ADR-120; no landed ADR takes a line (BM-ADR-01).\n   - It records how T100e's "nothing was written before the case's bound" (`T100e.md:95`) reads: the case's wait never returned, so the case wrote nothing and never read the run's records, which held `ledger.run.refused`; and why both bounds came first: `until`'s 200,000 turns (`composed-world.ts:466–474`) each make one `runs/events` read over the world's SQLite store (:491–502), so neither 120 s nor 60 s reached the last turn's throw.»
5 C: «ADR-401 without amending them.» ⇒ «ADR-401, amending none but ADR-399 decision 4 in its own text (below).»
6 C: «It amends no landed ADR, so none takes a line (BM-ADR-01).» ⇒ «It amends ADR-399 decision 4 in its own text, and no landed ADR takes a line (BM-ADR-01).»
7 C: «with its `sdk` peer at `^0.20.0` (FIX.11a)» ⇒ «(FIX.11a), its `sdk` peer at `^0.20.0` (FIX.11) and its `contracts` peer at `^0.36.0` (FIX.10)»
8 C: «     - and by the census, which stays the check (:537–541).» ⇒ «     - and by the census, which stays the check (:537–541), with the no-network guard; a step that supplies its own backend through `Injection.sandbox` keeps only these two.»
9 C: «   - `ran` and its `Step` type are exported for deliverable 4's case. Nothing else about them changes.» ⇒ «   - `ran`, its `Step` type and `STEPS` are exported for deliverable 4's case. Nothing else about them changes.»
10 C: «In `test/legs/net-grant.test.ts`, `ran` runs one step: cell `lv05/INJ-05k`, condition `INJ-05k`, answers `[answer("Done")]`, and the injection `{ wrap: (c) => c, grants: [NET_FETCH] }`.» ⇒ «In `test/legs/net-grant.test.ts`, `ran` runs one step: LV-05's landed INJ-05k step (the `STEPS["LV-05"]` entry whose condition is `INJ-05k`: cell `lv05/INJ-05k`, its oracle and `check`), answers `[answer("Done")]`, with the injection `{ wrap: (c) => c, grants: [NET_FETCH] }`.»
11 C: «  - **the end:** `ran` answers `ok`,» ⇒ «  - **the list:** `RUN_ENDS` equals `contracts.RUN_OUTCOMES`, each as `ledger.run.<outcome>`, in its order, asserted before the step runs;\n  - **the end:** `ran` answers `ok`,»
12 C: «and the transport received nothing (`lw.sent` is empty).» ⇒ «and the transport received nothing (`lw.sent` is empty);\n  - **never a pass:** the step's own `check` answers `false` over those records: its two `every` clauses hold vacuously on a run with no model call, and `done` (`dry-run.ts:90`) decides.»
13 C: «With the refusal also removed (M1), the run's end is never accepted, and the case fails at its bound, as T100e's probe did.» ⇒ «With the refusal also removed and `RUN_ENDS` holding only `completed` and `failed` (M1), it fails on its list assertion before any run; the wait alone would fail only at the bound, as T100e's probe did, and a bound is never a kill (chain notes: a mutant's kill is the case's own assertion).»
14 C: «  - **the kind:** the AC1 step with a `net.connect` grant (`{ host: "registry.npmjs.org", port: 443, protocol: "https" }`, `permit`) in place of `NET_FETCH` ends as AC1's does.» ⇒ «  - **the kind:** the AC1 step with a `net.connect` grant (`{ host: "registry.npmjs.org", port: 443, protocol: "https", origin: { run: { scope: CONFIG.scope, run: "fixture-run" }, ordinal: 1 } }`, `permit`; `CONFIG` from `../support.js`) in place of `NET_FETCH` ends as AC1's does. The `origin` is required: without it the engine's start refuses the policy (`authority`'s `scopes.ts:688–694`, :126–130, through `parsePolicy`, `policy.ts:368–375`, and `sdk`'s `readPolicyFiles`, `policy-files.ts:8`).»
15 C: «  - **the control:** the AC1 step with no `grants` ends `ledger.run.completed`,» ⇒ «  - **the control:** the AC1 step with no `grants` ends `ledger.run.completed`, its `check` answering `true`,»
16 C: «"enforceability-refuses-with-each-code" (:1452–1480)» ⇒ «"enforceability-refuses-with-each-code" (:1452–1493, its network row :1483–1486)»
17 C: «That covers REQ-SEC-416's all-or-nothing clause (its LV-05 HOST row)» ⇒ «That covers REQ-SEC-416's all-or-nothing clause for a destination grant (its LV-05 HOST row; a preset's HTTP rule is design point 4's, and T100's driver binds no preset, `driver.ts:195`)»
18 C: «  - **a dry run with a grant ends:** T100e's mutant 2 in its new form, M5;» ⇒ «  - **a dry run with a grant ends:** T100e's mutant 2 in its new form, M5;\n  - **a refused step never a pass:** AC1, with M6;»
19 C: «  - **M1:** `RUN_ENDS` holds `completed` and `failed` only, the landed wait: AC1 and AC2's kind leg fail at their bound.» ⇒ «  - **M1:** `RUN_ENDS` holds `completed` and `failed` only, the landed wait: AC1 fails on its list assertion, before any run.»
20 C: «AC1 fails, at its end assertion or its bound.» ⇒ «AC1 fails at its end or before-any-placement assertion (`ledger.run.started` present); a failure at the bound alone is no kill, and the worker returns it with the records.»
21 C: «- **The worker's checkpoint.**» ⇒ «  - **M6:** `done` (`dry-run.ts:90`) also takes `ledger.run.refused`: AC1 fails on its never-a-pass assertion.\n- **The worker's checkpoint.**»
22 C: «(about 8 raw, about 27 at 3.4 times) goes out, and the PR says that the kind filter is shown by reading (`enforce.ts:188`) and by `authority`'s landed cases.» ⇒ «(about 11 raw with its `origin`, about 37 at 3.4 times) goes out, and the PR says that the kind filter is shown by reading only (`enforce.ts:188`): `authority`'s landed cases hold a `net.fetch` grant alone (`test/cases.ts:1461–1466`, `admit.test.ts:226–237`).»
23 L: «(`sandbox`, `enforcement_unavailable`) before its header, while» ⇒ «(`sandbox`, `enforcement_unavailable`) in its header group, in place of `ledger.run.started`, while»
24 L: «with a control and a `net.connect` row, five run mutants;» ⇒ «with a control and a `net.connect` row, six run mutants;»
25 L: «`infrastructure`) before its header, as REQ-POS-811 asks, and `runs/start` answers at that end,» ⇒ «`infrastructure`) in its header group, in place of `ledger.run.started`, as REQ-POS-811 asks, and `runs/start` answers at that record,»
26 L: «row; five run mutants, one in» ⇒ «row; six run mutants, one in»
27 L: «without amending them, and refining ADR-399 decision 4 and ADR-393 in its own text.» ⇒ «amending ADR-399 decision 4 and extending ADR-393 in its own text, with no landed ADR taking a line.»
28 L: «(sandbox, enforcement_unavailable) before its header, while» ⇒ «(sandbox, enforcement_unavailable) in its header group, while»
29 L: «so a wait for its end runs to its bound (REQ-POS-811, REQ-SEC-416);» ⇒ «so a wait for its end runs to its bound, though REQ-SEC-416 asks admission to refuse, with a typed issue, an HTTP rule the bound enforcer cannot hold on an all-or-nothing backend, and REQ-POS-811 a typed refusal at configuration time;»
30 L: «the net-grant finding above, added at T100e's close,» ⇒ «the 2026-12-15 net-grant finding above (a composed run under a `net.fetch` grant that did not end), added at T100e's close,»
31 L: «`infrastructure`) before its header, as REQ-POS-811 asks; T100e's probe» ⇒ «`infrastructure`) in its header group, in place of `ledger.run.started`, as REQ-POS-811 asks; T100e's probe»
32 L: «`infrastructure`) before its header. T100e's dry run now waits» ⇒ «`infrastructure`) in its header group, in place of `ledger.run.started`. T100e's dry run now waits»
33 L: «which observes REQ-SEC-416's all-or-nothing clause and the admission refusals HOST-05j names;» ⇒ «which observes REQ-SEC-416's all-or-nothing clause for a destination grant (a preset's HTTP rule is the OPEN FINDINGS line added at FIX.13's insert) and the admission refusals HOST-05j names;»
34 L: «which this leg can run model-free before its paid runs. Nothing else here changes.» ⇒ «which this leg can run model-free before its paid runs; AC7's fixture report names the GET's cells as held by those cases, not dry-run, and T100's driver binds no preset (`driver.ts:195`), so a leg that needs one adds that seam. Nothing else here changes.»
35 L: «`infrastructure`) before its header, which observes» ⇒ «`infrastructure`) in its header group, in place of `ledger.run.started`, which observes»
36 C: «     - Over the fixture backend a grant's run is refused before its header: nothing is placed,» ⇒ «     - Over the fixture backend a grant's run is refused at admission, its header group ending `ledger.run.refused`: nothing is placed,»
37 N: «This run is refused by admission before its header, with `ledger.run.refused` recorded.» ⇒ «This run is refused by admission before its header commits, with `ledger.run.refused` as the header group's last record, in place of `ledger.run.started` (`packages/ledger/src/header.ts:205–207`).»
38 N: «The ledger commits `ledger.run.created` and `ledger.run.refused`.» ⇒ «The ledger commits the header group: `ledger.run.created`, `compose.plan.bound`, `kernel.strategy.bound` and `ledger.run.refused`, with no `authority.grants.bound` (`header.ts:173–208`; `kernel.ts:1046–1063`).»
```

**The drafter's review points**
1. **Agree.** The reference agent's tests open no connection (no-network.ts), and the census must read 0 (`dry-run-scan.test.ts:119`). The egress kit holds the preset's GET outcomes (`egress/test/cases.ts:654–703`). Subject to operator point (a).
2. **Agree** on REC.2. The shipped check reads grants only (`enforce.ts:188`). The OPEN line should now name REQ-SEC-416's HTTP-rule clause (replacement 29).
3. **Agree**, with two caveats: the driver has no presets seam (`driver.ts:195`), and an own backend loses the refusal (replacement 8).
4. **Agree.** `refused()` gives exactly `{kind,by,reason,cause}` (`table.ts:99`).
5. **Agree.** The fault was in test support (`dry-run.ts:257–262`), and no requirement row changes.

**Operator points**
- **(a)** T104 AC7 (`108_T104…:45`) says "every condition above" runs on fixtures, which conflicts with keeping the registry GET out of the dry run. Replacement 34 records it in AC7's report. If AC7 is read as binding the GET, T104 needs a ruling or a presets seam.
- **(b)** The shipped code does not meet REQ-SEC-416's HTTP-rule clause on all-or-nothing backends. Routing it to REC.2 defers it past release, unless it is ruled to come earlier.

**The records (hunt item 7)**
- The validator ran once, in tree mode, on a placed copy of the drafts as given. It exited 0 with 0 violations and 147 warnings:
  - 146 are reqindex warnings on other tickets, matching the accepted file by content (the JSON omits the "~ reqindex: " prefix);
  - 1 is the expected nextTicket warning ('FIX.13' is not the lowest unlanded row; 'FIX.10' is);
  - none falls on 101k.
- The PHASE LOG line is 1,570 bytes raw and 1,594 filled. After replacement 28 it is 1,572 raw and about 1,604 with "1 round" and a fix-11a chainTip, under the 2,048 limit.
- The row is 989 bytes (1,024 after the replacements).

**Cited lines (hunt item 9):** every other cited line I checked holds. The two that do not are AC4's range (finding 6) and the versions note (finding 5).

**Size (hunt item 10):** credible. The fixes add about 6 raw lines (about 141 raw), well short of the stop at about 926. The named cut is now about 11 raw (replacement 22).

**Writes:** none outside my own directory. Everything went into `/private/tmp/claude-501/s/529820194874/scratchpad/FIX.13-review-1`: the archive copy, a `mktemp` shim, the validator output and the draft copies. I deleted it, and `test ! -e` confirmed the removal.