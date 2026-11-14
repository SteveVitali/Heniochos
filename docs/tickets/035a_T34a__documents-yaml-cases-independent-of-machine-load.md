# T34a — documents-yaml cases independent of machine load

- **Sequence:** 35a of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T34
- **Run:** `implement-spec spec=docs/tickets/035a_T34a__documents-yaml-cases-independent-of-machine-load.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 200 changed lines excl. generated/fixtures

## Goal

Make the `documents-yaml` kit cases and kit tests (T27) pass or fail on what they assert, never on how busy the machine is. Each parser whose subject is not the deadline must stay well clear of the deadline, and the deadline's own cases must keep testing it exactly. Record the production question in a deferral row.

This ticket was inserted at run time after T34. The same failure appeared at two ticket boundaries:
- At T33, the kit failed once under the parallel `pnpm test:matrix` load and passed alone and on rerun. Which case failed was not recorded.
- At T34, an anchor case in the refusal set returned `work_deadline_exceeded` instead of `yaml_anchor`.

The cause (re-confirm at build time):
- The shared `parser` in `packages/documents-yaml/test/cases.ts`, and several other test parsers, are built from `YAML_DEFAULTS`. Its `deadlineMs` is the declared default of 1,000 ms (`src/index.ts`, the knob table).
- Each parse runs in a fresh worker (`src/bounded.ts`). The deadline runs on the main thread from the worker's `online` event, so it counts the worker's own import of `work.js`, `contracts`, `typebox` and `yaml`, and any stall on the main thread. After a stall, the due timer can win over a result the worker has already posted.
- Under load, any parse at the default can pass 1,000 ms. The refusal case's 14-way `Promise.all` makes a miss more likely, but is not needed for one.

## Load (read these — do not re-read others)

- **Code** (re-confirm at build time):
  - `packages/documents-yaml/test/cases.ts`, all of it;
  - `packages/documents-yaml/test/kit.ts`, all of it;
  - `packages/documents-yaml/test/kit.test.ts` and `docs.test.ts`;
  - `packages/documents-yaml/src/index.ts` (the knob table and `YAML_DEFAULTS`) and `src/bounded.ts` (`runBounded`, the deadline at `online`);
  - `packages/testkit/src/kit.ts`, lines 151–300 (stages S2–S4).
- **Records:**
  - ADR-125 (T27), on the knob rule and the worker start-up revisit trigger;
  - T19's rule that a flaky scenario is quarantined only by a dated record, and a `simulated` scenario never;
  - T17's evidence model: nothing is accepted by rerun.
- **Earlier record:** `docs/build/runs/T33.md:68,117` and `T34.md:78`.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.

## In scope — deliverables

1. **One test bound set for every non-deadline parser** (no requirement id; related to REQ-KRN-209 and REQ-PLAT-227, which are T27's).
   - These parsers all use one named test bound set, `{ ...YAML_DEFAULTS, deadlineMs: 30_000 }`. The other three bounds stay at their declared defaults, and the knob's maximum is 60,000:
     - in `cases.ts`: the shared `parser`, the caps helper `at`, the `maxDepth: 2` checker, and the construction-refusal call (`maxDepth: 0`, which is still refused, because the knob's minimum is 1);
     - in `kit.ts`: `adopt()` and the three `cap()` tests.
   - `kit.config` stays `YAML_DEFAULTS`, because it builds no parser. Reads of `YAML_DEFAULTS` that build no parser stay unchanged, such as `registers-its-knobs` and `REGISTERED`.
   - A shared helper stays under `test/` and uses public imports only (CI-11a S1).
2. **The four deadline construction sites keep their bounds, inputs and assertions:**
   - `quick`, `short` and `ample` in `bounds-untrusted-work-in-a-terminable-worker`;
   - the S4 `deadlineMs` case in `kit.ts` (values `[1, 30_000]`).

   Every other parser in `bounds-untrusted-work-in-a-terminable-worker` (the shared `parser` and the `maxDepth: 2` checker) moves to the test bound set.
3. **No concurrency a case does not need.** If a case's subject is the set of refusal codes rather than concurrency, it may parse its inputs one after another. Record the choice in the run ledger.
4. **A guard test**, in its own `*.test.ts` outside the kit's import closure.
   - It reads `cases.ts`, `kit.ts` and any test helper with the TypeScript AST, and fails in two cases:
     - a `createYamlParser` call's `deadlineMs` is not the test bound, except at the four named deadline sites and at the kit's `construct`, which builds from the runner's configuration and never parses;
     - the test bound is outside 30,000–60,000.
   - Reads of `YAML_DEFAULTS` that build no parser pass.
   - Mutation-check it both ways: put the shared parser back to `YAML_DEFAULTS`, and `at` back to `{ ...YAML_DEFAULTS, ...over }`. Both must fail the guard.
5. **The production question, kept on record.**
   - Open a `DEFERRALS.md` row owned by REC.2. The 1,000 ms `deadlineMs` default counts worker module load and main-thread stalls (`bounded.ts`, at `online`). So a production or example parse can be refused with `work_deadline_exceeded` under host load. This touches ADR-125's start-up revisit trigger and `examples/documents/frontmatter.ts`.
   - Compensating control: T34a's guard, which covers tests only.

## Out of scope

- **`packages/documents-yaml/src/`, all of it**, including `YAML_DEFAULTS`, the knob defaults and ranges, and the worker-per-call design. The production default is REC.2's, through the D5 row.
- **`examples/documents/frontmatter.ts`.** The README embeds it byte for byte (`docs.test.ts`), and the D5 row cites it.
- **Other packages' load-dependent tests.** No ticket owns them. T33 fixed two in `contracts` (`runs/T33.md:68`).
- **Weakening anything.** No assertion is relaxed. Do not add a retry, raise the vitest config timeout, skip a case or quarantine one. Case ids, check names and the fixture file stay unchanged; D-T27-3 and `kit.test.ts` name them.

## Acceptance criteria

- [ ] AC1 — Every non-deadline parser built in `cases.ts` and `kit.ts` uses the test bound set (`deadlineMs` 30,000). The guard test of deliverable 4 enforces it, and both mutation checks are recorded in the run ledger. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The four deadline construction sites are unchanged in their bounds, inputs and assertions. Record their diff. Case ids, check names and the fixture file are unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The documents-yaml suite passes under load. Record every count in the run ledger.
  - `pnpm test:matrix` passes once on both Node lines.
  - Three more consecutive runs of the parallel `pnpm test` pass, on one Node line. These runs include the tooling suite, which runs the kit through `krn-221` and the example through R9; record both.
  - This machine's memory and disk are tight, so do not run more than that.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — `pnpm typecheck` passes, and `pnpm lv11` passes except for the expected `scope-104.overlap-scan corpus-not-supplied`. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The D5 row is open in `DEFERRALS.md`, with owner REC.2 and its compensating control. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no result is promoted, and a flake is never accepted by rerunning) and the **public-API conventions** (T2).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Related requirement rows (not stamped):** REQ-KRN-209 and REQ-PLAT-227, which are T27's.
- **Decisions owned:** none. If the fix needs a decision, record it in an ADR.
- **Why this is an insert:** the flake reached two ticket boundaries, and a flaky case is never accepted by rerunning (T17, T19). The ledger's OPEN FINDINGS carries the finding until this ticket lands. A fresh-context review of this contract asked for revisions, and they are applied.
