# Architecture convergence acceptance failure

Recorded: 2026-11-02T20:44:41Z. **Initial verdict: 5 PASS / 5 PARTIAL / 2 FAIL; repair unit required.**

The review was run by a fresh read-only Devin `subagent_general` reviewer, `e6c7d0c1`. The launcher's session record shows all 104 of its assistant nodes on `claude-opus-5-5-xhigh`, from 2026-11-02T20:25:24Z to 20:43:17Z.

X3 remains in progress and none of its proposed register rows has merged. The original return bytes, its 33 requirements (REQ-ARCH-900–932) and this verdict remain historical. Acceptance requires an independently reviewed, append-only repair (X3r1). Q-22 is not presented until that repair and the qualified parent are accepted.

**Reviewed target.** Primary `docs/design/X3_architecture_and_g2_readout.md`, SHA256 `bf10987d4f1d1b5ef3843bf6cd8c14e3ae3635ad9d0702d797ea9cb6a4091670`; manifest SHA256 `c05f9e15fe97c5320d0d07d10e7deae25b567459befb3cfe08661e40dd4743a0`. The coordinator verified all 62 manifest entries exact, and a gitignored snapshot is retained.

**Provenance**
- **Worker:** `d008e559`, 184 nodes, all `claude-opus-5-5-xhigh`.
- **Internal peer:** coordinator-mediated read-only peer `a8c2c506`, 100 nodes. Its pre-freeze tally was 0/9/1, with 11 major issues, and the worker dispositioned them before freeze. The peer pass is critique only.

**Coordinator confirmation**
- **Load-bearing FAIL.** The coordinator independently reread the frozen Q22-1 text and DECISIONS Q-42 (lines 377–383). Option B, "TypeScript only, no native helpers (Windows enforcement stays refused indefinitely)", contradicts Q-42's selected text, "full Windows enforcement is a C1 deliverable (REQ-SEC-111)". The *Fixed* line truncates Q-42 to its C0 clause. As a result, the note's load-bearing claim that the options "vary only unfixed boundaries" (F12 / FND-X3-010) is contradicted. The coordinator agrees with the repair recommendation.
- **Other defects.** The remaining PARTIAL defects (pending-clause residuals, contradiction-register completeness, ADR-register depth, hygiene, half-rulings, the question map) are within the same repair's scope.
- **Reviewer disclosure.** The reviewer reported creating one empty directory outside the repository (`mkdir -p /tmp/x3rev`). Nothing was written into it. It does not touch any program path and is left in place.

**Unchanged by this record.** No observation is satisfied. All execution, Linux workflow, paid, Q-22 and Q-23 gates stay as they were. Reviewer and peer inference will be recorded once, either at the qualified parent acceptance or in a final abandonment record; it is unmeasured, not zero.

## Independent review (verbatim final report)

# X3 independent acceptance review: frozen return

**Recommendation: repair unit required.** It is narrow. **Tally: 5 PASS / 5 PARTIAL / 2 FAIL.** Both FAILs have one cause: option B of decision Q22-1 contradicts the fixed operator ruling Q-42.

## 0. Identity and conduct

**All hashes match.**
- Binding prompt: `904a16c0…4fc0e`, 129 lines, read in full.
- Primary note: `bf10987d…1670`, 2,397,678 bytes, 2,339 lines.
- Manifest: `c05f9e15…3eac409f`.
- I recomputed all 62 manifest entries against the live paths and against `_coordinator/X3-frozen-20261102T202427Z/`: 0 differences. The snapshot holds 63 files, the extra one being the manifest itself.

**Conduct.**
- I ran no git command (no `git status`), no credential scan, no Docker, spike, network or install. I did not read `.env` or `local-only-docs/`.
- Every node script was my own inline, read-only parser.
- **One rule breach, please note:** early on I ran `mkdir -p /tmp/x3rev`. That created one empty directory outside the repo, which breaks "create nothing". Nothing was written into it, and I did not delete it because deleting is also prohibited.

## 1. Verdicts

### Nine groups

