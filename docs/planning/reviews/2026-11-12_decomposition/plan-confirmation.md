PLAN-CONFIRMATION
Tally: 7 items. 4 PASS (items 2, 4, 5, 7), 2 PARTIAL (items 1, 6), 1 FAIL (item 3). Plan acceptable: NO, but every remaining defect is a small mechanical edit.

Started 2026-11-11T21:18:26Z, ended 2026-11-11T21:31:28Z. HEAD is 213f6c5. All seven target hashes matched before I began, and the spec still hashes to 778aeb29…e972.

## Verdicts

**1. Revisions 1–12 applied or argued: PARTIAL.**
- **Revisions 1–12 are each applied or argued in plan.md's Revision 1 table.** The exceptions are the new defects under items 3 and 6 below.
- **I re-derived owner-before-consumer over every edge the maps name, not just the 43.** I parsed 169 map shared-decision rows and matched them to the plan's 191 decisions by their source text.
  - Edges naming a ticket key: 256 hold, 19 hold with the consumer simply not listed, and 2 fail. The 2 failures are exactly two of the three argued edges.
- **The three argued edges are sound:**
  - SBPL generator → MC-9: MC-9 provides the endpoint the profile admits.
  - CompiledAuthority → AUTH-13: MAP-AUTH SD-10's own "AUTH-13 (paths)" means AUTH-13 supplies paths.
  - R0–R9 → PLAT-2: MAP-PLAT D3 gives PLAT-2 the scanner, not the rules.
- **The six part-name edges I flagged in round 1 are fixed:** SD-128 and SD-138 into F-6b, AssemblyRecord to the model tickets, the instruction manifest to F-6, admission ids to F-5, and KindSpec shape to F-2.
- **Four part-name edges the maps name still invert.** All pre-date the revision; I missed them in round 1.
  - **SandboxProfile.** MAP-MC §4.4: "MC-4 needs SandboxProfile … acyclic only if these types land in contracts first". The type exists only in T49's CompiledAuthority, which lands after T46. MAP-MC R6's class-1 claim ("types land in T9 and T11") is not true of those tickets' scopes.
  - **revalidate** (MAP-AUTH SD-17, "RUN effects recovery"). T41 ("approvals re-validated") and the recovery tickets T39 and T40 come before T63. The decision row lists only T78 and T83 as consumers.
  - **The resume gate** (MAP-AUTH SD-24, "HAR kernel resume"). T78 resumes before T84 owns the gate, and the decision row lists only T107.
  - **C in the marker transaction** (MAP-AUTH SD-15, "RUN effects"). T37 comes before T58. This is low risk: the types are in contracts and RUN-8 already plans a folded marker.
- **Stale text:** plan.md's "Gaps" paragraph still says 34·62·36 and OQ-01–17; "G0 spine impact" still says "until OQ-02 is answered"; `gaps.md`'s MAP-MS G6 says "T93 holds every affected row", which is no longer true.

**2. Custody topology: PASS.**
- S4:314 says the broker "is a component of the egress part's sidecar process" and reads secrets "inside that process".
- S4:890 says the keystore is served by the custody process, "the same sidecar as the broker".
- REQ-SEC-418 makes it "a child process of the orchestrator at C0". REQ-SEC-400 says secrets are held "only by a separate broker process", and REQ-SEC-434 puts them in the custody process.
- T32 and T59 are scoped as modules of the one sidecar. The entry point is in T93, and `sdk`'s package-graph row may import both `keystore` and `egress`.

**3. New splits and moves: FAIL.** TK0, MC-4w and HAR-7b are clean, but the revision introduced three new inversions and one concentration:
- **MS-8 / MS-8b.** T93 owns three rows that need the definition data T94 creates, and T94 depends on T93:
  - REQ-DX-110: "provides default compositions as definition documents and run settings";
  - REQ-DX-330: the census of "every shipped reference definition and overlay";
  - REQ-KRN-231: the ablation overlays and the hand-built plan digest.
- **F-4b / F-6b.**
  - K1:706–721 puts `retry: RetryPolicy` inside ExecutionEnvelopePolicy, and `RetryPolicy.retryable: ModelErrorClass[]`. U1:593 keeps them together in contracts/run.
  - The plan puts ExecutionEnvelopePolicy in T10, ModelErrorClass in T12 and RetryPolicy in T13.
- **DX-147 → T51.** The row says "KernelDefinition carries the run's PlanBinding", but PlanBinding stays in T90's scope, which lands later, and no decision row covers it.
- **Concentration in T100 (LEG-0).** It is now at 1,200 lines and owns six decisions, including the ledger invariant checker and byte scan, the claim report and the SR-03 binding. It consumes 26 decisions. This is an overflow risk.
- **Inconsistent reading of §2.4 invariant 1.** OQ-05 A and OQ-06 B treat a pure function in `contracts` as needing the operator's reading of invariant 1. Yet the plan itself puts credential-pattern matching (SD-175, T3) and accounting normalization (SD-065, T34) into `contracts` without that ruling.

