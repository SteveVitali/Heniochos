REVIEW REVISE: 1 blocking finding (host safety) and 2 advisory, with 6 replacements. Every input matched its hash.
The draft states the five settled points and carries them out as ruled: (a2) verbatim; design point 2; ruling 4's fixes; ruling 1 (`egress` 0.6.0, revision 2, `modelRoute()`, the versions, the size and the checkpoint); and ruling 2's guarded post.
Checked and sound at 4507151d:
- **The judgment entry.** The floor loop (`decide.ts:319–324`) and judge/combine are kept, so neither the floor nor a forbid can be bypassed. Skipping the budget, fidelity and class steps (:326–346) relaxes no effect decision, and never asking is stricter. The TTL is `stepMs` (`composed-run.ts:799`), as for effects.
- **`verify`, `consume` and the table.** Single use holds in both places. The table removes an entry before any wait, and `exact`'s binding and digest come from the consult. A pre-stop or another run's authorization fails on a fresh point. Once `use.request` is gone, nothing else fills it: only `composed-run.ts:1238` and `run-egress.test.ts:127` do today.
- **`egress`.** `authority` and `egress` each depend only on `contracts` (`package-graph.csv` rows 19 and 20). `checkEntryRule` reads only the declared users (`census.mjs:91–139`), and the decider's comparison is a real use.
- **The readers.** I checked every `src` reader of the kind, including `effects/src/gate.ts:359`, which reads through the effects fold. None is missed. The three narrowed assertions plus the one stub are the full set of landed changes.
- **The anchors hold:**
  - the spec pin and its rows; manifest :217–219; LEDGER :19, :20, :31, :36 and :37;
  - T104 :88, T94l.1 :490 and T94n.4a :77; the five DEFERRALS rows;
  - the kernel window, ADR-337 decision 6, ADR-340 decision 10, ADR-346 decision 5 and ADR-348's decisions;
  - versions 0.35.5, 0.9.1, 0.5.0 and 0.15.0; `sdk/package.json:33`, :37 and :41; `TESTS` :245–246.

  No stale form is left.
- **The size.** The figures hold: 845, 1,301, 1,437 and 1,775; the checkpoint at 327 gives 504, 556 and 687; the stop is past 677. 1.7 times is credible, because at 2.1 times the checkpoint stops the run. AC4's resumed case is still the right candidate. T94n.5's 0.11.0 and 0.16.0 hold, and so do the § 7 seams.
**Findings**
1. **BLOCKING, host safety (C:218, C:178; L:165).** The record-only guard proves nothing whenever the tree can still permit the post:
   - In a red-first run, no `model-request` record exists yet. With the stand-in still bound (`run-egress.ts:88–99`, `composed-run.ts:1238`), no record names the posted body either.
   - So the case posts, the stand-in permits the model placement's own binding, and the unguarded sidecar child (`sidecar.test.ts:94`, `execArgv: []`) injects the key and dials the real preset.
   - Fix: in the same case, first show an undecided body refused on a fresh loopback run, and require the resumed run's own record. Any tree or mutant that would permit then fails on loopback before the real post. This adds about 10 to 15 lines, within AC4's "about".
2. **Advisory (C:104, C:193).** "No code" contradicts the rule it cites:
   - `deny` sets `code: extra.code ?? codeOf(basis)` (`decide.ts:110`, :293), so the no-approver deny at :387 carries `no_approver`.
   - `point.ts:237` records the code, and `authority/test/decide.test.ts:179` asserts it.

   Round 1's finding 10 misread this. State the code, and have AC1 test it.
3. **Advisory (L:56).** T94n.4's :335 is the "Points left to the worker" heading; the readers' item is at :339.
```
C: «Before posting, the case asserts that no `model-request` record after `ledger.run.resumed` names that body's keyed digest, and fails without posting otherwise:» ⇒ «Before posting, the case asserts, and fails without posting otherwise, that a body no decision binds was refused `default_deny` earlier in the same case on a fresh run's loopback model route (`stubModelPolicy`, never forwarded to the resume), so a tree that still binds the stand-in, or any mutant that permits, stops there; that a `model-request` record after `ledger.run.resumed` names the resumed run's first credentialed request; and that none names the posted body's keyed digest:»
C: «AC4's one post there is a completed pre-stop body, guarded by its record check before posting.» ⇒ «AC4's one post there is a completed pre-stop body, guarded before posting by AC4's checks: an undecided body refused first on a fresh run's loopback route in the same case, then the resumed run's records. A red-first run, a tree that still binds the stand-in, or a permitting mutant stops before that post.»
C: «is recorded as a deny with basis `no-approver` and no code, as `evaluate`'s own rule records an ask no approver can answer (:382–388).» ⇒ «is recorded as a deny with basis `no-approver` and code `no_approver`, as `evaluate`'s own rule records an ask no approver can answer (:382–388; `deny` sets `codeOf(basis)`, :110 and :293; `authority/test/decide.test.ts:179`).»
C: «it denies with basis `no-approver`, and the asking mutant fails the case.» ⇒ «it denies with basis `no-approver` and code `no_approver`, and the asking mutant fails the case.»
L: «the readers (:327, :335)» ⇒ «the readers (:327, :339)»
L: «and no permitted request posted on a resumed run's model route.» ⇒ «no permitted request posted on a resumed run's model route, and AC4's guard before its one post there (an undecided body refused first on a fresh loopback run, then the resumed run's records).»
```
**Records.**
- The chain row and the CURRENT STATE edit are exact. The Plan extensions line is exact: the thirty-third, after T94n.4a, next T94n.5, 3,870 bytes filled.
- The four DEFERRALS notes repeat no landed note, and D-T94n.4a-1 is named with nothing added to it. The three amendment notes are needed and in the appended form.
- The PHASE LOG line is 1,730 bytes filled, unchanged by the replacements and under 2,048.

**check-build-memory** (run once, 17:08:39Z to 17:09:18Z, tree mode, with TMPDIR, the `mktemp` shim and `--json` all in my directory):
- It ran on a fresh `git archive 4507151d` copy, with the replaced contract and every ledger block placed exactly once.
- Exit 0, 0 violations, 82 warnings: exactly the 81 accepted lines plus the `095n_T94n.4b` reqindex line. There is no `nextTicket` line and nothing else.

**Operator points:** none.
**Writes:** nothing outside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.4b-review-2/`, which is now deleted.