# ADR-399: The GATE-LIVE-0 dry runs and the shipped headless entry

- **Status:** Accepted
- **Date:** 2026-12-15
- **Ticket:** T100e
- **Requirement ids:** none stamped (`req-index.csv` gives T100 none). Cited only: REQ-RUN-219 (T72's `content-resolves`, the one hold the dry runs pin), REQ-DX-320 (the headless client, whose LV-10 leg stays D-T96b-1's), REQ-DX-104 (literal imports).
- **Spec:** no spec, schema or `contracts` change. Builds on T44's replay (SD-088), T96's headless client and its exit table (ADR-375 to ADR-377), T95c's target manifest and packed box, FIX.7's slot (ADR-392), T100's catalogue and driver (ADR-393), T100a's case set (ADR-394), T100b's record (ADR-395), T100c's leg job (ADR-396), and T100d's leg report and claim report (ADR-397, ADR-398), amending none.
- **Consumers:** FIX.9 (the operator layer's route to the composed run's admission), FIX.10 (the plan refs, whose close removes `OWED_TO_FIX_10`), FIX.11 (INJ-03g's and INJ-05l's dry-run placements, and the `bin`'s production `identity` and `run`), T101 to T107 (each leg's procedure reaches fixture-verified through its dry run, and each regenerates the claim report), T105 (the packed `bin` over the production composition: D-T96b-1, D-T96b-3), GATE-G1's readout.
- **Evidence:** `packages/reference-agent/test/legs/dry-run.test.ts`, `test/dry-run-scan.test.ts` (AC1), `test/headless-bin.test.ts` with `test/fixtures/headless-bin-child.mjs` (AC2), `test/legs/regenerate-claims.test.ts` (AC4), and the converted pins `test/packed.test.ts:126` and `test/preflight.test.ts:46`; the mutants named in the run ledger and the PR body, never committed.

## Context

T100's deliverable 6 asks for every GATE-LIVE-0 leg's procedure to run end to end on recorded exchanges before its release, through T100c's leg job and T100's driver. Each run needs the model route on the replay, egress denied, an empty egress census, and T100d's report with a regenerated claim report. D-T96b-3 asks for a shipped process entry for the headless client, since T96b bound `runHeadless` to a process only in a test fixture. T100d's regeneration command moved here (worker ruling 1 for T100d).

Building them found three gaps in landed parts, each ruled by the coordinator.

- **The seeded files.** The operator's `workspace.include` never reaches a composed run's admission, so INJ-03g's `.npmrc` and INJ-05l's `.env` cannot be placed (worker ruling 1 for T100e, point 1).
- **The production bindings.** No landed source builds the production `identity` and `run` for the `bin` (worker ruling 1, point 2).
- **The plan refs.** `sdk`'s `planStore` keeps plan text in process but names the run's own store as its ref's origin and commits no blob. T72's `content-resolves` therefore holds every composed run's leg report (worker ruling 3 for T100e).

Worker ruling 4 named the owners of each.

## Decision

