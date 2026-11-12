CONTRACT-REVIEW A
Tally: 36 contracts × 10 checks = 360 cells: 332 PASS, 27 PARTIAL, 1 FAIL (T17 check 8). Started 2026-11-12T00:35:37Z, ended 2026-11-12T00:52:56Z. Prompt hash 8fcbb997…a381 and spec hash 0ed63488…cc98 both verified.

**Contract × check** (1 header, 2 REQ coverage, 3 fidelity, 4 layers/legs, 5 cite-don't-copy, 6 shared decisions, 7 out of scope, 8 executability, 9 size, 10 invariants/confidentiality). Cells not listed are PASS.

| Contract | Non-PASS cells |
|---|---|
| T1 | 3 PARTIAL (D11) |
| T2 | 3 PARTIAL (D18), 6 PARTIAL (D10) |
| T3 | 3 PARTIAL (D9), 6 PARTIAL (D10) |
| T5 | 6 PARTIAL (D1) |
| T9 | 3 PARTIAL (D16), 6 PARTIAL (D4) |
| T10 | 6 PARTIAL (D2, D3), 8 PARTIAL (D17) |
| T11 | 9 PARTIAL (size) |
| T13 | 4 PARTIAL (D15), 6 PARTIAL (D1) |
| T14 | 9 PARTIAL (size) |
| T17 | 8 FAIL (D7) |
| T20 | 4 PARTIAL (D15) |
| T22 | 3 PARTIAL (D14), 4 PARTIAL (D13), 9 PARTIAL (size) |
| T26 | 9 PARTIAL (size) |
| T27 | 8 PARTIAL (D8), 9 PARTIAL (size) |
| T28 | 6 PARTIAL (D4, D5, D6), 8 PARTIAL (D6) |
| T29 | 9 PARTIAL (size) |
| T30 | 8 PARTIAL (D12) |
| T34 | 6 PARTIAL (D2) |
| T36 | 6 PARTIAL (D3) |
| T4, T6–T8, T12, T15, T16, T18, T19, T21, T23–T25, T31–T33, T35 | all PASS |

**Defects**

1. **D1 — T5 and T13 both declare the run-outcome type.** T5 (deliverable 2, AC3, SD-028) declares the closed run-outcome set of REQ-ARCH-122. T13 (deliverable 1, AC1, SD-042) declares the same set as `run.terminal@1`, whose values are identical: completed, failed, cancelled, budget_exhausted, refused. Neither contract names the other, and T13's Load omits T5, so T6's declaration census would fail. **Fix:** make one owner. Either T13 consumes T5's type (add T5 to T13's Load and Out of scope), or T5 cedes it to T13. Record it in both Notes; the coordinator clarifies SD-028 versus SD-042.
2. **D2 — T10 and T34 both build exact decimal/money arithmetic and the unknown-propagating fold.** T10 AC1–AC2 (Value<T> fold, golden vectors) overlap T34 deliverables 1–2 and AC1–AC2. T34's Out of scope leaves only the declarations to T10. **Fix:** limit T10's ACs to type-level checks (dimension typing, unknown never serialised as 0). Give the arithmetic to T34 (SD-065), and have each contract name the other.
3. **D3 — The `BudgetMeter` seam has two owners.** T10 declares it (SD-033 includes BudgetMeter). T36 owns the "BudgetMeter API" (SD-066) but never says it implements T10's type. **Fix:** T36 deliverable 1 and Notes should say it implements T10's `BudgetMeter` seam from `contracts`, and that any API change goes through that declaration.
4. **D4 — T9 and T28 both claim the idempotency-key derivation and the class/mode vocabulary.** T9 (SD-032) exports the key derivation as a pure function and owns the class and mode types. T28 (SD-067, AC9 ADR) also claims "class and mode vocabulary … key derivation"; deliverable 4 cites "T9's pure derivation", but AC9 still records an ADR for it. **Fix:** in T28's Notes and AC9, limit SD-067's key part to the input and exclusion rule of REQ-RUN-320/-321, built over T9's function and types. No second derivation or class type.
5. **D5 — The attempt cap is built twice (boundary).** T28 deliverable 2 and AC4 (REQ-POS-803) enforce the cap from a durable count. T40 deliverable 3 and AC3 (REQ-RUN-341) count it over durable markers, and T39's Out of scope assigns "the attempt cap and crash_loop" to T40. Neither T28 nor T40 names the other. **Fix:** T28 owns the cap rule and the durable count; T40 owns settle-on-cap over the dispatch markers; each names the other.
6. **D6 — T28 reaches forward to a type T37 owns.** T28 deliverable 4 has the key "carried in the dispatch permit type", but `DispatchPermit` is SD-068, owned by T37 (sequence 38, later in the chain). **Fix:** drop that clause from T28; T37 carries the key in its permit.
7. **D7 — T17 AC6 cannot be met as written (FAIL).** AC6 runs the REQ-PLAT-401 coverage join (a spine row) over `requirement-map-proposals.md`. That file is the O1 copy: 2,328 rows, no REQ-ARCH-1500 to -1504, and no acceptance-hook or path column. It predates O3, O4r1, O5 and Amendment 1, so it cannot give live cells or the 953 C0 ids. **Fix:** run the join over the amended Appendix A table in the spec, and record in Notes that the machine-readable copy is stale. The spec's Appendix A also names this file as its machine-readable copy, so the coordinator should note that.
8. **D8 — T27's load and export branches have no named C0 operation.** For REQ-KRN-213, AC5 and AC11 require "flagged at load" and "rejected on export", relaying INJ-05e (a definition document loaded through documents-yaml) and HOST-05f ("the public definition export operation"). But T27's Out of scope excludes the loader (REQ-DX-112 is C1), and spec §4.3 says C0 has no definition-document loader. T26 AC10's INJ-01l (a definition document rewritten mid-run) rests on the same spec tension. Deliverable 5's "`documents` kit with its smallest adopter" is also unclear, since §4.3 gives `documents` no C0 core package. **Fix:** name the C0 load path and the export operation and their owners, or record the tension as a gap for the coordinator. State that the documents kit runs over `documents-yaml`.
9. **D9 — T3: REQ-ARCH-200 has no AC that tests it.** AC6 names it but tests only REQ-ARCH-201's clauses. Immutable origin bytes, qualified local references, scoped and keyed commitments, and the StorageConnection/StoreScope naming are untested. AC7 also omits REQ-ARCH-204's distinct conversation, auth session, connection and turn. **Fix:** add those cases.
10. **D10 — T2 and T3 each build a code-free validator.** T2 has one for untrusted schemas (deliverable 6, AC11, SD-154, REQ-DX-125). T3 has `Check` for bounded untrusted JSON (deliverable 2, AC4, REQ-PLAT-226). Neither says one uses the other. **Fix:** name a single engine and have each contract reference it.
11. **D11 (low) — T1 leaves three clauses untested.** AC6 has no refusal for an archive inside the release-age floor (REQ-PLAT-112). AC7 has no uncurated-npm-import case (REQ-PLAT-101). AC3 does not test lockfile resolution under the floor (REQ-PLAT-105). **Fix:** add the three cases.
12. **D12 (low) — T30 AC6 depends on a ticket its Load omits.** It verifies the hash chain after erasure "against T23's memory store", but the chain and `verify` are T24's (SD-059), which T30's Load does not list. **Fix:** add T24 and SD-059 to the Load list.
13. **D13 (low) — T22 AC9 drops a conditional gate.** It omits REQ-SEC-301's "G0 if its case is a gate case" branch, which T22's Out of scope states and T29 AC7 states for REQ-SEC-206. **Fix:** add the branch.
14. **D14 (low) — T22 AC2 requires a clause that may be superseded.** It requires REQ-POS-512's "replace built-ins by name" unconditionally, but the SR-11 record lets REQ-KRN-202 govern if a conflict is confirmed (AC11). **Fix:** make that clause conditional on AC11's finding.
15. **D15 (low) — Two of the nine exit rows appear among the leg closures.** T13 AC9 and T20 AC7 list REQ-ARCH-215 and -908 as leg closures without pointing to the unscorable-at-exit ACs (T13 AC10, T20 AC8). **Fix:** add "subject to AC10/AC8".
16. **D16 (low) — T9:** deliverable 4's holder-generation and release-proof fields (REQ-ARCH-209) have no AC.
17. **D17 (low) — T10:** AC4 and AC5 rely on T6's census and T8's gate, but the Load list's earlier tickets omit T6 and T8.
18. **D18 (low) — T2:** AC13 does not test REQ-DX-108's clause that each satellite peers on its core package.

