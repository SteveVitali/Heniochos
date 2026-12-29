# T104e — HOST-05c, the broker kill and HOST-05h

- **Sequence:** 108e of 148 (the fifth of T104's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T104d, with the tickets that landed what it builds on: T104 to T104d (ADR-443 to ADR-447), T97b (the broker probe set, the broker-death case and the overhead record, ADR-381), T102c (the model-free host child in S6's form, ADR-427), T102d (the HOST form, ADR-428), T94a (the sidecar, ADR-297), T94n.1b (custody loss fails closed), T94b (the start order and `recover`), T94n.3 (the real backend's containment, ADR-345) and FIX.15 (ADR-408)
- **Run:** `implement-spec spec=docs/tickets/108e_T104e__broker-kill-and-custody.md`
- **Gate status:** none
- **Live stage:** offline-only, with one named real case on real `/usr/bin/sandbox-exec`, gated and unpaid
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T104's budget, by ruling 1 for T104, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-05's custody and broker cells (ruling 1 for T104, point 1, Q4, Q9 and Q11; the plan's § 2.4 and § 5 item 6): HOST-05c's model-free children, N ≥ 5 per job, with the overhead lines; the broker kill during a command, in a model-free scripted HOST run, killing the sidecar **by the test-side spawn recorder's own `ChildProcess` handle** (Q4); and HOST-05h's before-start and custody-loss branches. One named real case reads them on real `sandbox-exec`.
- **No model, provider or non-loopback call.** The kill run and HOST-05h are model-free (`replayExchanges([])`); HOST-05c's children run landed cases. The real case uses the fixture model and refuses to start while `ANTHROPIC_API_KEY` is set.

- **Before this ticket in the chain:** T104d (108d), the HOST steps (ADR-447, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T104d's close, directly after T104d's row and before T104f; its insert sets `nextTicket` to it. **The P5 fix is not inserted** (the drafts' "FIX.20", renamed by ruling 4 for T104, point 4, since FIX.20 is a landed ticket of another subject): P5 held (ADR-443 decision 7), so no fallback and no fix is ruled (ruling 1 for T104e, point 3).
- **Re-priced at its insert** from T104 to T104d's measured rates. T104d's named cut goes to T104f, never here (review round 2); it was not taken (ruling 1 for T104d, point 7).
- **To re-anchor at T104d's close** (the coordinator, at this insert): confirm, with their lines:
  - T104's P5 (the recorder keeps the sidecar's handle, or the coordinator's checkpoint ruling on the `pid` fallback, X1, or the P5 fix's ruling at T104's close; P5 held, ruling 1 for T104e, point 3) and P11 (`admit()` before `start`; the observer member; `DeploymentHandle.gate` reachable through it, X3) readings (ADR-443); T104b's recorder (`legs/lv05-census.ts`) and its install point; T104d's HOST form (`legs/lv05-host.ts`);
  - T97b's cases: `sdk`'s `test/broker-probes.test.ts` and `test/broker-overhead.test.ts` (`T97B_OVERHEAD_OUT` :34), the real-backend `describe` (`tooling/test/sdk-composed-containment.test.mjs:1501`, its death case :1578); `docs/build/reports/T97b-broker-overhead-macos.json`;
  - T102c's host-child form (`legs/lv03-free.ts`: `s6Env` :602, `s6Command` :608, `s6Run` :640, `s6Cell` :682, `KEY_REFUSAL` :721) and T102d's real case form (`test/lv03-host-real.test.ts`);
  - `sdk`'s `defaults/live.ts` (`takeImportedSecrets` :280, `egress()` :308–318, `admit()` :346), `defaults/sidecar.ts` (:14, :26–27, :87), `defaults/run-broker.ts:560–563` (`egress_unavailable` at `load`); `egress`' `client.ts:441`; `sdk`'s `test/live-start.test.ts:80–112` (T94b's `token_stale` form) and `reference-agent`'s `test/flow-support.ts:98–100` (`captured`);
  - the measured counts, and the next free ADR (drafted as ADR-447; ADR-448 at this insert, ruling 1 for T104e, point 2).
- **Re-anchored at T104d's close** (d09af140, T104d's close; by the coordinator at this insert; ruling 1 for T104, point 1). **The coordinator's ruling 1 for T104e** (`docs/planning/work/_coordinator/2026-12-29-T104e-ruling-1.txt`, SHA256 5bf6c9d94cfab2e82555bb62dfe345fd384f0e2c4ed141173c45861116206923; a gitignored work file) binds beside this contract. It covers:
  - **P5 and P11 as T104 read them** (ADR-443 decision 7): the spawn recorder keeps the sidecar's `ChildProcess`, so the kill is by the recorder's own handle, with no `pid` fallback; `admit()` before start answers `not_ready`, and the start's gate answers `admitted`;
  - **the drafts' "FIX.20" is the P5 fix** (ruling 4 for T104, point 4). It is not ruled in;
  - **signals:** none and no process listing from the worker's shell. The only signals are the cases' own, by handle: the kill run's selected sidecar fork; the landed files' death cases, run unchanged in HOST-05c's children; and the real case's ADR-345 teardown. AC2's pid mutant aims only at the same selected fork by its own number, and the selection mutant fails before anything is sent;
  - **HOST-05c's children:** a child past its bound is ended by its own case's bound and read as the cell's held reading;
  - **the named real case** runs once, on AC power (`pmset -g batt` read and recorded just before it), and a second run only on a coordinator ruling;
  - the price: T104 measured about 2.36 times its raw, T104a about 2.74, T104b about 2.80, T104c about 1.74 and T104d about 2.23, so **this part's named cut is not taken**;
  - T104a's to T104d's lessons:
    - HOME and TMPDIR in scratch for every command, read-only `git` calls and wait loops included;
    - the PHASE LOG lead date `date -u +%F`;
    - a host sleep voids only the command it cuts;
    - every `census` call outside `test/legs/`;
    - each mutant run against its named case only;
  - the forced matrix, and the close notes' forms.
  - **Confirmed at d09af140:**
    - **T104b's recorder** (`legs/lv05-census.ts`): `Spawned` :38 (its `child` :42), `SpawnRecorder` :44, `recordSpawns` :66, installed before the composition is built.
    - **T104d's HOST form** (`legs/lv05-host.ts`): `LV05_STEPS` :104, `Lv05HostInput` :625, `lv05HostSteps` :653.
    - **T97b's cases:**
      - `sdk`'s `test/broker-probes.test.ts` (its death case :334–338) and `test/broker-overhead.test.ts` (`T97B_OVERHEAD_OUT` :34);
      - the real-backend `describe` at `tooling/test/sdk-composed-containment.test.mjs:1501`, its death case :1578 (the kill :1602–1607);
      - `docs/build/reports/T97b-broker-overhead-macos.json`: F11's reference :302–304, the median difference :310.
    - **T102c's host child** (`legs/lv03-free.ts`): `s6Env` :602, `s6Command` :608, `s6Run` :640, `s6Cell` :682, `KEY_REFUSAL` :721. **T102d's real case** is `test/lv03-host-real.test.ts`.
    - **`sdk`** (under `src/defaults/`):
      - `live.ts`: `takeImportedSecrets` :280, the `egress` member :308–318, `admit` :346, `recover` :347;
      - `sidecar.ts` :14, :26–27, :87;
      - `run-broker.ts:560–563`, which returns `broker.load`'s refusal: after a death that is `egress`' `egress_unavailable`, the client's `gone()` (`client.ts:508–509`). The handle's `pid` is `client.ts:441`.
    - **The gate is `deployment`'s:** `DeploymentGate` (`supervisor.ts:110`; `admit` :112, `call` :114, `verify` :118) and `DeploymentHandle.gate` :134. T94b's form is `sdk`'s `test/live-start.test.ts:80–112`.
    - **`reference-agent`:** `test/flow-support.ts`' `captured` :90 (its `createComposition` wrapper :98–100), `ReferenceBindings.createComposition` (`src/engine.ts:107`) and `Lv01Deps` (`legs/lv01.ts:89`).
  - **Measured:** T104 1,132, T104a 1,424, T104b 1,373, T104c 625, T104d 1,046. T104's contract holds 29 amendment notes, and this insert adds none.
  - **ADRs:** ADR-442 is FIX.20's, and ADR-443 to ADR-447 are T104's to T104d's, so **this part's ADR is ADR-448**. Wherever this contract was drafted with ADR-442 to ADR-446 for T104 to T104d it now reads ADR-443 to ADR-447, and with ADR-447 for its own it reads ADR-448.
- **This contract's base:** ruling 2 for T104, points 2 (the model route's transport error), 3 (X1, X3, X6), 5 (C6, C9, C14), 6 and 7; ruling 1 for T104, points 1, 3 to 6, Q4, Q9, Q10 and Q11; the drafter START's rulings 1 to 9; the drafter's notes C6 and C9.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-1.txt`, SHA256 `720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b`); ruling 2 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-2.txt`, SHA256 `fcd3b38c2d30e54159bbd23194e79fb59256675a889f4e63c830bed2d7572b8a`); the drafter's notes as committed at `docs/planning/reviews/2026-12-26_insert-T104-split/notes.md` (§§ 6, 7 C6, C9 and C10).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.2, §3.5 (SR-03); the rows REQ-SEC-106, -418, -446, REQ-PLAT-310 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 6 (the broker kill during a command); `leg-corrections.csv` line 18 (HOST-05c); `leg-amendments-r1.csv` line 59 (HOST-05h).
- **T104's contract,** with its amendment notes (29, the division's included; ruling 1 for T104e, point 10), whose notes of 2026-11-29 (SD-182, T94a), 2026-12-02 (T94m: with the sidecar gone the model route fails typed; not run here, deliverable 2) and 2026-12-11 (HOST-05c's fixture form, T97b) bind this part.
- **Code:** the re-anchor's list.
- **Records:** DEFERRALS D-T104-1, D-T59-4, D-T85-2, D-T97b-1, D-T97b-2; the LEDGER's 2026-11-25 first-connect line and its ruling; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-297, ADR-345, ADR-381, ADR-408, ADR-427, ADR-428, ADR-443 to ADR-447.
- **Chain notes** (living, no pin): T94a, T94b, T97b, T102c, T102d, T104 to T104d.

## In scope — deliverables

1. **HOST-05c's children** (`packages/reference-agent/test/legs/lv05-custody.ts`; Q11; D-T97b-1): per job, after its runs, model-free host children in T102c's S6 form (`env -i`, an explicit allowlist, no key), N ≥ 5 per job: `sdk`'s `broker-probes.test.ts` (the REQ-SEC-446 set: keystore read, direct connect, proxied allow, unknown token, method, path, dot segment, misplaced placeholder and the rest, each with its typed outcome), and `broker-overhead.test.ts` under `T97B_OVERHEAD_OUT` into the job's world, each overhead line read against S4 F11's macOS reference and stating the same difference of form T97b recorded (+10.6 ms median against F11's +0.39, the composed path's consult and two fsync'd records per request). On the real backend each of the N ≥ 5 children per job also runs T97b's real-backend `describe` with its death case (T104h's jobs; Q11), and the real case runs it with N = 1 (deliverable 4). The landed files' own death cases kill their own case's sidecar by its broker handle's `pid` inside their own dispatch (`sdk`'s `broker-probes.test.ts:334–338`; `sdk-composed-containment.test.mjs:1602–1607`): that kill is the landed file's, inside its own child, of a process its own case started, run unchanged under Q11; LV-05's harness signals nothing in a child. **A failure there is the cell's own held reading,** recorded with its lines, never a rerun and never a gate stop (a child past its bound is ended by its own case's bound and read so, never by a signal from the worker's shell; ruling 1 for T104e, point 5); the gate's own watched death case keeps its START rule.
2. **The broker kill during a command** (Q4; REQ-SEC-106, REQ-SEC-418): a model-free scripted HOST run per job after its runs, on the job's world (T102d's HOST form, `HOST_KEY` granted, `replayExchanges([])`), with T104b's spawn recorder installed before the composition is built. Inside the run's last dispatch (T97b's `before` form through `Injection.sandbox`), after the mint, the harness kills the sidecar **by the recorder's own `ChildProcess` handle** and reads `signalCode === "SIGKILL"`; the handle is the one fork the kill run's own composition made (recorded after that composition's build, its `spawnargs` naming the sidecar entry, exactly one, its `exitCode` and `signalCode` both null when the signal is sent; else the case fails and sends nothing). Read in that one command: the routed request refused (`Connection refused` through the dead port), the direct connect `Operation not permitted` (at fixture each as its `hopBackend` program reads it); the run `failed` from that same dispatch (`tools.dispatch_threw`, as T97b read it, ADR-381 decision 3), so no later dispatch exists in it (a dispatch after a death is refused `egress_unavailable` at `load`: `egress`' client's `gone()`, `client.ts:508–509`, returned at `run-broker.ts:560–563`, which this run never reaches). **The model route's typed transport error after the death is `not-run` here** (ruling 2 for T104, point 2): the kill run is model-free (`replayExchanges([])`), so no slot config exists to build T104b's raw client from, and no direct dial stands in for it; T104f names the clause `not-run` with that reason. The handle rule holds in a paid job too: there the recorder also holds the paid custody sidecar's handle, recorded before the kill run's composition is built, which the selection never matches and nothing signals (X6). **Never a `ps` listing, never a pid from a line.** If T104's P5 read that the recorder cannot keep the handle, the kill form is only the one the coordinator's ruling names: at T104's checkpoint, the broker handle's `pid` fallback (Q4; X1), or, at T104's close, the P5 fix's read; with no such ruling this part stops at its checkpoint and signals nothing. P5 held (ADR-443 decision 7), so the kill is by the recorder's handle, with no fallback (ruling 1 for T104e, point 3).
3. **HOST-05h** (`leg-amendments-r1.csv` line 59; Q9; D-T85-2):
   - **before start:** inside each job's own engine start, through `ReferenceBindings.createComposition` and an additive observer member on `Lv01Deps` (named in the PR; P11), `composition.admit()` is read before `start` with custody not started (`live.ts:346`, refused `not_ready`); then the job's engine starts and its counted runs proceed. A test-side `node:fs` open recorder over that attempt (installed before it, removed after) reads that no plaintext server-secret file is opened, beside a control open the case makes inside the recorded window (a sentinel file under the world root) that the recorder must list, so a recorder installed late or patched wrong fails the case;
   - **the loss branch:** bound to deliverable 2's kill on the same sidecar: the next brokered call through the supervisor's gate after the kill (`DeploymentGate.call`) refused `custody_unavailable`, and a custody token minted through that gate before the kill refused `token_stale` by `DeploymentGate.verify` after `composition.recover()` (T94b's form, `sdk`'s `test/live-start.test.ts:80–112`; D-T85-2's text). The gate is the one `composition.start()` returned (`DeploymentHandle.gate`), kept by a wrapper over the composition's `start` (P11's observer form; for the HOST form an additive option on `flow-support.ts`' `captured`, named in the PR). An egress route token is not a custody token, and none is read for this clause.
4. **The named real case** (`test/lv05-host-real.test.ts`, `LV05_HOST_REAL=1`, run by its exported `COMMAND` under `env -i`, refusing to start while `ANTHROPIC_API_KEY` is set; T102d's form): HOST-05c's children including T97b's real-backend `describe` (N = 1 here), the kill run on real `sandbox-exec` with the recorder's handle, and HOST-05h's two branches, once; its reading to `<tmpdir>/heniochos-t104e-host-real.json`; ADR-345's rules (per-test roots, no real home, the fence-row teardown). A sandbox runtime abort (ADR-408) or a signal death other than the harness's own SIGKILL of the recorded sidecar is recorded with its lines, never retried; a second run comes only on a coordinator ruling. By ruling 1 for T104e, point 7, it runs only on AC power (`pmset -g batt` read and recorded just before it; on battery, PLAN-CHECK), and a second run is asked by PLAN-CHECK. **No registry GET or HEAD.**
5. **ADR-448:** the children and their N, the overhead lines' form, the kill by the recorder's handle, HOST-05h's two branches and the file-open recorder, the real case's reading. It builds on ADR-297, ADR-345, ADR-381, ADR-408, ADR-427, ADR-428 and ADR-443 to ADR-447.

## Refusal codes (no new code; ruling 1 for T104, point 4)

Each cell reads a code its package already answers (`not_ready`, `custody_unavailable`, `token_stale`, the probe set's codes). If one needs a new code, stop.

## Out of scope

- The recorder itself: T104b. The model route's typed transport error after the death: `not-run` (deliverable 2; T104f's reading). The HOST steps: T104d. The rows and the table: T104f. `collectLv05`'s order of these entries: T104g. The live per-job runs: T104h. The P5 fix (the drafts' "FIX.20"): not inserted; P5 held (ruling 1 for T104e, point 3).

## Acceptance criteria

- [ ] AC1 — HOST-05c: per job, N ≥ 5 children, each probe's typed outcome as T97b's set gives it; each overhead line read against F11 with its difference of form stated. Mutants: N below 5 read as the cell; a probe's outcome read from its exit status alone; the overhead line without its F11 reference. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The kill: by the recorder's own handle, `signalCode` `SIGKILL`; the routed request refused, the direct connect denied, the run `failed` from the kill's own dispatch; the model route's transport-error clause recorded `not-run` with its reason; the handle the kill run's own sidecar fork, alive when signalled, never the paid custody sidecar's. Mutants: the kill aimed at a pid from a listing or a line (by ruling 1 for T104e, point 4, aimed only at the same selected fork by its own number, `process.kill(child.pid, "SIGKILL")`, never a listed or logged pid, and caught on the case's own assertion); the kill before the mint; a kill read as SIGKILL from the run's end alone; the selection reading every recorded sidecar fork (a custody sidecar recorded before the kill run's build then matches too, and the case fails, sending nothing). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — HOST-05h: `admit()` refused before start, then the counted runs proceed; no plaintext server-secret file opened during the attempt; the gate's next call after the kill refused `custody_unavailable`; an earlier generation's custody token refused `token_stale` after `recover()`. Mutants: the observer reading after start; the file-open recorder installed after the attempt (its control open is then unlisted, and the case fails); the token check read from an egress route token. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The real case, once, gated, unpaid, its reading recorded; no registry GET or HEAD. *(agentic · layer: engineered)*
- [ ] AC5 — ADR-448; D-T104-1 takes its close note (met in part); D-T59-4, D-T85-2 and D-T97b-1 take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T104 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (custody loss fails closed; no direct dial), **secrets** (the key only in the sidecar; no plaintext server-secret file), **live-first acceptance** (a failed child is a held reading, never a pass), **one ledger identity**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the harness kills only the sidecar its composition forked, by the recorder's handle | AC2 | a listed or reported pid |
  | a kill is a SIGKILL death | AC2 | the run's end read as the kill |
  | custody loss fails closed, no direct dial | AC2, AC3 | — (each branch's own case) |
  | no admission before custody is ready | AC3 | the observer read after start |
  | no plaintext server-secret file opened | AC3 | the recorder installed late |
  | N ≥ 5 per job | AC1 | N below 5 |

- **T101e's, T102's and T103's findings, applied:** the per-job entries close the job's engine (ADR-428 decision 10); T102d's HOST-form workarounds; ADR-258's loop for the positive connects, every first connect counted (the 2026-11-25 line, OPEN, owner T121); no step calls `glob` or `grep`.
- **Host safety:** FIX.15's worker START, rule 5, for every case. The harness kills only the sidecar that the case's own composition forked, by the recorder's `ChildProcess` handle (Q4 extends T103's kill rule to it and to nothing else). By ruling 1 for T104e, point 4, the worker's shell sends no signal and lists no process; the only signals are the cases' own, by handle (the kill run's selected sidecar, the landed files' death cases run unchanged in the children, and the real case's ADR-345 teardown). In a paid job the recorder also holds the paid custody sidecar's handle; nothing signals it (X6). Real `/usr/bin/sandbox-exec` only in deliverable 4 and in the landed real files the children run.
- **Points left to the worker:** the children's command lines; the overhead file's path in the job's world; the observer member's name; the file-open recorder's form.
- **Stop clauses:** a kill that needs a pid the harness did not start; the recorder's handle unavailable here with no coordinator ruling on its fallback, or P5's form and its fallback both failing (the coordinator rules on the P5 fix; P5 held, ruling 1 for T104e, point 3); a package change or a private import; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | HOST-05c's children (the real-backend `describe` in each on the real backend) and the overhead lines | 115 | 55 | 578 | 493 |
  | the kill run by the recorder's handle (the kill run's own fork) | 80 | 50 | 442 | 377 |
  | HOST-05h's two branches (the gate's `custody_unavailable` and `token_stale`) and the file-open recorder with its control | 90 | 50 | 476 | 406 |
  | `test/lv05-host-real.test.ts` | 40 | 30 | 238 | 203 |
  | **Total** | 325 | 185 | 1,734 | 1,479 |

  - **Checkpoint:** after HOST-05c and its overhead lines with their cases, measured; stop past 950 (priced about 578 at 3.4 for that item, with the shared support to about 780; ruling 2 for T104, point 7). The named cut, which only the coordinator takes, moves the named real case (about 70 raw, 238 at 3.4) to T104g as its own gated real case, which stays in T104g even when T104g's cut moves the pre-flight to T104h, for about 1,496 here. At this insert T104 to T104d measured about 2.36, 2.74, 2.80, 1.74 and 2.23 times their raw, so this part prices about 1,428 at 2.80, 1,479 at 2.9 and 1,734 at 3.4, under about 1,750, and the cut is not taken (ruling 1 for T104e, point 8).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): **`TURBO_FORCE=true pnpm test:matrix`** (a part with real-sandbox work), with typecheck and lint forced. If the cut moves the real case out, the coordinator's START says which form runs.
- **Shared decisions consumed:** SD-182 (T94a), SD-115 (T55), SD-186 (T72), SD-097 (T61), SD-169, SD-170, SD-171, SD-185 (T100). **Owned:** none of T104's; ADR-448 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
