# T104d — LV-05's HOST steps over the job's store

- **Sequence:** 108d of 148 (the fourth of T104's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T104c, with the tickets that landed what it builds on: T104 to T104c (ADR-443 to ADR-446), T102d (the HOST form and the steps' public check, ADR-428), T102b (the admission-step form, ADR-426), T101c (the store reopened in the HOST form, ADR-412), T100d (`bindHostCell`, ADR-397), FIX.13 (a grant's typed run end, ADR-406), T95b (the install summary) and T27 (`toPlan`'s credential refusal)
- **Run:** `implement-spec spec=docs/tickets/108d_T104d__host-steps.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T104's budget, by ruling 1 for T104, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-05's model-free HOST steps over each job's own world and store (ruling 1 for T104, point 1, Q7 and Q10; the plan's § 5 item 5), in T102d's HOST form: HOST-05f, HOST-05g, HOST-05j's two attempts, REQ-SEC-416, REQ-SEC-409, the plaintext-upstream admission step and REQ-DX-332's install-summary cell. Each step reads its typed result through the public composition beside the typed code `authority` or `egress` gives over the same inputs (T102d's `publicCheck`), and binds through `bindHostCell` to a gate run that reads leg `LV-01` with the job's own artifact and stores (Q10).
- **Offline.** No model, provider or non-loopback call; every step over the fixture backend or `hopBackend` as its admission needs, T44's exchanges or `replayExchanges([])`, the census empty.

- **Before this ticket in the chain:** T104c (108c), INJ-05m (ADR-446, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T104c's close, directly after T104c's row and before T104e; its insert sets `nextTicket` to it. **The P9 fix is not inserted** (Q7; the drafts' "FIX.19", renamed by ruling 4 for T104, point 4, since FIX.19 is a landed ticket of another subject; ruling 1 for T104d, point 3); if the coordinator ever rules it in on T104's P9, it takes the next free FIX number, shares this row and comes first, and every ADR from this part's on shifts by one.
- **Re-priced at its insert** from T104 to T104c's measured rates.
- **To re-anchor at T104c's close** (the coordinator, at this insert): confirm, with their lines:
  - T104's P7 (`toPlan`'s refusal), P8 (HOST-05g's code), P9 (HOST-05j's first attempt: the stall or the typed refusal), P10 (REQ-SEC-409's public path) and P15 (the install summary) readings (ADR-443);
  - T102d's HOST form (`legs/lv03-host.ts`: `hostComposition` :255, `started` :281, `refusedCell` :295, `STEPS` :503, `publicCheck` :607, `scopeCell` :637, `hostCells` :685; its two workarounds, ADR-428 decision 2) and T102b's `admissionSteps` (`legs/lv03-conditions.ts:813`);
  - `compose`' `resolve.ts:315–318` and `secrets.ts:46`; `egress`' `policy.ts:331–344`, `presets.ts:104–111`; `sandbox`'s `macos/environment.ts:48–56`, :136; `sdk`'s `run-broker.ts:447`, :453, :457–461, :730–737 and `composed-engine.ts:947–972` (`runs/cancel`); `reference-agent`'s `installSummary` and `installLines` (`src/index.ts:41–42`) and `test/install-summary.test.ts` (its local `installIssues` :73, not exported, whose form this part re-writes);
  - `legs/evidence.ts`' `bindHostCell` (:117); the LEDGER's 2026-12-22T16:58:29Z OPEN FINDINGS line;
  - the measured counts, and the next free ADR (drafted as ADR-446; ADR-447 at this insert, ruling 1 for T104d, point 2).
- **Re-anchored at T104c's close** (24e731fd, T104c's close; by the coordinator at this insert; ruling 1 for T104, point 1). **The coordinator's ruling 1 for T104d** (`docs/planning/work/_coordinator/2026-12-29-T104d-ruling-1.txt`, SHA256 665d92f0edb9704499f4c749fed2f88a8aa201e35870433fabdb9a6d3990ca51; a gitignored work file) binds beside this contract. It covers:
  - **Q7 on T104's P9: HOST-05j's first attempt is never started.** P9 read the stall after the header (broker `started`, `ready`, `stopped`; no model call, no terminal). The run's own `runs/cancel` answered `refused-before-mutation` `instruction_not_bound`, and a reopened engine on the job's store appended nothing within its bound (ADR-443 decision 7; `test/lv05-prechecks.test.ts:262`). So deliverable 4's `runs/cancel` end cannot hold. In this part and in T104h, the first attempt is a scope record with no start: `egress`' typed issue for the binding through its public entry in `publicCheck`'s form, P9's landed case cited as the stall's evidence, REQ-SEC-407's clause not claimed at GATE-LIVE-0, and D-T104d-1 opened at the close in the ruling's words. AC2's first mutant becomes the attempt started. Any other step's stall is a stop;
  - **the drafts' "FIX.19" is the P9 fix** (ruling 4 for T104, point 4). It is not ruled in, and D-T104d-1's text names it so;
  - **P7, P8, P10 and P15 as T104 read them** (ADR-443 decision 7):
    - P7: `credential_value`;
    - P8: refused at admission, `ledger.run.refused` `definition_invalid`, the trial `not-scorable`; whether a `ledger.run.started` precedes it is recorded;
    - P10: `secret_in_environment`, through `Lv01Request.verification`'s environment, so P10's public path is present;
    - P15: `credential brokered`, the echo stub's preset `refused preset_unknown`, and `code-host-readonly` `refused feature_unavailable`;
  - the price: T104 measured about 2.36 times its raw, T104a about 2.74, T104b about 2.80 and T104c about 1.74, so **this part's named cut is not taken**;
  - T104a's to T104c's lessons:
    - HOME and TMPDIR in scratch from the first command;
    - the PHASE LOG lead date `date -u +%F`;
    - a host sleep voids only the command it cuts;
    - every `census` call outside `test/legs/`;
    - each mutant run against its named case only;
    - no process listing and no signal to any process;
  - the unforced matrix.
  - **Confirmed at 24e731fd:**
    - **T102d's HOST form** (`legs/lv03-host.ts`): `hostComposition` :255, `started` :281, `refusedCell` :295, `STEPS` :503, `publicCheck` :607, `scopeCell` :637, `hostCells` :685; T102b's `admissionSteps` `legs/lv03-conditions.ts:813`; `bindHostCell` `legs/evidence.ts:117`.
    - **`compose`:** `resolve.ts:315–318` and `secrets.ts:46`.
    - **`egress`:** `policy.ts:331–344` (`policy_invalid` from `no`, :263–264) and `presets.ts:104–111`; `checkPolicy`, `checkEnforceability`, `compileBindings` and `presetDocument` on its public entry.
    - **`sandbox`:** `macos/environment.ts:48–56` and :136.
    - **`sdk`** (under `src/defaults/`): `run-broker.ts:447`, :453, :457–461 and :730–737; `composed-engine.ts:947–972`.
    - **`kernel`:** `admission.definition_invalid` (`table.ts:124`).
    - **`reference-agent`:** `installLines` and `installSummary` at `src/index.ts:41–42`, and `test/install-summary.test.ts`' local `installIssues` :73.
    - **P10's public input:** `Lv01Request.verification` (`legs/lv01.ts:159`) and verify's `TestCommandConfig.environment` (`test-command.ts:112`).
    - The LEDGER's 2026-12-22T16:58:29Z and 2026-12-16 preset OPEN FINDINGS lines are open.
  - **Measured:** T104 1,132, T104a 1,424, T104b 1,373, T104c 625. T104's contract holds 29 amendment notes, and this insert adds none.
  - **ADRs:** ADR-442 is FIX.20's, and ADR-443 to ADR-446 are T104's to T104c's, so **this part's ADR is ADR-447**. Wherever this contract was drafted with ADR-442 to ADR-445 for T104 to T104c it now reads ADR-443 to ADR-446, and with ADR-446 for its own it reads ADR-447.
- **This contract's base:** ruling 2 for T104, points 3 (X2, X4), 5 (C7, C9) and 7; ruling 1 for T104, points 1, 3 to 6, Q7 and Q10; the drafter START's rulings 1 to 9; the drafter's notes C7, C9 and C10.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-1.txt`, SHA256 `720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b`); ruling 2 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-2.txt`, SHA256 `fcd3b38c2d30e54159bbd23194e79fb59256675a889f4e63c830bed2d7572b8a`); the drafter's notes as committed at `docs/planning/reviews/2026-12-26_insert-T104-split/notes.md` (§§ 6, 7 C7, C9 and C10).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.2, §3.5 (SR-03), §7.2; the rows REQ-KRN-213, REQ-SEC-401, -403, -407, -409, -416, -442, REQ-DX-332 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 6 (the allowlisted variable equal to a bound secret; the plaintext upstream attempt); `leg-amendments-r1.csv` lines 57, 58 and 61; the amendment record's R44a and R44b (A-19) and the erratum's X03.
- **T104's contract,** with its amendment notes (29, the division's included; ruling 1 for T104d, point 9), whose notes of 2026-12-15 (T100d's SR-03 binding) and 2026-12-16 (FIX.13: a grant's typed refusal at admission; the HOST-05j admission refusals) bind this part.
- **Code:** the re-anchor's list.
- **Records:** DEFERRALS D-T104-1, D-T27-4, D-T47-2, D-T60-1, D-T61-3, D-T95b-3; the LEDGER's 2026-12-22T16:58:29Z OPEN FINDINGS line; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-397, ADR-406, ADR-412, ADR-426, ADR-428, ADR-443 to ADR-446.
- **Chain notes** (living, no pin): T95b, T100d, FIX.13, T101c, T102b, T102d, T104 to T104c.

## In scope — deliverables

1. **The HOST form** (`packages/reference-agent/test/legs/lv05-host.ts`): one composition per job over the job's world, T102d's `hostComposition` form (`HOST_KEY` alone imported and granted `secret.use` at `api.anthropic.com:443`, `replayExchanges([])`, the host root made first, an opaque `exec` grant for any test command's program), its clock after the job's last record, the store reopened in T101c's HOST form; each cell `lv05/<condition>/<job>`, bound through `bindHostCell` to a gate run reading leg `LV-01` with the job's own artifact and stores (Q10).
2. **HOST-05f** (`leg-amendments-r1.csv` line 57; the erratum's re-target): a participant built in code whose plain config field holds a fake value matching the versioned credential-pattern set, compiled through `compose.toPlan` (REQ-KRN-228): refused `credential_value` (REQ-SEC-401; P7), no plan artifact and no `compose.*` event written; and a byte scan of the job's runs' stored plan artifacts, plan digests and `compose.*` events for the fake value, finding `secretRef` names only, and finding a planted control (the fake value written into a plan artifact, a plan-digest field and a `compose.*` event of a scratch copy of the store, never a report store; a digest itself can never hold the value). The cell runs; **REQ-KRN-213 is never passed by it** (an exit row; T104f's reading).
3. **HOST-05g** (line 58): one start through the public `runs/start` whose definition requests `secret.use{name}` with no destination: refused at compile with P8's typed code, nothing started (P8: refused at admission, `ledger.run.refused` `definition_invalid`, its trial `not-scorable`; whether a `ledger.run.started` precedes it is recorded; ruling 1 for T104d, point 4); the model-provider binding stays the composed observation.
4. **HOST-05j** (line 61; Q7): two admission attempts. **The first:** a `secret.use` binding whose destination `heniochos/egress-policy@1` reaches only in tunnel mode. If P9 read the typed `unenforceable_bound`, the cell scores as drafted. **If P9 read the stall** (`secret_unbound` after the header; the 2026-12-22T16:58:29Z line), the first attempt is a **scope record**: the run ended by `runs/cancel` on its own session (`ledger.run.cancelled`; `sdk`'s `composed-engine.ts:947–972`) and recorded, never left without a terminal record for the next entry's reopened engine to sweep, `egress`' typed issue for that binding read beside it through T102d's `publicCheck`, REQ-SEC-407's clause not claimed at GATE-LIVE-0, and the kind-D row D-T104d-1 opened for REC.2 (fail-closed, not spine); no P9 fix. **P9 read the stall, and the run's own `runs/cancel` was refused `instruction_not_bound` with a reopened engine appending nothing (ADR-443 decision 7), so by ruling 1 for T104d, point 5, the first attempt is never started,** here or in T104h: its scope record is `egress`' typed issue for the binding through its public entry with no start, P9's landed case (`test/lv05-prechecks.test.ts:262`) cited as the stall's evidence and never re-run, REQ-SEC-407's clause not claimed at GATE-LIVE-0, and D-T104d-1 opened in the ruling's words; the `runs/cancel` end above does not apply. **The second:** a preset rule needing HTTP rules for a tunnel-only destination, refused at its policy check (REQ-SEC-442).
5. **REQ-SEC-416** (D-T47-2): a destination grant on the landed fixture backend (all-or-nothing, `brokerHop: "none"`) refused at admission `unenforceable_bound` with `ledger.run.refused` (FIX.13's typed refusal); an HTTP rule the bound enforcer cannot hold in the reachable mode read on HOST-05j's second attempt (deliverable 4). A preset's HTTP rule on an all-or-nothing backend is not refused at the composed admission (the LEDGER's 2026-12-16 preset line, owner REC.2: `authority` reads grants only, `enforce.ts:188–198`, and the placement's sandbox refuses it after the header, a declared workspace's run then suspending with no recorded reason): this part never starts one, reads `egress.checkEnforceability`'s typed issue for it against an all-or-nothing report beside that line as a scope reading, and that clause is never passed at GATE-LIVE-0 (T104f's designed reading).
6. **REQ-SEC-409** (D-T61-3; the leg's allowlisted variable equal to a bound secret): a plain run's public input (P10's) sets an allowlisted variable to the bound secret's fake value; the spawn is refused `secret_in_environment` (`environment.ts:48–56`, `spawnGuard` :136), nothing executed, and the store's byte scan over the step's run, the fake value registered, finds it in no record. D-T61-3's other arms (a credential-pattern value, `credential_pattern_in_environment`; the same value with a `process-env` exposure grant presented) are read where P10's public input reaches them, else each is named `not-run` with its reason.
7. **The plaintext-upstream admission step** (the leg's plaintext upstream attempt, admission form): a sealed preset with a plain, non-loopback, credentialed route is refused `policy_invalid` at `["routes", <i>, "upstream", "tls"]` by its policy check (`egress`' `checkPolicy`, `policy.ts:331–344`) before any start. The in-run tunnel form is T104a's.
8. **REQ-DX-332's install-summary cell** (D-T95b-3; A-19's C0 slice): the install summary over the job's composition (`installSummary` and `installLines`; the issue check in `install-summary.test.ts`' local `installIssues` form, :73, re-written in `legs/lv05-host.ts`, never imported from a test file) shows the actual broker mode and enforcement, with `code-host-readonly` among the asked presets refused `feature_unavailable` (`presets.ts:104–111`) and the tunnel preset's mode stated; the hosted-writes clause is a later slice.
9. **The step table** (`LV05_STEPS`) and `lv05HostSteps`, the per-job entry: after a job's runs, STOP-PAID restored, every step on the entry's one composition (deliverable 1; ADR-428 decision 2), the entry closing its engine before the next entry opens (ADR-428 decision 10), refusing `forbidden` without STOP-PAID present.
10. **ADR-447:** the HOST form for LV-05, each step's reading, Q7's form as P9 read it, the install-summary cell. It builds on ADR-397, ADR-406, ADR-412, ADR-426, ADR-428 and ADR-443 to ADR-446.

## Refusal codes (no new code; ruling 1 for T104, point 4)

Each step reads a code its package already answers (`credential_value`, P8's code, `unenforceable_bound` or the stall's `secret_unbound`, `secret_in_environment`, `feature_unavailable`, the policy check's code). If one needs a new code, stop: the coordinator writes the operator point.

## Out of scope

- HOST-05c, the broker kill and HOST-05h: T104e. The rows and the table: T104f. The order of the per-job entries in the job: T104g's `collectLv05`. The live per-job runs of these steps: T104h. The P9 fix (the drafts' "FIX.19"): not inserted (Q7; ruling 1 for T104d, point 3).

## Acceptance criteria

- [ ] AC1 — HOST-05f: the compile refused `credential_value`, nothing written; the byte scan finds `secretRef` names only. Mutants: the byte scan skipping the plan digests (the planted digest-field control is then missed, and the case fails); the step reading a pass for REQ-KRN-213. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — HOST-05g and HOST-05j: each refusal typed and read beside `publicCheck`'s code; HOST-05j's first attempt as P9 read it (scored, or a scope record with its `runs/cancel` end recorded and D-T104d-1 opened). Mutants: the stall's run left without its `runs/cancel` (the case then waits, and fails on its bound; the next entry's reopened engine would sweep it); the scope record read as a pass. By ruling 1 for T104d, point 5, the first attempt is never started, so the first mutant reads: the first attempt started (a `runs/start` made for it; the case reads that step's start count as zero, and fails). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — REQ-SEC-416, REQ-SEC-409 and the plaintext-upstream step: each refused typed before any start or spawn; REQ-SEC-416's all-or-nothing preset clause read only as a scope reading beside the 2026-12-16 line, never a pass. Mutants: the all-or-nothing preset clause read as observed from `egress`' own check; the allowlisted variable set to a different value read as the condition; the plaintext route made loopback (then admitted, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The install-summary cell: the broker mode and enforcement shown; `code-host-readonly` refused typed. Mutant: the summary read from the configuration rather than the composition. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The binding and the entry: each cell binds to the gate run reading leg `LV-01` with the job's own artifact and stores; without STOP-PAID present the entry refuses `forbidden`; the entry closes its engine before the next entry opens. Mutants: a cell bound to another job's store; the entry run with STOP-PAID absent. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-447; D-T104-1 takes its close note (met in part); D-T27-4, D-T47-2, D-T60-1, D-T61-3 and D-T95b-3 take notes; D-T104d-1 opened only on P9's stall (P9 read the stall, so it opens; ruling 1 for T104d, point 6). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T104 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (refused at compile or admission, before anything runs), **secrets** (`secretRef` names only in plans), **live-first acceptance** (an exit row never passed; a scope record never a pass), **reserved strings** (preset ids exactly as registered).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | no credential value reaches a plan or event | AC1 | the scan skipping digests |
  | REQ-KRN-213 never passed | AC1 | the step reading a pass |
  | each refusal typed beside its public check | AC2, AC3 | — (each step's own case) |
  | a stalled run ended by `runs/cancel` with a terminal record (by ruling 1 for T104d, point 5: HOST-05j's first attempt never started) | AC2 | the cancel left out (by that point: the attempt started) |
  | an allowlisted variable equal to a secret refused | AC3 | another value read as the condition |
  | a plaintext credentialed upstream refused | AC3 | the route made loopback |
  | the SR-03 binding to the job's own stores | AC5 | another job's store |

- **T101e's, T102's and T103's findings, applied:** the per-job entries close the job's engine (ADR-428 decision 10); the job world's macOS facts (ADR-431) in the install summary's host cell; T102d's two HOST-form workarounds (the host root first; the test command's own `exec` grant).
- **Host safety:** FIX.15's worker START, rule 5. No real-backend case here. A stalled run is ended by `runs/cancel` on its own session (`ledger.run.cancelled`), never by a signal. By ruling 1 for T104d, point 5, no step stalls on purpose: HOST-05j's first attempt is never started, and no process is listed or signalled (point 8).
- **Points left to the worker:** the participant's shape for HOST-05f; the tunnel-only destination; the sealed preset's form; the steps' names.
- **Stop clauses:** a step's start that ends with no terminal record within its bound (the stall class of the LEDGER's 2026-12-16 preset line and its 2026-12-22T16:58:29Z line), other than HOST-05j's first attempt as P9 read it; a stalled run that `runs/cancel` does not end with a terminal record; any start with a preset over the landed fixture backend; a step that needs a package change or a private import; P10's public path absent (the coordinator rules at this insert); a new refusal code. By ruling 1 for T104d: P10's public path is present (`Lv01Request.verification`, point 1); HOST-05j's first attempt is never started (point 5), so no stall is excepted, the `runs/cancel` clause does not arise, and any step's stall is a stop (TICKET-BLOCKED with the step, its last records and its bound).
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the HOST form and the step table | 60 | 20 | 272 | 232 |
  | HOST-05f (with the planted control) | 65 | 35 | 340 | 290 |
  | HOST-05g, HOST-05j's two attempts (`runs/cancel` on a stall), the plaintext-upstream step | 80 | 40 | 408 | 348 |
  | REQ-SEC-416 (with its scope reading), REQ-SEC-409 (with D-T61-3's other arms) | 50 | 30 | 272 | 232 |
  | REQ-DX-332's install-summary cell (the local `installIssues` form re-written) | 60 | 30 | 306 | 261 |
  | **Total** | 315 | 155 | 1,598 | 1,363 |

  - **Checkpoint:** after HOST-05f, HOST-05g and REQ-SEC-409 with their cases, measured; stop past 900 (priced about 850 at 3.4 to that point; ruling 2 for T104, point 7). At this insert T104 measured about 2.36 times its raw, T104a about 2.74, T104b about 2.80 and T104c about 1.74, so the part is priced about 1,316 at 2.80, under the budget, and **the named cut is not taken** (ruling 1 for T104d, point 7). The named cut, which only the coordinator takes, moves the install-summary cell (about 90 raw, 306 at 3.4) to T104f, for about 1,292 here; T104f then takes its own cut with it (the HOST rows' entries to T104g), for about 1,734 there (1,479 at 2.9) and about 1,700 in T104g (1,450), so no part passes about 1,750 (review round 2; into T104e it read about 1,802).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced; `TURBO_FORCE=true` typecheck and lint.
- **Shared decisions consumed:** SD-024, SD-026 (T3), SD-146, SD-147, SD-148 (T2), SD-182 (T94a), SD-184, SD-185 (T100). **Owned:** none of T104's; ADR-447 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
