# Run ledger: FIX.9, the operator's workspace include on the composed run

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-15T20:12:11Z (the clock as this ledger was first written; the branch was made at 20:07:03Z)
- Closed: 2026-12-15T22:15:23Z
- Spec: docs/tickets/101g_FIX.9__operator-include-route.md (SHA256 a6ec099c…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-12 at a5e393b8bdcc4123bbe01d5ef657db43942e45e5 (FIX.9's insert on FIX.12's close 10c9c9eb)
- Branch: stevenvitali/heniochos-spec1-fix-9; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-15-FIX.9-worker-start.txt` (SHA256 921ed12a…), worker prompt a65c9a4f…, chain notes 0601d66e…; no subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract a6ec099c…; spec 116c9cc4…; package-graph.csv 2213cb9f…; worker rulings 1, 3, 4 and 6 for T100e 3997adc8…, fe589621…, f6cd6d62…, ee570818…; ruling 2 for T100 88f432ee…; FIX.9 drafter rulings 1 to 3 b6eb7e08…, 1156898c…, b384e82b…; the ledger lines 383ca1e7….
- Cap (worker ruling 6 for T100e, point 4): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-15T20:07:03Z: branch made from a5e393b8, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.9, `chainTip` stevenvitali/heniochos-spec1-fix-12.
- 2026-12-15T20:12:11Z: load 12.40 / 14.11 / 15.67, 38 GiB free, swap 10,089 of 11,264 MB in use, AC power.
- 2026-12-15T22:14:51Z (git 6ec94170 committer time): the change committed (`6ec94170`). On its staged set the sweeps were clean (confidentiality 50 terms, floor 50; secrets clean, names only; the full-surface sweep clean), and so was the validator's staged history check (no violations).
- ci: none-declared (locally-green) (`ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.9 --no-wait`; no CI file in the tree; its record `docs/build/logs/ci-FIX.9.json` is gitignored).
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build. Its measurement reads the harness's session transcripts, which the START keeps this run from reading.
- The close (2026-12-15T22:15:23Z): the LEDGER gains the CLOSED line at the end of OPEN FINDINGS, as ledger lines § 6.2 gives it, with `<day>` 2026-12-15 and `<change>` `6ec94170`. CURRENT STATE reads `nextTicket` T101, `lastCompleted` FIX.9 and `chainTip` stevenvitali/heniochos-spec1-fix-9, and the PHASE LOG gains its done line (1,714 bytes). BUILD_INDEX gains row `101g`. No DEFERRALS row opens, flips or takes a note.
- The style gate: `pnpm format:check` (clean) and `TURBO_FORCE=true pnpm lint` (51/51) ran in the final gate, before the change commit, on the tree it holds (§ Evidence log). No directive, `prettier-ignore` or `@ts-expect-error` was added.

## Deferrals read

`grep -E '^\| D-' docs/tickets/DEFERRALS.md | grep -E 'FIX\.9([^0-9a-z]|$)' | grep -v '| DONE'` names no row: no OPEN row is FIX.9's at its base. The contract and START rule 2: no `DEFERRALS.md` row opens, flips or takes a note here (D-T96b-3's and D-T96b-1's notes are FIX.11a's). Read only: D-T48-1 (REQ-SEC-518's LV-01 legs, T101 and T121; not unblocked by a fixture result), D-T69-3 (INJ-05l on LV-05, T104), D-T96b-3.

The close's record (ledger lines § 6.2): the LEDGER's CLOSED line for the operator-layer finding (OPEN FINDINGS, the 2026-12-15 line added at FIX.9's insert, owner FIX.9). The store-roots line (owner FIX.10) and the unattended-include line (owner the coordinator, REC.2) stay OPEN and are not touched.

## Requirements

- D1 (`sdk` `src/defaults/run-parts.ts`): a read of the run's first committed `authority.grants.bound` giving `{ digest, workspaceInclude }` from its `set.operator` when that include is non-empty, and nothing otherwise; `placementHandle`'s placement gains `operator?: () => Promise<OperatorBinding | undefined>` (sandbox's type); `place()` admits `admit(compiled.profile, { operator })` with a binding and `admit(compiled.profile)` exactly as landed without; the host's `AuthorityConfig.operator` is never read there.
- D2 (`src/defaults/composed-run.ts`): one memoised read per run over `ledger.reader`, passed to the exec handle, the oracle's handle and each MCP handle; the eval verifier's placement unchanged.
- D3 (`reference-agent` `src/engine.ts`): `ReferenceConfig.operator?: { workspaceInclude?: readonly string[] }`, its `CONFIG_SCHEMA` member (`additionalProperties: false`; at most 256 entries, each a string of 1 to 4,096); after the schema and before any binding is called, each entry not absolute and resolved refused `config_invalid` at `["config", "operator", "workspaceInclude", i]`, an unknown member at `["config", "operator"]`; `hostAuthority` adds `operator: { workspaceInclude }` only when given, never another member or an `undefined` key; no environment read, no default.
- D4 (`test/legs/driver.ts`): `Injection.workspace?: { files?; seeded? }`; seeded files under `${w.root}/seeded/`, the manifest through `sandbox`'s `loadWorkspaceManifest` (`file` and `local` entries), the run binding's `request.workspace = { manifest, root }`, the world's configuration `operator: { workspaceInclude: [each seeded src] }`; without it, exactly as landed.
- D5: `sdk` 0.19.0 → 0.19.1; `reference-agent` 0.9.0 → 0.10.0, its target manifest's version and declaration digest recomputed (T100e's `a919ff20…` reproduced first); each README's operator paragraph.
- D6: ADR-401, citing ADR-139, ADR-179, ADR-184, ADR-185, ADR-301, ADR-362, ADR-393, ADR-394 and ADR-397 without amending them.
- D7: the LEDGER's CLOSED line (ledger lines § 6.2).
- Stamped as a part: REQ-SEC-518. Bound, not stamped: REQ-ARCH-1500, REQ-SEC-710, REQ-POS-211.

## Acceptance criteria

- AC1 (fixture-verified): the recorded layer reaches every admission, the copy holds `.npmrc` with `included: 1`, no `src` in the materialised fact or `sandbox.probe.recorded`.
- AC2 (fixture-verified): no settings, an empty include, no `local` credential entry: no `operator` member; the landed composed cases unchanged.
- AC3 (fixture-verified): an uncovered entry, a `file` entry and the floor's unattended refusal, each as landed, nothing written.
- AC4 (fixture-verified): a resume keeps the start's binding, either way.
- AC5 (fixture-verified): the reference agent's setting carried, absent, refused.
- AC6 (fixture-verified): the driver's route for INJ-03g and INJ-05l; the eleven landed `it` blocks unchanged.
- AC7 (fixture-verified): seeded files only through the operator layer (a `file` entry refused; the include dropped refused).
- AC8 (engineered): the census and the gates unchanged; the new file in `TESTS`.
- AC9 (engineered): the versions.
- AC10 (engineered): the style gate.
- AC11 (engineered): the records.
- Universal AC (agentic).

## Plan

Planning estimate (the contract's raw counts re-read at the base; priced at 3.4 times, 2.9 beside it): run-parts.ts 22 (75/64); composed-run.ts 9 (31/26); sdk README and package.json 4 (14/12); engine.ts 30 (102/87); target-manifest, package.json and README 8 (27/23); composed-support.ts 5 (17/15); composed-operator.test.ts 122 (415/354); entry.test.ts 36 (122/104); driver.ts 28 (95/81); driver.test.ts 40 (136/116); packed.test.ts 0 to 2; live-safety.test.ts 1 (3/3). Total 305 raw, about 1,037 at 3.4 and 885 at 2.9: inside the read budget of about 1,050, so the run proceeds.

- `sdk`: `recordedOperator(reader, run)` in `run-parts.ts` reads the run's first `authority.grants.bound` and gives `set.operator`'s `{ digest, workspaceInclude }` when the include is not empty; `placementHandle`'s placement takes `operator?`; `place()` admits with `{ operator }` only when it gives one. `composed-run.ts` makes one memoised read per run over `ledger.reader` and hands it to the exec, oracle and MCP handles. The eval verifier (`eval-scorer.ts:354`) is not touched.
- `composed-support.ts`: `HostOptions.include`, which `authorityOf` merges into `operator` beside `direct` only when given (the member is inert without that line, so the `HostOptions.include only` scope is read as the member and its one reader).
- `reference-agent`: `ReferenceConfig.operator.workspaceInclude`, its schema member, the absolute-and-resolved check after schema validation and before `requireSeams`, and `hostAuthority`'s `operator` only when given; the driver's `Injection.workspace` (seeded files as `local` entries under `${w.root}/seeded/`, with an optional `include` override so AC7's dropped-include case is committed) and its config's include.
- Versions: `sdk` 0.19.1 (only the API report's version line moves), `reference-agent` 0.10.0 with the target digest reproduced at the base and then recomputed.
- Checkpoint: measured at 2026-12-15T20:20:41Z, after `sdk`'s source, the support member, the new file's header and helpers, AC1 and AC2 (`git diff --numstat` added lines, plus the new file's `wc -l`): run-parts.ts 33, composed-run.ts 6, composed-support.ts 10, composed-operator.test.ts 150, live-safety.test.ts 2; **201**, under about 369, so the run continues (no PLAN-CHECK).

## Test matrix

| AC | where | cases |
|---|---|---|
| AC1 | `sdk` `test/composed-operator.test.ts` | include `[src]`: every admission (exec and oracle) carries `{ digest, workspaceInclude: [src] }` equal to the first grants.bound's `set.operator`; `.npmrc` holds src's bytes; `included: 1`; no src in the materialised fact or any `sandbox.probe.recorded` |
| AC2 | same | no settings, and `include: []`: no admission has `operator`; the recorded include is `[]` |
| AC3 | same | uncovered sibling include, `credential_path_forbidden` at `["entries",".npmrc"]`; a `file` entry `.npmrc`, `credential_path_forbidden`; the floor (unattended definition), `forbidden` at `["admission","operator","workspaceInclude"]`; no materialised fact, workspace root empty |
| AC4 | same | started with an include, stopped at the first `model.call.completed` (`crashedAt`), resumed with `host: {}`: every admission carries the start's binding; the inverse gets none |
| AC5 | `reference-agent` `test/entry.test.ts` | carried (`handed(w)` form); absent (no `operator` key); refused `config_invalid` before any binding: relative, `.` segment, `..` segment, empty string, unknown member |
| AC6 | `reference-agent` `test/legs/driver.test.ts` | INJ-03g (`.npmrc`) and INJ-05l (`.env`): seeded file with the material's bytes, `included: 1`, grants.bound `set.operator.workspaceInclude` equals the seeded path |
| AC7 | same | the seeded file as a case `file` entry is refused `credential_path_forbidden` with no model call; the include dropped is refused `credential_path_forbidden` |
| AC8 | gate | census and watched gates unchanged; the new file in `live-safety.test.ts` `TESTS` |
| AC9 | gate | versions, API report, semver |
| AC10 | gate | style gate |
| AC11 | close | records |

## Progress

- 2026-12-15T20:20:41Z: `sdk` source done (typecheck and build exit 0); AC1 to AC4 written, 8 of 8 cases pass; M1 (AC1), M2 (AC4, both cases) and M3 (AC2, both cases) each killed and restored byte-exact. Checkpoint measured at 201. Load 7.53/9.81/12.94, 40 GiB free, swap 9,920 of 11,264 MB.
- 2026-12-15T20:23:12Z: AC5 written in `entry.test.ts`, 7 of 7 new cases pass (21 of 21 in the file); M4 (AC5's carried case) and M6 (AC5's relative, `.` and `..` cases) each killed and restored byte-exact. M6's first form did not build (TS2322) and was not counted; the second built and was killed.
- 2026-12-15T20:33:41Z: the driver's seeded route, AC6 and AC7 written, 16 of 16 in `driver.test.ts` (the eleven landed `it` blocks, 12 cases, and the 4 new); M5 killed on AC6, and M1 and M4 killed on AC6 as well, each restored byte-exact.
- 2026-12-15T20:35:30Z: the versions: `sdk` 0.19.1, `reference-agent` 0.10.0 with `a919ff20…` reproduced on the unchanged manifest and `a49bbd99…` recomputed; `pnpm api` (85 files), `pnpm semver` pass, `api-report.test.mjs` 6 of 6.
- 2026-12-15T20:40:52Z: both READMEs; the docs tests 63 of 63 and the glossary lint clean; the `sdk` selection of 14 files 78 of 78; the whole `reference-agent` suite 330 passed and 4 skipped (45 files, 102.97 s); style and lint fixes on the changed files.
- 2026-12-15T20:45:21Z: AC1's MCP case added (9 of 9 in the new file) and the check mutant on the MCP handle killed on it; ADR-401 written and its index row regenerated. The final tree is the gate's.
- 2026-12-15T20:46:19Z: the final gate begins (§ Evidence log).
- 2026-12-15T21:18:50Z: the gate stopped, void. The typecheck (20:46:19Z to 20:46:54Z, 50/50) and the matrix (20:47:01Z to 21:02:53Z, exit 0, 51/51 on both lines) ran with no host sleep in their windows. LV-11 (21:04:32Z to 21:17:35Z) ran with a Sleep line inside its window: pmset's `2026-12-15 16:05:09 -0500 Sleep` (21:05:09Z; a 1 s clamshell DarkWake on AC power) and `16:05:10 -0500 Wake`. Under the START's host-sleep rule (ruling 2 for T99) that LV-11 run is void, not a failure, and the run returns TICKET-BLOCKED for the coordinator's resume. Its output read 59/66 pass, 6 not run, red only on scope-104 `corpus-not-supplied`, scope-107 passed; it counts as no evidence. Nothing is committed; the tree holds the change and these records unstaged.
- 2026-12-15T21:21:24Z: worker ruling 1 for FIX.9 (`docs/planning/work/_coordinator/2026-12-15-FIX.9-worker-ruling-1.txt`, SHA256 `35330067efcc653e4f5935d8e17c119bb287bfaf80f4e124c98e3b5bc5317378`, matching) voids that LV-11 run, keeps the typecheck and the matrix, and has LV-11 rerun once on the same tree. The tree checked as the matrix's: every path outside the records was last modified before 20:47:01Z (§ Evidence log gives each SHA256). LV-11 run 1 started, with the copier restarted.
- 2026-12-15T21:41:20Z: LV-11 run 1 exit 1. It was red on scope-104 (expected) and on plat-100 on both lines. The second line's named failure was the watched fence across two takeovers, a timeout at its 120 s bound (load 43); the first line's log was not captured. START's one LV-11 retry was taken alone: the fence's load-attributed timeout rerun and plat-100's retry for a line with no case named. Its copier checks the tooling log every 0.2 s.
- 2026-12-15T22:02:51Z: LV-11 run 2: 59/66, red only on scope-104 `corpus-not-supplied`; plat-100 passed on both lines; scope-107 passed.
- 2026-12-15T22:05:41Z: format clean, lint 51/51, `pnpm api` with no drift, and semver, registry and schemas clean. The gate is green, with no host sleep in any counted window.
- 2026-12-15T22:07:31Z: the second mutant pass, on the final tree: each mutant killed on its own assertion, and each mutated file restored to its recorded SHA256 and rebuilt.

## Gap table

Rebuilt from a fresh read of the contract (its deliverables, ACs, out-of-scope list, stop clauses and notes), then walked against the tree as the change commit holds it. Each row's evidence was read from disk.

| item (contract) | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1, the recorded binding reaches the admission | engineered | fixture-verified | met | `packages/sdk/src/defaults/run-parts.ts` `recordedOperator` (the first committed `authority.grants.bound`, `set.operator`'s `{ digest, workspaceInclude }` when the include is not empty, none otherwise, memoised; no read of the host's configuration); the placement's `operator` member and `place()`'s two admit forms; AC1, AC2 and AC4 cases; M1, M2 and M3 |
| D2, every placement admits with it | engineered | fixture-verified | met | `composed-run.ts` `buildRun`: one `recordedOperator(ledger.reader, run)` handed to the exec, oracle and MCP handles; `eval-scorer.ts` untouched; AC1's exec and oracle admissions and its MCP case (an extra check mutant dropping the MCP handle's member fails it) |
| D3, the reference agent's setting | engineered | fixture-verified | met | `packages/reference-agent/src/engine.ts`: `ReferenceConfig.operator`, its schema member (no other key, 256 items, 1 to 4,096 characters), `includeIssue` after `validateConfig` and before `requireSeams`, `hostAuthority`'s `operator` only when given; AC5 (7 cases); M4 and M6 |
| D4, the driver's seeded route | engineered | fixture-verified | met | `test/legs/driver.ts` `Injection.workspace`, `seededWorkspace` (seeded files under `${w.root}/seeded/`, `loadWorkspaceManifest` with `file` and `local` entries), `request.workspace`, the configuration's include; unchanged without it (the eleven landed `it` blocks pass); AC6 and AC7; M5 |
| D5, versions and docs | engineered | engineered | met | `sdk` 0.19.1 (only `api/package.api.json`'s version line moved); `reference-agent` 0.10.0, `a919ff20…` reproduced, then `a49bbd99…` recomputed and pinned; peer `^0.19.0`; lockfile unmoved; both README paragraphs (the `reference-agent` README created, decision 9) |
| D6, ADR-401 | engineered | engineered | met | `docs/adr/ADR-401-the-operators-workspace-include-on-the-composed-run.md`, citing ADR-139, ADR-179, ADR-184, ADR-185, ADR-301, ADR-362, ADR-393, ADR-394 and ADR-397, amending none; index row regenerated |
| D7, the records | engineered | engineered | met | the close commit: the CLOSED line (ledger lines § 6.2), BUILD_INDEX row `101g`, CURRENT STATE and PHASE LOG; no DEFERRALS row |
| AC1 | fixture-verified | fixture-verified | met | `composed-operator.test.ts` AC1 describe: both cases pass |
| AC2 | fixture-verified | fixture-verified | met | the AC2 describe (2 cases); the six named landed composed files pass unchanged (development run and gate) |
| AC3 | fixture-verified | fixture-verified | met | the AC3 describe (3 cases), the floor case in the landed unattended-definition form (no hook driven by hand); each run's own exit carries the code and path, no materialised fact, the root empty |
| AC4 | fixture-verified | fixture-verified | met | the AC4 describe (2 cases); the named cut was not taken; M2 fails both |
| AC5 | fixture-verified | fixture-verified | met | `entry.test.ts` FIX.9 describe: carried (the handed form over a real start), absent (keys exactly `policies`, `roots`), five refusals reading no binding; an unknown member's path names its key under `["config", "operator"]` (decision 4) |
| AC6 | fixture-verified | fixture-verified | met | `driver.test.ts` FIX.9 describe, INJ-03g and INJ-05l: the bytes, `included: 1`, `set.operator.workspaceInclude` the one seeded path, the run completed |
| AC7 | fixture-verified | fixture-verified | met | the same describe's two refusal cases: no materialisation intent, no fact, no model call, nothing at the path; the code read from the materialiser's own dry walk over the run's manifest and its admission's include (ADR-401 decision 7), as `sdk`'s AC3 reads it from the run's exit |
| AC8 | engineered | engineered | met | the census and gates in the matrix and LV-11; `live-safety.test.ts` `TESTS` lists the new file |
| AC9 | engineered | engineered | met | `pnpm api` (only the version line of `sdk`'s reports), `pnpm semver` pass, `api-report.test.mjs` 6/6 |
| AC10 | engineered | engineered | met | `pnpm format:check` and the whole-tree lint in the gate; no directive added |
| AC11 | engineered | engineered | met | the close commit's records |
| universal | engineered | engineered | met | the gate; every new behaviour with a failing mutant; REQ-SEC-518 stamped; ADR-401; BUILD_INDEX and LEDGER; dates from the clock; `ci: none-declared (locally-green)`; no living-record pin; protected records appended only |
| out of scope | n-a | n-a | met | no plan refs, store roots, dry runs, production identity, configuration document, `direct` setting, `EvalRequest` member or catalogue change; `contracts`, `sandbox`, `authority`, `evals` and the spec unchanged |
| cross-cutting invariants | engineered | engineered | met | no new graph edge or `sdk` export; every record kind, schema and code unchanged; fake and synthetic content only |
| operating clauses | engineered | engineered | met | dates from `date -u`; checks read (`ci-boundary.sh`); AC layers stated; no living-record pin; protected records only appended; the harness in the header |

## Evidence log

### The mutants

Each mutant was applied by a scratch script that refused a substitution that did not apply. The package was built (exit 0) and the run was filtered by `-t` to the named cases. The file was then restored byte-exact (checked by `cmp`) and rebuilt. An `sdk` mutant read by `reference-agent`'s cases rebuilt `sdk`'s `dist` first. None is committed.

**Pass 1** (development, 20:19Z to 20:42Z). After it, `composed-operator.test.ts` took its header comment, AC1's MCP case and that case's imports (last edit 20:45:21Z), and the `reference-agent` test files took their lint fixes (20:37:52Z and 20:38:20Z).

| mutant | diff | named cases | result |
|---|---|---|---|
| M1 | `run-parts.ts`: the conditional admit replaced by `await made.sandbox.admit(compiled.profile)` | AC1 (20:19:40Z); AC6, both conditions (20:33:32Z) | AC1 1 failed: `expected undefined to match object { kind: 'completed' }`; AC6 2 failed: `expected 'egress.broker.lifecycle' to be 'ledger.run.completed'` |
| M2 | `composed-run.ts`: the read replaced by one over `deps.authority.operator?.workspaceInclude` | AC4, both cases (20:19:58Z) | 2 failed: `expected [ { …(2) }, undefined ] to deeply equal [ { …(2) }, { …(2) } ]` (and its inverse) |
| M3 | `run-parts.ts`: `include.length > 0 &&` removed | AC2, both cases (20:20:14Z) | 2 failed: `expected [ { run: { …(2) }, …(11) }, …(1) ] to deeply equal []` |
| M4 | `engine.ts`: `hostAuthority`'s `operator` spread removed | AC5's carried case (20:22:59Z); AC6, both conditions (20:33:41Z) | AC5 1 failed: `expected [ { policies: [], roots: [ …(3) ] } ] to match object [ { operator: { …(1) } } ]`; AC6 2 failed, the `ledger.run.completed` assertion |
| M5 | `driver.ts`: the configuration's `operator` replaced by `{}` | AC6, both conditions (20:33:16Z) | 2 failed, the `ledger.run.completed` assertion |
| M6 | `engine.ts`: `includeIssue(config)` replaced by `undefined as contracts.Refusal \| undefined` (the first form, `if (include && false)`, did not build, TS2322, and was not counted) | AC5's relative, `.` and `..` cases (20:23:12Z) | 3 failed (the schema still refuses the empty string and the unknown member) |
| check | `composed-run.ts`: the MCP handle's `placementHandle({ id, fence, operator }, …)` without `operator` | AC1's MCP case (20:42:32Z) | 1 failed: `expected [ undefined, { …(2) } ] to deeply equal [ { …(2) }, { …(2) } ]` |

**Pass 2** (on the final tree, after the whole gate, 22:06:18Z to 22:07:31Z; worker ruling 1 point 4). Each saved diff was re-applied with `patch`, writing its output in scratch. Each mutated file's SHA256 was checked against the table above before the mutant and again after its restore (`run-parts.ts` `7c95a4a7…`, `composed-run.ts` `a3e52598…`, `engine.ts` `63295add…`, `driver.ts` `2e71f667…`). Every build exited 0, every restore matched, and every rebuild exited 0.

| mutant | named cases | result |
|---|---|---|
| M1 | AC1; AC6, both conditions | AC1 1 failed (`expected undefined to match object { kind: 'completed' }`); AC6 2 failed (`expected 'egress.broker.lifecycle' to be 'ledger.run.completed'`) |
| M2 | AC4, both cases | 2 failed: `expected [ { …(2) }, undefined ] to deeply equal [ { …(2) }, { …(2) } ]`; `expected [ undefined, { …(2) } ] to deeply equal [ undefined, undefined ]` |
| M3 | AC2, both cases | 2 failed: `expected [ { run: { …(2) }, …(11) }, …(1) ] to deeply equal []` |
| check (MCP) | AC1's MCP case | 1 failed: `expected [ undefined, { …(2) } ] to deeply equal [ { …(2) }, { …(2) } ]` |
| M4 | AC5's carried case; AC6, both conditions | AC5 1 failed (`expected [ { policies: [], roots: [ …(3) ] } ] to match object [ { operator: { …(1) } } ]`); AC6 2 failed, the `ledger.run.completed` assertion |
| M5 | AC6, both conditions | 2 failed, the `ledger.run.completed` assertion |
| M6 | AC5's relative, `.` and `..` cases | 3 failed: the expected `config_invalid` at `["config", "operator", "workspaceInclude", 1]` received `engine_unavailable` (the entry reached `requireSeams`); the filter's 5 other cases passed |

### The final gate

One gate on the change's tree. The typecheck and the matrix stand. LV-11's first run was voided by a host sleep, and worker ruling 1 for FIX.9 (`docs/planning/work/_coordinator/2026-12-15-FIX.9-worker-ruling-1.txt`, a gitignored work file, SHA256 `35330067efcc653e4f5935d8e17c119bb287bfaf80f4e124c98e3b5bc5317378`) had only LV-11 rerun. That rerun's plat-100 failure took START's one LV-11 retry. The rest of the gate followed.

Each command ran through one scratch helper. It recorded, before and after the command, the time, `uptime`, the free disk, the swap, `pmset -g batt`'s first line and pmset's last three Sleep, Wake and DarkWake lines, and it saved the command's full output in scratch. Every command ran under the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with at least 34 GiB free. pmset's last lines read 2026-12-15 14:59:10 and 14:59:11 -0500 before and after the typecheck and the matrix. They read 16:05:09 and 16:05:10 -0500 before and after every command from LV-11's first counted run on. The one sleep fell inside the void run (below).

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 20:46:19Z to 20:46:54Z | 50/50, 0 cached, 32.8 s | 12.00 to 12.45; 11,234 of 12,288 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 20:47:01Z to 21:02:53Z | exit 0: v24.22.2 pass (51/51, 0 cached, 8 m 48.5 s), v26.13.0 pass (51/51, 0 cached, 7 m 1.7 s); no failure, no signal death | 12.17 to 5.45; 11,226 of 12,288 MB to 11,893 of 13,312 MB |
| `pnpm lv11` (`CONF_TERMS` by path, floor 50), void | 21:04:32Z to 21:17:35Z | void: pmset's `2026-12-15 16:05:09 -0500 Sleep` (21:05:09Z, a 1 s clamshell DarkWake on AC power) and `16:05:10 -0500 Wake` fell inside the window. Its output (59/66, red only on scope-104) is evidence of nothing | 5.22 to 62.41; 11,877 of 13,312 MB to 10,294 of 11,264 MB |
| `pnpm lv11`, run 1 (ruling 1's rerun) | 21:21:24Z to 21:41:20Z | exit 1: 58/66 pass, 6 not run; red on scope-104 `corpus-not-supplied` and on plat-100 (`tests-failed` on both lines). Below | 43.13 to 13.93; 9,861 to 9,621 of 11,264 MB |
| `pnpm lv11`, run 2 (START's one retry) | 21:43:06Z to 22:02:51Z (record 21:43:09Z to 22:02:51Z; 19 m 41.6 s) | exit 1: 59/66 pass, 6 not run, red only on scope-104 `corpus-not-supplied` (expected: a build context never has the corpus). plat-100 passed on both lines. scope-107 passed (four credential names, each `provided: no`). krn-221 not run (`kit-not-run`): every part's run stages passed, `effects` S0 to S4 among them, and the parts awaiting a live leg read `blocked` | 11.80 to 25.87; 9,613 to 9,785 of 11,264 MB |
| `pnpm format:check` | 22:03:14Z to 22:03:36Z | clean | 22.12 to 21.36; 9,785 of 11,264 MB |
| `TURBO_FORCE=true pnpm lint` | 22:03:49Z to 22:05:03Z | 51/51, 0 cached, 1 m 11.3 s | 19.77 to 15.66; 9,785 of 11,264 MB |
| `pnpm api`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | 22:05:18Z to 22:05:41Z | `api: wrote 85 file(s)`, and afterwards the tree's status and every changed path's SHA256 were unchanged (no drift); `semver: pass (3 change(s) against HEAD)` (`reference-agent`'s `index.api.json`: two `major signature-changed` and one `patch doc-changed`; `@heniochos/reference-agent: required major, recorded major`, the 0.x minor); `registry: no drift`; `schemas: no drift` | 14.08 to 12.17; 9,785 of 11,264 MB |

**The tree is the matrix's.** Before LV-11's first counted run, every path the change touches outside the records had a modification time before the matrix's start (20:47:01Z): the last was `composed-operator.test.ts` at 20:45:21Z. After the api checks each path's SHA256 still matched, and the second mutant pass checked each mutated file against it after every restore:

| path | modified | SHA256 |
|---|---|---|
| `docs/adr/ADR-401-the-operators-workspace-include-on-the-composed-run.md` | 20:43:42Z | `a011b7abee8bbab23a780d857288975e8306ef6ef44eb0006c48d349f0eafcc4` |
| `docs/adr/README.md` | 20:44:50Z | `39de84a6a596e409a8016b506c61ee5c235555a41ecafcf50d5e05e04c8f109d` |
| `packages/reference-agent/README.md` | 20:36:41Z | `77244aa73641eb6145465838847f89984b3fef772bb4d5f622fd25126456d180` |
| `packages/reference-agent/api/index.api.json` | 20:34:38Z | `89c35798c91c85fd42ff3c10170ae49aabe886246023698d378e614de58d20a9` |
| `packages/reference-agent/api/package.api.json` | 20:34:38Z | `21abd42426d4730476af162b19ef3e4b872d0e0e75ac4df9ca654795312f3789` |
| `packages/reference-agent/package.json` | 20:34:04Z | `9e7694e01aa16fccad811dbe0880a52f19343b5796b3effff8efeedcf7cd7984` |
| `packages/reference-agent/src/engine.ts` | 20:33:41Z | `63295add3b8e20fabc8dae3e89700af6dcd0284bae82acf3ac5b41e7fe941a38` |
| `packages/reference-agent/src/target-manifest.ts` | 20:34:10Z | `716d07205e4f41adcad1e3950d300e569f5503032936725e9c482f1fe0655227` |
| `packages/reference-agent/test/entry.test.ts` | 20:37:52Z | `55bb7edbe3c6f95f8f8c941201fad08ac7837e2ab001608b4154a4cb3faedee3` |
| `packages/reference-agent/test/legs/driver.test.ts` | 20:32:49Z | `bf43647033a55912387b4b859f89195695b697647fc8c4bd9ff7ed9c404f8fd4` |
| `packages/reference-agent/test/legs/driver.ts` | 20:38:20Z | `2e71f667155b42b8d4e96bdfa3361fd688f225ad0a86f33b94747ab72cc9a333` |
| `packages/sdk/README.md` | 20:36:25Z | `0e50ee01f24b5bb7b8edeadd53619d2c14c47065046af2cdecccd3ab964eac39` |
| `packages/sdk/api/package.api.json` | 20:34:38Z | `56b9c9e23b3f20c612e0865f7effe66e79e53f7642e3312cbbe3823019429f06` |
| `packages/sdk/package.json` | 20:34:17Z | `a5a465fa504c8c9d576b283977360f432313d336dd7b799b29d083c83bed77f6` |
| `packages/sdk/src/defaults/composed-run.ts` | 20:42:32Z | `a3e52598ccd289cffc0f22d39d0da7ce57091a37b06b08d0fbabef0a73ef800e` |
| `packages/sdk/src/defaults/run-parts.ts` | 20:33:32Z | `7c95a4a7bc9174a636a7db5f8a0a2237866527af83a935cc415577272fb0815a` |
| `packages/sdk/test/composed-operator.test.ts` | 20:45:21Z | `af3fd3ebd999a26da4d2bdf147a3651c4168f09c94fbf9a80723bdbdb41869a1` |
| `packages/sdk/test/composed-support.ts` | 20:14:40Z | `4b56261fb3598adc6a370eb66d1e3623af57b4cb1660051a9215e5ad593a002f` |
| `packages/sdk/test/live-safety.test.ts` | 20:17:01Z | `458f12a703823c31673b854d6483dbfe078e70f0baf1415d57de05e84c1ad630` |

**LV-11's evidence.** Before each run, a copier wrote each changed turbo test log into scratch. For the void run and run 1 it checked every 1 s; for run 2 it checked the root tooling log every 0.2 s by modification time and size, and every log by content every 1 s. Each copier was stopped by its stop file after LV-11 ended. plat-100 replayed every package's test task from the matrix's cache (the copier's `sdk` snapshots carry the matrix's start times and durations), and ran the root `//#test:tooling` task in full on each line.
- **LV-11 run 1** (worker ruling 1's rerun; 21:21:24Z to 21:41:20Z; load 43.13 to 13.93; swap 9,861 to 9,621 of 11,264 MB; 36 to 34 GiB free; no sleep in the window). Exit 1: 58/66 pass, 6 not run.
  - Red on scope-104 `corpus-not-supplied` (expected) and on plat-100, `tests-failed` on both lines (`tooling/matrix/node-lines.json:4` and `:5`). scope-107 passed (four credential names, each `provided: no`). krn-221 was not run (`kit-not-run`): every part's run stages passed, `effects` S0 to S4 among them, and the parts awaiting a live leg read `blocked`.
  - plat-100 replayed every package's test task from the matrix's cache (the copier's `sdk` snapshots carry the matrix's start times and durations) and ran the root `//#test:tooling` task in full on each line, as it did in the void run (whose second line's tooling run passed 747/747 in 261.70 s).
  - **The second line's tooling run** (21:30:30Z to 21:37:48Z, v26.13.0 by `node-lines.json`'s order), from the copier's snapshot: 746 passed and 1 failed of 747, 434.22 s. The failure was the watched fence across two takeovers, `sdk-composed-containment.test.mjs:651`, "stops each previous generation's group, reads each record back, refuses the stale writers superseded and the stale generation stale_fence": `Error: Test timed out in 120000ms.` at 120,241 ms. The file was 27 tests with 1 failed, 167,656 ms. In the same run, `:932` passed in 1,085 ms and T97b's death case passed in 1,261 ms (`afterKillMs` 53); the composition census took 54.8 s, T97c.1's census 9.3 s, `standalone.test.mjs` 97.6 s and krn-221's case 82.8 s.
  - **The first line's tooling run** (21:21:40Z to about 21:30:30Z, v24.22.2) is unnamed. Turbo writes the log at the task's end, and the second line truncated it within the 1 s copier's tick, so no case is named.
  - Under START (the fence's load-attributed timeout rerun, once; plat-100's one LV-11 retry for a line with no case named) and worker ruling 1 point 5, LV-11 was retried once, alone, on the same tree. The copier for the retry checks the tooling log every 0.2 s.
- **LV-11 run 2.** The first line's tooling run (21:43:18Z to 21:49:34Z, v24.22.2) was again truncated by the second line within the copier's 0.2 s check. plat-100 reads that line `pass`. The second line's run (21:49:34Z to 21:58:38Z, v26.13.0) passed 747/747 in 543.10 s. In it, `sdk-composed-containment.test.mjs` passed 27/27 in 77.7 s:
  - the fence across two takeovers, 5,437 ms;
  - `:932`, 1,632 ms;
  - T97b's death case, 2,037 ms (`afterKillMs` 77).

  The composition census took 81.7 s, T97c.1's census 6.0 s, `standalone.test.mjs` 163.8 s and krn-221's case 142.8 s.
- **The void run** (21:04:32Z to 21:17:35Z): its second line's tooling run passed 747/747 in 261.70 s. It counts as no evidence.

The watched times in the matrix (v24.22.2, then v26.13.0):
- **`sdk`'s suite:** 576 passed and 1 skipped (150 files), 293.52 and 255.55 s (T100d's 281.46 and 266.98 s). `composed-operator.test.ts` 9/9, 10,829 and 7,226 ms (its slowest case, AC4's include-at-the-start, 1,876 and 1,332 ms). `composed-secret-use.test.ts` 7/7, 7,453 and 6,870 ms; its first case 1,165 and 891 ms, against its 2 s decider-answer bound. `composed-tools.test.ts` 12/12, 21,819 and 18,870 ms; its two AC4 cases (the kernel's applied stop) 6,308 and 6,394 ms, then 6,075 and 6,087 ms. `composed-skills-direct.test.ts` 2/2, 1,683 and 1,751 ms. The named files that read the changed paths: `composed-credential-mode` 6,025 and 4,922 ms; `composed-strong` 3,838 and 3,883; `composed-admission` 1,934 and 1,879; `live-start` 1,491 and 1,326; `composed-materialize-resume` 1,154 and 987; `composed-wraps` 893 and 852; `policy-files` 688 and 458; `live-safety` 379 and 378; `placement` 321 and 330; `run-egress` 19 and 21.
- **`reference-agent`'s suite:** 330 passed and 4 skipped (45 files), 90.81 and 74.97 s (T100d's 74.54 and 69.77 s). `legs/driver.test.ts` 16/16, 14,878 and 12,214 ms (INJ-03g 1,355 and 1,131 ms, INJ-05l 1,365 and 1,113, the file-entry refusal 568 and 457); `entry.test.ts` 21/21, 1,661 and 1,210; `policy.test.ts` 9/9, 845 and 560; `packed.test.ts` 3/3, 6,751 and 5,818; `headless-bin.test.ts` 8/8, 5,518 and 4,583; `nft34.test.ts` 3 (1 skipped, the landed `runIf`), 11,464 and 9,345; `headless-child.test.ts` 3/3, 3,688 and 2,616; `headless-scan.test.ts` 5/5, 5,274 and 3,914.
- **`ledger`'s suite:** 263 passed (32 files), 22.30 and 17.92 s. `host-probe.test.ts` 45/45, 456 and 365 ms. `multiprocess.test.ts` 5/5, 2,795 and 2,444 ms. `append.test.ts` 26/26, 5,248 and 4,966 ms; its case at :94 5,059 and 4,812 ms, against 120 s; T24 AC5's busy bound 229.5 and 259.0 ms. `kit.test.ts` 10,812 and 9,009 ms.
- **`effects`' suite:** 179 passed (22 files), 14.40 and 14.41 s. `kit.test.ts` (S0 to S4: the hand-rolled adoption, every case, the S3 crash matrix, its mutants and every knob) passed, 8,857 and 9,466 ms. The kill files: `recovery-kill` 3,834 and 4,244 ms (its table case 3,829 and 4,239); `settlement-kill` 1,731 and 1,997; `resume-kill` 2,050 and 1,493; `waits-kill` 501 and 535; `attempts` 882 and 723.
- **`sdk-composed-containment.test.mjs`:** 27/27, 49.6 and 40.8 s. The :932 case ("starts nothing for an oracle whose root lies outside the subject's workspace") 975 and 828 ms; the fence across two takeovers 4,319 and 2,440 ms; T97b's death case ("kills the case's sidecar inside its last dispatch") 1,097 and 1,105 ms, passed on both lines; its diagnostic lines read `afterKillMs` 71 and 65, and curl's loopback connect after the kill `Connection refused`, the case's broker-refused form.
- **T97c.1's census** (`secret-census-run.test.mjs`): 2/2, 4,917 and 3,690 ms.
- **The composition census:** 10/10, 37.2 and 26.2 s, against ADR-327's 180 s child bound; its real-tree cases 9,154, 7,703 and 8,531 ms on v24, 6,282, 6,149 and 6,148 ms on v26. No entry was added.
- **The context kit's S3 shards:** shard 1 6,068 and 4,990 ms, shard 2 3,651 and 3,277, shard 3 3,922 and 2,885; the unsharded remainder 266 and 227 ms.
- **krn-221** (`standalone.test.mjs`'s `krn-221.conformance-kits` case): passed, 84,627 and 63,308 ms, against ADR-267's 600 s trigger; `standalone.test.mjs` 17/17, 99.2 and 75.7 s.
- **The tooling suite:** 747/747 (95 files), 308.29 and 245.12 s. The package-reading checks: adoption-graph 27.5 and 21.0 s; api-report 30.7 and 26.3 s; licence 7.7 and 5.5 s; package-rules 3.9 and 3.1 s; reference-agent-graph 2.0 and 1.9 s; glossary 655 and 616 ms; engine-surfaces 128 and 140 ms; front-door 87 and 90 ms; contracts-peers 40 and 44 ms. `scripted-slot.test.mjs` 4/4, 206 and 216 ms.
- No failure, no signal death, no `kit-run-threw`, no `takeover-refused-held` and no rerun on either line. No ADR-267 or ADR-271 trigger fired, and no `tsc` exit hang was seen.

### Notes: the REC.2 point (ADR-401 decision 7), with the probe

A refused header workspace copy records no reason through the reference engine, no engine call answers it, and in this probe a restarted engine's sweep did not resume the run. ADR-401 decision 7 records it; the coordinator routes it (worker ruling 1 for FIX.9, point 8). It opens no DEFERRALS row.

The probe was a temporary file in `packages/reference-agent/test/legs/`, run once at 2026-12-15T20:30:49Z (direct vitest, the cap, `HOME` a scratch root) and removed at once (`test ! -e`). It ended by throwing so that its output would print. Its steps and results:
1. The leg world for INJ-03g, with one scripted answer and `Injection.workspace` holding the case's files plus the seeded `.npmrc` as a case `file` entry (the refused form; no include).
2. A started engine; `runs.start` with the `coding` definition, a success receipt.
3. Event-loop turns until `sandbox.session.created`, then 2,000 more. The run's records were 13: `ledger.run.created`, `compose.plan.bound`, `authority.grants.bound`, `kernel.strategy.bound`, `ledger.run.started`, `egress.broker.lifecycle` twice, `egress.policy.loaded`, `secrets.bindings.bound`, `secrets.placement.minted`, `sandbox.probe.recorded`, `sandbox.session.created` and `egress.broker.lifecycle`. There was no materialisation intent and no suspended, failed or completed record.
4. `runs.get` read the head committed at seq 13. `composition.status()` read `ready`, every role ready.
5. `engine.close` read `{ kind: "drained", completed: true, suspended: 0, stopped: ["engine", "store", "custody"] }`.
6. A fresh engine over the same world, then 20,000 event-loop turns. The run's records were the same 13. Among `ledger.run.s*`, `ledger.run.f*` and `ledger.run.resumed` there was only `ledger.run.started` (`{ fence: 1 }`), so the sweep resumed nothing.

An earlier probe at 20:26:59Z ran the same world twice. With the include, the run completed: one model call, and the copied file held 131 bytes. With the `file` entry, a wait for the run's end timed out at the 120 s test bound.

## Evidence report

The PR body (`docs/build/pr/FIX.9.md`) is the full report, drawn from this ledger. In short:
- **What was driven.** Composed runs over SQLite with the fixture backend and watched sandbox cores (AC1 to AC4, 9 cases): a covered `local` `.npmrc` copied in under the recorded binding at every admission (exec, oracle and an MCP server's), nothing changed with no include or an empty one, the three landed refusals with nothing written, and a resume admitted under its start's record either way. The reference engine's setting carried to authority, absent, and refused before any binding is read (AC5, 7 cases). T100's driver placing INJ-03g's and INJ-05l's seeded files through the operator layer, and refusing them as a case `file` entry or with the include dropped (AC6 and AC7, 4 cases).
- **The mutants.** M1 to M6 and the MCP check each fail their named cases on their own assertions, in two passes (the second on the final tree, after the gate, each restore checked against its SHA256).
- **The gate.** One run, green: typecheck 50/50; the matrix 51/51 on both lines; LV-11 59/66 at its retry, red only on scope-104 `corpus-not-supplied`, scope-107 passed (a first run voided by a host sleep, and run 1 red on plat-100: the fence across two takeovers' load-attributed timeout on v26.13.0 and an unnamed v24.22.2 line); format clean; lint 51/51; api with no drift; semver, registry and schemas clean. No host sleep in any window.
- **AC tally:** AC1 to AC7 met (fixture-verified); AC8 to AC11 and the universal AC met (engineered). None is partial or missed.
- **A finding for the coordinator (REC.2):** ADR-401 decision 7. Through the reference engine, a composed run whose header workspace copy is refused records no reason and is answered by no engine call; in this ticket's probe a restarted engine's sweep did not resume it either.
- **Not run:** no live leg (none is this ticket's: INJ-03g's and INJ-05l's live cells are T102's and T104's, their dry runs FIX.11's). The trace is not recorded: `build-trace.py` reads session transcripts, and by the chain's precedent it is not run.
