PLAN-REVIEW
Tally: 9 hunts. 1 PASS, 5 PARTIAL, 3 FAIL. Plan acceptable as frozen: NO.

Started 2026-11-11T20:21:43Z, ended 2026-11-11T20:47:24Z. HEAD is 213f6c5. The prompt SHA256 (fe895cd1…7a5a) and the spec, tickets.csv, req-index.csv and plan.md hashes all matched before I began. The working tree is exactly as it was at start (the coordinator's uncommitted init files only).

## Verdicts

**1. Fragmented decisions: FAIL.**
- **The consumer check passes because consumers were dropped.** I compared every map shared-decision table (140 rows) with `gen/sd_data.py`. At least 20 consumer edges that the maps name, across 16 decisions, are missing from the plan, and in each case the dropped consumer lands before the owner:
  - SD-008 and SD-013 (T1);
  - SD-043 (T2, T11, T12, T13);
  - SD-060 (T21);
  - SD-096 (T56), SD-097 (T55), SD-102 (T43);
  - SD-114 and SD-122 (T29);
  - SD-131 and SD-135 (T47); SD-138 (T47, T60); SD-139, SD-140 and SD-141 (T61);
  - SD-145 (T70).
  - At least 6 more are named by part rather than key: SD-128 and SD-138 (both needed by T40); SD-135 (model T41/T42); SD-136 (compose T19/T23); SD-144 (T23); SD-056 (F's generator T5, per XD-3).
  - For example, the `sd_data.py` row for MAP-HAR SD-12 lists consumers HAR-9, -20 and -10 only. The map also names HAR-1, HAR-2 and RUN budget.
- **Contracts conventions (MS-1 against F-1).**
  - T3 lands before T4, and the plan explicitly excludes T3 from the consumers of SD-148, SD-149 and SD-150 (`'!F-1'`).
  - Yet T3 owns `canonicalize`, which per REQ-DX-158 must *refuse* integers above 2^53−1 and non-finite numbers. That refusal needs the Refusal shape, which T4 owns.
  - T3 also owns the identity types and "namespacing" (SD-026), while T4 owns the identifier grammars (SD-155).
  - MAP-MS flag 1 offered two remedies (merge, or MS-1 first). Neither was applied.
- **`heniochos/outcome@1`.**
  - There is one owner (T5), which is good.
  - But T5's "not-scorable vocabulary" (SD-028) overlaps T81's "not-scorable reason domains" (SD-161, which is REQ-EVAL-103's closed vocabulary).
- **Credential-pattern set.**
  - MAP-MC SD-21 asks for one set, consumed by the redactor, compile, the manifest check, REQ-SEC-409 and the PLAT secret scan.
  - The plan has two unrelated sets: T2's build scan (SD-009) and T24's product set (SD-054).
  - The matching semantics (SD-102, T56) land after the earlier consumers T30, T43, T45 and T48.
  - T43 and T57 are dropped as consumers, although T57 owns REQ-SEC-409.
  - No ticket decides how a fake credential in the benchmark fixtures passes T2's scan.
- **UsageRecord and CostRecord.**
  - T8 owns the UsageRecord/CostRecord types, but `Value<T>` (needed for "unknown, never zero") is owned by T31, which lands later.
  - SD-083 says PriceRecord, PriceTable, CallEstimate and ModelCapabilities are "types in F-4", but T8's scope lists none of them.
  - T31 (a `budget` part) ships "pure functions the model package can use", yet `model` cannot import `budget` (package-graph). The package is never stated.
- **Guard semantics.**
  - T40 owns the guard rules (SD-076).
  - REQ-KRN-124's ExecutionGuard needs `onToolOutcome` (the CallOutcome and guard-counter mapping, T63) and typed terminal outcomes (SD-128, T47). Both land after T40.
  - REQ-KRN-116's counters are ledger-derived, but `budget` cannot import `ledger`.
- **Evidence-report format.**
  - The check-result record was re-owned from T1 to T14, so T2, T6, T7 and T11–T13 emit records in a format that does not exist yet.
  - RoundOneExit is split: T43 owns `platformsClaimed`, and the 1b ticket T115 owns the per-requirement statuses.
  - The requirement-to-cell join (SD-044) is consumed only by T115, so no 1a ticket produces the GATE-LIVE-0 per-requirement claim.
- **Custody and broker topology.** See item 8.

**2. Overflow risk: PARTIAL.** I sampled 31 tickets, including all 25 at or above 1,200 lines. No budget exceeds 1,290 lines, but these tickets absorbed rows or decisions their maps sized without them:
- **T7:** merges F-3 (~950 lines) and MS-2 (~1,000) into 1,200 lines with 19 rows, the most of any ticket.
- **T43:** 1,100 → 1,260 lines for 7 routed rows; 17 rows and 15 decisions consumed.
- **T88:** gains KRN-231 and POS-508 at the map's own 1,250 "ceiling", with 34 decisions consumed.
- **T9:** gains the label type and joins (SD-038) with no re-size.
- **T10:** gains HAR SD-1's types and DX-143.
- **T8:** has the PriceRecord-family types implied by SD-083.
- **T62:** kept at 1,200 despite MAP-HAR's explicit overflow warning and named split.
- **1b (re-plannable):** T112 merges MS-9 (~800) into LEG-9 at 1,100. T115 carries 7 legs' GATE-LIVE-1 halves (657 rows) plus the exit report in 900 lines.
- **Unmeasured reading load:** the 1,300-line split threshold is the plan's own (X4's ceiling is ~1,200), and no read working set was estimated. For example, T53 at 1,290 lines must read the 61 KB approval contract plus S7.

**3. Orphan seams: FAIL.**
- **Injection seam.** SD-173's consumers are only legs. No part ticket is told to expose a seam, in particular T55's resolver stub and upstream fault hop for INJ-05a and INJ-10f.
- **Ledger invariant checker and byte scan.** There is no shared-decision row. T94 owns a "ledger-checker call" and T101's scope also claims "ledger checker and byte scan". The invariant set behind LV-01's "0 violations" is defined nowhere.
- **Header-group append.** REQ-DX-147 ("the kernel writes R2's header group") sits in T85 at seq 86. T47 and every later run need a valid header from seq 48, because REQ-RUN-202 refuses any other first group.
- **Reconstructed model record.** `gaps.md` says KindSpec.owner enforcement is T18's ADR. SD-080 gives the same enforcement to T38.
- **Ledger-backed AccountingJournal.** Owned by T33 (passes); it should name the package.
- **New seams found:**
  - Binding the GATE-LIVE-0 HOST and CI cells (LV-08, LV-11 and the host cells of LV-03 and LV-05) to the GATE-LIVE-0 LV-01 run's build and stores (SR-03) is unowned. T95 and T96 run before T101.
  - The custody+broker sidecar entry point is unowned. `keystore` and `egress` cannot import each other, so it must be a composition.

**4. Coverage and scope: PARTIAL.**
- **Counts are exact** (re-derived below).
- **I read about 100 rows against their owner** (a structured sample of 61, plus targeted ones). Problems found:
  - REQ-SCOPE-307 belongs with the lease and fence (T22), not T25. Its fenced-writer, lease-heartbeat, intent and cancellation clauses are not T25's. The plan's "map defect #1" is itself a misreading: REQ-RUN-330 is the correct twin for the lease clause.
  - The SR-11 record "POS-1003 → OBS-315" supersedes "a recorded operator override", but the design row REQ-KRN-114 (T60) states that override.
  - REQ-PLAT-409 should be co-located with its H/K pairing fixture (MAP-MS SD-27).
- **Scope:** every brief deliverable is a C0 id, and nothing from §4.10 is scheduled. But T77's scope says "HTTP via egress", which is OQ-14's withdrawn option, and T54's says "standing-import semantics", which pre-empts OQ-09.

**5. Ordering and the pre-G0 closure: PARTIAL.**
- **Confirmed:**
  - The DAG is acyclic and every edge points backward.
  - The closure is 93 tickets plus 8 legs = 101, exactly the tickets before GATE-G1.
  - No ticket after GATE-G1 owns a row with a GATE-LIVE-0 hook, and no 1a ticket depends on 1b.
  - The fallback reading holds: 1a is the full closure (Q-65; REQ-ARCH-1201).
- **Defects:**
  - GATE-G1 depends only on T101. Its ancestors omit T95–T100, and with them T37, T68, T76, T78 and T79.
  - T95 and T96 precede the composed GATE-LIVE-0 runs whose build and stores they must use (SR-03; LV-08 is "over the gate's stores").
  - T101 owns the GATE-LIVE-0 case pre-registration and case manifest (SD-172), yet the paid legs T97–T100 run before it. Some use LV-01 cases: LV-03 runs inside an LV-01 session and must include REQ-SEC-238's case.
  - The hidden ordering inversions of item 1.

**6. Over-factoring: PASS.** Every adjacent small pair (T25/T34, T66/T67, T83/T84, T93/T95, T95/T96, T105/T106) would merge to more than about 1,600 lines.

**7. Markers and tail: PARTIAL.**
- **Passes:**
  - The 15 HUMAN rows match hand-off §6 and §7.5, each with owner, trigger and withheld claims.
  - Every gate line number is correct.
  - No gate is pre-answered.
  - The tail rows and their dependencies match `templates/tail/`, and the `tail=full` line is byte-identical to the hand-off.
- **Defects:**
  - **Gate quotes are elided:** REQ-ARCH-1502 is not quoted in full, and clause (2) loses "if LV-12 does not pass within Q-58's three jobs". REQ-ARCH-1300 and LV-04's hold suffix are also cut.
  - **HUMAN-H7 ("as it arises") is a hard dependency** of T97–T101, T110, T111 and T114.
  - **T114 depends on HUMAN-H2** (the model-key spend limit), though its runner jobs are model-free.
  - **Exit is coupled to the Linux and Windows legs:** GATE-G2 reaches HUMAN-H5 and -H6 through T115 → T114, although LV-12 and LV-14 never block exit (REQ-ARCH-1502 (2)).

**8. Gap classification: FAIL.**
- **Custody topology (MAP-MC G1, MAP-AUTH R9) as class 2 is wrong.**
  - The adopted contract S4:314 and :890 says the custody process is "the same sidecar as the broker".
  - REQ-SEC-400 says secrets are held "only by a separate broker process", and REQ-SEC-434 says they live "in the custody process". Two children would break that "only".
  - Yet the basis given is "the graph holds either way", and T29 and T55 are both written as separate child processes.
- **MAP-RUN G-4:** the reading of ARCH-220's TTL as the approval deadline defines the row's meaning. It needs R5:210–228 as its basis, or an operator question. G-5, the same kind of reading, did become OQ-12.
- **MAP-AUTH G3:** "which component reads policy files" is unaddressed, and parts are forbidden to read files (SD-150).
- **MAP-MC R4 as class 1 does not settle the exit status.** REQ-OBS-302 (a GATE-LIVE-0 spine row) and KRN-333 (a GATE-LIVE-1 spine row) have unobservable reasoning clauses.
- **MAP-LEGS 7 (Windows engine start) as class 1 is not settled** by Q-58 or Q-66.
- **Inconsistent treatment of C0-slice readings:** OQ-15 makes them class 3, but MAP-MS R5 and MAP-AUTH R13 stay class 2.
- **Open-question fairness:**
  - OQ-04's recommended option B moves a C0 row without checking Q-64 or REQ-ARCH-1304.
  - OQ-17's recommended option B re-homes a C0 CI row to the release gate without checking REQ-ARCH-1502 (1) and (3) or REQ-SCOPE-316.
  - OQ-05 C omits that a hold blocks exit.
  - OQ-06 B's withdrawal ignores `package-graph.csv`'s "pure contract functions".
  - OQ-07's latest position should be before T5, not T11.

**9. Leg tickets: PARTIAL.**
- **Passes:** paid legs are `operator-gated` and depend on HUMAN rows; the injections are named; all 150 residual pairs are recorded as unscorable, never passed.
- **Injections are not split by gate:**
  - T98 lists CELL-02a–d at GATE-LIVE-0, but CELL-02a is GATE-LIVE-1 only and CELL-02c is unfunded at GATE-LIVE-0 (OQ-01).
  - T100 lists CELL-10a–c.
- **Rows are given as counts, not ids.**
- **The re-run allowance is ambiguous:** the 84-run RERUN allowance ("once at one gate") is claimed by both the GATE-LIVE-0 legs and T115.

## Revisions

1. **Restore every dropped consumer edge** from the maps, then resolve each resulting inversion:
   - SD-128 and SD-138 into contracts (T10), consumed by T40, T47 and T60;
   - SD-148, SD-149, SD-150 and SD-155 ahead of T3 (move the scaffold into T4, or the shapes into T3);
   - SD-131, -135, -139, -140 and -141 owned or typed before T47/T61; SD-145 before T70;
   - the MC-5 ↔ MC-10 cycle broken by moving PlacementCredentials and the spawn-env types into T8;
   - SD-056's KindSpec shape before T5's generator; SD-060 before T21.
2. **Accounting:** T8 owns `Value<T>` and the PriceRecord-family types. State the package of T31's functions (contracts). Fix the texts of SD-033, SD-066 and SD-083, and add T41 and T42 as consumers.
3. **One credential-pattern owner** for data and semantics, earlier than all consumers: T2, T30, T43, T45, T48, T56 and T57. It must fix the fixture convention for fake credentials.
4. **Evidence:**
   - put the check-result record back in T1, or order it before T2;
   - put the RoundOneExit statuses and `platformsClaimed` in T14;
   - make T94 or T101 own the GATE-LIVE-0 claim report (consuming SD-044) and the SR-03 binding.
5. **Custody topology:**
   - reclassify it as class 1 (one sidecar, per S4:314, S4:890 and REQ-SEC-400/-418/-434), or make it an operator question;
   - rescope T29 and T55 as components of one sidecar;
   - give the sidecar entry point to T88, or ask, as OQ-05 does.
6. **GATE-LIVE-0 order:**
   - move SD-172 and the case pre-registration to T94;
   - run T101 before the binding-dependent work, and T95 and T96 after the composed GATE-LIVE-0 runs;
   - make GATE-G1 depend on T95–T101.
7. **Leg markers and dependencies:**
   - drop HUMAN-H7 from the `depends_on` columns; drop HUMAN-H2 from T114;
   - decouple T115 from T114;
   - split injection lists per gate; list rows by id; assign the RERUN allowance to one gate.
8. **Seams:**
   - move REQ-DX-147 to T47;
   - give KindSpec.owner enforcement one owner (T18), consumed by T38;
   - make the ledger invariant checker a shared-decision row with one owner and remove it from T101's scope;
   - add injection-seam obligations to T25, T41, T43/T57 and T55.
9. **Splits:**
   - T7 (graph rules versus the testkit scaffold, S0 and language policy) and T43 (the workspace manifest);
   - apply T62's named split and T88's named seam; re-size T9 and T10;
   - record T112 and T115 as split candidates for the 1b extend round.
10. **Assignments and records:**
    - move REQ-SCOPE-307 to T22 and withdraw map-defect #1;
    - correct the POS-1003 SR-11 record (REQ-KRN-114 does state the override);
    - co-locate REQ-PLAT-409 with its fixture;
    - reword T77 and T54 to name OQ-14 and OQ-09 as pending.
11. **Gaps and questions:**
    - reclassify MAP-RUN G-4, MAP-MC R4 (and fold REQ-OBS-302 into GATE-G1's claim count), MAP-AUTH G3 and MAP-LEGS 7;
    - add the missing ruling checks to OQ-04, OQ-17, OQ-05 and OQ-06;
    - move OQ-07's latest position to before T5.
12. **Markers:**
    - quote REQ-ARCH-1300 and REQ-ARCH-1502 in full;
    - give HUMAN-H7 and HUMAN-H8 to -H15 triggers that meet BM-TICKET-05.

## Counts I re-derived

- **Appendix A:** 2,333 rows (C0 953, C1 1,043, C2 270, C3 27, spec 40). `appendixA-rows.txt` is identical to it.
- **req-index:** 2,333 distinct ids, 0 missing, 0 extra, 0 reserved-block ids.
  - The 953 C0 ids map once each to 102 tickets. Thirteen leg tickets own none (T94–T101, T109–T111, T113, T114); T112 owns 2 and T115 owns 1.
  - 40 are `deferred(spec)` and 1,043, 270 and 27 are `deferred(round-2/3/4)`, with 0 mismatches.
  - Roles: impl 783, a-ac 111 (3 of them NONE rows), release 21, later-slice 15, review 13, property 10.
- **Maps:** the map assignment CSVs hold 953 rows, equal to the plan's union file.
- **Chain:**
  - 141 rows: 101 tickets (1a), 14 skeletons (1b), 15 HUMAN, 2 GATE and 9 tail.
  - The DAG has 278 edges, 0 forward or unknown, and a Kahn order visits all 141.
- **Closure:** 101 tickets (93 + 8 legs), with HUMAN-H1, -H2, -H3 and -H7 as ancestors. GATE-G1's own ancestors are 90 tickets. GATE-G2 has all 115.
- **GATE-LIVE-0 rows:** the rows observed at GATE-LIVE-0 sum to 597, matching the spec's proxy.
- **Size:** 25 tickets are at or above 1,200 lines; the maximum is 1,290 (T53).

## Conduct

- Read-only throughout:
  - no file written (including `/tmp`);
  - no state-changing git command;
  - all computation in memory (`python3 -I -S -B` reading from stdin; `sd_data.py` and `plan_data.py` read as data, not executed).
- No generator was run, and I did not run `checks.py`; every figure above is my own re-derivation.
- Never opened `.env`, `local-only-docs/`, any term list or any transcript.
- No network, agents, web or browser tools.
- Beyond the prompt's inputs I read: `live-legs.csv`, the `leg-corrections.csv` lines, `package-graph.csv` rows, and source lines in S4, R5 and X1.

## Overall

**Plan acceptable as frozen: NO.**
- **Sound:** coverage, closure membership, the fallback decision, the HUMAN set and the tail.
- **The defects:** fragmented ownership hidden by dropped consumer edges, the custody topology, the GATE-LIVE-0 leg order and binding, and several orphan seams.
- **Fix size:** these are fixable by a bounded revision (re-owning, re-ordering, two or three splits, and brief and open-question edits). The 115-ticket partition does not need re-cutting.