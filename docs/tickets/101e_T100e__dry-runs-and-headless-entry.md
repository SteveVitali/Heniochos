# T100e — Recorded-stream dry runs and the shipped headless entry

- **Sequence:** 101e of 148 (the last of T100's five run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T100d, with the tickets that landed what it builds on: T44 (recorded-exchange replay, SD-088), T96, T96a and T96b (the headless client: ADR-375, ADR-376, ADR-377; D-T96b-3), T96c (the presentation gate and byte scan, ADR-378), T95c (the packed box and its denial), T94b, T94c, T94d and T94i (the composition and eval path), FIX.6 (ADR-391), FIX.7 (chain row 100e, after FIX.6; ADR-392 expected), its slots confirmed at its close, and T100 to T100d (ADR-393 to ADR-398)
- **Run:** `implement-spec spec=docs/tickets/101e_T100e__dry-runs-and-headless-entry.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures (the coordinator's drafter START for the T100 split; read at up to 1.75 times its figure, about 1,662, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build T100's deliverable 6 and A1:
- **the dry runs:** every GATE-LIVE-0 leg's procedure runs end to end against T44's recorded-exchange fixtures and synthetic streams, with the model route pointed at the replay, egress denied and an empty egress census. Each produces a complete fixture report through T100d, so that each leg ticket reaches fixture-verified before its release and no harness bug spends the single re-run (gap MAP-LEGS 4);
- **the shipped headless entry** that D-T96b-3 owes: a process entry for the reference agent's headless client, whose signals, pipe and wait exits are INJ-10i's seam. This ticket meets D-T96b-3 in part. The row stays OPEN until T105 runs the packed `bin` over the production composition, beside D-T96b-1 (ruling 2 for T100, point 13).

This part lands last and flips D-T100-1. HUMAN-H2 (row 102) follows it, and T101 waits on it.

- **Before this ticket in the chain:** T100d (101d), evidence and the claim report (ADR-397, ADR-398, confirmed at its close, b34ebeee; see the re-anchor below); T100c's leg job and its corrected `ROUND_ONE_JOBS`; T100b's manifest and record; T100a's cases; T100's driver over FIX.7's named slots.
- **This contract's base:** ruling 1 for T100, the D6 row, and the drafter START's ruling 7 (offline only); the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`), points 2, 6, 7, 12, 13 and 14.
- **Its insert:** by ruling 2's point 15, this part is re-anchored and inserted on its own at T100d's close, directly after row 101d and before HUMAN-H2, and its insert sets `nextTicket` to it.
- **Re-anchored at T100d's close** (b34ebeee, by the coordinator at this insert):
  - **T100d's report and claim report,** confirmed:
    - `packages/reference-agent/test/legs/evidence.ts`: `assembleLegReport` (:151), `bindHostCell` (:114), `LegReport` (:73), `LegInput` (:59), `DESIGNED` (:22) and `SCRIPTED` (:20, the scripted adapter's identity);
    - `legs/claim-report.ts`: `claimReport` (:169), `ClaimInput` (:109), `latestRecord` (:120), `CLAIM_STATUSES` (:35), `EXIT_ROWS` (:44) and `FINDINGS` (:58);
    - `test/byte-scan.ts`: `scanStore` (:155), with its cases in `test/byte-scan.test.ts`.
  - **The byte scan stays outside `test/legs/`** (worker ruling 1 for T100d, point 3).
    - `legs/public-import.test.ts` checks every file under `test/legs/`, tests included, and its `SUPPORT` list does not name `../byte-scan.js`. It stays unchanged.
    - The leg report takes a byte-scan result as an input of its own structural type.
    - A dry run that attaches a store scan composes it in a case under `test/` outside `test/legs/`, as `test/byte-scan.test.ts` does.
  - **The regeneration command is this ticket's** (deliverable 4 and AC4 below). Worker ruling 1 for T100d (`docs/planning/work/_coordinator/2026-12-15-T100d-worker-ruling-1.txt`, SHA256 `9e0762f2b44a9f0b71557d0ca144d7009712b7ac35bdd4776ac5b0ff319e5092`) moved T100d's deliverable 5 and AC3 here. T100d's notes on T101 to T107 and GATE-G1 take a correcting note at this insert.
  - **The spine at GATE-LIVE-0.** While the 2026-12-14 injection-seam finding stands, at most 114 of §3.4.2's 118 spine rows can be claimed at GATE-LIVE-0 (the LEDGER's 2026-12-15 OPEN FINDINGS line; ADR-398). REQ-OBS-308, REQ-OBS-314, REQ-SEC-105 and REQ-SEC-712 hold. A dry run's regenerated claim report shows the same.
  - **FIX.7's slot, as its close confirmed it** (ADR-392):
    - `ModelRouteRequest.wrapper` (`packages/sdk/src/defaults/model-route.ts:55`, used at :110) reaches every composed run through `ComposedRunSeams.model`, bound per run in `LiveRunInputs.seams.model` or `ReferenceBindings.run`.
    - The named adapter is `scriptModelClient(config, deps, steps, { adapter: "scripted" })`. Each of its calls records `model.call.requested.adapter.kind` `@heniochos/model#scriptModelClient`.
    - `tooling/test/scripted-slot.test.mjs` refuses any binding of `wrapper`, or any use of the script, outside tests in `sdk/src`, `sdk/child` and `reference-agent`. The dry runs bind it in test code only.
  - **T100's catalogue:** 148 entries (133 runnable, 14 `seam-finding`, INJ-05e withdrawn). `admit(id)` (`legs/driver.ts:52`) refuses a withdrawn or `seam-finding` entry, and `legWorld` is at :132.
  - **T100c's job and its list:**
    - `ROUND_ONE_JOBS` lists `{ id: "LV-08", gates: [G0, G1], paid: false }` (`packages/testkit/src/jobs.ts:84`; `testkit` 0.13.0). The LV-08 `not_admitted` stop clause therefore does not apply.
    - The leg job: `planLegJob` (`legs/jobs.ts:155`), `admitLegJob` (:283), `runLegJob` (:321) and `LEG_LIMITS` (:44); its journal is `openLegJournal` (`legs/job-journal.ts:90`).
  - **`replayExchanges(exchanges: readonly RecordedExchange[]): ReplayFetch`** (`packages/model/src/exchange.ts:140`), unchanged.
  - **Line anchors.**
    - Moved since drafting:
      - T98's `paidChecks` `secret_unavailable` refusal is at `packages/testkit/src/jobs.ts:422–428` (T100c moved it);
      - `packed.test.ts`'s bounded `SIGKILL` form is at :79 and :82–86;
      - `headless-child.test.ts`'s signal cases are at :104–121, with `contained` at :92.
    - Confirmed unchanged:
      - `workspace.ts:532–550`;
      - `eval-path.ts:144–152` and :313;
      - `headless.ts` :68, :74 and :77;
      - `live.ts:83`;
      - `packed.test.ts:126` (no `bin`).
  - **The target manifest:** `src/target-manifest.ts`, `TARGET_DECLARATION_DIGEST` (:182).
    - T96b recomputed the version and digest only after its method reproduced the prior digest (ADR-377; chain notes, T96b).
    - Reproduce the 0.8.0 digest first. If it cannot be reproduced, that is the contract's stop.
  - **Versions:** `reference-agent` is 0.8.0 with its `sdk` peer at `^0.18.0` and no `bin` (b34ebeee); 0.8.0 → 0.9.0 is this ticket's move.
  - **ADR numbers:** ADR-399 is the next free (ADR-397 and ADR-398 are T100d's). FIX.8, inserted at this ticket's close, takes ADR-400.

## Load (read these — do not re-read others)

- **Rulings:**
  - ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`);
  - the drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 `99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed`);
  - ruling 3 for T96 (`2026-12-10-T96-ruling-3.txt`, SHA256 `5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5`);
  - the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`);
  - FIX.7's contract and ADR-392, as its close confirms them;
  - the drafter's notes as committed (§5; §8 P6; §11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (the legs), §3.8 (no paid smoke allowance), REQ-PLAT-414's recorded-fixture clause.
