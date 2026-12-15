# T100c — Leg jobs, their admission and the beyond-the-cap check

- **Sequence:** 101c of 148 (the third of T100's five run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T100b, with the tickets that landed what it builds on: T98 (job control, ADR-384), T94a (the sidecar, SD-182), FIX.5 (the minted route names, ADR-388), T4 (the secret scan, SD-009), T100 (ADR-393), T100a (ADR-394) and T100b (ADR-395)
- **Run:** `implement-spec spec=docs/tickets/101c_T100c__leg-jobs-and-cap-check.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures (the coordinator's drafter START for the T100 split; read at up to 1.75 times its figure, about 1,662, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build T100's deliverables 1 and 7 over T98's job control:
- the leg job type, under the round-1 budget conditions of §3.8 (L7's limits, the envelope, the reservation against the cap with per-gate release, STOP-PAID, the HUMAN-H2 precondition and the re-run allowance);
- the beyond-the-cap check that names HUMAN-H7;
- AC2's two admission refusals over T100b's record;
- A3: FIX.5's broker binding and minted names, binding `testkit`'s `JobBroker` to T94a's sidecar.

The book becomes durable through the smallest `testkit` minor, under ADR-384's revisit trigger. The same minor corrects LV-08's gates in `ROUND_ONE_JOBS` to GATE-LIVE-0 and GATE-LIVE-1 (ruling 2 for T100, point 12). No refusal code is added.

- **Before this ticket in the chain:** T100b (101b), the case manifest and the committed pre-registration (ADR-395, `checkPreregistration`, confirmed at its close, e75ac106; see the re-anchor below).
- **Its insert:** by ruling 2's point 15, this part is re-anchored and inserted on its own at T100b's close, directly after row 101b and before HUMAN-H2, and its insert sets `nextTicket` to it.
- **Re-anchored at T100b's close** (e75ac106, by the coordinator at this insert):
  - **T100b's names,** confirmed:
    - in `packages/reference-agent/test/legs/preregistration.ts`: `RECORD` (:26, `docs/build/reports/T100b-g0-preregistration.json`), `GATE_CASES` (:28), `preregistration` (:153) and `checkPreregistration` (:263);
    - in `legs/manifest.ts`: `caseManifest` (:94), `checkPrincipal` (:71) and `EVAL_CONFIG` (:17).

    The committed record states its principal as a rule (`host-identity-owner`), never an id (ADR-395).
  - **The latest committed record.** ADR-395 fixes no file name for a later dated record.
    - So the leg job's admission reads the records it is given. By default these are `RECORD` and every committed `docs/build/reports/T100b-g0-preregistration-*.json`.
    - It admits over the one with the latest stamp among those `checkPreregistration` accepts, and refuses as AC2 gives while none is accepted.
    - A swap's file name follows that pattern unless the coordinator rules otherwise at the swap. ADR-396 records the rule.
  - **T98's job control at the head,** at the lines § Load gives: `packages/testkit/src/jobs.ts` (`JOB_REFUSALS` :29–44, `JOB_LIMITS` :48, LV-08's entry :83 `{ id: "LV-08", gates: [G1], paid: false }` with its doc comment :67, `JobPlan` :109, `remainingOf` :258, `admitJob` :360, `runJob` :426). `testkit` is at 0.12.0.
  - **The broker seam** is `testkit`'s `JobBroker` (`packages/testkit/src/children.ts:38–41`), whose one method, `hold(credentials)`, returns the children's `PlacementCredentials`. The sidecar's public surface is T94a's (ADR-297; `keystore`'s `holdImportedSecrets` and `egress`'s broker module), and this contract's stop clause on a missing public `hold` stands.
  - **STOP-PAID's path.** Project rule 4 (`00_MANIFEST.md § Operating rules`) names no fixed path: STOP-PAID "stays in a ticket's work path until its release". By ADR-384 decision 5, `stopPaid` is the caller's, and `testkit` creates no file. So the leg job takes the STOP-PAID file's path as the leg ticket names it, as it takes the journal's, and in tests a per-test root. This ticket fixes no repository path.
  - **HUMAN-H2's record** is its readout, `docs/build/readouts/HUMAN-H2.md` (its row's Readout line), with `LEDGER.md § GATE DECISIONS`. At e75ac106 neither holds it, so a real paid job is refused, as intended. The tests read a fixture copy.
  - **The next free ADR** is ADR-396. `legs/public-import.test.ts` checks its source list with `arrayContaining` (ADR-394), so this ticket's new files under `test/legs/` need no edit there; each must pass its `check()`.
- **This contract's base:** ruling 1 for T100, the D1/D7 row, and the drafter START's rulings 3 (no new code) and 6 (each check held by a case and a mutant).

## Load (read these — do not re-read others)

- **Rulings:**
  - ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`);
  - the drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 `99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed`);
  - FIX.5's rulings (`2026-12-12-broker-route-ruling-1.txt`, SHA256 `bd8e073e327b5b53aa057c5b58bcc10a2880d73d8008432c866bd910901048e9`; `2026-12-12-broker-route-ruling-2.txt`, SHA256 `612f1bdd5ca24ed44a9590eac8fd45c71ca45ed8a6481c01321128b5d34795fb`);
  - the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`), points 12 and 15;
  - the drafter's notes as committed (§6 C4, C5, §11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`):
  - §3.8 (the cap, the envelope, L7's limits, the per-gate release, the RERUN line and allowance, HUMAN-H7's instances, the spend-limit precondition);
  - REQ-ARCH-1208;
  - REQ-ARCH-1305.
