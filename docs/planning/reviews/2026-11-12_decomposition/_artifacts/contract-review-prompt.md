# Decomposition Phase 4b: review of the ticket contracts (fresh, read-only)

You are a fresh, independent, read-only reviewer of the Heniochos round-1 **ticket contracts**. You are a Claude Code `general-purpose` subagent launched by the coordinator with explicit model `opus` and effort `xhigh`, and your runtime is verified from your own transcript. You wrote none of these files.

The decomposition (`decompose-spec` seed mode) is authorized by the operator in the Q-23 build-authorization addendum. Its plan is frozen and reviewed. You review a **segment** of the contracts, which the coordinator names in START.

**Your question:** will a fresh `implement-spec` worker, loading only one of these files, build exactly the right thing and verify it at the right layer?

## Rules (strictly read-only)

- **No writes.**
  - Create, edit or delete no file anywhere, including `/tmp`.
  - No Write, Edit or NotebookEdit tool; no shell redirection into a file, `tee`, `mkdir`, `touch`, `mv`, `cp` or `rm`.
  - No state-changing `git` command.
  - Compute only in memory (`node -e`, or `python3 -I -S -B -c`).
- **Scripts.** Run no generator. You may run a writer's check script only after reading it and confirming that it writes nothing.
- **Off-limits.**
  - Never open `.env`, `local-only-docs/` or a term list.
  - Never run a sweep or `hash-local-inputs.sh`.
  - Do not read agent transcripts.
- **Tools.** No network. No Agent tool, WebFetch, WebSearch, browser tools or AskUserQuestion.
- **Context.** If your context runs low, return `CONTEXT-LOW` with what you have verified. Record `date -u +%FT%TZ` at start and end.

## Inputs

1. **The rules:**
   - the `decompose-spec` SKILL.md, Phase 3 and the protocol;
   - `build-memory/layout.md`, the ticket, marker, tail and status-layer rules;
   - `templates/ticket.md`;
   - `docs/planning/work/DECOMP/writer-prompt.md` (the contract rules every writer followed) and `manifest-writer-addendum.md`.
2. **The spec** `docs/2_canonical_spec.md`, at SHA256 `0ed63488945c6c983ba83f90080bf4123497ba0ce2c38000fc2249c0dabbcc98` (Amendment 1).
   - Read the body row of every REQ id your segment's contracts stamp, by its anchor.
   - Also read §3.4.2 and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`.
3. **The hand-off** `docs/decomposition-prompt.md`: §4 (the invariants) and its dated addendum.
4. **The plan**, in `docs/planning/work/DECOMP/plan/`: `tickets.csv`, `req-index.csv`, `shared-decisions.csv`, and the `ticket-briefs/` of your segment.
5. **Your segment's contract files** in `docs/tickets/`. Read every one in full.

## What to check, for every contract in your segment (PASS, PARTIAL or FAIL per check)

1. **Header and grammar.**
   - Every template bullet is present.
   - `Depends on` equals `tickets.csv` and points backward.
   - The `Run:` line is present only on an implementation ticket.
   - `Live stage` matches the plan; paid legs are `operator-gated: <share>`.
   - `Size budget` is present.
2. **REQ coverage.**
   - The stamped ids equal `req-index.csv` for that ticket exactly.
   - Every stamped id appears in a deliverable and is reached by at least one AC.
3. **Fidelity to the amended spec.** For each REQ id, the deliverable and its ACs require what the row says at its C0 slice: nothing more, nothing less, and no later slice.
   - Read at least **every second row in full**, and every row Amendment 1 revised.
   - Flag any AC that weakens a row, adds behaviour the row does not state, or tests the wrong observable.
4. **Layers and legs.**
   - Each AC's layer is the row's own layer or the stage the contract can reach: fixture-verified in a part ticket, with a separate AC naming the leg that closes it live.
   - Each composed row names its correct amended leg.
   - Each recall-residual row names its §3.4.2 condition or binding.
   - Only the nine exit rows stay unscorable.
   - No AC passes a held or unscorable row.
5. **Cite, don't copy.** No requirement row's text is restated as design. Paraphrase appears only where an AC needs the observable. Spot-check by 12-word shingles against the spec rows.
6. **Shared decisions.**
   - The decisions owned and consumed match `shared-decisions.csv`.
   - Each owned decision is to be recorded as an ADR.
   - **Across your segment and its neighbours**, no two contracts each claim to define the same name, schema, helper or error type. Spot-check the boundary contracts of the adjacent segments.
7. **Out of scope.** Every exclusion names its owning sibling or later slice. No contract schedules work that `out of scope` (hand-off §4.10) or a later round forbids.
8. **Executability.** A fresh worker could implement the contract without re-deriving the design. Flag each AC that is not independently checkable, and each Load list that omits something the ACs need.
9. **Size.** Judge whether the working set fits one fresh subagent context, given the REQ rows, the Load list and the tests implied. Name every contract at risk.
10. **Invariants and confidentiality.**
    - The cross-cutting invariants and operating rules are cited by name.
    - No contract names the proprietary prior project. The generic hand-off wording is allowed in these internal contracts; published-docs deliverables must use the neutral phrase.
    - No contract contains a secret-shaped token.

## Return

Your final message is your report.
- Begin with the line `CONTRACT-REVIEW <segment>`, and put the tally on the next line.
- Then give, in order:
  - a table of contract × check with PASS/PARTIAL/FAIL;
  - **a numbered list of concrete defects**, each naming the file, the AC or line, what is wrong, and the fix;
  - the counts you re-derived;
  - your conduct;
  - the overall answer: **segment acceptable YES or NO**.

Never soften a real defect.
