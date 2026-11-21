# Spec Amendment 2 and run-time insert T77a: fresh-context review record

Recorded 2026-11-21 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## What this commit holds

Spec Amendment 2 and the insert `docs/tickets/078a_T77a__budget-warned-tripped-and-released-kinds.md`, landed together on T77's close.
- **A2-01.** Three new C0 requirements, REQ-KRN-134 to -136, taken from the loop-control design note's text: `budget.limit.warned` at a declared warn fraction (default 0.8), `budget.guard.tripped`, and `budget.reservation.released` on the resume reconciliation. T77a makes the budget guard produce them, with stated bodies.
- **A2-02.** A clarification of REQ-ARCH-109. "Agent" or "AI agent" may be used, qualified on first use, on the root README, the public documentation pages and the repository description. The ban stays for the spec, API identifiers and package READMEs.
- **The digests.** The spec moves from `134431b2…8bfa` to `116c9cc4…fb36`. The record is `docs/2_canonical_spec_artifacts/a2-amendment-record.md`, the operator's words are in `a2-operator-answers.md`, and the recounted C0 paths are in `a2-c0-paths.txt`.

## The operator's answers

Received 2026-11-20T00:36:10Z through Claude Code AskUserQuestion:
- answer 3: "Insert one ticket (Recommended)";
- answer 1: "Allow in public prose (Recommended)".

Both are GATE DECISIONS rows in `docs/build/LEDGER.md`, verbatim, each with a retro clause.

## How it was written and reviewed

A drafter wrote the amendment and the contract in a fresh context, as a scoped decompose-spec mode=extend. Four read-only reviewers then reviewed them, each in a fresh context. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript. All four rounds read the repository at be015b1, T67's close.

| round | file | verdict | spec replay | contract (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 6 advisory) | `337052ed` | `8e615f2b` |
| 2 | `review-2.md` | REVISE (2 blocking, 8 advisory) | `eea85867` | `3d9b17b4` |
| 3 | `review-3.md` | REVISE (1 blocking, 3 advisory) | `116c9cc4` | `05380d44` |
| 4 | `review-4.md` | CLEAN (5 advisory) | `116c9cc4` | `788b8382` |

Round 4 returned CLEAN. The drafter applied its five advisory findings word for word, and none changed the spec text. The committed contract is `e074cc6e`, and the committed spec is `116c9cc4`.

## What the rounds changed

- **Round 1:**
  - the cited spec lines in generated files, and the C0 path counts, which became T77a's deliverable 0;
  - two new anchored operations in the coordinator's manifest generator;
  - A2-02's wording;
  - the durable reservation link.
- **Round 2:**
  - removed an ADR number from the spec text, which would have raised a build-memory warning;
  - added retro clauses and date placeholders for the commit date.
- **Round 3:** found two more checks that the amendment's moved lines turn red, the release-gates test and LV-11's `plat-411.generated-drift`.

## Expected at this commit

The commit's tree fails these checks until T77a's deliverable 0 makes them green:
- the registry, release-gates and evidence tooling tests;
- `pnpm registry:check`;
- the LV-11 checks `arch-121.registry-drift`, `plat-411.generated-drift` and `plat-401.coverage-join`.

T77a's own gate, and the coordinator's boundary at T77a's landing, must be fully green.

## Disclosures

- **Round 2** wrote a scratchpad copy of `LEDGER.md` and an `A2/__pycache__` directory, and deleted both.
- **Round 4** wrote its validator's default report outside its scratch directory, and deleted it.
- The other rounds wrote only their allowed scratch copies.
