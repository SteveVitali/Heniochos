AMENDMENT-1-REVIEW
Tally: 6 PASS (items 1–6), 0 PARTIAL, 0 FAIL. Overall: **accept YES**, with five qualifications.

Started 2026-11-11T23:13:09Z, ended 2026-11-11T23:29:11Z. All START hashes, the base hashes (778aeb29…, 3af33923…) and HEAD 213f6c5 matched at start and again at end.

**1. Replay and scope: PASS**
- **Replay.** I parsed the record's 98 entries myself and applied them in order onto the base. Each old text occurred exactly once, both in the base and at the moment it was applied. The result equals the amended spec, `package-graph.csv`, `reserved-values-amendment-1.csv` and `a1-census-supplement.csv` byte for byte.
- **Independent diff.** I diffed the base against the amended spec without using the record. It gives 92 hunks, and each one maps to an item or to the front matter:
  - E001 and E002 are the Status and Delta.
  - The rows: A-02 PLAT-302; A-03 DX-513 and SEC-308; A-04 DX-610; A-08 POS-408; A-09 KRN-509; A-10 SCOPE-311; A-17 ARCH-220; A-18 OBS-302, KRN-305, KRN-333 and RUN-210; A-19 DX-332. Each has its part-table row and its Appendix A row.
  - The prose: A-01 D.2; A-06 §3.4.1 and §3.8; A-07 SR-03, §3.4.2, §3.5 and 16 rows ×2; A-05 §3.5, §3.6, ARCH-1502 and PLAT-601; A-11 POS-1306; A-12 §2.2, §2.4, §3.2, §13.4, §13.6 and PLAT-323; A-13 §8.3; A-14 §8.1; A-15 §7.2; A-16 §9.3 and 4 rows.
- **Both directions.** Every item from A-01 to A-19 has at least one change. A-19 rests on the operator's "Amendment 1 confirmations", not on `amendments.md`.
- **Package graph.** It has exactly two changes: the new `deployment` row and the `sdk` edge to it.

**2. Fidelity: PASS, with qualifications**
- **OQ-15.** The confirmed text of all three items is in the tier cells word for word. PLAT-302's C0 slice is stated and its serving daemon is C1. DX-513 and SEC-308 are refusal-only. DX-610 has no pre-start preview at C0, and no tier is invented for it.
- **OQ-04.** REQ-POS-1306 is amended in place, adding "by effect class" and the minimal-mode sentence. No id is added: there are still 2,333.
- **OQ-03 items 3–5.** POS-408 now covers the VCS hooks and configuration (REQ-SEC-104's set). KRN-509 refuses, with the warn branch removed. SCOPE-311's preflight and floor clause is a later slice, and the row stays C0.
- **OQ-05.** The new row is `deployment`: part `platform`, `standalone`, `contracts` only, C0. Its limits are run and maintenance only, and uploads and client queues stay C1.
- **OQ-07 #2.** The 18 values are exactly K6:257's ten and E3:463–464's eight. They are kept source-qualified and none is invented. The domain id is operator-confirmed.
- **OQ-08.** The instructions loader is the C0 writer. X1 `event-registry.csv` lines 406–408 keep `semantic_owner` `trust`, and that file is unchanged.
- **OQ-11.** The preset is S3:1273's `heniochos/preset/readonly-commands@1`, as proposed.
- **OQ-13.** `registry-readonly` is the npm registry only, and `code-host-readonly` refuses with its rows decided at exit. Leaving REQ-SEC-443 unrevised is the faithful choice, because the operator said the rows are decided at exit, not moved to a later slice.
- **OQ-14 and OQ-20.** The later-slice moves are "later: … at C1" clauses (C1 is round 2), and every row stays C0.
- **OQ-17.** REQ-PLAT-601 moves from LV-11 CI to NONE (release), with layer engineered. It is reported `release-gate`, and ARCH-1502 (3) now counts 22.
- **OQ-19 #1.** The TTL is the approval deadline (REQ-RUN-336), otherwise the wait is held, and C0 has run-local waits only.
- **OQ-01.** The share is 84 + 3 + 3 = 90 run-equivalents, USD 4.18 expected and USD 27.00 at the ceilings. It is paid by LV-04's freed OBS-S3-003 allowance, leaving 42 spare. The totals stay 532 run-equivalents, USD 24.71 / 159.60, plus USD 0.69 for the runners = USD 160.29.

Qualifications:
- **(a) "read-only GETs".** §7.2 copies the operator's informal phrase. REQ-SEC-443 says "GET and HEAD", and condition INJ-05i expects HEAD to be permitted, so a strict reader could build a GET-only preset. One clarifying word would fix this.
- **(b) X4r1's six runs.** §3.8 adds that X4r1's 48-run line, which already lists the same six runs, now pays only for its other 42. Its six undrawn runs stay reserved and are "released only by the operator". This is an accounting consequence and adds no spend, but the operator's option text does not state it.
- **(c) REQ-POS-616.** The row has no explicit HTTP clause. "The HTTP clauses" follows A-16's list of rows.

**3. Invariants: PASS**
- **Ids and tiers.** Ids stay at 2,333 and C0 at 953. The Appendix A tier and round columns are unchanged. 16 tier cells changed, and each keeps its leading "C0 · 1".
- **Revised marks.** 36 rows changed. Each is marked revised in its body row and in Appendix A, and every earlier status or reason is kept.
- **Spine.** There are still 178 spine rows with the same gates: 118 / 44 / 5 / 11, and no gate changed. None of the 16 HOST re-placements is a spine row, and PLAT-601 is not one either.
- **REQ-DX-332 against U2:754.** U2 gives the row as "C0/C1" as a whole. The C0 slice is U2's first clause (the install and clone UX showing the broker mode and enforcement), and the hosted-writes clause is later at C1. Its path stays LV-05 COMPOSED · G0 and G1 · spine, so 118 holds. REQ-KRN-446's G0 claim stays macOS-only, which REQ-ARCH-1502 (2) already provides.

**4. Package graph: PASS, with a qualification**
- **My own check.** 58 packages (C0 26, C1 27, C2 5), no duplicates and no missing dependencies. The graph is acyclic at both package and part level, and no edge reaches a later tier. Its union with the §2.4 seam graph is also acyclic and tier-monotone.
- **AdoptionGraph invariants.** Invariants 2, 4 and 7 hold for the new row, which is kernel-free with no satellite or third-party dependency.
- **Census.** Re-homed as A-12 says, through a new `a1-census-supplement.csv`. The frozen X1 and O3 files are untouched, and §13.6 makes the new supplement govern.
- **Qualification (d).** The row's `layer` cell is "Platform". That is a new value outside §2.1's nine planes and layers, and the operator's confirmation covered only "platform part". It breaks no invariant or check (§2.1's rule binds parts, and `platform` is a cross-cutting label), but the T85 ADR should record it. Also, `deployment` is not drawn in the illustrative seam diagram.

