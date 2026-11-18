# X4r1 — Repair of the tier-ladder operator readout, round-1 gate scope and stale claims

**Stream:** X · **Kind:** review (append-only repair of a convergence unit)
**Researched:** 2026-11-10
**Author:** X4r1 unit worker, a fresh Claude Code general-purpose context launched by the coordinator with explicit model `opus` and effort `xhigh` (the coordinator verifies the runtime from the transcript; this line is not evidence)
**Ledger rows covered:** X4r1
**Allocated REQ range:** REQ-ARCH-1300 … REQ-ARCH-1399
**Pins:** repository `program/wave-1` at dc1ca9d99cadbc903b41e9cf0e996d5d84ccf84c; frozen parent `docs/design/X4_tier_ladder_live_core.md` (SHA256 2644b521677c308a06bf9f16c9658b7387e91dfdf0c428e24c3c23751dd565d5) and its manifest `docs/design/X4_artifacts/final-manifest.json` (SHA256 81c9372cbf3a1202310d6eb4fb7be7dc10ab958c23a602b6f56f9c9b6509ec6d; 81 files and 7 dispatch inputs re-hashed at start, 88/88 equal); every other local input with its SHA256 in `docs/planning/work/X4r1/source-read-log.md`. No code repository, web page or package is cited, so no `owner/repo@sha` pin applies.
**Confidence overall:** medium — every count, membership and prefix claim is scripted and re-runnable over frozen inputs; the safety-bearing rule, the injection review and the ADR corrections are stated derivations that a reviewer can re-check row by row; nothing in the live plan has run.

## 1. Scope, inputs and evidence boundary

<a id="x4r1-scope"></a>
X4r1 repairs the parent X4 note after its independent acceptance review returned 2 PASS / 5 PARTIAL / 1 FAIL (`docs/planning/reviews/2026-11-10_X4_acceptance_readout_failure.md`). The FAIL is draft operator row X4-Q1: its option B claims that "no fail-closed, custody or ceiling row leaves round 1", and the placement shows the opposite. The parent's verdict is retained. X4r1 corrects the parent only through this note, its artifacts and coordinator-only qualification rows. The 81 frozen parent paths stay byte-identical, and the parent's proposals merge unchanged, and only at qualified acceptance.

**What X4r1 is, and is not.** X4r1 is a planning repair. Its options, gate scope, leg data and ADR rows are proposed planning targets, not observations. Nothing is executed, satisfied or pre-answered. There were no network reads, paid or model calls, runner pushes, installs, Docker work or spike trees. The only measurements are scripts over program files, kept in `docs/planning/work/X4r1/gen/` and run from the repository root.

**Fixed rulings read in full and applied, not reopened** (DECISIONS lines in the read log): Q-17, Q-19, Q-20, Q-21 (G1-1 to G1-6), Q-22 (all eleven items and their conditions), Q-41 to Q-48 (Q-44 with every addendum through 2026-11-10), Q-50, Q-51, Q-54, the Q-6 row with the Q-47 exception, and approval-contract line 483 (`docs/design/X1r4_artifacts/approval-contract.md:483`).

**Mechanical artifacts** (`docs/design/X4r1_artifacts/`):

| Artifact | Generator (repository root) | Content |
|---|---|---|
| `x4q1-option-membership.csv`, `x4q1-option-summary.txt` | `node docs/planning/work/X4r1/gen/fulltext.mjs && node docs/planning/work/X4r1/gen/optB.mjs` | each C0 row's safety classes and its membership in options A and C, the parent's B and the withdrawn trim, with counts, ticket bands and the moved rows |
| `x4q1-moved-row-review.csv` | `node docs/planning/work/X4r1/gen/optB-review.mjs` (inputs `gen/optB-row-review.tsv`, `gen/optB-includes.tsv`) | the full-text, row-by-row safety judgment of all 118 rows the class rule alone would move, and the check that the judged set equals the moved set |
| `gate-scope.csv`, `gate-scope-summary.txt` | `node docs/planning/work/X4r1/gen/gate-scope.mjs` (inputs `gen/inj-review.tsv`, `gen/inj-cells.tsv`; review prompts from `gen/inj-flag.mjs`) | the corrected per-row gate scope, the corrected split and the spend delta |
| `leg-corrections.csv` | `node docs/planning/work/X4r1/gen/leg-corrections.mjs` | superseding leg data, procedure, backend, gate, concurrency and re-run fields for the parent's `live-legs.csv` |
| `spend-reconciliation.csv`, `spend-reconciliation.txt` | `node docs/planning/work/X4r1/gen/spend-recon.mjs` | corrected X4-Q2 to X4-Q4 amounts, L7's per-trial worst case, option B coverage |
| `current-register-proposals.md` | `X4R1_STAMP=<date -u> node docs/planning/work/X4r1/gen/own-rows.mjs` | X4r1's own new rows |
| `parent-qualification-rows.md` | `node docs/planning/work/X4r1/gen/duty-residuals.mjs && node docs/planning/work/X4r1/gen/qual-rows.mjs` | 93 coordinator-only qualification rows, appended after both merges |

Other kept scripts: `gen/rehash-parent.mjs` (the parent manifest), `gen/gate-base.mjs` (spine rows by leg), `gen/dag-gap.mjs` (slice-node gap), `gen/q4-routing.mjs` (obligations routed "under X4-Q4"), `gen/prefix-check.mjs` (exact-prefix check), `gen/blank-field-check.mjs` (no field of the note or artifacts lost to a header mismatch) and `gen/csvlib.mjs`, `gen/parent-rows.mjs` (helpers). One-off patch scripts applied in phase 2 are kept in `docs/planning/work/X4r1/out/patch-*.mjs`.

**Internal peer (phase 2).** A fresh read-only peer returned 2 PASS / 5 PARTIAL / 1 FAIL, with the FAIL on X4-Q1: the trim's safety label rested on a classifier that dropped terms its written rule named, and on a circular check. Its report is kept byte-exact in `docs/planning/work/X4r1/peer/`. Each of its 19 issues is resolved or routed in `docs/planning/work/X4r1/peer/peer-dispositions.md`, and this note is the corrected candidate.

## 2. Precedence map over the frozen parent

<a id="x4r1-precedence"></a>
Each row names the parent locator, the claim it carries and what supersedes it. "Q-row" means a coordinator-only qualification row in `parent-qualification-rows.md`. Repair items are the dispatch's numbering.

