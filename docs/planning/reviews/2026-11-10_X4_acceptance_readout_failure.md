# X4 — independent acceptance review: the draft operator readout fails

Recorded: 2026-11-10T08:36:15Z. This is the coordinator's record of X4's fresh acceptance review. X4 is **not** accepted or closed, nothing is merged, and its 81 frozen paths and manifest stay byte-identical. The append-only repair **X4r1** is added; X4's operator questions wait for the accepted repair and the qualified parent. This follows the architecture-readout precedent (that review, its repair X3r1, then G2).

**Result: 2 PASS / 5 PARTIAL / 1 FAIL.** The reviewer's overall view is "accept YES, with qualifications". The coordinator nonetheless treats item 5 as a genuine acceptance failure, under the operator's standing rule ("a genuine acceptance FAIL means a repair unit") and RESUME's "a failure reopens the claim via a repair unit". The reasons:
- the failing claim sits in the readout the operator would decide on;
- the claim is contradicted;
- correcting it would otherwise fall to unreviewed coordinator text.

**Coordinator confirmation of the root cause** (frozen bytes, `docs/design/X4_artifacts/req-placement.csv` and note lines 660 and 863).
- Option B of draft row X4-Q1 keeps "the spine plus every C0 requirement of the safety-bearing parts — sandbox, egress, authority, keystore, budget — so no fail-closed, custody or ceiling row leaves round 1".
- The placement file shows the following rows as C0, round 1, in neither the spine nor those five parts, so option B would move them out of round 1:
  - REQ-ARCH-210 and REQ-DX-315 (Q-48 first-write encryption);
  - REQ-ARCH-930 (the custody process);
  - REQ-KRN-316 (credential handle);
  - REQ-SEC-338 (no keystore path or key material to extensions);
  - REQ-SEC-303 (tree-digest recheck);
  - REQ-PLAT-207 (the seven-day floor, failing closed).
- The claim is therefore false. The same wording appears in F12, §4.3 and FND-X4-002.

**Reviewer.** A fresh, read-only Claude Code general-purpose context, agent `adde17f703c19e2d4`.
- It was launched with explicit model `opus` and effort `xhigh` and held until verified.
- All 195 of its assistant entries are `claude-opus-5-5` at effort `xhigh` (08:05:27Z–08:33:34Z). It used Bash (99) and Read (7) only, and no repository file changed.
- Its final reply is saved byte-exact in coordinator WIP (`docs/planning/work/_coordinator/X4-acceptance-review-verbatim-2026-11-10.md`, SHA256 `7e6d7a0fa012f332decd47df768b525616d69d7f56ac1791cfec833d7ed093a2`) and is reproduced below.
- Binding prompt: `docs/planning/work/_coordinator/X4-acceptance-review-prompt-2026-11-10.md`, SHA256 `c63384935d7c390a70572ebab6ec37351bf62c57acab30d88676a41b77578f57`.

**Reviewed target.** The note is `2644b521677c308a06bf9f16c9658b7387e91dfdf0c428e24c3c23751dd565d5`. The manifest is `81c9372cbf3a1202310d6eb4fb7be7dc10ab958c23a602b6f56f9c9b6509ec6d`, and all 81 of its entries verify. The proposals file is `cfd04d0e83e33df265400003fff2dcbc3ece803d369ee9c1d8a3461fcd770d8b`.

**What X4r1 repairs.** It repairs the reviewer's corrections 1–5, the residuals under items 3(a), 3(d), 3(e) and 3(f), and the stale claims in FND-X4-002, -006 and -009, LV-12, §6 line 350 and the K1 #14 answer. It also covers the Retrieved windows and the duplicated inference row. The parent's internal peer report (0 PASS / 7 PARTIAL / 1 FAIL) and the parent's dispositions stay historical.

## Independent review (verbatim final report)

X4-ACCEPTANCE-REVIEW
Tally: PASS 2 / PARTIAL 5 / FAIL 1 (items 2 and 4 PASS; items 1, 3, 6, 7 and 8 PARTIAL; item 5 FAIL). Overall: accept YES, with qualifications.

**Preconditions.** The binding prompt hash c6338493… matches. HEAD is 92dda12. The only untracked paths are the X4 note and `docs/design/X4_artifacts/`. These hashes match: note 2644b521…, manifest 81c9372c…, proposals cfd04d0e…, peer report 1d625bf4…, dispatch prompt 3f0a93f3….

## Verdicts