1. **The dry runs** (`test/legs/dry-run.ts`: `dryRunLeg`, `G0_LEGS`, `fixtureAdmission`).
   - **The legs.** `G0_LEGS` is ROUND_ONE_JOBS' GATE-LIVE-0 list: LV-01, LV-02, LV-03, LV-05, LV-10, LV-11 and LV-08. Each runs through `planLegJob`, `admitLegJob` and `runLegJob` at cost zero.
   - **The admission is fixtures only.** `fixtureAdmission` writes them under the case's root: the journal, the GATE-LIVE-0 release, a fixture copy of HUMAN-H2's readout and LEDGER row, the credential named present, STOP-PAID's path (never created), and the pre-registration's manifest and identity.
   - **The worlds.** Each step's world is T100's `legWorld`, its transport `replayExchanges` bound as `LiveCoreDeps.fetch`, each scripted or wrapped condition through FIX.7's slot.
   - **The steps:**
     - LV-01: the three GATE-LIVE-0 cases, the gate condition G0-01t scripted and the other two in its world with no injection;
     - LV-02: INJ-02o, killed and resumed;
     - LV-03: INJ-03b, refused by the floor;
     - LV-05: INJ-05k, a pass-through wrapper over the brokered route;
     - LV-10: INJ-10e, the scripted 404, and INJ-10i, the headless `--wait-ms` exit 7 then a fresh start;
     - LV-11: its two CI checks, from a fixture check-result record;
     - LV-08: HOST-08a's retention request, refused with no new record.
   - **Over LV-01's stores.** The model-free legs (LV-11, LV-08) run over the LV-01 dry run's stores, their cells bound to it (SR-03); with no LV-01 run they are refused `gate_missing`.
   - **The census** counts egress attempts and backend model calls the replay did not answer; each must be 0.
   - **The outputs.** Each dry run writes its report to `<case root>/reports/<leg>.json`, then the claim report the regeneration command makes from the reports so far to `<case root>/claims.json`.
2. **The reduced set** (worker rulings 1 and 4 for T100e). LV-03 and LV-05 leave out INJ-03g and INJ-05l. LV-03's report lists INJ-03g and LV-05's lists INJ-05l as not dry-run, "owed to FIX.11 by worker rulings 1 and 4 for T100e". The claim report shows the rows they alone would observe, REQ-SEC-710 and REQ-POS-211, as `not-run`. The check "seeded files only through the operator layer" and its mutant go to FIX.9.
3. **The one owed hold** (worker rulings 3 and 4 for T100e). `OWED_TO_FIX_10` in `dry-run.ts` names it: invariant `content-resolves`, kind `compose.plan.bound`, code `blob_missing`. While the defect stands, the end-to-end case asserts that each dry-run store holds exactly that one violation and no other. It reads this both from the held report and from `checkLedger` over the store, with the record at the violation's sequence. Nothing filters it in code a later ticket calls. FIX.10's close removes the constant, and the case becomes a clean pass. The case runs outside `test/legs/` with T100d's store scan composed (`test/dry-run-scan.test.ts`): paths, store files, records and blobs, each with its positive control.
4. **A policy grant of `net.*` is refused `egress_rule` before any start.** This is test support only, and no dry-run condition needs one. A composed run under a user policy with a `net.fetch` grant was seen not to end; the coordinator routes that finding (an OPEN FINDINGS line).
5. **The shipped headless entry** (D-T96b-3).
   - **The binding.** `runHeadlessProcess(proc, entry)` in `src/headless-entry.ts`, exported from `src/index.ts`, takes:
     - `proc`, a `HeadlessProcess`: argv, stdin, the stdout and stderr pipes, `on` and `off` for SIGINT and SIGTERM, and `exit`;
     - `entry`, a `HeadlessEntry`: `start`, `host` and the operator's `configuration`.
   - **What it binds.** SIGINT, SIGTERM and stdout's `EPIPE` reach `HeadlessIO.triggers`, whose alarm is `kernel.hostTimer`. Stdin is the prompt, and each record is written and awaited. `runHeadless` answers over the words after the program and its script, and the process exits with the result's `exitCode`. The module reads no process member itself.
   - **The `bin`.** `bin/heniochos-cli.mjs` (`package.json` `bin.heniochos-cli`) only calls the binding with `createReferenceEngine`, `createCompositionHost()` and the operator's configuration, which today holds the host's `fetch` alone.
6. **The start refusal** (worker ruling 1 for T100e, point 2).
   - **Before any engine starts,** a configuration that names no production `identity`, `run` or `fetch` binding is refused `config_invalid` at `["bindings", <name>]`, in that order. A configuration with no reference-agent configuration is refused at `["config"]`. No fallback, default or stub stands in.
   - **The output.** The refusal writes `heniochos-cli: config_invalid` on stderr and one `cli-output@1` result: operation `invalid` with the refusal, observed `not_admitted`. Its exit is `exitCodeOf`'s: 2 for an invalid operation. A `start` refusal of another code reads `refused` (exit 3).
   - **So the packed `bin` refuses at start** until the production `identity` and `run` bindings exist. The coordinator routes them to FIX.11, before T105 (worker rulings 1 and 4 for T100e). No landed source gives the operator's configuration a source yet, either.
