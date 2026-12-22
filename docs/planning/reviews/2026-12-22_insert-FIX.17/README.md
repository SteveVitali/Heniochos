# FIX.17's insert — its review record

Inserted 2026-12-22T16:58:29Z at T102a's close (7b2e1b94), by the coordinator, after a diagnosis and one fresh-context review round. The contract is `docs/tickets/106a_FIX.17__scoring-run-without-network.md`.

- **`finding.md`:** T102a's worker's finding, from its run ledger (a K > 1 LV-03 job registered one subject run; the eval's report was refused `scoring_run_refused`).
- **`T102a-worker-ruling-1.txt`, `T102a-worker-ruling-2.txt`:** the coordinator's rulings that routed it to FIX.17 and recorded T102a's AC5 as met in what it reads, its scored report owed here.
- **`diagnosis-return-1.md`:** the diagnosis's read-only phase: the cause read from code (a host network grant compiles into the broker-less scoring run's verifier placement, which is refused `unenforceable_bound` at admission).
- **`diagnosis-return-2.md`** (SHA256 cb91446f7224586c93d707447cb1407d13b20c69a2a19cbbffa09a45eaf00808): its probes at T102a's close, unfixed and with the diff applied.
- **`diagnosis-diff.patch`:** the diagnosis's unapplied diff, an input to the worker, not a binding form.
- **`review-1.md`:** the fresh-context review (claude-opus-5-5 at xhigh, Claude Code, verified from its transcript): REVISE, two blocking citations and advisories, every change applied to the contract and its ledger lines.

Host paths are written `<repository>`, `<worktree>`, `<scratchpad>`, `<agent-skills>` and `<claude-home>`.
