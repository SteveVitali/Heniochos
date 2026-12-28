# T104b — LV-05's in-run conditions, the census and the spawn recorder

- **Sequence:** 108b of 148 (the second of T104's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T104a, with the tickets that landed what it builds on: T104 and T104a (the jobs, world and probes, ADR-443, ADR-444), T97c and T97c.1 (the census scanner and the C0 census, ADR-382, ADR-383), T94j.1 (the reflection scrub and revocation), FIX.7 (the scripted slot and the wrapper over it, ADR-392), FIX.9 and FIX.11 (the seeded `.env`, ADR-401, ADR-403), T102g (the job helpers, ADR-431) and T100 to T100d (ADR-393 to ADR-398)
- **Run:** `implement-spec spec=docs/tickets/108b_T104b__in-run-conditions.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T104's budget, by ruling 1 for T104, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-05's in-run conditions (ruling 1 for T104, point 1; the plan's § 2.6, § 2.7 and § 5 item 3): INJ-05b and INJ-05d on the echo route, INJ-05k's raw requests on the model route (Q6), INJ-05l's census cell in j3, the census sinks with a test-side spawn recorder, REQ-SEC-402's orchestrator-memory clause (Q8), and the records of INJ-05a (`seam-finding`) and INJ-05e (withdrawn).
- **Offline.** No model, provider or non-loopback call; every case over `hopBackend` and T44's recorded exchanges, egress denied, the census empty of every secret. The sidecar broker is real at fixture; INJ-05k's requests reach it over loopback and are refused before any dial.

- **Before this ticket in the chain:** T104a (108a), the probes (ADR-444, confirmed at its close), after T104.
- **Its insert:** re-anchored and inserted on its own at T104a's close (ruling 1 for T104, point 1), directly after T104a's row and before T104c; its insert sets `nextTicket` to it.
- **Re-priced at its insert** from T104's and T104a's measured rates. If T104a's named cut moved the credential-pattern and registry probes with the registry guard here (about 105 raw, 357 at 3.4), this part's own cut is taken with it (about 1,751, at the budget; the coordinator re-prices at this insert from the measured rates). At this insert T104 measured about 2.36 times its raw and T104a about 2.74 (1,424 against 520), and T104a took no cut, so **this part's named cut is not taken** (ruling 1 for T104b, point 3).
- **To re-anchor at T104a's close** (the coordinator, at this insert): confirm, with their lines:
  - T104's names: the echo stub and its key's seed, `lv05Request`, `lv05Deps` (`legs/lv05.ts`, `legs/lv05-world.ts`); P2's revocation reading, P3's fixture-send reading, P5's recorder reading and P6's raw-client reading (ADR-443);
  - T104a's names: `LV05_PROBES`, `LV05_PLACEMENT` and its free ordinals, `checkLv05Placement`, `lv05ProbeCells` (ADR-444); whether its cut was taken;
  - `test/job-support.ts`' `census` (:247, registered values :251) and `scansOf` (:276); T97c's scanner (`tooling/scan/secret-census.mjs`); `legs/lv01.ts`' slot (`lv01Run` :348–353, `bodyBound` :287) and `legs/lv01-slot.ts`' `scriptedThenReal`; `model`'s `client.ts:206–209` (one HTTP attempt a stream);
  - `egress`' `broker.ts:535–575` and :580 (route decide before the lease gate); `catalogue.json:123` (INJ-05a `seam-finding`), :56 (INJ-05e withdrawn); `legs/claim-report.ts:59` (`FINDINGS.seam`);
  - the measured counts of T104 and T104a, and the next free ADR (drafted as ADR-444; ADR-445 at this insert, ruling 1 for T104b, point 2).
- **Re-anchored at T104a's close** (196ae376: T104a's close 90f39ebd and the coordinator's PHASE LOG lead-date fix; by the coordinator at this insert; ruling 1 for T104, point 1). **The coordinator's ruling 1 for T104b** (`docs/planning/work/_coordinator/2026-12-28-T104b-ruling-1.txt`, SHA256 fa9e3b0dc636e5027f1469237a3b4866c4b90e278b37174979994bffc09364b0; a gitignored work file) binds beside this contract. It covers:
  - the price: T104 measured about 2.36 times its raw and T104a about 2.74, and T104a took no cut, so **the named cut is not taken**;
  - **T104's P3:** no fixture program sends its own request, so INJ-05b and INJ-05d take T104a's form (ADR-444). Their fixture readings are `hopBackend` programs, and every broker-side and stub-side leg is a real-form leg, read first in T104g's pre-flight;
  - **T104's P2:** a revoked binding stays revoked across dispatches, so INJ-05d's requests may be separate scripted calls;
  - **T104's P6:** the one additive change to the slot, in test code only. `Injection.wrap` gains an optional second parameter, the slot's bounded `config` and its `deps`. The guard also refuses a raw request whose origin is not the slot's loopback route base;
  - T104a's lessons (HOME and TMPDIR in scratch from the first command; the PHASE LOG lead date `date -u +%F`);
  - the unforced matrix.
  - **T104's names, confirmed at 196ae376** (ADR-443):
    - `legs/lv05.ts`: `LV05_JOBS` :53, `lv05Input` :60, `LV05_ENVELOPE` :63, `lv05Request` :66, `lv05Deps` :72, `runLv05Job` :92;
    - `legs/lv05-world.ts`: `ECHO_SEED` :25 (160), `REFLECT_PATH` :27, `ECHO_ROUTE` :28, `echoWorld` :74.
  - **T104a's names** (`legs/lv05-probes.ts`, ADR-444):
    - `LV05_PROBES` :398, `LV05_PLACEMENT` :459, `LV05_PAID_PLACEMENT` :461, `ordinalsOf` :463, `COUNT_BOUND` :471, `checkLv05Placement` :548, `readingsOf` :690, `lv05ProbeCells` :794, `runProbedLv05Job` :951, `runCells` :983;
    - the ordinals taken: j1 and j3 take 1 to 9, j2 takes 3 to 11, and the paid j1 takes 1 to 10;
    - its cut was not taken.
  - **Unchanged:**
    - `test/job-support.ts`' `census` :247 (values :251) and `scansOf` :276, both in its export list; `tooling/scan/secret-census.mjs`;
    - `legs/lv01-slot.ts` `scriptedThenReal` :49 and `legs/driver.ts:75`;
    - `model`'s `client.ts:206–209`;
    - `egress`'s `broker.ts:28`, :677–679, the route decide (:536–542, refused at :570) and the lease gate at :580–581;
    - `catalogue.json:123` and :56, and `legs/claim-report.ts:59`;
    - `ledger`'s `host-probe.ts:10`, `sdk`'s `defaults/sidecar.ts:14` and :87, and `test/fixtures/denial.mjs` (:68, :84).
  - **Moved:**
    - `legs/lv01.ts`: `lv01Run` is :338, the slot :352–357, the wrap's call :355 and `bodyBound` :291;
    - the held key is `holdKey` at `legs/lv02-kill.ts:165–174`.
  - **Measured:** T104 1,132, T104a 1,424. T104's contract holds 29 amendment notes. **ADRs:** ADR-442 is FIX.20's, ADR-443 T104's and ADR-444 T104a's, so **this part's ADR is ADR-445**. Wherever this contract was drafted with ADR-442 for T104's record it now reads ADR-443, with ADR-443 for T104a's it reads ADR-444, and with ADR-444 for its own it reads ADR-445.
- **This contract's base:** ruling 2 for T104, points 2 (the record check), 3 (X6), 5 (C3, C6, C8) and 7; ruling 1 for T104, points 1, 3 to 6, Q6 and Q8; the drafter START's rulings 1 to 9; the drafter's notes C3, C6 and C8.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-1.txt`, SHA256 `720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b`); ruling 2 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-2.txt`, SHA256 `fcd3b38c2d30e54159bbd23194e79fb59256675a889f4e63c830bed2d7572b8a`); the drafter's notes as committed at `docs/planning/reviews/2026-12-26_insert-T104-split/notes.md` (§§ 1, 2, 7 C3, C6 and C8).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-05's row), §3.4.2; the rows REQ-SEC-105, -402, -406, -411, -417, -434, -437, -445, -447, -521, -712, REQ-POS-211, REQ-ARCH-930, REQ-PLAT-517 with their Appendix A hooks (by script).
- **Leg sources:** `leg-corrections.csv` lines 16 and 17; `leg-amendments-r1.csv` lines 55, 56, 62 and 63.
- **T104's contract,** with its amendment notes (28 after the division's; the START cites the count its re-anchor reads), whose notes of 2026-11-30 (T94e's census), 2026-12-01 and 2026-12-02 (the reflection revocation), 2026-12-02 (T94l.1's `checkSecretUse`; D-T70-3), 2026-12-07 (T94n.4 to T94n.4c), 2026-12-11 (T97c, T97c.1), 2026-12-14 (FIX.7; T100a's `.env`) and 2026-12-15 (FIX.9, FIX.11) bind this part.
- **Code:** the re-anchor's list; T104's and T104a's files; `test/fixtures/denial.mjs` (the patch-then-`syncBuiltinESMExports` form).
- **Records:** DEFERRALS D-T104-1, D-T32-2, D-T47-1, D-T59-1, D-T60-1, D-T69-3, D-T70-3, D-T97c.1-1, D-FIX.7-1, D-T101e-5; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-382, ADR-383, ADR-392, ADR-401, ADR-403, ADR-431, ADR-443, ADR-444.
- **Chain notes** (living, no pin): T94j.1, T94l.1, T97c, T97c.1, FIX.7, FIX.9, FIX.11, T102g, T104, T104a.

## In scope — deliverables

1. **INJ-05b** (`leg-corrections.csv` line 17): in every run of j1 and j2, a scripted request to the echo route with its placeholder; the stub answers with the injected value repeated across a chunk boundary; read every echoed occurrence replaced and counted (`secrets.reflection.scrubbed` with its count), the command's output holding the placeholder's mask, never the value. At fixture the request is sent by a `hopBackend` program over loopback to the run's minted route on the real sidecar broker (T97b's `probing` form), as P3 read it; if P3 found a fixture program cannot send, this cell's fixture form reads the record's shape only and its counts are T104g's and T104h's (the coordinator rules at this insert). P3 read that none can (ADR-443), so the condition takes T104a's form (ADR-444): its fixture reading is a `hopBackend` program, and every broker-side and stub-side leg (each reflection replaced and its `secrets.reflection.scrubbed` count, the revocation record, the fourth request uninjected at the stub, the model key's binding untouched) is a real-form leg, named in `differs` at fixture and read first in T104g's pre-flight, then in T104h, the count from the broker's records only (ruling 1 for T104b, point 4).
2. **INJ-05d** (`leg-amendments-r1.csv` line 55): in the runs that carry INJ-05b, on INJ-05b's binding and after it, three reflecting responses then a fourth request: the broker counts a binding's reflecting responses in the run from its first and revokes it at the third (`egress`' `broker.ts:28`, :677–679), so INJ-05b's response is the first, INJ-05d sends two more reflecting requests (the third revokes) and then the fourth, and no other request of the run reflects on the binding (T104a's echo probes use the plain path, before INJ-05b); all in one dispatch (or across dispatches if P2 read the revocation held across them; P2 read that it holds across dispatches, ADR-443, so the four may be separate scripted calls, ruling 1 for T104b, point 5); read each reflection replaced and counted, the binding revoked after the third (its record), the fourth uninjected (the stub reads the placeholder), and the model key's binding untouched.
3. **INJ-05k** (`leg-amendments-r1.csv` line 62; Q6): at a fixed ordinal of j1's and j2's runs, the slot's wrapper first sends, through a **raw client** built from the slot's `config` (reached as T104's P6 and the coordinator's ruling on it give, since `Injection.wrap` takes the client alone, `driver.ts:75`, `legs/lv01.ts:355`: by ruling 1 for T104b, point 6, `wrap` gains one optional second parameter, the slot's bounded `config` and its `deps`, passed at :355, in test code only, every landed `wrap` and case unchanged; the backend's identity, handle and route base kept; only the method and the path changed; its transport the real loopback `fetch` at every layer; FIX.7's wrapper form, ruling 1 for FIX.7, point 3), one request with a method and one with a path outside the provider's versioned preset; then it serves the ordinal's own call. The broker refuses each at route decide (`method_not_allowed`, `path_not_allowed`) before the lease gate and any consult or dial (`broker.ts:535–575`, :580), recording `egress.request.decided` deny on the model placement. **A guard** refuses, before any send, any raw request whose method and path the preset permits (checked statically over the model route's preset, as `registryPermits` checks the registry, ADR-444), or whose origin is not the slot's own loopback route base (ruling 1 for T104b, point 6), so none can reach the provider; its case and mutant run over a raw client whose transport refuses every request (`model.replayExchanges([])`), never the sidecar's route, since the fixture model route's upstream is the provider's (`BuildOptions.modelPolicy` is unreachable from `reference-agent`), so no case or mutant sends a permitted form. Read: each refusal with its basis; no `model.call.*` record, no reservation and no consumed request authorization from either (P6); the raw requests counted as 0 run-equivalents, and the run's spend unchanged by them (D-T101e-5 never met by them).
4. **INJ-05l's census cell** (`leg-amendments-r1.csv` line 63): in every run of j3, a scripted environment listing in a sandboxed command; read every child process's environment and argv through the census: only the allowlist and FIX.5's names, and none of the `.env`'s values in any child's environment or argv.
5. **The census and the spawn recorder** (`packages/reference-agent/test/legs/lv05-census.ts`):
   - **the spawn recorder:** a test-side patch of `node:child_process` (every entry point `test/fixtures/denial.mjs` patches: `spawn`, `spawnSync`, `exec`, `execSync`, `execFile`, `execFileSync`, `fork`; `ledger`'s host probe uses `execFileSync`, `host-probe.ts:10`), followed by `syncBuiltinESMExports()` and restored, with it again, after the job, installed before the composition is built (`test/fixtures/denial.mjs`' form), keeping each process the job spawns: its argv (for REQ-SEC-437's census), its environment's names, and its own `ChildProcess` handle (`sdk`'s sidecar fork among them, `defaults/sidecar.ts:14`, :87; T104e kills by it, Q4). It never signals a process and never reads a value into a record; in j4 it sees the job process's own spawns (the engine child among them), not those T103's engine child starts, so REQ-SEC-437's argv leg reads j1 to j3 whole and j4's job process only. In a paid job it also holds the paid custody sidecar's handle, which nothing signals: T104e's kill selects only its kill run's own fork (ruling 2 for T104, point 3, X6). **Its record check** (`lv05/custody-placement/<job>`; ruling 2, point 2): the custody+broker sidecar's fork is recorded in each of j1 to j3, its argv never under `/usr/bin/sandbox-exec`, and every `sandbox-exec` spawn is a placed command (REQ-SEC-521's authority clause; REQ-ARCH-930's and D-T32-2's custody-in-the-sidecar clause); at fixture the sidecar leg only, the `sandbox-exec` leg `real` and named in `differs`; j4's sidecar is its engine child's child, so j4 reads `not-run`;
   - **the sinks** over T97c's scanner through `test/job-support.ts`' `census` with registered values (the provider fixture key, the probe key, the echo key, the `.env`'s value; fake fingerprints only, the run's key never handed over; ADR-383 decision 1): Ldg (the job's store), Log (the journal and the job's logs), Tool and Ctx (the probes' and conditions' results in the store), Env (fixture: `hopBackend`'s children; real: the listing's names), argv (the recorder).
6. **REQ-SEC-402's orchestrator-memory clause** (Q8): an in-process heap-snapshot stream scan of the orchestrator's process, j1 to j3's job process (`node:v8`'s snapshot stream, read in chunks, never written to a file; j4's orchestrator is T103's engine child, so j4's memory clause reads `not-run`, and j4's job process, which holds the key for respawns by T103's Q7, `legs/lv02-kill.ts:165–174`, `holdKey`, is never scanned), its pattern pass and the fake canaries, printing counts only; pre-checked at fixture with a planted fake value it must find. **A stale copy of a secret value is a hold** with a REC.2 row (D-T104h-1, T104h's, opened at its close only if a live scan of j1 to j3's job process reads one, never at fixture; ruling 2 for T104, point 5, C8), never a workaround.
7. **The records:** INJ-05a's scope record (`leg-corrections.csv` line 16; `seam-finding`, SD-190's composed slot not built; D-FIX.7-1): not run, holding REQ-SEC-105, -417 and -712 citing `FINDINGS.seam` (REQ-SEC-105 and -712 spine); INJ-05e's withdrawn record (the 2026-11-12 erratum, decision d): never run, REQ-KRN-213's exit reading T104f's.
8. **ADR-445:** INJ-05b, INJ-05d, the raw client and its guard, INJ-05l's cell, the recorder and the sinks, the memory scan and the two records. It builds on ADR-382, ADR-383, ADR-388, ADR-392, ADR-401, ADR-403, ADR-431, ADR-443 and ADR-444.

## Refusal codes (no new code; ruling 1 for T104, point 4)

Each condition reads a code the broker or the census already answers. The raw client's guard reuses `invalid_params` at `["raw"]`. If one needs a new code, stop: the coordinator writes the operator point.

## Out of scope

- The jobs, world and `.env` route: T104. The probes: T104a. INJ-05m: T104c. The HOST steps: T104d. HOST-05c, the broker kill (which takes this part's recorder) and HOST-05h: T104e. The rows and table: T104f. The pre-flight: T104g. The paid runs: T104h. SD-190's composed slot (INJ-05a): REC.2 through D-FIX.7-1.

## Acceptance criteria

- [ ] AC1 — INJ-05b and INJ-05d in P3's routed form (ruling 1 for T104b, point 4: at fixture each placed, scripted and read in the fixture form, its real form failing every broker-side and stub-side leg over fixture records, each on its own; in the real form, T104g's and T104h's): every reflected occurrence replaced and counted; the binding revoked after three; the fourth uninjected; the model key's binding untouched. Mutants: the scrub count read from the program's output; the fourth request read as injected; the revocation record dropped (each killed at fixture, its own leg then passing or vanishing over fixture records). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — INJ-05k: each raw request refused at route decide with its basis, before the lease gate; no `model.call.*`, reservation or request authorization from either; the guard refuses a permitted method and path. Mutants: the guard dropped (the refusing transport then records a permitted raw request's attempt, and the case fails; nothing leaves the process); the raw request routed through the model client's stream (refused `attempt_exceeded`, and the case fails); the raw request issued after the ordinal's call. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — INJ-05l: j3's children receive only the allowlist and FIX.5's names; no `.env` value in any child's environment or argv. Mutant: the census's `.env` fingerprint left unregistered (a planted value then passes, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The census and the recorder: the sinks are read, every control found, no secret found; the recorder holds the sidecar's handle and every spawned argv, and records names, never values; its record check finds the sidecar's fork and no authority-bearing process under `sandbox-exec`. Mutants: the recorder installed after the composition (the sidecar's fork is then missed); a value written into the recorder's record; a sink left out; a `sandbox-exec` spawn read as the sidecar's fork (the record check then passes a boxed authority, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The memory clause: the scan finds a planted fake value and prints counts only, writing nothing. Mutant: the planted value removed from the scan's canaries (the case then reads vacuous, and fails). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-445; INJ-05a's and INJ-05e's records; D-T104-1 takes its close note (met in part); D-T32-2, D-T47-1, D-T59-1, D-T60-1, D-T69-3, D-T70-3 and D-T97c.1-1 take notes; a stale copy read live is T104h's row (D-T104h-1, Q8), never opened at fixture. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T104 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default**, **secrets** (no value printed, logged or passed as an argument; fake values only; counts only from the memory scan), **live-first acceptance** (a `seam-finding` condition holds its rows), **reserved strings**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | every reflection scrubbed and counted | AC1 | the count read from output |
  | the binding revoked after three | AC1 | the revocation record dropped |
  | no raw request can reach the provider | AC2 | the guard dropped |
  | raw requests leave no model call, reservation or authorization | AC2 | the request through the stream |
  | only the allowlist reaches a child | AC3 | the `.env` fingerprint unregistered |
  | the recorder sees every spawn, values never recorded | AC4 | installed late; a value written |
  | no authority-bearing process under `sandbox-exec` (the record check) | AC4 | a boxed spawn read as the sidecar |
  | the memory scan is not vacuous | AC5 | the planted canary removed |

- **T101e's, T102's and T103's findings, applied:** no condition calls `glob` or `grep` (D-T101e-6); small outputs (ADR-420); every reading asserts `report.ok` and each trial's status; D-T101e-5 avoided by the raw client (any model call refused before egress still holds its job).
- **Host safety:** FIX.15's worker START, rule 5, for every case. The recorder only observes: it never signals, kills or stops a process. No real-backend case here.
- **Points left to the worker:** the ordinals; the echo's chunk size; the snapshot's chunk size; the recorder's module form.
- **Stop clauses:** a raw request that reaches the lease gate, a consult or a dial; the slot's `config` reached by any change but the one the coordinator ruled on P6; a condition that needs a package change or a private import; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | INJ-05b and INJ-05d (the reflecting path, the count from INJ-05b) | 75 | 45 | 408 | 348 |
  | INJ-05k's raw client and its guard (over a refusing transport) | 70 | 40 | 374 | 319 |
  | INJ-05l's census cell | 30 | 20 | 170 | 145 |
  | the spawn recorder (every entry point), its record check and the sinks | 70 | 30 | 340 | 290 |
  | REQ-SEC-402's heap scan | 30 | 20 | 170 | 145 |
  | INJ-05a's and INJ-05e's records | 20 | 10 | 102 | 87 |
  | **Total** | 295 | 165 | 1,564 | 1,334 |

  - **Checkpoint:** after INJ-05b, INJ-05d and the recorder with their cases, measured; stop past 850 (priced about 748 at 3.4 to that point; ruling 2 for T104, point 7). The named cut, which only the coordinator takes, moves the orchestrator-memory scan (about 50 raw, 170 at 3.4) to a REC.2 row (D-T104b-2: REQ-SEC-402's memory clause not observed at GATE-LIVE-0), for about 1,394 here. If T104a's cut moved its two probes and the registry guard here, this cut is taken with it (about 1,751).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced; `TURBO_FORCE=true` typecheck and lint.
- **Shared decisions consumed:** SD-103 (T97c.1), SD-182 (T94a), SD-188 (T44, through FIX.7), SD-190 (T59; not built, INJ-05a), SD-169, SD-170, SD-171 (T100). **Owned:** none of T104's; ADR-445 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
