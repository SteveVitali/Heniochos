# Run ledger: FIX.24, the production run's reasoning control, request-body bound, price table and envelope (offline)

- Harness: claude-code/claude-opus-5-6/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-31T06:03:32Z (the branch's making, after the START's verification)
- Closed: 2026-12-31T08:46:32Z
- Spec: docs/tickets/109e_FIX.24__production-run-controls.md (SHA256 46081f9a…d102), read with ruling 1 for FIX.24 (f4b43235…57dc) and worker rulings 1 (d5d67979…0feb), 2 (ca70311b…ac59), 3 (c72c1b7b…de1e), 4 (42b10196…27cd) and 5 (336b3f7c…8a0d), which govern where they differ
- Base: stevenvitali/heniochos-spec1-t105d at 77cdf3a5d34d700cfff007b962e243b8fd6ae4a5
- Branch: stevenvitali/heniochos-spec1-fix-24; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory (`docs/build`); START `_coordinator/2026-12-31-FIX.24-worker-start.txt` (SHA256 0de5d263…aa96). No subagents.
- Pins hashed at start, all matching: the spec 116c9cc4…; package-graph.csv 2213cb9f…; the START, the worker prompt, the chain notes, the contract and the rulings the START names. `out/t101/STOP-PAID` present, untouched.
- Scratch: `<scratchpad>/FIX.24/` with `home/` and `tmp/`.
- Live stage: none. No model, provider or non-loopback call in any process.

## Status