**4. GATE-LIVE-0 order: PASS.**
- T100 (model-free) comes first and owns SD-170, the pre-registered cases and case manifest. It lands before HUMAN-H2, -H7 and -H3.
- T101 (LV-01) runs next. T102–T105 each depend on T101.
- T106 (LV-11) and T107 (LV-08) run last, depending on T102–T105.
- GATE-G1 depends on T100–T107, and its ancestors are all 107 1a tickets.
- The share is 90 runs (9 + 5 + 23 + 20 + 33), about USD 4.18 expected and 27.00 at the ceilings.
- RERUN is assigned to GATE-LIVE-0 only; T121 says "no RERUN".
- HUMAN-H7 has no dependents, T120 does not wait on HUMAN-H2, and GATE-G2's ancestors exclude T120.

**5. Operator answers: PASS.**
- OQ-01, -02, -06, -07, -12, -15, -16 and -17 and HUMAN-H16 appear in the briefs and in `amendments.md`.
- A-02 to A-04 match the confirmed text verbatim. The derived counts in A-05 and A-06 are correct.
- No amendment is written yet: the spec hash and the hand-off are unchanged, and git shows no diff to either.
- Minor: `operator-answers.md` uses round-1 ticket ids. OQ-16's "when T2 runs" now means T4. A mapping note would prevent confusion.

**6. Remaining open questions: PARTIAL.**
- **Fair and ruling-checked:**
  - OQ-03, -09, -18, -19, -21 and -22.
  - OQ-05: consistent with OQ-06, and its option C states that the hold blocks exit.
  - OQ-04's withdrawal of option B under Q-64 and REQ-ARCH-1304: I verified both quotes.
- **OQ-04 option A** "adds a C0 design row" (a 954th id), yet the recommendation says "keeps round 1 at 953". It needs the same Q-64 check that withdrew option B, or rewording as an in-place amendment of REQ-POS-1306. Its latest position should be before T54 and T61, which build the mechanism.
- **OQ-08 C and OQ-10 A cite "OQ-02 B"**, an option the operator did not choose. They and OQ-11 B and OQ-13 B also omit that an unscorable cell holds the row and blocks exit unless a REQ-SCOPE-316 waiver exists.
- **Missing REQ-ARCH-1304 checks:** OQ-10 C moves custody-class clauses and OQ-14 A moves clauses to C1, neither checked against REQ-ARCH-1304.
- **OQ-20's ticket references are wrong:** REQ-RUN-210 is T33 (not T35) and REQ-KRN-305 is T35 (not T45). Its latest position should be before T33.

**7. Unchanged ground: PASS.**
- Coverage: 2,333 ids; 953 C0 ids once each across 108 tickets; 40 `deferred(spec)`; 1,043, 270 and 27 deferred to rounds 2–4; 0 bad. The role mix is unchanged.
- The DAG has 148 rows and 281 edges, all backward and acyclic.
- The closure is 99 + 8 = 107, exactly the tickets before GATE-G1. No 1b ticket owns a row with a GATE-LIVE-0 hook.
- Filenames, sequence and lexical order are correct.
- 24 tickets are at or above 1,200 lines; the maximum is 1,290 (T57).
- There are 16 HUMAN rows. HUMAN-H7 is triggered by T100, and H8–H16 by GATE-G2.
- The gate quotes are verbatim and in full against the spec text.
- The tail dependencies match the templates, and the `tail=full` line is byte-identical to the hand-off.

## Remaining revisions

1. Order T94 before T93, or move REQ-DX-110's definition clause, REQ-DX-330 and REQ-KRN-231 into T94. Update `gaps.md`'s MAP-MS G6 entry.
2. Put ExecutionEnvelopePolicy, RetryPolicy and ModelErrorClass in one contracts ticket at or after the model facts (T13, for example), and fix the consumer lists.
3. Give PlanBinding to a contracts ticket (T12) with a decision row, or split REQ-DX-147 so the PlanBinding clause stays in T90.
4. Put the SandboxProfile shape in contracts (T11) ahead of T46.
5. Add the revalidate seam as a type consumed by T39–T41.
6. Give T78 an injected resume-gate seam owned before it.
7. State the C-fold hook in T37.
8. Split T100: move the ledger invariant checker and byte scan to T72 or a separate ticket.
9. Resolve the invariant-1 inconsistency, either by folding T3's matching and T34's functions into OQ-05's ruling or by citing `package-graph.csv`'s "pure contract functions" in both places.
10. Correct OQ-04 A, OQ-08 C, OQ-10 A and C, OQ-11 B, OQ-13 B, OQ-14 A and OQ-20 as described in item 6.
11. Refresh the stale counts in plan.md.

## Conduct

- Read-only throughout: no file created, edited or deleted; no state-changing git command.
- Computation in memory only (`python3 -I -S -B` from stdin).
- I did not run `gen/checks.py`, which writes `checks.txt` and `closure.txt`.
- Never opened `.env`, `local-only-docs/`, any term list or any transcript. No network, agents or web tools.
- Beyond the plan files, I read DECISIONS Q-64 and Q-58, U1:584–610, K1:706–732 and A3:441–452.

## Overall

**Plan acceptable: NO.**
- The partition, coverage, closure, GATE-LIVE-0 order, topology, answers and tail are now sound.
- What remains: three inversions the revision introduced, four older part-name inversions, one overloaded ticket, and the open-question fixes above.
- All are mechanical re-owns, reorders and text fixes, with no re-cut. One more bounded revision and a re-check of these items should make the plan acceptable.