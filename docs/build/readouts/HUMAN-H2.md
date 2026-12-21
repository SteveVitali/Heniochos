# HUMAN-H2 readout
Status: SIGNED

> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is
> approval.

## Criterion (verbatim)
From `docs/tickets/102_HUMAN-H2__provider-side-spend-limit-on-the.md`, its exit criterion: "The operator states that the limit is set, and the readout and `docs/build/LEDGER.md § GATE DECISIONS` record the words verbatim."

From spec §3.8 line 1003: "an external provider-side spend limit on the key and per-job runner timeouts are hard bounds; without them, the paid job is blocked;"

## Evidence (per item: source, `date -u` of the read, layer reached)
- The limit is set — the operator's answer "Already set", received 2026-12-16T05:45:43Z (Claude Code AskUserQuestion, the batch before T101, round 1) — read 2026-12-21T17:47:56Z — layer: human-completed (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
- The provider — the operator's answer "Anthropic", received 2026-12-16T05:49:09Z (round 2); the key is named by its environment variable only, `ANTHROPIC_API_KEY` — read 2026-12-21T17:47:56Z — layer: human-completed (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
- The limit — the operator's answer "USD 50", received 2026-12-16T08:01:44Z (batch 3); no period was stated — read 2026-12-21T17:47:56Z — layer: human-completed (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
- The date recorded — 2026-12-21 (`date -u +%F` at recording); the operator stated on 2026-12-16 that the limit was already in place (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
- The pairing — §3.8 line 1003 pairs this limit with per-job runner timeouts as hard bounds: a paid job without both stays blocked, with `STOP-PAID` in place (manifest § Operating rules, project rule 4)

## Signature
Operator decision (verbatim, received 2026-12-16T05:45:43Z via Claude Code AskUserQuestion): "Already set" — to the question "HUMAN-H2 (blocks every paid run, starting with T101): a hard spend limit has to be set on the model API key, in the provider's own console. Only you can do that. I record the provider, the date and the limit as you state them, never the key itself. I recommend a hard limit of about USD 30: just above GATE-LIVE-0's USD 27 worst case, and well under the round's USD 162 cap. You can raise it later for GATE-LIVE-1. Where are you on this?" (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
Operator decision (verbatim, received 2026-12-16T05:49:09Z via Claude Code AskUserQuestion): "Anthropic" — to the question "For HUMAN-H2's record: you said the spend limit is already set. Which provider's key will the paid G0 legs use, and what limit did you set? I record the provider, today's date and the limit as you state it, never the key value. Pick the provider below, and add the amount in the notes or under Other." (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
Operator decision (verbatim, received 2026-12-16T08:01:44Z via Claude Code AskUserQuestion): "USD 50" — to the question "HUMAN-H2's record needs the spend limit you set on the Anthropic API key (the provider you named). What amount is set?" (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
Operator confirmation (verbatim, received 2026-12-21T16:47:29Z via Claude Code AskUserQuestion): "Yes, record both (Recommended)" — to the question "HUMAN-H2 and HUMAN-H3 come right after FIX.15, which is building now. From your 2026-12-16 answers I'd record both as done. H2: the spend limit is already set, USD 50, on the Anthropic key (ANTHROPIC_API_KEY). H3: GATE-LIVE-0's 90 runs are released (about USD 4.18 expected, USD 27.00 at the ceilings), together with the G0 re-run allowance. The build rules don't let me tick a HUMAN row's checklist on my own, so I need your yes to tick both rows' boxes, citing those answers. Even then, each paid T101 job still needs its runner timeout and its own STOP-PAID lift before it runs. OK to record both as done?" (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
GATE DECISIONS rows: 2026-12-16T05:45:43Z, 2026-12-16T05:49:09Z and 2026-12-16T08:01:44Z | HUMAN-H2; 2026-12-21T16:47:29Z | HUMAN-H2, HUMAN-H3 (retro: answered 2026-12-16 in the batch before T101, during the pause of 2026-12-16; recorded at 2026-12-21T17:47:56Z)
Signed by: the operator. Recorded by claude-code/claude-opus-5-5/xhigh, which does not sign.
