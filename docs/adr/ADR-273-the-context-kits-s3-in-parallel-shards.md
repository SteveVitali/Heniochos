# ADR-273: The context kit's S3 in parallel shards

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T82b
- **Requirement ids:** none stamped (a run-time insert). Related, not stamped: REQ-KRN-221 (CI-11a's kit run, T19's) and REQ-KRN-539 (STATE-PRES-1 at the context kit's S3, T76's). Both keep every case, under the same ids, in the one S3 stage.
- **Spec:** amends ADR-101 (how a verdict run elsewhere enters a report), ADR-255 (one deadline over several kit children) and ADR-266 (a crashed child's cause names its child); amends ADR-155's list of children outside the harness bound; T82 ruling 3 and ADR-271 as the trigger; T82b ruling 0

## Context

The unchanged `context` kit blocked three tickets' gates under load from outside the build. In T79's gate run 2 the state grid case timed out at 134,929 and 138,616 ms against 120 s. In T81's gates 1 and 2 the kit's child passed its then 180 s cap, named by ADR-266 as "code ETIMEDOUT, signal SIGTERM, status none, 180018 ms of a 180000 ms cap". In T82's gate runs 3 and 4, `packages/context/test/kit.test.ts`'s one case passed its 300,000 ms bound twice: it timed out on v26 at load about 55 and took 343,692 ms on v24 at load 55 to 60 (`docs/planning/work/BUILD/returns/T82-blocked-2.md`, SHA256 `8684fbeecacd155a48d3812b97eae3efd7b2b4cd339ed6d58ee7d698e2b00090`).

T82's ruling 3 (`docs/planning/work/_coordinator/2026-11-26-T82-ruling-3.txt`, SHA256 `d5b8e068a71e3b20fc48c829a2f444e6d3251fde35a078111ebbc968c5e4a7ab`) raised that case's bound to 600 s (ADR-271, 3394adf). This record answers the speed-up that ruling and ADR-271 scheduled. The operator's two answers are in `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `149bfa860b2698d04de3a03956be8f4041cad71178cca3d57f674eb9b7363750`:

- **Addendum 15, item 22**, received 2026-11-26T15:42:39.130Z: "Raise to 600 s, then speed it up (Recommended)". The option read: "One separate test commit in T82, with an ADR, raises that one test's bound from 300 s to 600 s, and the whole gate reruns, about 1.5 to 2 hours. I also schedule a small tooling ticket, after T82a, that runs the context kit's slow stage across several child processes, so its time stops growing with load."
- **Addendum 16, item 23**, received 2026-11-26T19:52:28.030Z: "Shards only, about 2× (Recommended)". The option read: "Run the kit's slow stage as parallel shards, with every case and case id unchanged and the merged report equal to today's. It stops if the measured gain is under its threshold. Budget about 650 lines. Bounds stay as they are." It corrects addendum 15's "so its time stops growing with load".

**The profile** (T82b's deliverable 0, before any code; one vitest process per line; `docs/build/runs/T82b.md` has every stamp):

| | v24.22.2 (load 26.4 → 23.6) | v26.13.0 (load 29.2 → 27.3) |
|---|---|---|
| the kit in-process | 81,520 ms | 44,039 ms |
| `state-pres.grid summarize-oldest/summarise` | 45,470 (55.8%) | 18,455 (41.9%) |
| `compact.knobs-are-declared-and-effect-tested` | 6,962 (8.5%) | 6,653 (15.1%) |
| `state-pres.grid summarize-oldest/evict` | 6,673 (8.2%) | 2,996 (6.8%) |
| `summarise.the-stub-cells-apply-nudge-and-resume` | 3,237 (4.0%) | 2,551 (5.8%) |
| the other 56 owner scenarios | 16,871 (20.7%) | 12,080 (27.4%) |
| S2, the obligatory S3 cases, S4 and the runner | 3,307 (4.1%) | 1,305 (3.0%) |

A child's start-up, measured directly (three children that import testkit and the transpiled kit and run no stage), had a median of 356 ms (v24) and 446 ms (v26).

## Decision

1. **The partition** (`packages/context/test/kit.ts`, `shards`, literals). Three shards, because three equals two on v24 and beats it on v26:
   - shard 1, the summarising grid case alone (55.8% / 41.9% of the kit, v24 / v26);
   - shard 2, the kit's first 40 scenarios in kit order: T52's, T66's, T67's and T75's cases (21.7% / 32.3%);
   - shard 3, the other 19: T75a's and T76's STATE-PRES-1 and block cases, the eviction grid among them, and T76a's summariser cases (18.4% / 22.8%). They all share the `blockTrace` memo, so it is computed once.

   No owner scenario stays in the main run. The projected critical path (the longest shard plus its start-up, then the main run's share plus its start-up) is 0.604 of the unsharded kit on v24 and 0.464 on v26. That is above two-thirds on neither line, so the plan's stop rule did not fire.
2. **The runner's shard form** (testkit 0.10.0, `src/kit.ts`). It amends ADR-101: a verdict run elsewhere enters S3 as S0 and S1 enter their stages.
   - `StandaloneKit.shards` is the declaration: a list of shards, each a list of owner scenario ids.
   - `runShard(kit, index, options?)` runs one shard's scenarios alone, as S3 runs them: each on a fresh fixture, then each fixture's events checked for the namespace and the event envelope. It returns a JSON `ShardResult`: the kit's identity digest (over its part, tier, namespace, scenario ids and declaration, so two member kits of one part never take each other's), the shard index, and per scenario in kit order its assertion before any quarantine and its namespace and envelope findings. A throw outside a scenario returns `threw`. It is an async export (REQ-DX-129).
   - `RunOptions.shards` carries the results. S3 takes each declared shard's verdicts from its one matching result, positionally in the kit's order, and runs the scenarios in no shard itself. It applies the kit's dated quarantine records at its own instant through the same path, and places each taken scenario's findings at its fixture's slot in the event scan. So the merged report equals the in-process one in every member but `at` and `runtime`.
   - **Not-run, never a pass.** A declared shard with no result makes its scenarios not-run `blocked` (`shard-result-not-supplied`).
   - **Named failures.** A declaration with an unknown id, an id twice or an empty shard fails `s3.shard-declaration` (`shard-scenario-unknown`, `shard-scenario-repeated`, `shard-empty`), and every scenario then runs in-process. A result that does not match fails `s3.shard <n>`: `shard-result-foreign` (another kit's, the same part included), `shard-result-unexpected`, `shard-result-repeated` and `shard-result-ids-differ`. Such a result is not taken.
   - **A shard run that threw** outside a scenario makes S3 `s3.contract kit-case-threw` alone, as an in-process throw does.
   - Without the option every scenario runs in-process, and a kit with no declaration or a valid one reports as before.
   - `KIT_VERSION` follows to 0.10.0, so every report's `kitVersion` reads 0.10.0. Addendum 16's equality is with the unsharded run on the same testkit.
3. **CI-11a's form** (`tooling/kits/standalone.mjs`, `tooling/graph/example-run.mjs`).
   - `runKit` is async. It reads the shard count from the `kit` export's `shards` array literal with the TypeScript parser. A kit that declares none, or whose literal it cannot read, runs in one child as before, with its result unchanged. A miscount cannot pass: a declared shard with no result is not-run, and a result for an undeclared one fails S3.
   - It transpiles the kit once (`transpileInto`), starts the shard children (`startChild`, over the transpiled directory) and reads S0, S1 and the subject while they run. It then starts the main child, which takes the shards' results as S0 and S1 are taken.
   - **The concurrency.** At most `MAX_KIT_CHILDREN` (3) shard children run at once, never more than w (T37a's per-task vitest worker count: a positive `VITEST_MAX_WORKERS`, else `chooseBound`'s derivation, 3 on this host) or the declared shards. When the least of the three is 1, the kit runs in one child.
   - **One deadline** (amends ADR-255). The whole run, shards and main child together, takes at most the kit's cap, `KIT_CHILD_TIMEOUT_MS` (300,000 ms, unchanged), from the first child's start. Each child runs under what is left, so no kit gets more time than a one-child run had.
   - **S2's probe** covers every child. Each shard child reports its probe codes, never its module list. The main child's `s2.module-load` is the union of every child's codes, each once: the main child's own first, then each shard's in declaration order.
   - **A crash** (amends ADR-266). A child that prints no report, or that reports its own failure, fails the run as one child's does today (`kit-run-crashed`, or its reason). It is never a not-run and never a pass. The first failed child ends the run: the children still running are ended and not named, and no further child starts, the main child included. For a kit that declares shards, the cause gains `child` (`main` or `shard <n>`), and its `cap` is that child's own timeout. `causeText` and the finding record (`REQ-KRN-221`, the reason and the kit's path) are unchanged.
   - For a declaring kit, the result carries each child's `from` and `to` milliseconds, for the times every gate records.
   - `runKit` keeps no per-part state: each call runs one kit file under that kit's own deadline and cap of 3, so T82c can run each member kit of a part through it, one after another.
   - The test-only `unsharded` switch runs a declaring kit in one child, for the comparisons. ADR-255's guard holds every kit child to the kit cap's deadline, holds that no production caller passes `cap` or `unsharded`, and now lists `tooling/kits/parser-admission.mjs`.
   - **ADR-155's list.** Its consequence "Children that tests spawn are outside the bound" gains these kit children. Its trigger "a ticket takes ownership of the children that tests spawn" fires for them only: they are capped at 3 of one kit at once and never more than w. ADR-155 itself is not edited.
4. **The package suite** (`packages/context/test/`). `kit.test.ts`'s one case becomes a main case, `kit.shard-1.test.ts` to `kit.shard-3.test.ts` and a partition test. Vitest's own forked pool, bounded by `VITEST_MAX_WORKERS`, runs the files as separate processes, and no test spawns a child.
   - The main case runs a copy of the kit with no declaration whose scenarios are those in no shard (none). So it runs S2, the obligatory S3 cases and S4.
   - Each shard file runs its shard through `runShard` and asserts each scenario passed, by id in kit order, with no namespace or envelope finding.
   - The partition test holds one file per declared shard, each running its own shard. It holds the summarising grid case alone, at most 3 shards, and each owner scenario run once across the files. Each case keeps ADR-271's 600,000 ms. The `test` script is still `vitest run`, with no vitest config.

## Consequences

- **What it can and cannot buy.** Parallel children divide the critical path; they do not make the time independent of load. Under fair scheduling, a kit split into k shards gets about k times the CPU share. Its time still grows with load, divided by at most k, and it never falls below its largest single case. The case ids stay as they are, so the summarising grid case sets the floor: 42–56% of the kit in the profile. The expected gain is about 2× at best, and more shards buy nothing.
- CPU work is unchanged beyond each extra child's start-up. The peak rises from one kit process to at most three, for about half as long.
- **The times after** (AC6; `docs/build/runs/T82b.md`), three alternating pairs through `runKit` per line at load about 5:
  - v24.22.2: unsharded 10,752, 10,627 and 10,528 ms against sharded 5,268, 5,327 and 5,367 ms, ratios 0.490, 0.501 and 0.510, median **0.501**. Shard 1 took about 4.6 s, shard 2 3.4 s, shard 3 2.8 s and the main child 0.33 s.
  - v26.13.0: 10,022, 9,856 and 9,871 against 4,889, 4,855 and 4,885 ms, median **0.493**.
  - Each pair's reports were equal byte for byte but `at` and `runtime`. At most 3 kit children and 6 `node` processes ran at once.
  - One earlier pair at load 31 to 47 gave 75,415 against 162,133 ms (0.47).
- No bound moves: `KIT_CHILD_TIMEOUT_MS`, `CHILD_TIMEOUT_MS`, `KRN_221_TIMEOUT_MS`, `WHOLE_TREE_TIMEOUT_MS`, `TEST_TIMEOUT_MS`, the kit case's 600,000 ms (ADR-271) and the pairing and grid cases' 300,000 ms (ADR-267). Restoring ADR-271's 300 s and ADR-267's kit cap is the coordinator's and the operator's later decision. ADR-271's revisit trigger ("or the speed-up ticket landing") fires with this record.
- Only `context` declares shards. krn-221 still runs its kits one after another.
- testkit 0.10.0 is breaking-sized, as every testkit bump is (its `KIT_VERSION` literal) and as new optional members on an exported interface size. Every testkit edge is `workspace:*`, so no range moves.

## Alternatives considered

- **A merge in tooling, with testkit unchanged.** Shard children would run a stripped kit, and tooling would splice details. That copies the runner's S3 rules (quarantine, event order, folds) outside the runner, and a stripped kit fails `s3.refusal` with `refusal-case-missing`. Rejected: one merge path, in the runner, tested once.
- **A pool child or grandchildren, with `runKit` kept synchronous.** Children outlive a killed parent unless each handles signals, and S2's probe would have to gather loads across a process tree. Not preferred.
- **Splitting the summarising grid case** into per-stub or per-trigger cases. It changes case ids and D-T76-2's closing check, and the operator chose shards only (addendum 16).
- **Raising bounds again, or a cheaper battery.** The first is ADR-267 and ADR-271's road. The second was ruled out at T76a (ADR-255).
- **Two shards.** On v24 they project the same as three, because the grid case is the floor there; on v26 they project 0.595 against three's 0.464.

## Revisit trigger

Reopen when, at any measured load, the context kit's critical path is above two-thirds of its unsharded time, or a new case outweighs the summarising grid case.
