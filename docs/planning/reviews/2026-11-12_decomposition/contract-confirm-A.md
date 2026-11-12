CONTRACT-CONFIRM A
Tally: 36 contracts × 10 checks = 360 cells: 350 PASS, 10 PARTIAL, 0 FAIL. Started 2026-11-12T02:37:23Z, ended 2026-11-12T02:46:28Z.
- The 10 PARTIAL cells are 4 new low defects (N1, N2, N4, N5) and 6 size-at-risk tickets, the same six as before: T11, T14, T22, T26, T27, T29.
- All 18 earlier defects and the systemic reword are resolved.
- Segment acceptable: **YES**. The new defects are low and do not block; N2 should be settled before T60 is dispatched.

**Evidence base**
- **Pins.** All match START: spec 134431b2…8bfa, leg-amendments ea53258f…, tickets.csv 3010ad56…, shared-decisions 742137e7…, req-index 122cacfc…, plan.md 908c4240…, fix-FX1a 5b93adfb…, FX1a-return 8a3aa143…, FX2-return 7918c0c2…, manifest ff81e72d….
- **Edit chain rebuilt in memory.** I started from each current file and undid the re-pin, then FX2's T22 edit, then every FX1a edit pair. All 36 files come back byte-for-byte to the hashes I reviewed. So the only changes are the recorded edits, and I read every edit pair. I read the edit files and confirmed they write nothing before loading them.
- **Re-pin.** It only replaced the pin strings: the reverse transform reproduces the before-hash for all 36 files. No `0ed63488` remains in T1–T36.
- **Checks re-run.** I read both FX1a check scripts (W1's and W2's checks, re-pinned to 134431b2 with the systemic and erratum checks added) and confirmed they only print, then ran them with `python3 -I -B`: 36/36 PASS each.
- **Coverage.** 314 stamped ids, equal to the new req-index, with no duplicates. FX1a's remark that T30 repeats REQ-POS-1302 is wrong: T30 lists it once.
- **References.** Every spec anchor resolves at 134431b2. Contracts in T1–T36 cite no spec line numbers. The cited erratum record entries X01, X02, X03, X06, X07 and X11b exist. A-20 and A-21 are in `a1-operator-answers.md`.
- **Secrets and confidentiality.** 0 secret-shaped tokens; only the generic wording appears.

**Per-defect verdicts**

| Defect | Verdict | Where it lives now |
|---|---|---|
| D1 | Resolved | T13 deliverable 1, Load, Out of scope, AC1 (a test fails if the set is redeclared), Notes; T5 Notes name T13 as consumer. |
| D2 | Resolved, residual N1 | T10 AC1–AC2 are type-level only; T34 deliverables 1–2 and AC1–AC2 carry the arithmetic, golden vectors, runtime dimension guard and fold property test. |
| D3 | Resolved | T36 deliverable 1 and Notes: implements T10's seam, no second type. |
| D4 | Resolved | T28 deliverables 1 and 4, AC9, Notes. |
| D5 | Resolved | T28 deliverable 2, Out of scope, AC8, AC9 (SD-197). T40 (FX1b) names T28 and SD-197 and has no second cap rule. |
| D6 | Resolved | The dispatch-permit clause is gone from T28. |
| D7 | Resolved | T17 AC6 joins over Appendix A, with counts equal to `a1-c0-paths.txt`; Load and Notes record the stale copy and E5. |
| D8 | Resolved | T27 deliverables 3 and 5, AC5, AC9, AC10, AC11 (HOST-05f on `toPlan()`, INJ-05e withdrawn), new AC11a (exit-decided). T26 Load, AC10 and Notes follow INJ-01l's re-target. All match the erratum's CSV rows and §3.4.2. |
| D9 | Resolved | T3 new AC6a covers all four REQ-ARCH-200 clauses; AC7 adds REQ-ARCH-204's distinctions. |
| D10 | Resolved | T2 deliverable 6, AC11, Notes; T3 Load, deliverable 2, Out of scope, AC4, Notes (SD-154). |
| D11 | Resolved | T1 AC3 (lockfile), AC6 (floor refusal), AC7 (uncurated import). |
| D12 | Resolved as ruled, residual N5 | T30 Load adds T24 and SD-059. |
| D13 | Resolved | T22 AC9. |
| D14 | Resolved | T22 AC2 and deliverable 1 are now conditional on AC11. |
| D15 | Resolved | T13 AC9 and T20 AC7 point to AC10 and AC8. |
| D16 | Resolved | T9 new AC5a. |
| D17 | Resolved | T10 Load. |
| D18 | Resolved | T2 AC13. |
| Systemic reword (B-22) | Resolved | Every contract has its "Leg closures" AC (two in T1) in the prescribed form, tagged `agentic · layer: engineered`, and no leg-closure AC claims `fixture-verified`. T1 AC2's "this ticket reports them fixture-verified only" describes the rows' reported layer, not the AC's own tag; that is acceptable. |
| A-21 text | Correct | T22 deliverable 3 and AC6 match the amended REQ-KRN-228 row, and T27 owns the exception's test. |
| Exit rows | Correct | Only REQ-ARCH-215 (T13), REQ-ARCH-908 (T20) and REQ-KRN-213 (T27) are unscorable in this segment. Each names "ten rows plus REQ-SEC-435's OQ-10 cell", as §3.4.2 now reads. No contract names HOST-01v or HOST-09f. |

