# Architecture-gate readout repair and qualified architecture convergence: independent acceptance review

Recorded: 2026-11-02T22:31:41Z.

**Verdict: 5 PASS / 4 PARTIAL / 0 FAIL — accept X3r1, then X3 qualified by X3r1, with recorded qualifications; no further repair.** The corrected readout (X3r1 §4) is fit to present as Q-22 under the reviewer's presentation conditions (§6 of the report below). The coordinator applies those conditions in the presentation.

The review was run by a fresh read-only Devin `subagent_general` reviewer, `48ea9c9b`. The launcher's session record shows all 117 of its assistant nodes on `claude-opus-5-5-xhigh`, from 2026-11-02T22:09:03Z to 22:30:37Z.

**Reviewed targets**

| Note | Primary SHA256 | Manifest SHA256 | Own files |
|---|---|---|---|
| Repair `docs/design/X3r1_readout_repair.md` | `4bf45265b9608b31a241e798de3db4784fb224573235438740ba912777d37b08` | `89261c8ed38c2d7ff8862158411b6121035b7f4b8e822c74656bb93daa23211f` | 51 |
| Frozen parent `docs/design/X3_architecture_and_g2_readout.md` | `bf10987d4f1d1b5ef3843bf6cd8c14e3ae3635ad9d0702d797ea9cb6a4091670` | `c05f9e15fe97c5320d0d07d10e7deae25b567459befb3cfe08661e40dd4743a0` | 62 |

Both the coordinator and the reviewer verified every file in both manifests exact.

**History retained**
- **Parent's initial independent verdict: 5 PASS / 5 PARTIAL / 2 FAIL.** See [the failure record](2026-11-02_X3_acceptance_readout_failure.md).
- **Abbreviated hash in that record.** Its verbatim reviewer section abbreviates the parent manifest hash as "…3eac409f". That is a transcription slip; the correct value ends "…dd4743a0".
- **Internal peers (critique only, not acceptance):**
  - parent peer `a8c2c506`: 11 major;
  - repair peer `27f0b869`: 3 major, 14 minor, 4 suggestions, all dispositioned.
- **Coordinator direction in the repair's phase 2.** Q-19 fixes a full-vision tiered spec, not the catalogue's contents or tiers. The repair therefore reinstated with disclosure the two parent options it had over-withdrawn. The reviewer independently agreed on the merits.

**Recorded qualifications** (register row FND-X3r1-010, plus one coordinator qualification row on FND-X3-001 appended after the parent merge; the frozen notes are not edited):
1. **Residual scan scope.** The scan skipped the 13 new parent rows. FND-X3-001's shared engine-adapters identity is therefore qualified as recommended (Q22-3 option A or D) and pending the operator.
2. **Rows covered only by the general interpretation finding FND-X3r1-003:**
   - the T2 viewer rows;
   - the local-fleet clause appended to OBS-W3-002;
   - ADR-23;
   - the OBS-X3-002 readout field;
   - the policy-engine rows of the authority design.
3. **Q22-4 option D's scope.** It drops the accepted local viewer design and U3's trace views, and the Q22-8 C viewer clause lapses with it.
4. **The Q22-8 egress-to-C1 exclusion** is a not-offered X3 design choice, not a ruling.
5. **The Q22-3 B withdrawal** rests on the full G1-2 text and is contestable.
6. **The Q22-9 C row-32 scope** needs clarifying.
7. **Cross-item interactions** need stating.
8. **Two sweep cells** need correcting.
9. **Minor hygiene,** including the disclosed temporary-file write.

**Not changed by this record**
- No observation is satisfied.
- The runner-only Linux completion remains idle without operator approval of its inventory workflow.
- Every execution, paid, Q-22 and Q-23 gate stays open.
- Unit paid execution is 0. Worker, peer and reviewer inference is unmeasured, not zero.

## Independent review (verbatim final report)

# X3r1 acceptance review: frozen repair and qualified parent X3

**Recommendation: accept both, with recorded qualifications.** Accept X3r1 first, then X3 qualified by X3r1. No further repair unit is needed.

**Tally: 5 PASS / 4 PARTIAL / 0 FAIL.**

- No offered option contradicts a fixed ruling as worded.
- Nothing is pre-filled, and no accepted unit is named to do work.
- The parent is byte-identical, and every gate stays open.
- The four partials come from gaps in disclosure and completeness, not from contradictions. Two of them affect the exact wording the operator will see, so the corrected §4 is fit to present as Q-22 only with the wording conditions in §6 below.

