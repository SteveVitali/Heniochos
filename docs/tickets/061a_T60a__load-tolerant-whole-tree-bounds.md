# T60a — Load-tolerant bounds for whole-tree checks

- **Sequence:** 61a of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T60
- **Run:** `implement-spec spec=docs/tickets/061a_T60a__load-tolerant-whole-tree-bounds.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 400 changed lines excl. generated/fixtures (the ADR counts, as T37a's did)

## Goal

Give every tooling case and hook on a closed list (deliverable 2) one stated, load-tolerant bound, kept in one place and held by a guard. The list holds whole-tree checks: cases and hooks that build, pack, regenerate, derive, scan or run the real tree, or a copy of a package, or that start gate processes. Every other tooling case and hook keeps its own bound, at or below ADR-197's 120 s default. Also fix the documents example's 1 s parse deadline, which an OPEN FINDING asks the coordinator to route if it fails again.

No assertion changes. A whole-tree check stays a check: it still fails on its findings, and still fails by time past its new bound. A numeric tripwire replaces the watched finding this ticket closes. The aim is that machine load from outside the build stops failing gates whose tests are not about time.

This ticket was inserted at run time after T60. Re-confirm each point below at build time.
- **The failure record.** In the gates of T47, T52, T53, T56a, T57, T58, T59 and T60, at least one run failed because the same whole-tree cases ran past their bounds. The load averages were 28–135 on 12 CPUs, from work outside the build. At T52, T56a, T59 and T60 that blocked the ticket. At a load below 15 the same cases take 8–40 s: the regeneration case 22.8–33.6 s at T56a–T59, and krn-221 19–23 s. One exception: the regeneration case took 95,841 ms in T60's final gate, at load 6.88 → 17.10 (`runs/T60.md`).
  - **schema-pipeline** (`tooling/test/schema-pipeline.test.mjs`).
    - The regeneration case (:57) works on a copy of `contracts`: its hook builds it with tsc the first time (:54), the case builds it again (:61), and it starts four gate processes. Its durations:
      - T47: 137–145 s;
      - T52: 273,952 ms;
      - T56a: 174,221 and 354,340 ms;
      - T57: 197,139 ms;
      - T58: 332,758 ms;
      - T59: 257,825 ms;
      - T60: 150,397–239,713 ms.
    - Its other cases took 120–182 s across T52, T56a, T57 and T59: :27 (the real tree has no drift), :68 (a hand-edited generated schema) and :82 (an unregistered TypeBox definition).
    - Its `beforeAll` at :49–55 runs the tsc build that :61 repeats.
  - **schema-naming** (`tooling/test/schema-naming.test.mjs`).
    - Its cases took 125–235 s across T52, T56a, T57, T58, T59 and T60: AC1(b) (:300 or :305; the records give only the prefix, so settle which from the logs; its reason is that it scans the real tree's derivation) and AC4 (:324). Also :311, :356 and :361, at 30–72 s in T60's second-gate logs.
    - Its `beforeAll` hooks:
      - :294–298 derives the real tree, and AC4 runs the derivation three times;
      - :252–263 builds a fixture with tsc (:262);
      - :338–345 copies `contracts` (:339).

      Each entry's reason says which.
  - **api-report** (`tooling/test/api-report.test.mjs:93`, the real tree): 128–159 s.
  - **Real-tree passes:**
    - release-gates.test.mjs:15 ("passes over the real tree, with each generator's state"): 122–164 s;
    - census.test.mjs:33 and :63: 120,897 ms at T52, timeouts at T58, and 65–73 s in T60's second gate.

    release-gates.test.mjs:51 and versioning.test.mjs:70 run under 4 s and are not candidates.
  - **deprecations** (`tooling/test/deprecations.test.mjs:48`, which lints the real tree): 140,546 ms (T57).
  - **krn-221** (`tooling/test/standalone.test.mjs:38`, every part's kit): 123–168 s across T52, T53, T56a, T57, T58, T59 and T60.
  - **Candidates the worker settles and records:**
    - adoption-graph.test.mjs:87 "passes on the tree…": 36.9–56.6 s in T60's logs, and 50,882 ms in T52;
    - schema-pipeline.test.mjs:98, the namespaced pairs case, which also checks the real tree: 33.0–58.5 s;
    - api-report.test.mjs:37: 31,795 and 41,534 ms;
    - standalone.test.mjs:98, the real-tree standalone-set run: 41,948 ms at T57 (`runs/T57.md:101`).
  - **R9** (`tooling/test/examples.test.mjs`, own `HEAVY` bound of 60 s at :33):
    - the index case (:36, bound at :48): 67 s at T59, 7.6 s at low load;
    - "a landed example whose run fails…" (:124): 64,404 ms at T59, and 14–50 s in T60's logs.
  - **The documents example.** `examples/documents/frontmatter.ts:14–15` builds its parser with documents-yaml's 1,000 ms default deadline (it already sets `maxBytes`). It failed in two gates:
    - in R9's run (`tooling/graph/examples.mjs:77–79`, `r9.example-run-failed`), in T52's second gate, T57's first and T58's first (twice, `runs/T58.md:106`);
    - in the standalone-set check (`tooling/kits/standalone.mjs:260–261`, `adopter-run-failed`), at T57 (`runs/T57.md:101`).

    LV-11's dx-150 and arch-901 run it too. This is the OPEN FINDING of 2026-11-16, owned by the coordinator.
- **The bounds are scattered.** Each file picks its own bound:
  - `HEAVY = 60_000` in examples.test.mjs:33;
  - `HEAVY = 120_000` in standalone.test.mjs:25 and parser-admission.test.mjs:11;
  - literal `120_000` in schema-pipeline.test.mjs (:55, :66, :80, :87) and schema-naming.test.mjs (:263, :288, :298, :303, and :309–:363);
  - `describe(…, { timeout: 60_000 })` in composition-census.test.mjs:26.

  third-party-notices.test.mjs:54 (120_000) runs in 1.4–2.5 s and is not a candidate. No rule says which cases may take a long bound, or why.
- **ADR-197 allows the route.** It reads: "A test that sets its own bound keeps it, because vitest's per-test timeout overrides the default". It rejected "Raising individual heavy tests' bounds" as the general fix ("the next heavy case fails the next gate"), under the same outside load (ADR-197:11). Its revisit trigger names "a package suite's slowest case approaches 120 s" (:41). Tooling is not a workspace package, and its own slowest cases already run past 120 s.

## Load (read these — do not re-read others)

- **Code** (re-confirm at build time):
  - every file under `tooling/test/` that sets a bound or works on `REPO_ROOT`: `grep -n "REPO_ROOT\|HEAVY\|_000\|timeout:" tooling/test/*.test.mjs`;
  - `tooling/test/helpers.mjs` and `tooling/lib/common.mjs`;
  - `tooling/vitest.config.mjs` and `tooling/bin/turbo.mjs`'s `TEST_TIMEOUT_MS` (:44);
  - `tooling/test/test-bound.test.mjs`;
  - the source-walk precedents: `packages/documents-yaml/test/bounds.test.ts` (runs/T34a.md:48), and the `ts.createSourceFile` call-site walks in `tooling/kits/census.mjs` (:36, :47) and `tooling/scan/imports.mjs` (:8);
  - `packages/contracts/test/schemas.test.ts` (:25–31) and its precedent `packages/contracts/test/approval.test.ts:121`;
  - `tooling/graph/example-run.mjs` (`runInChild` :71–84, `adopt` :105), `tooling/graph/examples.mjs` and `tooling/kits/standalone.mjs`;
  - `examples/documents/frontmatter.ts`, and its byte-for-byte copy in `packages/documents-yaml/README.md` (:81–102), which `packages/documents-yaml/test/docs.test.ts:25` holds equal;
  - `packages/documents-yaml/src/index.ts`, its `YAML_DEFAULTS` and the `deadlineMs` knob (:34).
- **Records:**
  - ADR-197 (its decision, its rejected alternatives and its revisit trigger), and ADR-155 (T37a);
  - T34a's test-bound rule. T34a wrote no ADR (BUILD_INDEX.md:40; runs/T34a.md:91); the rule is in the gitignored chain notes, "Load-independent tests (T34a)";
  - the ledger's OPEN FINDINGS: the watched schema-pipeline finding (2026-11-15) and the documents example finding (2026-11-16);
  - for the timings: `docs/build/runs/T52.md`, `T53.md`, `T56a.md`, `T57.md`, `T58.md`, `T59.md` and `T60.md`. T60's gate logs were deleted at its close. Their lines are cited in this insert's reviews (`docs/planning/reviews/2026-11-17_insert-T60a/review-1.md` and `review-2.md`); measure again in your own runs where a seed rests on them alone.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.

## In scope — deliverables

1. **One stated bound.** One exported constant, `WHOLE_TREE_TIMEOUT_MS`, lives in one tooling module that tests import.
   - Its value is 600,000 ms. The basis is the worst whole-tree duration the records hold, 354,340 ms (T56a, load 41–51; `runs/T56a.md:81`), with headroom.
   - Contracts' `schemas.test.ts` is not whole-tree work: it walks schema sources in memory. It moves from its own 30_000 to 120_000 (precedent approval.test.ts:121) and stays off the list. Its "30 s" comment at :24 is updated to match.
2. **A closed list.** One module lists each case or hook that takes the bound. Each entry names:
   - the file;
   - the describe path;
   - the case's exact title, or the hook's kind;
   - its reason: the whole-tree work it does (build, pack, regenerate, derive, scan, run, or start gate processes).

   List rules:
   - Seed the list from the record above.
   - Add another case or hook only if it does whole-tree work and was measured over 30 s, in this ticket's runs or in a recorded gate log. Cite the measurement. A hook's measure is its file's duration over its cases' sum, since vitest prints no hook time.
   - A case that is not whole-tree work stays off the list, even if it is slow. Record any such case, with its duration, in the run ledger.
   - Every listed entry uses the bound. Every scattered `HEAVY`, literal or describe-option bound on a listed entry is replaced by it.
3. **A guard.** A tooling test reads every tooling test file's source. Follow the named precedents, and parse with `ts.createSourceFile`, never by running the tests.
   - **What it resolves.** The rules follow vitest 5.1.0's runner. A hook's signature is `beforeAll(fn, timeout = getDefaultHookTimeout())`, so a hook never inherits a describe option. A test does merge its parents' options. An options object in a test's third position throws.
     - **A case's bound** is its numeric third argument, or `{ timeout }` as its second argument. Otherwise it is the option of the nearest enclosing describe that sets one; a describe inherits its parents' options. Otherwise it is `TEST_TIMEOUT_MS`.
     - **A hook's bound** is its own second argument only. Otherwise it is the config's `hookTimeout`. A describe option never reaches a hook.
     - **A bound** is a numeric literal, a module `const`, or the imported constant, with aliases followed.
     - **Forms read:** `it`, `describe`, their `.each(table)(…)` forms, and every hook, nested or at top level.
     - **Findings:** an options object in a test's third position; any other test or suite call bound to an import from `vitest` (`it.skip`, `test`, `suite`, `describe.skip` and the like); or a bound that is none of the three kinds in **A bound** above. The guard matches calls by their `vitest` import, never by name. Calls that are not vitest test or hook calls, such as `expect`, `vi` or a local helper (`suite`, adoption-graph.test.mjs:181, which shadows no vitest import), are not findings.
   - **When it fails.** It fails in each of these cases:
     - a listed entry does not use the bound;
     - an unlisted case or hook uses the bound, or sets a bound above `TEST_TIMEOUT_MS`;
     - a list entry matches zero tests or hooks, or more than one.
   - **Mutation checks.** Each is an in-memory mutation in the guard's own test, never an edit of a real test file (precedent bounds.test.ts:137–142). Run these nine; each must fail the guard with exactly the findings it targets (precedent bounds.test.ts:132–133, :138):
     - drop the bound from one listed case;
     - give an unlisted case the bound;
     - give an unlisted case a 300,000 ms literal;
     - give an unlisted hook the bound;
     - rename a listed case's title. That gives two findings: the entry matches zero tests, and the renamed case, which keeps the bound, is an unlisted case using it;
     - alias the constant on an unlisted case;
     - give a listed hook's describe the bound, and drop the hook's own, in a describe whose cases are all listed (schema-pipeline.test.mjs:47);
     - duplicate a listed case's title;
     - give an unlisted case an unresolvable bound (`2 * HEAVY`).
4. **The documents example declares its deadline.**
   - `frontmatter.ts` builds its parser with an explicit `deadlineMs` inside the knob's range, justified in the ADR against T34a's rule. Test parsers run at 30,000 ms; the production default stays 1,000 ms. The margin below forces a deadline below T34a's 30,000 ms test floor, since 2 × 30,000 equals the 60,000 ms cap. The ADR says why that is right for an adopter sample, which is not a test parser.
   - `packages/documents-yaml/README.md`'s embedded copy (:81–102) changes in step, byte for byte (`test/docs.test.ts:25`). No other README text changes.
   - The runner, `runInChild` and `adopt(seams)` stay unchanged: they give an example no deadline channel.
   - The example parses twice (frontmatter.ts:16–17), and `runInChild` caps its child at 60 s (example-run.mjs:84). Choose a deadline so that both parses fit within that cap with a stated margin, and record the arithmetic in the ADR.
   - D-T34a-1, the production default owned by REC.2, stays OPEN. Its row names the example as parsing at the default (DEFERRALS.md:170), so the run ledger drafts a dated note for the coordinator saying the example now declares its deadline.
5. **Records.** One ADR amends ADR-197. It gives:
   - the bound and its basis;
   - the list rule and the guard;
   - the documents choice;
   - an answer to ADR-197's rejected alternative: the closed list and its measured-over-30 s rule admit the next heavy case, and the guard holds every bound to the list. It also says whether ADR-197's revisit trigger, which names package suites, covers tooling's cases;
   - how T34a's chain-note rule applies (any chain-note change is drafted for the coordinator);
   - a numeric reopen clause, checkable from what gates record. Reopen when any of these happens:
     - a listed case runs over 120 s in a gate command whose recorded start and end 1-minute loads are both below 15;
     - in such a command, a file holding a listed hook runs more than 120 s over its cases' sum;
     - any listed case runs over 400 s at any load;
     - the first LV-11 run on T106's local-runner pipeline.

   The run ledger and the PR also draft these for the coordinator:
   - CLOSED lines for both OPEN FINDINGS, the watched schema-pipeline finding and the documents example finding;
   - one chain-note line: every final gate records each listed case's duration, each listed hook's file duration, and the command's start and end loads. The coordinator watches the reopen clause.

## Out of scope

- **Behaviour.** No assertion, product deadline or product limit changes. The production YAML default is D-T34a-1 (REC.2).
- **Harness defaults.** None change: `TEST_TIMEOUT_MS`, the vitest config's 120 s, and T37a's concurrency and worker split. A deadline test keeps its short bound.
- **Gate commands and the rerun rule.** No change. A repeat timeout stays a block.
- **The child caps.** These stay as they are, and the ADR records them as residuals:
  - `runInChild`'s `timeout: 60_000` (example-run.mjs:84). It caps every example and kit child on the listed paths, and a kill there reads as a failed run, not a timeout.
  - contracts S0's 30 s probe (kits/contracts-s0.mjs:178), on krn-221's path (kits/standalone.mjs:31) and the adoption-graph tree path (graph/gate.mjs:196). A kill there reads `probe-error`.
- **Machine load** from other processes.
- **Hosted CI** and its runners (T120).
- **Other tickets' files and other suites.** Any change to a case beyond its bound argument and its list entry. Any parts' package suite other than contracts' `schemas.test.ts` bound and documents-yaml's README copy (deliverable 4).

## Acceptance criteria

- [ ] AC1 — `WHOLE_TREE_TIMEOUT_MS` is 600,000 in one tooling module. Every listed case and hook uses it. No scattered long bound remains on a listed entry. The guard of deliverable 3 enforces this, and its nine mutation checks each fail it with exactly the findings they target, and are recorded. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The list names each entry by file, describe path, title or hook kind, and whole-tree reason. Every seeded entry is on it, or recorded with why it is not. Every unlisted tooling case and hook keeps a bound at or below 120 s, held by the guard. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — contracts' `schemas.test.ts:31` bound is 120_000 and off the list. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A new tooling test, not in a listed file, reads `frontmatter.ts`. It fails if `deadlineMs` is dropped, if it equals `YAML_DEFAULTS.deadlineMs`, or if two parses leave less than a margin the test states, and the ADR records, under example-run.mjs:84's cap. R9's index case, standalone.test.mjs:98 and documents-yaml's docs.test.ts pass. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — No assertion changed. The diff of every listed test file changes only bound arguments, describe options, imports and constants. The run ledger quotes that diff check. *(deterministic · layer: engineered)*
- [ ] AC6 — The gate passes on the final tree in the build's forms. Record each listed case's duration, each listed hook's file duration, and each command's start and end loads:
  - forced typecheck;
  - the forced matrix on both lines;
  - `pnpm lv11`, red only on the expected `scope-104.overlap-scan corpus-not-supplied`;
  - `pnpm api` drift and semver.

  *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **live-first acceptance**: no result is promoted, and a load failure is never accepted by rerunning;
- the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Related records:** ADR-197, ADR-155 (T37a) and T34a's chain-note test-bound rule.
- **Decisions owned:** the whole-tree bound, its list rule and its reopen clause, and the documents example's declared deadline, in one ADR.
- **Why this is an insert:** the same whole-tree cases failed runs in eight final gates and blocked four tickets.
  - Each block cost hours of waiting for a low-load window, and the windows closed during the gate itself (T60's second gate).
  - The operator said of load "who cares about that, just continue".
  - The ledger's OPEN FINDINGS carry the documents example and the watched schema-pipeline case until this ticket lands.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
