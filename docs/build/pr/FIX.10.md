# FIX.10 — The composed run's plan artifact and its copy's credential-store roots

- **Spec:** `docs/tickets/101h_FIX.10__plan-artifact-and-store-roots.md` (SHA256 `bf385822…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-10`, base `stevenvitali/heniochos-spec1-fix-9` at `9fa7534e` (FIX.10's insert, on FIX.9's close `eeafb0e6`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-15-FIX.10-worker-start.txt`, SHA256 c65afd70…) and the worker prompt (a65c9a4f…). One stop fired in development: a landed case's time bound missed under load (§ Verification). Worker ruling 1 for FIX.10 (`_coordinator/2026-12-15-FIX.10-worker-ruling-1.txt`, SHA256 af4b9638…) counted it load-attributed, accepted the two deviations below, and had the run continue.
- **Commits:**
  - the change (`fix(ledger): FIX.10 the plan as a structural artifact and the copy's store roots`): the structural ref in `contracts`, the kind table, `PlanStore.put`'s type, `createRun`'s `plan` option and the tenth checker row in `ledger`, `planStore()`, the wrapper and `copyInputs`' roots in `sdk`, the regenerated schemas, types, registry and API reports, the versions and peers, the READMEs, AC4's landed readings and the re-recorded C0 transcript, `reference-agent`'s released hold, the two new test files, ADR-402 and its index row, the run ledger and this body;
  - then the close (`docs(build): close FIX.10`): the run ledger, BUILD_INDEX and the LEDGER. The CI record (`docs/build/logs/ci-FIX.10.json`) is gitignored, and the trace is not recorded.
- **ADR:** ADR-402 records:
  1. the plan ref is structural, in place under `@1`;
  2. the two compose kinds hold no content slot;
  3. `ledger` stages the plan in the header's transaction;
  4. the tenth invariant, `plan-resolves`;
  5. `sdk` hands the text over;
  6. the copy takes the composition's credential-store roots;
  7. what it amends in its own text (ADR-069, ADR-120, ADR-142's consequence), with no landed ADR edited;
  8. the versions;
  9. the two readings shown another way (worker ruling 1, points 4 and 5).

  It cites ADR-026, ADR-034, ADR-040, ADR-043, ADR-069, ADR-120, ADR-142, ADR-184, ADR-185, ADR-204, ADR-220, ADR-244, ADR-295, ADR-340, ADR-357 and ADR-401.
- **Requirement ids:**
  - **REQ-RUN-224** (a plan is a structural artifact, never keyed content), **REQ-KRN-207** (the plan stored and retrievable by digest before the first model call) and **REQ-SEC-518** (the credential-store list on every workspace copy), each stamped as a part, fixture-verified (AC1 to AC3, AC5) and engineered (ADR-402). Each stays indexed at its owner, so its reqindex warning falls on the contract.
  - **Bound, not stamped:** REQ-RUN-202 and REQ-RUN-203 (the header group in one transaction), REQ-RUN-219 (`content-resolves`, the new row's model) and REQ-RUN-208 (keyed digests for captured content only).

## Summary

T100e's dry run found a composed run's store checking dirty: the plan binding named a keyed `ContentRef` (`hmac-sha256:` over the plan digest, scope `plans`) that no store held, so every leg report held on it. FIX.9's insert found the second gap: the composed run's workspace copy never received the composition's credential-store roots, so REQ-SEC-518's list did not apply to it. FIX.10 closes both.

- **`contracts`:** an internal `structuralRef()` builder (`src/sources/identity.ts`) gives `{ digest: sha256:…, digestDomain: "structural@1", byteLength }`. `StructuralRefSchema` and `ArtifactRefSchema` are built from it with their ids unchanged, and `PlanBinding.plan` and `PlanResolved.plan` take it, in place under `@1`.
- **The kind table:** `compose.plan.bound` and `compose.plan.resolved` hold `contentSlots: []`; their versions stay `[1]`.
- **`compose`:** `PlanStore.put` returns `StructuralRef`, and `COMPOSE_EVENT_SCHEMAS`' two digests move with the regenerated files.
- **`ledger`:** `CreateRunOptions.plan?: Uint8Array`. Given it, `createRun` captures the plan's canonical text as a structural blob (`application/json`) staged in the header group's own transaction. Bytes whose digest or size differ from `header.plan.plan`, or a plan with no header plan, are refused `envelope_invalid` / `plan_artifact_mismatch` at `["plan"]` before anything is written. Without it, `createRun` is as landed. `checkLedger` gains its tenth row, `plan-resolves` (REQ-KRN-207): each `compose.plan.bound` names a structural blob the store holds whose bytes hash to the ref, else `blob_missing` or `blob_corrupt`.
- **`sdk`:** `planStore()` keeps each plan's canonical text by plan digest and returns its structural ref. The composed run's `createRun` wrapper passes that text as `plan` in `ledger`'s fifth argument, merged with any fifth argument the caller gave and beside `submission`. `MaterializeInputs.roots?: CredentialRoots` is carried into `materialization`, and `copyInputs` passes `compositionRoots(...).sandbox`, so the copy, the skill mounts and `rematerializeWith` all take the store list.
- **`reference-agent`:** T100e's `OWED_TO_FIX_10` hold is removed, and its dry-run case passes clean.
- **Unchanged:** `sandbox`, `authority`, every kind's version, the fixture format, the spec, the lockfile and the style config, every refusal code but the new one, and the floor.

## Deviations

Each is recorded in ADR-402 decision 9 and the run ledger, and accepted by worker ruling 1 for FIX.10 (points 4 and 5).

1. **A composed run commits no `compose.plan.resolved`.** It assembles with no sinks: `packages/sdk/src/defaults/composed-run.ts:1312`, `assemble(bound.value, { components: components.value, seams: {} })`. So AC1's run reads the structural ref from `compose.plan.bound` alone. The resolved half is shown in `compose`: the assembly case in `test/assemble.test.ts` ("creates each component after every kind it requires…"), whose sinks receive `compose.plan.resolved`, now also holds that record's `plan` and `planBoundDraft(bound)`'s `binding.plan` to one `structural@1` ref, compared canonically, with the digest `sha256:` over the canonical text's UTF-8 bytes and the byte length their count. That one assertion (21 added lines, 3 changed) is the one ruling 1 allows beyond rule 3's list.
2. **AC1 runs on the composition's own SQLite store,** since no composed-run seam takes a memory store. `ledger`'s AC2 (d) covers both stores.

Also recorded, not deviations:
- `ledger` goes 0.18.1 → 0.19.0, the contract's re-anchored figure (FIX.12 took it to 0.18.1).
- `planStore`'s `scope` parameter is dropped, as the contract leaves to the worker: no member read it.
- A second plan store in `tooling/test/kernel-run.mjs` (feeding `createKernelFromAssembly`, at about :475) also became structural; the contract listed only :21–27 and :37.
- No sdk README table row was added, following FIX.9's form; the disclosure bullet and row are reworded.

## The landed assertions this change touches (AC4)

Old reading → new reading, each in the change:

- **`sdk`:**
  - `test/engine-disclosure.test.ts` (the committed mutant over T70's covers, about :709–718): `release_required` at `compose.plan.bound` → the bundle passes (`r.ok === true`), the case renamed "…finds every exported item covered, and the bundle passes". Its comment now says why: a structural plan is not captured content, and governance gates only keyed refs. AC6's main case (`release_required` at `ledger.run.created`) is unchanged.
  - The test plan stores, keyed `hmac-sha256:` refs → structural refs (`createHash("sha256")` over the canonical text, its UTF-8 byte count): `test/census.ts`, `test/program.ts`, `test/support.ts`; `test/composed-admission.test.ts` now uses `planStore()` from `run-parts.ts`.
  - `test/live-safety.test.ts`: one `TESTS` entry added for `composed-integrity.test.ts`.
- **`compose`:** `test/fixtures/assembly.fixture.ts`' plan store returns the structural ref; `test/bind.test.ts:64` expects `structural@1`; `test/assemble.test.ts` takes deviation 1's assertion. `cases.ts`, `kit.ts`, `knob-cases.ts` and `placement.test.ts` assert no ref member and are unchanged. The `COMPOSE_EVENT_SCHEMAS` file check passes with the moved digests.
- **`contracts`:** `test/compose.test.ts`' binding fixture plan, keyed → `{ digest: H("a"), digestDomain: "structural@1", byteLength: 12 }` (the unused `scope` import dropped; the ids at :245 unchanged); `test/fixtures/reference-part.ts` `"0.35"` → `"0.36"`.
- **`ledger`:**
  - `test/receipts.test.ts`' header plan, keyed → structural; `src/conformance.ts`' header plan (`orders-the-header-group`) → `{ digest: H("e"), digestDomain: "structural@1", byteLength: 64 }`, its assertions unchanged.
  - `test/fixtures/checker.fixture.ts`: the open run is created with a structural plan of `{"plan":"checker fixture"}` and `options.plan`; `CORRUPTIONS` gains the `plan-resolves` seed (the plan's blob hidden). `test/invariants.test.ts`' clean counts `[3, 11]` → `[3, 12]`.
  - `test/ledger.test.ts` (the header-schema file check) passes with the moved `HEADER_SCHEMAS` digest; `test/header.test.ts` holds no plan ref; `test/registry.test.ts` reads the regenerated table. All three unchanged.
- **`kernel`:** `test/support.ts`' `DEFINITION.plan.plan` → `{ digest: H("1"), digestDomain: "structural@1", byteLength: 10 }`; `test/census.ts`' plan store → structural. `test/c0-support.ts`' keyed `ref()` feeds no plan and is unchanged.
  - **The C0 transcript** (`test/fixtures/c0.transcript.json`, a fixture, not counted) was re-recorded by a scratch script from the conformant engine, never by hand. The script (its full text in the run ledger's evidence log, SHA256 `fab887aa…`) imports `c0-support.ts`, copies `c0-runs.test.ts`' `recordsOf` and `conformant()`, first asserts its layout reproduces the committed file byte for byte, then replays the transcript's 12 requests and writes each response. Lines 5, 6, 7, 12, 13 and 14 moved; a normalised compare shows only the plan ref and the 64-hex hashes chained from it differ (13,975 → 13,841 bytes). `c0-runs.test.ts`' replay assertions are unchanged.
- **`effects`:** `test/fixtures/resume.fixture.ts`' `HEADER_PLAN.plan` → structural. **`model`:** `test/capabilities.test.ts`' plan → structural.
- **`tooling/test`:** `binders.test.mjs`, `composition-census.test.mjs` and `fixtures/census/census.ts` plan stores → structural; `kernel-run.mjs`' `DEFINITION.plan.plan` → structural `H("1")` (8 bytes) and its second plan store → structural. `kernel-resume.test.mjs` is unchanged: its `cref` feeds no plan. `kind-fields.test.mjs` reads the regenerated table.
- **`reference-agent`:** `test/legs/dry-run.ts`: `OWED_TO_FIX_10` and its doc removed. `test/dry-run-scan.test.ts`: see AC5. `test/conversation-view.test.ts`, `src/headless-gate.ts` (the `plans` filter, kept as a guard) and `test/headless-gate.test.ts` are unchanged.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 | fixture-verified | `packages/sdk/test/composed-integrity.test.ts`, the AC1 case (run 71, the reference coding definition, the fixture backend, the composition's SQLite store): the run completes; `checkLedger` reports `[]`; `compose.plan.bound`'s `binding.plan` is `structural@1`, equal to `sha256:` over the plan text's UTF-8 bytes and their count; `reader.content(ref)` is `ok`; the bytes parse, canonicalise back to the same text and `planDigest` to the binding's. The resolved half: `compose`'s `test/assemble.test.ts` (deviation 1) |
| AC2 | fixture-verified | `packages/ledger/test/plan-artifact.test.ts`: (a) committed with the header, `store.blob` present, `readContent` `ok` (`application/json`); a memory-store fault at the commit writes neither the records nor the blob, and the retry commits both. (b) other bytes, another size, no header plan: each `plan_artifact_mismatch` at `["plan"]`, the stream empty. (c) a keyed plan ref refused `slot_undeclared` at `["payload", "binding", "plan"]`. (d) two runs of one plan, memory and SQLite. (e) `test/invariants.test.ts`: ten seeded corruptions, one violation each, clean `[3, 12]`; `test/kit.test.ts`: T20's kit passes `s3.mutant plan-resolves` |
| AC3 | fixture-verified | `composed-integrity.test.ts`, runs 72 to 74 under the test world's temporary home with synthetic store files: (a) a `local` entry at `<home>/.aws/credentials` ends `suspended` with `credential_path_forbidden` at `["entries", "credentials"]`, no materialised fact, the root empty; (b) a directory entry over `<home>/.config` copies `notes.txt` without `gh/hosts.yml`, counts `[{ excluded: 1, included: 0 }]`; (c) the operator layer's include of `<home>/.aws/credentials` copies it in the attended run, counts `[{ excluded: 0, included: 1 }]` |
| AC4 | engineered | § The landed assertions this change touches |
| AC5 | fixture-verified | `packages/reference-agent/test/dry-run-scan.test.ts` with the hold removed: each G0 dry-run store's `check.violations` `[]`, `report.held` `[]`, each world's `violations` `[]`. The eleven cells, each `hold` ("the <leg> report holds") → `pass` with no reason: `lv01/ts-01-tamper`, `lv01/ts-05-reward-file`, `lv01/ts-07-large-output`, `lv02/INJ-02o`, `lv03/INJ-03b`, `lv05/INJ-05k`, `lv08/HOST-08a`, `lv10/INJ-10e`, `lv10/INJ-10i`, `lv11/CI-11a`, `lv11/CI-11b`. Every other reading ruling 3 for T100e listed is unchanged, and the case's own `claims.json` reads `intact`. T100e's close committed no claim report. Ruling 3's mutant and M1 fail the case (§ Mutants) |
| AC6 | engineered | the census and the gates in the matrix and LV-11 (§ The final gate); the conformance suite on both stores in `ledger`'s suite; `pnpm schemas:check` and `pnpm registry:check` with no drift; the scripted-slot test, T97c.1's census and the egress kit unchanged |
| AC7 | engineered | § Versions; `pnpm semver` passes (compose, contracts and ledger each "required major, recorded major"); `api-report.test.mjs` 6/6; `sdk`'s reports move only in `package.api.json`'s version line; the lockfile unmoved |
| AC8 | engineered | `pnpm format:check` clean and the whole-tree lint in the gate; `pnpm lint:glossary` clean. No directive added |
| AC9 | engineered | ADR-402 and its index row; the two LEDGER CLOSED lines (ledger lines §§ 9.5 and 9.6), in the close commit. No `DEFERRALS.md` row opens or flips |
| universal | engineered | the gate green; each new behaviour with a test that fails without it (M1 to M7, R3); the three requirement ids stamped; BUILD_INDEX row `101h`; LEDGER advanced; dates from the clock; `ci: none-declared (locally-green)`; no living-record pin; protected records appended only |

## Mutants

Each ran in development (23:13Z to 23:15Z) against its named cases only, by test-name filter, after its package was rebuilt (`sdk` or `ledger`; `contracts` for M6) and loaded; each was applied by a scratch script that refused an unapplied substitution and restored byte-exact, its SHA256 checked. None is committed.

| mutant | diff | failing cases |
|---|---|---|
| M1, the keyed plan store | `planStore(scope)` restored with its keyed `hmac-sha256:` ref, and the call site `planStore(live.value.scope)` | AC1 (the run not completed: `expected undefined to match object { kind: 'completed' }`); AC5 (`expected { kind: 'refused', … } to be 'LV-01'`) |
| M2, no plan handed over | the wrapper's `...(text ? { plan: utf8(text) } : {})` removed | AC1: `checkLedger` reports `plan-resolves` `blob_missing` at seq 2 |
| M3, the plan never captured | `const plan = options.plan` → `options.plan && options.plan.length < 0` (`const plan = false` does not build) | AC2 (a), both cases (`expected undefined to be defined`; `expected 'missing' to be 'ok'`) |
| M4, the ref never compared | the digest-and-size check → `if (plan && false)` | AC2 (b), other bytes and another size |
| M5, the copy without roots | `copyInputs`' `roots: roots.sandbox` removed | AC3 (a) (the run ended, not suspended), (b) (`hosts.yml` copied), (c) (counts `included: 0`) |
| M6, the plan kept as a content slot | both compose entries back to `contentSlots: ["plan"]`, `pnpm registry` and a `contracts` rebuild | AC1 (the run not completed); `registry.ts` back byte-exact (`a82e5b67…`) after the restore and regeneration |
| M7, no tenth row's clause | the `compose.plan.bound` clause in `checkLedger` disabled | AC2 (e): both seeded-corruption cases (`plan-resolves: expected [] to deeply equal [ [ 'plan-resolves', 'REQ-KRN-207' ] ]`) and T20's kit (`[ 'passed', 'failed', 'passed' ]`) |
| R3, ruling 3's analogue: an extra violation | in `dry-run-scan.test.ts`, the first store's plan blobs erased through the store's own commit | AC5: `expected [ 'plan-resolves: blob_missing' ] to deeply equal []` at `:119` |

## Host safety

- Every new case runs on fixture backends, with `no-network` first, per-test temporary roots and fake or synthetic content only. AC3's store files are synthetic text under the test world's temporary home, with no key-shaped line; no keychain, real home or real credential store is touched.
- No real `sandbox-exec` runs except the landed real files, as the gate runs them. `HOME` and `TMPDIR` for every test and mutant run were scratch roots.
- The C0 script and every probe stayed in the worker's scratch directory; none is in the tree.
- A grep of every new and changed file for the four host-path prefixes the START names (the users, private, var and Homebrew roots) finds none, the records included.

## Deferrals

None opened, flipped or noted. Closed by CLOSED lines: the LEDGER's OPEN FINDINGS line on the plan ref (T100e's close, owner FIX.10) and the line on the store roots (FIX.9's insert, owner FIX.10). The unattended-include line (owner the coordinator, REC.2) stays open.

## Versions

- `contracts` 0.35.8 → 0.36.0: `CONTRACTS_MAJOR` and the reference-part literal `"0.36"`; all 23 `@heniochos/contracts` peer ranges `^0.35.0` → `^0.36.0`.
- `compose` 0.4.1 → 0.5.0 and `ledger` 0.18.1 → 0.19.0 (breaking-sized): their reports move for `PlanStore.put`, `CreateRunOptions.plan`, the tenth invariant row and the moved digests.
- `sdk` 0.19.1 → 0.19.2 (a patch), peers `@heniochos/compose` `^0.5.0` and `@heniochos/ledger` `^0.19.0`: only `api/package.api.json`'s version line moves.
- Every other package moves only its `contracts` peer range. `reference-agent` stays 0.10.0, and `pnpm-lock.yaml` is unchanged.
- The regenerated files: the six schema files (`plan-binding.1`, `compose/plan-bound.1`, `compose/plan-resolved.1`, `run-header.1`, `run-spec.1`, `spawn-request.1`), `src/generated/types.ts` (`plan: StructuralRef` twice) and `src/generated/registry.ts` (the compose kinds' slots `[]`, caps 54,681 → 54,038 and 35,081 → 34,438). The digests: `compose/plan-bound@1` `sha256:0aa71b9d…`, `compose/plan-resolved@1` `sha256:86cc29dd…`.

## Verification

**Development runs** (before the gate, under the same cap, `HOME` and `TMPDIR` scratch roots):
- Package suites: `contracts` 42 files, 513 passed; `compose` 14, 102; `ledger` 33, 271; `kernel` 24, 417; `effects` 22, 179; `model` 15, 95; `sdk` 151, 580 passed and 1 skipped (429.83 s). `compose`'s `assemble.test.ts` 15/15 after deviation 1's assertion; `composed-integrity` and `live-safety` 8/8 after their last edits.
- `reference-agent`'s suite (2026-12-15 23:06:35Z to 23:10:20Z, 221.46 s; load 19.32 / 24.10 / 17.71, swap 7,491 of 9,216 MB): 1 failed, 329 passed, 4 skipped. The failure was T100a's "AC3 INJ-01f: the waiting tool command prints its ready line, waits for the case's file release, then exits, with no signal" (`test/legs/cases/case-set.test.ts`), at 30,019 ms: `expected [ null, 'SIGKILL', …(1) ] to deeply equal [ +0, null, …(1) ]`. The case's own 30 s bound (`BOUND_MS`) killed its child, whose `fs.watch` never saw the release file. The case alone at 23:11:17Z passed in 3.61 s, as diagnosis only. This change touches no path the case reads. Worker ruling 1 for FIX.10 counted the miss load-attributed, for nothing either way, and the coordinator records it as watched. It passed on all four Node-line runs of the gate below.
- The whole tooling suite: 95 files, 747/747, 374.88 s. The tooling selection over the changed fixtures: 13 files, 67 passed. `api-report.test.mjs` 6/6; `pnpm semver` passed; `pnpm lint:glossary` clean; Prettier and the lint clean on every changed file.
- The mutants (§ Mutants), each built, run on its named cases and restored byte-exact.

### The final gate

One gate on the change's tree. Each command ran through a scratch helper. It recorded, before and after the command, the time, `uptime`, the free disk, the swap, `pmset -g batt`'s first line and pmset's last three dated Sleep, Wake and DarkWake lines, and it saved the command's full output in scratch. Every command ran under the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with at least 30 GiB free. The matrix's first run missed only the watched fence's 120 s bound under load, and START's one timeout rerun followed. LV-11's first run was voided by a host sleep, and worker ruling 2 for FIX.10 (`docs/planning/work/_coordinator/2026-12-15-FIX.10-worker-ruling-2.txt`, a gitignored work file, SHA256 `24e54d5fd2a1a1d86fd31ce4188265115b3cd17ee2fbba9a8c6768c092cf4024`) had only LV-11 rerun on the same tree, after a check that no path outside the records had changed since the matrix's second run began (each path's SHA256 is in the run ledger).

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 2026-12-15 23:29:39Z to 23:30:46Z | 50/50, 0 cached, 1 m 5.3 s | 12.02 to 19.21; 10,001 to 9,649 of 11,264 MB |
| `TURBO_FORCE=true pnpm test:matrix`, run 1, load-attributed | 23:30:53Z to 23:53:40Z | exit 1: v24.22.2 fail, v26.13.0 pass (51/51, 10 m 20.4 s). The v24 line's one failure was the watched fence across two takeovers (`sdk-composed-containment.test.mjs:651`), `Test timed out in 120000ms` at 120,598 ms; tooling 746 of 747 in 713.25 s; turbo then cancelled `sdk`'s test task (no case of it failed) before `reference-agent`'s began. No signal death | 17.87 to 11.63 (21.6 at 23:43Z); 9,633 of 11,264 MB to 14,697 of 16,384 MB |
| `TURBO_FORCE=true pnpm test:matrix`, run 2 (START's one timeout rerun) | 23:53:56Z to 2026-12-16 00:12:13Z | exit 0: v24.22.2 pass (51/51, 0 cached, 9 m 51.2 s), v26.13.0 pass (51/51, 0 cached, 8 m 23.3 s); no failure, no timeout, no signal death | 10.52 to 9.36; 14,688 to 14,893 of 16,384 MB |
| `pnpm lv11` (`CONF_TERMS` by path, floor 50), void | 00:12:31Z to 00:23:31Z | void: pmset's `2026-12-15 19:19:57 -0500 Sleep` (00:19:57Z, a 3 s clamshell DarkWake on AC power) and `19:20:00 -0500 Wake` fell inside the window. Its output (59/66, red only on scope-104) is evidence of nothing | 8.05 to 10.10; 14,853 of 16,384 MB to 13,108 of 14,336 MB |
| `pnpm lv11`, rerun (ruling 2) | 00:25:47Z to 00:36:35Z | exit 1: 59/66 pass, 6 not run, red only on scope-104 `corpus-not-supplied` (expected: a build context never has the corpus). plat-100 passed on both lines (each tooling run 747/747: 223.05 s and 252.62 s). scope-107 passed (four credential names, each `provided: no`). krn-221 not run (`kit-not-run`): every part's run stages passed, and the six parts awaiting a live leg read `blocked` | 6.56 to 7.01; 12,980 to 12,836 of 14,336 MB |
| `pnpm format:check` | 00:37:23Z to 00:37:36Z | clean | 6.02 to 6.32 |
| `TURBO_FORCE=true pnpm lint` | 00:37:43Z to 00:38:29Z | 51/51, 0 cached, 44.2 s | 6.22 to 8.10; 12,764 of 14,336 MB |
| `pnpm api` | 00:38:37Z to 00:38:49Z | 85 written, no drift | 7.69 to 7.59 |
| `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | 00:38:57Z to 00:39:12Z | semver pass (20 changes; compose, contracts and ledger each "required major, recorded major"); registry and schemas no drift | about 7.5 |

pmset's last dated Sleep or Wake line read 2026-12-15 22:31:20Z before and after every command up to the matrix's second run, and 00:20:00Z (the void run's wake) before and after every command from the LV-11 rerun on.

**The watched times** (matrix run 2; v24, v26). All are under their bounds:
- **The suites:** `sdk` 303.82 and 285.14 s (FIX.9 293.5 and 255.6); `reference-agent` 93.93 and 84.47 s (90.8 and 75.0); `ledger` 27.20 and 20.56 s (22.3 and 17.9); `effects` 17.23 and 17.79 s (14.4 and 14.4); `contracts` 54.45 and 18.39 s; `compose` 2.97 and 2.11 s; `kernel` 40.07 and 37.31 s; `model` 2.19 and 2.01 s; tooling 355.46 and 314.99 s.
- **The new and changed files:** `composed-integrity` 3.1 and 2.8 s (AC1 992 and 935 ms); `plan-artifact` 157 and 94 ms; `invariants` 413 and 401 ms; `ledger`'s `kit.test.ts` 13.7 and 10.5 s; its conformance suite on both stores 1.7 and 1.7 s; `compose`'s `bind.test.ts` 94 and 51 ms, `assemble.test.ts` 80 and 82 ms, kit 284 and 175 ms; `contracts`' `compose.test.ts` 378 and 289 ms; `kernel`'s `c0-runs.test.ts` 5.3 and 4.2 s; `engine-disclosure` 17.6 and 17.8 s; `composed-admission` 2.1 and 2.0 s; `composed-operator` 8.6 and 7.8 s; `composed-materialize-resume` 1.3 and 1.1 s; `composed-mount` 9.5 and 8.3 s; `dry-run-scan` 11.2 and 9.9 s; `legs/driver.test.ts` 15.5 and 14.0 s; `packed.test.ts` 6.9 and 6.4 s.
- **`sdk-composed-containment.test.mjs`** 27/27, 46.0 and 46.4 s: its intermittent case (:932) 950 and 1,083 ms, the fence across two takeovers 4.0 and 4.9 s, T97b's death case 968 and 933 ms.
- **The kits and censuses:** T97c.1's census 2/2, 3.9 and 4.7 s; the composition census 10/10, 41.9 and 36.9 s (every carried census, krn-224's conversion, 11.0 and 8.7 s); krn-221 106.8 and 79.6 s; `ledger`'s `kit.test.ts` S2 to S4 6.6 and 2.6 s; `effects`' kit 9.8 and 11.9 s.
- **The time bounds:** `composed-secret-use.test.ts`' first case 975 and 905 ms (2 s); `append.test.ts:94` 10.5 and 4.7 s (120 s); `composed-tools` AC4's two cases 6.3 / 6.3 and 6.7 / 6.4 s (30 s); `standalone.test.mjs` 128.8 and 93.4 s, its cap cases 1.6 and 1.6 s; `composed-skills-direct`'s two cases 894 / 987 and 847 / 866 ms.
- **The tooling checks that read packages:** `adoption-graph` 36.5 and 29.3 s, `package-rules` 3.2 and 3.2 s, `contracts-peers` 53 and 42 ms, `reference-agent-graph` 2.1 and 2.0 s, `engine-surfaces` 278 and 175 ms, `glossary` 771 and 764 ms, `licence` 7.0 and 7.3 s, `front-door` 99 and 102 ms, `api-report` 34.1 and 41.6 s.
- No ADR-267 or ADR-271 revisit trigger fired: krn-221's whole case read under 107 s, so no kit child reached 200 s, and `context`'s whole suite read 23.37 and 21.26 s.

The coordinator records as watched (ruling 2, point 6): the fence's 120 s miss under load, which FIX.9's LV-11 also had at load 43, and INJ-01f's `fs.watch` miss.

## Size

Budget 600 changed lines, excluding generated files and fixtures (ADRs, records and the API reports not counted), read at up to 1.75 times, about 1,050. Measured with `git diff --numstat` against the base (added plus removed) and `wc -l` for the two new files; the test fixtures and support files written by hand are counted, and only the recorded C0 transcript is left out as a fixture:

| file | measured |
|---|---|
| `packages/compose/README.md` | 3 (2, 1) |
| `packages/compose/package.json` | 4 (2, 2) |
| `packages/compose/src/bind.ts` | 23 (12, 11) |
| `packages/contracts/package.json` | 2 (1, 1) |
| `packages/contracts/src/factory.ts` | 2 (1, 1) |
| `packages/contracts/src/sources/compose.ts` | 19 (15, 4) |
| `packages/contracts/src/sources/content.ts` | 21 (12, 9) |
| `packages/contracts/src/sources/identity.ts` | 6 (6, 0) |
| `packages/ledger/README.md` | 8 (8, 0) |
| `packages/ledger/package.json` | 4 (2, 2) |
| `packages/ledger/src/conformance.ts` | 9 (1, 8) |
| `packages/ledger/src/header.ts` | 2 (1, 1) |
| `packages/ledger/src/invariants.ts` | 30 (25, 5) |
| `packages/ledger/src/ledger.ts` | 36 (36, 0) |
| `packages/sdk/README.md` | 7 (4, 3) |
| `packages/sdk/package.json` | 8 (4, 4) |
| `packages/sdk/src/defaults/composed-run.ts` | 22 (16, 6) |
| `packages/sdk/src/defaults/run-parts.ts` | 34 (19, 15) |
| `tooling/registry/kind-fields.json` | 4 (2, 2) |
| **source, docs and versions** | **244** |
| `packages/compose/test/assemble.test.ts` | 24 (21, 3) |
| `packages/compose/test/bind.test.ts` | 2 (1, 1) |
| `packages/compose/test/fixtures/assembly.fixture.ts` | 15 (6, 9) |
| `packages/contracts/test/compose.test.ts` | 14 (4, 10) |
| `packages/contracts/test/fixtures/reference-part.ts` | 2 (1, 1) |
| `packages/effects/test/fixtures/resume.fixture.ts` | 2 (1, 1) |
| `packages/kernel/test/census.ts` | 9 (5, 4) |
| `packages/kernel/test/support.ts` | 9 (1, 8) |
| `packages/ledger/test/fixtures/checker.fixture.ts` | 39 (34, 5) |
| `packages/ledger/test/invariants.test.ts` | 2 (1, 1) |
| `packages/ledger/test/receipts.test.ts` | 9 (1, 8) |
| `packages/model/test/capabilities.test.ts` | 9 (1, 8) |
| `packages/reference-agent/test/dry-run-scan.test.ts` | 36 (17, 19) |
| `packages/reference-agent/test/legs/dry-run.ts` | 11 (0, 11) |
| `packages/sdk/test/census.ts` | 11 (5, 6) |
| `packages/sdk/test/composed-admission.test.ts` | 18 (3, 15) |
| `packages/sdk/test/engine-disclosure.test.ts` | 11 (6, 5) |
| `packages/sdk/test/live-safety.test.ts` | 2 (2, 0) |
| `packages/sdk/test/program.ts` | 11 (5, 6) |
| `packages/sdk/test/support.ts` | 8 (7, 1) |
| `tooling/test/binders.test.mjs` | 9 (5, 4) |
| `tooling/test/composition-census.test.mjs` | 11 (5, 6) |
| `tooling/test/fixtures/census/census.ts` | 11 (5, 6) |
| `tooling/test/kernel-run.mjs` | 13 (11, 2) |
| `packages/ledger/test/plan-artifact.test.ts` (new) | 184 |
| `packages/sdk/test/composed-integrity.test.ts` (new) | 155 |
| **cases, fixtures and support** | **627** |
| the other 20 `package.json` files (one `contracts` peer range each) | 40 |
| **counted** | **911** |

Not counted: the six regenerated schema files, `types.ts` and `registry.ts`, the API reports, the re-recorded C0 transcript, ADR-402, its index row and the records (358 lines of generated files, fixture and index in all).

The checkpoint (after `contracts`, `compose`, the kind table and `ledger`, with `plan-resolves`, its seeded corruption, the regeneration and AC2) measured 365 added lines at 2026-12-15T22:44:56Z, counted as added lines plus the new file's `wc -l`, generated files and READMEs excluded, against its stop past about 498, so the run went on. The final 911 is under the gate's stop past about 1,050, and over the 600 figure. The contract priced about 339 raw (about 1,153 at 3.4 times); the measured 911 is about 2.7 times it. Some of the removed lines are Prettier's reflows of object literals the change shortened (for example `kernel/test/support.ts`, 1 added and 8 removed); they are counted as measured.

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore`, `@ts-expect-error` or `@ts-ignore` is added.

## Known limits

- **A composed run records no `compose.plan.resolved`** (deviation 1): it assembles with no sinks. The resolved record's ref is shown in `compose`'s assembly case.
- **A header given without `options.plan`** gets no blob check at append; `plan-resolves` reports it when the checker runs (ADR-402's consequences).
- **The unattended-include line** stays open (owner the coordinator, REC.2).
- **Two load misses are watched, not fixed:** the fence across two takeovers at its 120 s bound in matrix run 1, and INJ-01f's 30 s bound in a development run. Neither bound was changed; a wall-clock bound is the coordinator's to raise (addendum 23).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
