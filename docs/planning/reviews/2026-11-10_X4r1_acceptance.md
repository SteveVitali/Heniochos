# X4r1 and X4 — independent acceptance of the tier-ladder readout repair and its qualified parent

Recorded: 2026-11-10T10:47:44Z. The coordinator accepts **X4r1**. It then accepts **X4** as qualified by X4r1, with recorded qualifications and no further repair. Both are closed sequentially in the ledger. The corrected operator readout (X4-Q1 to X4-Q4) is presented next, under the reviewer's conditions.

**Result: 5 PASS / 3 PARTIAL / 0 FAIL.** The reviewer's answers:
- (A) accept X4r1: YES;
- (B) accept X4 as qualified by X4r1: YES;
- (C) the corrected readout is fit to present: YES, on stated conditions, which are mandatory for X4-Q1.

The first X4 review's verdict, 2 PASS / 5 PARTIAL / 1 FAIL (`2026-11-10_X4_acceptance_readout_failure.md`), is retained as history.

**Reviewer.** The reviewer was a fresh read-only Claude Code general-purpose context, agent `a1615f953fd589f71`.
- It was launched with explicit model `opus` and effort `xhigh`, and held until verified.
- All 156 of its assistant entries are `claude-opus-5-5` at `xhigh` (10:26:40Z–10:46:41Z).
- It used Bash (71) and Read (12) only. It wrote nothing: its only redirections went to `/dev/null`, to capture exit codes.
- Its final reply is saved byte-exact in coordinator WIP (`X4r1-acceptance-review-verbatim-2026-11-10.md`, SHA256 `b173f3d3a8795276517f58faf0cacfb8add7c97d2565ffdcc3c06f55eee428e6`) and is reproduced below.

**Repair chain.**
- **X4r1 worker** `acad0ea23fa627e78`: 318 entries, `claude-opus-5-5` at `xhigh`.
- **X4r1 internal peer** `a0548485537ac6d2c`: 155 entries. It returned 2 PASS / 5 PARTIAL / 1 FAIL after a benign precondition stop on the living log. All 19 issues were resolved.
- **X4 worker** `ac316b7033c3bca1b`: 351 entries.
- **X4 internal peer** `a5459d5b724868fb1`: 176 entries, 0 PASS / 7 PARTIAL / 1 FAIL.
- **First X4 reviewer** `adde17f703c19e2d4`: 195 entries.

All were verified from their own transcripts.

**Reviewed targets.**
- X4r1 note `976bdbdd0a8934e991a8ab12b1fbedaece9993f65e6d17ca8466ce98c9191081`, with manifest `f86afdd6f790600717279e8d3d103c180a4279411ba771640a1d9b8a2a2d75fa` (72/72).
- X4 note `2644b521677c308a06bf9f16c9658b7387e91dfdf0c428e24c3c23751dd565d5`, with manifest `81c9372cbf3a1202310d6eb4fb7be7dc10ab958c23a602b6f56f9c9b6509ec6d` (81/81).

Both are byte-identical to their freezes.

**Merge** (exactly once, in order, each step after csvcheck exit 0 and landcheck 0):
1. **The parent's proposals:** sources +5, findings +570 (558 superseding, 12 new), obligations +146 (142 superseding, 4 new), resource-log +4.
2. **X4r1's own proposals:** sources +1, findings +5, obligations +1, resource-log +3.
3. **X4r1's 93 parent qualification rows:** sources +1, findings +74, obligations +18. Before step 3, csvcheck on this file was re-run and exited 0.

Then the coordinator rows were appended:
- **FND-X4r1-006**, the acceptance qualification;
- **qualification rows** that correct the overclaims the reviewer flagged, on FND-X4r1-001, FND-X4r1-002, FND-X4-002, OBS-X4-001 and OBS-X4-002. Each is exact-prefix, keeps its status, and satisfies no observation;
- **the reviewers' inference rows**, recorded as unmeasured.

**Recorded qualifications** (FND-X4r1-006):
- The round-1 trim is an upper bound. It is withdrawn because its membership is not established; the reason is not that no meaningful smaller round 1 exists.
- The spine gate counts are 118 / 44 / 5 / 11.
- The injection residual is a rough estimate that may exceed 14%.
- INJ-04f needs containment.
- The duplicated X4 worker-inference row counts once.
- The presentation conditions are applied in the operator questions.

## Independent review (verbatim final report)