**1. Contract: PARTIAL**
- **Holds:**
  - All five closing sections are present, and Question coverage covers Q1–Q3, D1, A1, A2 and every carried duty.
  - Every What-I-did-not-examine item has a disposition.
  - A1 and A2 are marked **partial**, and each states its shortfall: "not small (40%)", and "672 composed; 54/143/51 not counted".
  - Emitted ids are exactly REQ-ARCH-1200–1212, with no duplicate headings.
  - F1–F12 use the §2 format and only valid classes. `measured-spike` is now used for the legs.
- **Fails:**
  - Retrieved windows still do not bracket the logged reads:
    - F2 (06:29:00Z start) against the X3r1 read at 06:27:53Z and the X3 §2 read at 06:28:08Z. The note says "read 06:29Z/06:30Z".
    - F3 against G1-3 (DECISIONS, 06:27:43Z).
    - F5: its window (06:40–06:52Z) brackets none of its logged reads (06:27:43Z, 06:28:08Z, 07:06:19Z).
    - F10 against Q-51 (06:27:43Z).
    - F11 (07:48Z) against SKILL.md (06:33:59Z).
    - SRC-X4-003 still says 06:42:00Z against the log's 06:33:59Z.
  - The overclaims listed under item 7.

**2. Integrity: PASS**
- All 81 manifest entries re-hash exactly, and 89 files are on disk: 81, plus 7 inputs, plus the manifest. No file is unlisted and none was written after 07:57:42Z.
- The 7 dispatch inputs match both the manifest and the coordinator's launch record (`2026-11-10-X4-worker-launch.json`).
- The at-dispatch JSON rows equal the current last register rows (0 differ).
- All 29 hashed source-read-index inputs are unchanged.
- Outside the X4 paths, the only files modified in the window are coordinator files: the ledger and resource-log commits and `_coordinator/`.

**3. Peer FAIL and majors, re-checked: PARTIAL**
- **(a) Per-C0 paths: PARTIAL.** The peer's FAIL is resolved as far as PARTIAL.
  - The split re-derives exactly: 672/54/143/51. The per-leg counts equal §5.2. `c0-live-paths` agrees with `leg-decisions` on all 920 rows.
  - HOST, CI and NONE rows carry explicit "not live-executed" layer text.
  - I sampled about 68 C0 rows at their anchors: the 12 rows the peer named, its 7 LV-08 rows, and rows from sandbox, effects, authority, keystore, egress, context, sdk, platform, every other part, and all 10 Linux-only rows. Most are sound.
  - All 10 Linux-only rows are on LV-12: REQ-SEC-103/109/419/900/901/902 and REQ-PLAT-107/108/109/224. REQ-SEC-438 is split. REQ-POS-703 is now C1.
  - Residuals:
    - Two COMPOSED rows have predicates a run cannot observe: REQ-DX-146 ("pure binders") and, borderline, REQ-SEC-500 (the SPI seam).
    - About 9 rows need an injection that their leg's data, procedure and spend basis never define:
      - REQ-RUN-240 (redelivery, LV-01);
      - REQ-RUN-336 (a passed deadline, LV-02);
      - REQ-SEC-613 (budget exhausted between approval and dispatch, LV-04);
      - REQ-SEC-713 (principal release, LV-04);
      - REQ-SEC-718 (a skill that claims to waive a check, LV-07);
      - REQ-SEC-105 (private-range re-check);
      - REQ-DX-131 (missing-seam refusal);
      - REQ-SEC-446 (the CONNECT, dot-segment and similar probes);
      - REQ-RUN-229 (reasoning data, with thinking never enabled).
    - Hybrid cells are counted COMPOSED: fixture-patched live stores (REQ-RUN-114, REQ-POS-817).
    - "Each of the 920 … read at its note anchor": the review took about 7 minutes (07:38:58–07:46:07Z) and logged no anchor reads. The req-placement excerpts are capped at 240 characters (638 rows hit the cap). Its quality rests on samples, not on that claim.
- **(b) The composed-run conflict: PASS.** FND-X4-012 routes it to O1 with options (a) and (b), and its NONE handling returns to the operator if a fixed C0 placement changes. Nothing is relabelled.
- **(c) The parse fix: PASS.**
  - The 11 rows are the Acceptance-paragraph rows. Their source lines read C1 for POS-217, -714, -410, -421, -718, -719, -716, -701, -703 and -710, and C0 for POS-405.
  - Placements match: hosting, egress, server, expose, subagents, budget, tools and trust at C1, and POS-405 in kernel at C0. POS-1304 moves to hosting C1 (FLOOR).
  - tier_min is C0 998, C1 1,036, C2 222, C3 3, spec 13 and unparsed 32.