- 2026-12-31T06:13Z: PLAN-CHECK 1 (three points), answered by worker ruling 1.
- 2026-12-31T06:14:27Z: PLAN-CHECK 2 (`scan.test.ts` pins `src/`'s files), answered by worker ruling 3: the wrapper goes in `src/production.ts`.
- 2026-12-31T06:19:14Z: building part 1.
- 2026-12-31T07:16:43Z: PLAN-CHECK 3 (the checkpoint past its stop), answered by worker ruling 4: no cut.
- 2026-12-31T07:50:26Z: worker ruling 5 on the first GATE-READY: part 2 accepted as built; the build, `pnpm api`, the four files and semver before the gate.
- 2026-12-31T08:45:46Z: the final gate green on 94fafe9c; closing.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. Notes due at close, no flip: D-T96b-3, D-T101e-4 and D-T105-1.

## Requirements

- Deliverables 1 to 11 of the contract, as the rulings amend them. No requirement id stamped.

## Acceptance criteria

- AC1 to AC7 and the universal AC. AC3's mutant is killed on the call's own cost record (worker ruling 1, point 2).

## Plan

1. `runs.reasoning` and `runs.maxRequestBytes`: the schema, the wrapper in `src/production.ts`, the slot scan's one admitted binding, AC1's and AC2's cases. **The checkpoint commit** (stop past 420).
2. `runs.prices` and `runs.envelope`: the schema and checks, both shipped definitions, the refused conflict, AC3 to AC5.
3. The `bin`'s comment (AC6), the README, the version and target digest, `pnpm api`, `pnpm semver`.
4. The mutants, the self-review, the gap table, the affected files; ADR-461, the PR body; the gate; the close.

Estimate: 250 raw, about 850 at 3.4 and 605 at 2.42, accepted by worker ruling 1, point 6.

## Test matrix

| AC | cases | mutants |
|---|---|---|
| AC1 | a run's recorded requests ask `off`, and without the member none; the recording client's `estimate` and `stream`; the recorded adapter unchanged | the member ignored; `stream` alone; the backend's identity changed |
| AC2 | the two bounds at, under and over one bound and for an unread form; a run's own body at its size and one byte under | the bound dropped; the comparison off by one |
| AC3 | the call's recorded cost priced from the table; the digests beside each definition's plan | the table dropped; the digest dropped |
| AC4 | each definition's header envelope, by document and by embedder, enforced before a call; the conflict refused | the member ignored; the conversation definition left out; the refusal dropped |
| AC5 | each invalid member at its path; an unknown member | the schema left open |
| AC6 | the header comment's text; T100e's static check unchanged | none (text) |

## Progress

- **The readings START asks for first,** by reading at 77cdf3a5 unless marked probed:
  - no run input or definition member carries reasoning or a body bound;
  - `src/engine.ts:399-402` holds the definitions every start compiles and every run reads, on start and on resume;
  - ten test files hand their own `definitions` and none sets `config.runs`; only `production.test.ts` and `headless-bin.test.ts` set it, so the new refusal reaches no landed caller;
  - probed, a resume with the same members: the same digests, the run resumed and its second call completed; with a changed envelope, and with changed capabilities under a bound table: `definition_unavailable`, the run left suspended.
- **Probed before building:** four composed runs with no price table (each definition, one and two calls) all ended `ledger.run.completed`, their `cost_usd` charged from the tariff; the call's own cost record read `unpriced:no_price_record`.
- **The search of worker ruling 1, point 5** (cases that read a changed file as text, or pin what this fix moves):
  - change as ruled: `tooling/test/scripted-slot.test.mjs`;
  - bars a new `src/` module: `scan.test.ts:66` and :92;
  - hold: `lv10-prechecks.test.ts:192` and :317, `headless-bin.test.ts:283`, `packed.test.ts:129`, `headless.test.ts:55-65`, `preflight.test.ts:42-43`, `tooling/test/reference-agent-release.test.mjs:40`, the live-computed plan digests of `commands`, `entry` and `preflight`, `production.test.ts:189`;
  - passes for another reason after the digest moves: `legs/lv05-evidence.test.ts:237` (worker ruling 3, point 3).
- **Worker ruling 2's probe, confirmed** (2026-12-31T06:15Z): the packed `bin` over a configured installation, asked for a `coding` run with one `--test-arg`, exits 2, refused `config_invalid` at `["config"]`; its store holds 0 runs and it made 0 network attempts, starting only the sidecar.
- **A slip against START's "No production run is placed".** Beside that probe I ran a control nobody asked for: the packed `bin` asked for a `conversation` run, which would have placed a production run, and the case's denial lets `/usr/bin/sandbox-exec` start. No run was made: its store held 0 runs, 0 events and 0 receipts, and no sandbox process was seen. The child had exited by itself when I looked (06:16:24Z); the test then ran to its 120 s limit waiting for a call that never came. The probe file and its root are gone. Why the start was refused was not read.
- **Part 1 built:** `runs.reasoning` and `runs.maxRequestBytes` in the schema (`src/engine.ts`, `CONTROLS`) and in `controlledClient` (`src/production.ts`), which `productionRun` binds to the route's `wrapper` only when one of them is given; and the slot scan's one admitted binding.
- **Part 1's mutants: 12 of 12 killed, each on its case's own assertion,** built under `tsc`, confined by test name, the source restored and checked by SHA256:
  - AC1: the member ignored; the wrapper asking on `stream` alone; the backend's identity changed;
  - AC2: the bound dropped; the comparison one under, and one over; an unread form admitted; a backend's own failure swallowed; the wrapper bound for `reasoning` alone;
  - the checks: the run built over unchecked controls (a bound of NaN); `reasoning` left open; a bound of zero admitted.
  - The scan's nine in-memory mutants are committed beside M5 and M6.
- **An interruption:** the checkpoint's first command (06:23:11Z) never started, and the coordinator resumed the run at 07:15Z. Nothing was running and the tree was unchanged; every mutated line was read back as restored.
- 2026-12-31T07:16:43Z: **the checkpoint, measured: 480 changed lines** (460 added, 20 removed), past its stop of 420, so the run returns PLAN-CHECK here.
  - By file: `src/engine.ts` 45, `src/production.ts` 104, `test/production-controls.test.ts` 168, `test/production.test.ts` 42, `test/composed-world.ts` 30, `tooling/test/scripted-slot.test.mjs` 91.
  - It was priced at 100 raw (80 and the scan's 20), 340 at 3.4, so this part ran at 4.8. The 150 raw left are 510 at 3.4 and 720 at 4.8: about 990 to 1,200 in all, under 1,750.
  - Green at the checkpoint, each file alone (07:16Z to 07:17:42Z, load about 11): `production-controls` 13, `production` 40, `scan` 10, `onboarding` 5, `lv10-prechecks` 14, `headless-bin` 9, `scripted-slot` 13. ESLint, prettier and `tsc` clean over the changed files.
- 2026-12-31T07:19:40Z: **worker ruling 4** (42b10196…27cd): part 1 accepted as built, no cut, the next stop at 1,250 changed lines, and no `bin` or production run that a ruling or the contract does not name.
- **Part 2 built** (`src/engine.ts` unless named):
  - `runs.prices` and `runs.envelope` in `CONTROLS`, closed in their types' forms;
  - `controlsOf` calls `resolveExecutionEnvelope` and `bindSnapshots`, and answers their refusals `config_invalid` at the member's path with their code in the reason. `productionRun` and `createReferenceEngine` both call it;
  - `configured` binds the envelope and the digests into both shipped definitions;
  - a host's own `definitions` beside either member is refused before any binding is called;
  - `productionRun` (`src/production.ts`) hands on the bound table and its capabilities.
- **Part 3 built:** the `bin`'s comment in its own six lines; the README; `reference-agent` 0.13.0. The landed target digest `sha256:f93d71bd…` was reproduced from the landed declaration first, and the new one is `sha256:832c1fa0…`. `headless-entry.ts`' doc lines still hold, so it is unchanged.
- **Probed on the fixture world** (2026-12-31T07:25Z; the probe file deleted), beside what the cases read: an envelope that states `validation.finalOutput` ends the run `refused/unsupported_requirement` with nothing sent.
- **Part 2's mutants: 19 of 19 killed, each on its case's own assertion,** and three of part 1's rerun, since the lines they change moved (22 runs, all built under `tsc`, restored by SHA256):
  - AC3: the table dropped (the call's cost record reads `unpriced`); the digests dropped; the conversation definition's digests left out; the wrapper bound for a table alone;
  - AC4: the envelope ignored; the conversation definition left out; the settings left out; the plan left out, read on the definition and on a run; the conflict's refusal dropped, and dropped for `prices` alone;
  - AC5: `runs` left open; the controls left open; `budget`'s refusal unread; `model`'s refusal unread; a capability record without a model; a zero price divisor; the engine's own check dropped; a partial retry backoff;
  - part 1's again: the wrapper bound for `reasoning` alone; the controls unchecked (a bound of NaN); a bound of zero.
  - Three of them first failed on a `TypeError` and not on an assertion (the two conflict mutants and the capability record's). Their cases were changed to state what they expect, and the mutants were run again.
- **Size at 2026-12-31T07:35:16Z: 1,131 changed lines** over `packages/` and `tooling/` (1,073 added, 58 removed), the README, the `bin` and `package.json` included; under the 1,250 stop.

- 006f6f91: part 2, part 3, ADR-461 and the regenerated ADR index. Host-path grep: none. Both sweeps clean.
- 2026-12-31T07:48:14Z: **the affected files, by search.** Every test under `packages/`, `tooling/` and `examples/` was searched for each changed file, as an import followed through every importer, and as text. **112 test files of `reference-agent`'s**, since `composed-world.ts` and the package's own entry reach nearly all of them; and in `tooling/`, the ten that read the package's source, manifest or README. In `contracts` and `testkit` only the package's name appears, as a part id or a witness's name; no other package's test reads a file of it.
  - **Run on 006f6f91's tree, each alone, all exit 0 at the first run** (07:33Z to 07:47:56Z, load 4 to 6, 38 to 39 GiB free):
    - **44 files of `test/`:** `byte-scan`, `call-map`, `commands`, `conversation-view`, `diff-view`, `dry-run-scan`, `entry`, `headless-approvals`, `headless-child`, `headless-dispatch`, `headless-exit`, `headless-gate`, `headless-output`, `headless-request`, `headless-scan`, `headless`, `install-summary`, `installation`, `lv01-job`, `lv01-launch`, `lv01-scan`, `lv02-job`, `lv02-kill`, `lv02-launch`, `lv02-prechecks`, `lv03-job`, `lv03-launch`, `lv05-census`, `lv05-job`, `lv05-launch`, `lv05-prechecks`, `lv05-preflight`, `lv05-readings`, `lv10-prechecks`, `nft1`, `onboarding`, `operations`, `policy`, `preflight`, `production-controls`, `production`, `resume`, `sandbox-refusal`, `scan`;
    - **13 of the 57 files of `test/legs/`:** `evidence`, `claim-report`, `regenerate-claims`, `manifest`, `public-import`, `preregistration`, `lv01-fixture`, `lv02-cells`, `lv03`, `lv05`, `lv05-evidence`, `lv10`, `lv10-guards`. `lv05-evidence` read 9 of 9 in 195 s;
    - **ten of `tooling/test/`:** `scripted-slot` 13, `licence` 24, `front-door` 34, `glossary` 5, `reference-agent-graph` 7, `reference-agent-release` 5, `package-rules` 14, `contracts-peers` 41, `adoption-graph` 67, `engine-surfaces` 4. They ran just before the commit, on the same tree but for the records.
  - **Not run yet, and why:**
    - `headless-bin`, `packed` and `tooling/test/api-report.test.mjs` read the built package or its API report. START counts a build and `pnpm api` as heavy runs, and worker ruling 4 starts nothing heavy before GO. `headless-child` ran green, but over the package as last built, so it runs again after the build;
    - the other 44 files of `test/legs/`: together they are the whole leg suite, which waits for GO. They are `admission`, `broker`, `case-set`, `catalogue`, `driver`, `dry-run`, `jobs`, `lv01-checks`, `lv01-conditions`, `lv01-host-gate`, `lv01-host-job`, `lv01-predicates`, `lv01-rows`, `lv02-conditions`, `lv02-evidence`, `lv02-matrix`, `lv02-predicates`, `lv02-processes`, `lv02-rows`, `lv02`, `lv03-conditions`, `lv03-evidence`, `lv03-free`, `lv03-host`, `lv03-predicates`, `lv03-probes`, `lv03-rows`, `lv03-world`, `lv05-conditions`, `lv05-custody`, `lv05-host`, `lv05-pause`, `lv05-predicates`, `lv05-probes`, `lv05-rows`, `lv10-broker`, `lv10-c10b`, `lv10-cancel`, `lv10-riders`, `lv10-spend`, `net-grant`, `nft-read`, `preregister`, `seam-check`;
    - `tooling/test/composition-census.test.mjs`, which runs the built package's census: the gate runs it, on both lines;
    - the 9 real files, which only the gate runs, with their flags unset: `lv01-real`, `lv02-kill-real`, `lv02-real-path`, `lv02-real`, `lv03-free-real`, `lv03-host-real`, `lv03-real`, `lv05-host-real`, `lv05-real`.
- **Left for GO, in this order, before the gate's first command:** the package's build; `pnpm api` and its report committed; `headless-bin` (its new row is the packed `bin` over a document that states the four members), `headless-child`, `packed` and `api-report`, each alone; `pnpm semver`.

- 2026-12-31T07:52:35Z: **worker ruling 5's four steps, before the gate** (336b3f7c…8a0d; part 2 accepted as built), one at a time, 07:50:43Z to 07:52:20Z, at 39.3 to 39.5 GiB of disk, 27 to 28% of memory, load 3.5 to 7.0, swap 6.3 of 7.2 GB, on AC power, all exit 0:
  - **the build:** 24 of 24 tasks, `reference-agent` alone rebuilt, as 0.13.0;
  - **`pnpm api`:** `reference-agent`'s two reports alone moved: the four optional members of `runs`, the target digest, the doc hashes of `createReferenceEngine` and `productionRun`, and the version. Committed as 323d874d;
  - **the four files, each alone:** `headless-bin` 10 of 10, its new row (the packed `bin` over a document that states the four members) among them; `headless-child` 3; `packed` 3; `api-report` 6;
  - **`pnpm semver`:** pass against HEAD (0 changes) and against the ticket's base (4 changes). It sizes the two signature changes (the wider `ReferenceConfig`, the digest) as major, and 0.12.0 to 0.13.0 is a major-sized move in 0.x: "required major, recorded major". No other package moves.
- 2026-12-31T07:52:35Z: the coordinator's GO for the final gate (1855c70d…e768), read and hash-checked. The order is typecheck, lint, the forced matrix, LV-11, then the short checks.

## Gap table

The contract (SHA256 46081f9a…d102), the START, ruling 1 and worker rulings 1 to 4 for FIX.24 were re-read from disk.

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 Pf1's form | fixture-verified | fixture-verified | met: one wrapper on the slot, the default client over the same configuration, bound only for the two members | `src/production.ts` `controlledClient`; ADR-461 decision 2; the slot scan |
| D2 / AC1 `runs.reasoning` | fixture-verified | fixture-verified | met | `production-controls`, two cases; three mutants |
| D3 / AC2 `runs.maxRequestBytes` | fixture-verified | fixture-verified | met | `production-controls`, eleven cases, nine of them over both bounds; six mutants |
| D4 / AC3 `runs.prices` | fixture-verified | fixture-verified | met; the mutant is read on the call's own cost record (worker ruling 1, point 2) | `production-controls`, three cases; four mutants |
| D5, D6 / AC4 `runs.envelope` and both definitions | fixture-verified | fixture-verified | met, by document and by embedder | `production-controls`, "runs.envelope"; five mutants |
| D6 the refused conflict | fixture-verified | fixture-verified | met: no host member is read before the refusal | the same; two mutants |
| D7 / AC6 the header comment | fixture-verified | fixture-verified | met: six lines, line 11 unchanged | `lv10-prechecks` P7; `headless-bin`'s static case |
| D8 / AC5 the checks | fixture-verified | fixture-verified | met | `production`, "the production run's controls, checked"; its mutants |
| D9 the cases, the packed `bin` over the four members | fixture-verified | fixture-verified | met | `headless-bin.test.ts`, 10 of 10 over the built package |
| D10 / AC7 ADR-461 | engineered | engineered | met | the ADR |
| D11 the version and digest | engineered | engineered | met; the API report is committed and `pnpm semver` passes | `preflight.test.ts`; `reference-agent-release.test.mjs` |
| worker ruling 1, the scan | fixture-verified | fixture-verified | met | `scripted-slot.test.mjs`, 13 cases, nine new mutants |
| worker ruling 2, the `coding` start | a fixture reading | a fixture reading | met: probed | § Progress |
| a document without the members | fixture-verified | fixture-verified | met | "changes neither shipped definition without the members"; `lv10-prechecks` P2; FIX.11a's cases, unchanged |
| out of scope | engineered | engineered | met: the `bin`'s calls, `sdk`, `model`, `budget`, `kernel` and `test/legs/` unchanged | the diff |
| the stop clauses | engineered | engineered | met: three PLAN-CHECKs returned and ruled on | § Status |
| host safety | engineered | engineered | **not met once:** a `conversation` run asked of the packed `bin`, which nobody named; it made no run | § Progress |
| clause: clock (BM-CLOCK-01) | engineered | engineered | met | every stamp from `date -u` as written |
| clause: CI (BM-CI-01) | engineered | engineered | met: `none-declared` (locally-green) | § Evidence report |
| clause: status layers (BM-STATUS-01) | engineered | engineered | met | this table; the ADR |
| clause: gate records (BM-GATE-05 to -09) | engineered | engineered | met: no gate here | the contract's header |
| clause: production (BM-PROD-01) | engineered | engineered | met: none | the contract's header |
| clause: tests (BM-TEST-01) | engineered | engineered | met | no case pins a living record |
| clause: harness (BM-HARNESS-01) | engineered | engineered | met | this ledger's header; the commit trailers |
| clause: records (BM-HIST-01) | engineered | engineered | met | `check-build-memory.sh . --staged`, at the close |
| clause: reporting (BM-DIGEST-01) | engineered | engineered | met | each return names its layer |
| the final gate | locally-green | locally-green | met | § Evidence log |

## Evidence log

- **The final gate, on 94fafe9c, the final tree** (2026-12-31T07:52:48Z to 08:45:46Z), under the coordinator's GO: the matrix before LV-11. One command ran at a time under the 2x2 cap (`TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`), with `HOME` in scratch and no other test process of this ticket. Load, disk, memory, swap, the power line and the last Sleep/Wake lines were read before and after each command, and the disk and memory every 15 s while it ran.
  - `TURBO_FORCE=true pnpm typecheck` (07:52:48Z): exit 0; 50/50, 0 cached, 26.1 s. Load 3.5, 39.5 GiB, 28% memory.
  - `TURBO_FORCE=true pnpm lint` (07:53:17Z): exit 0; 51/51, 0 cached, 44.4 s.
  - `pnpm format:check` (07:54:05Z): exit 0, clean, and again after LV-11 (08:45:44Z).
  - `TURBO_FORCE=true pnpm test:matrix`, **forced** (07:54:20Z to 08:34:17Z): exit 0. v24.22.2 and v26.13.0 each passed 51/51, `Cached: 0 cached, 51 total`, in 19m15.6s and 20m40.3s. FIX.22's forced matrix took 20m44s and 18m20s. Load 6.1 at the start and 12.1 at the end.
  - `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` (08:34:29Z to **08:44:57Z**, its end), with the log copier running (80 copies): exit 1, 59/66 pass, 6 not-run. Red only on `scope-104.overlap-scan`, `corpus-not-supplied` (expected). `scope-107.secret-scan`, `plat-100.node-lines` and `plat-410.adoption-graph` passed. `plat-100` replayed the packages' suites from the matrix's cache and ran the root tooling afresh on each line (756 in 233.5 and 227.4 s).
  - `pnpm lint:glossary`, `pnpm registry:check`, `pnpm schemas:check` and `pnpm semver` (0 changes against HEAD), in turn from 08:45:11Z: each exit 0, clean. Against the ticket's base, semver reads 4 changes, all `reference-agent`'s: required major, recorded major.
  - `pnpm api` (08:45:31Z): exit 0, the tree clean after it, so no drift.
  - The power read `AC Power` throughout. The last wake (2026-12-29T22:32:46Z) came before the gate, so no window held a sleep.
  - **Nothing was rerun, nothing waited** for disk or memory, and no command was stopped. No `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line in any output or in the 212 log copies (132 in the matrix, 80 in LV-11).

  | run | free disk at start, lowest | lowest memory | swap in use, start and end |
  |---|---|---|---|
  | the matrix | 39.5, 31.2 GiB | 18% | 6,315 and 7,144 MB |
  | LV-11 | 32.2, 31.7 GiB | 19% | 7,144 and 7,024 MB |

  - The disk fell by 8 GiB, most of it in the matrix's v26 half. Who used it was not read; other projects share the host.
- **HOST-05c in this gate:** the cell was observed on both lines. Every printed `held` line is a landed synthetic case's own (`lv05-custody`, `lv05-predicates`).
- **The watched times** (v24 / v26, from the forced matrix; `reference-agent`'s `test/` unless named). Most of the longer files took more on v26; at the base the two lines were level. The load was read at the matrix's start (6.1) and end (12.1, and 11.1 over the last 15 minutes, all of them v26's).
  - **New file:** `production-controls.test.ts` 26/26 in 13.1 / 13.9 s, slowest "asks the configured mode of every request, and nothing without the member" (3.0 / 3.1 s).
  - **Changed files:** `production.test.ts` 64/64 in 1.0 / 1.0 s; `headless-bin.test.ts` 10/10 in 5.5 / 6.0 s, slowest 0.9 / 1.2 s; `tooling/test/scripted-slot.test.mjs` 13/13 in 0.2 / 0.2 s.
  - **The package's build and entry:** `headless-child` 2.5 / 3.0 s; `packed` 5.0 / 4.9 s; `preflight` 0.5 / 0.5 s; `scan` 0.2 / 0.3 s; `onboarding` 3.5 / 3.6 s.
  - **LV-02:** `lv02` 17/17 in 94.8 / 117.1 s; `lv02-predicates` 144.2 / 179.2 s; `lv02-matrix` 114.6 / 131.1 s; `lv02-evidence` 166.1 / 182.3 s; `lv02-processes` 73.2 / 76.8 s; `lv02-cells` 27.9 / 30.1 s; `lv02-conditions` 24.9 / 26.8 s; `lv02-kill` 10.9 / 11.5 s; `lv02-prechecks` 21.4 / 21.7 s; `lv02-job` 5.6 / 5.9 s. **Its `appr` cases** did not stop on either line: at most 13.8 / 19.8 s, against the 60 s bound.
  - **LV-05:** `lv05-evidence` 9/9 in 228.0 / 250.0 s; `lv05-custody` 5/5 in 41.6 / 45.5 s; `lv05` 19.3 / 19.3 s; `lv05-pause` 31.8 / 33.2 s; `lv05-predicates` 38.8 / 44.3 s; `lv05-probes` 19.5 / 18.8 s; `lv05-conditions` 14.3 / 16.4 s; `lv05-host` 3.7 / 3.6 s; `lv05-preflight` 63.8 / 64.5 s; `lv05-prechecks` 8/8 in 16.8 / 21.0 s; `lv05-job` 11.3 / 11.0 s; `lv05-census` 9.2 / 11.6 s.
  - **LV-10:** `lv10` 34.5 / 35.0 s; `lv10-c10b` 21/21 in 11.4 / 12.6 s; `lv10-riders` 24.6 / 24.7 s; `lv10-cancel` 28.0 / 27.4 s; `lv10-broker` 13.1 / 12.1 s; `lv10-guards` 10.9 / 10.8 s; `lv10-spend` 11.4 / 12.5 s; `lv10-prechecks` 14/14, P2 and P7 among them, in 20.6 / 19.1 s.
  - **LV-01 and LV-03:** `lv01-fixture` 20.0 / 18.4 s; `lv01-conditions` 29.7 / 33.7 s; `lv01-checks` 7.2 / 7.1 s; `lv01-host-gate` 9.4 / 9.5 s; `lv01-host-job` 3.1 / 3.0 s; `lv01-predicates` 7.9 / 7.9 s; `lv01-scan` 37.9 / 49.7 s; `lv03` 8.8 / 8.2 s; `lv03-evidence` 65.2 / 67.5 s; `lv03-free` 28.6 / 30.6 s; `lv03-conditions` 23.3 / 21.1 s; `lv03-predicates` 17.9 / 18.0 s; `lv03-probes` 19.2 / 20.9 s; `lv03-host` 5.4 / 5.6 s; `driver` 11.8 / 12.9 s; `case-set` 1.4 / 1.6 s; `public-import` 1.3 / 1.4 s; `dry-run-scan` 11.4 / 12.4 s.
  - **`tooling/test/sdk-composed-containment.test.mjs`** 27/27 in 38.6 / 39.3 s: the fence across two takeovers 2,578 / 2,231 ms; T97b's death case 823 / 843 ms; T94n.8's oracle case outside the workspace 861 / 1,012 ms.
  - **krn-221's conformance case** 58.0 / 55.2 s, against ADR-267's 600 s. No revisit trigger of ADR-267 or ADR-271 fired.
  - **The censuses:** `census` 19.9 / 19.3 s; `composition-census` 25.2 / 24.7 s; `standalone` 68.5 / 65.4 s; `secret-census-run` 4.0 / 4.9 s; `secret-census` 0.7 / 0.8 s; `kit-shards` 3.9 / 3.7 s.
  - **Tooling checks that read packages:** `adoption-graph` 21.0 / 22.0 s; `api-report` 23.6 / 24.3 s; `licence` 5.4 / 5.4 s; `package-rules` 2.8 / 2.7 s; `reference-agent-graph` 2.0 / 2.0 s; `glossary` 0.6 / 0.6 s; `engine-surfaces` 0.1 / 0.1 s; `front-door` 0.1 / 0.1 s; `contracts-peers` and `reference-agent-release` under 0.1 s.
  - **`sdk`:** `composed-closing` 8.2 / 8.6 s; `composed-tools` 22.0 / 23.6 s; `composed-ceiling` 7.9 / 8.0 s; `composed-lease` 13.6 / 13.0 s; `composed-interrupt` 2.1 / 2.7 s; `composed-secret-use` 7.0 / 6.8 s; `composed-skills-direct` 2.2 / 2.6 s; `engine-answer-closing` 37.3 / 36.0 s; `broker-probes` 5.8 / 5.8 s; `broker-overhead` 1.0 / 1.6 s.
  - **Kits:** the context shards 5.7, 4.0, 2.6 / 4.2, 3.0, 2.5 s; `effects` 8.1 / 8.2 s; `egress` 1.7 / 1.5 s; `ledger`'s kit 12.5 / 12.6 s and `append` 4.2 / 4.2 s.
  - **Suites:** `reference-agent` 892 passed and 112 skipped (1,004; the base's 942 and this ticket's 62) in 917.6 / 1,004.5 s; the root tooling 756 (the base's 747 and the scan's nine) in 227.4 / 224.1 s; `sdk` 650 and 1 skipped in 342.3 / 378.9 s; `kernel` 420 in 24.6 / 24.1 s; `sandbox` 201 in 9.9 / 8.9 s; `effects` 183 in 12.5 / 12.1 s; `budget` 135 in 2.7 / 2.5 s; `evals` 51 in 1.7 / 1.7 s.

## Evidence report

- **Verdict:** AC1 to AC6 met at fixture-verified; AC7 and the universal AC met, engineered. No live leg ran, and none is this ticket's.
- **Not verified here:** anything live; a run over the production composition's own sandbox; why the packed `bin` refused a `conversation` start in the control nobody asked for (T105e settles it).
- **Host safety: one slip,** that control (§ Progress). It made no run and left nothing behind.
- **Open, recorded:** three OPEN FINDINGS lines: the slot's comment in `sdk` (REC.2), the `bin`'s refused `coding` start (the coordinator, then REC.2), and the HOST cells' build (the coordinator before T105f's insert, then T121).
- **Changed:** 1,073 lines added and 58 removed, 1,131 in all, over `packages/reference-agent` and one tooling test, the generated API report excluded, against about 1,750. The checkpoint measured 480.
- **Host-path grep** before each commit: none.
- **The trace line:** `runs/FIX.24.trace.jsonl`. Its usage reads `not-measured`: the tool measures it from the harness's transcripts, which the START forbids.
- **ci:** none-declared (locally-green).
