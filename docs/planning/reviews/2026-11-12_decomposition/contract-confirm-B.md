CONTRACT-CONFIRM B
Tally (36 contracts × 10 checks over the changed files): **359 PASS / 1 PARTIAL / 0 FAIL**. All 23 of my earlier defects are resolved. Segment acceptable: **YES**.

Start 2026-11-12T02:37:39Z, end 2026-11-12T02:46:47Z.

## Pins and provenance

- **Pins:** every pin you gave matches on disk: the spec (134431b2…8bfa, 9,411 lines), `leg-amendments-r1.csv`, plan.md, tickets.csv, shared-decisions.csv, req-index.csv, fix-FX1b.md, FX1b-return.md and the manifest.
- **The spec erratum:** the 52426f1→dac1548 diff touches exactly lines 8, 946, 1311, 2721, 3002, 4980, 5804, 5854 and 6753. Line 946 now reads "the other 10 … plus REQ-SEC-435 (its LV-04 MAC cell; OQ-10, code (d))". The erratum's record entries cited by the contracts exist in a1-amendment-record.md: X04, X05, X06, X08a/b and X09a/b.
- **Provenance:**
  - FX1b's "before" hash equals my reviewed hash for all 36 files.
  - `orig/` matches "before" for 35 files; T64 has no orig copy, so I read it in full.
  - Each current file equals FX1b's "after" hash plus coord/repin.py.
  - I read repin.py and repin2.py: they only swap the short pin and set the T64 and T65 `Depends on` lines. I did not run either.

## Verdicts on #1–#23

1. **Resolved.** T64 deliverable 7 and AC8: a typed refusal recorded on the run, with and without a per-call grant, and nothing runs unsandboxed (REQ-ARCH-1500; INJ-04f). The SR-11 record is kept.
2. **Resolved.** T64 deliverable 5 and AC6: the run ends `failed` with the guard's reason, never a step-level exit (INJ-10k). The SR-11 record is kept.
3. **Resolved.** T37 deliverable 1 and AC2: every call is journaled, and a static check finds no opt-out path. REQ-POS-808's superseded clause is recorded.
4. **Resolved.** T64 AC12 and Out of scope: the at-each-spawn clauses are a C1 later slice under A-20 (X08/X09), out of scope at C0 and not unscorable. This matches the spec at lines 2721 and 3002.
5. **Resolved.** T64 AC12 makes REQ-POS-102 unscorable at row level, and AC13 says it "owes no LV-10 closure".
6. **Resolved.** T52 AC8, T57 AC7 and T58 AC6 each now say "owes no … closure", and the unscorable AC is separate.
7. **Resolved.** T37 AC10: REQ-RUN-334 is "T121 only (GATE-LIVE-1, CELL-02d; never claimed at GATE-LIVE-0)".
8. **Resolved.** T55 AC8 and Out of scope: evidenced only by T115 at GATE-LIVE-1 through the INJ-04t binding. T104 is gone.
9. **Resolved.** T55 deliverable 5 and AC6 cover the C0 branch only, and a static check finds no binding implementation.
10. **Resolved.** T61 deliverable 3 and AC4: the placement is always refused, even with a `process-env` grant in the fixture, and no code path is built. REQ-SEC-412 is now in the Load list.
11. **Resolved.**
    - T61 deliverable 6 and Notes (SD-097): T61 holds the one implementation.
    - T46 deliverable 8, AC9 and Out of scope: seam and fake only, with a static check.
    - T39 Out of scope now names T61.
12. **Resolved.** T44 Goal, deliverable 8, AC8 and Notes: SD-188 is in-process responses only, with no 529. T59 deliverable 9, AC9 and Notes: SD-190 owns INJ-10f's 529. This matches shared-decisions.csv.
13. **Resolved.** T53 deliverable 5, AC5, AC8 and Notes own SD-198. T67 deliverable 2 and AC2 call it, with a spy and a census for a second implementation.
14. **Resolved.** T42 deliverable 6, AC7, AC10 and Notes own SD-199. T56 deliverable 5, AC5, AC8 and Notes consume it, and T56's `Depends on` is now T42, T55, as tickets.csv gives.
15. **Resolved.** Each new AC is checked for fidelity against its row:

    | Contract | Location | Clause | Fidelity |
    |---|---|---|---|
    | T37 | AC5a | REQ-POS-505 recorded against REQ-RUN-315's `surface` default | R3:631 confirms the run continues under `surface`; the manifest line 2925 carries the record |
    | T42 | deliverable 4, AC5 | REQ-ARCH-220's sweep skips live and engine-bound runs | matches the row |
    | T47 | AC1 | one vector per REQ-SEC-417 address class: loopback, link-local, metadata, private, CGNAT, ULA and the host's own | matches the row's list |
    | T50 | deliverable 4, AC4 | after a master rotates, everything derived from it fails verification | matches the row |
    | T59 | deliverable 7, AC7 | measured overshoot never exceeds one lease, and is recorded | matches the row |
    | T62 | AC6 | reauthentication required before controls are re-enabled | matches the row |
    | T64 | AC6, Out of scope | REQ-POS-702's compaction-cap clause | T75's AC6 covers `maxCompactionsPerTurn` under REQ-KRN-520/-521 |
    | T70 | deliverable 2, AC3 | adds retained session, cache, media and the other carriers | forks stay out, correctly, since they are C1 |

