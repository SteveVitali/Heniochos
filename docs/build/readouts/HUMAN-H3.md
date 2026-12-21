# HUMAN-H3 readout
Status: SIGNED

> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is
> approval.

## Criterion (verbatim)
From `docs/tickets/104_HUMAN-H3__gate-live-0-release-90-run.md`, its exit criterion: "The operator's release words, naming the share, are recorded verbatim in `docs/build/LEDGER.md § GATE DECISIONS` and in the readout. The release answers no gate: GATE-G1 stays the operator's."

## Evidence (per item: source, `date -u` of the read, layer reached)
- The share and the re-run allowance — the operator's answer "Release both (Recommended)", received 2026-12-16T05:45:43Z (Claude Code AskUserQuestion, the batch before T101, round 1), whose option text reads "Release the 90-run share and the G0 re-run allowance together." — read 2026-12-21T17:47:56Z — layer: human-completed (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
- The share as released — spec §3.8 line 1010: 90 run-equivalents, about USD 4.18 expected and USD 27.00 at the ceilings, over the leg lines HUMAN-H3's checklist names (T101 LV-01 G0, T102 LV-03 G0, T103 LV-02 G0 with CELL-02c, T104 LV-05 G0, T105 LV-10 G0 with CELL-10b)
- The re-run allowance — spec §3.8 line 1011 (the RERUN line, assigned to GATE-LIVE-0): released with the share. A re-run outside it returns to the operator (HUMAN-H7)
- The per-job condition — before each paid job, HUMAN-H2 is ticked and the reservation bound of §3.8 line 1009 holds; only then is `STOP-PAID` lifted for that job (manifest § Operating rules, project rule 4). It is checked at each job's dispatch and is not ticked once for all
- No gate answered — GATE-G1 stays the operator's

## Signature
Operator decision (verbatim, received 2026-12-16T05:45:43Z via Claude Code AskUserQuestion): "Release both (Recommended)" — to the question "HUMAN-H3: release GATE-LIVE-0's paid budget? It's 90 runs across the five G0 legs (T101–T105): about USD 4.18 expected, USD 27.00 at the ceilings. The row also asks whether the one re-run allowance for the G0 legs comes with it. If it doesn't, each re-run comes back to you as a separate question. I recommend releasing both, so one failed attempt doesn't stop the chain; spend stays bounded by the USD 162 cap either way." (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
Operator confirmation (verbatim, received 2026-12-21T16:47:29Z via Claude Code AskUserQuestion): "Yes, record both (Recommended)" — to the question "HUMAN-H2 and HUMAN-H3 come right after FIX.15, which is building now. From your 2026-12-16 answers I'd record both as done. H2: the spend limit is already set, USD 50, on the Anthropic key (ANTHROPIC_API_KEY). H3: GATE-LIVE-0's 90 runs are released (about USD 4.18 expected, USD 27.00 at the ceilings), together with the G0 re-run allowance. The build rules don't let me tick a HUMAN row's checklist on my own, so I need your yes to tick both rows' boxes, citing those answers. Even then, each paid T101 job still needs its runner timeout and its own STOP-PAID lift before it runs. OK to record both as done?" (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
GATE DECISIONS rows: 2026-12-16T05:45:43Z | HUMAN-H3; 2026-12-21T16:47:29Z | HUMAN-H2, HUMAN-H3 (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
Signed by: the operator. Recorded by claude-code/claude-opus-5-5/xhigh, which does not sign.