X4r1-ACCEPTANCE-REVIEW
Tally: PASS 5 / PARTIAL 3 / FAIL 0. Items 1, 2, 5, 6 and 7 PASS; items 3, 4 and 8 PARTIAL. Overall: accept YES, with qualifications.

**Preconditions.** The binding prompt hash is cfb94b79…, which matches. HEAD is 75f08ce. The only untracked paths are the X4 and X4r1 note and artifact paths. These hashes all match: the X4r1 note 976bdbdd…, its manifest f86afdd6…, its own proposals 269314e2…, its qualification rows d150907d…, its dispatch prompt d906c2a5…, the parent note 2644b521…, the parent manifest 81c9372c… and the parent proposals cfd04d0e….

## Verdicts

**1. Contract: PASS**
- **The ten repair items.** All ten dispatch items are resolved or carried, each with a locator: precedence map P1–P25, §3–§6, and peer dispositions 1–19.
- **The first review's items.** These also each have a locator:
  - corrections 1–5;
  - the residuals under 3(a), 3(d), 3(e) and 3(f);
  - the item-1 Retrieved windows;
  - the item-6 exact-once defects;
  - the spot-check qualifications (the DAG figure of 170, and XC-1 with S-h).
- **Closing sections.** All five are present, and Question coverage Q2 is honestly marked partial.
- **Ids and classes.** Requirement ids are REQ-ARCH-1300–1306 only, and the own ids are FND-X4r1-001…005, OBS-X4r1-001 and SRC-X4r1-001. Evidence classes are only `local-measurement` and `derivation`.
- **Retrieved windows.**
  - X4r1's own windows bracket read-log entries R1–R42.
  - All six parent corrections in §6.3 match the parent's read log: F2 starts 06:27:53Z; F3 06:27:43Z; F5 runs 06:27:43Z–07:06:19Z; F10 starts 06:27:43Z; F11 and SRC-X4-003 are 06:33:59Z.
- **Minor, not load-bearing.**
  - F1, F3, F4, F6 and F8 give measurement *windows* ("measured 10:06:50Z–10:10:58Z"). CONVENTIONS §2 keeps a single-point stamp for measurements.
  - F3's window starts exactly at R23's end stamp (08:54:59Z).
  - REQ-ARCH-1306 cites §3.4 instead of an F<n>.

**2. Integrity: PASS**
- **X4r1 manifest.** All 72 entries re-hash on bytes and SHA256, and so do its 3 excluded dispatch inputs. The `progress.md` prefix entry (12,860 bytes) verifies; the file is currently exactly that length.
- **Parent manifest.** All 81 entries and all 7 dispatch inputs re-hash.
- **No unlisted files.** On disk there are 77 files under the X4r1 paths and 89 under the X4 paths, and none is unlisted. The parent's newest mtime is 07:57:42Z.
- **Nothing outside the units' paths.** An lstat walk of the repository, excluding `.git`, `node_modules`, `local-only-docs` and `.env`, finds files modified since 08:40Z only under the X4r1 paths and in coordinator files: `dispatch.csv`, the X4r1 brief, `_coordinator/*`, the ledger and `resource-log.csv`. Commits dc1ca9d, d5d72a3 and 75f08ce touch only coordinator files.
- **Peer copies.** The copies in `X4r1/peer/` are byte-identical to the `_coordinator/` copies.
- **Registers.** The sources, findings and obligations registers are unchanged since the X4 dispatch (df1a1c8).

**3. Corrected X4-Q1: PARTIAL**

