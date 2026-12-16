# Run ledger: FIX.11a, the production configuration, `run` and the `bin`'s start

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-16T04:31:17Z (the clock as this ledger was first drafted; the branch was made at 04:24:55Z)
- Closed: 2026-12-16T05:26:47Z
- Spec: docs/tickets/101j_FIX.11a__production-configuration-and-bin-start.md (SHA256 04d49100…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-11 at 64c5868c5f1066811e1eba80800c07eff6bfaf3d (FIX.11a's insert, on FIX.11's close 5727b421)
- Branch: stevenvitali/heniochos-spec1-fix-11a; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-16-FIX.11a-worker-start.txt` (SHA256 33533af0…), worker prompt a65c9a4f…, chain notes 9b1653ac…. No subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract 04d49100…; spec 116c9cc4…; package-graph.csv 2213cb9f…; the ledger lines 383ca1e7…; the ten rulings the START names.
- Cap (worker ruling 6 for T100e, point 4; START): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-16T04:24:55Z: branch made from 64c5868c, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.11a, `chainTip` stevenvitali/heniochos-spec1-fix-11.
- 2026-12-16T05:18:28Z: the final gate complete and green on the final tree, run once with no rerun: typecheck 50/50; the matrix 51/51 on v24.22.2 and v26.13.0; LV-11 59/66, red only on scope-104 (`corpus-not-supplied`), plat-100 and scope-107 passing; format clean; lint 51/51; api, semver, registry and schemas clean. AC power and no host sleep in any window; load 4.3 to 15.7, swap 7,943 to 8,135 MB of 9,216 MB, 40 to 41 GiB free.
- 2026-12-16T05:26:15Z (git 27831290 committer time): the change committed (`27831290`). On its staged set the sweeps were clean: confidentiality (50 terms, floor 50; pre-commit), secrets (clean, names only), and the full-surface sweep (clean: 50 terms; contents, paths, commit messages, refs). The validator, plain and `--staged`, exited 0 on the staged change (no violations; 146 earlier reqindex warnings; history: 336 protected lines judged, none violated). A grep of every new and changed file, the records included, for the four host-path prefixes found none, and no path outside `packages/reference-agent/` and the records moved (`pnpm-lock.yaml` unchanged).
- ci: none-declared (locally-green) (`ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.11a --no-wait`; no CI file in the tree; its record `docs/build/logs/ci-FIX.11a.json` is gitignored).
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build.
- The close (2026-12-16T05:26:47Z):
  - `DEFERRALS.md`: D-T96b-3 and D-T96b-1 each take the ledger lines' note (§§ 5.1 and 5.2), `<when>` 2026-12-16 (neither row held the date) and `<change>` 27831290, at the end of the row's last cell. Both stay OPEN for T105. No row opens or flips, and no OPEN FINDINGS line is added.
  - CURRENT STATE reads `lastCompleted` FIX.11a, `nextTicket` T101, `chainTip` stevenvitali/heniochos-spec1-fix-11a and `updatedAt` 2026-12-16T05:26:47Z.
  - The PHASE LOG gains the done line at its end (1,665 bytes), and BUILD_INDEX gains row `101j`.
- The style gate: `pnpm format:check` (clean) and `TURBO_FORCE=true pnpm lint` (51/51) ran in the final gate, before the change commit, on the tree it holds. The records were checked with Prettier before they were staged. No directive, `prettier-ignore` or `@ts-expect-error` is added.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. D-T96b-3 and D-T96b-1 each take a note at this close (ledger lines §§ 5.1 and 5.2) and stay OPEN for T105. No row opens or flips. No OPEN FINDINGS line names FIX.11a.

## Requirements

- R1 (deliverable 1): the configuration document `trust/reference-agent.json`, read once at start by the `bin` through `operatorFile(layout, "reference-agent.json", 65_536)`, then `validateConfig` and the configuration check; absent (`ENOENT` only) keeps T100e's refusal exactly; refusals at `["config"]`, `["config", "mode"]` and `validateConfig`'s paths; no path from argv or the environment; no default.
- R2 (deliverable 2): `ReferenceConfig.runs` (`limits`, `workspace`, `admission` {`mode`, `channel`}, `capabilities`, `tariff`) in `CONFIG_SCHEMA`, closed, no default.
- R3 (deliverable 3): a non-empty `operator.workspaceInclude` with `runs.admission.mode: "unattended"` refused `config_invalid` at `["config", "runs", "admission", "mode"]`, in the `bin` before any binding is built and in `createReferenceEngine`'s configuration step.
- R4 (deliverable 4): the production `run` in `src/production.ts`: the request (limits, placement over `runs.workspace` with a shipped id, admission facts from `runs.admission` with the launch's principal and `writableRoots: [runs.workspace]`), the seams (`model` endpoint and capabilities, `tariff: () => runs.tariff`, `decisions: {}`), no wrapper and no sandbox; a missing member or an unresolved workspace refused at its path when built.
- R5 (deliverable 5): the `bin` starts when configured (designation and `runs`), through the shipped binding; no document keeps T100e's refusal; one present refused at the missing member's path.
- R6 (deliverable 6): `reference-agent` 0.11.0 → 0.12.0, the target manifest's version and digest recomputed after reproducing `b6b959e5…`; the README's configuration and start paragraphs.
- R7 (deliverable 7): ADR-404.
- R8 (deliverable 8): the D-T96b-3 and D-T96b-1 notes.
- Ids bound, not stamped (the contract's § Notes): REQ-SEC-518, REQ-PLAT-508, REQ-DX-317, REQ-DX-320. ADR-404 binds exactly these four.

## Acceptance criteria

- AC1 to AC8 and the universal AC, as the contract gives them (fixture-verified for AC1 to AC4; engineered for AC5 to AC8).

## Plan

- **The anchors, re-confirmed at the base** (the contract's re-anchor block): `engine.ts`' `BINDINGS` at :157 and `CONFIG_SCHEMA` as FIX.9 and FIX.11 left it; `host.ts`' `operatorFile` at :162 (interface) and :566 (body), whose reader checks `trust/` on its `lstat`, opens `O_RDONLY | O_NOFOLLOW | O_NONBLOCK`, checks the handle's `fstat`, reads at most `maxBytes + 1`, decodes fatal UTF-8 and parses with no reviver, answering `undefined` for `ENOENT` only; `installation.ts`' `productionIdentity` at :17; the `bin` and its start refusal (`headless-entry.ts`' `startOf`); `target-manifest.ts` at 0.11.0 with `sha256:b6b959e5…`. All as cited.
- **The start's route.** The `bin`'s configuration is `{ bindings: { fetch } }`, and T100e's static check admits only the calls `runHeadlessProcess` and `createCompositionHost`. So the configured start can be reached only inside the shipped binding: `headless-entry.ts`' `startOf` calls `src/production.ts`' `configuredStart` when the configuration hands no `config`. The `bin` file and its static check stay unchanged. `headless-entry.ts` is not in START rule 3's path list; it is the shipped binding the contract names ("reached through the shipped binding"), and the change is one call and its doc lines (recorded in ADR-404 and the PR).
- **The files:** `src/production.ts` (new: `productionRun`, exported; `configuredStart`, internal); `src/engine.ts` (`runs`, `CONFIG_SCHEMA`, `checkedConfig` holding the schema, FIX.9's include check and the unattended floor, used by `createReferenceEngine`; `resolved` exported to the module's siblings); `src/headless-entry.ts` (the call); `src/index.ts` (the export); the version and digest; the README; `test/production.test.ts` (new); `test/headless-bin.test.ts` (AC4 as a process); `test/scan.test.ts` (the two lists).
- **Size estimate at planning** (raw, at 3.4, at 2.9): `production.ts` 35, 119, 102; `engine.ts` 18, 61, 52; `headless-entry.ts` 3, 10, 9; `index.ts` 1, 3, 3; version, digest and README 5, 17, 15; `production.test.ts` 88, 299, 255; the process case 13, 44, 38; the two lists 2, 7, 6. Total 165 raw, 561 at 3.4 and 479 at 2.9, under the 1,050 proceed figure (the contract's own figure is 232 raw, 789 at 3.4).

## Test matrix

| AC | case (file) | mutant |
|---|---|---|
| AC1 absent | "answers T100e's start refusal unchanged when the document is absent" (`production.test.ts`) | M3 |
| AC1 valid | "gives the configuration an owner-only document holds, with the production bindings" | |
| AC1 `["config"]` | "refuses a document that is not UTF-8 / not JSON / over 65,536 bytes at config" | M2 (the cap) |
| AC1 `["config", "mode"]` | "refuses the file at 0644 / a link to a valid owner-only document / trust/ at 0755 at config/mode" | M1 |
| AC1 schema | "refuses an unknown member / a top-level __proto__ member / a runs member off its schema at the schema's path" | |
| AC2 | "refuses an operator include with an unattended run before any binding is built"; "passes the include with an interactive run / no include with an unattended run"; "refuses the same configuration in createReferenceEngine before any binding is called" | M4 |
| AC3 | "gives each launch the configured request and seams, with no wrapper and no sandbox"; "refuses a missing runs member … at its path" (5); "refuses no runs, or a workspace … that is not absolute and resolved" (5) | |
| AC4 in process | "starts with the production bindings and refuses an unknown definition before any model call" | |
| AC4 process | "starts the packed bin when configured and refuses an unknown definition (FIX.11a AC4)" (`headless-bin.test.ts`) | |
| AC4 unconfigured | T100e's "runs the packed bin, which refuses at start until the production bindings exist", unchanged | M3 |
| AC4 partly | "refuses a document configuring runs alone / the designation alone at the missing member's path" | |
| AC5 | `tooling/test/scripted-slot.test.mjs`; `adoption-graph.test.mjs`; the censuses and the egress kit in the gate | M5 |

## Progress

- **Implementation** (04:31Z to 04:45Z): `src/production.ts`, `engine.ts`' `runs`, schema and `checkedConfig`, the call in `headless-entry.ts`, the export, the version and digest, the README, and the cases. The landed digest `sha256:b6b959e5…` was reproduced from the built `TARGET_DECLARATION` at 0.11.0 (a probe script run from the package, then deleted) before the version moved; the new digest is `sha256:f93d71bd0d33f3a61edb0c3c8b6dd7360033d3199560e9c2c0f86800a8004cf3`.
- **Development runs:** `production.test.ts` first run 27/29: the two schema cases expected `["config"]`, while `validateConfig` answers `["config", "extra"]` and `["config", "__proto__"]` (the member's own path). The expectations were corrected to the reader's paths; then 29/29. `headless-bin.test.ts` 9/9 (5.5 s; T100e's start refusal unchanged, the configured process case 611 ms). The `reference-agent` suite under the cap: 47 files, 363 passed and 4 skipped, 107.7 s (04:39:31Z to 04:41:21Z, load 5.1). The package-reading tooling checks (`scripted-slot`, `adoption-graph`, `package-rules`, `contracts-peers`, `reference-agent-graph`, `engine-surfaces`, `glossary`, `licence`, `front-door`): 9 files, 200/200. `pnpm api` wrote only `reference-agent`'s reports (`productionRun`, `ReferenceConfig.runs`, the digest, the version); `api-report.test.mjs` 6/6; `pnpm semver` passed ("required major, recorded major"); `pnpm lint:glossary` clean.
- **Mutants M1 to M5** (04:42Z to 04:44Z), each killed on its own assertion (the PR body gives each diff and failing case). They ran before the review edits, which touched only comments, the unattended refusal's reason text, test titles and one added assertion in AC1's valid case; no line a mutant changed or a killing assertion read moved in meaning. M4's first form (a comparison with `"skipped"`) did not typecheck, so it was rerun in a form that builds (`length < 0`); only the building form counts. M1 mutated `sdk`'s `host.ts` and rebuilt `sdk`'s `dist`; after the restore (SHA256 `dbc85cbe…` matching) and the rebuild, `dist/defaults/host.js` and `host.d.ts` hashed as before (`ee5c9d92…`, `d4890821…`).
- **Self-review** (on-disk fallback: each changed file re-read from disk). Fixed: an unsafe `any` from `expect.any(Function)` (the tariff is now split out and called); new comment lines wrapped to 100 columns; the production run's doc names its `["config", "runs"]` refusal; the process case's helper throws on a layout refusal instead of writing to an empty path; AC1's valid case also reads the bound `run`'s placement; AC4's in-process case asserts the exact stderr and the hello record. The `bin`'s header comment is stale but the file stays unchanged by the contract's rule (ADR-404, Known limits).
- **The checkpoint** (the contract's: the source, the header, AC1 and AC2), measured on the files as written: 470 at the first measurement and 476 after the review edits (the source 216: `engine.ts` 81, `headless-entry.ts` 18, `index.ts` 1, `production.ts` 102, `target-manifest.ts` 4, `package.json` 2, README 8; `production.test.ts` lines 1 to 260), under the 679 stop-past figure. AC3, AC4 and the process case were written in the same pass, before the measurement; nothing was committed in between.

- **The final gate** (04:48Z to 05:18Z, after the last source edit; the PR body's § Verification gives the same figures):

The final gate ran once on the final tree, after the last source edit and before the change commit, 2026-12-16, on AC power, with no host sleep in any window (pmset's last Sleep and Wake lines read 2026-12-15 19:19:57 and 19:20:00 −0500 before and after every command). Every turbo run carried the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`. No command was rerun.

| command (cap) | window (UTC) | readings before → after (load, swap in use, free disk) | result |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 04:48:03 to 04:48:30 | 4.59, 8135 MB, 40 GiB → 5.16, 8135 MB, 40 GiB | 50/50, exit 0 |
| `TURBO_FORCE=true pnpm test:matrix` | 04:48:38 to 05:03:00 | 5.23, 8135 MB, 40 GiB → 6.56, 7983 MB, 41 GiB | exit 0: v24.22.2 51/51 (7m10s) pass, v26.13.0 51/51 (7m10s) pass |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 05:04:10 to 05:14:47 | 4.34, 7983 MB, 41 GiB → 6.32, 7967 MB, 41 GiB | exit 1, "lv11: 59/66 pass, 6 not-run": red only on scope-104 (`corpus-not-supplied`, as at the base); plat-100 (both lines) and scope-107 passed; krn-224 and plat-410 passed; not-run: krn-221 (`kit-not-run`), dx-150 (`example-not-run`), plat-207, plat-211, plat-212, plat-220 (`evidence-not-collected`) |
| `pnpm format:check` | 05:17:12 | 15.74, 7943 MB, 41 GiB | exit 0, "All matched files use Prettier code style!" |
| `TURBO_FORCE=true pnpm lint` (whole tree) | 05:17:33 to 05:18:21 | 15.13, 7943 MB, 41 GiB | 51/51, exit 0 |
| `pnpm api:check`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | 05:18:28 | 10.34, 7943 MB, 41 GiB | each exit 0: "api: no drift"; "semver: pass (4 change(s) against HEAD)", `@heniochos/reference-agent: required major, recorded major`; "registry: no drift"; "schemas: no drift" |

LV-11 ran with a copier taking 75 snapshots of the turbo logs; plat-100 passed both lines, so no line failed and no snapshot was needed. No signal death and no `intern.c` line in either log.

**The suites, each Node line (v24 / v26):** `reference-agent` 363 passed and 4 skipped, 79.80 s / 82.25 s (FIX.11's 86.7 / 88.2 s); `sdk` 585 passed and 1 skipped, 266.40 s / 268.58 s (FIX.11's 280.0 / 290.3 s); tooling 95 files, 747/747, 231.44 s / 230.84 s.

**The files this ticket adds or changes, and the watched files (v24 / v26; ADR-197's 120 s default):**
- `production.test.ts` 29/29, 489 / 543 ms; slowest the AC4 in-process case, 415 / 424 ms.
- `headless-bin.test.ts` 9/9, 5,228 / 5,210 ms; slowest the SIGINT case, about 1,022 / 981 ms; the configured process case 678 / 668 ms; T100e's start refusal unchanged and passing.
- `scan.test.ts` 10/10, 252 / 286 ms. `packed.test.ts` (3) 6,069 / 5,359 ms. `installation.test.ts` 3/3, 64 / 62 ms. `entry.test.ts` 1,234 / 1,234 ms. `policy.test.ts` 588 / 550 ms. `dry-run-scan.test.ts` 11,907 / 13,262 ms. `case-set.test.ts` (19) 1,654 / 1,645 ms, INJ-01f passing under the slow-case threshold. `sdk`'s `host-installation.test.ts` 5/5, 276 / 294 ms.

**The watched cases (v24 / v26), all passing:**
- `sdk-composed-containment.test.mjs` 27/27, 36,718 / 37,888 ms. The intermittent case (`:932`) 1,209 / 882 ms. The fence across two takeovers 2,224 / 2,283 ms. T97b's death case 794 / 894 ms.
- krn-221's case in `standalone.test.mjs` 60,296 / 58,336 ms (ADR-267's 600 s trigger); the file 71,340 / 69,050 ms; its injected 1,500 ms cap case 1,583 / 1,566 ms. The context kit's S3 shards: 1 at 4,810 / 4,320 ms, 2 at 3,113 / 3,027 ms, 3 at 2,815 / 2,450 ms.
- The composition census 25,944 / 25,428 ms (ADR-327's bounds), its real-tree cases: the kernel's census 6,276 / 6,450 ms, every census the tree carries 5,988 / 6,209 ms, the unpublished compositions 5,868 / 5,881 ms; krn-224 passed in LV-11.
- T97c.1's census (`secret-census-run.test.mjs`) passed, 4,293 / 3,525 ms.
- `composed-secret-use.test.ts`' first case 886 / 989 ms (its 2 s bound). `ledger`'s `append.test.ts:94` 4,148 / 4,076 ms.
- `composed-tools.test.ts` (12) 18,765 / 18,849 ms; its AC4 host-timer cases 6,075 and 6,063 ms / 6,081 and 6,225 ms (30 s bound).
- `composed-skills-direct.test.ts` (2) 1,706 / 1,719 ms. `ledger`'s `kit.test.ts` 8,373 / 10,656 ms.
- The egress kit's S2 case 2,006 / 1,694 ms. The `effects` kit (S0 to S4, its crash matrix's S3 included) 8,741 / 7,860 ms.
- The tooling checks that read packages: `adoption-graph` 67/67, 20,198 / 21,920 ms; `package-rules` 2,918 / 3,272 ms; `contracts-peers` 36 / 52 ms; `reference-agent-graph` 2,020 / 2,058 ms; `engine-surfaces` 118 / 159 ms; `glossary` 647 / 716 ms; `licence` 5,075 / 5,158 ms; `front-door` 81 / 90 ms; `api-report` 23,114 / 24,585 ms; `scripted-slot` 4/4, 220 / 223 ms.

**Swap and disk.** Swap stayed between 7,943 and 8,135 MB of 9,216 MB; free disk 40 to 41 GiB, so no disk wait. The load ran 4.3 to 15.7, from other work on the host. No interruption.

## Gap table

The contract re-read from disk in full and its list rebuilt fresh; it matches § Requirements and § Acceptance criteria above.

| item (spec §) | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 the document, its read, absent, refusals, no path of its own | fixture-verified | fixture-verified | met | `src/production.ts` `configuredStart` (`operatorFile(layout, "reference-agent.json", 65_536)`, then `checkedConfig`); AC1's 10 cases; M1, M2, M3 |
| D2 `runs` in `ReferenceConfig` and `CONFIG_SCHEMA` | fixture-verified | fixture-verified | met | `engine.ts` `ReferenceConfig.runs`, `CONFIG_SCHEMA.properties.runs` (closed, all required, `admission` closed); AC1's runs-off-schema case |
| D3 the configuration check, in the `bin` and in `createReferenceEngine` | fixture-verified | fixture-verified | met | `engine.ts` `checkedConfig`, called by `configuredStart` before any binding and by `createReferenceEngine` first; AC2's 4 cases; M4 |
| D4 the production `run` | fixture-verified | fixture-verified | met | `productionRun`; AC3's 11 cases; M5 with `scripted-slot.test.mjs` |
| D5 the `bin` starts when configured | fixture-verified | fixture-verified | met | `headless-entry.ts` `startOf` → `configuredStart`; AC4 in process, as a process, unconfigured (T100e's case unchanged) and partly configured |
| D6 versions and docs | engineered | engineered | met | `package.json` and `TARGET_DECLARATION` 0.12.0; digest `b6b959e5…` reproduced, then `f93d71bd…`; README "The production configuration" and "The start" |
| D7 ADR-404 | engineered | engineered | met | `docs/adr/ADR-404-the-production-configuration-run-and-bin-start.md`; index regenerated |
| D8 the records | engineered | engineered | met | the D-T96b-3 and D-T96b-1 notes at the close (ledger lines §§ 5.1, 5.2) |
| AC1 to AC4 | fixture-verified | fixture-verified | met | `test/production.test.ts` 29/29 and `test/headless-bin.test.ts` 9/9, on both Node lines in the gate |
| AC5 census and gates | engineered | engineered | met | `scripted-slot` 4/4; `adoption-graph` 67/67; T97c.1's census, the composition census and the egress kit green and unchanged |
| AC6 versions | engineered | engineered | met | semver pass; no other package moved; lockfile unchanged |
| AC7 style gate | engineered | engineered | met | format:check and whole-tree lint in the gate |
| AC8 records | engineered | engineered | met | the close commit |
| universal | engineered | engineered | met | the gate, ADR-404, BUILD_INDEX `101j`, the LEDGER |
| out of scope (no change to `contracts`, `sdk`, `sandbox`, `authority`, `deployment`, the fixtures, the spec; no floor changes; no live leg) | — | — | met | `git status`: every changed path is in `packages/reference-agent/` or the records; M1's `sdk` mutant was restored byte-exact |
| invariants (library of parts, enforced safety, one ledger identity, secrets, live-first, reserved strings) | — | — | met | no new graph edge; no record kind; fake credentials; no LV cell claimed; `config_invalid` and exit 2 as landed |
| operating clauses (`00_MANIFEST.md § Operating rules`) | — | — | met | dates from `date -u`; CI read by `ci-boundary.sh` at the close; layers stated; no living-record pin; protected records appended only; the harness in this header |

Gaps found after the first implementation, and closed: the two schema cases' expected paths (the reader names the member); an unsafe `any` in AC3's case; comment width; the production run's doc missing its `["config", "runs"]` refusal; the process helper's empty-path fallback. A reading named rather than closed: `headless-entry.ts` changes as the shipped binding (ADR-404 decision 5), since START rule 3's list does not name it.

## Evidence log

- Probe (deleted): the built `TARGET_DECLARATION` at 0.11.0 digests to `sha256:b6b959e5…`, equal to the pin; at 0.12.0 to `sha256:f93d71bd0d33f3a61edb0c3c8b6dd7360033d3199560e9c2c0f86800a8004cf3`.
- Probe (a temporary log line in the AC4 in-process case, removed before any commit; `grep -c PROBE` 0): its stderr is exactly `heniochos-cli: not_found\n`, and its records are `hello`, then `result`.
- The host-path grep over every new and changed file, the records included, for the four host-path prefixes the START names: no match (rerun at the close).

## Evidence report

The PR body (`docs/build/pr/FIX.11a.md`) is the full report, drawn from this ledger. In short:
- **What was driven.** `reference-agent`'s start over per-test homes (AC1 to AC4): the document read through `operatorFile`, absent (T100e's refusal unchanged), valid (the configuration and the production bindings) and refused at `["config"]`, `["config", "mode"]` and the schema's paths; the configuration check refusing an include with an unattended run before any binding is built, and in `createReferenceEngine` before any binding is called; the production `run`'s exact request and seams; the configured start refusing an unknown definition with `not_found` before any model call, in process and as the packed `bin`'s process under T100e's network denial.
- **The mutants.** M1 to M5 each fail their named cases on their own assertions, each restore checked against its SHA256.
- **The gate.** Green at its first run, with no rerun: typecheck 50/50; the matrix 51/51 on both lines; LV-11 59/66, red only on scope-104 `corpus-not-supplied`, with plat-100 and scope-107 passing; format clean; lint 51/51; api with no drift; semver, registry and schemas clean.
- **AC tally:** AC1 to AC4 met (fixture-verified); AC5 to AC8 and the universal AC met (engineered). None is partial or missed.
- **Deviations:** none. One reading is named: the configured start is reached through the shipped binding, `headless-entry.ts`' `startOf` (ADR-404 decision 5), with the `bin` file and its static check unchanged.
- **Not run:** no live leg (none is this ticket's). The trace is not recorded, by the chain's precedent.
- **ci:** none-declared (locally-green), read at the close.
