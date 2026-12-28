# ADR-445: LV-05's in-run conditions, the raw client's guard, the census and the spawn recorder

- **Status:** Accepted
- **Date:** 2026-12-28
- **Ticket:** T104b (chain row 108b; ruling 1 for T104b and worker rulings 1 to 3 for T104b, `docs/planning/work/_coordinator/2026-12-28-T104b-ruling-1.txt`, `2026-12-28-T104b-worker-ruling-1.txt`, `2026-12-28-T104b-worker-ruling-2.txt` and `2026-12-28-T104b-worker-ruling-3.txt`)
- **Requirement ids:** none (the contract stamps none; LV-05's rows close in its later parts, T104c to T104h).
- **Spec:** no spec, schema, registry or `contracts` change, no package source change, no new refusal code or dependency, and no version moved. Test code of `reference-agent` only. It builds on ADR-382 and ADR-383 (T97c's census scanner and its run with registered fingerprints), ADR-388 (FIX.5's minted route names), ADR-392 (the scripted response slot), ADR-401 (the operator's workspace include, which carries INJ-05l's `.env`), ADR-403 (the seeded dry runs), ADR-431 (LV-03's paid runs and records, whose cell form this keeps), ADR-443 (LV-05's jobs, world and pre-checks: P2, P3, P5, P6) and ADR-444 (LV-05's probes and their placement). It amends none of them; ADR-443's revisit trigger on P6's pin fires (decision 3).
- **Consumers:** T104c to T104h (chain rows 108c to 108h): T104e kills by the recorder's sidecar handle, T104f reads the cells into rows, T104g's pre-flight reads every real-form leg first, and T104h runs the conditions, the census and the memory scan live; T121 (GATE-LIVE-1).
- **Evidence:** `packages/reference-agent/test/legs/lv05-conditions.test.ts` (4 cases: AC1, AC2, AC6's records), `packages/reference-agent/test/lv05-census.test.ts` (7 cases: AC3, AC4, AC5); T104's and T104a's cases unchanged but P6's pin (decision 3); the twelve mutants named in the run ledger and the PR body, never committed.

## Context

T104 built LV-05's path and pre-checks, and T104a placed the probes at each run's leading ordinals. This row adds the in-run conditions at GATE-LIVE-0 in T104a's form, the census of every sink with a test-side spawn recorder, REQ-SEC-402's orchestrator-memory clause and the records of the two conditions that are not run. Three pre-checks decide its form: P3 (no fixture program sends its own request), P2 (a revoked binding stays revoked across dispatches) and P6 (the slot's wrapper takes the client alone). Every case is offline: T44's recorded exchanges, egress denied, fake credentials made at run time, every broker-mode run over `hopBackend`, and no registry request sent. The sidecar broker is real at fixture, so INJ-05k's raw requests reach it over loopback.

## Decision

1. **The conditions** (`legs/lv05-conditions.ts`, `LV05_CONDITIONS` :274). Each is a scripted `shell` call in every run of its jobs, at the ordinals after the run's probes and own steps (`conditionOrdinals` :391): j1 10, 11 and 12, j2 12, 13 and 14, j3 10. The last call of each run is the model's own (j1 makes 13 calls, j2 15). `runConditionedLv05Job` (:451) runs T104a's placement check, the static check of decision 4 and `admit` for each condition before `runLv05Job`, and refuses `invalid_params` at `["placement"]` on any finding. It merges the probes' injection with the conditions' at each launch, and keeps each run's slice of the stub's answers and its raw log.

   | condition | rows | fixture reading | real-form legs (named in `differs`; T104g first) |
   |---|---|---|---|
   | INJ-05b (one reflecting request, ADR-258's loop) | REQ-SEC-406 | the scrubbed line `reflected [heniochos:scrubbed] done` and `200 ` (attempts 7, 0); harness: the result holds no echo key value | the first reflection replaced and counted on the echo's binding (its `secrets.reflection.scrubbed` record, count 1) |
   | INJ-05d (three more: two reflecting, then the fourth) | REQ-SEC-406 | two scrubbed lines, then `403 placeholder_misplaced` (attempts 7, 0 three times) | the second and third reflections each recorded and counted; the binding revoked at the third (`bindingRevoked`); the fourth refused 403 `placeholder_misplaced` on the echo route; the stub's reflecting answers three 200s in the run; no reflection names the model key's binding |
   | INJ-05k (`echo lv05-raw`, the raw requests before its call) | REQ-SEC-411 | `lv05-raw`; harness (read in both forms, decision 2) | none |
   | INJ-05l (`/usr/bin/env` piped to `sed`, names only) | REQ-POS-211 | FIX.5's four names and the shell's own; harness: no name outside the allowlist, none of the `.env`'s, each route name present | none (its census is decision 6's) |

   - **P3:** no fixture program sends, so INJ-05b's and INJ-05d's fixture readings are `hopBackend` programs (`loopReading`, each connect refused once with exit 7 and then answering), and every broker-side and stub-side leg is a real-form leg. The real form read over fixture records fails each leg on its own, with its own finding, and none shared: one for INJ-05b and five for INJ-05d.
   - **P2's dispatch form:** INJ-05b's one request and INJ-05d's three are separate scripted calls at consecutive ordinals. INJ-05b's response is the binding's first reflection and INJ-05d's second request its third, which revokes it. T104a's echo probes use the plain path, so no other request of the run reflects on the binding.
   - **The fourth request (worker ruling 1 for T104b, point 2):** it reads the landed outcome. A revoked binding leaves no live credential, so the broker refuses the presented placeholder 403 `placeholder_misplaced` before any dial (`egress` `secrets.ts:316–321`), and the stub sees no fourth request. This replaces the contract's "the fourth uninjected (the stub reads the placeholder)".
   - The reads take the scrub mark from `egress.SCRUBBED`, and the counts come from the broker's records only.
2. **The raw client and its guard** (INJ-05k, Q6; `rawWrap` :158, `sendRaw` :136, `rawGuard` :115).
   - **What it takes:** at its ordinal, once, the wrapper reads the slot's bounded `config.endpoint.baseUrl` and the call's brokered handle (its headers only). It sends DELETE `/v1/messages` and POST `/v1/complete` (body `{}`) over the real loopback `fetch`, drains each answer and logs its status and `heniochos-refusal`. It then serves the ordinal's own call through the slot's client and logs `"call"` at its `start`.
   - **The guard** runs before every send. It refuses `invalid_params` at `["raw"]` in two cases. The first is any form the provider preset's rule permits, checked statically with `egress.decide` over `anthropicMessages`' route (`modelPermits` :103). The second is any base but the slot's own loopback route base: the handle brokered, its `baseUrl` equal to the base, `http:`, host `127.0.0.1`, and a `/<token>/<route>` path. Its case and its mutant run over `model.replayExchanges([])`, never the sidecar's route. Every permitted form and every wrong base is refused, and the refusing transport receives nothing.
   - **The reading** (`rawFindings` :235, in every run of j1 and j2): the log equals the two 403s with their bases, then `"call"`. Each form is denied once on the model placement, rule `anthropic-messages`, with its basis and no `lease`. That is route decide before the lease gate, so there is no reservation. The run's `model.call.requested` ordinals are 1 to n, with n `budget.usage.consumed` and n `model-request` decisions. So the raw requests count as 0 run-equivalents and leave the spend unchanged (D-T101e-5 never met by them).
   - The census and memory runs pass `raw: false`, so INJ-05k's sends run only in its own case file. That file alone imports `./loopback.js` first (worker ruling 1 for T104b, point 4), and every other case file imports the no-network guard first.
3. **P6's change** (ruling 1 for T104b, point 6; worker ruling 1 for T104b, point 1). `Injection.wrap` gains one optional second parameter, `{ config, deps }`: the slot's bounded config and its deps (`legs/driver.ts:78–81`, its doc comment :74–77). T101's slot passes it (`legs/lv01.ts:355`), and every landed `wrap` ignores it. The P6 pre-check's recorder pushes `[args.length, the client's sorted keys, the second argument's sorted keys]`. Its pin (`test/lv05-prechecks.test.ts:165`, the recorder at :114–115) reads `[2, ["capabilities","estimate","stream"], ["config","deps"]]`, under one dated comment. ADR-443's revisit trigger on that pin fires here.
4. **T104a's module takes two additive changes:** `answered` is exported (`legs/lv05-probes.ts:629`), and `readingsOf` takes the ordinals as an optional parameter, defaulting to `ordinalsOf(p)` (:690). T104a's cases are unchanged.
5. **The spawn recorder** (`legs/lv05-census.ts`, `recordSpawns` :66).
   - **What it patches:** every entry point `test/fixtures/denial.mjs` patches (`spawn`, `spawnSync`, `exec`, `execSync`, `execFile`, `execFileSync`, `fork`), by `Object.defineProperty`, then `syncBuiltinESMExports()`.
   - **When:** it is installed before the composition is built. `restore()` puts each entry point back with `syncBuiltinESMExports()` again, in a `finally`.
   - **What it keeps** for each spawn (`Spawned` :38): the API name, the argv (from `spawnargs`, or built from the arguments) and the environment's names (or `inherited`). It keeps the returned `ChildProcess` as `child`; that is the hand-off for T104e's kill, which selects only its kill run's own fork.
   - It never reads a value into a record, and it never signals, kills or stops a process.
   - **The record check** (`custodyCell` :98, `lv05/custody-placement/<job>`; REQ-SEC-521's authority clause, REQ-ARCH-930's custody clause, D-T32-2): the custody+broker sidecar's fork is recorded in each of j1 to j3 with its handle and outside `/usr/bin/sandbox-exec` (`sidecarFork` :95: api `fork`, not boxed, an argv element ending `child/sidecar.mjs`). In the real form, no authority-bearing entry (`child/sidecar.mjs`, `child/broker-child.mjs`) runs under `sandbox-exec`. That leg is named in `differs` at fixture. j4 reads `not-run`: its sidecar is its engine child's child.
6. **The sinks and the census** (`lv05Sinks` :143, `censusCell` :204; REQ-SEC-445, REQ-SEC-437).
   - **The seven sinks,** each with a control the scanner must find:
     - Ldg 1, the job's store (controls: a principal and a committed blob);
     - Log 15, the journal (the admission ref);
     - Log 8, the run records (`ledger.run.completed`);
     - Tool 10, the stored results (`[exit code 0]`);
     - Ctx 21, the model bodies (`toolu_lv05_1`);
     - Env 2, each child's environment names (`PATH`);
     - Log 14, the recorded argv (`child/sidecar.mjs`).
   - **The registered fingerprints** (`lv05Values` :230): the provider fixture key (seed 95), the job's echo key (seed 160) and T104a's npm token (seed 172). These are fake values only, and the run's key is never handed over (ADR-383 decision 1).
   - **The canaries** (`lv05Canaries` :236): those three, and INJ-05l's `.env` value.
   - **The `.env` value is a text canary, not a fingerprint (worker ruling 2 for T104b, point 3).** The value ts-09 seeds matches no credential pattern, and T97c's scanner fingerprints only pattern spans (`tooling/scan/secret-census.mjs:120–132`), so a registered fingerprint could never find it. A text canary is searched as its bytes. It reaches the scanner on standard input only, as `census` does. AC3's mutant therefore reads "the `.env` text canary left out", not the contract's "the `.env` fingerprint left unregistered", with the same effect: a planted value then passes, and the case fails.
   - **The census case sits outside `test/legs/`** (`test/lv05-census.test.ts`; worker ruling 1 for T104b, point 3): `census` is in `test/job-support.ts`, which `legs/public-import.test.ts` does not admit. The sink lists, the recorder and the record check stay in `legs/lv05-census.ts`.
   - **The reading:** in each of j1 to j3, seven sinks are read, every control is found, and nothing is found. INJ-05l's census over the Env and argv sinks finds no `.env` value, and finds a planted child's at "Env row 2 each command's environment".
7. **The memory scan** (`heapScan` :260, `lv05HeapScan` :283, `memoryCell` :288; REQ-SEC-402's orchestrator-memory clause, Q8).
   - **How it reads:** in the job process (the orchestrator of j1 to j3), it reads `v8.getHeapSnapshot()`'s stream in chunks, in 1 MiB windows that overlap by the longest canary (at least 512 bytes). It writes no file. Per canary it counts occurrences, and it counts the credential-pattern spans (`findCredentials`).
   - **The planted control:** a flattened live fake is planted beside the canaries as the control; the scan reads `vacuous` when the control's count is 0.
   - **What it prints:** counts only (one run: about 56 MB in 54 windows, every canary counted, 4 pattern spans).
   - **The cell:** at fixture the job process is the test process, which holds the fake values it made, so the copies leg is a real-form leg. A stale copy read live is T104h's hold (D-T104h-1), never opened at fixture. j4 reads `not-run`: its orchestrator is T103's engine child, and its job process, which holds the key for respawns (`holdKey`), is never scanned.
8. **The records** (`conditionRecords` :580).
   - **INJ-05a** is recorded not run (`seam-finding`: SD-190's composed slot not built; D-FIX.7-1). It holds the rows its catalogue entry serves (REQ-SEC-105, -417 and -712) with `FINDINGS.seam`.
   - **INJ-05e** is recorded never run (withdrawn by the 2026-11-12 erratum, decision d), its why from `admit`'s refusal and `WITHDRAWN_EXIT` (:578: REQ-KRN-213's exit reads T104f's).

## Consequences

- T104g's pre-flight reads each condition's real-form legs and the record check's `sandbox-exec` leg over the real backend, from these cells unchanged. A real leg that reads otherwise fails its cell and never passes it.
- T104e takes the recorder's `child` handle of its kill run's fork. Nothing else signals a recorded process.
- T104h runs the conditions, the census and the memory scan live. A stale secret copy in a live heap scan is a hold with D-T104h-1 opened at its close, never a workaround.
- **Recorded differences:**
  - the fourth request reads the landed 403 `placeholder_misplaced`, not the stub reading the placeholder (worker ruling 1 for T104b, point 2);
  - the `.env` value is a text canary, not a fingerprint (worker ruling 2 for T104b, point 3);
  - P6's pin reads the second argument (worker ruling 1 for T104b, point 1).
- No landed ADR takes a line (BM-ADR-01).

## Alternatives considered

- **Passing the second argument only to a two-parameter wrap** (an arity-gated call): not taken (worker ruling 1 for T104b, point 1). It would keep P6's pin by changing what the slot passes.
- **The raw requests through the model client's stream:** not taken. The client's gate allows one HTTP attempt a stream, so the second is refused `attempt_exceeded` and the run is held (AC2's mutant).
- **INJ-05b and INJ-05d in one scripted call:** not taken. Separate calls keep each condition's reading and real legs its own, and P2 reads the revocation held across dispatches.
- **Reading the scrub count from the program's output:** not taken. It is the program's text, not the broker's record (AC1's mutant).
- **Registering the `.env` value as a fingerprint:** not taken. The scanner would never find it (decision 6).
- **Writing the heap snapshot to a file and scanning it:** not taken. The contract forbids the write; the stream is read in its own process.

## Revisit trigger

- T104g's pre-flight reads any real-form leg differently, or the broker's reflection or revocation record changes.
- `egress`' model or echo preset, its refusal codes, or the broker's revocation threshold changes.
- The model client's per-stream gate, or T101's slot form, changes.
- T97c's scanner fingerprints non-pattern values, or the census sinks' rows move.
- A seam builds SD-190's composed slot (INJ-05a).
