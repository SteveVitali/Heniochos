# ADR-255: The conformance kit child's cap

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T76a
- **Requirement ids:** REQ-KRN-221 (CI-11a's kit runs), REQ-KRN-539 (STATE-PRES-1 as the context kit's S3); amends T19's runner (ADR-101) for kits only.
- **Spec:** none names the cap. The 60 s was T18's tooling default for the child that runs an example (`tooling/graph/example-run.mjs`), and T19's kit runner reused it.

## Context

CI-11a's `runKit` runs a part's kit in a fresh child through `runInChild`, whose one `spawnSync` had `timeout: 60_000` for every caller: examples (R9), composition censuses and kits. At T76a's plan check the context kit took 45,449 ms through `runKit` (2026-11-20T22:16:37Z, load 34.1 → 38.2), and the summariser's stub grid alone took 32,495 ms more (120 runs, load 34.6 → 39.1). That projects to about 80 s. Coordinator ruling 1 for T76a tried a cheaper runner with unchanged results. The measured floor showed that no test-side speed-up could bring the kit under 45 s: about 53 s in-process at load about 40, with every test-side cost removed. The coordinator put the cap to the operator.

## Decision

- **The operator's answer**, received 2026-11-20T22:40:47Z, verbatim: "Raise the cap to 180 s (Recommended)". The option read: "Change the kit child's timeout to 180 s for every kit, recorded in an ADR, with each kit's time still measured and reported. That leaves room for this machine's load, which often runs at 40–150. A small change, and it keeps all the summariser tests in the kit."
  - Source: `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, addendum 6, SHA256 `2a72013eea02c88cf2080691d4ac89057f25f0223e91cea07c05d8e89ea62436`.
  - Recorded by coordinator ruling 2 for T76a, SHA256 `109acf1a37deeefd7809d4fe98c9883b5f49bac60291ba4aad4116665cfabfc6`.
- **The code.** `runInChild` takes a `timeout`, defaulting to `CHILD_TIMEOUT_MS` (60,000 ms). `runKit` passes `KIT_CHILD_TIMEOUT_MS` (180,000 ms). The example runner and the composition census keep the default.
  - `tooling/test/standalone.test.mjs` ("the kit child's cap") holds the three call sites.
  - `tooling/test/documents-example.test.mjs` now reads the example's cap as the named default (converted in its own commit, 1ab18ff, BM-TEST-01).
- **Kit time is still measured.** Each later kit change records the context kit's time through `runKit`, with `uptime`, at its plan stage and final gate. Above 120 s (two-thirds of the cap) at any measured load, the worker stops and returns CHECKPOINT-READY.
- **Measured at T76a.** Through `runKit`, S0 to S4 passed:
  - 65,123 ms at 2026-11-20T23:01:52Z, load 47.3 → 39.2, with S1 red before `pnpm api`;
  - 87,520 ms at 2026-11-20T23:04:02Z, load 36.8 → 45.2.

  The final gate's reading is in `docs/build/runs/T76a.md`.

## Consequences

- A kit can run up to three times longer before CI-11a reports `kit-run-crashed`. The 120 s stop line keeps a margin for this machine's loads.
- krn-221 runs every kit in sequence, so its duration grows with the context kit's. It stays on ADR-214's closed whole-tree list under the 600,000 ms bound, and its time is recorded at each final gate.
- Examples and censuses keep 60 s. The documents example's margin (ADR-214) is unchanged.

## Alternatives considered

- **A faster battery runner with unchanged results** (ruling 1, option 3). The test-side floor was above the stop line, and a `src` cost-only change (ADR-254's REC.2 note) was out of scope.
- **Keeping the stub cells out of the kit** (option 4). It weakens REQ-KRN-539's "kit S3 scenario"; rejected.
- **Splitting the kit's S3 across children** (option 2). It is tooling work for its own insert.

## Revisit trigger

Reopen this decision when any of these happens:
- the context kit, or any kit, takes more than 120 s through `runKit` at any measured load;
- krn-221 nears ADR-214's 400 s reopen clause;
- T106's runner pipeline measures the kits on the operator's runner.
