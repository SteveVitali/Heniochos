REVIEW REVISE
**Findings** (anchors at b3f657e3):
1. **Blocking: the model's host-side `write` can overwrite an oracle entry.** AC4 tests only in-box `shell` writes. The model's `write` and `edit` calls run host-side, outside Seatbelt (`sandbox/src/macos/backend.ts:669–707`).
   - Two checks compare paths case-sensitively: the decision's (`authority/src/scopes.ts:207–214`) and the handle's (`backend.ts:212–213`).
   - `canonical` uses Node's `realpathSync`, which keeps the case it is given (`backend.ts:176–183`). Probed on this host: `realpathSync` returned `ci/TESTS/TEST_X.py` unchanged, while `.native` returned `ci/tests/test_x.py`.
   - So on a case-insensitive volume, a `write` to `TESTS/…` should pass both checks and truncate the entry. By reading, the digest check then catches it as `evidence_tampered`, so there is still no false pass.
   - The same probe found Seatbelt's `literal` deny refuses the case-variant write, the rename and the hard link inside the box, and allows a new file beside the entry. That confirms "Why exact" and the hard-link leg.
   - The fix is in `sandbox`, outside this ticket's scope, so the draft must name the leg and record it as a reading: C1, C2, L1.
2. **Advisory: AC5 cannot start in the real harness as drafted.**
   - A skill is activated only by principal input through `runs/send` (`run-skills.ts:10–13`), as T94n.5a's AC1 does (`composed-script.test.ts:116–135`). So AC5's header is `run-created@2`, and Notes' "No case starts through the engine's `runs/start`" is false.
   - `real()` starts only through `runScripted` (`sdk-composed-containment.test.mjs:41`, :194), and `engineWorld`'s runs take the fixture sandbox (`engine-support.ts:125`). AC5 therefore needs a new engine helper on the real sandbox, and AC4 needs `real()` to pass `oracleFiles` through (:201–204).
   - The stop clause would fire on both. C3 and C4 clarify it, and C4 also requires the helper to keep the wrapper that reports signal deaths (ADR-345 decision 1).
3. **Advisory: size.** Findings 1 and 2 add about 35 lines at earlier prices, about 98 at 2.8 times. That puts the whole near 1,817, past 1,750, so the PLAN-CHECK becomes more likely, with AC5 as the named candidate. No change to the table.
4. **Advisory: AC3's crash point.** `markerOf` picks a tool's first effect (`recovery-support.ts:201–207`). The bad patch must therefore be in the initial files, not written by an earlier `write` call: C5.
5. **Advisory: the fence target.** `composed-resume.ts:272` gives `[]` when no reference is recorded, which happens when the strong command was the run's first: C6.
6. **Advisory: T94j.1's note misses three lines.** Lines :37, :431 and :491 also give strong verification to T94o: L2.
7. **Advisory: `notes.md` § 11 anchor.** The operator is written to the bound body at `admit.ts:482`; :749 only passes it on: N1, N2.

Confirmed sound:
- no mint (`run-broker.ts:410–418`), and stage C reads no placement (`sandbox.ts:442`);
- the held approve: answered `recovery_unsupported` at `composed-run.ts:1947`, and nothing is dispatched;
- the view and custody; the ADR-358 forms; the census (`census-world.ts:591`, 27.3 and 26.2 s at `T94n.7a.md:145`);
- versions (sdk 0.16.1, ranges unmoved);
- the rows' last notes, T100's :105, the manifest's :229, the forty-first Plan extensions line, and CURRENT STATE;
- T94o owns the eval mapping everywhere ruling 2's point 3 lists.

Byte counts: the PHASE LOG line is 1,829 filled (1,827 as written), and the Plan extensions line 4,920.

Validator (tree mode on the archive of b3f657e3, every block placed once, `<date>` = 2026-12-08T13:13Z, `<split ruling>` = ruling 1 for T94n.8): 0 violations and 92 warnings. That is the 91 accepted plus one new `reqindex` for `095n_T94n.8`, matching § 6, and no `ledger` line.