## 0. Identity and conduct

**Hashes all match.**
- Binding prompt: `93df48b2…072c3d`, read in full (110 lines).
- Primary note: `4bf45265…7b08`, 170,220 bytes, 1,309 lines, read in full.
- X3r1 manifest: `89261c8e…211f`. All 51 files recomputed exact against both the live paths and `_coordinator/X3r1-frozen-20261102T220817Z/`; the snapshot's copy of the manifest is identical.
- Parent note: `bf10987d…1670`. Parent manifest: `c05f9e15…dd4743a0`. All 62 entries recomputed exact.
- The failure record's "…3eac409f" is a transcription slip. The same string appears in the X1r5 reviewer's agent id; it is not a discrepancy in the target.

**Conduct.**
- I ran no git command, and I created, edited or deleted nothing, including under /tmp.
- I ran no Docker, spike, install, network call or credential scan. I did not read `.env` or `local-only-docs/`.
- Every script was an inline, read-only `node -e` parser. Before running `csvcheck.mjs`, `landcheck.mjs` and `csv.mjs`, I grepped them and confirmed they contain no write calls; `csv.mjs` imports only `readFileSync`. I also re-ran the parent's F11 command, which is read-only.
- I cannot see my own runtime model; the coordinator verifies it from the launcher record.

## 1. Verdicts

**G1 — Failure-record coverage: PASS.** Checked against failure record lines 235–250.

1. **Q22-1.** Option B is withdrawn as "requires reopening Q-42; not asked here" (X3r1:255). Q-42 is restated in full in the Q22-1 and Q22-8 *Fixed* lines (X3r1:239, 518), matching DECISIONS:380–383. I grepped all six parent "unfixed" claims:
   - X3:1476 → P3
   - X3:1488 and 1532 → P2
   - X3:1559 → P4
   - X3:1611 → P5
   - FND-X3-010 (X3:1736) → its qualification row
2. **Sweep.** Done (§3), including Q-43/Q-44/Q-46/Q-51 where they apply (X3r1:177–188). Q22-9 C is qualified and offered (X3r1:589).
3. **Pending-clause residuals.** CR-07 is handled by P10. FND-S4-023, FND-X1-001 and OBS-S4-002 have qualification rows. "X3-selected bindings" is neutralized by the interpretation finding FND-X3r1-003, and the choice is explained (X3r1:689–702).
4. **Contradiction register.**
   - CR-42…CR-47 added.
   - W1-018 aligned with S6 §9.
   - CR-18 → open question 6; I verified X3:1638 and that open question 2 at X3:1637 does not mention it.
   - CR range corrected (REQ-ARCH-1000), and the completeness claim qualified (P9).
5. **ADR register.** All 35 ADRs covered (§7), and X3:473 is superseded (P14).
6. **Hygiene.** H1–H6 (X3r1:780–785). I verified the parent logs: 20:24:00Z and 19:36:10Z appear in no log; 19:36:06Z, 20:08:08Z–20:12:00Z and 20:23:41Z are present; `frozen_at` is 20:23:50Z. I re-ran F11 and got D-GEN 22, D-PAID 33, D-LINUX 4, D-LINUX-HOST 4.
7. **Rows and question map.**
   - FND-S2-015 and FND-I1-015 are completed. The S6:850 rule 2 citation is verified.
   - OBS-W3-002 and OBS-L6-002 have content stated or re-routed.
   - Row 51 is split into 35 rows. I counted 35 questions across 12 groups in `addressed-open-questions.md:222–321`.
   - The reviewer's example is handled honestly: U3·3 is partial and L6·3 is not answered.
- **Six optional items:** all carried (§10). The ADR-22 restatement matches I2 qualification line 9 exactly; R5:412 and approval-contract:338/342 match too.

**G2 — Corrected G2 readout (§4): PARTIAL.**

What passes:
- Every *Fixed* line contains every ruling the CSV marks applicable (my own substring check, all 10 items).
- Q-42 is restated in full. Conditions come before the question in Q22-1, 3, 4, 5, 6, 7b and 9.
- Evidence is dated. Omissions, if-evidence-fails and downstream fields are present.
- Downstream lines name only X4, X5 and O1. Nothing is pre-filled.
- Q22-1 B (Q-42) and Q22-4 C (G1-2 "one record") are genuine contradictions.
- Reinstating Q22-3 C and Q22-9 C is correct on the merits, so I agree with the coordinator's direction:
  - Q-19's selected text fixes the spec's shape, not the catalogue's contents (meta-plan:109; row 41 at :156 shows "non-goal for spec 1" is a possible outcome).
  - Q-22 explicitly covers the "durability engine" and evaluation scope (DECISIONS:119).
  - Durable execution and evaluation/experimentation, both in the brief (brief:17–20), stay in spec 1 under every option.

