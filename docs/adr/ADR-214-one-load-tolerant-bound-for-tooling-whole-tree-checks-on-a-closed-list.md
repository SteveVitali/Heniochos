# ADR-214: One load-tolerant bound for tooling's whole-tree checks, on a closed list held by a guard (amends ADR-197)

- **Status:** Accepted
- **Date:** 2026-11-17
- **Ticket:** T60a
- **Requirement ids:** none (a run-time insert); related, not stamped: REQ-PLAT-100 (ADR-197's)
- **Spec:** amends ADR-197; ADR-155; T34a's test-bound rule (chain notes, "Load-independent tests (T34a)"; T34a wrote no ADR); the T60a contract, deliverables 1–5

## Context

In the final gates of T47, T52, T53, T56a, T57, T58, T59 and T60, runs failed because the same whole-tree tooling cases ran past their bounds. Load from work outside the build ran at 28–135 on 12 CPUs, and four tickets were blocked. At a load below 15 these cases take 8–40 s. The worst duration on record is the schema-pipeline regeneration case at 354,340 ms (T56a, load 41–51; runs/T56a.md:81). Each file chose its own bound (`HEAVY` 60 s or 120 s, literal `120_000`, a describe option), under no rule. The documents example parsed at documents-yaml's 1,000 ms default deadline, so it failed R9 and the standalone-set check under load (runs/T52.md:111, T57.md:101, T58.md:106). ADR-197 keeps a test's own bound, and it rejected raising individual heavy tests' bounds as the general fix, because "the next heavy case fails the next gate". Its revisit trigger names package suites. Tooling is not a workspace package (pnpm-workspace.yaml:4–6), and its own slowest cases already run past 120 s.

## Decision

- **One bound.** `WHOLE_TREE_TIMEOUT_MS` = 600,000 ms, exported from `tooling/test/whole-tree.mjs`. Its basis is the worst whole-tree duration on record, 354,340 ms, with 1.7× headroom.
- **A closed list.** `WHOLE_TREE` in the same module holds 26 entries: 22 cases and 4 `beforeAll` hooks. Each entry names:
  - its file under `tooling/test/` and its describe path;
  - the case's exact title, or the hook's kind;
  - its reason, whose first word is the work: builds, packs, regenerates, derives, scans, runs or starts;
  - the measurement that admits it.
- **The list rule.** A case or hook joins only when it does whole-tree work and was measured over 30 s, in a ticket's runs or a recorded gate log; the entry cites that record. A hook's measure is its file's duration over its cases' sum, since vitest prints no hook time. A slow case that is not whole-tree work stays off, and its run ledger records it. T60a settled its candidates this way (runs/T60a.md):
  - These joined: adoption-graph's tree case, schema-pipeline's namespaced pairs case, the real-tree standalone-set run, and both AC1(b) cases and AC3 of schema-naming. Each is whole-tree work measured over 30 s. The AC1(b) case recorded at 128,903 ms is the second ("the check fails…", runs/T52.md:122).
  - These stayed off: api-report's subpath case, which works on a fixture workspace, and pack.test.mjs's top-level hook, at 3.4 s over its cases.
  - Every other tooling case and hook keeps its own bound, at or below `TEST_TIMEOUT_MS` (120 s).
- **The guard** is `tooling/test/whole-tree.test.mjs`. It parses every module under `tooling/test/` with `ts.createSourceFile`, using the workspace's `typescript`, and runs none of them. It resolves bounds by vitest 5.1.0's runner (`run.CjdgFZiW.js`):
  - **A case** takes its numeric third argument or a `{ timeout }` second argument. Otherwise it takes the option of the nearest enclosing describe that sets one, since a describe inherits its parents'. Otherwise it takes `TEST_TIMEOUT_MS`.
  - **A hook** takes its own second argument only, because `beforeAll(fn, timeout = getDefaultHookTimeout())` never reads a describe option. Otherwise it takes the config's `hookTimeout`.
  - **A bound** is a numeric literal, a module `const`, or the imported constant, with aliases followed.
  - **Matching.** It matches calls by their `vitest` import, never by name.
  - **It fails** when a listed entry does not use the bound, when an unlisted case or hook uses it or sets more than 120 s, and when an entry matches no call or more than one. It also fails on an options object in a test's third position, on any other test or suite call (`it.skip`, `test`, `suite`, `describe.only`, an alias of `it`), and on a bound of any other kind.
  - Nine in-memory mutations each fail it with exactly the findings they target.
- **contracts' schema walk** (`packages/contracts/test/schemas.test.ts:31`) moves from 30_000 to 120_000, as `approval.test.ts:121` does. It walks schemas in memory, which is not whole-tree work, so it stays off the list.
- **The documents example declares its deadline.** `examples/documents/frontmatter.ts` builds its parser with `deadlineMs: 20_000`, which is inside the knob's 1–60,000 range and not its 1,000 default. The README's embedded copy changes in step. The runner, `runInChild` and `adopt(seams)` are unchanged.
  - **The arithmetic.** `runInChild` caps the child at 60,000 ms (tooling/graph/example-run.mjs:84). The example parses twice (frontmatter.ts:16–17), so the parses take at most 2 × 20,000 = 40,000 ms. That leaves a margin of 20,000 ms, which `tooling/test/documents-example.test.mjs` requires (`MARGIN_MS`).
  - **What the margin holds.** It holds the child's start, its module loads, the bare loop's run, and each worker's start, because the deadline starts only at the worker's `online` event (packages/documents-yaml/src/bounded.ts:47).
  - **Ample per parse.** 20,000 ms is 21 times the slowest parse on record, 949 ms at load 63 (runs/T52.md:111).
  - **Why it sits below T34a's 30,000 ms test floor.** Two parses at that floor would equal the cap and leave no margin. The floor binds the documents kit's test parsers (packages/documents-yaml/test/bounds.ts), and the sample is not one of them.
  - **Why this suits an adopter sample.** The sample's subject is adoption, not the deadline, which is T34a's rule. A parser of untrusted input states every bound it runs under, and the sample now shows the deadline knob in use. The production default stays 1,000 ms; that is D-T34a-1, REC.2's question.
- **ADR-197's rejected alternative, answered.** ADR-197 objected that raising bounds one case at a time lets the next heavy case fail the next gate. The closed list and its measured-over-30 s rule admit that next case, with a cited measurement. The guard holds every bound to the list, so no case takes a long bound outside it.
- **ADR-197's revisit trigger** names package suites only, so it does not cover tooling's cases. The reopen clause below is tooling's own.
- **How T34a's rule applies.** A whole-tree check is not about time, so outside load should not fail it. It still bounds runaway work, at 600 s, and it still fails on its findings. The chain notes need no change beyond the drafted line that every final gate records each listed case's duration, each listed hook's file duration, and the command's start and end loads.

## Consequences

- A listed check fails by time only past 600 s. Every other tooling case keeps its bound, and no assertion changed.
- A gate whose listed cases run long under load takes longer to finish, rather than failing.
- **Residuals, unchanged.** These child caps sit on the listed paths, and a kill there reads as a failed run or `probe-error`, not a timeout:
  - `runInChild`'s `timeout: 60_000` (example-run.mjs:84), on every example and kit child;
  - contracts S0's 30 s probe (kits/contracts-s0.mjs:178), on krn-221's path (kits/standalone.mjs:31) and the adoption-graph tree path (graph/gate.mjs:196).
- A new whole-tree case that runs past 120 s must join the list with its measurement. Until then, the guard refuses a long bound on it.

## Alternatives considered

- **Raising `TEST_TIMEOUT_MS` or tooling's config.** Rejected. It would lengthen every case's bound, and ADR-197's default is out of this ticket's scope.
- **Keeping the per-file bounds.** Rejected. They follow no rule, and gates kept failing on them.
- **Waiting for low-load windows.** Rejected. Each block cost hours, the windows closed during gates (T60's second gate), and the operator said of load "who cares about that, just continue".
- **One build in place of two in the regeneration case.** Rejected here. It changes a case's work, which is out of scope.
- **A deadline channel from the example runner.** Rejected. The runner gives an example none, and two runners (R9 and the standalone-set check) run the example. A declared deadline serves both unchanged.

## Revisit trigger

Reopen this decision when any of these happens:
- a listed case runs over 120 s in a gate command whose recorded start and end 1-minute loads are both below 15;
- in such a command, a file that holds a listed hook runs more than 120 s over its cases' sum;
- any listed case runs over 400 s at any load;
- LV-11 runs for the first time on T106's local-runner pipeline.
