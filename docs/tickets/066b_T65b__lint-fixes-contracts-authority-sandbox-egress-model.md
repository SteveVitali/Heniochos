# T65b — Lint fixes: contracts, authority, sandbox, egress and model

- **Sequence:** 66b of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T65a
- **Run:** `implement-spec spec=docs/tickets/066b_T65b__lint-fixes-contracts-authority-sandbox-egress-model.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 900 changed lines excl. generated/fixtures, in formatted code. A dated amendment note may restate it from T65a's census (§ Notes).
- **Lint scope:** `--filter=@heniochos/contracts --filter=@heniochos/authority --filter=@heniochos/sandbox --filter=@heniochos/egress --filter=@heniochos/model`

## Goal

Fix every lint finding that T65a's automatic fixes left in five workspace members, in `src/` and `test/`, and turn the lint gate on for them. The members are `contracts`, `authority`, `sandbox`, `egress` and `model`.
- **No baseline.** The operator ruled out a baseline ("Fix all in T65a", 2026-11-19; coordinator ruling 1). Every finding is fixed.
- **Disables.** A disable comment is a last resort. It is never used for the correctness class, and it is listed in the PR.
- **Unchanged:** behaviour (except a correctness-class fix that changes an error path, recorded per site; T65b deliverable 1), public APIs, package versions and the lint and format configuration.

This ticket was inserted at run time after T65a. Re-confirm each point below at build time.
- **T65a's census** (its run ledger) gives the findings for these five members, per rule.
- **The drafting estimate** at 4352c97 is `research.md` § 6.4: about 210 findings, about 650 changed lines. They are:
  - about 78 `no-unsafe-*`;
  - 50 non-null assertions, 46 of them in `egress`;
  - 18 ternaries nested more than one level, in 18 chains (8 in `authority`, 5 in `sandbox`, 2 in `contracts`, 2 in `model`, 1 in `egress`);
  - 15 `unbound-method`;
  - about 5 object-left `||`;
  - 4 deep nestings;
  - 2 deprecated uses;
  - about 37 others.

## Load (read these — do not re-read others)

- **T65a's records:** its run ledger's census table, its toolchain ADR, and `docs/contributing/style.md`. Also the root `eslint.config.mjs`, `.prettierrc.json` and `.prettierignore`, and `tooling/eslint/plugin.mjs`.
- **Code:** the five members' `src/` and `test/`, and whatever each finding's site needs.
- **Records:** ADR-015 (the factory convention), and ADR-013 and ADR-014 (`HeniochosError` and `RefusedError`, for any invariant error a fix adds).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.

## In scope — deliverables

1. **Fix every finding** in the five members. Rule by rule:
   - **`heniochos/no-deep-ternary`:** keep one level of nesting at most (the operator's "Allow one level"). Rewrite the deeper part as an early return, `if`/`else`, `switch`, a lookup table or a small named function, whichever reads best at that site.
   - **`no-unsafe-*`:** give the value a type. Parse untrusted data as `unknown` and narrow it, or cast at a validated boundary with a comment. A test may cast a parsed fixture to its known shape.
   - **`no-non-null-assertion`** (src):
     - narrow the value with the checks the surrounding code already implies;
     - if the types make the path unreachable, throw the part's existing invariant `HeniochosError` there, and record the site;
     - reachable behaviour does not change.
   - **`unbound-method`:** an arrow wrapper or `.bind` at the use site. An interface that declares a method signature stays as it is (an API change).
   - **`ban-ts-comment`:** give each `@ts-expect-error` a description of what it proves.
   - **`no-empty-function`:** a one-line comment inside the body saying why it is empty.
   - **`prefer-nullish-coalescing`** (an object-typed left side only): `??`.
   - **`max-depth`:** an early return or an extracted helper.
   - **`no-unused-vars`, `no-unused-expressions`, `no-explicit-any`:** remove, rewrite as a statement, or type the value.
   - **`no-deprecated`** (src): the replacement the deprecation names.
   - **`no-control-regex`,** where control characters are the subject: a disable with its reason (deliverable 4).
   - **The correctness class** (T65a deliverable 2's list) is always fixed, never disabled or skipped (ruling 1, rule 4). A fix that changes an error path is the one allowed behaviour change; record each site and the test that covers it.
     - A deliberately detached promise gets `void` and a reason comment; that is a fix.
     - In tests, await the promise. If a test then fails, return `CHECKPOINT-READY T65b finding` with the site, and change nothing else there. The coordinator rules.
   - **Any other rule:** a behaviour-preserving fix. If none exists, return `CHECKPOINT-READY T65b rule` with the rule, the count and a sample site.
2. **The reference loops.** Neither is in this ticket's members. If a fix here would change either, return `CHECKPOINT-READY T65b loops`. The loops are `packages/testkit/src/loop.ts` and `packages/budget/test/hand-loop.ts`, held within 200 by ruling 1, rule 1, as amended by the operator's "Raise the bound to 200".
3. **The scoped lint gate.** `node tooling/bin/turbo.mjs run lint --force <the lint scope above>` exits 0. Record its findings before and after, per rule.
4. **Exceptions.**
   - Every disable comment this ticket adds is `// eslint-disable-next-line <rule> -- <reason>`, and names no correctness-class rule. No inline rule configuration is used.
   - Each is listed, with its file, rule and reason, in the PR body under `## Lint and format exceptions`. So is any `// prettier-ignore`.
   - Expect no more than about 10, most of them `no-control-regex`. If more are needed, return `CHECKPOINT-READY T65b exceptions` with the list.
