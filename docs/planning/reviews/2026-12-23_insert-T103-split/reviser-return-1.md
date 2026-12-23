REVISION-READY T103-split

Both input hashes matched. I read only at 40141b5e and wrote only to `rev-3/` (`<repository>/docs/planning/work/BUILD/inserts/T103-split/rev-3/`) and the scratch directory, now deleted (`test ! -e` passed). `rev-2/` is unchanged.

**rev-3 SHA256s** (contract / ledger-lines, prefixes):
- notes.md ea434f34; T103/scope.md 0d28a5f9
- FIX.18 d0c57d90 / d3ddd132; T103a 4e91715c / e7c24007; T103b 0fb205af / 0af3545f
- T103c 163de50a / 4f6746d2; T103d b1210661 / 7d46f918; T103e d827a9d9 / f8c551f9
- T103f b5282235 / 4185e0dd; T103g 6fb0f074 / b79f335c; T103h 30c84a8c / 5d086fab

**Per ruling point** (notes §10.1 lists every edit; "carried" means a review replacement already had it):
- **2:** FIX.18 rewritten, and every part that left the resume initiator open now reads point 2: T103's P1, T103a's step, T103b's taker, T103c's INJ-02n, T103d's INJ-02i, T103e's CELL-02c, T103f's REQ-PLAT-315/REQ-POS-405. The stop and its two operator points are in FIX.18's Notes and ledger §6.
- **3:** T103d's INJ-02l gets a `held` sub-bullet, AC3 and a re-anchor line.
- **4:** mostly carried (B5–7, 12, 13, 40); "the one change to T100d's file" added in T103d and notes.
- **5:** partly carried; the T106 note, T103e and notes are now as ruled.
- **6:** partly carried; added the conditional row D-T103e-1 (kind D) and T103c's no-channel repeat stop.
- **7:** P8 rewritten as the store's writer fence; T103e now depends on T23, not T61.
- **8:** fully carried; no change.
- **9:** LV-03's teardown gap drafted as an OPEN FINDINGS line (owner REC.2) for the commit before T103 starts.
- **10:** P2's fallback written.
- **11:** T103b's cut now goes to T103c; T103 and T103a take theirs at their own checkpoints.
- **12:** INJ-02i's five charges; the `gcBatch` mutant dropped; the waiting run answered or cancelled; the signal-death exemption in T103g (and T103h); the resume-mode line in T103c–e.
- **13:** agreed points marked; `AFTER-GO T103h` everywhere; T103h at T102g's rate of about 3.0; P-I as ruled.
- **14:** written: `spendOf`'s charge (T103a, T103h), B7, B9, B10 (step-level mutants), B12, B14, B15.

**FIX.18, re-drafted** (340 raw: 1,156 at 3.4, 986 at 2.9):
- (a) an eval's mapping is bound when the engine is built, before its sweep starts, read from the run's recorded `submission.operation`.
- (b) the start-up sweep itself resumes a bound subject on its case's inputs, with no other initiator.
- (c) a replayed trial is entered and scored once; a trial an earlier engine scored is not scored again.
- (d) an unbound eval subject is refused `eval_operation_unmapped`, appending nothing; a plain run never meets it.

**Re-priced at 3.4, with checkpoint / stop-past / cut:**
- T103 1,785 (969/1,050; real case → T103a, leaves 1,598)
- FIX.18 1,156 (663/720; (c)'s no-second-score clause → REC.2, only on your ruling)
- T103a 1,802 (1,292/1,350; `appr` → T103d)
- T103b 1,530 (748/850; failed append → T103c)
- T103c 1,377 (833/900; INJ-02n → T103d)
- T103d 1,496 (755/850; INJ-02o → T103e)
- T103e 1,666 (867/950; HOST-02f's fourth patch → T103g)
- T103f 1,649 (859/900; `NO_PREDICATE`)
- T103g 1,360 (816/850; pre-flight → T103h)
- T103h 1,292, about 1,140 at 3.0, never cut
- Total 15,113 at 3.4 (12,891 at 2.9).

**T103d's cascade:** 1,751 with T103a's cut, 1,530 after its own. With T103c's cut as well it is 2,006, still 1,785 after its own.

**Validator:** tree mode, run once: 0 violations, 148 warnings. Those are the 147 accepted lines, all seen, plus the expected `nextTicket` line; no `reqindex` lines.

**PHASE LOG bytes** (with placeholders / filled): FIX.18 1,336/1,359; T103a 1,490/1,513; T103b 1,379/1,402; T103c 1,365/1,388; T103d 1,496/1,519; T103e 1,511/1,534; T103f 1,364/1,387; T103g 1,346/1,369; T103h 1,568/1,591; division 893/928.

**Not resolved, for your ruling (§10.5):**
- **FIX.18's named cut is my proposal.** It narrows point 2(c), so it is yours to strike; without it FIX.18 carries no cut.
- **(c) may need a change in `evals`' runner**, which opens a new scoring run for every trial it walks. That is routed to `PLAN-CHECK FIX.18`.
- **The `sweep_pending` race** in `launch` is a new reading, now named in FIX.18 and T103a.
- **Two worst-case cascades pass about 1,750:** T103d and T103e each read about 1,785. Point 11 aimed below that.
- **Review A's line was off:** `gcBatch` is at `support.ts:48`, not :51.

harness: claude-code/claude-opus-5-5/xhigh
