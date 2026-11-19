# T65c — Remaining lint fixes, and the lint gate on the whole tree

- **Sequence:** 66c of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T65b
- **Run:** `implement-spec spec=docs/tickets/066c_T65c__remaining-lint-fixes-and-the-lint-gate.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 900 changed lines excl. generated/fixtures, in formatted code. A dated amendment note may restate it from T65a's census (§ Notes).

## Goal

Fix every lint finding left after T65a's automatic fixes and T65b's fixes. That covers:
- the remaining workspace members: `testkit`, `ledger`, `kernel`, `effects`, `model-aisdk`, `tools`, `compose`, `context`, `instructions`, `budget`, `keystore`, `documents-yaml` and `tooling/package-template`;
- `tooling/` and `examples/`.

Then turn the lint gate on across the whole tree.
- **From T66 on,** every ticket's final gate and the coordinator's boundary run both `pnpm format:check` and `pnpm lint`, and both must exit 0.
- **No baseline.** The operator ruled out a baseline ("Fix all in T65a", 2026-11-19; coordinator ruling 1).
- **Unchanged:** behaviour (except a correctness-class fix that changes an error path, recorded per site; T65b deliverable 1), public APIs, package versions and the lint and format configuration.

This ticket was inserted at run time after T65b. Re-confirm each point below at build time.
- **T65a's census** (its run ledger) gives the findings for this group, per rule. T65b's run ledger confirms its own five members are clean.
- **The drafting estimate** at 4352c97 is `research.md` § 6.4: about 220 findings, about 660 changed lines. They are:
  - about 116 `no-unsafe-*` (`testkit` about 50, then `instructions`, `tools`, `model-aisdk` and `context`);
  - 40 ternaries nested more than one level, in 27 chains (14 in `tooling/` in 10, 11 in `ledger` in 6, 5 in `kernel`, and 1 or 2 elsewhere);
  - 23 `unbound-method`, 17 of them in `testkit`;
  - about 9 object-left `||`;
  - 4 deep nestings;
  - 2 non-null assertions;
  - about 27 others.

## Load (read these — do not re-read others)

- **T65a's and T65b's records:** their run ledgers (the census, and T65b's before and after counts), T65a's toolchain ADR, `docs/contributing/style.md`, the root `eslint.config.mjs`, `.prettierrc.json` and `.prettierignore`, and `tooling/eslint/plugin.mjs`.
- **Code:** this group's `src/` and `test/`, `tooling/**` and `examples/**`, and whatever each finding's site needs.
- **Records:** ADR-013, ADR-014 and ADR-015, and T65a's loop-bound ADR.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.

## In scope — deliverables

1. **Fix every finding** in this group, rule by rule as T65b's deliverable 1 says:
   - the deeper part of each over-nested ternary rewritten, keeping one level at most;
   - `no-unsafe-*` values typed;
   - non-null assertions narrowed;
   - `unbound-method` uses wrapped;
   - `@ts-expect-error` comments described;
   - empty functions commented;
   - object-left `||` made `??`;
   - deep nesting flattened;
   - unused code removed;
   - the correctness class always fixed, never disabled.

   In tooling `.mjs` files, the rules are the untyped core set and the one-level ternary rule.
   - In tests, await a floating promise. If a test then fails, return `CHECKPOINT-READY T65c finding` with the site.
   - If a rule has no behaviour-preserving fix, return `CHECKPOINT-READY T65c rule`.
2. **The reference loops.** `packages/testkit/src/loop.ts`'s implementation span and `packages/budget/test/hand-loop.ts` stay within 200 lines. This is ruling 1, rule 1, as amended by the operator's "Raise the bound to 200", and T65a's loop-bound ADR; T65a's census records the headroom. If a fix would take either past 200, return `CHECKPOINT-READY T65c loops` with the figure.
3. **The whole-tree lint gate.** A forced `pnpm lint` (`TURBO_FORCE=true`) exits 0 over every member, `tooling/` and `examples/`. Record its findings before and after, per rule.
4. **Turn the gate on.**
   - `AGENTS.md`, `CONTRIBUTING.md` and `docs/contributing/style.md` say that `pnpm lint` is part of every final gate from T66 on, and drop the interim lint scope that T65a wrote.
   - T65a's guard already holds every member's `lint` script to the whole package (`eslint --max-warnings=0 .`).
5. **Exceptions.**
   - Every disable comment this ticket adds is `// eslint-disable-next-line <rule> -- <reason>`, and names no correctness-class rule. No inline rule configuration is used.
   - Each is listed in the PR body under `## Lint and format exceptions`. So is any `// prettier-ignore`.
   - Expect no more than about 10. If more are needed, return `CHECKPOINT-READY T65c exceptions` with the list.
6. **Unchanged files.** `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `tooling/eslint/**`, `tooling/test/style-gate.test.mjs` and `tooling/test/eslint-rules.test.mjs` stay byte-identical, and no other ESLint or Prettier configuration file is added anywhere. T65a left them lint-clean.

**Commits** (review-2 finding 5).
- **One commit per member,** and one each for `tooling/` and `examples/`. Each is made after that scope's forced lint exits 0:
  - for a member, `node tooling/bin/turbo.mjs run lint --force --filter=<member>`;
  - for `tooling/`, `pnpm exec eslint --max-warnings=0 --ignore-pattern 'tooling/package-template/**' tooling`;
  - for `examples/`, `pnpm exec eslint --max-warnings=0 examples` (review-3 finding 6).

  Then the documentation commit of deliverable 4, then the close.
- **START names this** as the exception to the worker prompt's rule of two commits.
- **Context.** If the context runs low, stop after a member commit, return `CONTEXT-LOW T65c`, and name the scopes done.

## Out of scope

- **Any configuration change.** A rule that cannot be met goes back to the coordinator. Loosening needs the operator's own answer (the operator's "You approve weakening", 2026-11-19).
- **Behaviour, APIs and versions.** Any behaviour change other than such an error-path fix, and any public API, schema, registry, API report, version or peer-range change.
- **Refactors toward the style guide's structural targets** ("Style guide only"), and renaming beyond what a fix needs.

## Acceptance criteria

- [ ] AC1 — **The gate.** A forced `pnpm lint` exits 0 over the whole tree. Each scope's commit followed its own clean forced lint. The before and after counts are recorded per rule. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **The correctness class** is fixed with no disable. Any test that failed once awaited went to the coordinator. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **Exceptions.** Every added directive or `prettier-ignore` comment has a reason, and is listed in the PR body under `## Lint and format exceptions`. *(agentic · layer: engineered)*
- [ ] AC4 — **The surfaces.** `AGENTS.md`, `CONTRIBUTING.md` and the style guide state the whole-tree gate. `CONTRIBUTING.md` stays clean under the published-text scan. *(agentic · layer: engineered)*
- [ ] AC5 — **Nothing else changes.**
  - `pnpm api:check`, `pnpm schemas:check`, `pnpm registry:check` and `pnpm semver` pass with no regeneration and no version bump.
  - The files of deliverable 6 are byte-identical to the base.
  - `pnpm format:check` exits 0, and `pnpm typecheck` passes.
  - A forced `pnpm test:matrix` passes on both Node lines.
  - `pnpm lv11` passes except the expected `scope-104.overlap-scan`.
  - T65a's guard passes.
  - Both reference loops stay within 200 lines.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **Size.** The changed lines are within the budget, or the budget of a dated amendment note. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **public-API conventions:** no public declaration changes;
- **library of parts and graph rules:** no new import or edge;
- **confidentiality;**
- **secrets;**
- **live-first acceptance:** nothing is accepted by rerun.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Why this ticket exists.** It is the operator's "Fix all in T65a" (2026-11-19), split by coordinator ruling 1 (`docs/planning/work/_coordinator/2026-11-19-T65a-ruling-1.txt`, SHA256 `79c8ada66923dc1c88466bda5ad3dbd66e41ada18100c2536203cbef9ab390f1`). This is the last of the split, and it turns the lint gate on across the whole tree.
- **The cap** is about 1,200 changed lines or about 250 findings per ticket.
- **Sizing** follows `coordinator-changes.md` § 2.3 in the insert's work files.
  - If T65a's census moves a member, or changes the budget, the coordinator appends a dated `> Amended <date>:` note to this contract, naming the members and the budget.
  - If the census exceeds the cap for both tickets, a T65d is its own scoped mode=extend, with its own review. It then carries the gate switch-on, and this contract and T66's get amendment notes.
- **Keep your context safe.** Write ESLint's JSON to your scratch subdirectory and summarise it. Never print a full report.

> Amended 2026-11-19: resized from T65a's census (T65a close 1e74515; `docs/build/runs/T65a.md`, the census entry of 2026-11-19T08:45:45Z), under `coordinator-changes.md` § 2.3. The census counted 709 findings in all. This ticket's members are unchanged: kernel 55 src / 22 test, testkit 42 / 34, ledger 37 / 12, model-aisdk 11 / 6, budget 6 / 3, compose 3 / 11, documents-yaml 3 / 2, instructions 3 / 12, tools 3 / 15, context 2 / 10, effects 2 / 16, keystore 2 / 7, with `tooling/` 40 and `examples/` 0, for **359** findings. **Size budget: 1,200 changed lines** (was 900), at the per-ticket cap. **The correctness class** (coordinator ruling 1, rule 4): this ticket fixes those in its members: kernel's 43 `only-throw-error` sites, every one throwing `kernel.ts`'s `Stop` class, which is not an `Error`; the fix is a design change to how `Stop` is thrown or caught, recorded in an ADR; plus keystore's and documents-yaml's `only-throw-error`, documents-yaml's and ledger's `prefer-promise-reject-errors`, and the ledger, kernel and egress-test `use-unknown-in-catch-callback-variable` and `await-thenable` sites in its members. Each is fixed, never disabled. **Commits:** one per member, and one each for `tooling/` and `examples/`, each after its forced scoped lint exits 0. If context runs low, stop after a member commit and return CONTEXT-LOW, and a fresh worker resumes from the last member commit. This ticket still turns the lint gate on across the whole tree. No T65d is inserted.