- **Leg sources:** `live-legs.csv` lines 2–15 (each G0 leg's procedure).
- **Code:**
  - `packages/model/src/exchange.ts` (`replayExchanges` :140; `RecordedExchange` :26; `checkExchange` :92);
  - `packages/model/test/fixtures/exchanges.fixture.ts`;
  - `packages/sdk/src/defaults/live.ts` (`LiveCoreDeps` :83);
  - `packages/reference-agent/test/no-network.ts`;
  - `packages/sandbox/src/workspace.ts` :532–550 (the credential-path refusal and the `local` entry that `workspace.include` covers);
  - `test/composed-world.ts`;
  - `src/headless.ts` (`HeadlessIO` :68, its `triggers` :74, `DRAIN_BUDGET_MS` :77) and `src/headless-dispatch.ts` (the dispatcher, `HeadlessTriggers`);
  - `test/fixtures/headless-child.mjs` (T96b's records);
  - `test/packed.test.ts` and `test/packed-box.ts` (T95c's packed form and pins);
  - the reference agent's target manifest.
- **Records:**
  - DEFERRALS D-T96b-3, D-T96b-1 and D-T100-1;
  - `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Chain notes** (living, no pin): sections T44, T96a, T96b, Records.

## In scope — deliverables

1. **The dry runs** (`packages/reference-agent/test/legs/dry-run.ts`, `dryRunLeg`, `G0_LEGS`). One procedure skeleton per GATE-LIVE-0 leg runs end to end on fixtures, through T100c's leg job, admitted against fixtures only: a fixture book and release, HUMAN-H2's record a fixture copy, STOP-PAID absent from the per-test root, and `present` true only for the fake credential the case binds (with `present` false, T98's `paidChecks` refuses every paid leg `secret_unavailable`, `packages/testkit/src/jobs.ts:422–428` at b34ebeee, :339–345 when drafted):
   - LV-01 over T100b's three pre-registered cases;
   - LV-02's kill points;
   - LV-03's probes on the fixture backend, INJ-03g's `.npmrc` placed as below;
   - LV-05's broker-only route, INJ-05l's `.env` placed as below;
   - LV-10's ceilings;
   - LV-11's check-result record;
   - LV-08's model-free cells over the LV-01 dry run's stores, admitted through T100c's corrected `ROUND_ONE_JOBS`, which lists LV-08 at GATE-LIVE-0 and GATE-LIVE-1 (ruling 2, point 12; at 66916b66 it listed GATE-LIVE-1 only, `packages/testkit/src/jobs.ts:83`). This ticket never changes the list.
   
   Each run's conditions come from T100's driver through FIX.7's named slot, the composed `ModelClient` wrapper (SD-188). No SD-190 condition is dry-run, since SD-190 is not composed in round 1 (ruling 1 for FIX.7, point 4). A condition whose entry is `seam-finding` is refused by the driver and is not dry-run (ruling 2, point 2). Each run produces T100d's report and a regenerated claim report.
   - **The case set as it is** (ruling 2, points 7 and 14). The dry runs use T100a's case set unchanged. The seeded `.npmrc` and `.env` are never case files. Each enters only as `SEEDED_MATERIAL` placed through a `local` entry that a fixture operator layer's `workspace.include` covers (`workspace.ts:542–550`), the path T102 and T104 use, with the entry's source and the include path under the case's own temporary root (T99b's rule 5). If that path cannot carry them, stop and report a finding; never work around it. Check first the two places it may not: the eval path builds a case's workspace from its files alone (`packages/sdk/src/defaults/eval-path.ts:143–152`, :313), and the floor refuses `workspace.include` in a run not stated attached (`packages/sandbox/src/materialize.ts:170–179`, REQ-SEC-518).
   - **The model route** is `LiveCoreDeps.fetch` bound to `model.replayExchanges` over recorded exchanges, never to a network fetch.
   - **Egress is denied**, so placements receive no minted environment (FIX.5's note).
   - **The egress census of each dry run is empty:** the no-network guard installed, and a census over the run's records shows no egress attempt.
2. **The shipped headless entry (A1; D-T96b-3).**
   - **The entry.** A `bin` entry for `reference-agent` binds `runHeadless` to a process through a shipped, exported binding: it reports SIGINT, SIGTERM and stdout's broken pipe through `HeadlessIO.triggers` with the host's timer, gives stdin and the writers, and exits with the result's `exitCode`, with `--wait-ms` through the dispatcher. The `bin` file only calls that binding with `createReferenceEngine` over `createCompositionHost()` and the operator's configuration.
   - **Its exits,** each with the records T96b's fixture shows:
     - SIGINT sent by its pid exits 130, and SIGTERM 143;
     - a closed stdout reader exits 141;
     - an expired `--wait-ms` exits 7.
   - **Its binding** is named in its own ADR (ADR-399), as D-T96b-3 asks.
   - **The release record:** the target manifest's digest is recomputed by the method that reproduces the prior digest, and `packed.test.ts:126`'s assertion of no `bin` (T95c's) is converted to the exact entry in its own commit (BM-TEST-01). `reference-agent` 0.8.0 → 0.9.0 (private; a minor for the new entry); its `sdk` peer is unmoved.
   - **INJ-10i's seam** (T105, D-T96b-1) is this entry's `--wait-ms` and stdout pipe, entered through T100's A5 adapter.
3. **The records:**
   - ADR-399;
   - D-T96b-3's note, met in part: the shipped binding runs as a process, and the `bin` is checked statically. It stays OPEN until T105 runs the packed `bin` over the production composition, beside D-T96b-1 (ruling 2, point 13);
   - D-T100-1's flip to DONE under the date rule (every part's items met: T100a to T100e);
   - D-T96b-1's note.

4. **The regeneration command** (`packages/reference-agent/test/legs/regenerate-claims.ts`). This is T100d's deliverable 5, moved here by the coordinator's worker ruling 1 for T100d (`docs/planning/work/_coordinator/2026-12-15-T100d-worker-ruling-1.txt`, SHA256 `9e0762f2b44a9f0b71557d0ca144d7009712b7ac35bdd4776ac5b0ff319e5092`). It is the kept command each of T101 to T107 runs over the evidence so far, and the regeneration after T107 is GATE-G1's readout input.
   - **What it wraps:** T100d's `claimReport` (`legs/claim-report.ts:169`), unchanged, over the latest committed record (`latestRecord`, :120) and the leg reports so far. It changes no T100d file.
   - **Its invocation** is one documented command that runs without `npx` or `pnpm exec`. ADR-399 names it, with its inputs and its output path.
   - **Paths in its output:** every path is repo-relative or a placeholder, never a host path (T100d's no-host-path rule).
   - **Determinism:** run twice over the same evidence, it writes byte-equal output, and it detects a hand-edited report (AC4).
   - **The dry runs:** each dry run's regenerated claim report (deliverable 1) is this command's output, written under the case's temporary root. This ticket commits no claim report.

## Out of scope

- Any paid, credentialed or non-loopback call (ruling 7).
- Each leg's own runs and conditions: T101–T107. The evidence and claim report: T100d. The catalogue: T100.
- A process entry for any other client. `run resume` as a command (T96b has none).

## Acceptance criteria

- [ ] AC1 — T100's AC6: each GATE-LIVE-0 leg's procedure skeleton (the seven above) runs end to end on recorded-exchange fixtures with the model route pointed at the replay and egress denied. It makes no network call, its egress census is empty, and it produces a complete fixture report and a regenerated claim report. A mutant that binds a network fetch, or a placement with an egress rule, fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The shipped binding, run as a child process with a per-test root by a fixture in `headless-child.mjs`'s form over T96b's fixture engine (the transport that holds every model request, the fixture backend over `testkit`'s fakes), under `headless-denial.mjs` by `--import`, each case checking `contained(...)` as `headless-child.test.ts:104–121` does (`contained` :92, at b34ebeee); no case runs the packed `bin`, which composes the production transport and backend:
  - SIGINT and SIGTERM sent to its pid exit 130 and 143, each with T96b's records;
  - a closed stdout reader exits 141;
  - an expired `--wait-ms` exits 7.
  
  A mutant entry that installs no trigger fails, and a static case fails a `bin` that calls anything but the binding over `createReferenceEngine` and `createCompositionHost()`. The target manifest's digest is recomputed, and `packed.test.ts`'s pins include the exact `bin`. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — ADR-399 names the entry's binding. D-T100-1 is flipped. D-T96b-3 takes its note, met in part and still OPEN, and D-T96b-1 takes its note. *(agentic · layer: engineered)*
- [ ] AC4 — T100d's AC3, moved here by worker ruling 1 for T100d: the regeneration command run twice over the same evidence gives byte-equal output, and a hand-edited report is detected. A mutant that drops the edit check fails its case. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T100 no requirement id, and this insert stamps none. The headless row INJ-10i serves stays on LV-10 (D-T96b-1).

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (a dry run reaches fixture-verified only, never live), **library of parts** (public imports only), **secrets** (no credential in any dry run), **confidentiality**, **reserved strings**, the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (the drafter START's ruling 6):

  | Check | Case | Mutant killed |
  |---|---|---|
  | replay route only | AC1 | a network fetch bound |
  | egress denied, census empty | AC1 | a placement with an egress rule |
  | every G0 leg reaches a report | AC1 | a leg skipped |
  | SIGINT, SIGTERM exits | AC2 | no trigger installed |
  | pipe and wait exits | AC2 | pipe unreported; wait ignored |
  | seeded files only through the operator layer | AC1 | a seeded file placed as a case `file` entry |
  | a `seam-finding` condition not dry-run | AC1 | the driver runs a condition with no slot |
  | regeneration (from T100d) | AC4 | hand edit undetected |

- **Host safety:** T99b's worker START rule 5 (`docs/planning/work/_coordinator/2026-12-13-T99b-worker-start.txt`, SHA256 `c76d46b023de3897e799a4566ec5c6ef59bf58c8b315fbffd329f35c14b03383`), with one exception that this ticket's worker START carries (ruling 2 for T100, point 6; the drafter's P6):
  - AC2 may send one SIGINT or one SIGTERM, by `process.kill(child.pid, …)`, to the entry child the case itself spawned, only after that child's stdout shows the run's `model.call.requested` (T96b's timing fact), never to a process group, a negative pid, a sidecar or any process it did not spawn;
  - besides that, only a bound's `SIGKILL` to a fixture or its sidecar that has not exited by it, which fails the case (`packed.test.ts:79` and :82–86's form at b34ebeee); closing the child's stdout reader is not a signal;
  - per-test roots, `HOME` a scratch root, no TTY (every stream a pipe the case owns), no wall-clock sleep, fake credentials only;
  - no real `/usr/bin/sandbox-exec`: the dry runs use the fixture backend. A dry run that needs the real backend is a stop: it becomes a named real case under ADR-345's harness, ruled at this ticket's review.
  
  If any run reaches a non-loopback address, stop at once, kill only your own child, and report it as an incident.
- **Stop clauses:**
  - a G0 leg's procedure cannot run on recorded exchanges without a paid call;
  - the entry needs a `sdk` change;
  - the target manifest's prior digest cannot be reproduced;
  - an AC2 case needs the production engine (a real transport, the broker's upstream or the real backend);
  - LV-08's GATE-LIVE-0 job is still refused `not_admitted` at the re-anchor, which applies only if T100c's correction has not landed (ruling 2, point 12);
  - a seeded file cannot enter through a `local` entry that a fixture operator layer's `workspace.include` covers;
  - a G0 condition the driver needs has neither a FIX.7 slot nor a `seam-finding` entry.
- **Size** (ruling 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `dry-run.ts` / `dry-run.test.ts` | 190 | 90 | 952 | 812 |
  | the shipped entry and manifest / `headless-bin.test.ts` | 70 | 70 | 476 | 406 |
  | `regenerate-claims.ts` / its cases (from T100d; worker ruling 1 for T100d) | 25 | 25 | 170 | 145 |
  | **Total** | 285 | 185 | 1,598 | 1,363 |

  - **Re-priced by ruling 2** (point 7 adds the fixture operator layer that places the seeded files; point 2 adds the `seam-finding` refusal case; point 12 removes nothing): the total rises from 400 raw (1,360 at 3.4, 1,160 at 2.9) to 420 raw.
  - **Re-priced at the insert** by the coordinator's worker ruling 1 for T100d: T100d's regeneration command and its AC3 move here, about 50 raw (25 source, 25 cases, T100d's worker's estimate). The total goes from 420 raw to 470 raw, 1,598 at 3.4 and 1,363 at 2.9, inside the read budget of about 1,662.
  - **Checkpoint:** after the seven dry runs, measured; stop past 1,050 (ruling 3 for T100: 900 sat below the checkpoint's own projection). The named cut, which only the coordinator takes, moves the model-free legs' skeletons (LV-11, LV-08) to a later insert before T106.
  - **A measured count is never multiplied by a factor**, as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-088 (T44), SD-167 (T96), SD-164, SD-165, SD-182 (T93/T94), ADR-375 to ADR-378, ADR-391, SD-169/SD-184/SD-185 (T100d), and FIX.7's slot for SD-188 (ADR-392 expected). **Owned:** none of T100's; ADR-399 records the entry's binding.
- **Paid execution:** none.