*Re-derived exactly, in memory:*
- **Full requirement text.** I wrote my own join over the 75 notes. It gives 2,304/2,304 `line_sha16` matches and is identical to `fulltext.json`.
- **Rule S.** 807 rows are safety-bearing and 113 are not, 20 of them spine rows.
- **The parent's option B.** It keeps 300 rows and moves 620, 527 of them under rule S. Tickets: A 85/76/60; parent B 40/36/31.
- **The trim.** It keeps 827 rows and moves 93 (80 design-unit), at 80/69/55 tickets; the moved rows come to 16/16/15.
- **Option C.** Round 1a is 31/28/26 tickets. Round 1b is 742 rows at 69/60/50.
- **Round 2.** C1 at 1,033 rows and 103/91/75 grows to 1,126 rows and 113/95/80.
- **Named rows.** All 9 are moved by the parent's B and kept by the trim. The membership CSV differs from my re-derivation on 0 of 920 rows.
- **The 118-row review set.** It is exactly the set the rule moves without the 25 phase-2 inclusions: 25 kept and 93 not. The 93 equal the trim's moved set.
- **My judgment of the review.** I read 33 of the 118 rows at full text: 24 judged "not", including REQ-KRN-204, -500, -517, -558, REQ-RUN-305, REQ-POS-204, REQ-DX-122, -149 and REQ-KRN-417; and 9 kept, including REQ-RUN-302, REQ-POS-900, REQ-RUN-241 and REQ-OBS-118. I agree with every judgment. Two are borderline: REQ-KRN-320 (separating cost accounting) and REQ-SCOPE-110 (kept). A scan of the rest of the 93 finds nothing clearly safety-bearing; REQ-KRN-331 and REQ-POS-1301 are borderline.
- **Withdrawal of the parent's B.** It is correct: Q-48 rows REQ-ARCH-210 and REQ-DX-315 move, and so does REQ-PLAT-207.
- **Options A and C.** They are bounded and mutually meaningful (one planning pass against two), and neither is pre-answered. The default wording is gone, and the timeliness and blocks lines are present.
- **Gate counts.** 112 spine rows sit on gate legs. 66 do not: LV-04 13, LV-07 14, LV-08 8, LV-09 8, LV-13 8, LV-12 5 and NONE 10. The final split is 117 + 2 under G0-01t = 119, then 43 / 5 / 11.

*Defects:*
- **(a) MEDIUM: the trim's withdrawal reason is not established.**
  - Rule S is deliberately over-inclusive (the `gen/optB.mjs` comment and the SRC-X4r1-001 limitations). That is conservative for safety, but it inflates the trim.
  - It keeps rows that are not safety-bearing in substance, for example:
    - REQ-PLAT-106 ("monorepo uses pnpm workspaces, Turborepo…", matched by `\bpnpm\b`);
    - REQ-PLAT-232 (excluding spikes from the product graphs);
    - REQ-KRN-707 (YAML and `license` field constraints);
    - REQ-KRN-305 (OTel usage semantics, matched by "pinned");
    - REQ-KRN-556 (event kinds with `replay` retention);
    - REQ-DX-611 (documentation paths);
    - REQ-ARCH-207 and REQ-ARCH-213.
  - 77 rows outside the spine, the safety parts, the rulings and the inclusions are kept only by incidental tokens. About 8 of the 12 I read are not safety-bearing.
  - Two crude in-memory variants (heuristics, not reviews):
    - removing incidental tokens from X4r1's own classes keeps about 750 rows (73/63/52 tickets);
    - the dispatch's six classes plus parts, rulings and inclusions keep about 618 rows (63/56/46).
  - So "827 kept, only 93 moved, about 7 central tickets saved" is an upper bound. These statements are therefore unsupported:
    - F2's headline, "No meaningful safety-preserving smaller round 1 exists";
    - F2's outline delta, "no admissible small round 1 exists";
    - the §3.2 "not a meaningful alternative" wording;
    - FND-X4r1-001, and the FND-X4-002 and OBS-X4-002 qualification rows.
  - F2's counter-evidence considers only the direction that would shrink the trim.
  - This is an overclaim about size, not about safety. The trim as defined does keep every safety-bearing row.
- **(b) LOW.** The 527 figure is counted under that over-inclusive rule. The FND-X4-002 qualification row says "527 … safety-bearing under the X4r1 rule as checked row by row", but only the 118 trim rows were read by hand. The falsity of the parent's claim still stands on the nine named rows alone.
- **(c) LOW.**
  - REQ-SCOPE-300 is a spine row on LV-01 with data "the round-1 exit" and observable "every C0 requirement closed by a composed run, or reported open". It cannot close at GATE-LIVE-0, yet it is counted in the 119.
  - REQ-PLAT-413 is borderline: its text requires "standalone and composed witnesses", and the standalone witness is LV-09, which runs at GATE-LIVE-1.
  - The corrected figures are 118 / 44 / 5 / 11, or 117 / 45 if REQ-PLAT-413 moves too.
- **(d) LOW.** "The class rule alone would move 118" is imprecise: 118 is the class rule plus the 17 first-review inclusions, and with no inclusions 134 rows move. This is harmless, because inclusions only keep rows.

**4. Corrected X4-Q2, X4-Q3 and X4-Q4: PARTIAL**