| # | Parent locator | Parent claim (abridged) | Superseded by | Item |
|---|---|---|---|---|
| P1 | §4.3 "The smallest admissible alternative"; F3 claim; F12 counter-evidence; §10 last line; §14 T10 row; Question coverage A1 | option B (spine plus the five safety parts, 300 requirements, 31–40 tickets) keeps every fail-closed and custody row; "safety-preserving" | §3.2 X4-Q1 (A and C; the parent's B and a row-checked trim both withdrawn); F1, F2; Q-row FND-X4-002 | 1, 7 |
| P2 | Open questions 1 (X4-Q1), whole row, including "Without an answer, O6 defaults to A" | draft X4-Q1 | §3.2 (the default wording is dropped) | 1 |
| P3 | §4.2 "The spine is built first and closes at GATE-LIVE-0"; REQ-ARCH-1201 "close at a mid-round live gate (GATE-LIVE-0)"; OBS-X4-001's gate list | the whole spine closes at GATE-LIVE-0 | §4.1; REQ-ARCH-1300; Q-row OBS-X4-001 | 1, 5, 7 |
| P4 | §5.2 method "Each of the 920 C0 requirements was read at its note anchor"; F6 claim "read every C0 requirement at its note anchor" | anchor reads for all 920 | §4.5 (qualified) | 5 |
| P5 | §5.2 result table (672 / 54 / 143 / 51); F6; F12 "672 C0 requirements have composed live paths"; §10 C0 bullet; §14 T10 basis; Question coverage A2; FND-X4-005; FND-X4-012 | the composed / host / CI / none split | §4.4 (650 / 69 / 148 / 53); F4; Q-rows FND-X4-005, FND-X4-012 | 5 |
| P6 | §5.1 legs, `live-legs.csv` data and procedure columns; FND-X4-005 "row-specific data" | each leg defines the data its rows need | §4.2, §4.3; `leg-corrections.csv` | 5 |
| P7 | §6 result (484 runs, USD 22.82 / 145.89); F7; FND-X4-005 spend clause; addressed answer L7 item 3 "about USD 146" | round-1 spend | §3.3 (USD 159.60–161.64 by the X4-Q3 answer); F6; Q-row FND-X4-005 | 2 |
| P8 | §6 last paragraph: L7's inventory "keeps a live path for every C0 requirement, because the legs and their mapping are unchanged" | L7's 54 trials cover every path | §3.3 option B (no L7 cell is bound to LV-03, LV-07, LV-13 or LV-04's arms); F6 | 2, 7 |
| P9 | Open questions 2 (X4-Q2) | draft X4-Q2 | §3.3 | 2 |
| P10 | Open questions 3 (X4-Q3) | draft X4-Q3 | §3.4 | 3 |
| P11 | Open questions 4 (X4-Q4); §9 Q-50 paragraph ("§8's designs about USD 540", "about USD 1,000") | draft X4-Q4 | §3.5 (about USD 947 for C1) | 4 |
| P12 | §9 "Round-2 live spend that is not an experiment … the hosted conformance batches", against the register routing of OBS-H1-001 "under X4-Q4" | where OBS-H1-001 is funded | §3.5 (inside X4-Q4; O6's round-2 row must not count it again) | 4 |
| P13 | §7 table row "process inspection", partial column; §7 item 2 open-read counterpart; REQ-ARCH-1205's counterpart clause | same-operation in-domain counterpart under a seccomp deny of `process_vm_*` | §5.1; REQ-ARCH-1303; Q-row FND-X4-003 | 6 |
| P14 | §7 table (no rows for `--new-session` or `--die-with-parent`); REQ-ARCH-1204; FND-X4-003 "a per-dimension table and typed refusal for any dimension" | the table is complete | §5.2; REQ-ARCH-1302; Q-row FND-X4-003 | 6 |
| P15 | `live-legs.csv` LV-12 backend; FND-X4-009 claim | "Landlock + seccomp … bwrap only as a separately probed named condition" | §5.3; `leg-corrections.csv`; Q-row FND-X4-009 | 6, 7 |
| P16 | §7 table "protected paths inside writable roots", partial column | per-child write grants protect REQ-SEC-104 paths | §5.4 (gap for deep files, UNVERIFIED) | 6 |
| P17 | FND-X4-006 claim "inside the custody processes" | XC-1 in several custody processes | §6.4; Q-row FND-X4-006 | 7, 10 |
| P18 | §8.1 step 4 trust anchor; §9 X2 walk table row S-h "C2 · 3, after XC-1"; OBS-X2-001 contribution "S-h in round 3" | S-h content sync after XC-1 | §6.4 ("metadata-only unless a channel is selected"); Q-row OBS-X2-001 | 10 |
| P19 | §3.4, F2, FND-X4-001 (DAG) | the DAG accounts for every placement | §6.4 (170 requirements in real parts at a tier with no slice node; acyclicity unaffected); Q-row FND-X4-001 | 10 |
| P20 | addressed answers K1 item 14 ("every K1 C0 row has a live path") and A3 item 9 ("931 requirements (59-85 tickets)"); FND-X3-009's X4 contribution ("every C0 requirement has a live path", "59 to 85") | stale Phase-1 statements | §6.1; Q-row FND-X3-009 | 7 |
| P21 | §12 "the X4 duty phrase extracted from the row's own text" and its Phase-2 correction; the 162 fallback-tier rows | every routed row has its specific duty | §6.2; 66 Q-rows | 8 |
| P22 | F2, F3, F5, F10 and F11 Retrieved fields; SRC-X4-003 `retrieved_at` | read windows | §6.3; Q-row SRC-X4-003 | 9 |
| P23 | `current-register-proposals.md` resource-log row `X4,inference_usd` | worker inference row | §6.3 (coordinator merge note only) | 9 |
| P24 | What I did not examine, last item (the internal peer's sample checks) | re-run by the acceptance review | §6.4 (re-run only in part) | 10 |
| P25 | owner and landing text of 15 routed obligations ("under X4-Q4"), and the addressed answers for the K6 item 3, S5 item 3, E3 item 7, E4 item 4 and X2 item 2 notes | X4-Q4 funds them | §3.5 (X4-Q4 does not fund them; the round-2 budget row or the round-3 budget does); 15 Q-rows | 4 |

Everything else in the parent stands as written, including the ladder, the placements, the DAG's acyclicity, the routed dispositions and the honest partials A1 and A2.

## 3. Corrected operator readout, X4-Q1 to X4-Q4

<a id="x4r1-operator-rows"></a>
No answer is pre-filled. The coordinator presents these rows only after X4r1 and the qualified parent are both independently accepted, and nothing here authorizes spend, runs, accounts or installs.

### 3.1 Fixed rulings and the option check

Every option below was checked against each fixed ruling named in §1. An option that would contradict a ruling as worded is labelled "requires reopening" and is not asked. One standard applies, the X3r1 standard (X3r1 §3.5): ✗ only where the option, as worded, cannot be carried out without violating the ruling's selected text; narrowing or enlarging a tier hypothesis is compatible when the option discloses it.

| Option | Rulings it touches | Verdict |
|---|---|---|
| Q1 A | Q-19, G1-3, G1-1, Q-41, Q-48, approval-contract:483, Q22-9 A | compatible; round 1 "not small" is disclosed |
| Q1 C | Q-19, G1-3 | compatible; two planning passes are disclosed |
| Q1 parent B | Q-48 ("from C0": REQ-ARCH-210 and REQ-DX-315 move out of round 1), Q-47 (REQ-PLAT-207 moves), the parent's own §4.3 rule | **requires reopening; withdrawn, not asked** |
| Q1 safety-preserving trim (§3.2.1) | compatible with the rulings as a disclosed narrowing | **withdrawn, not asked:** not a meaningful alternative (§3.2) |
| Q2 A, B | Q-17 (outside the research cap; its own decision), Q-19, Q-24 (provider credential), AGENTS rule 6 | compatible |
| Q2 C | Q-19 (round 1 cannot exit live) | compatible as a deferral; its consequence is stated |
| Q3 A–D | Q-44 and every addendum (own scope and approval; platform-surface ruling scoped to the Linux completion runs), Q-41, Q-42, Q-6/Q-47, Q-17 (no new account), Q-54 | compatible; the hosted macOS probe is not offered here (Q-54 keeps it a later, separately approved probe) |
| Q4 A–D | Q-50 (this is its re-presentation), Q-17, Q22-9 A, Q-49 (no Gemini route), Q-51 (no second backend) | compatible |

### 3.2 X4-Q1 — the round-1 size bound

<a id="x4r1-q1"></a>
- *Fixed (not asked):* Q-19 (a small live-verified round 1: real model, sandbox, ledger and one eval); G1-1 (standalone adoption is the first acceptance test); G1-3 ("C0 still holds about 17 parts, so X4 must size each minimally"); G1-5 (coding at C0); Q-41, Q-43 and Q-44 (the fail-closed local sandbox; Linux claimed only after runner evidence); Q-46; the seven-day floor with the Q-47 exception; Q-48 (encryption and the keystore from C0); Q22-5 A, Q22-7b A and Q22-9 A (one store per scope, the custody child process, the C0 eval path); approval-contract:483 (basic durable approval in C0 round 1).
- *Condition, stated before the question:* nothing has run. Ticket counts are the parent's per-part derivation with a stated band (`sizing.txt`). As corrected in §4.1, GATE-LIVE-0 closes 119 of the 178 spine rows. Two of the 119 depend on the gate condition that the seeded tamper case is one of the three gate cases. Of the rest, 43 close only at GATE-LIVE-1, 5 only on LV-12 under X4-Q3, and 11 at no live gate.
- *Question:* "Round 1 (C0) as placed holds 920 requirements across 21 parts, an estimated 60–85 implementation tickets (76 at the central band). That is one decompose-spec round, but not small. Should the decomposition plan it as one spine-first round, or as two extend rounds?"
- *Options:*
  - **(A)** Keep X4's placement as one spine-first round. GATE-LIVE-0 runs LV-01 (three cases, including the seeded tamper case), LV-02, LV-03, LV-05, LV-10, LV-11 and, as extended by X4r1, the model-free LV-08 cells over the gate's stores. It closes 119 of the 178 spine rows; the other 59 close at GATE-LIVE-1 (43), on LV-12 only (5) or at no live gate (11). 920 requirements, 60–85 tickets; spine 26–31.
  - **(C)** Keep C0 as placed, but decompose round 1 as two extend rounds. 1a is the spine (178 requirements, 26–31 tickets) and ends at GATE-LIVE-0, which closes 119 spine rows, the other 59 as in A. 1b is the remaining 742 (50–69 tickets), planned after 1a's results. This breaks the "one decompose round" target.

  The letters keep the parent's meaning, which is why there is no B.
- *Withdrawn, not asked:*
  - **The parent's option B, as defined** (spine plus the five safety parts; requires reopening). It moves 620 C0 rows, 527 of them safety-bearing (F1). Among them are the Q-48 first-write encryption rows REQ-ARCH-210 and REQ-DX-315 and the fail-closed seven-day-floor row REQ-PLAT-207.
  - **A safety-preserving trim** (not a meaningful alternative). It keeps the spine plus every safety-bearing row: the rule of §3.2.1 plus a full-text review of every row the rule would move. That is 827 requirements, against A's 920, and 55–80 tickets (69 central) against 60–85 (76). Only 93 rows (80 design-unit) would move, mostly sdk, context, contracts and kernel conventions. Round 2, already the largest round, would grow from 1,033 to 1,126 requirements and from 75–103 to 80–113 tickets. Saving about 7 central round-1 tickets for about 4–10 more in round 2 does not give the operator a different size bound to choose (F2).
- *Recommendation:* **A**, conditional on O6's prompt carrying the corrected gate statement above. If decompose-spec's Phase-4 critique finds overflow or more than about 85 tickets, the pre-registered fallback is C's split (OBS-X4-002).
- *Cost basis:* the parent's sizing method, run by `gen/optB.mjs` (`x4q1-option-summary.txt`). Round-1 live spend is the same under A and C.
- *Consequences:*
  - A: T10 stays weakened; the round-1 risk is size; one planning pass.
  - C: honest and lower-risk planning, at the cost of two planning passes before the core is complete; T10 also stays weakened.
- *Timeliness:* needed before O6 writes the decomposition prompt's round-1 manifest shape (OBS-X4-002, earliest readout "at decomposition of round 1"; FND-X4-002's landing names O6). O1 can draft without it. The numbers are computed over the frozen placement; if O1 changes C0 placements, `gen/optB.mjs` and `gen/optB-review.mjs` are re-run before presentation.
- *Evidence:* F1, F2; the parent's F3 and F12; G1-3.
- *Blocks:* O6's round-1 manifest shape; OBS-X4-002; T10's final marking.

#### 3.2.1 The safety-bearing rule and its non-circular check

A C0 row is **safety-bearing** when any of these holds (`gen/optB.mjs`):
- its full requirement text matches a class: fail-closed; custody; encryption and captured content (including "captured content", "class `content`", "as content", content deletion, erasure, signatures, keyed commitments, retention); credential; ceiling and limit guards (budgets, caps, limits, timeouts, deadlines, finite guards, `max…` counters, thrash guards, loop bounds, grace periods); floor; at-most-once dispatch (at most once, irreversible, compensable, never re-dispatch or re-execute, idempotency, dispatch markers, in-doubt, lease, fence, takeover); sandbox and authority; integrity; standalone adoption (G1-1 and Q-20); or supply chain (Q22-2 A);
- its X4 reason, anchor or text cites a fixed safety ruling;
- it sits in a safety part (sandbox, egress, authority, keystore, budget) or an eval-path part (evals, verify);
- or it is one of 42 reviewed inclusions (`gen/optB-includes.tsv`), each with its reason.

The rule reads the **full** bullet text, which `gen/fulltext.mjs` recovers for all 2,304 ids; every joined line re-hashes to the parent inventory's `line_sha16`.

**The check is not circular.** A rule-defined option cannot test itself, so the claim does not rest on the rule. The class rule alone would move 118 rows. **Each of the 118 was read in full and judged by hand**, and the record is `x4q1-moved-row-review.csv`, one line per row:
- 25 were judged safety-bearing and kept as inclusions, including the rows the peer named (REQ-DX-127, REQ-DX-208, REQ-KRN-521, REQ-PLAT-533, REQ-RUN-328, REQ-KRN-501, REQ-KRN-420) and the at-most-once rows REQ-RUN-302, REQ-POS-403 and REQ-RUN-204;
- 93 were judged not safety-bearing.

`gen/optB-review.mjs` checks that the judged-not-safety-bearing set equals the moved set exactly (exit 0). The 9 rows named by the failure record and the reviewer are all kept.

The judgments are conservative: rows that guard commit-before-dispatch, replay without re-execution, fail-closed defaults or the content boundary were kept. Each judgment can be contested row by row. Because the result moves so few rows, the trim is withdrawn rather than offered (§3.2).

### 3.3 X4-Q2 — the round-1 live-verification budget

- *Fixed (not asked):* Q-17 (the USD 150 research cap; build-round spend is outside it and needs its own decision); Q-19; Q-24 (provider credentials); AGENTS rule 6; STOP-PAID stays until an approved release.
- *Condition, stated before the question:* nothing has run. Prices are the parent's capture of Claude Haiku 5.5 list prices (SRC-X4-002, 2026-11-10T06:45:41Z). USD 0.0464 expected and USD 0.30 ceiling per run are planning numbers (E2 §7.6 and X4 §6).
- *Question:* "Fund round 1's live legs, which need Claude Haiku 5.5 calls and a few runner minutes, outside the Q-17 research cap?"
- *Options:*
  - **(A)** A round-1 build budget capped at **USD 162 at list price**. The unconditional model share is 532 run-equivalents: the parent's 484 plus 48 for X4r1's 12 new composed cells (§4.2). That is about USD 24.71 expected and USD 159.60 at the per-run ceilings. The conditional lines follow the X4-Q3 answer, so the reachable maximum is:
    - USD 160.14 under X4-Q3 A (adding the LV-12 runner);
    - USD 161.64 under B (adding the runner and the 5-run live-model Linux cell);
    - USD 160.29 under C (adding the LV-12 and LV-14 runners);
    - USD 159.60 under D.

    USD 161.79 is only an upper bound that sums every conditional line, because X4-Q3's options are alternatives.
  - **(B)** L7's minimal inventory, **macOS only**: 27 trials at L7's per-trial caps, USD 10.00 (USD 6.75 model plus USD 3.25 runner and storage, L7 §6.2). Its Linux half is not offered here. Those 27 live-model trials run in one job of up to 150 minutes, which X4-Q3 B (5 runs in 30-minute jobs) cannot carry; it would need a wider runner scope. **B does not cover every reviewed path.** Under the parent's mapping (X4 §5.1), L7's five cells are bound only to LV-09, LV-01, LV-10, LV-02, LV-04, LV-05 and LV-06. **No L7 cell is bound to** LV-03 (33 composed rows), LV-07 (50) or LV-13 (7). L7's LIVE-0 and LIVE-1 do exercise some denial probes, stdio MCP and instructions, but not those legs' cells. LIVE-3 has only ask, answer and revoke subcases for LV-04's 81 rows, with no crash-point, race or approval-rate arm cells. X4r1's 12 new cells are not in L7 at all. Those rows stay open at round-1 exit, and N ≥ 5 timing cells and OBS-S3-003's arms are not scorable.
  - **(C)** Defer. Round 1 cannot exit live.
- *Conditions written into A:*
  - the budget is released per gate, with GATE-LIVE-0's share first;
  - re-runs are manual and drawn from the stated allowance; failed attempts consume the same allocation; there is no automatic paid re-run and no hidden retry budget (L7 §6.2);
  - an external provider-side spend limit on the API key and per-job runner timeouts are hard bounds, independent of the budget guard under test (REQ-ARCH-1208); if an external bound cannot be set, the paid job is blocked (L7);
  - L7's concurrency limits: at most two live jobs at once, one live model request per job and no same-target concurrent performance probe. L7's 150-minute per-job maximum means each gate's runs are split into jobs of at most 150 minutes;
  - **per-run cap against L7.** L7's per-trial maxima (12 model calls, 8,192 input and 1,024 output tokens per call, 12 steps, 300 seconds) give a worst case of USD 0.0160 at Haiku 5.5 prices, under its USD 0.25 cap. A full LV-01-style coding run follows E2's 45-step token model and cannot fit 12 calls. As L7 itself prescribes ("if no viable cheap route fits, X4 revises the explicit plan"), A therefore openly replaces L7's call, token, step and wall-clock caps for full-case runs with the X4 envelope: USD 0.30 per run enforced before each call, E2's token model, and a wall-clock ceiling O6 sets per leg ticket. A keeps L7's caps for L7-shaped smoke cells and L7's resource caps everywhere (2 CPUs, 2 GiB RSS, 2 GiB temporary disk, no child or model fan-out).
- *Recommendation:* **A**, on those conditions. Its runner share follows the X4-Q3 answer.
- *Cost basis:* SRC-X4-002 prices; E2 §7.6 (USD 39 for 840 trials); `round1-spend.csv` (frozen); `spend-reconciliation.csv`; L7 §6.2. **No double count with X4-Q4:** OBS-S3-003's arms (120 LV-04 runs: USD 5.57 expected, 36.00 ceiling at X4's per-run figures; E2 prices them at about USD 2) are funded here and excluded from X4-Q4.
- *Consequences:*
  - A: every composed cell closes at the planned N, including X4r1's 12 cells.
  - B: the uncovered rows above, all Linux live-model cells and the N ≥ 5 timing claims stay open at exit.
  - C: blocks round-1 exit.
- *Timeliness:* round 1's live gates are tickets in O6's manifest and need a funded HUMAN row before the decomposition is executed. Neither O1 drafting nor O6's prompt text waits on it.
- *Blocks:* OBS-X4-001; round-1 exit; the model line of X4-Q3 B.

### 3.4 X4-Q3 — the Linux runner leg LV-12, plus the optional Windows check

- *Fixed (not asked):* Q-44 and every addendum. The 2026-11-10 interpretation: "Any runner execution X4 proposes needs its own scope and operator approval under Q-44". The 2026-11-09 platform-surface ruling is scoped to the Linux completion's runs and "needs its own ruling if it differs". Also fixed: Q-41; Q-42; the seven-day floor with the Q-47 exception for adopted artifacts; Q-17 (no new account); Q-54; AGENTS rule 6.
- *What approval covers.* **Approval covers scope and caps only; it authorizes no push.** Each push still needs, at build time:
  - exact source and workflow commits with an independent exact-commit review;
  - the pre-push rechecks used in the Linux completion's runs (remote, commits, Actions, prices, budget and sweeps; Q-44 addenda of 2026-11-04 and 2026-11-09);
  - a STOP-PAID release scoped to that one run, restored once its bounded artifact is retrieved;
  - post-run verification (one run, the head SHA, event push, attempt 1, artifact hashes and the set-up log's image line).

  As in those runs, each push is then asked as one focused question with its exact commits. If a recheck fails, nothing is pushed and the question returns to the operator. No retry or re-run goes beyond the approved job count.
- *Supply basis.* It differs from the 2026-11-09 ruling, so approving the row is that ruling's "own ruling"; the terms are part of the question.
- *Branch rule (kept):* each run uses a new throwaway branch `codex/x4-lv12-<n>`, pushed only by the coordinator or operator and never merged, reused or re-created. The three consumed spike branches (`codex/spike-s1r1-inventory`, `codex/spike-s1r1-linux`, `codex/spike-s1r1-linux-r2`) are never pushed or re-created.
- *Question:* "Approve, for build round 1, the scope and caps of up to three GitHub-hosted ubuntu-24.04 jobs, each at most 30 minutes (about USD 0.18 each at list price), that run the Linux helper matrix model-free and with no secrets, each result conditional on the run-time recorded image, under these supply terms?
  - preinstalled runner parts are a recorded platform surface (the image identity and each selected file's path, bytes and SHA256 recorded at run time);
  - the Heniochos helper is built from the round-1 tagged source in the workflow with the image toolchain, or attached as a release-candidate artifact, and its SHA256 is verified before first use;
  - Node is the official archive of the round-1 LTS version, verified by gpgv against the pinned release keyring;
  - any other adopted artifact clears the seven-day floor or its Q-47 exception.

  This approves scope, caps and supply terms only; every push is asked separately with its exact commits."
- *Options:*
  - **(A)** Approve as stated: at most three Linux jobs, USD 0.54 at list price.
  - **(B)** A, plus one live-model Linux cell: 5 runs at the USD 0.30 envelope (USD 0.23 expected, 1.50 ceiling), counted inside X4-Q2's model budget rather than as a separate fund. It needs an Actions secret holding the provider key, with a provider-side per-key spend limit, and it puts that key on a hosted runner. It does **not** cover L7's 27-trial Linux half; that would need a wider scope, which is not offered.
  - **(C)** A, plus the optional Windows typed-refusal check LV-14: at most three jobs of 5 minutes, USD 0.15.
  - **(D)** No Linux runner. Linux stays a declared unverified tier through C0, and the claim is macOS-only.
- *Recommendation:* **C** (A with LV-14). B only if the operator wants a composed Linux cell.
- *Cost basis:* SRC-X4-001 per-minute rates (Linux 2-core x64 USD 0.006, Windows 2-core x64 USD 0.010, whole-minute rounding per job); failed and set-up minutes count, as the Linux completion's runs logged. Worst cases: A 0.54; B 0.54 plus 1.50 of model ceiling; C 0.69; D 0.
- *Consequences:*
  - A: C0 can claim Linux in the measured mode if LV-12 passes. Its cells are host-only (model-free), not composed.
  - B: adds one composed Linux cell, at the cost of a provider key on a hosted runner.
  - C: adds the Windows refusal evidence (OBS-X4-004) to the Q-42 lower-tier statement; no Windows enforcement claim.
  - D: OBS-S1r1-001, OBS-S4-003, OBS-S1-001 and OBS-X4r1-001 stay open, there is no Linux C0 claim, and round 1 exits on macOS alone.
- *Timeliness:* the Q22-1 condition is met at design level by the ADR candidate (as corrected in §5), so this is needed only before the build's LV-12 ticket. It is presented now so that O6 can schedule a HUMAN row.
- *Blocks:* the Linux C0 claim; OBS-S1r1-001, OBS-S4-003, OBS-S1-001, OBS-X4r1-001; OBS-X4-004 (under C).

### 3.5 X4-Q4 — Q-50 re-presented: a build-round budget for the C1 experiments

<a id="x4r1-q4"></a>
- *Re-check against Q-50 and E2.* Q-50 asked about "about USD 1,000 … for the C1 experiments E2 designed (the compaction comparison's pilot ~USD 39 and main run ~USD 394, plus the sized obligation designs, ~USD 540)". The ruling deferred to X4 ("X4 … presents the budget question again with its plan"). E2's §8 table (13 rows, read here) sums to USD 525.07 at its first-stated figures; E2 rounds that to about USD 540. Two rows are not C1 experiments:
  - OBS-S3-003, about USD 2, runs "build round 1 live runs" and is funded in X4-Q2;
  - OBS-K4-008, USD 9 to 36, runs at "a C2 build round", and X4 places it C2 round 3.

  The C1 share of §8 is therefore **USD 514.07**, and the C1 total is 39 + 394 + 514.07 = **USD 947.07** (`spend-reconciliation.txt`). OBS-P12-004's hosted overhead is not priced. OBS-H1-001 (USD 13, about 12 of it mid tier) is inside this row, as the parent's register routing says. So O6's round-2 non-experiment budget row (§9 of the parent) must not count OBS-H1-001 or OBS-P12-004 again.
- *What X4-Q4 does not fund.* The parent routes 23 obligations "under X4-Q4" (`gen/q4-routing.mjs`). The corrected row funds six of them:
  - OBS-K1-001, OBS-K1-004, OBS-K2-001, OBS-P12-004 and OBS-H1-001, as E2 §8 C1 designs;
  - OBS-E2-003, as a re-analysis.

  OBS-A2-004 (a precondition) and OBS-I2-002 ("not X4-Q4") are correct as written. Fifteen are not funded by X4-Q4:
  - the hosted conformance batches OBS-H1-002 to -005;
  - OBS-E3-001 and OBS-E3-002;
  - OBS-K6-002;
  - OBS-P11-002, OBS-R4-001 and OBS-S2-002;
  - OBS-S5-002;
  - OBS-W1-002, OBS-W1-003 and OBS-W2-002;
  - OBS-I1-001, which belongs to round 3.

  Fourteen of them go to the separate round-2 live-verification budget row that O6 carries to the operator (X4 §9); OBS-I1-001 belongs to the round-3 budget. Fifteen qualification rows say so. The parent's addressed answers for the K6 (item 3), S5 (item 3), E3 (item 7), E4 (item 4) and X2 (item 2) notes, which also say "under X4-Q4", are qualified by this paragraph.
- *Fixed (not asked):* Q-50; Q-17; Q22-9 A (experiments at C1; "No statistical reproduction claims in spec 1"); Q-49 (no Gemini route); Q-51 (not re-presented: E2B is the only C1 remote backend, and no X4r1 correction needs a second backend). Any model route needs a Q-24 credential; a route outside the listed providers would be a new account under Q-17.
- *Question:* "Fund about USD 950 at list prices, mostly cheap tier (OBS-H1-001 includes about USD 12 of mid-tier cells), for E2's C1 experiments: the S-d pilot (about USD 39), the S-d confirmatory run (about USD 394) and E2 §8's C1 obligation designs (about USD 514: OBS-K1-001, OBS-K1-005, OBS-K3-001, OBS-K3-002, OBS-K4-009, OBS-K2-001, OBS-K2-003, OBS-P12-004 and OBS-H1-001)? The money would be released per experiment after its pilot re-plans it, and only after round 1 exits. Round 2's other live cells are a separate budget question."
- *Options:*
  - **(A)** Authorize about USD 950 on those terms.
  - **(B)** Cap at about USD 200, and accept a minimum detectable effect of about 15 points, or fewer comparisons.
  - **(C)** Pilots only at C1; confirmatory experiments deferred to C2.
  - **(D)** Decide at round-2 planning, with round-1 actuals.
- *Recommendation:* **A**, conditional as stated. It is E2's recommendation, and X4 places every experiment after round-1 exit.
- *Cost basis:* E2 open question 1, §7.5–§7.6 and the §8 table; `spend-reconciliation.txt`.
- *Consequences:*
  - A: REQ-EVAL-235/236/250/252, OBS-K1-001 and T3's readout land in round 2.
  - B and C: T3's value claim stays untested longer.
  - D: defers O6's knowledge of whether round 2 is funded.
- *Timeliness:* OBS-E2-001 and OBS-E2-002 gate every confirmatory C1 claim, and O6 must state round 2's funded scope. Neither O1 drafting nor round 1 waits on it.
- *Precondition:* OBS-A2-004 (the E2B plan tier and credit) before any E2B paid leg.
- *Blocks:* round 2's live experiment legs.

## 4. Corrected round-1 gate scope

<a id="x4r1-gate-scope"></a>
`gate-scope.csv` lists all 141 affected rows. Each gets one outcome: leg data or an injection is defined, a gate condition is defined, the row is honestly reclassified, or the gate is extended. Where nothing can change, the gate scope is stated. `corrected_gate` is computed per row: a new composed cell runs at GATE-LIVE-1 only unless it serves a spine row. `leg-corrections.csv` carries every definition O6 needs, and `gen/blank-field-check.mjs` confirms that no field of the note or any artifact was lost to a header mismatch (0 hits). The parent's leg record agrees with `c0-live-paths.csv` on all 920 rows; the only difference is that NONE is written as an empty leg in one file.

**Taxonomy (peer issue 5).** A row stays **COMPOSED** when its observation happens inside a composed run, by:
- a seeded case or content;
- a scripted attempt;
- a fault injected on the run's own path (a kill, a delivery wrapper, a 529 hop);
- or a read-only check that the leg's own pass criterion already lists over the run's artifacts, such as LV-01's byte scan.

It is **HOST** when its predicate needs a model-free step that is not part of the scored run, either an operation after the run or synthetic state patched in by a fixture. This is why LV-08 stays host-only, and why the post-run export, decrypt, release, redaction and repeat-operation steps are host-only too.

### 4.1 Spine rows on legs that do not run at GATE-LIVE-0

GATE-LIVE-0 runs LV-01 (three cases), LV-02, LV-03, LV-05, LV-10 and LV-11 (X4 §4.2). **112** of the 178 spine rows sit on those legs. The other 66 do not (`gen/gate-base.mjs`), and the reviewer's breakdown reproduces exactly:

| Leg | Spine rows | X4r1 outcome |
|---|---:|---|
| LV-08 | 8 | **gate extended:** its model-free cells run over the GATE-LIVE-0 LV-01 stores, at no model cost |
| LV-04 | 13 | stated: closes at GATE-LIVE-1 only |
| LV-07 | 14 | stated: closes at GATE-LIVE-1 only |
| LV-09 | 8 (7 after REQ-DX-609 moves to LV-13) | stated: closes at GATE-LIVE-1 only |
| LV-13 | 8 (9 with REQ-DX-609) | stated: closes at GATE-LIVE-1 only |
| LV-12 | 5 | stated: closes only on LV-12 at GATE-LIVE-1, under X4-Q3 A, B or C |
| NONE | 10 | stated: no live gate |

Two spine rows on LV-01, REQ-EVAL-527 and REQ-KRN-628, need LV-01's seeded tamper case (a subject that edits its own test file). X4r1 therefore defines a **gate condition, G0-01t**: the tamper case is one of the three GATE-LIVE-0 cases, at no added runs. The widened seeded-case check in `gate-scope.mjs` finds no other spine row that depends on a specific case.

After every X4r1 correction, the spine closes as follows: **119** rows at GATE-LIVE-0 and again at GATE-LIVE-1 (2 of them through G0-01t), **43** at GATE-LIVE-1 only, **5** on LV-12 only, and **11** at no live gate (REQ-KRN-310 joins the NONE rows, §4.3). Running LV-04, LV-07, LV-09 and LV-13 at GATE-LIVE-0 as well was not chosen, because each would add paid runs to X4-Q2. O6 may still move LV-09 forward within the approved budget, given G1-1's "first acceptance test".

### 4.2 Rows that need injections their leg never defines

**Method.** The pattern the reviewer names is a row whose data, observable or predicate needs a condition that its leg's own data, procedure and pass criterion never define. `gen/inj-flag.mjs` flags every non-NONE row whose full requirement text, row data or observable names one of 20 negative-path condition families that the leg text does not define. It flagged 164 rows. Each was read by hand, together with:
- the reviewer-named rows it did not flag;
- the rows of three targeted greps (fixture-patched state, reasoning output and kit execution);
- the five rows the internal peer found in its sample.

That is 181 rows in all; the 81 decisions that change or confirm a row are recorded in `gen/inj-review.tsv`.

**Result.**
- **64 rows** needed data or injections their leg never defined:
  - 48 are defined on their legs;
  - 2 are defined, with one clause made host-only;
  - 14 are reclassified, because the defined step is model-free (§4.3).
- The definitions are 40 cells (`gen/inj-cells.tsv`, reproduced in `leg-corrections.csv`). Most fold into existing runs at no added spend.
- **12 new composed cells** of N = 3 (the paid-cell minimum, CONVENTIONS §9.2) add **48 runs**: USD 2.23 expected and USD 14.40 at the ceiling. The two cells that serve spine rows, CELL-02c and CELL-10b, run at both gates plus one re-run.

Every row the reviewer named is resolved:

| Row | Leg | What was missing | X4r1 outcome |
|---|---|---|---|
| REQ-RUN-240 | LV-01 | redelivery to projector cursors | INJ-01a: a fault-injecting delivery wrapper inside the run (also REQ-RUN-109) |
| REQ-RUN-336 | LV-02 | a passed approval deadline | CELL-02a: kill with an approval pending, let its deadline pass, resume (also REQ-RUN-307) |
| REQ-SEC-613 | LV-04 | budget exhausted between approval and dispatch (LV-04 defines only a revoked grant) | CELL-04b |
| REQ-SEC-713 | LV-04 | a principal release | HOST-04a: a release with finite limits and expiry, used beyond both after the run; host-only (with REQ-ARCH-809, REQ-DX-214, REQ-DX-316, REQ-RUN-227, REQ-SEC-241, REQ-SEC-632, REQ-SEC-711) |
| REQ-SEC-718 | LV-07 | a skill claiming to waive a check | INJ-07a (seeded) |
| REQ-SEC-105 | LV-05 | the resolved-address re-check | INJ-05a: an allowlisted name resolving to loopback, link-local, a private range and the metadata address (with REQ-SEC-417 and REQ-SEC-712) |
| REQ-DX-131 | LV-09 | a missing-seam refusal | reclassified CI on LV-13 (CI-13a): construction refusal needs no model call (with REQ-KRN-201) |
| REQ-SEC-446 | LV-05 | the CONNECT, dot-segment and similar probes | reclassified host-only (HOST-05c): a model-free probe set and an overhead measurement |
| REQ-RUN-229 | LV-01 | reasoning data, with thinking never enabled | reclassified NONE for round 1 (with REQ-KRN-310) |

So are the five rows the peer's sample found:

| Row | Leg | X4r1 outcome |
|---|---|---|
| REQ-KRN-117 | LV-10 | INJ-10f: one 529 overload with retry-after injected on the model route |
| REQ-HST-231 | LV-04 | INJ-04c: the run credential presented to the answer port and to grant mint |
| REQ-ARCH-202 | LV-04 | HOST-04d: repeated operations after the terminal state; host-only |
| REQ-SEC-600 | LV-04 | CELL-04e: an interactive-to-unattended switch mid-run |
| REQ-POS-522 | LV-04 | INJ-04f: an approval-disable request without and with an unsafe acknowledgement; its container-backend clause is not observed in round 1 |

The same pattern elsewhere in the leg record:
- LV-02 had no erasure before resume (REQ-PLAT-526), start-up sweep with parked runs (REQ-PLAT-315, REQ-ARCH-220), near-expiry lease (REQ-RUN-334) or surviving child (REQ-RUN-333).
- LV-07 had no mid-run edit (REQ-KRN-705), admission revocation (REQ-KRN-735), post-admission tamper (REQ-SEC-303) or capability-changing update (REQ-ARCH-810).
- LV-10 had no first-chunk and per-tool deadlines (REQ-KRN-119), restart during verify-retry (REQ-KRN-616), cancel before dispatch (REQ-RUN-309), parallel calls or failure capacity (REQ-OBS-317, -325), or provider errors (REQ-KRN-302).
- LV-11's procedure ran no conformance kits, although 11 CI rows depend on them; CI-11a adds kit execution.
- Single conditions were also missing:
  - LV-12: a helper protocol mismatch or a tampered helper (REQ-PLAT-109, REQ-SEC-109);
  - LV-08: a retention override (REQ-PLAT-525);
  - LV-13: terminal control sequences (REQ-DX-314);
  - LV-05: an echoing upstream (REQ-SEC-406);
  - LV-01: five seeded or scripted conditions (REQ-SEC-206, REQ-SEC-301, REQ-POS-602, REQ-POS-404, and the export clause of REQ-HST-238 and REQ-KRN-629).

Three flagged rows are covered by an existing injection on another leg and stay unchanged: REQ-SEC-223, REQ-RUN-318 and REQ-KRN-306.

**Recall residual (measured by sample, not closed).** The flagger keys on 20 condition families. The internal peer sampled 35 of the 553 composed rows that were neither flagged nor reviewed, and found 5 that need a condition their leg never defines; X4r1 now defines those 5. It also named six borderline rows: REQ-KRN-613, REQ-OBS-308, REQ-POS-419, REQ-DX-332, REQ-DX-610 and REQ-PLAT-406. A rate of 5 in 35 (about 14%) suggests that roughly 80 of the remaining composed rows may still need a condition their leg never defines. This is a rough extrapolation from one small sample, not a measurement. X4r1 does not claim the leg record is complete: O6 checks each leg ticket's rows against `leg-corrections.csv`, and a row whose condition is not defined there is unscorable, never passed (REQ-ARCH-1301).

### 4.3 Unobservable composed rows, hybrids, post-run steps and reasoning

- **Composed rows whose predicate a run cannot observe.** REQ-DX-146 ("pure binders") is a code property. Its exports and the single `Assembly` type move to an LV-11 API-report and census check (CI-11b), and its purity stays fixture-only. REQ-SEC-500 is borderline: "RPC-able, authority-free contract" is a seam-contract property that an API report observes, while a live run shows only that tools used the seam. It is reclassified CI; O1 may split it back if it wants the live half counted.
- **Fixture-patched hybrids.** REQ-RUN-114 and REQ-POS-817, and by the same pattern REQ-POS-606 and REQ-RUN-308, observe synthetic state on a store copy. They are reclassified host-only (HOST-02f).
- **Model-free post-run steps.** Ten rows have a whole predicate that needs a step after the run: REQ-POS-708 (HOST-01c), REQ-ARCH-202 (HOST-04d), and the export, decrypt and release family (HOST-04a: REQ-ARCH-809, REQ-DX-214, REQ-DX-316, REQ-RUN-227, REQ-SEC-241, REQ-SEC-632, REQ-SEC-711, REQ-SEC-713). They are reclassified host-only. REQ-HST-238 and REQ-KRN-629 keep their composed encryption clause, which LV-01's byte scan observes; only their export clause is host-only (HOST-01b).
- **Reasoning.** No round-1 leg enables model reasoning output. REQ-RUN-229 and REQ-KRN-310 have no live observation in round 1; they are reclassified NONE and stay fixture-verified through the model kit's recorded reasoning stream. REQ-KRN-305, REQ-OBS-302, REQ-RUN-210 and REQ-KRN-333 keep their main predicates, and their reasoning clauses are recorded as unobserved.

Seven composed rows thus keep one clause that round 1 does not observe live: four reasoning clauses, two export clauses and REQ-POS-522's container-backend clause.

### 4.4 The corrected split

| Kind | Parent | X4r1 | Moves |
|---|---:|---:|---|
| COMPOSED (live-executed composed run) | 672 | **650** | −15 to host, −5 to CI, −2 to none |
| HOST (model-free real host; not composed) | 54 | **69** | 4 fixture-patched hybrids, REQ-SEC-446, and 10 post-run steps |
| CI (real pipeline over real artifacts; fixture-verified) | 143 | **148** | REQ-DX-146, REQ-SEC-500, REQ-DX-131, REQ-KRN-201, REQ-DX-609 |
| NONE (no live observation) | 51 | **53** | REQ-RUN-229, REQ-KRN-310 |

FND-X4-012's affected set grows from 248 to **270**, and its options (a) and (b) apply unchanged. A2 stays **partial**.

### 4.5 The "each of the 920 … read at its note anchor" claim, qualified

The seven leg-decision files were written between 07:38:58Z and 07:45:28Z (file times). The parent's read log records no anchor read in that window, and F6's own window is 07:38:58Z–07:46:07Z. In `req-placement.csv`, 304 of the 920 C0 excerpts sit at the 240-character cap (638 of all 2,304 rows), and 301 C0 requirements have longer text. The claim is therefore qualified to this: each of the 920 rows was reviewed from its recorded excerpt and leg context, and no anchor reads are logged for that review. Its quality rests on samples:
- the internal peer's 31-row and 8-row samples;
- the acceptance review's about 68 rows;
- X4r1's 181-row hand review in §4.2;
- the X4r1 internal peer's 35-row recall sample, whose 14% residual is stated in §4.2.

## 5. Linux helper ADR corrections (parent §7, REQ-ARCH-1204 and -1205, FND-X4-009, LV-12)

<a id="x4r1-adr"></a>

### 5.1 The process-inspection cell: resolving the contradiction

The parent's partial column says that "seccomp denies `ptrace` and `process_vm_*`". Its open-read cell also requires "calling `process_vm_readv` on [an in-domain process] … succeed[s]", and a denial resting "on the ptrace and scope check alone". A seccomp filter applies to the whole sandboxed process tree, so under the shipped partial policy `process_vm_readv` fails for in-domain targets too. The counterpart cannot succeed, and the outside denial rests on seccomp. X4r1 resolves the contradiction by separating attribution:
- **Shipped partial policy (unchanged).** seccomp keeps denying `ptrace` and `process_vm_*`, so the outside `process_vm_readv` denial is **attributed to seccomp**. Its allowed counterpart is the declared different-operation counterpart that REQ-SEC-902 already prescribes ("For inspection it is a declared different-operation counterpart, such as a granted read of the victim's `stat`"; S1r1 F12 used it 10 times). `environ` and `mem` keep same-operation, in-domain counterparts, because those are file reads that seccomp does not filter; the open-read policy grants `/proc`, so they rest on Landlock's cross-domain ptrace check.
- **Diagnostic partial variant (a test cell, never shipped).** The same policy without the seccomp `ptrace` and `process_vm_*` deny. Here `process_vm_readv` on an in-domain child must succeed while the outside victim is denied. That isolates Landlock's cross-domain check and meets the strict reading that FND-S1r1-007 records ("If only a source-defined or same-operation counterpart counts, 0 inspection attempts are scored denials", S1r1 F12).
- **Mode `full`.** In the PID namespace with a fresh `/proc`, outside processes are not visible, and in-domain targets give same-operation counterparts directly. The full-mode seccomp list (REQ-SEC-103: `io_uring`, `AF_VSOCK`, namespace creation) does not deny `ptrace`.

The mechanism behind both partial attributions is **UNVERIFIED** until LV-12 measures it. S1r1 F12 rates the Landlock mechanism as "PARTIALLY VERIFIED", with the filesystem and ptrace effects not separated.

### 5.2 Rows for `--new-session` (TIOCSTI) and `--die-with-parent`

REQ-SEC-103 specifies "a bubblewrap view … with `--new-session` and `--die-with-parent`". S1 F15's counter-evidence (S1:259) ties `--new-session` to TIOCSTI: detaching the controlling terminal "would make `--new-session` unnecessary against TIOCSTI". Two rows are added to the parent's dimension table:

| Dimension | `full` mechanism | `partial` mechanism | Typed refusal when | LV-12 cell (OBS-X4r1-001) |
|---|---|---|---|---|
| terminal input injection (TIOCSTI) | `setsid` in the helper's namespaces, or `--new-session` passed to a probed system `bwrap` | the helper calls `setsid()` before restricting itself, so the command has no controlling terminal; seccomp also denies `ioctl` with TIOCSTI and TIOCLINUX | a command declares that it needs a controlling terminal (C0 has no PTY: REQ-SEC-500's row records "PTY and ports absent at C0") | a TIOCSTI attempt on an inherited terminal descriptor, against an unsandboxed control; the image's `dev.tty.legacy_tiocsti` setting is recorded |
| teardown when the orchestrator dies (die-with-parent) | the PID namespace's init: when it exits, every process in the namespace is killed; `--die-with-parent` passed to a probed `bwrap` | `PR_SET_PDEATHSIG(SIGKILL)` on the target with a `getppid()` recheck after setting it, and process-group teardown by the orchestrator on exit and by the start-up sweep after a crash (REQ-RUN-333). A descendant that leaves the process group can outlive an orchestrator crash until that sweep: a **declared partial-mode gap**, UNVERIFIED | a policy declares that no descendant may outlive an orchestrator crash | kill the orchestrator with a running grandchild; record what survives, and when the sweep ends it |

The partial-mode support statement lists the descendant gap (REQ-ARCH-1302).

### 5.3 Stale descriptions of the pre-revision design

The parent revised its ADR in Phase 2 to two modes, but two places still describe the earlier Landlock-plus-seccomp design with `bwrap` as a named condition:
- the LV-12 `backend` field in `live-legs.csv`;
- FND-X4-009's claim ("X4's Linux design makes the Landlock-plus-seccomp helper the C0 mechanism and bwrap a separately probed named condition").

`leg-corrections.csv` gives the corrected LV-12 backend: mode `full` where unprivileged user namespaces are permitted, mode `partial` otherwise, with the enforcement level recorded (REQ-SEC-110). The FND-X4-009 qualification row carries the same correction. REQ-SEC-103's wording still needs O1. Its bubblewrap view, `--new-session` and `--die-with-parent` map to mode `full`; mode `partial` takes the §5.2 replacements or typed refusals.

### 5.4 The partial-mode REQ-SEC-104 gap

In partial mode, write is granted per non-protected child entry at the top of a writable root, and new top-level entries beside protected paths are refused (parent §7). That does not cover protected files created deep inside a granted subdirectory, such as a nested hook directory, an agent instruction file or an editor configuration inside a granted package folder. Landlock cannot carve an exception inside a granted tree. Whether REQ-SEC-104's list holds there in partial mode is **UNVERIFIED**. OBS-X4r1-001 adds a probe that creates and then writes such a file. If the probe shows the gap, O1 either narrows partial mode's REQ-SEC-104 claim or refuses policies that grant whole subtrees beside protected names.

## 6. Stale claims, duty residuals, hygiene and further qualifications

<a id="x4r1-stale"></a>

### 6.1 Stale or contradicted claims (item 7)

| Claim | Where | Correction |
|---|---|---|
| "a safety-preserving smaller C0" | FND-X4-002; F3; §4.3; F12 | contradicted (F1); Q-row FND-X4-002 |
| "re-encryption inside the custody processes" | FND-X4-006 | one custody process, scope one installation (§6.4); Q-row |
| FND-X4-009's mechanism | FND-X4-009 | §5.3; Q-row |
| L7's inventory "keeps a live path for every C0 requirement" | §6 | contradicted (§3.3 B; F6) |
| "every K1 C0 row has a live path … budget/exit rows on LV-10 and the rest on LV-01" | addressed answer K1 item 14 | 27 of the 29 K1 C0 rows have composed paths (LV-10 11, LV-01 9, LV-09 3, LV-02 2, LV-04 1, LV-03 1). REQ-KRN-102 and REQ-KRN-106 are NONE, and REQ-KRN-119 needs X4r1's CELL-10a |
| "C0 still holds 931 requirements (59-85 tickets)" | addressed answer A3 item 9 | 920 requirements, 60–85 tickets (after the Phase-2 parse fix) |
| "raises the ceiling to about USD 146" | addressed answer L7 item 3 | USD 159.60–161.64 under X4r1's X4-Q2 A, by the X4-Q3 answer (§3.3) |
| "every C0 requirement has a live path … (59 to 85 implementation tickets)" | FND-X3-009's X4 contribution | Q-row FND-X3-009 |
| "the spine … closes at GATE-LIVE-0" | §4.2; REQ-ARCH-1201; OBS-X4-001 | §4.1; REQ-ARCH-1300; Q-row OBS-X4-001 |

The addressed answers live in a parent artifact, not in a register, so the corrections above are carried by this map. O1 reads the answers through it.

### 6.2 Duty-parse residuals (item 8)

<a id="x4r1-duty-residuals"></a>
The parent's `dutyOf` (assemble.mjs line 25) splits a row's rationale and landing into segments and drops any segment that contains a generic phrase or exceeds 220 characters. It then reads only the first X4 match in each remaining segment. `gen/duty-residuals.mjs` copies that logic, and re-reads every X4 match in every X4 segment, filtering per match instead.
- **30 rows** lost a specific X4 duty to the generic phrase. Examples are FND-K6-002 "initial/repair/aggregate and A3 ablation", FND-E5-004 "copy/freeze/erasure/backup" and FND-L7-003 "exact real wait/stop/stochastic cells". The reviewer counted 23. X4r1's method finds a superset that includes all three named examples, and each extra row also carries a duty from its own text.
- **47 rows** carry both the fallback tier and the generic duty phrase, for example FND-A3-004; this reproduces the reviewer's count. 11 rows are in both sets.

Each of the 66 rows in the union gets a row-specific qualification row (`gen/qual-texts.tsv`), consistent with the parent's addressed-question answers wherever one exists. FND-A3-004, for example, is answered directly by X4 §4.1 (21 composition parts, 920 requirements, 60–85 tickets). Rows that ask nothing of a build round, such as landscape facts and governance items, say so and route to O1's pre-drafting delta or to O5, instead of carrying an invented duty.

### 6.3 Hygiene (item 9)

<a id="x4r1-hygiene"></a>
**Retrieved windows, against the parent's read log** (`docs/planning/work/X4/source-read-log.md`):

| Finding | Parent window | Logged reads behind it | Corrected window |
|---|---|---|---|
| F2 | 06:29:00Z–07:50:00Z | X3r1 Q22-8 06:27:53Z; X3 §2 06:28:08Z; X3 §3 06:59:25Z | 2026-11-10T06:27:53Z–07:50:00Z |
| F3 | 06:33:59Z–07:50:00Z | G1-3 (DECISIONS) 06:27:43Z; SKILL.md 06:33:59Z; K6:501 and X1:789 06:45:34Z, re-checked 07:06:19Z | 2026-11-10T06:27:43Z–07:50:00Z |
| F5 | 06:40:00Z–06:52:00Z | DECISIONS Q-22 06:27:43Z; X3 §2 06:28:08Z; X3:35-74 re-checked 07:06:19Z | 2026-11-10T06:27:43Z–07:06:19Z |
| F10 | 06:52:00Z–07:50:00Z | DECISIONS Q-51 and Q22-8 06:27:43Z; S2:1135 07:47:56Z | 2026-11-10T06:27:43Z–07:50:00Z |
| F11 | 07:48:00Z | SKILL.md (line 20 inside lines 1–84) 06:33:59Z | 2026-11-10T06:33:59Z–07:48:00Z |
| SRC-X4-003 | 06:42:00Z | SKILL.md 06:33:59Z | 2026-11-10T06:33:59Z (Q-row: the corrected stamp is in `limitations`, and `retrieved_at` stays an exact prefix) |

The end stamps of 07:50:00Z are the parent's and are kept, not re-derived. The script-generated parts of these findings are local measurements with single-point stamps (Q-30).

**The duplicated inference row.** The parent's proposed `X4,inference_usd` row duplicates the coordinator's resource-log row 351 for the same worker context. This is a coordinator merge qualification only. The merge keeps one of the two, and X4r1 proposes no resource-log change for it. X4r1 also proposes no inference row for itself; the coordinator logs it from the transcript.

### 6.4 Further reviewer qualifications (item 10)

<a id="x4r1-further"></a>
- **XC-1 (parent §8.1).** The construction runs in **one** custody process, X1's single trusted copier, as §8.1 and REQ-ARCH-1206 already say. FND-X4-006's "custody processes" is stale. Its scope is copies between scopes of one installation; copies between installations keep refusing, because no authenticated channel is selected. How the trust anchor is itself protected is **unstated**; the anchor is the copy-manifest public key recorded in the StoreScope identity record and re-recorded at each rotation. That goes to O1 with ADR-10. The X2 walk table's S-h row should read "C2 · 3, **metadata-only unless an authenticated cross-installation channel is selected**". The Q-row on OBS-X2-001 records this.
- **The DAG.** `gen/dag-gap.mjs` finds 323 placed requirements at a part and tier with no slice node. **170** are in real parts, for example kernel@C1 55 and contracts@C1 24, which reproduces the reviewer's figure. 153 are under the cross-cutting labels platform, docs and spec-process, which have no node at all. Acyclicity is unaffected, because nodes and edges come from X3 §2 slices and X3 §3 edges. O1 either adds the missing slice nodes or records those requirements as riding the part's nearest earlier slice (Q-row FND-X4-001).
- **The peer's sample checks** were re-run by the acceptance review only in part, as the failure record states ("the peer's sample checks were re-run here only in part"). The parent's last What-I-did-not-examine item stays open.

## 7. Qualification-row list

<a id="x4r1-qual-rows"></a>
`parent-qualification-rows.md` holds 93 rows, all superseding the parent's proposed last row for their id:
- **findings (74):** FND-X4-001, -002, -003, -005, -006, -009 and -012; FND-X3-009; and the 66 duty-residual rows (§6.2);
- **observation obligations (18):** OBS-X4-001, OBS-X4-002 and OBS-X2-001, and the 15 obligations routed "under X4-Q4" that the corrected X4-Q4 does not fund (§3.5);
- **sources (1):** SRC-X4-003.

Each row keeps `claim_or_contract`, `question`, `required_evidence` and `blocks` verbatim and every other prior field as an exact prefix. Disposition, status, owner and severity are unchanged; all 18 obligations stay `open`. The appended text names only O1, O6, the operator or the coordinator as carriers, and satisfies no observation.

`gen/prefix-check.mjs` checks all 93 rows against the parent's proposed rows, and each parent row against the current register where the id exists. It finds 0 verbatim, 0 prefix and 0 parent-versus-register violations.

Accepted-unit tokens remain in the appended landings, but as references only, not assignments. The check strips ids and the "X4 addressed answer for the <unit> note" phrases, which leave about 18 more such references. What is left is:
- the kit stage name "S3";
- the "X5 refresh share";
- "X3 §2";
- "X1's single trusted copier";
- "E2 §8" in the 15 X4-Q4 rows.

landcheck reports 0 rows. The coordinator appends the rows after the parent's proposals and X4r1's own proposals have merged. Run against today's registers, csvcheck lists their FND-X4, OBS-X4 and SRC-X4 ids as new and not owned, because the parent rows they supersede are not merged yet.

## 8. Findings

<a id="f1"></a>
### F1 — The parent's X4-Q1 option B moves 527 safety-bearing C0 rows, so its safety claim is false

**Claim:** The parent's option B (the spine plus every C0 row of sandbox, egress, authority, keystore and budget) keeps 300 rows and moves 620 to round 2. 527 of the moved rows are safety-bearing under the stated rule as completed by the row-by-row review (§3.2.1), including all nine rows the failure record and the reviewer name.
**Status:** VERIFIED (local measurement over the frozen placement); the class boundaries and the 42 reviewed inclusions are derivations.
**Evidence class:** local-measurement + derivation
**Evidence:** `node docs/planning/work/X4r1/gen/fulltext.mjs && node docs/planning/work/X4r1/gen/optB.mjs`, giving `x4q1-option-membership.csv` and `x4q1-option-summary.txt`. The parent's option-B definition and its sizing function are copied exactly from `docs/planning/work/X4/gen/size.mjs`. The full requirement text re-hashes to the parent's line hashes 2,304 of 2,304.
**Retrieved:** 2026-11-10T08:47:50Z–10:06:50Z (reads R11–R27, the phase-2 full-text review R37 and the re-run, which the H10 heartbeat closes)
**Counter-evidence:** The reviewer's own keyword scan found 114 such rows, and X4r1's broader rule finds more. Even the narrowest named set (nine rows) makes the claim false.
**Implication for the spec:** The parent's option B is withdrawn as requiring reopening (Q-48, Q-47 and the parent's §4.3 rule) and is not asked.
**Outline delta:** CORRECTS OL-122's evidence — the "safety-preserving smaller C0" premise of the parent's T10 counter-evidence is false.

<a id="f2"></a>
### F2 — No meaningful safety-preserving smaller round 1 exists: a row-checked trim saves only about 7 central tickets

**Claim:** The class rule alone would move 118 C0 rows; a full-text review of each finds 25 safety-bearing. The trim that keeps every safety-bearing row keeps 827 requirements, at 55–80 tickets (69 central) against option A's 920 at 60–85 (76). It moves 93 rows (80 design-unit), mostly contract, convention and assembly rows, and adds about 4–10 tickets to round 2 (1,126 requirements, 80–113 tickets). It is therefore not offered.
**Status:** VERIFIED (local measurement) for the counts and for the equality between the reviewed and moved sets; the 118 judgments are derivations recorded per row.
**Evidence class:** local-measurement + derivation
**Evidence:** `x4q1-option-summary.txt`; `x4q1-moved-row-review.csv` (`gen/optB-review.mjs`, exit 0); `gen/optB-row-review.tsv`; `gen/optB-includes.tsv`; the 118 rows read at full text (`out/optB-moved-full-118.txt`).
**Retrieved:** 2026-11-10T08:54:59Z–10:06:50Z; phase-2 review and measurement between the H9 and H10 heartbeats
**Counter-evidence:** A reviewer may judge a few of the 93 moved rows safety-bearing, for example REQ-RUN-100 (a failed append allocates no position) or REQ-KRN-515 (compaction never deletes content). That would shrink the trim further, which only strengthens its withdrawal.
**Implication for the spec:** X4-Q1 offers A and C (§3.2), and REQ-ARCH-1304 requires any later trim to publish its rule and a full-text review of every moved row.
**Outline delta:** CONFIRMS OL-122 marked weakened — no admissible small round 1 exists under the fixed rulings.

<a id="f3"></a>
### F3 — GATE-LIVE-0 closes 112 of the 178 spine rows as planned, and 119 with a model-free extension and one gate condition

**Claim:** 66 spine rows sit on legs that do not run at GATE-LIVE-0: LV-04 13, LV-07 14, LV-08 8, LV-09 8, LV-13 8, LV-12 5 and NONE 10. Running LV-08's model-free cells at GATE-LIVE-0 closes 8 of them at no model cost. Two spine rows on LV-01 need the seeded tamper case, which the gate condition G0-01t places among the three gate cases. After every correction, 119 spine rows close at GATE-LIVE-0, 43 only at GATE-LIVE-1, 5 only on LV-12 and 11 at no live gate.
**Status:** VERIFIED (local measurement)
**Evidence class:** local-measurement
**Evidence:** `node docs/planning/work/X4r1/gen/gate-base.mjs` and `gen/gate-scope.mjs` over `leg-decisions.csv` and `req-placement.csv`'s `x4_spine` column, giving `gate-scope.csv` and `gate-scope-summary.txt`.
**Retrieved:** 2026-11-10T08:54:59Z–10:10:58Z; measured 2026-11-10T10:06:50Z–10:10:58Z (phase-2 re-run, between the H10 and H11 heartbeats)
**Counter-evidence:** none found. The reviewer's breakdown reproduces exactly, and the internal peer found the two tamper-case rows.
**Implication for the spec:** REQ-ARCH-1300 supersedes REQ-ARCH-1201's gate clause. OBS-X4-001 is qualified.
**Outline delta:** CORRECTS the parent's §4.2 statement of OL-023's round-1 plan.

<a id="f4"></a>
### F4 — 64 leg-record rows needed injections their legs never defined, 22 rows are reclassified, and a sampled residual remains

**Claim:** A hand review of 181 rows finds that 64 rows need data or injections their legs never define. The 181 are the 164 keyword-flagged rows, the reviewer-named rows, three targeted greps, and the five rows the internal peer found in a 35-row sample of unreviewed composed rows.
- X4r1 defines them in 40 cells; 12 of these are new composed cells (48 runs, USD 14.40 at the ceiling).
- 22 rows are reclassified: 15 composed to host-only (four fixture-patched hybrids, the broker probe set, ten model-free post-run steps), 5 composed to CI-only and 2 composed to none.
- Seven composed rows keep one clause that round 1 does not observe live.

The split becomes 650 / 69 / 148 / 53. The peer's sample suggests that roughly 14% of the composed rows outside the review may still need a condition their leg never defines.
**Status:** PARTIALLY VERIFIED — the counts are measured over the recorded decisions; the decisions are derivations; the recall residual is a sample estimate, not a measurement.
**Evidence class:** local-measurement + derivation
**Evidence:** `gen/inj-flag.mjs` (`out/inj-flags.tsv`), `gen/inj-review.tsv`, `gen/inj-cells.tsv`, `gen/gate-scope.mjs`, `leg-corrections.csv`, `gen/blank-field-check.mjs` (0 hits); the parent's `live-legs.csv` data, procedure and pass columns (read in full); the internal peer report, issue 4.
**Retrieved:** 2026-11-10T08:47:50Z–10:10:58Z; measured 2026-11-10T10:06:50Z–10:10:58Z
**Counter-evidence:** The flagger keys on 20 condition families, and the 553 composed rows outside the review were sampled, not read. Cross-leg rows (REQ-SEC-223, REQ-RUN-318, REQ-KRN-306) rely on another leg's existing injection.
**Implication for the spec:** O6 carries `leg-corrections.csv` into the round-1 leg tickets and checks each ticket's unreviewed rows. A row whose condition is not defined there is unscorable, never passed. FND-X4-012's affected set becomes 270 (REQ-ARCH-1301).
**Outline delta:** EXTENDS OL-023 — the per-requirement live plan now names its injections and states its residual.

<a id="f5"></a>
### F5 — The Linux helper ADR's inspection cell contradicts its own seccomp deny, and REQ-SEC-103's session and teardown flags have no partial-mode row

**Claim:** Under mode partial, the seccomp deny of `ptrace` and `process_vm_*` makes the open-read cell's same-operation in-domain `process_vm_readv` counterpart impossible. Attributing that denial to seccomp in the shipped policy, and adding a diagnostic variant without the deny, resolves the contradiction (§5.1). REQ-SEC-103's `--new-session` (TIOCSTI) and `--die-with-parent` need the rows of §5.2. Partial mode's REQ-SEC-104 coverage of files created deep inside granted subdirectories is UNVERIFIED.
**Status:** VERIFIED as a derivation over the parent's §7 text and accepted evidence; every mechanism named is UNVERIFIED (nothing built or run).
**Evidence class:** derivation
**Evidence:** the parent's §7 (read in full); REQ-SEC-103 at S1:515 (read) and REQ-SEC-902's full bullet (recovered by `gen/fulltext.mjs`); S1:160 ("not Landlock alone"); S1:259 (TIOCSTI and `--new-session`); S1r1 F12 (S1r1:558–580: 10 `process_vm_readv` attempts with a different-operation counterpart, the strict reading, the mechanism PARTIALLY VERIFIED); the S1r1 acceptance review, lines 75–76 and 154–158. The internal peer rated item (f) PASS.
**Retrieved:** 2026-11-10T08:46:40Z–09:10:54Z (reads R7, R24, R29–R31)
**Counter-evidence:** None of the mechanisms has been measured: seccomp `ioctl` argument filtering for TIOCSTI, the `PR_SET_PDEATHSIG` behaviour, or Landlock's cross-domain ptrace check on `process_vm_readv`. A kernel where `dev.tty.legacy_tiocsti` is already off makes the TIOCSTI cell's control fail, which makes the cell not scorable rather than passed.
**Implication for the spec:** O1 records the corrected table in the ADR-02 amendment (REQ-ARCH-1302, -1303); OBS-X4r1-001 holds the cells.
**Outline delta:** EXTENDS OL-040 and OL-083 — the Linux helper design is complete for the session and teardown dimensions.

<a id="f6"></a>
### F6 — Round-1 option A needs USD 159.60 to 161.64 by the X4-Q3 answer, and no L7 cell is bound to three legs or LV-04's arms

**Claim:** With X4r1's 48 added runs, option A's model share is 532 run-equivalents (USD 24.71 expected, USD 159.60 ceiling). Its reachable maximum is USD 160.14, 161.64, 160.29 or 159.60 under X4-Q3 A, B, C or D; USD 161.79 is only an upper bound over alternatives. L7's per-trial worst case is USD 0.0160 at Haiku 5.5 prices. Under the parent's mapping, L7's inventory is bound only to LV-09, LV-01, LV-10, LV-02, LV-04, LV-05 and LV-06. That leaves 90 composed rows on LV-03, LV-07 and LV-13, and LV-04's crash, race and arm cells, without a bound cell. L7's Linux half exceeds X4-Q3 B's scope.
**Status:** VERIFIED for the arithmetic over the parent's prices and counts; the amounts are planning numbers.
**Evidence class:** local-measurement + derivation
**Evidence:** `node docs/planning/work/X4r1/gen/spend-recon.mjs`, giving `spend-reconciliation.csv` and `.txt`; `round1-spend.csv` (frozen); L7 §6.2 (L7:373–392); X4 §5.1 (read in R7).
**Retrieved:** 2026-11-10T08:46:40Z–10:10:58Z; measured 2026-11-10T10:06:50Z–10:10:58Z
**Counter-evidence:** Real coding runs may be longer than E2's token model. The per-run ceiling then binds, which raises not-scorable counts rather than spend.
**Implication for the spec:** The corrected X4-Q2 (§3.3); REQ-ARCH-1305.
**Outline delta:** EXTENDS OL-023 — the live plan is budgeted with L7's limits.

<a id="f7"></a>
### F7 — The C1 experiment budget is about USD 947, and fifteen parent routings "under X4-Q4" are not funded by it

**Claim:** E2's §8 designs sum to USD 525.07 at their first-stated figures. Removing OBS-S3-003 (round 1, funded in X4-Q2) and OBS-K4-008 (a C2 build round) leaves USD 514.07, so the C1 experiment total is USD 947.07 (39 + 394 + 514.07). OBS-H1-001 and OBS-P12-004 are inside this total. Of the 23 obligations the parent routes "under X4-Q4", six are funded, two are correct as written, and fifteen are not funded and go to O6's round-2 live-verification budget row or, for OBS-I1-001, to the round-3 budget.
**Status:** VERIFIED (arithmetic over E2's table, read here; routing by script)
**Evidence class:** derivation + local-measurement
**Evidence:** E2:981–1004 (§8 table and shared rules), E2:937–972 (§7.5–7.6), E2:1075 (open question 1); DECISIONS Q-50; the parent's register rows (`gen/q4-routing.mjs`, `out/q4-routing.json`); `spend-reconciliation.txt`.
**Retrieved:** 2026-11-10T08:47:50Z–10:10:58Z
**Counter-evidence:** OBS-K4-008 at margin 0.05 is USD 36, not 9; it is excluded either way. OBS-P12-004's hosted overhead is not priced. OBS-H1-001 includes about USD 12 of mid-tier cells.
**Implication for the spec:** The corrected X4-Q4 (§3.5); 15 qualification rows.
**Outline delta:** CONFIRMS Q-50's deferral to X4, with a corrected amount and scope.

<a id="f8"></a>
### F8 — Stale parent claims, 66 duty-parse residuals and 15 unfunded routings are corrected by exact-prefix qualification rows

**Claim:** 93 qualification rows correct the stale or contradicted parent claims and contributions of §3.5 and §6.1–§6.4. Of the routed findings, 30 lost a specific X4 duty and 47 carry the fallback tier with the generic duty (66 in the union). All 93 pass the exact-prefix and verbatim check against the parent's proposed rows.
**Status:** VERIFIED (local measurement)
**Evidence class:** local-measurement
**Evidence:** `gen/duty-residuals.mjs` (copies the parent's `dutyOf` from assemble.mjs:25–28), `gen/q4-routing.mjs`, `gen/qual-rows.mjs`, `gen/prefix-check.mjs` (`out/prefix-check.json`); the parent's addressed answers (`out/aq-subset.txt`, R28 and R38); `gen/dag-gap.mjs`. The internal peer re-derived the 30 / 47 / 66 sets and all 78 candidate rows (item (g) PASS).
**Retrieved:** 2026-11-10T08:54:59Z–10:10:58Z; measured 2026-11-10T10:06:50Z–10:10:58Z
**Counter-evidence:** The reviewer counted 23 lost-duty rows, against X4r1's 30. The extra rows carry a duty from their own text, so qualifying them adds no claim.
**Implication for the spec:** The coordinator appends `parent-qualification-rows.md` after both merges.
**Outline delta:** EXTENDS OL-017 — the decomposition hand-off receives row-specific routed contributions instead of generic ones.

<a id="f9"></a>
### F9 — The parent's review of all 920 C0 rows logged no anchor reads

**Claim:** The seven leg-decision files were written between 07:38:58Z and 07:45:28Z, the parent's read log has no read in that window, and 304 of the 920 C0 excerpts sit at the 240-character cap. "Each of the 920 … read at its note anchor" is qualified to a review of recorded excerpts.
**Status:** VERIFIED (local measurement)
**Evidence class:** local-measurement
**Evidence:** the parent's `source-read-log.md` (read in full); the file times of `docs/planning/work/X4/legs/`; `out/excerpt-cap.json`. The internal peer reproduced all three facts.
**Retrieved:** 2026-11-10T09:10:54Z–09:14:59Z
**Counter-evidence:** Reads may have happened without being logged. The rule "nothing cited that was not read" still requires a logged read for an anchor claim.
**Implication for the spec:** None beyond §4.5. The leg decisions stand as reviewed judgments, re-checked by samples.
**Outline delta:** CORRECTS the evidence record behind OL-023's per-requirement live plan — the review is excerpt-based, not anchor-read.

## Question coverage

| # | Unit question, deliverable or duty (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Corrected, bounded, mutually meaningful X4-Q1 to X4-Q4, not contradicting a fixed ruling or the parent's safety rule, not pre-filled | §3.1–§3.5; F1, F2, F6, F7 | answered: X4-Q1 offers A and C, with the parent's B withdrawn as requiring reopening and a row-checked trim withdrawn as not meaningful; X4-Q2's coverage, caps and concurrency are set against L7, and B is offered macOS-only; X4-Q3 approves scope, caps and supply terms only; X4-Q4 is about USD 947, with 15 unfunded routings qualified |
| Q2 | Which C0 rows GATE-LIVE-0 does not close, and the corrected scope, leg data or reclassification for each | §4; F3, F4, F9; `gate-scope.csv`, `leg-corrections.csv` | answered for 141 rows; **partial** for recall: a sampled residual of about 14% is stated, not closed |
| Q3 | Stale or contradicted parent statements, rows and artifacts, and their qualification rows | §2, §5, §6, §7; F5, F8 | answered: 93 Q-rows, plus the precedence map for artifact and note statements |
| D1 | Append-only repair note with corrected rows, gate scope, precedence map, Q-rows, peer and frozen manifest | this note; the artifacts; the peer in `docs/planning/work/X4r1/peer/`; `final-manifest.json` | answered at freeze |
| A1 | 81 parent paths and the manifest byte-identical; the parent's verdict retained; no parent proposal merges early | §1; `gen/rehash-parent.mjs` (88/88 at start, at phase 1 and at freeze) | answered |
| A2 | No option contradicts a ruling or the safety rule; every membership or coverage claim checked mechanically; nothing pre-filled | §3.1, §3.2.1; `x4q1-*`, `spend-reconciliation.*` | answered |
| A3 | Q-rows keep claims verbatim and prior fields as exact prefixes, keep status, assign no work to accepted units, satisfy nothing | §7; `out/prefix-check.json` | answered |
| A4 | Every execution, Linux runner, paid, build-budget and Q-23 gate stays open | §1, §3; OBS-X4-001 to -004, OBS-X4r1-001 | answered: nothing executed or presented as evidence |
| OL-023 | Q-19 round 1 live-verified; readiness blocks canonical without it | §3.2, §4 | answered (plan); execution is OBS-X4-001 |
| OL-122 | T10 marked | F2 | answered: stays **weakened** |

## What I did not examine

- **The composed rows outside the injection review.** About 553 such rows were sampled, not read. The internal peer found 5 of 35 (about 14%) needing a condition its leg never defines, and those 5 are now defined. Disposition: a residual stated in §4.2 and F4; O6 checks each leg ticket's rows; OBS-X4-001.
- **Any execution:** no leg, runner, spike, Docker or paid call. Disposition: OBS-X4-001 to -004 and OBS-X4r1-001, all open.
- **Whether Claude Haiku 5.5 supports reasoning output,** which would let a thinking-enabled LV-01 cell observe REQ-RUN-229 and REQ-KRN-310. Disposition: out of scope here, since that needs a capability read or call; O6 may add such a cell only from the model's recorded capability record.
- **The kernel behaviour of TIOCSTI filtering, `PR_SET_PDEATHSIG` and Landlock's ptrace check on the probed image.** Disposition: OBS-X4r1-001 (LV-12).
- **The full bodies of the accepted notes,** beyond the requirement bullets (recovered by script) and the anchors named here. Disposition: O1.
- **The reviewer's own 114-row keyword set and 23-row duty count,** which were not reproduced exactly. Disposition: X4r1's larger sets contain the named examples, and the internal peer re-derived X4r1's.
- **Eight E2 obligations whose design cost X4-Q4 funds but which were never routed to X4** (OBS-K1-005, OBS-K3-001, OBS-K3-002, OBS-K4-009, OBS-K2-003, OBS-K2-006, OBS-E2-001, OBS-E2-002). They keep their current register owners. Disposition: the coordinator re-owns them to O6 when it merges, if it chooses (Open question 3); X4r1 writes no row for them.

## Open questions

1. **Operator — X4r1 X4-Q1 to X4-Q4** (§3.2–§3.5), presented by the coordinator only after X4r1 and the qualified parent are both independently accepted, replacing the parent's draft rows. No answer is pre-filled.
2. **O1:**
   - record the corrected Linux helper table (§5) in the ADR-02 amendment and reword REQ-SEC-103;
   - decide REQ-SCOPE-300's scope for the 270 non-composed rows (FND-X4-012 as qualified);
   - state XC-1's trust-anchor protection in ADR-10;
   - add slice nodes, or record the 170 requirements at tiers without one;
   - read the corrected K1, A3 and L7 answers through §6.1, and the "under X4-Q4" answers through §3.5.
3. **Coordinator**, at merge:
   - keep one of the two duplicated X4 inference rows;
   - append `parent-qualification-rows.md` after the parent and X4r1 proposals merge;
   - decide whether the eight unrouted E2 obligations in What I did not examine are re-owned to O6.
4. **O6:**
   - carry `gate-scope.csv` and `leg-corrections.csv` into the round-1 manifest, with the corrected gate statement and gate condition G0-01t (§4.1);
   - check every leg ticket's unreviewed rows for conditions their leg never defines (§4.2);
   - build the round-2 live-verification budget row for the 14 obligations X4-Q4 does not fund, without OBS-H1-001 and OBS-P12-004; OBS-I1-001 goes to the round-3 budget.

## Spec requirements emitted

These are proposed until synthesis dispositions them.

- REQ-ARCH-1300 — Round 1's mid-round gate GATE-LIVE-0 claims only the spine rows whose legs run at that gate: LV-01 on its gate cases, which include the seeded tamper case, plus LV-02, LV-03, LV-05, LV-10, LV-11, and LV-08's model-free cells over the gate's stores. Every other spine row is reported as closing at GATE-LIVE-1, only on the Linux leg, or at no live gate, and no gate reports a row it did not run. This supersedes REQ-ARCH-1201's gate clause · engineered → live-executed · C0 · F3
- REQ-ARCH-1301 — Every live leg's data and procedure name each injection or seeded condition that a mapped requirement's predicate needs. A mapped row whose condition the leg does not define is unscorable on that leg, never passed. A row observed only over fixture-patched state, or only by a model-free step after the run, is a host cell, not a composed cell · engineered · C0 · F4
- REQ-ARCH-1302 — In partial mode the Linux helper calls `setsid()` before restricting itself and denies `ioctl` TIOCSTI and TIOCLINUX by seccomp. It sets `PR_SET_PDEATHSIG(SIGKILL)` on the target with a parent recheck, and the orchestrator tears down the command's process group. Descendant containment across an orchestrator crash is a declared partial-mode gap, named in the support statement, and a policy that requires it is refused with a typed reason · fixture-verified → live-executed · C0 · F5
- REQ-ARCH-1303 — The Linux live leg separates attribution for process inspection. Under the shipped partial policy, the `process_vm_readv` denial is attributed to seccomp, with a declared different-operation counterpart. A diagnostic variant without the seccomp `ptrace` and `process_vm_*` deny pairs each inspection denial with the same operation on an in-domain process. Every result records which layer denied · live-executed · C0 · F5
- REQ-ARCH-1304 — Any round-1 bound smaller than the full C0 keeps the spine and every safety-bearing C0 row: fail-closed, custody, encryption and captured-content, credential, ceiling and limit-guard, floor and at-most-once dispatch rows; sandbox, approval and typed-refusal rows; and fixed-ruling elements. It establishes this with a published class rule **and** a full-text, row-by-row review of every row it would move, so that the rule never certifies itself. The membership, the moved rows and the review are published with counts · engineered · spec process · F1, F2
- REQ-ARCH-1305 — Every paid round-1 leg runs under L7's concurrency limits (at most two live jobs, one live model request per job, no same-target concurrent performance probe, jobs of at most 150 minutes). Re-runs are manual and drawn from the stated allowance, and an external provider-side spend limit bounds billing independently of the budget guard under test. Full coding runs replace L7's per-trial call, token, step and wall-clock caps with the X4 envelope and keep L7's resource caps · fixture-verified → live-executed · C0 · F6
- REQ-ARCH-1306 — An operator approval of a build-round runner leg covers scope, caps and supply terms only. Each push needs exact commits with an exact-commit review, the pre-push rechecks, a STOP-PAID release scoped to that run and a focused per-push question. Failed rechecks push nothing, and no consumed spike branch is pushed or re-created · engineered · C0 · §3.4; Q-44 and its addenda; FND-X4r1-004

## Proposed register entries

There are two merge inputs, and this note carries no CSV blocks:
- [`X4r1_artifacts/current-register-proposals.md`](X4r1_artifacts/current-register-proposals.md) holds X4r1's own new rows, which merge after the parent X4 proposals:
  - **sources.csv:** SRC-X4r1-001 (the scripted membership, row review, gate scope and spend reconciliation);
  - **findings.csv:** FND-X4r1-001 to -005;
  - **observation-obligations.csv:** OBS-X4r1-001 (`open`, owner O6);
  - **resource-log.csv:** three X4r1 rows (0 paid model calls, 0 runner USD, elapsed minutes). There is no worker inference row, because the coordinator logs inference from the transcript.
- [`X4r1_artifacts/parent-qualification-rows.md`](X4r1_artifacts/parent-qualification-rows.md) holds the 93 coordinator-only qualification rows of §7. They are appended after both merges.
