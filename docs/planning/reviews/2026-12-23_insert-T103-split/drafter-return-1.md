DRAFT-READY T103-split

Base 40141b5e. The START, the ruling and the four work files all matched their SHA256s. Files are in `<repository>/docs/planning/work/BUILD/inserts/T103-split/draft-1/` (SHA256 prefixes):
- notes.md 6d511216; T103/scope.md 5321239d
- FIX.18 6196074c / ledger-lines bd33e08f; T103a 682981aa / 0a245489; T103b 500fe653 / 7794ff1a; T103c 369b28f7 / 83ce5859
- T103d eaebb65f / 7e5a1fc2; T103e bf6b7463 / 18fdca19; T103f 62841854 / f7745d74; T103g 13863cee / 8e50bf06; T103h 1f319dc2 / 40327834

Each part below gives its scope, then its size at 3.4 / 2.9, its stop and its named cut. Every check has its case and mutant in the part's Notes table.
- **T103 (107):** P1–P12, each a stop or a route to the part it feeds; the engine child; the IPC gate; the kill step, killing only by its own handle; Q7's key path with its four mutants; offline mid-step and B3 kills; one real case (`LV02_KILL_REAL`, B3 on real sandbox-exec). 1,632 / 1,392. Stop past 950; cut: the real case and P4, to T103a.
- **FIX.18:** maps a restarted eval's subject by its recorded operation, scores a replayed trial, and refuses an unregistered eval's subject with nothing appended. Its insert reads six P1 readings. `sdk` 0.20.0 → 0.21.0. Stamps no row. 1,020 / 870. Stop past 700; cut: the refusal (see P-E).
- **T103a:** five one-case jobs; `Lv01Job.cell` (additive); envelope 5; the four aims; the scored kill-and-resume step; fixture jobs for each kill point. 1,700 / 1,450. Stop past 1,250; cut: `appr`, to T103d.
- **T103b:** T73's rows B3 X, B4 Ip and B1a (pinned); the run checks, including REQ-KRN-136; the superseded-writer and two-writer steps; P7's failed append; AC5's two bindings. 1,530 / 1,305. Stop past 850; cut: the failed append, to T103d.
- **T103c:** INJ-02e, -02s (B3), -02t and -02n; scope records for INJ-02j, -02m, -02g and -02p; opens D-T103c-1. 1,360 / 1,160. Stop past 850; cut: INJ-02n, to T103d.
- **T103d:** INJ-02i, -02k, -02l and -02o; Q5 is ruled at its insert. 1,428 / 1,218. Stop past 800; cut: INJ-02o, to T103e.
- **T103e:** CELL-02c with INJ-02s's unattended branch; HOST-02r, -02q and -02f; the per-job entries. 1,632 / 1,392. Stop past 900; cut: HOST-02f's fourth patch, to T103g.
- **T103f:** the 94 rows, derived (they equal Appendix A's G0 set and its 11 spine rows); the table over 27 kind-V rows; AC6. 1,632 / 1,392. Stop past 900; cut: the shared-check rows read `NO_PREDICATE`.
- **T103g:** the reports, the claims into lv02-g0/, `collectLv02`, AC9, AC8 in memory, and the real pre-flight (`LV02_REAL`, real SIGKILLs). 1,360 / 1,160. Stop past 850; cut: the pre-flight, to T103h.
- **T103h:** the launcher, the job file with a line check per cell, AC8 committed, the pre-flight re-run, then the five paid jobs (mid, b4, b3, appr, c02c; USD 6.90). Its protocol: `PAID-READY`, `PAID-GO` naming one job, `PAID-JOB-1`–`5`, `PAID-GO-2`–`5`, `RERUN-REQUEST`, `HUMAN-H7`. 1,292 / 1,102; checkpoint at PAID-READY.
- **Total:** 14,586 / 12,441.

Appendix A disagreements (notes § 5): REQ-SEC-517 (spine) is hooked at G0 but holds, since INJ-02m is a scope record. REQ-RUN-321, REQ-POS-206, REQ-POS-803 and REQ-RUN-341 hold. REQ-ARCH-802 and -908 are unscorable under §3.4.2(c). The contract body has 93 rows; its note makes 94. REQ-POS-903 and REQ-RUN-442 need a composed branch beside their HOST cell. The spec pin is stale.

Codes: registered ones only. FIX.18 reuses a code `sdk` already raises, named by P1. No operator point.

Points for you (notes § 6):
- **P-A:** one case per job (`Lv01Job` holds one case at K). The alternative is nine jobs.
- **P-B:** a fixture kill of the harness's own child counts as allowed; real-backend kills happen only in the gated cases.
- **P-C:** HOST cells bind to LV-02's own stores, not LV-01's.
- **P-D:** T103b's writer steps are parameterised so T103d's conditions reuse them.
- **P-E:** FIX.18's cut is load-bearing; take it only on P1's order.
- **P-F:** FIX.18 stamps no row.
- **P-G:** `AFTER-GATE T103h` is my word for the reply after job 5. Rename it as you see fit.
- **P-H:** T103h could reach about 1,900 at T101e's rate.
- **P-I:** a fixture case cannot wait out a lease on the wall clock.
- **P-J:** the review directory is named `<day>`.
- **P-K:** 34 OPEN rows, not 38.
- **P-L:** T103h may fix one defect in the pre-flight.
- **P-M:** designed readings are passed as a parameter, not added to `DESIGNED`.
- **P-N:** CELL-02c needs its eval registered before the sweep runs.

Also: three cuts land on T103d (about 2,091 with all of them taken).

Validator (tree mode): no violations, 148 warnings. 147 are the accepted lines; the other is the expected `nextTicket` line. There are no `reqindex` lines. The first run flagged ids in FIX.18's text; after rewording, the second run was clean. I then made two small price edits in T103a's and T103e's text and did not re-validate.

PHASE LOG bytes (with placeholders): FIX.18 1,242; T103a 1,454; T103b 1,378; T103c 1,338; T103d 1,456; T103e 1,462; T103f 1,364; T103g 1,346; T103h 1,540; division line 893. The copy and the scratch directory are deleted (`test ! -e` passed).

harness: claude-code/claude-opus-5-5/xhigh