16. **Resolved.**
    - T41 deliverable 3, AC4 and AC11 follow HOST-01v as re-targeted (X04).
    - T64 deliverable 7, AC10 and AC14 follow HOST-09f (X05): a typed deny with no approval channel, an ask and never a permit with one, and no default permit.
    - The SR-11 records are now consistent with the ACs.
17. **Resolved.** T50 AC9 and Load cite §3.4.2 as the erratum reads it (X06), and AC8 says REQ-SEC-435 "owes no LV-04 closure". The cross-file half is also done: GATE-G2 line 37, the manifest at lines 293 and 3089, and T115 carry the cell.
18. **Resolved.** The T47 Notes claim is gone.
19. **Resolved.** S2:769 is in T48's Load list and its anchors.
20. **Resolved.** T42 AC8 is now a kit-manifest test, and T46 AC7 is a typed-status fixture. A small wording issue in T46 AC7 remains (N2 below).
21. **Resolved.** All 12 lines are rewritten as citations. My plain-tokenizer 12-gram scan now finds 0 hits in all 36 contracts.
22. **Resolved.** All 36 contracts carry exactly one leg-closure AC in the new form ("a record of the owed legs …", PR and `BUILD_INDEX.md` record, `DEFERRALS.md` row at close), tagged `agentic · layer: engineered`. T71 inserts its SR-03 clause before the colon; the semantics are the same.
23. **Resolved.**
    - T64's `Depends on` is T51, T61 and T65's is T64, both equal to tickets.csv.
    - T61 is now in T64's dependency closure.
    - T55 stays in T64's closure through T59→T57.

The cross-file halves from the other segments' reviews also land: A-D5 (T40 consumes SD-197; T28 names T40), and C-D5 (T71 AC3 builds the freeze/quiesce primitive; T83 consumes it in its deliverables 1–2, Out of scope and AC1).

## Regressions: ten checks re-run at 134431b2

- **Headers and dependencies:** headers equal tickets.csv rev 4 for 36/36, and every dependency points backward.
- **REQ coverage:** stamped ids equal req-index.csv rev 4 for 36/36, 373 ids. The per-ticket counts are unchanged, and every id appears in a deliverable and an AC.
- **ACs:** 384 in total (T37 gained AC5a). The universal phase-gate AC is last and verbatim 36/36, and every other AC carries a class and a layer.
- **Shared decisions:** owned and consumed lines equal shared-decisions.csv for 36/36, including SD-197, SD-198 and SD-199.
- **Legs and conditions:** every row's path leg is named in an AC, and every `leg-amendments-r1.csv` condition or binding is named with its row.
- **Exit-decided rows:** the five in this segment (ARCH-802, SEC-714, POS-102, SEC-218, KRN-553) and the SEC-435 cell each have an unscorable AC citing the ten-rows-plus-OQ-10 list. No other row is called unscorable, and none sits in a closure list.
- **Pins and anchors:** every spec and hand-off anchor resolves. No old pin remains (0ed63488, 778aeb29, 07bd6939 or 010a5e5b), and the new pin is present in all 36. The segment contracts cite no spec line numbers.
- **Confidentiality and secrets:** no secret-shaped token and no naming of the prior project.

## New defects (none blocking)

- **N1 (T37 AC5a), PASS with a note.** The new SR-11 record does not say why REQ-POS-505's "refuses to cross unresolved effects" is not a stricter safety-bearing clause, which is the SR-11 exception. The erratum states that reasoning for HOST-01v and HOST-09f. **Fix:** add a clause such as "not stricter on a safety point: both paths prevent re-dispatch without evidence and authority".
- **N2 (T46 AC7), PARTIAL on check 8.** "The runner observation itself is LV-14's (T120, AC10)": T120 is a skeleton and has no AC10. **Fix:** "LV-14's (T120); recorded in this contract's AC10".
- **Cosmetic:** T64's Load label still reads "(… `134431b2…8bfa`, Amendment 1)" rather than "with its erratum". The hash is correct.

## Conduct

- All checks ran in memory with `python3 -I -S -B`; I ran no generator or writer check script.
- Git commands were `log`, `diff` and `show`. `git diff` can refresh git's stat cache in `.git/index`; no content or refs changed.
- Two commands redirected only to `/dev/null`.
- No files written, no `.env`, `local-only-docs/` or term list opened, and no network, agent or web tool used.

**Segment acceptable: YES.** N1 and N2 are optional one-line touch-ups.