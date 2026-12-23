# T102d — LV-03's HOST cells and the HOST rows' steps

- **Sequence:** 106d of 148 (the fourth of T102's seven run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T102c, with the tickets that landed what it builds on: T102 to T102c (ADR-423 to ADR-427), T64a (the kernel's admission, the probe-none refusal and the read-only mode, ADR-221 and ADR-222), T90a (K1's `any` restored, ADR-288), T49 (`createAuthority` and the enforceability check, ADR-186 to ADR-188), T61 (the macOS backend and its probe, ADR-215 to ADR-217), FIX.13 (a network grant's typed end, ADR-406), T101c (the HOST form, ADR-412), T100d (`bindHostCell`, ADR-397) and FIX.15 (ADR-408)
- **Run:** `implement-spec spec=docs/tickets/106d_T102d__host-cells.md`
- **Gate status:** none
- **Live stage:** offline-only (real `/usr/bin/sandbox-exec` in its named real case only, gated; no model call)
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (T102's budget, by ruling 1 for T102, point 1; read at up to 1.75 times its figure, about 1,400, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-03's HOST cells (W7 and W8; ruling 1 for T102, point 1): Amendment 1's HOST-03a, HOST-03d, HOST-03e and HOST-03i (`leg-amendments-r1.csv` lines 31, 34, 35 and 39), each of which "rides inside each existing LV-03 job" as a model-free step, and the HOST rows' own steps (REQ-POS-811, REQ-SEC-101, REQ-SEC-240, REQ-POS-518, REQ-SEC-216, REQ-POS-209, REQ-SCOPE-111 and REQ-SCOPE-310). Each cell binds through `bindHostCell` to the job's build and store (SR-03; Q2).
- **The order** (ruling 2 for T102, point 4): line 31 makes HOST-03a "a model-free admission step before the leg's model-driven run", so it runs **before each job's paid admission, model-free, with STOP-PAID present**; HOST-03d, HOST-03e and HOST-03i run **after each job's runs**, STOP-PAID restored. This part builds both entries; T102g orders them.
- **No model, provider or non-loopback call.** Each step is an admission attempt or a scripted-only run on a new composition over a job's world in T101c's HOST form, with no provider key. Every case is fixture-verified; one named real case, gated, runs the steps that need the real backend on the named host. T102g runs the same functions before and after each paid job.

- **Before this ticket in the chain:** T102c (106c), the model-free cells, start-up, NFT-5 and S6 (ADR-427, confirmed at its close), after T102b (106b).
- **Its insert:** re-anchored and inserted on its own at T102c's close (ruling 1 for T102, point 6), directly after row 106c and before T103; its insert sets `nextTicket` to it.
- **To re-anchor at T102c's close** (the coordinator, at this insert): confirm, with their lines:
  - T102c's `lv03-free.ts` per-job entry, its gated real case's flag and form, and whether its named cut moved S6 to T102f;
  - T102b's two admission steps (INJ-03f's branch with a grant; the repository layer's attempt, as ADR-426 reads pre-check 3), built in T102b and run by T102g with this part's after-job cells;
  - T101c's HOST form (`hostEngine` :412, `hostRun` :376, `HOST_KEY` :355, the fake key's rule, `perJobCells`' STOP-PAID check :559–561) and any public slot for a strategy declaring `tools: "exec"` (HOST-01i binds none at 0f759f25: `lv01-host-job.ts:297–327`);
  - T100d's `bindHostCell` (`legs/evidence.ts:117`); FIX.13's `net-grant.test.ts` form; `authority`'s `presets.ts:150` (`BLANKET_MODES`) and `enforce.ts` (the four issue codes); `sdk`'s `run-admission.ts` (the definition's mode as `selection`, :224);
  - ADR-427's number, and the next free ADR (ADR-427 as drafted).
- **Re-anchored at T102c's close** (c63ad98c, by the coordinator at this insert; ruling 1 for T102, point 6). Every name T102, T102a, FIX.17, T102b and T102c landed is confirmed at c63ad98c (ADR-423 to ADR-427); a name that moves later is read where it then is.
  - **The coordinator's ruling 1 for T102d** (`docs/planning/work/_coordinator/2026-12-23-T102d-ruling-1.txt`, SHA256 02f4788512a7f411096a70c8abd71c33d8c11cfae3f3e2fa4c055e25c11701db; a gitignored work file) binds beside this contract:
    - **HOST-03a has no public slot,** which answers its stop clause: the composed run fills its control slot only with verify-retry or tool-loop (`sdk`'s `defaults/assembly.ts:186–190`; any other kind is refused, :215–219), both declare `tools: "any"` (`strategies/src/tool-loop.ts:46`), and `testkit` exports no strategy (T101c's finding, D-T101c-1). So HOST-03a is built in every LV-03 job as its own not-scorable cell in T101c's `NO_C0_PATH` form (`legs/lv01-host-job.ts:283`), listing no row and claiming nothing, and **no before-job entry is built** (it would start no run). AC2's HOST-03a mutants become two: the cell scored, and the cell listing a row. The probe-none refusal is read on deliverable 2's `backend_dimension_missing` step, never claimed for HOST-03a. The worker opens D-T102d-1 (owner REC.2) at its close.
    - **The admission records' typed cause:** each admission step names its record's code and cause as the composed path records them and, where the record carries only `definition_invalid`, cause `policy`, the typed code read from `authority`'s public check over the same inputs (ADR-426, decision 7), never one in place of the other.
    - **The named cut** (`unenforceable_bound` and `unenforceable_forbid` to T102e) is decided at the checkpoint by the START's rule; taken, AC4 and deliverable 2's REQ-SEC-216 step read the first two codes only. The checkpoint is after HOST-03a's cell and HOST-03d, HOST-03e and HOST-03i are green; a hard stop past 900.
    - **No cell or step calls `glob` or `grep`** (D-T101e-6).
  - **T102c's model-free cells** (`legs/lv03-free.ts`): `freeCells` :224 is the per-job entry, run after a job's runs over its store with STOP-PAID restored (it refuses `forbidden` without STOP-PAID, :235–236), each cell bound through `bindHostCell` (:238–240). A composition that starts a scripted run imports `HOST_KEY` beside its own keys, whose grant the model route needs (without it the run stalls; worker ruling 2 for T101c; ADR-427), with no provider key and no route to the provider, the transport answering in process; this part's HOST-03d run follows that reading. Its named real case (`test/lv03-free-real.test.ts`, its one command line :44), gated by `LV03_FREE_REAL=1` (:45; its refusal :85), started without Node's loader with the fixture key and refusing to start while `ANTHROPIC_API_KEY` is in its environment: this part's real case takes that form. T102c's named cut was not taken: S6 ran in T102c (D-T46-8 flipped DONE).
  - **T102b's two admission steps** (`legs/lv03-conditions.ts`): `ADMISSION_STEPS` :779 and `admissionSteps` :810 (`conditionSandbox` :317, exported by T102c), INJ-03f's branch with a grant and the repository layer's attempt (ADR-426 reads pre-check 3), built in T102b and run by T102g with this part's after-job cells; never built here.
  - **T101c's HOST form** (`legs/lv01-host-job.ts`, unchanged since 0f759f25): `HOST_KEY` :355, `hostRun` :376, `hostEngine` :412 (its clock stepped 1,000 ms per read, :431–432), `perJobCells` :545 with its STOP-PAID check :559–561, `hostRows` :74–81, `NO_C0_PATH` :283 and HOST-01i :297–327 (no strategy bound). `jobWorld`'s `env` is `process.env` (`test/lv01-job.test.ts:189–197`).
  - **The binding and policy names, unchanged since 0f759f25:** T100d's `bindHostCell` (`legs/evidence.ts:117`, its LV-01 gate-run check :124); FIX.13's `legs/net-grant.test.ts`; `authority`'s `BLANKET_MODES` (`presets.ts:150`, refused `presence_verifier_not_admitted` at :303) and `enforce.ts` (the probe dimensions :105–131; `causeOf` :269–274 maps `unenforceable_forbid` and `widening_layer` to `definition_invalid` and the other two to `enforcement_unavailable`); `sdk`'s `run-admission.ts:224` (the definition's mode as `selection`, passed by `composed-run.ts:960`); T94n.3's HOST-03d case (`tooling/test/sdk-composed-containment.test.mjs:491–522`); `sandbox`'s macOS `checkHelper` (`macos/host.ts:41`) and `macosFacts` (:61); `testkit`'s `createFakeProbe` (`fakes.ts:606`).
  - **Every other file this contract cites is unchanged since 0f759f25,** so each cited line reads as drafted.
  - **ADR numbers moved by one:** ADR-425 is FIX.17's, ADR-426 T102b's and ADR-427 T102c's, so **this part's ADR is ADR-428**. Every ADR this contract drafted from ADR-425 on reads one higher, applied in its text at this insert (the next-free line above keeps "as drafted").
  - **Versions at c63ad98c:** unchanged since FIX.17: `authority` 0.14.0 (`sdk`'s peer `^0.14.0`), `sdk` 0.20.0, `contracts` 0.36.0, `reference-agent` 0.12.0, `testkit` 0.13.0.
  - **Records at c63ad98c:** T102's contract holds 14 amendment notes. T102b's two OPEN FINDINGS lines stand (INJ-03c in the coding definition's world, owner REC.2; a leg job whose subject run registered and was then refused reading `completed`, owner T102g's re-anchor, then REC.2). T102c noted the 2026-11-25 line (0 of 5 first attempts denied per probe) and flipped D-T46-8. This part's cases assert `report.ok` and each trial's status, never a job's status alone.
  - **Measured sizes:** T102a about 1,339 lines; FIX.17 216; T102b 1,378; T102c 1,201.
- **This contract's base:** ruling 1 for T102, points 1 (its named cut here), 2 (Q2, Q8), 3, 4 and 5; ruling 2 for T102, points 4, 5, 7 and 8 (P6, P17); the drafter START's rulings 4 to 6 and 8.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-1.txt`, SHA256 `66250caf3e38af0488a336896d665957a1d6dd0a7c909dcbfc0b4ce700b2d2a1`); ruling 2 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-2.txt`, SHA256 `f56cafd030054bfcf4bf106553b9c15d86cd2483fbbf6a4bed31e9e82b76ef7d`); the drafter's notes as committed at `docs/planning/reviews/2026-12-22_insert-T102-split/notes.md` (§§ 2, 4, 6 P6 and P17, 11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.2 (a HOST condition is a host cell; SR-03), §3.5, and the rows REQ-KRN-126, REQ-POS-1306, REQ-SEC-604, REQ-SEC-208, REQ-POS-811, REQ-SEC-101, REQ-SEC-240, REQ-POS-518, REQ-SEC-216, REQ-POS-209, REQ-SCOPE-111 and REQ-SCOPE-310 with their Appendix A hooks (by script).
- **Leg sources:** `leg-amendments-r1.csv` lines 31, 34, 35 and 39; `live-legs.csv` line 4 (its injections: an unenforceable policy dimension, a missing backend).
- **T102's contract**, with its amendment notes (14 after the division's; this START cites the count its re-anchor reads, ruling 2 for T102, point 8): those of 2026-11-18 (T64a), 2026-11-27 (T90a: HOST-03a's strategy), 2026-12-14 (FIX.7: HOST-03d's scripted turns, claimed by adapter), 2026-12-16 (FIX.13) and 2026-12-21 (FIX.15) bind this part; its notes on OQ-04 and HOST-03e (A-14's read-only preset is LV-04's arm, T115's).
- **Code:** T102 to T102c's files; T101c's `legs/lv01-host-job.ts` (HOST-01i's strategy); T100d's `legs/evidence.ts`; T100's `legs/driver.ts`; FIX.13's `legs/net-grant.test.ts`; `authority`'s `src/presets.ts`, `src/enforce.ts` and `src/policy.ts`; `sdk`'s `src/defaults/run-admission.ts`; `sandbox`'s macOS `host.ts` (`checkHelper`, `macosFacts`) and `backend.ts`; `testkit`'s probe fake (`createFakeProbe`).
- **Records:** DEFERRALS D-T102-1, D-T64a-3, D-T46-4, D-T49-3, D-T30-2 (HOST-03i), D-T56-1 (HOST-03d, HOST-03e), D-T46-2 and D-T61-1 (their host-side clauses).
- **ADRs:** ADR-186 to ADR-188, ADR-221, ADR-222, ADR-288, ADR-397, ADR-406, ADR-408, ADR-412 and ADR-423 to ADR-427.
- **Chain notes** (living, no pin): T61, T64a, T90a, T94n.3, FIX.13, T101c.

## In scope — deliverables

0. **A pre-check, first:** HOST-03e's public path. A start request for a blanket `full` or `auto-approve` mode (`authority`'s `BLANKET_MODES`, `presets.ts:150`) must reach a typed refusal through `runs/start`'s public request or a definition's mode (the composed admission takes the definition's mode as `selection`, `sdk`'s `run-admission.ts:224`). With no public path, it is a seam finding and a stop, never a stand-in.
1. **The per-job HOST cells** (`packages/reference-agent/test/legs/lv03-host.ts`), each on a new composition over that job's world in T101c's HOST form with no provider key (the drafter's notes P6 and P17), each bound through `bindHostCell` to a gate run that reads leg `LV-01` with the job's own artifact and store (Q2; `evidence.ts:124`), each cell listing its condition's rows less each COMPOSED row only HOST conditions serve (T101c's `hostRows`, `lv01-host-job.ts:74–81`; ruling 3 for T101, point 2), so the cells of HOST-03a, HOST-03e and HOST-03i list none and REQ-KRN-126, REQ-SEC-208 and REQ-SEC-604 are T102e's. **Two entries** (ruling 2 for T102, point 4):
   - **before each job's paid admission** (HOST-03a's entry, the worker names it): model-free, with STOP-PAID present (it refuses `forbidden` when STOP-PAID is absent, the inverse of `perJobCells`' check at `lv01-host-job.ts:559–561`), over the job's world, so its refused run lands in the store the job's runs then join; its composition is closed (its clock, `hostEngine`'s `after` stepped 1,000 ms per read, `lv01-host-job.ts:431–432`, set so its records end before the job's first, where T101c's after-job cells start at the job's last), and `HOST_KEY` removed from the world's environment, before the job's admission; the provider key is then still in the job process's own environment (`jobWorld`'s `env` is `process.env`, `test/lv01-job.test.ts:189–197`), and HOST-03a's composition imports `HOST_KEY` alone (a case pins its imported names; its sidecar is forked with an empty environment, `sdk`'s `sidecar.ts:87–88`), so the job's custody sees only the job's own names (T102g's AC1). Its cell is bound once the job's gate run exists, with the job's other cells;
   - **after each job's runs** (HOST-03d, HOST-03e and HOST-03i; `perJobCells`' form), STOP-PAID restored, each job's cells finishing before the next job is admitted (job 1's before `PAID-JOB-1`), never while a paid job runs;
   - **HOST-03a** (line 31; the contract's note of 2026-11-27): before the job's paid admission, one coding run whose strategy declares `tools: "exec"` through a public slot, read first beside pre-check 0 and recorded with it (AC1): at 0f759f25 HOST-01i binds no testkit strategy (its attempt 1 leaves `seams.decisions` unbound under verify-retry, `lv01-host-job.ts:12–15`, :297–327), so with no public slot for such a strategy HOST-03a is a seam finding and a stop, never the C0 default stood in; on a composition whose sandbox slot is bound to `testkit`'s probe fake reporting none: refused at admission `refused/enforcement_unavailable`, with no model call and no command, read as the composed path records it: `authority`'s enforceability check refuses a probe-none placement whatever the strategy (`backend_dimension_missing`, cause `enforcement_unavailable`; `enforce.ts:105–131`, :269–274; `admit.ts:288–296`), which the kernel ends `refused/enforcement_unavailable` (`kernel.ts:801–838`), so the strategy is HOST-03a's subject, never its discriminator. It serves REQ-KRN-126's refusal branch only;
   - **HOST-03d** (line 34; OQ-04, A-11): one run admitted in read-only mode, every turn scripted (`adapter: "scripted"`), one model-free run of the leg's case (line 34) with one scripted `shell` call writing a workspace file. A read-only run's tool set drops `shell` before any decision (ADR-222), so the call is rejected `unknown_tool`, and the read-only-workspace profile's denial is read on the run's kept test command's workspace write, from that command's own standard error at the run's handle (T94n.3's form, `tooling/test/sdk-composed-containment.test.mjs:491–522`). Its oracle reads the tool set the model client receives (no write-class tool), the rejection, the compiled sandbox profile and the test command's denied write, no file written. Its run is written to the job's store and its cell names that run, claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient` (the contract's note of 2026-12-14; HOST-03d's catalogue entry enters `model-script`, so the claim report holds an unnamed cell, `claim-report.ts:151–153`). It serves REQ-POS-1306 and REQ-SEC-604's read-only preset;
   - **HOST-03e** (line 35): one start request for a blanket mode, refused typed, no run started (pre-check 0's path). It serves REQ-SEC-604;
   - **HOST-03i** (line 39; Q8: its own unattended start): one unattended start with a definition layer of `heniochos/policy@1` that marks as required a request outside the operator and user grants: admission refused (typed), no run started. It serves REQ-SEC-208's unattended-required branch.
2. **The HOST rows' steps** (D-T46-4, D-T49-3, D-T64a-3 and the host-side clauses of D-T46-2 and D-T61-1), each model-free, each bound:
   - **REQ-POS-811** (FIX.13's form): a network grant on a backend whose record states no broker hop is refused at configuration time, the run ending `ledger.run.refused` (`sandbox`, `enforcement_unavailable`, `infrastructure`) in its header group; each unsupported capability answered by a typed refusal or `n/a{reason}`, never zero;
   - **REQ-SEC-101 and REQ-SEC-240:** a probe variant with the macOS backend's fixed-path launcher missing refuses the command, naming the prerequisite; with `/usr/bin/sandbox-exec` unavailable, exec refuses; the human-interactive fallback refuses as unavailable; a restricted command with the helper unavailable is refused and nothing starts (D-T61-1); a probe variant that disagrees with a claim refuses the run (D-T46-2);
   - **REQ-POS-518 and REQ-SEC-216:** path rules beside an unconfined exec, and a backend factory the backend cannot enforce, refuse at admission with their typed issues; each of the four issue codes (`backend_dimension_missing`, `widening_layer`, `unenforceable_bound`, `unenforceable_forbid`) refuses;
   - **REQ-POS-209:** the default local sandbox fails closed when no runner is usable (the REQ-SEC-240 step's reading) and its policy scopes reads and network as well as writes (the compiled profile's read and network scopes, read from the HOST-03d run);
   - **REQ-SCOPE-111 and REQ-SCOPE-310:** read over these steps' typed refusals: no step answers with a fabricated result or a silent zero;
   - T102b's two admission steps (INJ-03f's branch with a grant; the repository layer's attempt) are T102b's, built there in this form and run by T102g after each job beside these cells; this part does not build them.
3. **The named real case** (gated by its own flag, T102c's form): HOST-03d's write and the REQ-SEC-101 and REQ-SEC-240 variants that need the real backend, once on real `/usr/bin/sandbox-exec` over a fixture LV-03 job's store under ADR-345's rules; aborts read as FIX.15 gives them (the admission probe's no-op and interactive starts are not retried). It is started without Node's loader and with the fixture key, and **refuses to start while `ANTHROPIC_API_KEY` is in its environment**, as T101e's real case does (T101e's deliverable 2a; ruling 2 for T102, point 7).
4. **AC8 for this scope:** every cell and step in fixture form over the fixture job's store, egress denied, the census empty.
5. **ADR-428:** each HOST cell's subject and seam, the per-job order (HOST-03a before each job's paid admission with STOP-PAID present, line 31; the others after each job), pre-check 0's reading, and the steps' readings. It builds on ADR-221, ADR-222, ADR-397, ADR-406, ADR-408, ADR-412 and ADR-423 to ADR-427.

## Refusal codes (no new code; ruling 1, point 4)

Each cell's expected outcome is its line's typed outcome, with the code its landed part registers (`enforcement_unavailable`, the four enforceability issues and their causes, `definition_invalid`, the sandbox's refusal table). If a step needs a code no part registers, stop: the coordinator writes the operator point with the smallest `contracts` change.

## Out of scope

- The in-run probes and conditions: T102a and T102b. The model-free probe cells: T102c. The predicates (REQ-KRN-126's, REQ-SEC-208's and REQ-SEC-604's composed clauses, which a HOST cell alone never passes): T102e. The leg report: T102f. The runs over the paid stores: T102g.
- A-14's read-only command preset: LV-04's comparison arm (T115, 1b). Linux's legs of these rows: LV-12 (T120). Windows' refusal: LV-14 (T120).

## Acceptance criteria

- [ ] AC1 — Pre-check 0's reading is recorded: HOST-03e's public path, or a stop. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — HOST-03a, HOST-03e and HOST-03i each yield their line's typed outcome with no model call, no command and no run started where the line says so, each bound to the job's store. HOST-03a runs before the fixture job's admission with STOP-PAID present: its refused run precedes the job's first run in the job's store, and `HOST_KEY` is gone from the world's environment when the job's composition starts. Mutants: HOST-03a's probe fake reporting `full` (admitted, and the case fails); a model call or a command in HOST-03a's run; HOST-03a run after the job's runs, or with STOP-PAID lifted (the order check fails); `HOST_KEY` left in the world's environment; HOST-03i given a channel and attended facts; a cell bound to another store. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — HOST-03d: no write-class tool in the set, the read-only-workspace profile compiled, the shell call rejected `unknown_tool`, the test command's write denied, the run named by its adapter. Mutants: a write-class tool left in the set; the adapter option dropped (the cell holds); the denial read from the run's records where the validator records no output. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The HOST rows' steps each refuse typed as deliverable 2 states, none answering with a fabricated result or a silent zero, each bound. Mutants: an issue code's step accepting an admission; a `n/a` read as zero. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The named real case, run once on the named host before the close: HOST-03d's write and the real-backend variants, each reading recorded, each abort read as FIX.15 gives it. Started with `ANTHROPIC_API_KEY` in its environment, it refuses to start (a case and a mutant: the refusal dropped). *(agentic · layer: engineered)*
- [ ] AC6 — AC8 for this scope: every cell and step in fixture form over the fixture job's store, egress denied, the census empty. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-428 is written. D-T102-1 takes its close note (met in part); D-T64a-3, D-T46-4, D-T49-3, D-T30-2, D-T56-1, D-T46-2 and D-T61-1 take their notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows these cells serve close at `live-executed` only over T102g's paid job stores (SR-03).

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (fail-closed; Windows refuses; Linux only if LV-12 passes), **live-first acceptance** (a HOST cell is a host cell, bound by SR-03), **library of parts** (public imports only), **secrets** (fake credentials only), **reserved strings**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T102, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the SR-03 binding | AC2 | a cell bound to another store |
  | HOST-03a refuses a probe-none run at admission | AC2 | the probe fake reporting `full` |
  | HOST-03a before the job's paid admission, STOP-PAID present, its key gone before the job | AC2 | run after the job, or with STOP-PAID lifted; `HOST_KEY` left |
  | the real case never runs with the provider key | AC5 | the refusal dropped |
  | an unattended required request is refused | AC2 | attended facts with a channel |
  | the read-only mode drops write-class tools and denies the write | AC3 | a write-class tool left |
  | each issue code refuses | AC4 | an issue accepted |
  | never a fabricated result or a silent zero | AC4 | `n/a` read as zero |

- **T101e's findings, applied:** HOST-03a runs before its job's paid admission with STOP-PAID present, and every other cell after its job's runs with STOP-PAID restored, each on a composition with no provider key (T101c's rule); no cell calls `glob` or `grep`; the real case refuses to start while the provider key is set.
- **Host safety:** FIX.15's worker START, rule 5, for every case; real `/usr/bin/sandbox-exec` only in deliverable 3's gated case and in landed real files as the gate runs them; a probe variant never edits a landed file or the host's `/usr/bin`.
- **Points left to the worker:** how each variant is built (a factory's configuration, a probe fake), the testkit strategy HOST-03a binds, the definition layer HOST-03i uses, the cells' id form.
- **Stop clauses:** pre-check 0 finds no public path; HOST-03a's entry cannot run over the job's world before its admission without a seam not landed; a step that needs a seam not landed or a private import; a variant that would edit the host; a new code.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it; re-priced at rev-3, the drafter's notes § 11, for review B's replacements and ruling 2's points 4 and 7):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | HOST-03a (with its before-job entry and order case), HOST-03e (with pre-check 0), HOST-03i | 75 | 60 | 459 | 392 |
  | HOST-03d (the rejection, the test command's denied write, the adapter's naming) | 58 | 52 | 374 | 319 |
  | REQ-POS-811, REQ-SEC-101, -240 (with D-T46-2's and D-T61-1's variants), REQ-POS-209 | 60 | 50 | 374 | 319 |
  | REQ-POS-518, REQ-SEC-216's four codes, REQ-SCOPE-111, -310 | 55 | 45 | 340 | 290 |
  | the real case's refusal while the provider key is set | 3 | 2 | 17 | 15 |
  | **Total** (`lv03-host.ts` / its cases and the real case) | 251 | 209 | 1,564 | 1,334 |

  - **This part prices past its budget** (about 1,564 against about 1,400). **The named cut** (ruling 1 for T102, point 1), which only the coordinator takes, moves REQ-SEC-216's codes after `backend_dimension_missing` and `widening_layer` (`unenforceable_bound` and `unenforceable_forbid`, about 50 raw, 170 at 3.4) to T102e, for about 1,394 here, at the budget's edge. T102b's two admission steps are T102b's (priced there), so none of their lines lands here.
  - **The cut order** (ruling 2 for T102, point 5): T102f's room goes first to the cascade from this part and T102e. This part's cut goes to T102e (about 1,496 there), whose own named cut then moves the seven HOST rows' predicate entries to T102f (about 119 at 3.4). P2's cut (T102g's pre-flight file to T102f) is taken at T102f's insert only if room remains there for its price. T102b's and T102c's cuts never aim at T102f.
  - **Checkpoint:** after HOST-03a, HOST-03d, HOST-03e and HOST-03i are green, measured; stop past 900 (priced about 833 at 3.4 to that point).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-185 (T100d, the binding), SD-093 (T46), SD-096 (T61), SD-047 (the testkit seam fake, through T64a). **Owned:** none of T102's; ADR-428 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
