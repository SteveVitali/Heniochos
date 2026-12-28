REVISION-READY T104-split

Rev-3 is in `<repository>/docs/planning/work/BUILD/inserts/T104-split/rev-3/`. Every input matched its pin, and rev-2 and draft-1 are unchanged (rev-2 re-checks 18 of 18). All 89 review replacements are kept unless a point below changes them, and every edit was applied by script, each old string found exactly once. notes.md § 12 lists each change against its ruling 2 point or review finding.

**Files (SHA256, first 8 characters):**
- notes.md 25425105; T104/scope.md 05029bec
- T104a 02e51614 / ledger f18715cd; T104b d52271dd / a03ac160; T104c ef095d4d / cd8cd320
- T104d 97071ac9 / 0448fe17; T104e 293121d1 / 0cbbe264; T104f e1e71f14 / 2f5a390f
- T104g 92429fb0 / afc13328; T104h 6ef3eae2 / 1571f3e8

**What changed, by point:**
- **Point 1 (registry calls):** one HEAD per paid job, in its first run, and the GET only on a `content-length` of at most 102,400 with `--max-filesize 102400`. That is at most 8 requests, and no confirming read outside a paid job. If job 1's HEAD fails the bound, the coordinator names a substitute path at `PAID-GO-2`.
  - T104a: the guard's first-run rule, the probe row, two AC2 mutants.
  - T104h: Goal, re-anchor, placement, Paid execution items 4.5, 5, 6 and 8, AC2 and AC4.
  - notes § 1 and C4; T121's note (GATE-LIVE-1 needs its own operator answer at HUMAN-H4); GATE-G1's note.
- **Point 2 (review A's open cross-part findings):**
  - T104d: review B's replacements 3, 12 and 14 already carried this. I finished the remaining "own stop" wording to `runs/cancel`.
  - T104e: the model route's transport error is now `not-run` in the kill run. I did not search d1878650 for a public form.
  - T104f: the six rows and D-T32-2's clauses each get a record check or a named `not-run`. This adds two new checks: a recorder check in T104b and a credential-records check in T104f. REQ-POS-215 and -441 read T104a's destinations cell.
  - T104g: AC6's mutant never builds a paid form.
- **Point 3 (X1 to X6):** P5 returns at T104's checkpoint (X1). P9 also reads `runs/cancel` (X2). P11 also reads the gate (X3, `flow-support.ts:98–100`). P15 cites the local `installIssues` at :73 (X4). T104h runs its scans again after the per-job entries (X5). The kill takes only the kill run's own fork, never the paid custody sidecar (X6, in T104b, T104e and T104h).
- **Point 4:** D-T104-1's item lists now name every moved item. No replacement had carried this.
- **Point 5:** all of C1 to C14 are recorded as ruled. Two had stale text in rev-2: T104b's deliverable 6 still said D-T104b-1 (now D-T104h-1), and scope P16's route still said only "its named cut" (now "deliverable 2's fallback or its named cut").
- **Point 6:** review B's replacements 23 and 33 already carried it. No other real case reads `live-executed`.

**Point 7, re-priced (raw → at 3.4 / at 2.9; checkpoint figure; stop past; cut):**

| part | raw | 3.4 / 2.9 | checkpoint | stop past | cut |
|---|---:|---|---:|---:|---|
| T104 | 480 | 1,632 / 1,392 | 850 | 950 | echo stub and ask target (272) |
| T104a | 520 | 1,768 / 1,508 | 920 | 1,000 | 357; taken if T104's rate is past 2.9 |
| T104b | 460 | 1,564 / 1,334 | 748 | 850 | memory scan (170) |
| T104c | 360 | 1,224 / 1,044 | 697 | 750 | scope record |
| T104d | 470 | 1,598 / 1,363 | 850 | 900 | install summary (306) |
| T104e | 510 | 1,734 / 1,479 | about 780 | 950 | real case (238) |
| T104f | 480 | 1,632 / 1,392 | 510 | 550 | HOST entries (204) |
| T104g | 440 | 1,496 / 1,276 | 714 | 850 | pre-flight (340) |
| T104h | 390 | 1,326 / 1,131 | PAID-READY | 1,300 | never cut |
| all nine | 4,110 | 13,974 / 11,919 | | | |

- **Chained cuts:** T104 into T104a gives about 1,683. T104a into T104b gives about 1,751. T104d into T104e gives about 1,802, past the budget at 3.4. T104e and T104f into T104g, then T104g into T104h with the real case carried, gives T104h about 1,904 at 3.4 (1,680 at 3.0). T104g's cut alone gives T104h about 1,666.

**Validator:** run once in tree mode. The harness moved it to the background past 180 seconds, and I read only my own redirected output and JSON.
- **Result:** exit 0, 0 violations, 148 warnings. These are the 147 accepted lines exactly, plus the expected `ledger` nextTicket line, and nothing else.
- **PHASE LOG line bytes (filled):** divided 886, T104a 1,563, T104b 1,406, T104c 1,314, T104d 1,320, T104e 1,293, T104f 1,344, T104g 1,215, T104h 1,370. All are under 2,048.

**Points for you:**
1. Two chains pass 1,750 at 3.4: T104d into T104e, and the triple chain into T104h. For the second, the option is to leave T104e's real case in T104g when T104g's cut is taken (T104h then about 1,666).
2. The substitute registry path is one constant in T104h's job file, changed between jobs with its cases re-run green and committed before job 2's lift. T104h's START should confirm this.
3. The GET's condition is decided by the scripted slot from the HEAD's stored result, never by the model.
4. The new cell names are mine; the worker may rename them.

**Not carried out:** nothing. No host path is in any file. Scratch is deleted, confirmed with `test ! -e`.

harness: claude-code/claude-opus-5-5/xhigh