*Re-derived:*
- **Parent model lines.** 484 run-equivalents (LV-06 weighted ×3), USD 22.48 expected and 145.20 at the ceiling.
- **Added runs.** 48 = 10 cells × 3 + 2 cells × 9, at USD 2.23 and 14.40. The total is 532 run-equivalents, USD 24.71 expected and 159.60 at the ceiling.
- **X4-Q2 A maxima by X4-Q3 answer.** USD 160.14 (A), 161.64 (B), 160.29 (C) and 159.60 (D). USD 161.79 is only an upper bound, and the cap is USD 162.
- **L7 figures.** The per-trial worst case is USD 0.0160. Option B macOS-only is 27 trials, USD 6.75 + 3.25 = 10.00.
- **OBS-S3-003.** Its 120 runs cost USD 5.57 expected and 36.00 at the ceiling; they are funded in X4-Q2 and excluded from X4-Q4.
- **X4-Q3.** Each job is USD 0.18; A totals 0.54; C totals 0.69; B adds 1.50 of model ceiling, counted inside X4-Q2.
- **X4-Q4.** E2 §8 has 13 rows summing to USD 525.07. Removing USD 2 and USD 9 leaves 514.07, and the C1 total is 947.07.
- **Routing.** The parent routes 23 obligations "under X4-Q4": 6 funded, 2 correct as written, 15 not funded. All 15 have qualification rows.

*Checked against the rulings:*
- **L7 §6.2 (L7:373–392).** Every limit is carried: two jobs, one live request per job, no same-target probe, 150-minute jobs, failed attempts consuming the allocation, no automatic re-runs, and an external quota or the job is blocked.
- **The Q-44 addenda.** These are carried: approval covers scope only; each push is one focused question with exact commits; pre-push rechecks; a run-scoped STOP-PAID release; post-run checks; the branch rule; the three consumed branches are never re-created.
- **Q-50 and E2.** They match.
- **Q-51.** It is correctly not re-presented. Its ruling re-presents only "if a second backend is needed"; OBS-S2-002 is an E2B obligation, and OBS-S2-001 and -004 stay held.
- **Row completeness.** Each row carries a recommendation, cost basis, consequences, timeliness and blocks, and none is pre-answered.

*Corrections still needed:*
- **X4-Q2 (MEDIUM).**
  - The USD 162 cap is only USD 0.36 above the 161.64 maximum, and one 3-run cell at the ceiling costs USD 0.90.
  - The stated residual makes added cells likely. My 10-row sample of unreviewed composed rows found:
    - 2 likely gaps: REQ-KRN-126's refusal-at-admission branch, and REQ-RUN-321's provider retry, which LV-02 never defines;
    - 2 borderline: REQ-DX-208 and REQ-SEC-635.
  - The row must say that any cell beyond the cap returns to the operator, or offer stated headroom.
