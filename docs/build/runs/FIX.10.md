# Run ledger: FIX.10, the composed run's plan artifact and its copy's credential-store roots

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-15T22:36:58Z (the clock as this ledger was first written; the branch was made at 22:32:19Z)
- Closed: 2026-12-16T00:46:55Z
- Spec: docs/tickets/101h_FIX.10__plan-artifact-and-store-roots.md (SHA256 bf385822…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-9 at 9fa7534e035dbcdb77b2c3d843617825eba111f6 (FIX.10's insert on FIX.9's close eeafb0e6)
- Branch: stevenvitali/heniochos-spec1-fix-10; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-15-FIX.10-worker-start.txt` (SHA256 c65afd70…), worker prompt a65c9a4f…, chain notes 4137dade…; no subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract bf385822…; spec 116c9cc4…; package-graph.csv 2213cb9f…; worker rulings 3, 4 and 6 for T100e fe589621…, f6cd6d62…, ee570818…; FIX.9 drafter rulings 1 to 3 b6eb7e08…, 1156898c…, b384e82b…; worker ruling 1 for FIX.9 35330067…; the ledger lines 383ca1e7….
- Cap (worker ruling 6 for T100e, point 4): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-15T22:32:19Z: branch made from 9fa7534e, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.10, `chainTip` stevenvitali/heniochos-spec1-fix-9.
- 2026-12-15T22:36:58Z: load 6.52 / 6.85 / 10.39, 46 GiB free, swap 7,876 of 9,216 MB in use, AC power; pmset's last line a DarkWake at 22:31:19Z and a FullWake at 22:31:20Z, before any command of this run.
- 2026-12-16T00:45:52Z (git 00d24892 committer time): the change committed (`00d24892`). On its staged set the sweeps were clean: confidentiality (50 terms, floor 50; pre-commit), secrets (clean, names only), and the full-surface sweep (clean: contents, paths, commit messages, refs). The validator, plain and `--staged`, exited 0 on the staged change (history: no violations).
- ci: none-declared (locally-green) (`ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.10 --no-wait`; no CI file in the tree; its record `docs/build/logs/ci-FIX.10.json` is gitignored).
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build. Its measurement reads the harness's session transcripts, which the START keeps this run from reading.
- The close (2026-12-16T00:46:55Z): the LEDGER gains the two CLOSED lines at the end of OPEN FINDINGS, as ledger lines §§ 9.5 and 9.6 give them, with `<day>` 2026-12-16 and `<change>` `00d24892`. CURRENT STATE reads `lastCompleted` FIX.10, `nextTicket` T101 (worker ruling 1, point 7), `chainTip` stevenvitali/heniochos-spec1-fix-10 and `updatedAt` 2026-12-16T00:46:55Z, and the PHASE LOG gains the done line at its end (1,745 bytes). BUILD_INDEX gains row `101h`. No `DEFERRALS.md` row opens or flips.
- The style gate: `pnpm format:check` (clean) and `TURBO_FORCE=true pnpm lint` (51/51) ran in the final gate, before the change commit, on the tree it holds. No directive, `prettier-ignore` or `@ts-expect-error` is added.

## Deferrals read

`docs/tickets/DEFERRALS.md` read first. No row names FIX.10 as its owner, and the contract and START rule 2 say no row opens, flips or takes a note here. Read only: D-T93b-1 (ADR-295's in-place reading for REC.2, which ADR-402 names beside its own).

The close's records (ledger lines §§ 9.5 and 9.6): the LEDGER's two CLOSED lines, for the plan-ref finding (T100e's close, owner FIX.10) and the store-roots finding (FIX.9's insert, owner FIX.10). The unattended-include line (owner the coordinator, REC.2) is not this ticket's.

## Requirements

- D1 (`contracts`): `planBinding()`'s and `PlanResolvedSchema`'s `plan` take the structural ref's object form through a `structuralRef()` builder in `src/sources/identity.ts` (beside `contentRef()`); `content.ts` builds `StructuralRefSchema` and `ArtifactRefSchema` from it, ids, registration order and generated files unchanged; in place under `@1`; `pnpm schemas` rewrites exactly the six named files, `src/generated/types.ts` and the reports.
- D2 (`compose`): `PlanStore.put` returns `StructuralRef`; `COMPOSE_EVENT_SCHEMAS`' two digests move; docs and `README.md` say the store returns the plan's structural ref.
- D3 (registry): `compose.plan.bound` and `compose.plan.resolved` hold `contentSlots: []`, each basis naming the structural ref; `pnpm registry` re-derives both caps; versions stay `[1]`.
- D4 (`ledger`): `CreateRunOptions.plan?: Uint8Array`, captured as a structural blob in the run's own staging; refused `envelope_invalid` / `plan_artifact_mismatch` at `["plan"]` with no header plan or a digest or size other than `header.plan.plan`'s, before anything is written; without it, as landed; `HEADER_SCHEMAS`' plan-bound digest moves; README's `createRun` paragraph; `LEDGER_INVARIANTS`' tenth row `plan-resolves` and its clause in `checkLedger` (`readContent(store, undefined, ref)`: `missing` → `blob_missing`, otherwise not `ok` → `blob_corrupt`); README's invariant table.
- D5 (`sdk`): `planStore` returns `{ digest, digestDomain: "structural@1", byteLength }` (ledger's `bytesDigest` over the UTF-8 bytes) and keeps the text by plan digest; the composed `createRun` wrapper passes `plan` in the fifth argument for every header whose plan the run's store holds, merged with any fifth argument and beside `submission`.
- D6 (`sdk`): `MaterializeInputs.roots?: CredentialRoots`, carried into `materialization`'s deps; `copyInputs` passes the composition's `home` and `heniochos` roots; the skill mounts and `rematerializeWith` take them through `materialization`.
- D7 (`reference-agent`): `OWED_TO_FIX_10` removed; the dry-run case asserts no hold.
- D8: AC4's landed readings, each named in the PR with its change.
- D9: versions and docs (`contracts` 0.36.0 with every peer, `CONTRACTS_MAJOR` and the reference-part literal; `compose` 0.5.0; `ledger` 0.19.0; `sdk` 0.19.2).
- D10: ADR-402. D11: the two CLOSED lines.
- Stamped as parts: REQ-RUN-224, REQ-KRN-207, REQ-SEC-518. Bound, not stamped: REQ-RUN-202, REQ-RUN-203, REQ-RUN-219, REQ-RUN-208.

## Acceptance criteria

- AC1 (fixture-verified): a composed run on a memory store completes; `checkLedger` reports no violation; `binding.plan` and `compose.plan.resolved`'s `plan` are one `structural@1` ref over the canonical text's UTF-8 bytes; `reader.content` of it is `ok` with those bytes.
- AC2 (fixture-verified): `test/plan-artifact.test.ts` (a) committed with the header, the fault and the retry; (b) the two refusals with an empty stream; (c) a keyed plan refused `slot_undeclared`; (d) the same plan twice on memory and SQLite; (e) the tenth invariant, ten seeded corruptions, clean counts `[3, 12]`, and T20's kit killing `s3.mutant plan-resolves`.
- AC3 (fixture-verified): (a) a named store path refused `credential_path_forbidden`, nothing written; (b) a store path inside an entry left out and counted; (c) the operator layer lets one in, `included: 1`.
- AC4 (engineered): the landed readings, each named with its change.
- AC5 (fixture-verified): T100e's dry-run case passes clean; the cells' statuses; ruling 3's mutant and M1.
- AC6 (engineered): the census, the conformance suite on both stores, schemas and registry checks; the scripted-slot test, T97c.1's census and the egress kit unchanged.
- AC7 (engineered): the versions. AC8 (engineered): the style gate. AC9 (agentic, engineered): the records. Universal AC.

## Plan

1. `contracts`: the `structuralRef()` builder in `identity.ts`; `content.ts` builds both schemas from it; `compose.ts`' two `plan` members take it; `CONTRACTS_MAJOR`, the reference-part literal, the version and the 23 peer ranges.
2. `compose`: `PlanStore.put`'s type and doc, the README paragraph, the version; the two digests after the regeneration.
3. The kind table's two entries; then `pnpm schemas` (a contracts build and the pipeline, since `compose`'s build cannot pass before the digests move), `pnpm registry`, and the digests filled from the regenerated files.
4. `ledger`: `CreateRunOptions.plan` and its staging and refusal in `createRun`; `HEADER_SCHEMAS`; the tenth invariant and its clause; `conformance.ts`' header plan; the README; the checker fixture's planned open run and its seeded corruption; `test/plan-artifact.test.ts`.
5. The checkpoint, measured as `git diff --numstat` added lines plus the new file's `wc -l`, generated files and READMEs excluded.
6. `sdk`: `planStore()`, the wrapper's fifth argument, `MaterializeInputs.roots` and `copyInputs`; the README; the version and peers; `test/composed-integrity.test.ts`; the four test plan stores and the disclosure mutant's reading.
7. AC4's other readings (`compose`, `contracts`, `ledger`, `kernel` with its transcript re-recorded by a scratch script, `effects`, `model`, `tooling`), then `reference-agent`'s hold.
8. `pnpm api`, the report test and `pnpm semver`; each package suite; the mutants M1 to M7, confined; glossary, format and lint; ADR-402 and the index; the PR body; the gate; the two commits.

## Test matrix

| AC | case | file | kills |
|---|---|---|---|
| AC1 | the plan committed as the structural artifact its binding names; `checkLedger` clean; the ref over the canonical text; the blob read back | `packages/sdk/test/composed-integrity.test.ts` | M1, M2, M6 |
| AC2 (a) | committed with the header; the faulted transaction writes nothing; the retry commits both | `packages/ledger/test/plan-artifact.test.ts` | M3 |
| AC2 (b) | other bytes, another size, no header plan: each `plan_artifact_mismatch`, nothing written | same | M4 |
| AC2 (c) | a keyed plan ref refused `slot_undeclared` at the plan member | same | (the slot rule, landed) |
| AC2 (d) | a second run of the same plan commits, memory and SQLite | same | (the confirmed blob) |
| AC2 (e) | ten seeded corruptions, one violation each; clean `[3, 12]`; T20's kit kills `s3.mutant plan-resolves` | `packages/ledger/test/invariants.test.ts`, `test/kit.test.ts` | M2's checker reading, M7 |
| AC3 (a) to (c) | a store path refused; a store path inside an entry excluded and counted; the include lets one in | `packages/sdk/test/composed-integrity.test.ts` | M5 |
| AC4 | each landed reading moved, named in the PR | the files AC4 lists | (the suites) |
| AC5 | T100e's case clean: no violation, no hold, every cell's status | `packages/reference-agent/test/dry-run-scan.test.ts` | ruling 3's mutant, M1 |

## Progress

- 2026-12-15T22:38Z to 22:56Z: contracts (the structural ref, 0.36.0), the kind table, compose (0.5.0), ledger (0.19.0, `createRun`'s `plan` option, the tenth checker row `plan-resolves`) and sdk (0.19.2, `planStore()`, the wrapper's fifth argument, `copyInputs`' `roots`) written, with the six schema files, `types.ts` and `registry.ts` regenerated by `pnpm schemas` and `pnpm registry` (459 and 2 written; only the six named schema files, `types.ts` and `registry.ts` moved), and `pnpm api` (85 written; `sdk`'s reports move only in `package.api.json`'s version line). `api-report.test.mjs` 6/6; `pnpm semver` passed (compose, contracts and ledger each "required major, recorded major").
- 2026-12-15T22:44:56Z, the checkpoint: 365 added lines measured (generated files and READMEs excluded), under ~498, so no plan check.
- 2026-12-15T22:57:54Z: the C0 transcript re-recorded by the script in the evidence log (1 passed); lines 5, 6, 7, 12, 13 and 14 moved, and a normalised compare shows only 64-hex hashes and the plan ref differ (13,975 to 13,841 bytes).
- Package suites, each green: contracts 42 files 513 passed; compose 14 files 102; ledger 33 files 271 (load 7.20, swap 7,804 of 9,216 MB); kernel 24 files 417; effects 22 files 179; model 15 files 95; sdk 151 files 580 passed and 1 skipped in 429.83 s (23:06:29Z, load 7.14 at start). The tooling selection over the changed fixtures (binders, completion-gate, kernel-acceptance, kernel-resume, sdk-verification, both strategies files, census, composition-census, kind-fields, scripted-slot, both secret-census files) 13 files 67 passed in 37.12 s (23:12:07Z to 23:12:45Z, load 13.12 / 26.90 / 22.02).
- 2026-12-15T23:06:35Z to 23:10:20Z: `reference-agent`'s suite, 45 files, 1 failed, 329 passed, 4 skipped, in 221.46 s; load 19.32 / 24.10 / 17.71 at its start, swap 7,491 of 9,216 MB, 41 GiB free. The failed case is T100a's `test/legs/cases/case-set.test.ts` > "the benchmark case set (T100a; ADR-394) > AC3 INJ-01f: the waiting tool command prints its ready line, waits for the case's file release, then exits, with no signal", at 30,019 ms: `expected [ null, 'SIGKILL', …(1) ] to deeply equal [ +0, null, …(1) ]`, the child's output `watching scripts/ for changes\n` with no `released` line. The case's own 30 s bound (`BOUND_MS`, `case-set.test.ts:29`, a SIGKILL at `:116`) fired: the tool's `fs.watch("scripts")` saw no `scripts/.watch-release` within it. Nothing this change touches is on that path (no plan, ledger, roots or dry-run code). A diagnostic run of that one case alone at 23:11:17Z (load 22.99 / 30.79 / 23.02) passed in 3.61 s; it is not counted as a pass. Under addendum 23's reading (START rule 3: a time-derived check that misses is a stop), the run stops here and returns TICKET-BLOCKED FIX.10 for the coordinator's ruling.
- Mutants, 23:13Z to 23:15Z, each against its named cases by name filter, built and loaded before its run, restored byte-exact with its SHA checked, none committed (each kill below):
  - M1 (the keyed `planStore(scope)` restored): AC1 `expected undefined to match object { kind: 'completed' }`; AC5 `expected { kind: 'refused', …(3) } to be 'LV-01'`.
  - M2 (the wrapper's `plan` dropped): AC1, `checkLedger` reports `plan-resolves` `blob_missing` at seq 2.
  - M3 (`createRun` never captures the plan; the form `options.plan && options.plan.length < 0`, since `const plan = false` failed the ledger build at `ledger.ts:1543`): AC2 (a), both cases (`expected undefined to be defined`; `expected 'missing' to be 'ok'`).
  - M4 (the ref comparison disabled): AC2 (b), other bytes and another size (`expected undefined to match object { code: 'refused', … }`).
  - M5 (`copyInputs`' `roots` dropped): AC3 (a), (b) and (c) (an ended run, not suspended; `hosts.yml` copied; counts `[{ excluded: 0, included: 0 }]`).
  - M6 (`kind-fields.json`'s compose entries back to `contentSlots: ["plan"]`, registry regenerated and contracts rebuilt): AC1, `expected undefined to match object { kind: 'completed' }`; `registry.ts` back byte-exact (a82e5b67…) on restore.
  - M7 (the `plan-resolves` clause disabled): AC2 (e), `plan-resolves: expected [] to deeply equal [ [ 'plan-resolves', 'REQ-KRN-207' ] ]` on both seeded-corruption cases, and T20's kit (`expected [ 'passed', 'failed', 'passed' ]`).
  - R3 (ruling 3's analogue: the first store's plan blobs erased in `dry-run-scan.test.ts`): AC5, `expected [ 'plan-resolves: blob_missing' ] to deeply equal []` at `dry-run-scan.test.ts:119`.
- 2026-12-15T23:15Z to 23:16Z: `pnpm lint:glossary` clean (9,848 lines in 593 items); prettier clean over the 35 changed code files; lint over the eight changed packages 32/32 and `lint:tooling` clean. `adr-index.sh docs/adr` added ADR-402's row.
- After the suite, three small edits: `bind.ts`' module comment reflowed to the page width; `composed-integrity.test.ts` listed in sdk's `live-safety.test.ts` file list (FIX.9's form); the AC3 store file's synthetic text made a comment with no key-shaped line. `composed-integrity` and `live-safety` 2 files 8 passed after them.
- At return 1 (2026-12-15T23:19Z), not yet run: the whole tooling suite, the final size measurement, the PR body, the gap table and evidence report, the gate, the sweeps and both commits. Nothing is staged or committed; the tree holds the change unstaged.
- Resume state: 2026-12-15T23:19:10Z, load 8.19 / 12.25 / 16.35, swap 7,108 of 8,192 MB, 40 GiB free.
- 2026-12-15T23:21:01Z, worker ruling 1 for FIX.10 (`_coordinator/2026-12-15-FIX.10-worker-ruling-1.txt`, SHA256 af4b963859125006b9634d61e967eaaf5891f5f68b4e18b29480e81305e8814d, matched): the INJ-01f miss is load-attributed and counts for nothing either way; in the gate it is a test timeout under START's timeout rule (one rerun of that command if it misses alone; a second miss, or a miss beside another failure, is a stop); `BOUND_MS` and the case never change. Deviation 1 (no `compose.plan.resolved` in a composed run) and deviation 2 (AC1 on the SQLite store) accepted, each recorded in ADR-402 and the PR; `ledger` 0.18.1 → 0.19.0 is the re-anchored figure, not a deviation. The rest as START gives it, `nextTicket` T101.
- After the ruling: `compose`'s `test/assemble.test.ts` assembly case takes the one allowed assertion (the resolved record's `plan` and `planBoundDraft`'s `binding.plan` one `structural@1` ref, compared canonically, `sha256:` over the canonical text's UTF-8 bytes and their count): the file 15/15; `compose`'s typecheck and lint 5/5. ADR-402 gains decision 9 (both deviations, citing `composed-run.ts:1312`).
- 2026-12-15T23:22:46Z to 23:29:01Z: the whole tooling suite (direct, `tooling/vitest.config.mjs`, whose own bounds are 120 s): 95 files, 747 passed, 374.88 s.
- The gate, each command through a scratch helper recording before and after it the time, `uptime`, the free disk, the swap, `pmset -g batt`'s first line and pmset's last three dated Sleep, Wake or DarkWake lines. pmset's last lines read `2026-12-15 17:31:19 -0500 Sleep` and `17:31:20 -0500 Wake` (22:31:19Z and 22:31:20Z, a clamshell DarkWake before this run's first command) before and after every command below; AC power throughout.
  - `TURBO_FORCE=true pnpm typecheck`, 23:29:39Z to 23:30:46Z: 50/50, 0 cached, 1 m 5.3 s; load 12.02 to 19.21; swap 10,001 to 9,649 of 11,264 MB; 36 GiB free.
  - `TURBO_FORCE=true pnpm test:matrix`, run 1, 23:30:53Z to 23:53:40Z: exit 1, `FAIL REQ-PLAT-100 tests-failed`: v24.22.2 fail, v26.13.0 pass (51/51, 0 cached, 10 m 20.4 s). Load 17.87 at the start, 18.28 / 21.55 / 21.64 at 23:43:13Z, 11.63 at the end; swap 9,633 of 11,264 MB to 14,697 of 16,384 MB (14,337 of 15,360 MB at 23:43:13Z); 36 to 31 GiB free. On v24 the one failure was the watched fence across two takeovers: `test/sdk-composed-containment.test.mjs > the fence across two takeovers on real sandbox-exec (T94n.3 deliverable 2) > stops each previous generation's group, reads each record back, refuses the stale writers superseded and the stale generation stale_fence`, `Error: Test timed out in 120000ms.` at `:651:3`, 120,598 ms; the tooling run 1 failed and 746 passed of 747 in 713.25 s (the containment file 26 of 27 in 189.2 s; its :932 case 1,587 ms and T97b's death case 1,398 ms passed). Turbo then stopped the line: 47 of 50 tasks, `sdk`'s test cancelled before its summary (no case of it failed) and `reference-agent`'s not started. No signal death and no other failure; on v26 the fence passed in 3,463 ms. A test timeout alone, so the matrix reruns once from its start under START's timeout rule (the fence's one load-attributed rerun), both runs recorded.
  - `TURBO_FORCE=true pnpm test:matrix`, run 2 (the load-attributed rerun), 23:53:56Z to 00:12:13Z (2026-12-16): exit 0, v24.22.2 pass (51/51, 0 cached, 9 m 51.2 s) and v26.13.0 pass (51/51, 0 cached, 8 m 23.3 s); no failure, no timeout, no signal death. Load 10.52 to 9.36; swap 14,688 to 14,893 of 16,384 MB; 31 to 32 GiB free. The watched times (v24, v26):
    - suites: `sdk` 303.82 and 285.14 s (580 passed, 1 skipped; FIX.9 293.5 and 255.6); `reference-agent` 93.93 and 84.47 s (330 passed, 4 skipped; FIX.9 90.8 and 75.0); `ledger` 27.20 and 20.56 s (271; FIX.9 22.3 and 17.9); `effects` 17.23 and 17.79 s (179; FIX.9 14.4 and 14.4); `contracts` 54.45 and 18.39 s (513); `compose` 2.97 and 2.11 s (102); `kernel` 40.07 and 37.31 s (417); `model` 2.19 and 2.01 s (95); tooling 355.46 and 314.99 s (747/747);
    - the added and changed files (file time; slowest case where vitest prints one): `composed-integrity` 3,121 and 2,808 ms (AC1 992 and 935 ms); `plan-artifact` 157 and 94 ms; `invariants` 413 and 401 ms; `ledger` `kit.test.ts` 13,662 and 10,460 ms (S2 to S4 6,558 and 2,632 ms); `receipts` 299 and 283 ms; `ledger` conformance on both stores 1,653 and 1,688 ms; `compose` `bind.test.ts` 94 and 51 ms, `assemble.test.ts` 80 and 82 ms, kit 284 and 175 ms; `contracts` `compose.test.ts` 378 and 289 ms; `kernel` `c0-runs.test.ts` 5,341 and 4,222 ms; `effects` `kit.test.ts` 9,780 and 11,856 ms; `model` `capabilities.test.ts` 69 and 70 ms; `composed-operator` 8,617 and 7,790 ms; `composed-materialize-resume` 1,328 and 1,061 ms; `composed-skills-direct` 1,882 and 1,714 ms (its two cases 894 / 987 and 847 / 866 ms); `composed-mount` 9,512 and 8,267 ms; `engine-disclosure` 17,574 and 17,814 ms; `composed-admission` 2,057 and 1,953 ms; `live-safety` 357 and 380 ms; `census.test.ts` 6,282 and 5,113 ms; `dry-run-scan` 11,185 and 9,923 ms; `legs/driver.test.ts` 15,541 and 13,956 ms; `packed.test.ts` 6,862 and 6,445 ms; `legs/cases/case-set.test.ts` 2,179 and 2,012 ms (INJ-01f passed on both, below vitest's printed slow-case threshold); tooling `binders` 471 and 481 ms; every case under ADR-197's 120 s;
    - `sdk-composed-containment.test.mjs` 27/27, 46.0 and 46.4 s: :932 950 and 1,083 ms, the fence across two takeovers 4,044 and 4,897 ms, T97b's death case 968 and 933 ms;
    - T97c.1's census (`secret-census-run.test.mjs`) 2/2 passed, 3,901 and 4,661 ms; the composition census file 10/10, 41.9 and 36.9 s (the kernel's census on the real tree 9,523 and 7,810 ms; every carried census, krn-224's conversion, 11,006 and 8,749 ms; the pending list 9,977 and 9,098 ms), under ADR-327's 180 s and 240 s;
    - `composed-secret-use.test.ts`' first case 975 and 905 ms (its 2 s per-answer bound held); `append.test.ts:94` 10,461 and 4,664 ms; krn-221 106,813 and 79,592 ms (under ADR-267's 600 s); `composed-tools` AC4's two cases 6,298 / 6,269 and 6,696 / 6,351 ms (30 s bound); `standalone.test.mjs` 128.8 and 93.4 s, its cap cases 1,584 and 1,580 ms;
    - the tooling package-reading checks: `adoption-graph` 36.5 and 29.3 s, `package-rules` 3.2 and 3.2 s, `contracts-peers` 53 and 42 ms, `reference-agent-graph` 2.1 and 2.0 s, `engine-surfaces` 278 and 175 ms, `glossary` 771 and 764 ms, `licence` 7.0 and 7.3 s, `front-door` 99 and 102 ms, `api-report` 34.1 and 41.6 s.
    - Matrix run 1's v26 line, for comparison: `sdk` 337.63 s, `reference-agent` 119.07 s, tooling 379.29 s (747/747), the fence 3,463 ms.
  - `CONF_TERMS=<the term list by path> CONF_TERMS_FLOOR=50 pnpm lv11`, 00:12:31Z to 00:23:31Z (2026-12-16), behind the scratch copier (started before it, stopped by its stop file at 00:23:38Z): **void**. pmset's `2026-12-15 19:19:57 -0500 Sleep` ("Entering DarkWake state due to 'Clamshell Sleep' … Using AC (Charge:100%) 3 secs", 00:19:57Z) and `19:20:00 -0500 Wake` ("DarkWake to FullWake from Deep Idle … due to HID Activity", 00:20:00Z) fall inside its window. Its output (exit 1, 59/66 pass, 6 not run; red only on scope-104 `corpus-not-supplied`; plat-100 and scope-107 passed; krn-221 `kit-not-run`) is evidence of nothing. Load 8.05 to 10.10; swap 14,853 of 16,384 MB to 13,108 of 14,336 MB; 32 to 34 GiB free; AC power. Under START's host-sleep rule the run stops here and returns TICKET-BLOCKED FIX.10 with the times; the remaining gate commands (format, lint, api, semver, registry, schemas), the sweeps and both commits wait for the coordinator.
