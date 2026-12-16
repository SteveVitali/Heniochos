# FIX.11a — The production configuration, `run` and the `bin`'s start

- **Spec:** `docs/tickets/101j_FIX.11a__production-configuration-and-bin-start.md` (SHA256 `04d49100…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-11a`, base `stevenvitali/heniochos-spec1-fix-11` at `64c5868c` (FIX.11a's insert, on FIX.11's close `5727b421`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-16-FIX.11a-worker-start.txt`, SHA256 33533af0…) and the worker prompt (a65c9a4f…). No ruling was asked for.
- **Commits:** the change (`feat(reference-agent): FIX.11a the production configuration, run and bin start`), then the close (`docs(build): close FIX.11a`), which carries the two DEFERRALS notes, BUILD_INDEX, the LEDGER and the run ledger's close lines.
- **ADR:** ADR-404 records the document's path and name, its read, the `runs` member, the configuration check, the production `run`, the start through the shipped binding, and the four design points (the workspace from the configuration, a configured admission mode, the document's name and place, and FIX.11's reader).
- **Requirement ids:** none stamped. Bound: REQ-SEC-518, REQ-PLAT-508, REQ-DX-317 and REQ-DX-320 (the contract's § Notes). T105 claims the packed `bin`'s cells live.

## Summary

The shipped `bin` now starts over the production composition when the installation is configured, and refuses exactly as T100e left it when it is not.
- **The document** is `reference-agent.json` in the layout's `trust/`. It is read once at start through FIX.11's host-port member `operatorFile(layout, "reference-agent.json", 65_536)`: owner-only, never a link, bounded, fatal UTF-8 and parsed with no reviver. Then `checkedConfig` runs `validateConfig` against the closed `CONFIG_SCHEMA`, FIX.9's include check, and the new check.
- **`ReferenceConfig.runs`** holds `limits`, `workspace`, `admission` (`mode`, `channel`), `capabilities` and `tariff`. It is closed in the schema, with no default.
- **The configuration check** (REQ-SEC-518's floor at configuration) refuses a non-empty `operator.workspaceInclude` with `runs.admission.mode: "unattended"`, `config_invalid` at `["config", "runs", "admission", "mode"]`. It runs in the `bin`'s start before any binding is built, and in `createReferenceEngine` before any binding is called.
- **`productionRun(config)`** (`src/production.ts`, exported) builds each launch's request and seams from `runs` alone:
  - the request: the limits, the placement `exec-reference-agent` over `runs.workspace`, and the admission facts with the launch's principal and `writableRoots: [runs.workspace]`;
  - the seams: the model endpoint and capabilities, `tariff: () => runs.tariff` and `decisions: {}`;
  - no wrapper and no `sandbox`.
- **The start** is reached through the shipped binding. `runHeadlessProcess`'s start calls `configuredStart` when the configuration hands no `config`, as the `bin`'s does.
  - With a document, it checks it, builds the production `run` and then FIX.11's `productionIdentity`, and starts `createReferenceEngine`.
  - With none, the configuration is handed on unchanged, so the start refuses at `["bindings", "identity"]` as before.
  - **The `bin` file and T100e's static check are unchanged.**

## The reading named here

**The shipped binding changes, not the `bin`.** START rule 3's path list names `src/production.ts`, `src/engine.ts`, `src/index.ts` and the `bin` only if the start cannot be reached through the shipped binding. The `bin`'s configuration is `{ bindings: { fetch } }`, and T100e's static check admits only the calls `runHeadlessProcess` and `createCompositionHost`. So no change confined to `production.ts` and `engine.ts` can reach the configured start: `startOf` refuses at `["bindings", "identity"]` before `createReferenceEngine` is called. The contract's "reached through the shipped binding" therefore changes `src/headless-entry.ts`' `startOf`, the shipped binding, by one call and its doc lines (ADR-404 decision 5). The `bin` file and its check are untouched.

## The landed assertions this change touches

- `headless-bin.test.ts`: T100e's unconfigured refusal ("runs the packed bin, which refuses at start until the production bindings exist") and its static check pass unchanged. The file gains one process case and a `configured` option on its `child()` helper. Its packed-`bin` cases already ran with `HOME` and the XDG roots under the case's root.
- `scan.test.ts`: its two pinned lists gain `production.ts` and `./production.js`, and nothing else.
- `packed.test.ts`: unchanged. Its pins read `TARGET_DECLARATION_DIGEST` and the `bin`'s text from the tree, so they follow the new version and digest with no edit.
- Unchanged: `entry.test.ts`, `policy.test.ts`, `installation.test.ts`, the cold-start, first-run and headless-child fixtures, and `release-gates/abort.mjs`.

## Acceptance criteria

| AC | layer (required → achieved) | status | evidence |
|---|---|---|---|
| AC1 the document | fixture-verified → fixture-verified | met | `test/production.test.ts` "the configuration document (FIX.11a AC1)", 10 cases: absent (T100e's refusal), valid (the configuration and the production bindings), `["config"]` ×3, `["config", "mode"]` ×3, the schema's path ×3 (`["config", "extra"]`, `["config", "__proto__"]`, `["config", "runs", "workspace"]`); every invocation asserts that no host path is printed |
| AC2 the check | fixture-verified → fixture-verified | met | "the configuration check (FIX.11a AC2)", 4 cases: refused before any binding (no start, no dial, no installation record), the two passes, and `createReferenceEngine` refusing with no host member read and no composition constructed |
| AC3 the run | fixture-verified → fixture-verified | met | "the production run (FIX.11a AC3)", 11 cases: the exact request and seams (`toStrictEqual`; no `sandbox`, no wrapper; the tariff), each missing member at its path, no `runs`, and four unresolved workspaces |
| AC4 the start | fixture-verified → fixture-verified | met | in process: "starts with the production bindings and refuses an unknown definition before any model call" (hello then result; `not_found` at `["definition"]`, exit 2, stderr `heniochos-cli: not_found`; the transport never dialled; the installation record written). As a process: `headless-bin.test.ts` "starts the packed bin when configured and refuses an unknown definition (FIX.11a AC4)" (the same answer; the denial records no network attempt and only the sidecar's fork, which exited). Unconfigured: T100e's case unchanged. Partly configured: 2 cases |
| AC5 census and gates | engineered → engineered | met | `scripted-slot.test.mjs` 4/4; `adoption-graph.test.mjs` passed (no computed import); T97c.1's census, the composition census and the egress kit unchanged and green in the gate; the landed assertions above pass |
| AC6 versions | engineered → engineered | met | `reference-agent` 0.12.0; `sha256:b6b959e5…` reproduced first, then `sha256:f93d71bd0d33f3a61edb0c3c8b6dd7360033d3199560e9c2c0f86800a8004cf3`; semver "required major, recorded major" (the 0.y minor); no other package moved; `pnpm-lock.yaml` unchanged |
| AC7 style gate | engineered → engineered | met | § Verification |
| AC8 records | engineered → engineered | met | the D-T96b-3 and D-T96b-1 notes at the close; no row opens or flips |
| universal | engineered → engineered | met | verification green; ADR-404; BUILD_INDEX row `101j`; LEDGER advanced; dates from the clock |

## Mutants

Each was run against its named cases only, by a test-name filter, and restored byte-exact with its SHA256 checked. Each mutated module built (`tsc` exit 0) and loaded, and each kill is on the case's own assertion. None is committed.
- **M1, the owner-only check skipped** (`sdk`'s `host.ts`: `ownerOnly` answering true, and `O_NOFOLLOW` dropped from the open; `sdk`'s `dist` rebuilt, then rebuilt after the restore, with `dist/defaults/host.js` and `host.d.ts` hashing as before). All three `config/mode` cases failed: `expected 3 to be 2` (the document was accepted and the start called).
- **M2, the size cap skipped** (`production.ts`: the cap passed as 1,048,576). "refuses a document that is over 65,536 bytes at config" failed: `expected 3 to be 2`.
- **M3, an absent document read as an empty configuration** (`production.ts`: `checkedConfig(document.value ?? {})` with the absent branch removed; `dist` rebuilt). AC1's absent case and T100e's packed-`bin` case both failed: the refusal's path read `["config"]`, not `["bindings", "identity"]`.
- **M4, the configuration check skipped** (`engine.ts`: `included` computed as `length < 0`). Both AC2 refusal cases failed: `expected 3 to be 2`, and `createReferenceEngine`'s refusal did not match `config_invalid` at the mode's path.
- **M5, the production run binds a wrapper** (`production.ts`: the model seam gains `wrapper: (client: never) => client`). `scripted-slot.test.mjs`' tree case failed, naming `packages/reference-agent/src/production.ts:63: binds wrapper: an object-literal member`. The case reads the syntax tree, so no build stands between the mutant and its run.

## Host safety

- No network beyond loopback, no provider call and no paid call, in any process. `no-network` is the first import of the new test file. AC4's process case ran under T100e's network denial, which recorded no attempt.
- No real `/usr/bin/sandbox-exec` of this ticket's: nothing is placed in AC4. The process case's denial recorded only the sidecar's fork.
- Every home is a per-test temporary root, and the process case's `HOME` and XDG roots are under it. No case calls `createCompositionHost()`'s real readers in process.
- Fake credentials only. No host path is written in any committed file (the grep is in the run ledger).

## Deferrals

- **Noted at the close:** D-T96b-3 (the production bindings have landed; stays OPEN until T105 runs the packed `bin`) and D-T96b-1 (the packed `bin` now starts over the production composition; stays OPEN), as the ledger lines' §§ 5.1 and 5.2 give them.
- **Opened, flipped:** none. No OPEN FINDINGS line is added.

## Versions

- `reference-agent` 0.11.0 → 0.12.0 (the 0.y minor). `TARGET_DECLARATION`'s version 0.12.0, and `TARGET_DECLARATION_DIGEST` `sha256:b6b959e5…` (reproduced first) → `sha256:f93d71bd…`.
- No other package moves. `pnpm-lock.yaml` is unchanged.

## Verification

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

## Size

Measured with `git diff --numstat` against the base (insertions plus deletions), excluding the generated `api/` reports (20 lines). No factor is applied to a measured count.
- **Source, 216:** `src/production.ts` 102 (new), `src/engine.ts` 81, `src/headless-entry.ts` 18, `src/target-manifest.ts` 4, `package.json` 2, `src/index.ts` 1, README 8.
- **Cases, 421:** `test/production.test.ts` 347 (new), `test/headless-bin.test.ts` 72, `test/scan.test.ts` 2.
- **Total 637,** under the 1,050 stop. The checkpoint (the source plus `production.test.ts`' header, AC1 and AC2, lines 1 to 260): 470 at the first measurement and 476 after the review edits, under its 679 figure. The planning estimate was 165 raw, 561 at 3.4 and 479 at 2.9.

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` or `@ts-expect-error` is added.

## Known limits

- **The `bin`'s header comment** still describes T100e's state ("No landed source builds the production `identity` and `run` bindings yet"), since the contract keeps the `bin` file unchanged. The README and ADR-404 describe the start as it now stands.
- **The unconfigured `bin` now makes the layout's owner-only directories** under its home before it refuses (the host port's `operatorFile` makes them, as for the installation record). A hand-loosened `trust/` is refused at `["config", "mode"]`, and a host outside the C0 layout gets the layout's refusal (exit 3).
- **A direct `sdk` embedder's own `run`** sets its own admission facts, which no configuration check sees. That stays FIX.9's OPEN FINDINGS line for REC.2.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