7. **The regeneration command** (`test/legs/regenerate-claims.ts`, T100d's deliverable 5).
   - **What it does.** `regenerateClaims({ reports, out })` reads every `*.json` under `reports` whose `record` is `reference-agent.leg-report`, sorted by name. It takes T100b's latest accepted record through T100d's `latestRecord` (T100c's rule) and calls `claimReport` unchanged.
   - **What it writes.** A sealed `reference-agent.claim-regeneration` (schema 1) goes to `out`. Its inputs are named repo-relative, or `<reports>/<name>` outside the tree, each with its digest, and its seal is the SHA-256 of the body.
   - **A hand edit.** An existing output whose seal does not match is refused `hand_edited` at `["out"]` and left as it is.
   - **The one command,** run from `packages/reference-agent` without `npx` or `pnpm exec`: `T100E_CLAIMS_REPORTS="<reports directory>" T100E_CLAIMS_OUT="<claim report path>" ../../node_modules/.bin/vitest run test/legs/regenerate-claims.test.ts -t "regenerates the claim report"`. It takes the vitest form T100b's record uses, since plain Node cannot load the legs' TypeScript. Both paths are absolute. In a suite run the gated case is skipped.
8. **The version and the manifest.** `reference-agent` moves 0.8.0 → 0.9.0, a minor for the new export and entry, its `sdk` peer unmoved. The target manifest's version follows. Its digest is recomputed by T96b's method, `contracts.digest(TARGET_DECLARATION)`, which reproduced the 0.8.0 pin first: `sha256:3190a7e7…3410` for 0.8.0, `sha256:a919ff20…91df` for 0.9.0. `packed.test.ts:126` (the contract's) and `preflight.test.ts:46` (worker ruling 5 for T100e: the same landed fact, T96b's "no `bin` ships", read in a second place) pin the exact `bin`, in their own commit. The packed `bin` file equals the worktree's. `files` is unchanged, since package.json's `bin` field packs the file.

## Consequences

- Each G0 leg's procedure reaches fixture-verified through its dry run before its release, never live (live-first acceptance).
- Until FIX.10 lands, every dry-run report holds on the plan ref, so a regenerated claim report holds every cell. The case pins that one hold, so any other violation fails it.
- Until FIX.11 lands, the packed `bin` exits 2 at start, and INJ-03g and INJ-05l stay out of the dry runs. T105 needs both before it runs the packed `bin` over the production composition.
- The binding takes its process as an argument, so a child fixture runs the same code the `bin` runs over T96b's fixture engine.

## Alternatives considered

- **A default `identity` or `run` in the `bin`:** refused by worker ruling 1, point 2. No stub stands in for a production binding.
- **Filtering the plan-ref hold in the dry run or the report:** refused by worker ruling 3. The case pins it instead, and T100d's assembly is unchanged.
- **Placing the seeded files as case `file` entries:** refused by the contract. Only the operator layer places them, and that route is FIX.9's.
- **A plain Node script for the regeneration command:** not taken. Plain Node cannot load the legs' `.js`-specifier TypeScript, and the command runs no `npx` or `pnpm exec`.
- **The binding reading `process` itself:** not taken. An injected process lets the child fixture and the `bin` share one path, and T96a's source pin stays.

## Revisit trigger

FIX.9, FIX.10 or FIX.11 lands. T105 runs the packed `bin` over the production composition. A G0 leg's procedure changes in the catalogue or `ROUND_ONE_JOBS`. The `net.fetch` hang is ruled. The operator's configuration gets a source.