**5. The leg amendment: PASS, with a qualification**
- **All 107 conditions, checked mechanically.** Each states "+0 model runs" and rides inside an existing run or job. Each names a seam and an expected outcome, none is a CELL, and the ids are unique (68 INJ, 39 HOST). The fault-hop conditions follow INJ-10e's adopted 0-run-equivalent precedent.
- **35 conditions read against their rows.** These include all 15 GATE-LIVE-0 spine (a) rows: KRN-446, KRN-126, PLAT-302, PLAT-310, SCOPE-311, SEC-517, SEC-605, SEC-710, DX-320, KRN-619, SEC-100, OBS-308, OBS-314, OBS-319 and SEC-413. I also read the 13 HOST conditions behind the 16 re-placed rows, and INJ-04t, INJ-05k, INJ-07g, INJ-10k and HOST-10h/10r/10v. Each one:
  - creates a situation the spec already governs;
  - observes the row's contracted typed outcome;
  - enters through a public Engine or CLI API, a test-only seam (SD-047/188/189/190), a seeded variant, or OS signals, as LV-02 already uses.
- **Re-placement check.** The App A HOST ids match the CSV exactly for all 16 rows.
- **Rows decided at exit.** The 3 (c) rows and 7 (d) rows have reasons in `summary.md`, and no funded cell is proposed.
- **Qualification (e).** The 9 rows still decided at exit (ARCH-802, ARCH-908, SEC-714, POS-102, POS-412, SEC-218, ARCH-215, KRN-553, ARCH-810) are named only in the gitignored `summary.md`. The committed §3.4.2 says "the other 9" without ids. A dated addendum listing them would close that gap.

**6. Links, citations and hygiene: PASS**
- **Spec.** 0 broken relative links, anchors or line anchors, before or after. 0 unresolved REQ ids, including shorthand forms like "-303".
- **Other files.** The record's links and the leg CSV's anchors, paths and REQ ids all resolve.
- **Digest prefixes.** I took the 78 digests (40 or 64 hex characters) from the local-only sections of `local-input-hashes.txt`, held them in memory only, and searched 43 written files for their 8-character prefixes: 0 hits.
- **Manifest.** All 42 entries re-hash (digest and size), and so do its base and result digests.

**Counts I re-derived**
- **Ids:** 2,333; C0 953.
- **C0 paths:** COMPOSED 631, HOST 90, CI 169, NONE 63 (base 647 / 74 / 170 / 62).
- **NONE groups:** review 13, property 12, later 16, release 22; each listed set equals Appendix A.
- **HOST and CI:** 259 in all; 244 bound to a composed run plus 15 on LV-12; 322 not closed by a composed run.
- **Graph:** 58 packages, C0 26.
- **Leg CSV:** 123 rows (107 conditions, 11 bindings, 5 OQ-01 rows).
- **Record:** 98 entries; 36 rows revised.

**Conduct.** Strictly read-only: I computed everything in memory with `python3 -I -S -B -c` and git reads.
- One dry run sent stdout to `/dev/null`; no file was created.
- I ran no worker script, generator or sweep, and used no network, Agent or web tools.
- I did not open `.env`, `local-only-docs/` or the term list. I read `local-input-hashes.txt` in memory only and printed no local-only digest, prefix or size.
- I read no transcripts and did not touch `docs/tickets/`.

**Overall: accept YES**, as the spec's new identity at `010a5e5b…a5f9`, subject to qualifications (a)–(e). None of them meets a FAIL condition; (a) and (e) are best closed by a small dated addendum.