- **(d) The Linux helper ADR: PARTIAL.**
  - **Holds:**
    - `full` follows S1:160 and `partial` follows S1:259.
    - REQ-SEC-110 records the enforcement level, and the Q-41 treatment matches REQ-SEC-240/101.
    - The table now covers REQ-SEC-104 and REQ-SEC-438, UDP, IPC and PID.
  - **Defects:**
    - (i) The open-read cell's counterpart "calling `process_vm_readv` on [an in-domain process] … succeed[s]" (§7 item 2; REQ-ARCH-1205) contradicts the partial column, where "seccomp denies `ptrace` and `process_vm_*`". A blanket seccomp deny fails the in-domain counterpart. The denial would then rest on seccomp, not on "the ptrace and scope check alone".
    - (ii) REQ-SEC-103's `--new-session` (TIOCSTI) and `--die-with-parent` have no row and no partial-mode replacement.
    - (iii) Two places still describe the pre-revision design (Landlock + seccomp; bwrap only as a named condition; no `full` mode): the LV-12 backend in `live-legs.csv`, and FND-X4-009's claim ("makes the Landlock-plus-seccomp helper the C0 mechanism").
    - (iv) Partial-mode REQ-SEC-104 does not handle protected files created deep inside granted subdirectories. It is marked UNVERIFIED, so this is not an overclaim.
- **(e) The spine, sizing and band: PARTIAL.**
  - Reproduced in memory:

    | Set | Requirements | Tickets at (20,10) / (25,12) / (30,15) |
    |---|---|---|
    | C0 | 920 (design 785: e106 + b679) | 85 / 76 / 60 |
    | Spine | 178 (154 live-layer + 24 fixed-ruling) | 31 / 28 / 26 |
    | Option B | 300 | 40 / 36 / 31 |
    | C1 | 1,033 | 103 / 91 / 75 |
    | C2 | 268 | 36 / 33 / 31 |
    | C3 | 27 | 4 / 4 / 3 |

  - **Defect:** 66 of the 178 spine rows sit on legs that do not run at GATE-LIVE-0: LV-04 13, LV-07 14, LV-08 8, LV-09 8, LV-13 8, LV-12 5, and 10 on NONE. That contradicts "The spine … closes at GATE-LIVE-0" (§4.2; REQ-ARCH-1201; OBS-X4-001).
  - Option B's safety claim is contradicted (see item 5).
- **(f) The duty parse and bespoke rows: PARTIAL.**
  - The dash and colon regex is fixed. The 6 new bespoke rows are specific, and they agree with the answer to X3r1 item 3 and with §8.3.
  - Residuals:
    - `dutyOf` takes only the first X4 match per segment. 23 rows still lose a specific X1r2 X4 duty to the generic phrase, for example FND-K6-002 "initial/repair/aggregate", FND-E5-004 "copy/freeze/erasure/backup" and FND-L7-003. The text survives in the prefix.
    - 47 rows carry both the fallback tier and the generic duty, for example FND-A3-004, which X4 answers directly.
- **(g) X4-Q3: PASS, with corrections** (item 5).

**4. Spot-checks: PASS** (see the table below).

**5. Operator rows: FAIL** (X4-Q1). See the corrections below. X4-Q4 is sound. **Q-51 is correctly not re-presented**: its ruling says "re-presents … if a second backend is needed", and S2:1135 gives REQ-SEC-530 "live-executed (E2B) · C1".

**6. Register proposals: PARTIAL**
- **Holds:**
  - `csvcheck` exits 0, and `landcheck` reports 0.
  - The headers equal the registers.
  - Against the current registers: 0 prefix or verbatim violations across 558 + 142 rows, 0 disposition changes, and all 146 obligations `open`.
  - All 141 owner changes move away from X4 and keep the prior owner in the landing. Owners are only O1, O5 and O6, and OBS-L4-003 keeps O5.
  - The routing invariant holds.
- **Exact-once defects:**
  - (i) The proposed `X4,inference_usd` worker row duplicates the coordinator's resource-log row 351 for the same worker context. Drop one.
  - (ii) New rows carry stale claims:
    - FND-X4-002: "a safety-preserving smaller C0";
    - FND-X4-006: "re-encryption inside the custody processes" (the note now says one custody process, and it omits the intra-installation scope);
    - FND-X4-009 (item 3d).

**7. Theses and honesty: PARTIAL**
- **Holds:**
  - T10 "weakened" is supported by F3, F6 and F4, and by K6:501 and X1:789.
  - Every gate is stated as unexecuted: OBS-X4-001..004, LV-12 and the 142 obligations.
  - No live or public claim is made.
