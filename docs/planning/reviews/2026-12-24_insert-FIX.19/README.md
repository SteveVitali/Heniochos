# FIX.19's insert — its review record

Inserted at T103g's close (6f88ef6c), by the coordinator, after a diagnosis and one fresh-context review round. The contract is `docs/tickets/107g_FIX.19__lv02-real-setup-and-preflight-order.md`.

- **`diagnosis-return-1.md`:** the diagnosis (claude-opus-5-5 at xhigh, Claude Code, verified from its transcript). It confirmed half A on the real backend: T103a's `withSources` drops `setup`'s request. With its trial diff, the real pre-flight ran all five jobs and failed only on a second defect, T103g's order check. It also traced half B (the run left unended by a setup refused after its header) without fixing it.
- **`diagnosis-half-A.diff`, `diagnosis-preflight-order.diff`:** its unapplied diffs, inputs to the worker, not binding forms.
- **`FIX.19-ruling-1.txt`, `FIX.19-ruling-2.txt`:** the coordinator's rulings. Ruling 1 sets the scope and routes half B to D-T94e-1's reading (5), REC.2's. Ruling 2 applies the review: the kept `resume` wrapped for INJ-02i, the paid job's bound, the no-ADR reasons, and the kernel log's stops.
- **`review-1.md`:** the fresh-context review (claude-opus-5-5 at xhigh, Claude Code, verified from its transcript). It returned REVISE, with one blocking finding (a mutant no case killed) and advisories, every change applied to the contract and its ledger lines.

Host paths are written `<repository>`, `<worktree>`, `<scratchpad>`, `<agent-skills>`, `<claude-home>` and `<home>`.
