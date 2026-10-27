# Injection-defense acceptance routing failure

Recorded: 2026-10-27T01:18:24Z

Fresh read-only native reviewer `01a17ae4-9941-7172-aaad-0ef7b3bb852a` was independently verified as gpt-6-astra xhigh with full access. Frozen primary `docs/design/S5_injection_ifc.md` has SHA-256 `9ad12288cac1f114ff41f692baa45ca71f41ffed72db8dd8545f8ce0fbed3c27`. Initial verdict: **8 PASS, 0 PARTIAL, 1 FAIL**. Acceptance is blocked until routing is repaired and verified. The original note remains frozen.

Groups 1–8 passed: threat model; independently blocking C0/C1 design; primary-paper assumptions and empirical scope; provenance propagation; current recipient-bound disclosure and races; standalone contracts and honest coverage; evaluation/statistical scope; and evidence maturity. The reviewer independently read cited primary sources and cross-note contracts, checked all CSV mirrors and 18 citations, and recomputed 35 requirements, 18 unrun planned cases and 33.77 elapsed minutes. These are design and source checks, not executed defense evidence.

Group 9 failed: `docs/planning/tools/coordinator/rows.mjs` routes only `open` or `defer`, while six submitted `adapt` rows name unfinished work. Required last-row statuses after the repair:

| Finding | Status | Remaining responsibility |
|---|---|---|
| FND-S3-010 | open | X3 engine/conformance; X4 utility/effect evidence |
| FND-S3-011 | open | X1 vocabulary; X3 closed-path admission; X4 evidence |
| FND-S3-012 | defer | Preset integration and utility work; prior owner history |
| FND-S6-004 | open | K5 foreign configuration imports; provenance and integration |
| FND-W1-008 | open | X3 join integration; X4 boundary probes |
| FND-I1-008 | open | X1 vocabulary; X3 integration; X4 invariant evidence |

All eight original claim strings and history prefixes were preserved. Append-only corrected copies must also retain the complete submitted contributions, evidence and landings. The other two `open` to `defer` proposals remain discoverable. S5r1 is a separate repair of this frozen return; its prerequisites are the accepted authority, credential and tool contracts, avoiding a dependency on acceptance of the return it must repair. S5 remains unaccepted, so architecture convergence remains gated by it.

The reviewer also endorsed the explicit statistical limitation in section7: ordinary Wilson intervals assume independent Bernoulli observations. Pooled adaptive attempts or fractional case means are not those observations. Route the broad experiment-note wording to X3/O1 for a justified case-aware method before confirmatory use; descriptive reporting remains permitted without nominal coverage claims. Primary source read independently: [statistical paper, section3.2 and AppendixA.2](https://arxiv.org/html/2503.01747v3). This is a qualification, not an executed coverage experiment.

No paid call, runtime experiment, installation, Docker operation, shared-state write by the reviewer or product implementation occurred. No operator decision is required for this authorized repair.