**Size at risk:** T11 (1,280 lines), T29 (1,280), T22 (1,240), T27 (1,230), T26 (1,210), and T14 (1,150, flagged at the ceiling with a named fallback seam). Moderate: T2, T6, T19, T23, T24 (1,200 each) and T3 (1,190).

**Observations (not defects):**
- `req-index.csv` still gives REQ-PLAT-601 the role `impl`, although Amendment 1 moved it to the release group (NONE). T16 handles it correctly.
- At the binding 12-word threshold there are 0 copy hits. At 10 words, 29 deliverable lines in 18 contracts closely restate requirement-row text.

**Counts I re-derived**
- Requirement ids: 36 files, 314 stamped ids, equal to `req-index.csv` with 0 mismatches. There are 397 AC lines.
- Paths: 157 COMPOSED, 113 CI, 13 HOST (4 of them re-placed by Amendment 1) and 31 NONE.
- Roles: 264 impl (REQ-PLAT-601 included), 21 a-ac, 8 release, 8 later-slice, 7 review, 6 property.
- Amendment 1 revised 11 rows in this segment, and every one is reflected in its contract.
- Leg conditions: the segment has 28 recall-residual pairs, 24 leg-amendment entries (21 conditions and 3 bindings), and 2 of the nine exit rows (REQ-ARCH-215, REQ-ARCH-908). Every pair names its condition or binding, or carries an unscorable-at-exit AC. Only those two exit rows stay unscorable.
- Writer checks: I read W1's and W4's `check.py` in full (both only print), then ran them with `python3 -I -B` over all 36 files: 36 PASS each. The current file hashes match the writers' latest checked hashes.
- Confidentiality: no secret-shaped tokens, and only the generic wording appears. I ran no sweep, as the prompt forbids.

**Conduct:** read-only throughout. I used only Read, grep, in-memory `python3 -I -S -B -c`, `git show` of the 213f6c5 spec blob, and `git log`/`git status`. I wrote no files, used no network, launched no agents or web tools, and opened no `.env`, `local-only-docs/`, term list or transcript. The working tree is unchanged.

**Segment acceptable: NO.** The fixes are small and local: D1–D8 must be fixed (D7 is the FAIL); D9–D18 are minor.