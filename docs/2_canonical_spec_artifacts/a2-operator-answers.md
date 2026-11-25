# Amendment 2 — the operator's answers (verbatim; channel: Claude Code AskUserQuestion)

Copied by the Amendment 2 drafter on 2026-11-20 from the coordinator's decisions file, `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt` (a gitignored work path), SHA256 `3a93c468247952acdd84f57137ff8cccab470d98384fc8e0f4a0da507554cfae`. The answers were received at 2026-11-20T00:36:10Z, the AskUserQuestion tool_result entry's transcript timestamp in Claude Code session 4a8458b2-ffe3-4b5d-8922-5b9ce31e1298.

Each block below is a byte-exact copy of the named lines of that file. The `\"` sequences in answer 1's option text are the decisions file's own escapes of the quotation marks the option showed; they are kept so the copy stays byte-exact. Answer 2 (the code of conduct) is not part of Amendment 2 and is not copied here.

## The receipt and the context (lines 1 and 3)

````text
Operator decisions, received 2026-11-20T00:36:10Z in Claude Code session 4a8458b2-ffe3-4b5d-8922-5b9ce31e1298. The receipt time is the AskUserQuestion tool_result entry's transcript timestamp.

The context: the operator said "raise any blocking questions interactively with your recs and continue autonomously with the build". The coordinator then asked three questions in one AskUserQuestion call, each with the coordinator's recommendation first. The answers, verbatim:
````

## Answer 1: the bare word "agent" (lines 5–7)

Amendment 2 records its spec half only: the clarification of REQ-ARCH-109 (item A2-02). The DOC.3 and DOC.4 amendment notes are revised separately.

````text
1. DOC.3/DOC.4, open question A (the bare word "agent"): "Allow in public prose (Recommended)".
   The option read: "The landing README, docs pages and repo description may say \"agent\" or \"AI agent\", qualified on first use. The ban stays for the spec, API identifiers and package READMEs, where precision matters. This adds a spec clarification of REQ-ARCH-109 and amendment notes on DOC.3 and DOC.4."
   Facts given in the question: the A3 glossary bans bare "agent" for its four conflicting meanings (A3_ontology_seed.md:604, F15). The other banned and must-qualify terms were listed. Today the lint's target set is package descriptions, export names and package-level .md files only (tooling/glossary/lint.mjs targetSet), not the root README or docs/. The GitHub description and topics already use "agent".
````

## Answer 3: the unproduced budget kinds (lines 13–15)

Amendment 2 item A2-01 and the insert T77a record it.

````text
3. The unproduced budget kinds: "Insert one ticket (Recommended)".
   The option read: "Add a spec amendment with requirements taken from K1's text, and a small inserted ticket before T94 in which budget emits all three kinds with stated bodies. It's drafted through the usual scoped extend, with fresh-context reviews."
   The kinds are `budget.limit.warned`, `budget.guard.tripped` and `budget.reservation.released`. Their sources are K1_loop_control_envelope.md:870, :883 and :1090, and the X1r1 registry rows, owner `budget`. None of them is produced in packages/*/src. REQ-KRN-511 (LV-10, T105) consumes `budget.limit.warned` through T67's `budgetNotice` reader (D-T67-3).
````
