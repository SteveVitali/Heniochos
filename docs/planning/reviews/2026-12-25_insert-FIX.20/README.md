# FIX.20's insert — its review record

Inserted at T103h's close (93f02664), by the coordinator, after a diagnosis and one fresh-context review round. The contract is `docs/tickets/107h_FIX.20__held-verify-ends-run.md`.

- **`diagnosis-return-1.md`:** the diagnosis (claude-opus-5-5 at xhigh, Claude Code, verified from its transcript). From code, it traced T103h's paid `b3` r5 400 to a verify hold that no input answers: the kernel closes the turn `awaiting_input`, reopens a `continue` turn with no message, and the request ends with the assistant's reply. It proposed option (a), the hold ending the run typed, and listed the other paths to such a request.
- **`diagnosis-a-kernel-hold-ends.diff`, `diagnosis-c-wire-check-optional.diff`:** its unapplied diffs, inputs to the worker, not binding forms; (c) is out of scope.
- **`FIX.20-ruling-1.txt`, `FIX.20-ruling-2.txt`:** the coordinator's rulings. Ruling 1 sets the scope (option (a), ADR-442, `kernel` 0.13.1, the two landed readings that change) and routes the other paths to REC.2 and the model-error-before-usage path to T105's line. Ruling 2 applies the review: the condition is no drafts and no feedback, carried on `Settled`; the design notes' citations; AC8's fixture restore; ADR-442's form; the version.
- **`review-1.md`:** the fresh-context review (claude-opus-5-5 at xhigh, Claude Code, verified from its transcript). It returned REVISE, with four blocking findings and nine advisories, every change applied to the contract and its ledger lines.

Host paths are written `<repository>`, `<worktree>`, `<scratchpad>`, `<agent-skills>`, `<claude-home>` and `<home>`.