- **Overclaims:**
  - §6 line 350 says L7's inventory "keeps a live path for every C0 requirement", which contradicts F6 and A2.
  - The K1 #14 answer says "every K1 C0 row has a live path", but REQ-KRN-102 and -106 are NONE. This is stale from Phase 1.
  - Option B is called "safety-preserving" (§4.3, F12, FND-X4-002).
  - "the spine … closes at GATE-LIVE-0".

**8. Overall: PARTIAL, accept YES.** The ladder, the DAG, the reviewed leg record, the routed conflicts and the two honest partials stand. The defects can be fixed in the operator rows, or recorded as coordinator qualifications routed to O1 and O6, without a repair unit.

## Spot-checked claims

| Claim | Result |
|---|---|
| 2,304 ids; 83 done, 75 emitting, 8 empty | match |
| Family by tier: C0 920, C1 1,033, C2 268, C3 27, spec 56 | match; the matrix has 0 cell errors |
| Part counts (§4.1 table) | match |
| F5: 24 + 9 + 23 + 10 = 66 | match |
| DAG: Kahn 65/65; 0 upward edges; 0 below the first slice; 35 cross-tier edges | match. Qualification: 170 requirements sit at a part tier with no slice node (for example kernel@C1 55, contracts@C1 24). Acyclicity is unaffected by construction |
| Spend: 484 run-equivalents; USD 0.0464 (39/840, E2:968); USD 22.82 / 145.89 | match. Haiku 5.5 (0.10/0.125/0.01/0.50) and runner rates match the captures (hashes = SRC rows) |
| XC-1 against X1:452–456 | consistent (single copier, keyed attestations, signed manifest, fail-closed reader). Qualifications: the trust anchor sits in the StoreScope record, whose own protection is unstated; cross-installation copies keep refusing, so the S-h row in §9 should read "metadata-only unless a channel is selected" |
| Q22-9 harm monitor | faithful to I2 qualification line 10 and I1:919 (OBS-I1-002); none admitted |
| §11 obligation placement: 42/78/19/3; owners 136/2/4 | match |

## Corrections before presenting any operator row

1. **X4-Q1, option B.** Withdraw it, or redefine it and label it accurately. As defined by part, it moves 620 rows, including these:
   - REQ-ARCH-210 and REQ-DX-315 (Q-48 first-write encryption);
   - REQ-ARCH-930 (custody process);
   - REQ-KRN-316 (credential handle);
   - REQ-SEC-338 (X4's own C0 slice), while stdio MCP REQ-KRN-441 stays;
   - REQ-SEC-303 and -321, while skill loading stays;
   - REQ-SEC-717;
   - REQ-PLAT-207 (the seven-day floor, failing closed).

   A keyword scan finds 114 such rows. "No fail-closed, custody or ceiling row leaves round 1" is false.
2. **X4-Q1, options A and C.** State that GATE-LIVE-0 does not close 66 spine rows, or extend the gate. Drop "Without an answer, O6 defaults to A", which is close to pre-answering.
3. **X4-Q2.** Option B does not keep every path live, because L7's 54 trials have no cells for LV-03, LV-07, LV-13 or LV-04's arms. The runner share of option A should be marked conditional on X4-Q3. Add L7's concurrency limits.
4. **X4-Q3.**
   - Say that approval covers scope and caps only. Each push still needs exact-commit pre-push rechecks and a run-scoped STOP-PAID release, as in the S1r1 precedent.
   - Add consequences for options B and C, and a cost-basis line.
   - Option B's model spend is not in X4-Q2.
5. **Qualifications for O1.** Record the process_vm_readv cell, the missing new-session and die-with-parent rows, and the stale wording in FND-X4-009 and LV-12 as a coordinator qualification routed to O1.

## Conduct

- Start 2026-11-10T08:05:57Z; end 2026-11-10T08:32:40Z.
- I wrote, created and deleted no file, used no redirection, and computed only in `node -e`. `git status` and HEAD are unchanged.
- I ran only `csvcheck` and `landcheck`. I ran no generator, no `merge.mjs`, no `check-citations` and no sweeps.
- I did not open `.env` or `local-only-docs/`, and read no transcripts. There was no network, agent or web use.
- I read the large files only by id or at anchors. My only reads outside the repo were read-only directory listings (`~/.nvm` versions, `/opt/homebrew/opt`).
- The worker reports a prior-program name in `current-register-proposals.md`, copied verbatim from committed register rows. I did not check it. The coordinator's sweep must cover it before the commit.

**Overall: accept YES.** Record these qualifications: corrections 1–5 above, the item 3(a) and 3(f) residuals, the stale FND-X4-002/-006/-009 claims, the duplicate inference row, the Retrieved windows, and that the peer's sample checks were re-run here only in part.