**Replacements**
```
C: «The model's `shell` call that writes the protected test fails with the OS's `Operation not permitted`, and the entry keeps its digest.» ⇒ «The model's `shell` call that writes the protected test fails with the OS's `Operation not permitted`, and the entry keeps its digest. The model's `write` call to the entry, which the handle runs host-side outside Seatbelt (`sandbox/src/macos/backend.ts:669–707`), is refused, and the entry keeps its digest. The same `write` call with the entry's directory in another case (`TESTS/` for `tests/`) is refused, or on a case-insensitive volume overwrites the entry, since `canonical` keeps the case given (`backend.ts:176–183`, Node's `realpathSync`) and the decision's and the handle's rules compare exactly (`authority/src/scopes.ts:207–214`; `backend.ts:212–213`). If it overwrites, the next strong attempt reads `evidence_tampered`, not scored and never a pass; the worker records the outcome in the PR and the ADR as reading 8, and changes no `sandbox` or `authority` code.»
C: «as every `exec` placement does.» ⇒ «as every `exec` placement does.\n  8. **An entry's case variant** (AC4): if a host-side `write` to it overwrites the entry, the forbid did not hold on that path, and the oracle's digest check refuses the result (`evidence_tampered`); the fix is `sandbox`'s, routed by the coordinator.»
C: «No case starts through the engine's `runs/start`: each starts through `startComposedRun` or `startRun`, so its header is `run-created@1`, and» ⇒ «AC1 to AC4 start through `startComposedRun` or `startRun`, so their header is `run-created@1`; AC5 starts through the engine's `runs/start` and activates its skill through `runs/send`, as T94n.5a's AC1 does (`composed-script.test.ts:116–135`; an invocation is principal input only, `run-skills.ts:10–13`), so its header is `run-created@2`, with no `oracleFiles`; and»
C: «without changing T94n.3's support;» ⇒ «without changing T94n.3's support. An additive option or helper that leaves every landed case unchanged is not such a change: `real()` passing a given `oracleFiles` into its config (`sdk-composed-containment.test.mjs:201–204`), and, for AC5, an engine whose runs take the composition's real sandbox wrapped as `realSandbox` wraps it, since `real()` starts only through `runScripted` (:194) and `engineWorld`'s runs take the fixture sandbox (`engine-support.ts:125`);»
C: «then crashes at a later `write` call's marker.» ⇒ «then crashes at a later `write` call's marker, the run's first `write` call, since `markerOf` picks a tool's first effect (`recovery-support.ts:201–207`): the bad patch is in the run's initial files.»
C: «carries the oracle's id beside the recorded `exec` placement,» ⇒ «carries the oracle's id beside the recorded `exec` placement, and alone when no reference is recorded (:272 gives `[]` then),»
L: «placement does | Each is a reading of this ticket's landed form» ⇒ «placement does; (8) if AC4 recorded it, a host-side `write` to a protected entry's case variant on a case-insensitive volume passes the decision's and the handle's exact compares (`packages/sandbox/src/macos/backend.ts:176–183`, :212–213), so the oracle's digest check, not the forbid, refuses the result (`evidence_tampered`) | Each is a reading of this ticket's landed form»
L: «(:35, :47, :151, :253, :256, :305, :325, :374, :469)» ⇒ «(:35, :37, :47, :151, :253, :256, :305, :325, :374, :431, :469, :491)»
N: «recorded on the bound record :749)» ⇒ «recorded on the bound record :482, passed there at :749)»
N: «`admit.ts:749`) on a start» ⇒ «`admit.ts:482`, passed at :749) on a start»
```
**Operator points**
- **Finding 1's gap reaches past this ticket.** By reading, the floor's protected paths (`authority/src/floor.ts:44–56`, for example `.git/hooks/**`) are matched the same case-sensitive way, so a model `write` to `.GIT/hooks/pre-commit` could create a hook host-side. By contrast, the credential lists case-fold (`sandbox/src/credentials.ts:82–83`), and globs render case-insensitively (`profile.ts:89`).
  - Recommendation: a `sandbox` (and possibly `authority`) fix unit with a deferral row. For example, `canonical` would resolve the on-disk case (`realpathSync.native`) and compare case-folded on a case-insensitive volume.
  - It moves `sandbox`, so it is outside T94n.8.

**Writes:** Nothing outside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.8-review-2/`, which is now deleted. Inside it I ran a `node` `realpathSync` probe and a `/usr/bin/sandbox-exec` probe on a file of my own, plus the one validator run. There were no tests, builds or network calls.