**G1 — Part map and package graph (§§2–3): PASS**
- **Standalone-required set:** the 13 parts are the 10 that `ownership-map.csv` marks standalone-required, plus budget, authority and hosting (A3-required, the G1-1 answer at DECISIONS:106). Q-20's parts are all included.
- **Standalone-adoption stories:** one per required part (note:190–202).
- **Kernel and reference agent:** optional compositions.
- **Keystore package:** shown as "recommended (Q22-7 option A), pending operator" at note:29, 49, 95 and REQ-ARCH-900, matching X1:477 and X1:640.
- **engine-adapters package:** justified by FND-R6-019 (CR-12), not merely by a logical part.
- **Tiers:** match meta-plan §5. Promotion tiers match I1:459/660 and FND-L7-008. The egress move to minimal C0 is recorded (ADR-26). C0 has 21 parts (count verified).
- **Minor:** note:29 and :42 put the C1 deadline waker in the `scheduler` package. R5:412 puts the C1 deadline service in the resident server composition and leaves its package boundary to X4. The change is recorded as an X3 change, but without reasoning against R5.

**G2 — Contracts, flows and ADR-06 (§4, §5.1): PASS**
- **Invariant:** ADR-06 (note:485) matches approval-contract:313, 315, 328, 340, 446, 462–473 and 487.
  - The invariant is kept separate from the storage choice (Q22-5).
  - Unsupported backends refuse (:467, note:361).
  - The R2 single-stream mechanism checks are quoted inside their scope (sheet:521–526).
- **Erasure order:** note:235 gives freeze (mirrored to the key store, D2, which checks it) → reject new work → quiesce with StopEvidence (blocked while unresolved) → destroy in D2 → receipt in the run store (D1) → cleanup. That matches X1:456 and the state diagram at X1:462–474.
- **Owner versus producers:** the authority row (note:223) separates semantic owner from producers, per :433–444.
- **Minor:**
  - The run row (note:221) names "ledger RunWriter" as semantic owner, while §5.1 (note:311) says the ledger "does not own event semantics".
  - The duty at approval-contract:338 (authenticated, atomic storage of the receiving-run `authority.grants.bound` header remains with X3/X4) is never explicitly bound.

**G3 — X3-owned parts (§5): PASS**
- **Recomputed from the formula at note:393:**
  - C0: 3 + 4·4 + 2·4 + 1 + 0 = **28**.
  - C1 parent: 28 + 3·4 = **40**.
  - C1 workflow wave: 3 + 32 + 4 + 1 = **40**.
  - Cap bounds: 28 × 16 KiB = 448 KiB and 40 × 16 KiB = 640 KiB.
  - Illustrative sizes: 28 × 404.6 B = 11,329 B (11.06 KiB) and 40 × 404.6 B = 16,184 B (15.80 KiB). The 404.6 B row size and the 2,577 B and 1,415 B figures match R2 sheet:257 and :357.
- **Hold consequences:** present (note:419, :632).
- **Design depth:** interfaces, events, Mermaid diagrams, failure and recovery, authority, resources and acceptance layers are present for all three parts.
- **Minor:** §5.2 has no standalone-adoption story. The Q22-5 C0 fallback (note:1517) addresses contention but not a composite crash-atomicity failure.