Defects:
- **(a) Q22-4 D understates what it removes (X3r1:369, 375).** It says "no Heniochos local trace viewer". That drops the accepted T2 design ("Local trace viewer, time travel and debugging UX"), including the viewer's recovery controls, counterfactual and editContext seams, which external OTel tools cannot provide. It also leaves U3's trace views unspecified (meta-plan:145). The costs line mentions only trace inspection and export decisions. D also silently voids Q22-8 C's "local viewer advanced into C0".
- **(b) Unsupported Q-41 basis for excluding egress at C1 (X3r1:548).** "Moving minimal egress to C1 … interacts with Q-41 (not offered)" sits under "Requires reopening, or a new operator decision". Q-41's selected text (DECISIONS:373) does not fix the egress tier, and the catalogue's own hypothesis puts egress policy at C1 (meta-plan:135). This is a not-offered X3 design choice (ADR-26), not a ruling-bound exclusion. It was carried over from the parent (X3:1532).
- **(c) Q22-3 B's withdrawal is defensible but contestable.** It rests on G1-2's "one record … for every run, native or hosted": under B, C0 runs keep the ledger as their record while C1 runs use an engine journal. The repair itself concedes another reading (X3r1:966). Two supporting points need care:
  - The Q22-3/Q22-4 *Fixed* lines abridge G1-2 to "one record, with a lab on that record" (X3r1:312, 353), dropping the "for every run" clause the withdrawal relies on.
  - R6:666 and R2:363 are accepted design rejections, and R2:363 itself cites the Q-8 working hypothesis that this gate re-presents. They are context, not rulings.
  - F2 also calls G1-2 "operator text paraphrased under Q-16". It is in fact selected-option text as presented, possibly abridged (DECISIONS:105).
- **(d) Q22-9 C is ambiguous (X3r1:589).** It says it "drops catalogue rows 31–32", but row 32 also contains the assumption-debt manager (I3), which is not evaluation scope.
- **(e) Cross-item interactions are not stated:** Q22-3 D with Q22-8 B (workflows to C2); Q22-10 A "adapt: engines" with Q22-3 C; Q22-8 C with Q22-4 D. Q22-7b C's dependence on Q22-1 *is* stated, so this is inconsistent.
- **Minor:** the Q22-8 recommendation line does not repeat "under the condition above", though the condition is stated at X3r1:532.

**G3 — Option × ruling sweep: PASS (minor notes).**
- **Reproduced mechanically:** 726 rows of 8 columns, 33 options × 22 rulings. Verdicts: ok 140, cond 79, X 3, na 504, exactly as at X3r1:160. All 726 cells of the §3.2 matrix equal the CSV.
- **Every ruling's cited DECISIONS lines are correct** (Q-16 :5/49–54 … Q-51 :453–455; AC-483).
- **All 3 ✗ cells:** Q22-1B × Q-42 and Q22-4C × G1-2 are correct; Q22-3B × G1-2 is defensible (see G2c).
- **All 79 cond cells:** reasons match the ruling texts. Sound examples include Q22-1A × Q-46 (helpers only through child_process), Q22-5B × AC-483, Q22-8A × Q-42/Q-46 (parent ladder omits REQ-SEC-111 and Bun/Deno — confirmed, no "Windows" in X3:79–91), and Q22-9B × Q-19 (enlarges C0).
- **Other cells:** I reviewed all ~110 non-Q-16 ok cells plus the na reasons (well over 40).
- **Minor:**
  - Q22-4B × Q-46 is na but should be cond: the analytical store must be a satellite or external process, not an in-process native addon in a core part. R2:708 says "through an adapter".
  - Q22-7bC × Q-47 is na while Q22-1C × Q-47 is cond, which is inconsistent.
- **Out-of-list rulings:** the sweep omits Q-24…Q-34 and Q-36…Q-40. I read them all, and none constrains any option.

**G4 — Pending-clause residuals and interpretation finding: PARTIAL.**

