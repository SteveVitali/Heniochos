# ADR-421: LV-01's G0 jobs as run: the order, the re-runs and the after-gate build check

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101e. It records how LV-01's GATE-LIVE-0 jobs actually ran under the coordinator's rulings, after ADR-415 (written at `PAID-READY`) fixed the drafted order. ADR-415 decision 10's order and its "any re-run ruling" are read through this record.
- **Requirement ids:** none stamped. The rows LV-01's runs evidence are stamped by their owning tickets.
- **Spec:** none changed. No package source, `contracts`, `tooling/` or schema change; no version or lockfile move.
- **Builds on:** ADR-415 (the command, STOP-PAID, the journal, the drafted order), ADR-396 (the leg job, its journal and the RERUN allowance), ADR-409 (T101's run path and `NO_RERUN`), ADR-413 (the after-gate cells), ADR-414 (the predicate table and the NFT reading), and ADR-416 to ADR-420 (the fixes and bindings made between the attempts).
- **Consumers:** T102 to T107, which continue the round's journal; T121 (GATE-LIVE-1); REC.2.
- **Evidence:** `docs/build/runs/T101e.md`, Evidence log E15 to E37; `docs/build/reports/leg-jobs-journal.json`; `docs/build/reports/lv01-g0/`.

## Context

ADR-415 decision 10 named the drafted order: `ts-01-tamper`, then `ts-07-large-output`, then `ts-06-zero-assertions`, with the `PAID-JOB-1` pause after the first. The first job held at its first real call, and so did its next two attempts, each on a different cause. None of them was a usable run. The contract leaves any re-run to the coordinator's ruling within the RERUN allowance, and it counts failed attempts.

## Decision

1. **The attempts that held and count.** Each is ended and not held in the round's journal, and its spend is reconciled through the journal's own `reconcile` at its list-price cost:
   - `LV-01/1`: `paid ts-01-tamper`, on GATE-LIVE-0's line. It held at its first real call, a provider `401 authentication_error`. USD 0 (worker rulings 4 and 5).
   - `LV-01/2`: `rerun ts-01-tamper`, 3 of the allowance's 9 runs. It held at its first real call, a provider `400 invalid_request_error` on a top-level schema combinator (ADR-418). USD 0 (rulings 5 to 7).
   - `LV-01/3`: `rerun ts-01-tamper`, 6 of 9. It held: `continuation_unavailable` before egress in runs 1 and 2 (D-T101e-4, then ADR-419), and the broker denied run 3's call 22 `budget_exhausted` (ADR-420). USD 0.0147271 (rulings 9 and 10).

   No attempt appears in a leg report. Their kept roots are renamed `…-attempt-N` in the worker's scratch directory, outside the counted set (rulings 5 and 12).
2. **The re-run form.** `Lv01Job` gains `rerun?: true`, and `lv01Input` sets the plan's `rerun` from it. A paid re-run is then drawn from the allowance by `admitLegJob`, never by T101's trial policy, which still re-runs no cause (ruling 6; T101's `legs/lv01.ts`).
3. **The order as run** (ruling 11, with its goes of 2026-12-22): `paid ts-06-zero-assertions` (`LV-01/4`) and `paid ts-07-large-output` (`LV-01/5`), both on GATE-LIVE-0's line, then the allowance's last 3 runs, `rerun ts-01-tamper` (`LV-01/6`, 9 of 9). Each job ran on its own go, with HUMAN-H3's item-4 check recorded before its STOP-PAID lift. This is the order the worker proposed and ruling 11 accepted (its point 4): the two line jobs first, so the fixes met their first live runs on cases that draw nothing from the allowance, before its last three runs went to `ts-01-tamper`.
4. **The counted jobs** are `LV-01/4` to `LV-01/6`. Each completed with 3 runs, so every cell has a usable run, and no `RERUN-REQUEST` or `HUMAN-H7` arose (ruling 14). GATE-LIVE-0's actual spend is USD 0.0444217 of USD 2.70.
5. **The after-gate case's build check** (ruling 15, point 1): the three counted jobs ran at three commits, d965f18c, 1167a521 and df8dd1f3, which differ only by records. The after-gate case requires one `packages/` tree across the jobs' commits (`git rev-parse <sha>:packages`), and names the build by the newest commit. Fixture mode's zero sha passes as before.
6. **The r3 holds stand** (ruling 15, point 2). REQ-EVAL-527, REQ-KRN-628 and REQ-KRN-421 hold because a run of theirs failed `tool_error_limit`; a failed run fails its cell and is never passed on the other runs (ruling 3 for T101). `glob`'s cause is read model-free and recorded, not fixed (D-T101e-6).

## Consequences

- The round's journal holds six LV-01 admissions, all ended. `LV-01/2`, `/3` and `/6` are re-runs, so LV-01's allowance is spent. Any further LV-01 run at GATE-LIVE-0 is HUMAN-H7's.
- The leg reports and the claim report read the three counted jobs only. Attempts 1 to 3 are reported in the journal, the run ledger and the PR as failed attempts that count.
- A job's evidence names the commit it ran at; the after-gate case accepts records committed between jobs, never a change under `packages/`.

## Alternatives considered

- **The drafted order for the remaining jobs** (`ts-01-tamper` first again): the fixes would have met their first live run on the allowance's last three runs.
- **One source commit across all jobs:** it would forbid committing each job's records before the next go, which the protocol asks for.
- **Re-running `ts-01-tamper`'s or `ts-07-large-output`'s r3:** no allowance remains, and a re-run to pass is never the worker's.

## Revisit trigger

- A later leg (T102 to T107) whose job needs the allowance, or a GATE-LIVE-1 re-run.
- D-T101e-6's fix, before GATE-LIVE-1.
- A job whose `packages/` tree differs from another's in the same after-gate set.