- **X4-Q2 and X4-Q3 interaction (LOW–MEDIUM).** The runner lines, and X4-Q3 B's model cell, are funded only under X4-Q2 A. Under X4-Q2 B or C, X4-Q3's USD 0.54–0.69 (plus 1.50 for B) has no budget line. State this cross-row interaction.
- **X4-Q2 B (LOW).** "LIVE-3 has only ask, answer and revoke subcases" understates L7:383. LIVE-3 also has deny, broker-limit, absent-presence refusal, secret-path and teardown subcases. The load-bearing point holds: there are no crash-point, race or approval-rate-arm cells.
- **X4-Q2 A (LOW).** Say explicitly that USD 0.30 per run replaces L7's USD 0.25 per-trial model cap for full-case runs. The text lists only the call, token, step and wall-clock caps.
- **X4-Q3 (LOW).** Add the exported workflowSha and sourceSha to the post-run verification list, as in the 2026-11-09 Q-44 addenda.
- **X4-Q4 (LOW–MEDIUM).**
  - USD 947 is a sum of *expected* costs. E2 §7.5 gives the S-d confirmatory ceiling as USD 2,184 (the pilot's as 218) and proposes an S-d "experiment budget of about USD 500" with allowTruncation.
  - The row must say whether "about USD 950" is a hard cap, with truncation, or an estimate.
  - It must also say "outside the Q-17 research cap", as Q-50's question did.

**5. Gate scope and the live-path split: PASS**, with minor qualifications
- **Split.** It re-derives to 650 / 69 / 148 / 53. The moves are composed to host 15, composed to CI 5 and composed to none 2.
- **Leg record.** `leg-decisions.csv` agrees with `c0-live-paths.csv` on all 920 rows; NONE is an empty leg in the latter.
- **Gate-scope rows.** There are 141 rows, all with unique ids. The 64 injection rows split 48 / 2 / 14. There are 40 cell ids, 12 of them new composed cells.
- **Field check.** `gate-scope.csv` and `leg-corrections.csv` (46 rows) have 0 "undefined" values and 0 blank key fields.
- **The five added injections.** INJ-10f, INJ-04c, HOST-04d, CELL-04e (+3 runs) and INJ-04f are present and fit their rows.
- **My sample.** I read 17 reviewed rows at full text against the leg record:
  - 15 are sound;
  - REQ-RUN-334: CELL-02d defines a short lease but no renewal-failure injection for "does not dispatch if it cannot";
  - REQ-SEC-406: INJ-05b does not define the revoke after three reflections.
- **The residual.** It is honestly labelled and routed: §4.2, F4, Question coverage Q2 marked partial, What I did not examine, the SRC-X4r1-001 limitations, FND-X4r1-002, REQ-ARCH-1301 (unscorable, never passed) and O6's per-ticket check. My sample suggests the true rate may be above 14%. Present it as a rough estimate, not a bound.
- **Label inconsistency (minor).** `gate-scope.csv` labels the spine rows REQ-HST-238 and REQ-KRN-629 "GATE-LIVE-0 only if its case or step is among the three gate cases". Yet HOST-01b runs after each LV-01 run, and the summary counts both rows in the 119.
- **Safety note for O6.** INJ-04f's acknowledged branch disables approval for an unsandboxed host shell inside a live model-driven run on the operator's host. The cell should bound what then executes, for example record the switch and stop, or use a no-op command.

**6. Linux helper ADR and stale claims: PASS**
- **The parent contradiction.** It is confirmed in the frozen parent: the partial column's "seccomp denies `ptrace` and `process_vm_*`" against the "same operation on an in-domain process" counterpart (parent §7 lines 385, 400–401).
- **§5.1 resolution.** It is consistent with S1r1 F12 (S1r1:558–580: 10 `process_vm_readv` attempts against a different-operation counterpart, mechanism PARTIALLY VERIFIED) and with REQ-SEC-902's declared counterpart. The diagnostic variant isolates Landlock, and the mechanism is labelled UNVERIFIED.
- **§5.2 rows.** They match REQ-SEC-103 (S1:515) and S1:259's TIOCSTI point. The partial-mode gaps are declared UNVERIFIED, and REQ-ARCH-1302 carries them.
- **LV-12, FND-X4-009 and REQ-SEC-104.** The LV-12 backend is corrected in `leg-corrections.csv`, and FND-X4-009 has a qualification row. The §5.4 REQ-SEC-104 gap is UNVERIFIED, with a probe added to OBS-X4r1-001.
- **The K1 answer.** It re-derives: 29 K1 C0 rows, on LV-10 11, LV-01 9, LV-09 3, LV-02 2, LV-04 1 and LV-03 1; REQ-KRN-102 and -106 are NONE.
- **Other figures re-derived.**
  - DAG: 2,248 / 323 / 170 / 153.
  - §4.5: 304 / 638 / 301.
  - The leg-decision files were written 07:38:58Z–07:45:28Z.
- **Qualification rows read: 18.** I read FND-X4-002, -003, -006 and -009, OBS-X4-001 and -002, and SRC-X4-003, plus 11 duty-residual rows. Each is row-specific; the unit tokens are references, not assignments; and they agree with the §3.5 routing.
- **Minor.** The FND-X4-009 qualification row's appended evidence points to `#x4r1-gate-scope`; the correction is at `#x4r1-adr`.

**7. Register merge readiness: PASS**, mechanically
- **Helper runs.**
  - Parent artifact (unit X4): csvcheck exits 0, landcheck reports 0.
  - X4r1 own proposals (unit X4r1): csvcheck 0, landcheck 0.
  - X4r1 qualification rows (unit X4r1): csvcheck exits 1, as predicted, and landcheck reports 0. The exit is "NEW IDS NOT OWNED" for SRC-X4-003, the FND-X4 ids and OBS-X4-001/-002, because the parent rows they supersede are not merged yet.
- **Block checks.**
  - All 11 headers equal the registers, and column counts are constant.
  - No artifact contains a duplicate id.
  - No own id overlaps the parent's or a register id.
- **Exact prefixes.** All 93 qualification rows supersede the parent's proposed last row for their id; none falls back to a register row.
  - There are 0 verbatim, prefix or unchanged-field violations.
  - Appended fields: rationale 74, evidence 74, landing 92, limitations 1.
- **Status and owners.**
  - Findings keep their dispositions (open 61, defer 13).
  - All 18 qualification obligations and OBS-X4r1-001 are `open`.
  - All 19 obligation owners are O6.
- **Merge actions and defects.**
  - (i) The parent's `X4,inference_usd` row duplicates `resource-log.csv` row 351. A merge of the parent "unchanged" appends it, so decide before step 1 how one row is kept, and record that.
  - (ii) Re-run csvcheck on the qualification file after steps 1 and 2 (expect exit 0) before step 3.
  - (iii) X4r1's own resource rows do not duplicate rows 353–354.
  - (iv) The overclaims in 3(a)–(c) merge as written in FND-X4r1-001 and -002 and in the FND-X4-002, OBS-X4-001 and OBS-X4-002 qualification rows. Correct them by a coordinator qualification after step 3.
  - (v) By design, "under X4-Q4" stays in the owner field of 15 rows; the correction is in their landings.

**8. Overall: PARTIAL; accept YES.**

## Conditions before presenting each operator row
- **X4-Q1** (mandatory):
  - Replace "not a meaningful alternative" with this: the trim is withdrawn because its membership is not established. Rule S is deliberately over-inclusive, so 827 rows and 55–80 tickets is an upper bound; no full-text review of the kept rows exists; a reviewed trim might be smaller.
  - Say "527 under X4r1's over-inclusive rule; the nine named rows alone falsify the parent's claim".
  - Correct the gate counts to 118 / 44 / 5 / 11, because REQ-SCOPE-300 is a round-1-exit row; note that REQ-PLAT-413 is borderline.
  - Keep G0-01t.
- **X4-Q2:**
  - the cap's headroom and the return-to-operator rule;
  - the X4-Q3 funding interaction;
  - the LIVE-3 wording;
  - USD 0.30 replacing USD 0.25.
- **X4-Q3:**
  - add the workflowSha and sourceSha checks;
  - state its funding line under each X4-Q2 answer.
- **X4-Q4:**
  - expected cost against ceiling or cap;
  - "outside the Q-17 research cap".
- **Q-51:** not re-presented (correct).

## Conduct
- **Stamps.** Start 2026-11-10T10:27:49Z; end 2026-11-10T10:44:33Z.
- **No writes.** I wrote, created and deleted no file. My only redirections were stdout and stderr to `/dev/null`, used to capture the csvcheck and landcheck exit codes. `git status` and HEAD are unchanged.
- **What I ran:**
  - `shasum`;
  - read-only `git` (`rev-parse`, `status`, `log`, `show --stat`, `check-ignore`, `ls-files`);
  - `sed`, `grep`, `cut`, `cat`, `head`, `wc`, `ls`, `stat` and `date`;
  - `node -e` computations in memory, importing `csv.mjs` read-only and evaluating the regex literals of `optB.mjs` as text;
  - `csvcheck.mjs` and `landcheck.mjs`.
- **What I did not run:** any generator, `merge.mjs`, `check-citations` or the sweeps.
- **Places I did not go:** `.env`, `local-only-docs/` (excluded from my mtime walk), transcripts or session stores. There was no network, agent, web or browser use.
- **Large files.** I read them only by id, at anchors or by script. The X4r1 note was read in full, in parts.

## Answers
- **(A) Accept X4r1: YES.** Record these qualifications:
  - 3(a): the trim's size is an upper bound, and its "not meaningful" claim is unsupported;
  - 3(b): the 527 figure is under an over-inclusive rule and was not checked row by row;
  - 3(c): REQ-SCOPE-300, and borderline REQ-PLAT-413, do not close at GATE-LIVE-0;
  - the item-4 wording conditions;
  - the item-5 clause gaps (REQ-RUN-334, REQ-SEC-406), the label inconsistency, the INJ-04f containment note, and that the residual may exceed 14%;
  - the FND-X4-009 anchor;
  - the measurement-stamp form.
- **(B) Accept X4 as qualified by X4r1: YES.** This is subject to X4r1's 93 qualification rows and precedence map P1–P25, plus the qualifications above. Also keep one of the two duplicated inference rows at the parent merge.
- **(C) The corrected readout is fit to present: YES**, on the conditions above. The X4-Q1 conditions are mandatory.
