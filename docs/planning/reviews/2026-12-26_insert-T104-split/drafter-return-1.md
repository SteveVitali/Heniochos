DRAFT-READY T104-split

Output files are in `<repository>/docs/planning/work/BUILD/inserts/T104-split/draft-1/` (SHA256, first 8 characters):
- `notes.md` 0e2e3df5; `T104/scope.md` a80f3434
- `T104a/108a_T104a__lv05-probes.md` 7f614a10, ledger-lines 15bdde53
- `T104b/108b_T104b__in-run-conditions.md` af23ca56, ledger-lines a76b0283
- `T104c/108c_T104c__engine-pause.md` 4ab8890e, ledger-lines 83de168c
- `T104d/108d_T104d__host-steps.md` 6d5e4f00, ledger-lines 1d3c3ce9
- `T104e/108e_T104e__broker-kill-and-custody.md` 50442399, ledger-lines 46b7a9ea
- `T104f/108f_T104f__rows-and-predicates.md` 61300dcc, ledger-lines b995dabe
- `T104g/108g_T104g__evidence-and-pre-flight.md` e713ab96, ledger-lines da2f0bc2
- `T104h/108h_T104h__g0-paid-runs.md` f49b179d, ledger-lines 3a2da97a

The full hashes are in the final `shasum` output of this run. The scratch directory is removed (checked with `test ! -e`).

Per part, priced at 3.4 (checkpoint stop-past figure; cut), with the gate form:
- **T104 (108), 1,530** (900; echo stub and ask target to T104a), unforced. It keeps P1–P16, each with a stop or a route; stops are P1, P12 and P14. Also `LV05_JOBS` (j1 ts-07, j2 ts-01, j3 ts-09, j4 ts-07; K=5 each, 20 runs, USD 6.00), the world over `hopBackend`, the `.env` through `lv03Workspace`'s additive condition parameter, fixture jobs j1–j3, AC1–AC6. Opens D-T104-1 (kind H).
- **T104a (108a), 1,598** (950; credential-pattern and registry probes to T104b), unforced. 11 probes, each denial beside its control, and a guard that refuses to place the registry GET or HEAD outside a paid job (mutant: guard dropped). AC1–AC5.
- **T104b (108b), 1,462** (800; memory scan to a REC.2 row, D-T104b-2), unforced. INJ-05b and -05d; INJ-05k through a raw client whose guard refuses any form the preset permits (mutants: guard dropped; request sent through the stream); INJ-05l's census; the spawn recorder; the heap scan; INJ-05a and INJ-05e records. AC1–AC6.
- **T104c (108c), 1,122** (700; INJ-05m becomes a scope record if P16 fails), unforced. SIGSTOP and SIGCONT by the child's own handle (mutants: a reported pid; the sidecar signalled; SIGCONT missing from `finally`). The in-pause instant is held as not observed. AC1–AC5.
- **T104d (108d), 1,428** (800; install summary to T104e), unforced. HOST-05f, -05g and -05j (Q7: D-T104d-1 drafted, opened only on P9's stall), SEC-416, SEC-409, the plaintext-upstream step, DX-332. AC1–AC6.
- **T104e (108e), 1,598** (950; real case to T104g), **forced**. HOST-05c N≥5, the kill by the recorder's handle (mutant: a listed pid), HOST-05h. Real case: `LV05_HOST_REAL=1`.
- **T104f (108f), 1,428** (550; HOST rows' entries to T104g), unforced. 44 rows / 39 COMPOSED / 5 HOST / 11 spine; designed readings include KRN-213 exit and SEC-620 not-claimed.
- **T104g (108g), 1,360** (850; pre-flight to T104h), **forced**. Reports, claims (LV-01's 3, LV-03's 2, LV-02's 5 byte-equal), `collectLv05`, AC8. Real case: `LV05_REAL=1`, with no registry call.
- **T104h (108h), 1,224** (about 1,080 at 3.0; checkpoint `PAID-READY`, stop past 1,200; never cut), **forced**. T103h's protocol with four jobs, order j1–j4. The registry path is drafted as `/is-number`; you confirm it at insert. Its START can carry § Paid execution unchanged.
- **Chained cuts:** T104a's cut forces T104b's; T104d's forces T104e's; T104e's and T104f's together force T104g's.

**T103-parts assumptions: 17** (A1–A17 in notes § 4). They come from T103a's committed contract (A2–A6) and from rev-4 T103e, f, g and h; T103b, c and d supply nothing.

**Appendix A:** membership matches (44 rows, 11 spine checked against `x4_spine`). There are four reading disagreements: SEC-620's hook against line :109; KRN-213's hook against the erratum's exit list; INJ-05a's three rows held; four COMPOSED hooks served by HOST conditions.

**Registered codes reused:** `invalid_params` for both guards, `forbidden` for an entry without STOP-PAID, `budget_insufficient` for the line check. No new code.

**Operator point:** whether the registry answer also covers GATE-LIVE-1's LV-05 jobs. It is put in T121's note.

**Points for you (notes § 7):**
- C1: T104a has no real case; its real readings first run in T104g.
- C2/C4: the registry guard and its single path.
- C3: INJ-05b and -05d at fixture rest on P3. Move proposed: if P3 fails, they read in T104g and T104h only.
- C5: j4's probes rest on P16. Move proposed: if P16 fails, j4 carries INJ-05m and the route control only.
- C6: the recorder is built in T104b and reused in T104e.
- C9: FIX.19 would enter at T104's close on P9, at row 108d before T104d, about 510 at 3.4. FIX.20 would enter at T104's close only if P5 and its fallback both fail, at 108e before T104e, about 272. Either shifts the ADRs after it.
- C11: division notes go on T104 (before its worker), and on T106, T107, GATE-G1 and T121 (at T104h's insert). T105, T115–T120, GATE-G2, HUMAN-H3, HUMAN-H4, REC.2 and the 56 landed contracts need none.
- C12–C14: the cases, `collectLv05`'s order, and three additive changes to landed files.

**Plan line numbers moved since 6e1b4891** (notes § 8): `sdk`'s `live.ts` (`admit` is now :346), `lv03-host`, `lv03-evidence`, `lv03-conditions`.

**Validator:** tree mode, exit 0, 0 violations, 148 warnings: the 147 accepted lines plus the expected `ledger` warning that `nextTicket` is not the lowest unlanded row. No `reqindex` lines from these parts.

**PHASE LOG line bytes:** T104a 1,432; T104b 1,351; T104c 1,275; T104d 1,296; T104e 1,254; T104f 1,235; T104g 1,191; T104h 1,313; T104's `divided` line 830.

The validator command passed the 180-second limit and the harness moved it to the background. I read only my own redirected stdout and JSON files, never the task output file.

harness: claude-code/claude-opus-5-5/xhigh