My independent scan covered 594 rows (484 + 97 superseding, 11 + 2 new). Within the 581 superseding rows I confirmed the repair's 9 residuals and its 2 false positives. Residuals the repair missed:
- **FND-X3-001 (X3:1727).** Its claim adds "one added package identity (shared engine-adapters)" unconditionally, and its landing tells O1 to "add the engine-adapters identity" — while conditioning the keystore identity on Q22-7. That package is not built under the reinstated Q22-3 C.
  - Cause: `tools/pendscan2.mjs:20` skips any row without an "X3 contribution" segment, so all 13 new parent rows were never scanned.
  - Effect: §5.1's "every parent row (581 rows)" (X3r1:665), F3, and FND-X3r1-004's "nine rows" are incomplete. The related prose at X3:43, X3:87 and F1 (X3:1344) is also unqualified.
- **T2 viewer rows** (FND-T2-001, -002, -006, -008, OBS-T2-001, -002; X3:2015–2021, 2289–2290). They assume the local viewer that the new Q22-4 D removes, and carry no Q22-4 clause. The marker "local viewer" misses them.
- **Smaller ones:**
  - X3r1's own OBS-W3-002 append, item (iii) "local fleet and coordination at C1", has no Q22-8 clause; ADR-23 (X3:519) and §7 row 23 are the same.
  - OBS-X3-002's readout field says "C1 experiment"; it is immutable, and Q22-9 B would move experiments to C0.
  - FND-S3-001, FND-S3-009 and OBS-S3-001 say "C0 own [policy] engine", while Q22-2 B uses a policy engine as its example (borderline).

All of these are covered by reading through FND-X3r1-003's general rule (X3r1:697), which goes into the register as an open finding routed to O1 and X4. That is the repair's own stated backstop (X3r1:988). But FND-X3-001's row, read alone, still presents a pending choice as selected.

The interpretation finding itself is correct:
- 448 "X3-selected" rows plus 1 "selected" row.
- 9 rows are anchored to parent §15. 7 of them have no other X3r1 qualification, exactly as listed; the other 2 are qualified.
- The timing phrase appears in 294 rows.
- The letter map keeps every parent letter's meaning. Q22-4 B is narrowed to a projection, consistent with the parent's own "never a second record".

**G5 — Contradiction-register and ADR addenda: PASS.**
- **CR-42…CR-47:**
  - My scans reproduce the repair's: 22 "cross-note" claims, with U1-015, U4-016, W1-018 and S4-024 unindexed; the conflict/contradict scan adds U1-007, U4-002, R2-021 and W1-015.
  - The parent's counts reproduce: 41 rows = 22 X3 / 17 R / 1 open / 1 O1.
  - **CR-42 matches S6:861–871 word for word.** No placement class at C0–C2; an optional C2+ mode inside `in-process`; `compose.component.placed{hardened: true}`; the measurement "need[s] an L7 measurement before X4 places it". L7 is done, so re-routing the measurement to X4 is required.
  - CR-43 matches the X1r1/X1r2 text in the row. CR-44 matches approval-contract:84–85, 289 and 487. CR-45 matches X1:667–668 (XR-19 governs Cell). CR-47 matches CONVENTIONS:151.
- **ADR carried pointers verified (more than 20):** U1:257–266, L3:178, R2:357–365 and 703–708, R6:664–674, X1:656–671 (XR-07/08/09/10/12/13/16–22), S4:321–330, H1:344–351, H3:150, T1:396–404, S5:122–124, T3:115, L2:104, L6:159, U5:121, L7:91, R4:255–258 and 483–486, U4:293–300, R5:133–138 and 412, I1:829–834, K4:871–891 (6 refresh conditions), L1:349 (conditions a–g), CONVENTIONS:270–279.
- **New alternatives** for ADR-11 (X3:383), ADR-21 (X3:515) and ADR-31 (X3:535) are verified.
- **Every ADR row** has alternatives with sources, an evidence class and a refresh condition, or a carried pointer.
- **Minor:** ADR-01's "standalone-proposed (X3:29)" points to the wrong line; the standalone-proposed classes are in X3:42–55.

**G6 — Qualification rows and parent preservation: PASS.**
- My own parser checked all 23 + 3 rows against the parent CSV blocks (X3:1725–2222, 2228–2329):
  - claims and questions verbatim;
  - id, unit and severity unchanged;
  - dispositions still open/defer (23), observation status open (3);
  - rationale, landing and evidence are exact prefixes;
  - question, owner, readout, required_evidence and blocks unchanged;
  - no embedded newlines;
  - headers equal the registers; width 8.
