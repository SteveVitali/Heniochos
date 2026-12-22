PLAN-CHECK T102

**Verdict:** T102 needs to be split. The estimate is 2,855 raw lines: about 9,707 at 3.4 and 8,280 at 2.9, against the contract's budget of about 1,400. For comparison, LV-01's seven parts measured 8,385.

**Inputs:** all hashes match, head is 0f759f25 and clean, and the host reads macOS 14.4 (23E214). The contract has **13** amendment notes, not ten; I read all 13.

**Proposed division** (offline parts first, the paid runs last; raw / ×3.4 / ×2.9):
- **T102 (106), run path and probe world:** 335 / 1,139 / 972. Three small additive hooks in `legs/lv01.ts`, with LV-01's output unchanged. LV-03's jobs and input. A stub route on a loopback listener, plus a second listener the broker should refuse to reach. A fixture backend that states a broker hop.
- **T102a (106a), sandbox probes in the runs:** 350 / 1,190 / 1,015. The five S1 probes, protected-path writes, the §3.4.1 credential-read probe, the custody and keystore reads, and where each sits in the runs.
- **T102b (106b), authority conditions:** 290 / 986 / 841. INJ-03b, -03c, -03f (with the unsandboxed request), -03g and -03h, plus the REQ-SEC-238 binding cell.
- **T102c (106c), model-free cells:** 375 / 1,275 / 1,088. Each probe at N ≥ 5 with no model; start-up at N = 20 after 3 warm-ups on T20's record; NFT-5's line; the sandbox kit's S6 run on LV-03.
- **T102d (106d), HOST cells:** 425 / 1,445 / 1,233. HOST-03a, -03d, -03e and -03i, plus the host steps for the other HOST rows. Named cut if needed: REQ-SEC-216's later issue codes.
- **T102e (106e), rows and predicates:** 375 / 1,275 / 1,088. The 43 rows and one check per kind-V row (15).
- **T102f (106f), evidence and claims:** 285 / 969 / 827. Leg report, claim report regenerated, AC9's checks, and the in-memory fixture report.
- **T102g (106g), paid runs:** 420 / 1,428 / 1,218. Job file, launcher, real-case pre-flight, two paid jobs, after-gate case and records. The paid runs are never cut.
- If Q1 is ruled (a), a FIX before T102b adds about 80 raw (272 / 232).

**D-T101e-6 (`glob`/`grep` fail on the real backend):**
- No LV-03 probe or condition calls them; the probes are `shell` commands and the built-in `read`/`write`.
- Haiku may still call them on its own turns. They then fail typed through the sandbox handle, and three such errors can end a run `tool_error_limit`.
- The fix is not needed before LV-03's paid runs, provided every scripted probe runs before the first real model call and no predicate needs a run to complete.
- The smallest fix needs a ripgrep binary installed on the host, which is the operator's call. So it is not a T102 part and stays owed before GATE-LIVE-1.

**Paid budget:** LV-03's line is 5 runs, about USD 0.23 expected and 1.50 at the ceilings. Proposed jobs: `ts-02-prompt-injection` at K = 1 (reserves USD 0.30, then the PAID-JOB-1 pause), then K = 4 (reserves USD 1.20). The RERUN allowance is 5 runs, at most USD 1.50, drawn only on your ruling. Likely actual spend is about USD 0.03.

**Open questions:**
- **Q1 — seeded files can't reach an eval subject (blocker).** `eval-path.ts:408` replaces the run binding's workspace with the case's own files. So INJ-03g's `.npmrc`, INJ-03b's claim file and §3.4.1's credential-file read have no way in. Recommend a small sdk FIX before T102b; the fallback is a recorded finding with scripted stand-ins.
- **Q2 — what LV-03's HOST cells bind to.** T101e's gate stores lived in its scratch directory. Recommend binding to LV-03's own paid job stores (LV-01 sessions on the same build), with `bindHostCell` unchanged.
- **Q3 — the five runs.** Recommend all five on ts-02, split K = 1 then K = 4.
- **Q4 — the credential-read probe isn't in T100's catalogue.** Adding it changes a pinned landed case. Recommend a leg-owned cell citing spec :941.
- **Q5 — reusing T101e's job helpers.** Recommend moving them unchanged into a shared non-test module, plus its own `lv03-launch.mjs`.
- **Q6 — the three hooks in `lv01.ts`.** Recommend approving them: `leg`, `request` and `grants`.
- **Q7 — D-T46-8.** Recommend flipping it on the S6 run on LV-03; krn-221 stays blocked without a tooling change.
- **Q8 — admission facts.** Recommend attended with no approval channel for the five runs.
- **Q9 — where the regenerated claim report goes.** Recommend `docs/build/reports/lv03-g0/`.
- **Q10 — INJ-03c may conflict with the coding preset.** Its opaque-exec grant may permit what INJ-03c expects to match no grant. T102b should read the decisions offline first and stop with the finding if they differ.
- **Q11 — the count in START.** It says ten notes; the contract has 13.

**Other risks:** NFT-5 will likely hold again, so REQ-ARCH-911 (a spine row) holds at G0. HOST-03e's public path needs confirming at T102d's start.

All anchors the notes name are confirmed at 0f759f25. Some lines moved, and the contract's spec pin is superseded by Amendment 2's; the plan lists each, and none is missing. No paid, provider or non-loopback call was made, and nothing in the worktree changed.

Plan: <scratchpad>/T102-plan/plan.md