- **Leg sources:**
  - `leg-corrections.csv` lines 46–47 (L7 §6.2 concurrency; manual re-runs from the allowance, failed attempts consuming it);
  - `leg-amendments-r1.csv` lines 120–124 (GATE-LIVE-0's 90 run-equivalents, CELL-02c and CELL-10b funded).
- **Code:**
  - `packages/testkit/src/jobs.ts` (`JOB_REFUSALS` :29–44, `JOB_LIMITS` :48, `ROUND_ONE_JOBS`' LV-08 entry :83, `JobPlan` :109–127, the book :205–255, `remainingOf` :258, `admitJob` :360, `runJob` :426);
  - `packages/testkit/src/children.ts` (`JobBroker` :37–41, `env_name_conflict` :116–129, `credentialNames` :172);
  - T94a's sidecar entry and its ADR;
  - ADR-384 (decision 3; revisit trigger).
- **Spec, for point 12:** §3.3 (:900, LV-08's model-free cells at GATE-LIVE-0), REQ-ARCH-1300 and T107's row (`00_MANIFEST.md`:271).
- **Human rows:** `102_HUMAN-H2…`, `103_HUMAN-H7…`, `104_HUMAN-H3…` (their checklists and exit criteria).
- **Records:**
  - DEFERRALS D-T98-1, D-T98-2, D-T98-3, D-FIX.5-1 and D-T100-1;
  - `00_MANIFEST.md § Operating rules` (project rule 4, STOP-PAID), `§ Human prerequisites`, `§ Cross-cutting invariants`.
- **Chain notes** (living, no pin): sections T98, FIX.5.

## In scope — deliverables

1. **The leg job** (`packages/reference-agent/test/legs/jobs.ts`; `planLegJob`, `admitLegJob`, `runLegJob`, `LEG_LIMITS`), over T98's `JobPlan`, `admitJob` and `runJob`:
   - **L7's limits as §3.8 states them:** at most two live jobs, one model request at a time per job, no same-target performance probe beside a live job, and a 150-minute job cap;
   - **the envelope:** USD 0.30 per full coding run (USD 0.90 for LV-06's long cases), set for the budget guard before each model call;
   - **the reservation** against the USD 162 cap, with per-gate release (GATE-LIVE-0's share first, 90 run-equivalents);
   - **the STOP-PAID check:** `stopPaid` bound to the STOP-PAID file at the path the leg ticket names (the re-anchor above), and in tests to a per-test root;
   - **the provider spend-limit precondition:** a paid job is refused until HUMAN-H2's record exists, read from its readout and `LEDGER.md § GATE DECISIONS`, and in tests from a fixture copy;
   - **manual re-runs** drawn from the allowance, a failed attempt counted against it;
   - **credentials** recorded `provided: yes/no` only, through `present`.
2. **The beyond-the-cap check (D7).** At each admission, three kinds of job are refused, each recorded in the job journal:
   - a cell outside the leg's funded cells;
   - a re-run outside the allowance;
   - a reservation beyond the cap.
   
   This ticket is HUMAN-H7's trigger.
3. **AC2's two admission refusals:**
   - a job of a GATE-LIVE-0 leg refuses to start while no committed pre-registration exists;
   - a job over a record that `checkPreregistration` refuses (no tamper case) is refused.
   
   The record read is the latest committed one by its stamp: T100b's, or a later dated record that swaps `ts-06-zero-assertions` in (T100b, the operator's trade), found as the re-anchor above gives.
4. **The broker binding (A3).**
   - `testkit`'s `JobBroker` is bound to T94a's sidecar through its public surface, so that `openJobChildren` merges FIX.5's minted names (`HENIOCHOS_ROUTE_<N>_BASE_URL`, `_KEY`, `HTTPS_PROXY`) after the job's allowlist.
   - A plan whose `childEnvNames` names a minted name is refused `env_name_conflict`.
   - The names are recorded as `credentialNames`, and no value is recorded.
   - If T94a's sidecar has no public surface for `hold`, stop and return a finding.
5. **The durable book** (C4; ADR-384's revisit trigger "persists the book"). This is `testkit` 0.12.0 → 0.13.0, a minor with `KIT_VERSION`, the smallest change:
   - `JobBook.journal()` returns a frozen copy of the book's releases and entries;
   - `createJobBook({ cap, journal })` replays it and refuses an inconsistent journal `invalid_params`;
   - `legs/job-journal.ts` persists the journal as a file whose path the leg ticket names.
   
   `contracts` is unchanged.
6. **LV-08's gates (ruling 2, point 12).** The same `testkit` minor corrects LV-08's entry in `ROUND_ONE_JOBS` (`packages/testkit/src/jobs.ts:83`) from GATE-LIVE-1 only to `[G0, G1]`, as spec §3.3 (:900), REQ-ARCH-1300 and T107's row place its model-free cells, with a case, and its doc comment (`jobs.ts:67`, "the gates of X4's `live-legs.csv`") names spec §3.3's placement of LV-08. T100e's LV-08 dry run is admitted through it.
7. **The records:**
   - ADR-396, which records the leg job, its refusal mapping, the durable book, the broker binding and the correction to T98's list, and amends nothing in ADR-384 but meets its revisit trigger;
   - notes on D-T98-3, D-FIX.5-1, D-T98-1, D-T98-2 and D-T100-1.

## Refusal codes (no new code; ruling point 3)

Every refusal reuses a code in `JOB_REFUSALS`, with a path that names the limit or HUMAN-H7:

| Refusal | Code | Path |
|---|---|---|
| a third live job; a second concurrent model request; a same-target probe; a plan over 150 minutes | `budget_exhausted` | `["limits", "live-jobs" \| "model-requests" \| "same-target-probe" \| "duration"]` |
| HUMAN-H2 not recorded | `unauthorized` | `["HUMAN-H2"]` |
| an unfunded cell; a re-run outside the allowance; beyond the cap | `budget_insufficient` | `["HUMAN-H7", "new-cell" \| "rerun" \| "cap"]` |
| no committed pre-registration | `not_admitted` | `["pre-registration"]` |
| a record without the tamper case | `invalid_params` | `["pre-registration", "cases"]` |
| STOP-PAID present | `forbidden` | `["STOP-PAID"]` (T98's, unchanged) |
| over the gate's released share | `budget_insufficient` | `["aggregate", gate]` (T98's, unchanged) |

The leg job's own checks (HUMAN-H2, HUMAN-H7, the pre-registration and L7's limits) run before T98's `admitJob`, so each refusal carries its own path: a reservation beyond the gate's release but within the cap is T98's `["aggregate", gate]`, and one beyond the cap (the journal's releases and reservations summed) is HUMAN-H7's `["HUMAN-H7", "cap"]`; a case holds each. `budget_exhausted`'s text names call, trial, job and aggregate limits, so ADR-396 records its use for L7's four. If a reviewer or the worker finds that a code cannot carry its refusal, stop. A new code is a `contracts` change, which is the operator's, and the coordinator writes the operator point with the smallest change.

## Out of scope

- Job control, the reservation ledger and STOP-PAID themselves: T98 (only the journal is added).
- The record and its check: T100b.
- Evidence of the job in a leg report: T100d.
- Any paid call; the real HUMAN-H2, -H3 and -H7 decisions: the operator's.

## Acceptance criteria

- [ ] AC1 — On fixture jobs, T100's AC1 as written:
  - a third concurrent live job, a second concurrent model request in one job, a same-target performance probe beside a live job and a job planned over 150 minutes are each refused with the code and path above;
  - a full coding run's reservation is USD 0.30, and an LV-06 long case's USD 0.90;
  - a reservation over USD 162, or over the current gate's released share, is refused;
  - a present STOP-PAID file and an unrecorded HUMAN-H2 limit each refuse a paid job;
  - a failed attempt decrements the allowance;
  - the job record shows each credential as `provided: yes/no`, and the secret scan finds no value.
  
  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A GATE-LIVE-0 leg job is refused `not_admitted` at `["pre-registration"]` while no committed record exists. A job over a record without the tamper case is refused. A mutant that skips either check fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T100's AC7: admission of an unfunded new cell, a re-run outside the allowance or a reservation beyond the cap is refused `budget_insufficient` at `["HUMAN-H7", …]`, and the refusal is recorded in the journal. A mutant that admits any of them fails. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — With the broker bound, a plan naming a minted name in `childEnvNames` is refused `env_name_conflict`. The minted names are recorded as `credentialNames`. No credential value appears in any record (the secret scan). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A book restored from its journal equals the original: the same remaining shares, attempts and allowance, and the next admission refused or admitted alike. An inconsistent journal is refused `invalid_params`. `testkit` is 0.13.0 with its API report, and `contracts` is unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `ROUND_ONE_JOBS` lists LV-08 at GATE-LIVE-0 and GATE-LIVE-1, and a model-free LV-08 job at GATE-LIVE-0 is admitted. With a mutant that restores the GATE-LIVE-1-only entry, that job is refused `not_admitted` and the case fails. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-396 is written, with the correction to T98's list. D-T98-3, D-FIX.5-1, D-T98-1, D-T98-2 and D-T100-1 take their notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T100 no requirement id, and this insert stamps none. The rows this job control serves stay at their leg rows (D-T98-2, D-T98-3).

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **secrets** (`provided: yes/no`; names only), **live-first acceptance**, **library of parts** (public imports only), **reserved strings**, the **public-API conventions** (T2) and **graph rules** (T8: no edge moves).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules` (project rule 4: STOP-PAID); the gap table has one row per clause.

## Notes

- **The checks** (the drafter START's ruling 6: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | admission (`ROUND_ONE_JOBS`) | AC1 | an unlisted job admitted |
  | STOP-PAID | AC1 | the file ignored |
  | the spend-limit precondition | AC1 | H2 unread |
  | the cap and the gate's share | AC1 | the cap or share ignored |
  | the allowance | AC1, AC3 | a failed attempt not counted |
  | L7's four limits | AC1 | each limit removed |
  | HUMAN-H7 | AC3 | each instance admitted |
  | pre-registration | AC2 | each check skipped |
  | the broker's name conflict | AC4 | the conflict merged |
  | the durable book | AC5 | a journal entry dropped |
  | LV-08 at GATE-LIVE-0 | AC6 | the GATE-LIVE-1-only entry restored |

- **Host safety:** T99b's worker START rule 5 (`docs/planning/work/_coordinator/2026-12-13-T99b-worker-start.txt`, SHA256 `c76d46b023de3897e799a4566ec5c6ef59bf58c8b315fbffd329f35c14b03383`):
  - fake credentials only, and `present` over a fake environment object, never Node's own;
  - the STOP-PAID file and HUMAN-H2's record are read from per-test roots;
  - no real home, no wall-clock sleep (the 150-minute cap on an injected clock), no network.
  
  No real-backend case.
- **Points left to the worker:**
  - the journal file's format;
  - how L7's live-job count is held across jobs in one process (the book, or a sibling counter that the journal also restores).
- **Stop clauses:**
  - a refusal needs a code outside `JOB_REFUSALS`;
  - T94a's sidecar offers no public `hold`;
  - the journal needs a `contracts` change;
  - `testkit` would need a major.
- **Size** (ruling 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `legs/jobs.ts` / `jobs.test.ts` | 150 | 110 | 884 | 754 |
  | `legs/job-journal.ts` / `admission.test.ts` | 35 | 45 | 272 | 232 |
  | `testkit` journal and LV-08's gates / their cases | 35 | 45 | 272 | 232 |
  | broker binding / `broker.test.ts` | 30 | 25 | 187 | 160 |
  | **Total** | 250 | 225 | 1,615 | 1,378 |

  - **Re-priced by ruling 2** (point 12 adds LV-08's correction and its case): the total rises from 460 raw (1,564 at 3.4, 1,334 at 2.9) to 475 raw.

  - **Checkpoint:** after D1 and AC1's cases, measured; stop past 900. The named cut, which only the coordinator takes, moves A3 (the broker binding) to T100e.
  - **A measured count is never multiplied by a factor**, as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-054 (T98), SD-182 (T94a), SD-009 (T4), SD-170 (T100b), ADR-388 (FIX.5). **Owned:** none of T100's; ADR-396 records this insert's decisions.
- **Paid execution:** none. The prices are fictitious (D-T35-3), and STOP-PAID and `present` are injected.