- Appended owners are only Coordinator, Operator, X4, X5 and O1; nothing is satisfied.
- The parent's 62 paths and manifest are exact.
- **The parent rows can merge verbatim:**
  - all 581 superseding rows are exact-prefix extensions of the *current* register last rows (0 drift);
  - 13 rows are new;
  - csvcheck exits 0 for both X3 and X3r1; landcheck is 0 for both.

**G7 — Evidence hygiene: PARTIAL.**

What passes:
- The HB2–HB5 typed-stamp erratum is properly disclosed (progress HB6), as is the F3 22:05:00Z→22:03:08Z correction (HB26).
- All 42 sources' SHA-256 pins match the current bytes. The cited line ranges sit inside the logged read ranges (spot-checked widely).
- Evidence classes are appropriate. All closing sections are present, and the 11 "not examined" items each have a disposition. There are no duplicate headings.
- REQ-ARCH-1000–1009 are in the allocation and trace to findings.
- No synthesis is presented as executed. Every gate stays open: all observations, S1r1 (READY_FOR_INVENTORY_REVIEW, S1r1:13), OBS-S7-004, OBS-T3-002, Q-50, Q-22 and Q-23.

Defects (the same class the repair was dispatched to fix in the parent):
- **F5's window ends at 21:58:25Z (X3r1:1021).** That stamp appears in no log, and the window does not bracket the logged L1:349 read (21:58:03Z–21:58:55Z).
- **F4's window ends at 21:08:56Z.** It does not bracket the phase-2 approval-contract reads (lines 80–88 and 285–292, at 21:58:55Z) that CR-44's ruling relies on.
- **`X3r1_artifacts/README.md:7–8` is stale.** It says "34 … × 22 (748 rows)" and "16 … rows"; the actual figures are 33 × 22 = 726 and 23.
- **The resource-log `elapsed_minutes` source** says "to phase-1 note assembly", but its stamp is from the phase-2 assembly.
- **The `/tmp/x3r1-targets.tsv` write** (created, then deleted; hashes only) is disclosed only in WIP progress HB19, not in the note's §13. The coordinator should record it.

**G8 — Qualified-parent acceptability: PASS.**
- **Both contract items are met when parent and repair are read together through the precedence map** (P1–P34, X3r1:45–80):
  - (i) No contradiction between accepted notes is left unrecorded: CR-01…CR-47, with completeness bounded to the scanned rows — the same boundary the parent stated at X3:594 — and W1-018's narrowing aligned.
  - (ii) §4 supersedes §15 with bounded options and one recommendation per item.
- The parent's G1/G2/G3/G6/G7 content stands. Its G4/G5/G8/G9/A1–A3 defects are each superseded or qualified by a mapped X3r1 location.
- The residual gaps (G2, G4, G7) can be recorded as qualifications.

**Also required — at least 20% of material findings: PARTIAL.** I checked all 18 against their sources: F1–F9 and FND-X3r1-001…009.
- **Verified:** F1, F2 (with the disclosed contestable ✗), F4, F6, F7, F8 and F9; FND-X3r1-001, -002, -003 (all counts), -005, -006, -007, -008 and -009.
- **Partially verified:**
  - F3 / FND-X3r1-004: the scan scope omits the 13 new rows, and FND-X3-001 is missed.
  - F5: the stamp defect.

## 2. Read scope

- **Binding and rules:** binding prompt (full); AGENTS (rules block); CONVENTIONS 1–160 and 265–285; meta-plan §§5, 7.3, 8, 9 (lines 107–162, 257–346); DECISIONS 1–493 in full; brief (full); dispatch-prompt (full); X3r1 brief (full); failure record (full); X1r5 acceptance (full); X2 acceptance 1–80; approval-contract 80–88, 285–292, 305–354 and 460–489.
- **Repair:** primary note 1–1309 in full. Artifacts: sweep CSV (all rows parsed), both qualification CSVs, preservation-report, source-read-index, README, manifest. WIP: progress.md (full), source-read-log.md (full), `pendscan2.mjs`, peer-runtime and launch, and peer report lines 140–199 plus a targeted grep.
- **Parent:** X3:20, 29, 42–55, 79–91, 383, 473–543 (selected ADR lines), 545–594, 1352–1469 (finding headers and stamps), 1470–1542, 1559, 1600–1680. CSV blocks parsed mechanically. Parent `progress.md` and `source-read-log.md` stamp greps. `obs-map.json` via F11's command.
- **Owner sources:** S6:846–872, X1:454–477 and 648–671, U1:110, 257–266 and 405, L1:349, I2 qualification 1–17, S1r1:1–22, `addressed-open-questions` 222–321, plus the ADR anchors listed under G5. Registers: findings and observation last rows. Ledger unit-status rows.