**New defects (all low)**

1. **N1 — T10 and T34: REQ-ARCH-212's arithmetic is tested where it is not stamped.** REQ-ARCH-212 is stamped by T10, but its exact-arithmetic clause is now tested in T34 AC2, which names only REQ-OBS-301. **Fix:** T34 AC2 also names REQ-ARCH-212's clause, and T10 records that clause as owed to T34 (a `DEFERRALS.md` row at close).
2. **N2 — T27 and T60 (segment B) both build the compile-time credential-pattern refusal.** After the erratum, T27 deliverable 3 and AC5 refuse a credential-pattern value at `toPlan()` "under REQ-SEC-401". T60 deliverable 2 and AC2 (REQ-SEC-401) also refuse it at compile. Neither says one reuses the other. **Fix:** T27 states that its refusal is REQ-SEC-401's credential-pattern half, built once over T3's matcher. T60 adds the keyed-fingerprint half through T27's hook and reuses the pattern refusal. Note it in both contracts.
3. **N3 — T37, T39, T41 and T54 (segment B boundary) describe SD-067 by its old scope.** T37's and T39's Load lines still say "SD-067: classes, modes, … key derivation", T37's Out of scope gives key derivation to T28, and T41 and T54 cite "SD-067 class and mode vocabulary". This contradicts ruling A-D4, which gives classes, modes and the derivation to T9 (SD-032). T41 also does not consume SD-032. **Fix (segment B):** cite T9 / SD-032 for those, and keep SD-067 for the key input and exclusion rule and `RecoveryPlan`.
4. **N4 — T25's Out of scope names the wrong owner.** It reads "`ComputeFence` implementations: T46 (sandbox)", but ruling B-11 gives the local process-group ComputeFence to T61 (SD-097), with T46 keeping only the seam or fake. **Fix:** name T61.
5. **N5 — T30 AC6 points at the wrong store.** It still verifies the hash chain "against T23's memory store", while the chain and `verify` are T24's (SD-059, now in Load). **Fix:** run AC6 over T24's verify.

**Observation for your ruling.** The separate "Amendment 1 leg condition(s)" ACs were left at `fixture-verified` by the fixer's reading of the systemic item (T2 AC15, T22 AC10/10a, T23 AC10, T24 AC9, T25 AC8, T26 AC10/10a, T27 AC11, T28 AC8, T29 AC8, T30 AC8, T31 AC9, T35 AC8, T36 AC11). What a part ticket can check in each is its fixture cross-reference ("ACn covers the same branches"), but each also describes a live condition that is owed later, without the owed-leg record sentence. Either append that sentence or confirm the reading.

**Conduct:** read-only throughout, with everything computed in memory. One command blocked on a stray `cat` reading stdin; I stopped it with TaskStop, and it wrote nothing of mine. I opened no `.env`, `local-only-docs/`, term list or transcript, ran no generator, and used no network or agents. The working tree is unchanged.