5. **Unchanged files.**
   - `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `tooling/eslint/**`, `tooling/test/style-gate.test.mjs` and `tooling/test/eslint-rules.test.mjs` stay byte-identical, and no other ESLint or Prettier configuration file is added anywhere.
   - No member outside the five changes, except a test helper a fix in the five needs.

**Commits** (review-2 finding 5).
- **One commit per member,** each made after that member's forced scoped lint (`node tooling/bin/turbo.mjs run lint --force --filter=<member>`) exits 0. Then the close.
- **START names this** as the exception to the worker prompt's rule of two commits.
- **Context.** If the context runs low, stop after a member commit, return `CONTEXT-LOW T65b`, and name the members done.

## Out of scope

- **The other members, `tooling/` and `examples/`:** T65c.
- **Any configuration change.** A rule that cannot be met goes back to the coordinator (deliverable 1). Loosening needs the operator's own answer (the operator's "You approve weakening", 2026-11-19).
- **Behaviour, APIs and versions.** Any behaviour change other than such an error-path fix, and any public API, schema, registry, API report, version or peer-range change.
- **Refactors toward the style guide's structural targets** ("Style guide only"), and renaming beyond what a fix needs.

## Acceptance criteria

- [ ] AC1 — **The gate.** The scoped forced lint of deliverable 3 exits 0. Each member's commit followed its own clean forced lint. The before and after counts are recorded per rule. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **The correctness class** is fixed with no disable. Any test that failed once awaited went to the coordinator (deliverable 1). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **Exceptions.** Every added directive or `prettier-ignore` comment has a reason, and is listed in the PR body under `## Lint and format exceptions`. *(agentic · layer: engineered)*
- [ ] AC4 — **Nothing else changes.**
  - `pnpm api:check`, `pnpm schemas:check`, `pnpm registry:check` and `pnpm semver` pass with no regeneration and no version bump.
  - The files of deliverable 5 are byte-identical to the base.
  - `pnpm format:check` exits 0, and `pnpm typecheck` passes.
  - A forced `pnpm test:matrix` passes on both Node lines.
  - `pnpm lv11` passes except the expected `scope-104.overlap-scan`.
  - T65a's guard passes.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **Size.** The changed lines are within the budget, or the budget of a dated amendment note. *(agentic · layer: engineered)*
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

- **Why this ticket exists.** It is the operator's "Fix all in T65a" (2026-11-19), split by coordinator ruling 1 (`docs/planning/work/_coordinator/2026-11-19-T65a-ruling-1.txt`, SHA256 `79c8ada66923dc1c88466bda5ad3dbd66e41ada18100c2536203cbef9ab390f1`).
- **The seam.** Lint findings are per file, and no fix changes a type or an API, so members are the weakest seam.
- **The cap** is about 1,200 changed lines or about 250 findings per ticket.
- **Sizing** follows `coordinator-changes.md` § 2.3 in the insert's work files. If T65a's census moves a member, or changes the budget, the coordinator appends a dated `> Amended <date>:` note to this contract. The note names the members, the `Lint scope:` line and the budget, and the latest such line governs.
- **Keep your context safe.** Write ESLint's JSON to your scratch subdirectory and summarise it. Never print a full report.

> Amended 2026-11-19: resized from T65a's census (T65a close 1e74515; `docs/build/runs/T65a.md`, the census entry of 2026-11-19T08:45:45Z), under `coordinator-changes.md` § 2.3. The census counted 709 findings in all (429 src, 240 test, 40 tooling). This ticket's members are unchanged: contracts 62 src / 47 test, authority 91 / 12, sandbox 11 / 17, egress 70 / 6, model 26 / 8, for **350** findings. **Size budget: 1,200 changed lines** (was 900), at the per-ticket cap. The census weights put the whole remainder at about 2,100 changed lines, split about evenly with T65c. **Lint scope:** `--filter=@heniochos/contracts --filter=@heniochos/authority --filter=@heniochos/sandbox --filter=@heniochos/egress --filter=@heniochos/model` (unchanged). **The correctness class** (coordinator ruling 1, rule 4; 84 in the census): this ticket fixes those in its members: authority's 28 `only-throw-error` sites, contracts' `switch-exhaustiveness-check`, egress's test sites and model's `prefer-promise-reject-errors`. Each is fixed, never disabled. **Commits:** one per member, each after that member's forced scoped lint exits 0. If context runs low, stop after a member commit and return CONTEXT-LOW, and a fresh worker resumes this ticket from the last member commit. No T65d is inserted.
