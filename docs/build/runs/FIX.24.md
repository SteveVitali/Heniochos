# Run ledger: FIX.24, the production run's reasoning control, request-body bound, price table and envelope (offline)

- Harness: claude-code/claude-opus-5-6/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-31T06:03:32Z (the branch's making, after the START's verification)
- Spec: docs/tickets/109e_FIX.24__production-run-controls.md (SHA256 46081f9a…d102), read with ruling 1 for FIX.24 (f4b43235…57dc) and worker rulings 1 (d5d67979…0feb), 2 (ca70311b…ac59) and 3 (c72c1b7b…de1e), which govern where they differ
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


## Gap table

## Evidence log

## Evidence report
