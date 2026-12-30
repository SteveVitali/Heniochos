REVISION-READY T105-split

**Where it is:** `<repository>/docs/planning/work/BUILD/inserts/T105-split/rev-3/`. `draft-1/` and `rev-2/` are untouched (rev-2's `notes.md` still hashes d72bb00d…).

**rev-3 files (SHA256):**
- FIX-L10a/109c_FIX-L10a__lease-ceiling-exit.md 66bff68111152088ca614cd9629fb3636e02ca5635f088aa973277b54aa4aafd
- FIX-L10a/ledger-lines.md 643be5a33b6d9e118d0a2261b27ae4a81c38a75c05e0862b5019d59509975404
- FIX-L10b/109e_FIX-L10b__production-run-controls.md a49c611501fc0fbbc58f3714a539ef5830e74c859da6100ecfd2a72d779decae
- FIX-L10b/ledger-lines.md e313666d7e55da53497b50f5f563c2cf142c5b8273b64b0889cb0d518ff7d040
- T105/scope.md 228884d4a7133b0fe55742468f9410d45d0310442cc047d431d56c862606df3c
- T105a/109a_T105a__cancels-and-effects.md 003d9788fa9eef214b34df6704a7c998ed3a0c4eef35f7bb6767a3c630fadf33; T105a/ledger-lines.md ff764406484f8962af5714f73bd00752a0c675386acad4520e939c4dc728f30d
- T105b/109b_T105b__guard-job.md 5e98f886fe4b0f5c6fd1b0f177bd0fad64dcf22fc62e563249d3c38b3986aadf; T105b/ledger-lines.md b8b55f3d693fefc71a58895e3e44ea135d0d1124f6034ec07440bfa4ae20854a
- T105c/109c_T105c__cost-and-token-riders.md dc3cb5febf1e15ceef7dd430d7615b3369970e1caa7b3b1ff3d397815d0241ab; T105c/ledger-lines.md 9c285f0cbf00ff4f920a02acbe5813e659718bbbebcc0a4fd2b9c853da1fa1d9
- T105d/109d_T105d__cell-10b-restart.md 14ed1f94d6d9f7a363db980f333894ce950cf991654b55bf2924b622857424ad; T105d/ledger-lines.md e5e1607d12d51f44d999f57233f63693dfa038dbbf41232041dbe15ecccc1f3f
- T105e/109e_T105e__packed-bin-and-inj-10i.md 9e63a794b7e700115b134ca69268c854cdb14cdabae4e6adfe3b5e0834d1ef75; T105e/ledger-lines.md b25d237e87f5f54bfa01d3cf5287d75bccc9b0d7f6739f53b18b21bca49ba40d
- T105f/109f_T105f__host-cells-seeds-and-records.md 1de33cf9ed290682d9057ca1cb521e4c0b2ea5582d54f15ffb32e34dc9b35e6b; T105f/ledger-lines.md 06480e1bbe559fd0680df6104330ed22f881ec0a2def7ff1fb65dfd27016f776
- T105g/109g_T105g__rows-and-predicates.md 140a0b437ab48f680cbf17f610e691321dbbd819f0a0984a76aeee120eb1db46; T105g/ledger-lines.md 2dc18ce2f5b7a273d54e9fa969387af0e4097f06c956cbafad390dcc36fd71ca
- T105h/109h_T105h__evidence-and-pre-flight.md b2e144833b74f9e8a748e52ee7fb81e5dd3c2bd2919f325eee2826b8fe858d13; T105h/ledger-lines.md 80ea796024af9918eef49ae6d8d5e88a37a5908f084a9f83d01076f96af8574a
- T105i/109i_T105i__g0-paid-runs.md 6219ac7060a1a2247bf73118709edcc69cc7c8c7b48e4e13ed5249b3f3af6c93; T105i/ledger-lines.md 57d4552fc8ea27e4adf882ca142bff219b0156c636de9e7760e45440938fdef5
- notes.md 4efebccd539447e9969bb5ed5ce252497eafea8e2768a45bfdc82b6c075bd01a (§ 12 lists every change)

**Changes by ruling 2 point:**
- **Point 1:** T105's P3, P8, deliverable 5 (`lv10Spend`, five reads) and AC5; T105a's deliverable 1, `conserved` and AC1; T105e's `bin` spend (r1's SIGINT at its bound, r2 and r3 by the resume's release); T105i's item 5 and item 7; T105f's INJ-10e spend. Review A's replacements 1, 15 and 17 already carried the records; rev-3 adds the order and the "never unknown" reading.
- **Point 2:** T105's P1 now reads INJ-10j's path. Its return carries that reading beside Q1, with nothing asked before the evidence. T105c's Pc3 re-reads it under the operator's answer, (i), (ii) or (iii), across its Goal, AC2 and lines; T105g carries the REQ-SCOPE-311 reading.
- **Point 3:** the lease-exit fix is rewritten to `budget` only: `renewLease` records the short key, `afterResponse` answers `exhausted`, and the kernel already keeps the guard's verdict. Fixes are named `FIX.<N>` (the lease-exit fix) and `FIX.<M>` (the production-run fix) in every row and line. Text committed before a fix's insert names it descriptively. The kit file names stay as they are.
- **Point 4:** the production-run fix gets `runs.prices` and `runs.envelope` and a new deliverable 6, the definitions route through `configuredStart` with the table's digest beside the plan. T105i's envelope stop reads that route.
- **Point 5:** C4 kept as drafted. C6 option (a) is fixed in T105g. C11's 3.3 clause is added to T105e, T105h and T105i, after review B's destinations. C15 was already in place. C10's `:349` is corrected in the notes.
- **Point 6:**
  - T105e: the eval K = 2 mapping goes in its re-anchor list.
  - T105f: INJ-10e's calls run before the token job's `ended` record.
  - T105's scope: P7 reads a holding and an answering form, and P9 gains its three reads.
  - The USD 200 check found none left.

**Re-priced (raw / ×3.4 / ×2.9; stop-past; cut, and the price after it):**

| Part | Raw | ×3.4 | ×2.9 | Stop past | Cut → to | After cut |
|---|---|---|---|---|---|---|
| T105 | 504 | 1,714 | 1,462 | 1,275 | spend reading (272) → T105a | 1,442 |
| T105a | 440 | 1,496 | 1,276 | 900 | INJ-10q (170) → T105c | 1,326 |
| T105b | 418 | 1,421 | 1,212 | 980 | INJ-10m (153) → T105c | 1,268 |
| FIX.<N> | 120 | 408 | 348 | 350 | none | — |
| T105c | 435 | 1,479 | 1,262 | 1,120 | INJ-10d (170) → T105f | 1,309 |
| T105d | 390 | 1,326 | 1,131 | 950 | none | — |
| FIX.<M> | 210 | 714 | 609 | 350 | none | — |
| T105e | 490 | 1,666 | 1,421 | 1,050 | resume cases (170) → T105h or T105i | 1,496 |
| T105f | 460 | 1,564 | 1,334 | 850 | INJ-10e fixture (136) → T105h | 1,428 |
| T105g | 510 | 1,734 | 1,479 | 800 | general-pass entries (153) → T105h | 1,581 |
| T105h | 520 | 1,768 | 1,508 | 1,100 | pre-flight (340) → T105i | 1,428 |
| T105i | 380 | 1,292 | 1,102 | 1,300 | never cut | — |

**Chained cuts:**
- T105's cut: T105a 1,768, so its own cut goes too (1,598); T105c 1,649.
- T105a's and T105b's: T105c 1,802 → 1,632 with its own cut; T105f 1,734.
- T105f's or T105g's: T105h 1,564 or 1,581 (1,717 with both); T105i 1,632.
- T105e's with T105h's: T105h 1,598, or 1,734 with T105f's, or 1,751 with T105g's.
- All four: T105i 1,802 at 3.4 (about 1,590 at 3.0). Past 3.3, T105e's cut is left untaken.

**Validator:** run once on a fresh archive of 11f59a87, with the fixes placed as FIX.19 and FIX.20. Exit 0, 0 violations, 148 warnings: the 147 accepted lines exactly, plus the expected `nextTicket` ledger line.

**PHASE LOG bytes (with placeholders / filled):**

| Line | Raw | Filled |
|---|---|---|
| divided | 1,062 | 1,097 |
| T105a | 1,294 | 1,317 |
| T105b | 1,279 | 1,302 |
| FIX.<N> | 1,292 | 1,312 |
| T105c | 1,243 | 1,278 |
| T105d | 1,207 | 1,232 |
| FIX.<M> | 1,267 | 1,289 |
| T105e | 1,310 | 1,402 |
| T105f | 1,278 | 1,303 |
| T105g | 1,212 | 1,237 |
| T105h | 1,194 | 1,238 |
| T105i | 1,316 | 1,389 |

**Could not carry out as written:** ruling 2's "about 470 raw" for the production-run fix. 714 at 3.4 is 210 raw, so I priced it at 210.

**Points for the coordinator:**
- T105 (1,714), T105g (1,734), T105h (1,768) and T105e (1,666) sit near the 1,750 budget.
- Pc3's answer (iii) needs a job with a `tool_calls` ceiling, which no LV-10 job sets. It would be ruled, and re-priced, at T105c's insert.
- The kit files still carry their working names. Rename them if the insert tooling needs the committed `FIX.<N>` / `FIX.<M>` names.

No host path in any file. The scratch directory is deleted (`test ! -e` passed).

harness: claude-code/claude-opus-5-5/xhigh