**G4 — ADR register (§6): PARTIAL**
- **Supported:**
  - Q-22-dependent ADRs (02, 04, 05, 06, 07, 09, 10, 29, plus 25's copy) read "recommended…, pending operator".
  - ADR-22 (note:517) matches I2 qualification items 1–5. Trigger (e) suspends at once and is never rollback evidence, exactly per I1:688–690, I1:754–762 and REQ-IMP-118 at I1:1036.
  - ADR-21 has a per-estimand table, including the case-level sign-flip from FND-E2-003.
  - Methods not admitted stay honestly open: the harm monitor (OBS-I1-002) and confirmatory statistics (OBS-X3-002).
- **Missing:** only 6 of 35 ADRs (01–05 and 33) give a refresh condition. Most ADRs (08, 11–24, 26–35) give no alternatives with sources and no evidence class. That contradicts §6's own claim that "Every ADR keeps its refresh conditions" (note:473).
- **Minor:** ADR-22 item 1 omits I2's "deadline" and its rule that a final approval cannot retroactively authorize canary exposure.

**G5 — Contradiction register (§7): PARTIAL**
- **Rulings sampled (11, all checked against sources):**
  - Correct:
    - CR-01 (X1 XR-16)
    - CR-03 (R4:271)
    - CR-04 (X1:456–474)
    - CR-06 (XR-02)
    - CR-10 (XR-10)
    - CR-13
    - CR-18, which keeps the literal requirement per L7:188 and is honestly routed
    - CR-22 (S6:507–516)
    - CR-36 (S4:471)
    - CR-41 (I1 §6.4)
  - CR-07 is correct against S4:1429 and U4:1020, but see the pre-fill point below.
- **Counts:** reproduced exactly: 41 rows = 22 X3 rulings / 17 resolved by ancestors / 1 open / 1 O1 erratum. Canonical X1 names are preserved, and affected contracts are named on the X3 rows.
- **Defects:**
  1. Note:548 claims the register lists "every cross-note conflict surfaced by the routed rows". Five cross-note rows are ruled only in their register rows: FND-W1-018, S4-024, U4-016, U1-007 and U1-015.
  2. **Silent narrowing.** FND-W1-018 (note:1894) says "optional hardened mode is not offered in spec 1". That narrows S6:861–871, which leaves an optional C2+ hardened mode for X4 to place after an L7 measurement. There is no CR row.
  3. CR-07 (note:558) states the custody-process MAC verify as ruled. That depends on the still-pending Q22-7b.
  4. Pointer and range errors:
     - CR-18 says "Open question 2", but the item is #6 (note:1638).
     - REQ-ARCH-907 and coverage row A1 (note:1653, :1610) say CR-01…CR-40 and omit CR-41.

**G6 — X2 walk dispositions (§8): PASS**
- **Gap records:** each of G-a to G-l (X2:145–704) gets a disposition that meets its recommendation or names an outstanding observation.
- **Qualifications:**
  - The S-h resource envelope is present (note:610).
  - The allowed-egress residual is stated (note:212).
  - The alias errata go to O1 (CR-40).
- **G-k:** "partly ruled". The harm-monitor method is explicitly not admitted and is routed to X4 (note:613).

**G7 — Nonfunctional targets and hypotheses (§§9–10): PASS**
- **Figures checked against the sheets:**
  - R2 sheet:257, 266, 271, 280 and 325/338 (629/3,875 µs; 1,438/4,091 µs; 54.9 / 7.7 ms; 14.6 / 20.5 ms).
  - L1 sheet:95, 98, 97, 133, 146 and 210–211 (22.8 / 25.7 / 41.2 ms; 23,858 rows/s; 0.524 ms; +0.768 ms).
  - S1 sheet:237 (+8.7–9.8, +9.7–10.4, +11.9–12.9 ms).
  - S2 sheet:135, 137 and 145 (323 / 97 / 181.5 ms).
  - Envelopes are stated, and nothing is generalized to the unbuilt product.
- **Unmeasured items are declared:** memory, the Linux sandbox, ledger scale and per-OS commit cost.
- **Every target has** units, statistic and hold consequence.
- **Hypotheses and theses:** the Q-3/6/8/9 verdicts are honest, and every thesis is marked supported, weakened or refuted.
- **Minor:** "~11–13 ms" at note:627 is loose. Seatbelt total time is 10.8–12.1 ms.

**G8 — Routed coverage (§12, §13, CSV blocks): PARTIAL**
- **Mechanical checks, against current register last rows (all pass):**
  - The at-dispatch JSON equals the current last rows (0 differences).
  - Findings: 495 = 11 new + 484 superseding. Claims are verbatim; unit and severity are equal; rationale, landing and evidence are exact prefixes; dispositions are unchanged (340 open, 155 defer).
  - Observations: 99 = 2 new + 97. Questions, readouts, required evidence and blocks are unchanged; status is open; X3 is removed as owner.
  - Owner tokens are only X4, X5, O1, O4, O5 and S1r1, all unaccepted.
  - Headers equal the registers. All 33 `sources.csv` sha256 pins match the current file bytes.
  - The owner and dependency-class counts reproduce §11.
- **Semantic sample:** 31 findings across 26 units and 18 observations, each against its owning note. Most rulings are correct. Defects:
  - **Q-22 pending clause:** it is on 100% of rows anchored to Q-22 ADRs, walks or sections. Residual gaps:
    - FND-X1-001 (note:2204) states one StoreProfile transaction domain without the clause.
    - FND-S4-023 (custody process) and OBS-S4-002 also lack it.
    - Every finding landing says "on the X3-selected bindings".
  - **Half-rulings in rows:**
    - FND-S2-015 omits part 2, the stale exec; it appears only in CR-13.
    - FND-I1-015 omits the operator-scope record.
  - **Label-only contributions:** OBS-W3-002 drops "X3 (contract oracle)", and OBS-L6-002 drops "X3 … copy transaction" without recording that the copy construction was re-routed to X4.
  - **Question map:** all 52 groups are covered, but row 51 (note:1336) compresses 12 groups into one blanket "answered (design)" that hides X4 partials. Example: preview and authenticator admission in U3 open question 3 and L6 open question 3.

**G9 — G2 readout (§15): FAIL**
- **The defect.** Q22-1 option B (note:1497), "TypeScript only, no native helpers (Windows enforcement stays refused indefinitely)", contradicts fixed ruling Q-42.
  - Q-42's selected text says "full Windows enforcement is a C1 deliverable (REQ-SEC-111)", and its consequence is "X4 places REQ-SEC-111 in C1" (DECISIONS:381–383).
  - Q-42's question records that enforcement needs a native helper.
  - The *Fixed* line truncates Q-42 to its C0 clause. The note's own ADR-02 lists the "Windows enforcement helper (C1, Q-42)".
  - This contradicts the load-bearing claims in F12 (note:1476) and FND-X3-010 (note:1736) that the options "vary only unfixed boundaries".
- **Everything else passes:**
  - Options are bounded and the recommendation is always A.
  - Conditions come before the question, evidence is dated, and the omissions, if-evidence-fails and downstream fields are present.
  - Nothing is pre-filled, and no accepted unit is named as a work-bearer.
  - **Q22-5:** option B correctly states that C's use receipt and once-consumption stay in the run store, plus a cross-store serialization primitive (:313, :328, :340). The removed option C is correctly listed as requiring a reopening of :483.
  - **Q22-6:** options are A, B (X1:454/458) and C. X4 is named as the owner who selects the construction, with O1 recording it, and the erasure consequences are stated.
- **Minor:**
  - Applicable fixed rulings go unlisted: Q-44/Q-46/Q-51 in Q22-8, Q-43/Q-51 in Q22-10 and Q-46 in Q22-2.
  - Q22-9 option C ("beyond spec 1") should state that it narrows Q-19's whole-vision scope.

### "Also required" items

**A1 — At least 20% of material findings: FAIL.** This is the same root cause as G9.
- I checked 12 of 23 (52%) against their sources: F1, F2, F3, F4, F6, F7, F10, F11 and F12, plus FND-X3-004, -010 and -011.
- F12 / FND-X3-010 is contradicted (Q22-1 option B). Meta-plan §9.2 routes a failed spot-check to a repair unit.
- F4 / FND-X3-004 overstates completeness (G5 defect 1). F8's "VERIFIED" should be PARTIALLY VERIFIED, since Linux enforcement from Node is unmeasured.
- The rest hold. F3's 444 rows have no byte column, F11's counts reproduce, and the F4 and F10 counts reproduce.

**A2 — The peer's 11 majors: PARTIAL.**
- Genuinely fixed: 1, 2, 3, 5, 6, 8, 9 and 10.
- Major 7 (harm monitor) is honestly routed to X4.
- Major 4 (pre-fill) is fixed with residuals: CR-07, FND-X1-001, FND-S4-023, OBS-S4-002.
- Major 11 (observation roles) is fixed for the 10 named rows; OBS-W3-002 and OBS-L6-002 remain labels.
- None was merely relabelled. The Q22-1 option B defect is new, not a peer residual.

**A3 — Evidence hygiene: PARTIAL.**
- **Passes:**
  - CSV headers and widths.
  - REQ ids 900–932 inside the allocation.
  - The local-measurement commands for F3, F10 and F11 are recorded.
  - Every "What I did not examine" item has a disposition.
  - Nothing is presented as executed.
  - Every unexecuted gate stays open: the 99 observations, the runner-only Linux completion (S1r1), OBS-S7-004, OBS-T3-002, Q-50 and Q-22. Q-23 is covered only implicitly, through O5.
- **Defects:**
  - **Stamps:**
    - F11's Retrieved stamp `20:24:00Z` (note:1468) is later than the freeze (`frozen_at` 20:23:50Z; last heartbeat 20:23:41Z), so it was not taken with `date -u` when written.
    - The F4 and F12 windows end at `19:36:10Z`, which appears in no log. F4's window also omits the post-peer L7 and I1 reads behind CR-18 and CR-41.
  - **Citations and traces:**
    - The citation `X2:145–704` (note:599) spans unread lines.
    - REQ-ARCH-930 traces to F2, which does not discuss the keystore.
  - **Cosmetic:** the open questions and the "What I did not examine" items are numbered out of order.

## 2. Read scope

- **Binding and rules:**
  - Binding prompt (full).
  - AGENTS (session rules), CONVENTIONS 1–300, the brief (full), dispatch-prompt 1–118.
  - Meta-plan 81–347 (§§4–9, including §7.3).
  - DECISIONS 1–125, 313–326 and 369–493.
  - The X1r5 and X2 acceptance reviews (full).
  - approval-contract 305–354 and 425–511.
- **Note:**
  - Prose 1–694 and 1279–1679 in full.
  - The §12 table at 695–706 and 1270–1278; all 581 of its rows were checked mechanically.
  - CSV blocks parsed in full, with about 70 rows extracted for reading.
- **Artifacts and WIP:**
  - Manifest, preservation-report, resource-log, sources, findings and observation CSVs.
  - Source-read index (mechanical range check: one finding).
  - routed-dispositions (all rows).
  - peer-report (full), peer-runtime, the progress.md tail, source-read-log stamps, obs-map, addressed-open-questions 218–321 plus headings.
  - The at-dispatch JSONs and the registers' last rows.
- **Owning sources:**
  - X1 424–478 and 594–666; ownership-map (40 rows); event-registry header and count.
  - R2 sheet 1–40, 245–364 and 500–543; R2 note 106–123.
  - L1 sheet 14–27 and 87–226; S1 sheet 214–273; S2 sheet 69–153.
  - K1 230–238 and 449–451; L5:403; L2:507; W3:352.
  - I1 459, 660, 684–700, 754–762 and 1036; the I2 qualification 1–17.
  - L7 186–189; H1 183–191; S6 507–516 and 861–871; S4 471 and 1429; U4:1020; K6 271–280.
  - U2 158–181; H2 194–202; W4 122–140; W2 281–300; R5 208–222 plus grep lines; I3 154–175; R4 grep lines (271, 334, 401–402, 444).
  - X2 gap lines 145 through 704; the ledger's unit-status rows.

## 3. Tally

**5 PASS / 5 PARTIAL / 2 FAIL.**
- **PASS:** G1, G2, G3, G6, G7.
- **PARTIAL:** G4, G5, G8, A2, A3.
- **FAIL:** G9, A1 (one root cause).

## 4. Overall recommendation

**Repair unit required.** Present Q-22 only after the repair is accepted: the frozen readout cannot be edited, and as it stands it offers an option that contradicts Q-42.

**The repair must fix:**
1. **Q22-1:** remove option B or relabel it "requires reopening Q-42; not asked here". Restate Q-42 in full in the *Fixed* line. Correct F12, FND-X3-010 and any text that repeats "options vary only unfixed boundaries".
2. **Sweep every Q22 option** against all fixed rulings. List the applicable ones (Q-43, Q-44, Q-46, Q-51 where they apply), and qualify Q22-9 option C against Q-19.
3. **Q-22 pending-clause residuals:** CR-07 and FND-S4-023 (Q22-7b), FND-X1-001 (Q22-5) and OBS-S4-002. Neutralize "X3-selected bindings".
4. **Contradiction register:** add or index FND-W1-018, S4-024, U4-016, U1-007 and U1-015. Record or align W1-018's narrowing of S6 §9. Fix the CR-18 pointer and change CR-01…CR-40 to CR-41.
5. **ADR register:** give each ADR its alternatives with sources, evidence class and refresh condition, or mark the ADR "carried" with a pointer to its owning note, and correct note:473.
6. **Hygiene:** the F11 and F4/F12 stamps, the `X2:145–704` citation, the REQ-ARCH-930 trace, and F8's status.
7. **Rows and question map:** complete the half-rulings (FND-S2-015, FND-I1-015). Give OBS-W3-002 and OBS-L6-002 their converged content or record the re-route. Split §13 row 51 into per-question rows with honest statuses.

**Can be recorded as qualifications if they are not fixed:**
- ADR-22 item 1 (deadline, no retroactive authorization).
- The §5.2 standalone-adoption story.
- The Q22-5 C0 fallback logic.
- The run-row semantic-owner wording.
- The approval-contract:338 header-storage binding.
- The scheduler package versus R5:412.

The repair confers no execution. All 99 observations, the runner-only Linux completion (S1r1), OBS-S7-004, OBS-T3-002, Q-50, Q-22 and Q-23 stay open.