- 2026-12-16T00:24:55Z, worker ruling 2 for FIX.10 (`_coordinator/2026-12-15-FIX.10-worker-ruling-2.txt`, SHA256 24e54d5fd2a1a1d86fd31ce4188265115b3cd17ee2fbba9a8c6768c092cf4024, matched): the LV-11 run is void, not failed; the typecheck and both matrix runs stand (run 1's fence miss load-attributed, run 2 START's one retry), neither window holding a sleep; only LV-11 reruns, once, from its start, on the same tree, after the tree is confirmed the matrix's; then the rest as START gives it.
- 2026-12-16T00:25:37Z, the tree confirmed the matrix's: HEAD 9fa7534e; of the 89 changed or new paths, only `docs/build/runs/FIX.10.md` (this ledger) has an mtime after matrix run 2's start (23:53:56Z); the newest path outside `docs/build/` and `docs/adr/` is `packages/compose/test/assemble.test.ts` at 23:22:06Z, before matrix run 1 began. No source, test, package or report file changed after it, so only LV-11 reruns. The SHA256 of each changed or new path but this ledger, at that check (the list's own SHA256 8eafb7b4f0d370f6cc857074350945f45caa2ffde02bc72164b78f8bc3f59a59):

```text
873570ab1a1ae662306e405635e9996812e0a64da12f332375a2647766d0aea9  docs/adr/ADR-402-the-plan-as-a-structural-artifact-and-the-copys-store-roots.md
d1a026ec07da4353322bcb8445580c196173bbd0f82d0e472c31d021bd255f55  docs/adr/README.md
59862acbf12a1b0274f9f3e9ecc5c706ce2e0d882862fda3a8bbb8668f4b03c2  docs/build/pr/FIX.10.md
17a4786cdd81b844154e02f37ed8a3ddcdf03ded5e5c2eee6eccb2b703e4182a  packages/authority/package.json
34837e2fb441c2d6af472db55e3ab38da55b7deb80a0e210fb101f57165d3132  packages/budget/package.json
fef29aaefe40d817ba161223f2e064f863f63f95cc8d0393853c75ac793b782f  packages/compose/README.md
e1364af7fe88ad9bb99ad806a073e5bfc0a94cd51fe65daa29999fbfaf5a33a0  packages/compose/api/index.api.json
1e4bfec8447f8040c61a90aba72e758621fc0a6ec6a226f01774d5ddc7bcea83  packages/compose/api/package.api.json
6cec867ce1d15b7c02268cc725f045de60a2c9f0dfd138ff9b12331764dfe274  packages/compose/package.json
c908fd2879bdc5f8213fd45b6d054e357df14385eb3974d652ddf14313a5eb12  packages/compose/src/bind.ts
ff0b611b7e9f09e56cd67d1e80439af0182648d7ef40171171b2f83f7d390d85  packages/compose/test/assemble.test.ts
7ff5bc876d0041d52a4eda215b79f09a62d98f9b971f48bc6ffd33f216b41d5e  packages/compose/test/bind.test.ts
6c6c0b481d1825f9ec0c0e27b957725c8b5f09218da15baf3806c2d51b1b34dd  packages/compose/test/fixtures/assembly.fixture.ts
b8e3770f73c7c89e76939f94c30102f001cea59b58fe20d490e9744f6ab2eaf5  packages/context/package.json
2f8c30d39471057f80137a74b8cc57ca85008c295cc6f4c8e65e4856cf77919d  packages/contracts/api/compose.api.json
3b26540d186740875894b07a029edf56be33a2f8449165d77f100fcd1f784de6  packages/contracts/api/coordination.api.json
91e5352f891cdb0a6e3c5d48a2d5b34815c1ad526ab8393ed8dc684201f3e253  packages/contracts/api/harness.api.json
f10023c1d87a29f7946bccd2443dd2db337d2391056336c4022d71b0e7c4b2dc  packages/contracts/api/index.api.json
6515273d86dd6083b134e56657adb9b480cb1cf2f78d4e013162b69f64071953  packages/contracts/api/package.api.json
26c980e1cb9a21d16062c5f0007a61e6752570ae50ed9f1ceab8a375d58af9d8  packages/contracts/api/run.api.json
4c3918dd89ada00d25d2dee13eda38a8e0926e0491f4629cd717a44cd3bb11dc  packages/contracts/package.json
6bdd9adad9d86ca7d3f6a6617c8ad103802df88d1ab6e58b23ffe869e6dc4952  packages/contracts/schemas/compose/plan-bound.1.json
9bcbc0ef045e0be74c2f4268dab04689a784854c7fc6c56e1236308ea8ffc90d  packages/contracts/schemas/compose/plan-resolved.1.json
4bae3188c2c8bbbea75a4b0e8c9a4c20d6a1b2d176a3b9a8ca8e52cc5aa875d4  packages/contracts/schemas/plan-binding.1.json
53adad9d9249c91a0b94038ebd3883bcc63eca019462916db757762ebf63da4a  packages/contracts/schemas/run-header.1.json
7e63fa5087bb94ec701c402c08c3a50c7b573ab8d6ac376357efb868de4d2553  packages/contracts/schemas/run-spec.1.json
45e979c350dcfba2a286fccf228df9b0347946fb97dbf02bcaf5cc93ec70c2ec  packages/contracts/schemas/spawn-request.1.json
c0b05fd2a231ff36b900b5b6ca5e3e5b1cc1fc8651a3d025d481b52ea7f6fd5a  packages/contracts/src/factory.ts
a82e5b6703403b60b0e0810943914523fe798c2e5b163dc6c9ddff00b878ebc8  packages/contracts/src/generated/registry.ts
319895a257a7f9147be769474d5275e713326c5721e60883bf5c1f121847e4d6  packages/contracts/src/generated/types.ts
7c6b856f9952512ead4e3d124b5fa8b696f69572718b7512166ba18f74b6e9d9  packages/contracts/src/sources/compose.ts
ac3e2b102a0e6c76a20d3160b6af4b37ec750454d83c1f484037a10c6898e83f  packages/contracts/src/sources/content.ts
c1bb2771a94f5b90e1f9d008b17aed2380039c4ec2ca824a99463cd1b53799f9  packages/contracts/src/sources/identity.ts
f53bf6d8f5ef09bab46ff660262cd31c18566c63f8b4a5fad8e7b79983ef88ff  packages/contracts/test/compose.test.ts
fe8e77ca8bedec056080aade238e1670bdd556e2dc0da1239aa300a68e1360c3  packages/contracts/test/fixtures/reference-part.ts
67c0e9712af2cd4a47c9f02bc2196f951761dc4dca16b715db346f3ca69d2388  packages/deployment/package.json
7b4d36248b9ae7c96c52fe2f8ea1929373f464cdeb3ae00bb97636c35ae6a883  packages/documents-yaml/package.json
0d5ee4387a4a1f99f30053b16118eed944ed1eb05af51393aea25b8177ed1339  packages/effects/package.json
04ef572e8e4904607374c6a8e90ce752b5ba808c181172a34c6040e65f1dfdba  packages/effects/test/fixtures/resume.fixture.ts
edf9eafe28dc74f9054ddcc4ae0cd459e07131b4c42b1a7f7f128927f0eafe83  packages/egress/package.json
1880c2f1d69509ec05c4ed64154442aec7e8752c2061f301d07ad232f436e395  packages/evals/package.json
502f182c76d478a07e3301c11220bde4a1e2cf5292ad4a305c3b27a95c946154  packages/instructions/package.json
729b156e54cd1777ff9534e7f2c20709d5100f9700050ebc9d0434b6913ecc77  packages/kernel/package.json
1a4ceab61045a6af3635b5164d9efc84adca10d935c61923dc147cf394fed8f7  packages/kernel/test/census.ts
eae9b56ed6669be3414633dcb7c0a764460848b6a2c3819838db6d4bb182e074  packages/kernel/test/fixtures/c0.transcript.json
dc1a91d4ebb554599bea188da62c9f40908dee3ad8e3b4a947288b71ebe614ec  packages/kernel/test/support.ts
c08db9f46cb2477e86402e6c337930182f2e4e372fabe2bbc861a80d217252e8  packages/keystore/package.json
fa60ae4312d3d9d698a4eba6c8643e6b8c352e79150f74a8205706b61ecc5473  packages/ledger/README.md
c723d6df70d7365cd757737a76c8f35237c6dce16641d8af839ec71dfb8b6350  packages/ledger/api/index.api.json
d6dd0849af8be762e0bbe37a9e620bbe17e3f7427b0dfa4bb54d6f1b1ce6ea51  packages/ledger/api/package.api.json
cc584f81a84dd7a2600b4d5766e3ad050331e8ee0532c573cd70c8c7cd2accff  packages/ledger/package.json
0f7e713b999d0c4f3038eccd7799d42cdd16df18aeabfe14024784f68f510c0c  packages/ledger/src/conformance.ts
85d30485d97b0bbd14f8112c062c4962a7370ea0541cee6d8715c7dc1212343f  packages/ledger/src/header.ts
e878915d033bc73f6945e8a70c99e071c498e7f37f7b1b31f0f5392b58a66620  packages/ledger/src/invariants.ts
ec8b013ce42bd8998d9168a5b269c239059ef62586c2da501d549d0cece6e042  packages/ledger/src/ledger.ts
b1df9a8c739fba865bfa0a1242cd2a67c1d43f515f4cf97cf6f821e11e6017da  packages/ledger/test/fixtures/checker.fixture.ts
b4bb8a546158e2a5a0128720e833dbf3f2856ce29211be8b3715ccc0eddb35d5  packages/ledger/test/invariants.test.ts
d6472c2b6bae58aec996be50f8c33076130b1b960834dc0a8fc068458982b08d  packages/ledger/test/plan-artifact.test.ts
48a3e2e912cadc3b5847cac6a06ee4264f952a02e571797a8548fd99e0b11131  packages/ledger/test/receipts.test.ts
aad36515d4f54ffcc53aa807d34cb2ffda77efe68d2352bf76e5c5438280ae34  packages/model-aisdk/package.json
c91b953fe195cff01b3c7309e6660b78bfea86f1c08079b71de4c5c5f6130925  packages/model/package.json
728437ead0576f52156a6244df606972cce43f2074ee075602d0c9708acace5c  packages/model/test/capabilities.test.ts
d606e0a42810e790d3bfebeb4d317b354c2b799efa0a726fd0ff930e48f858c3  packages/reference-agent/package.json
4af2a96ed5abc37b08fe044ff47cd6c5c370f26145043bce81c2275336501ffd  packages/reference-agent/test/dry-run-scan.test.ts
8c2e944d96e9f78f5d35cb30342306a8089a11bf4d5390f76797999db4e039ac  packages/reference-agent/test/legs/dry-run.ts
ed6b5b81ce3584f9a32ac2d62f6dca0cb6ac620e071da2c18f35174259a28fc3  packages/sandbox/package.json
0bbf559a621d6e9537aca40fb0d5d004818ac6f29e0a2e498d9c9a1f1eba8acd  packages/sdk/README.md
0d010a47d0d17b89de97451de87b97761f4425c0d34ad52c1769142fa2891e81  packages/sdk/api/package.api.json
18bf5cb60c45a9aad3e40d9b8db588bb377f47cef519c4ed3d8da4f911c998b8  packages/sdk/package.json
07f2aabf724f74c72a1f24a7e502ff14e5b9f23a9f1410fe4b193ceb6b7f9ed4  packages/sdk/src/defaults/composed-run.ts
ca04d6028b0acdf49e873da74753eef6220aabb3106f33e077fe3c7a1c0b8811  packages/sdk/src/defaults/run-parts.ts
c13024d4eb6bdb1685ca7913f5dc3611ceb762afc673880983399a3918056385  packages/sdk/test/census.ts
8958990f41cbe8b4f8c47bf1ab9d61198bb8c18faf1d3e594e9c6f0cccb3eab1  packages/sdk/test/composed-admission.test.ts
626c45bab1afa76981a418c276ba92f5881dbe38048ca5bbec931b3f5c89d508  packages/sdk/test/composed-integrity.test.ts
a9107e19e71aec443321e4805c1e8f31ba68b71c2a1d749b3a0c62a94b609204  packages/sdk/test/engine-disclosure.test.ts
6079ecdee1111474f834cc0f8ea9f5852d5e3cae21cd40fc8ee0c544eb5f0ff4  packages/sdk/test/live-safety.test.ts
bcf805b35aa7eb69433c883fa17ae1b5ca4f14eeb66fd895eff7663435c859df  packages/sdk/test/program.ts
7fdac847e71902e87891b8f9a8e4930118206b23a8d228b04a599bc44ccc2648  packages/sdk/test/support.ts
ae249fe7a7fbfb97d3b568172bad8a4c8fcc4f956a6ff58aa6123c45b2d31d3f  packages/strategies/package.json
cab7b6837b012b2158f364b8ebbe1df08b171e02a10881b117c5da135fd6311b  packages/testkit/package.json
cf2aabc1e8d7afec9f08ed8412917acc81fba960b98bdb963b7679a8c30d8d50  packages/tools-mcp/package.json
26d70ade8e011f542890f98058d4dd6bcde3826fa135c937b3049b93f8f96f81  packages/tools/package.json
940a84c31a0ff6211a11e70627de50e59ea325afebfa6866962718d4a1904df0  packages/verify/package.json
c73f90d3e5546b21e4c84807595e2bf4cfaa38f74c30949376d5a416e947f6a3  tooling/registry/kind-fields.json
1b72663d4a70a52b16cb842cfee43bbbf34bfb8f1107905a0377258f76a508e7  tooling/test/binders.test.mjs
6854499648bd764b94120c9ee3ea8d7cb567255a511ba4ee1191a9e3b3ab0e4f  tooling/test/composition-census.test.mjs
2b32042a67b09f08f8dbaeffb5a6bdd52e33aae131a8933326c148232c2fc702  tooling/test/fixtures/census/census.ts
d251d6ad75a65556940be28d759da325959c7f56f42b9bd39c5877379056011e  tooling/test/kernel-run.mjs
```
  - `CONF_TERMS=<the term list by path> CONF_TERMS_FLOOR=50 pnpm lv11`, the rerun (ruling 2), 00:25:47Z to 00:36:35Z (record 00:25:50Z to 00:36:35Z), behind the scratch copier started again before it and stopped by its stop file at 00:36:49Z: exit 1, 59/66 pass, 6 not run, red only on scope-104 `corpus-not-supplied` (expected). plat-100 passed on both lines; from the copier's snapshots each line's tooling run was 95 files, 747/747 (v24 223.05 s from 00:25:56Z; v26 252.62 s from 00:29:40Z), the fence across two takeovers 2,279 and 2,756 ms, :932 699 and 1,283 ms, T97b's death case 805 and 1,106 ms, krn-221's case 57.7 and 52.4 s. scope-107 passed (four credential names, each `provided: no`). krn-221 `kit-not-run`: every part's run stages passed, and the six awaiting a live leg (`egress`, `evals`, `keystore`, `ledger`, `model`, `sandbox`) read `blocked`. The not-run rest: dx-150 `example-not-run`, plat-207, plat-211, plat-212 and plat-220 `evidence-not-collected`. Load 6.56 to 7.01; swap 12,980 to 12,836 of 14,336 MB; 30 to 36 GiB free; pmset's last line still 00:20:00Z's Wake, so no sleep inside it.
  - `pnpm format:check`, 00:37:23Z to 00:37:36Z: clean. Load 6.02 to 6.32.
  - `TURBO_FORCE=true pnpm lint`, 00:37:43Z to 00:38:29Z: 51/51, 0 cached, 44.2 s. Load 6.22 to 8.10; swap 12,764 of 14,336 MB.
  - `pnpm api`, 00:38:37Z to 00:38:49Z: 85 written, no drift (`git status` and `git diff` hashed equal before and after). Load 7.69 to 7.59.
  - `pnpm semver`, 00:38:57Z to 00:38:59Z: pass, 20 changes against HEAD (compose, contracts and ledger each "required major, recorded major"). `pnpm registry:check`, 00:39:01Z to 00:39:03Z: no drift. `pnpm schemas:check`, 00:39:05Z to 00:39:12Z: no drift. Load about 7.5; 36 GiB free. pmset's last line at 00:39:23Z was still 00:20:00Z's Wake, so no command after the void run had a sleep in its window.

## Gap table

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 `contracts` structural ref | engineered | engineered | met | `src/sources/identity.ts` `structuralRef()`; `content.ts`; `compose.ts`; the six schema files and `types.ts` regenerated, ids unchanged |
| D2 `compose` `PlanStore.put` | engineered | engineered | met | `src/bind.ts` (`Promise<StructuralRef>`, the two digests); README |
| D3 the kind table | engineered | engineered | met | `tooling/registry/kind-fields.json`; `registry.ts` regenerated (caps −643 each); M6 |
| D4 `ledger` `plan` option and `plan-resolves` | fixture-verified | fixture-verified | met | `src/ledger.ts`, `src/invariants.ts`, `src/header.ts`; `test/plan-artifact.test.ts`; M3, M4, M7 |
| D5 `sdk` plan store and wrapper | fixture-verified | fixture-verified | met | `src/defaults/run-parts.ts` `planStore()`; `composed-run.ts` the fifth argument; AC1; M1, M2 |
| D6 `sdk` copy roots | fixture-verified | fixture-verified | met | `MaterializeInputs.roots`, `copyInputs`; AC3; M5 |
| D7 `reference-agent` hold | fixture-verified | fixture-verified | met | `test/legs/dry-run.ts`; `test/dry-run-scan.test.ts`; R3, M1 |
| D8 AC4's readings | engineered | engineered | met | the PR's AC4 list |
| D9 versions and docs | engineered | engineered | met | the four `package.json` versions, 23 peer ranges, `CONTRACTS_MAJOR`, the reference-part literal; three READMEs; `pnpm semver` |
| D10 ADR-402 | engineered | engineered | met | `docs/adr/ADR-402-…md`; index row |
| D11 the two CLOSED lines | engineered | engineered | met | the LEDGER, in the close commit |
| AC1 | fixture-verified | fixture-verified | met | `packages/sdk/test/composed-integrity.test.ts` AC1; `compose` `test/assemble.test.ts` (deviation 1, ruling 1); SQLite store (deviation 2, ruling 1) |
| AC2 (a) to (e) | fixture-verified | fixture-verified | met | `packages/ledger/test/plan-artifact.test.ts`; `test/invariants.test.ts` `[3, 12]`; `test/kit.test.ts` |
| AC3 (a) to (c) | fixture-verified | fixture-verified | met | `composed-integrity.test.ts` runs 72 to 74 |
| AC4 | engineered | engineered | met | the PR's list, each file's suite green |
| AC5 | fixture-verified | fixture-verified | met | `dry-run-scan.test.ts`: violations, holds and world violations `[]`; 11 cells `pass`; R3 and M1 killed |
| AC6 | engineered | engineered | met | the census, both stores' conformance, schemas and registry checks, in the gate |
| AC7 | engineered | engineered | met | versions; `pnpm semver`; `api-report.test.mjs` 6/6 |
| AC8 | engineered | engineered | met | format, lint and glossary in the gate |
| AC9 | engineered | engineered | met | ADR-402, the CLOSED lines, BUILD_INDEX `101h`, the LEDGER, at the close |
| universal | engineered | engineered | met | the gate; M1 to M7 and R3; the validator three ways |
| out of scope: `sandbox`, `authority`, kind versions, the fixture format, the spec, the lockfile, the style config | — | — | met (untouched) | `git diff --stat` names none of them |

## Evidence log

The C0 re-recording script (SHA256 fab887aa0a3fca4660cf1c1d0b834e7647f49709f60f2dbe7c0060c6e4b5a53b as run; here with the worktree's and the scratch directory's absolute paths written `<worktree>` and `<scratch>`), run from `packages/kernel` with `vitest run --root <scratch>/rerecord --globals`, then its output copied over the fixture:

```ts
import "<worktree>/packages/kernel/test/no-network.js";
// FIX.10's re-recording of `packages/kernel/test/fixtures/c0.transcript.json` (AC4): the transcript's
// own requests, in order, over a copy of `conformant()` from `c0-runs.test.ts`, each response written
// as the engine answers it, in the file's own layout (one exchange per line). Run once with
// `vitest run --globals`; the written file is then copied over the fixture. Never committed.
import { readFileSync, writeFileSync } from "node:fs";
import {
  c0World,
  ref,
  until,
  viewOf,
} from "<worktree>/packages/kernel/test/c0-support.ts";

const FIXTURE =
  "<worktree>/packages/kernel/test/fixtures/c0.transcript.json";
const OUT = "<scratch>/rerecord/out/c0.transcript.json";

// A copy of `c0-runs.test.ts`' `recordsOf` and `conformant()`.
async function recordsOf(w: any, run = w.started[0]) {
  const out: any[] = [];
  for await (const e of w.r.ledger.reader.events(run as never)) {
    out.push(e);
  }
  return out;
}
async function conformant() {
  const w = await c0World({ fixed: true, hold: true });
  w.contents.set(ref("1").digest, {
    state: "ok",
    bytes: new TextEncoder().encode("hello"),
    mediaType: "text/plain",
    losses: [],
  });
  const binding = w.engine.bind(w.owner);
  return async (request: any, options?: any) => {
    const res = await binding(request, options);
    if (request.method === "runs/start") {
      await until(async () => (await recordsOf(w)).some((e) => e.kind === "model.call.requested"));
      w.world.views.push(viewOf("approval-1", w.started[0] as never, "routine"));
    }
    return res;
  };
}
/** The fixture's layout: the protocol, then one exchange per line. */
const layout = (protocol: string, exchanges: readonly object[]) =>
  `{\n  "protocol": ${JSON.stringify(protocol)},\n  "exchanges": [\n${exchanges
    .map((x) => `    ${JSON.stringify(x)}`)
    .join(",\n")}\n  ]\n}\n`;

it("re-records the C0 transcript over conformant()", async () => {
  const text = readFileSync(FIXTURE, "utf8");
  const transcript = JSON.parse(text) as { protocol: string; exchanges: { request: any }[] };
  // The layout reproduces the committed file byte for byte before anything is re-recorded.
  expect(layout(transcript.protocol, transcript.exchanges)).toBe(text);
  const binding = await conformant();
  const exchanges: object[] = [];
  for (const x of transcript.exchanges) {
    exchanges.push({ request: x.request, response: await binding(x.request) });
  }
  writeFileSync(OUT, layout(transcript.protocol, exchanges));
});
```

## Evidence report

The PR body (`docs/build/pr/FIX.10.md`) is the full report, drawn from this ledger. In short:
- **What was driven.** A composed run of the reference coding definition over the composition's SQLite store with the fixture backend (AC1): its plan committed as the structural blob its `compose.plan.bound` names, `checkLedger` clean, the blob read back and canonicalised to the plan's text. `ledger`'s `createRun` directly (AC2): the blob in the header's transaction, a faulted transaction writing neither, the refusals with nothing written, a keyed ref refused by the slot rule, a second run of one plan on both stores, and the tenth checker row with its seeded corruption and T20's kit mutant. Composed copies under synthetic store files in the test world's home (AC3): refused, excluded and counted, and admitted by the operator's include. T100e's dry-run case clean, its eleven cells `pass` (AC5). The resolved record's ref in `compose`'s assembly case (deviation 1).
- **The mutants.** M1 to M7 and R3 each fail their named cases on their own assertions, each restore checked against its SHA256.
- **The gate.** Green: typecheck 50/50; the matrix 51/51 on both lines at its one load-attributed timeout rerun (run 1 red only on v24's fence across two takeovers at its 120 s bound); LV-11 59/66 at its rerun, red only on scope-104 `corpus-not-supplied`, plat-100 and scope-107 passed (a first run voided by a host sleep); format clean; lint 51/51; api with no drift; semver, registry and schemas clean. No signal death and no sleep in a counted window.
- **AC tally:** AC1, AC2, AC3 and AC5 met (fixture-verified); AC4 and AC6 to AC9 and the universal AC met (engineered). None is partial or missed.
- **Deviations** (accepted by worker ruling 1): no `compose.plan.resolved` in a composed run, shown in `compose`; AC1 on the SQLite store. ADR-402 decision 9.
- **Not run:** no live leg (none is this ticket's). The trace is not recorded, by the chain's precedent.
- **ci:** none-declared (locally-green).