## 3. Tally

**5 PASS / 4 PARTIAL / 0 FAIL.**
- **PASS:** G1, G3, G5, G6, G8.
- **PARTIAL:** G2, G4, G7, and the material-findings check.

## 4. Overall recommendation

**Accept with recorded qualifications: X3r1, then X3 qualified by X3r1.** Keep the parent's original 5/5/2 tally. Record the following:

1. **FND-X3-001.** After the parent merge, append one coordinator qualification row (exact prefix, open). The engine-adapters identity exists only under Q22-3 A or D; it is recommended (option A), pending operator. Record that X3r1's residual scan skipped the 13 new parent rows, so F3, FND-X3r1-004 and §5.1's "every parent row" are incomplete. Record that X3:43, X3:87 and F1 (X3:1344) are read through FND-X3r1-003.
2. **The T2 viewer rows** (FND-T2-001, -002, -006, -008, OBS-T2-001, -002), OBS-W3-002's appended (iii), ADR-23's "local fleet and coordination C1", OBS-X3-002's readout field, and FND-S3-001/-009 and OBS-S3-001 are pending-dependent only through FND-X3r1-003's general rule. Name them in the acceptance record.
3. **Q22-4 D's scope and costs.** Wording carried at presentation (see §6).
4. **The Q22-8 egress exclusion** is a not-offered design choice, not a Q-41 reopening.
5. **Q22-3 B's withdrawal basis** must be disclosed. Correct F2's description of G1-2: it is selected-option text as presented, possibly abridged per DECISIONS:105, not a paraphrase.
6. **Clarify Q22-9 C's row 32 scope** (assumption-debt manager).
7. **State the cross-item interactions** (G2e).
8. **Sweep minors:** Q22-4B × Q-46 should be cond; Q22-7bC × Q-47 is inconsistent with Q22-1C × Q-47.
9. **Hygiene:**
   - F5's unlogged end stamp and F4's window;
   - the stale artifacts README;
   - the elapsed-minutes wording;
   - the /tmp write as a conduct note;
   - the ADR-01 pointer.

## 5. Gates unchanged

- No observation is satisfied.
- The runner-only Linux completion stays idle and unapproved; OBS-S7-004, OBS-T3-002, Q-50, Q-22 and Q-23 stay open.
- Reviewer inference is unmeasured, not zero.

## 6. Is the corrected §4 fit to present as Q-22?

**Yes, conditionally.** Present X3r1 §4, never parent §15, with these presentation conditions:

- **Do not carry "requires reopening … Q-41" for moving minimal egress to C1** (X3r1:548). If it is shown at all, present it as "not offered (X3 design choice, ADR-26; the catalogue's row 20 hypothesis was C1); the operator may ask for it".
- **Do not present the R6:666/R2:363 rejections as fixed rulings** (X3r1:168, 329). Do not use F2's "operator text paraphrased under Q-16" (X3r1:966).
  - In Q22-3 and Q22-4, quote G1-2's full selected text: "one record and enforced safety for every run, native or hosted, with a lab on that record".
  - State that parent Q22-3 B is withheld on that reading, and that the operator may reopen G1-2 to ask for it.
- **Do not present Q22-4 D with only its current costs line** (X3r1:369, 375). Add that D drops the accepted T2 local trace viewer design (time travel, debugging UX and viewer recovery controls). Add that U3's trace views would need re-scoping. Add that Q22-8 C's "local viewer into C0" lapses if D is chosen.
- **Do not present Q22-9 C as dropping "rows 31–32" without clarification.** Say whether the assumption-debt manager (I3, row 32) is deferred too, or only governed promotion and the production loop.
- **Do not present the parent's "Q-22 is presented only after independent X3 acceptance" or "on the X3-selected bindings" as meaning anything other than FND-X3r1-003's reading.**
- **Add one line on the interactions:** Q22-3 D with Q22-8 B, and Q22-10 A's "adapt: engines" with Q22-3 C.
