# ADR-454: LV-10's cancels, INJ-10p and the conservation check

- **Status:** Accepted
- **Date:** 2026-12-30
- **Ticket:** T105a, chain row 109a, at the reduced scope of worker ruling 1 for T105a. INJ-10o and INJ-10q left it for a part after their product fixes. It ran under ruling 1 for T105a as well.
- **Requirement ids:** none. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts` or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes:
  - **New files:** `test/legs/lv10-cancel.ts`, `legs/lv10-conserved.ts` and `legs/lv10-cancel.test.ts`.
  - **T105's files, extended:** `legs/lv10.ts`, `legs/lv10-fixture.ts`, `legs/lv10.test.ts` and `test/lv10-prechecks.test.ts`. Their cases keep their assertions.
  - **One other landed file, changed additively:** `test/legs/lv01.ts`. `Lv01Deps` gains `spend?` (:127–128), read at the job's step (:679).
- **Builds on:** ADR-160 (the settlement rules and the cancel re-read), ADR-330 (the cancel's precedence over an aborted call), ADR-392 (the scripted slot), ADR-393 (the seams), ADR-409 (T101's run path), ADR-434 (the mid-step aim), ADR-437 and ADR-438 (an in-flight cancel and a drain, as T103 met them) and ADR-453, whose P4 it corrects (decision 9).
- **Consumers:** T105b, T105c, T105e to T105i, the fix inserts decision 9 leads to, T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/T105a.md`.

## Context

LV-10 cancels a run in the middle of a model call and in the middle of a tool call, and checks that no reservation is left open. This part builds both cancels and one of the leg's three effect conditions at fixture, over T44's recorded exchanges with egress denied. Probes on the composed run first showed that the contract's forms of INJ-10o, INJ-10p, INJ-10q and the mid-tool fault could not work. The coordinator ruled each one.

## Decision

1. **A job may bind its own spend reading.** `Lv01Deps.spend` replaces `spendOf` at the job's step. `lv10Deps` binds `lv10Spend`'s total, so a run whose call was cut is charged at its bound and its job completes. An unknown spend still holds the job. Unset, every other leg reads as before.
2. **The mid-stream cancel is `cancel` r4.** It is T105's `cutMid`, which calls `runs/cancel` after the call's first event past `start`. ADR-434's mid-step aim fires at `start`, before the request is sent, so the two are never read for each other. The case uses the `drain` form:

   | | reading |
   |---|---|
   | the run | `cancelled` |
   | the call | sent, class `aborted` |
   | its charge | input 3 `derived` (the provider's count), output 256 `estimated` (the bound), `cost_usd` `unpriced` |
   | the job | `completed`, the charge logged as an estimate |

3. **The mid-tool cancel is `cancel` r5, with no injected fault.** A scripted `shell` runs `/usr/bin/env sleep 60`, and `runs/cancel` follows its dispatch marker. The placement kills it after the kernel's 5 s grace. `kernel.interrupt.applied` names the tool with `hard`, the effect settles `timeout{hard, acknowledged: false}`, and the run ends `cancelled`.
   - **What the leg's seed means here.** The seed is "a shell command ignoring cooperative stop". `shell` never offers its command a cooperative stop: it asks the placement for a `hard` one only. So the seed is a command that outlasts the grace, and SD-189's `cooperative-once` has nothing to act on.
   - **At fixture the command is a stand-in.** The fixture placement runs no process, so `outlasting` completes the command only when the kill's signal reaches it. The case reads that completion as well as the run's records.
4. **INJ-10p cancels while the second write's first read waits.** One scripted turn makes two `write` calls to one path. The first settles `ok`. The second is recorded and reads the file before its marker, and the cancel lands during that read. It settles `abandoned{cancelled}` with no marker and no write, and the run ends `cancelled`. That is REQ-RUN-335 as written: the cancel is re-read before the second wave's markers.
   - **This departs from `leg-amendments-r1.csv` line 99, for REC.2.** The line has the cancel land while the first wave runs. Here it lands after the first write has settled.
   - **Why:** the kernel runs a turn's calls one at a time and stops before it proposes the next once a cancel is recorded. In the drafted form the second write is never proposed, so it has no effect record to settle and no action (read by a probe).
   - **How the read is held:** `heldRead` wraps the run's injected placement and holds the read's answer until the call's own stop signal, with no sleep or polling.
   - **The two-paths mutant is weak in this form.** It fails the case only because the held read never comes, so no cancel is sent. The cancel sent after the second write's marker is the stronger one, and also fails it.
5. **INJ-10p has no GATE-LIVE-0 run yet.** One run takes one cancel, and r5's is the mid-tool one. INJ-10p is read in its own one-run job at fixture. The coordinator settles its live seat at T105e's insert. An injected placement applies only where the job is given one, so a live run cannot use `heldRead` as it stands.
6. **The placement** (`LV10_PLACEMENT`, `checkLv10Placement`):

   | run | holds |
   |---|---|
   | `cancel` r1 to r3 | kept for T105e's packed `bin` |
   | `cancel` r4 | mid-stream |
   | `cancel` r5 | mid-tool |
   | `wall` r1, r2 | kept for INJ-10o and INJ-10q, nothing built |
   | none | INJ-10p |

   The check refuses a condition off its own run, a kept run used, a second cancel on one run, and any other part's run.
7. **The `cancel` job runs in process at fixture only as `CANCEL_IN_PROCESS`.** There r1 to r3 carry no condition and stand for nothing. `runLv10Job` still refuses the job in its own form, so it cannot be started without the `bin`'s runs by mistake.
8. **The conservation check** (`legs/lv10-conserved.ts`) reads a run's records against its accounting stream.
   - **Each guard reservation** is settled once, before the run's last record, by the one guard record that names it. The account released the rest on that record's proof, and kept exactly what the record charged (the whole money bound where the cost is `unpriced`). No price is worked out again.
   - **A broker lease's reservation** has no guard record. It must be released or reconciled on the account. No fixture run has one, so that branch is shown on a constructed record only.
   - **It runs on every LV-10 subject run at fixture,** T105's included: `oneRun` and `ranOf` throw on a finding.
9. **ADR-453's P4 does not hold on the composed run.** P4 read `EffectGate.close` in the code and expected a close to settle a still-dispatched effect `unknown{run_closed}` and resolve it `unresolved{by: run_close}`. The gate does that, but the composed run never calls it at such an end. The kernel appends the terminal itself (`kernel/src/kernel.ts:2337`, :2829), and `close` is called only on a resume and on a parked cancel. Run at fixture, a run that ended `cancelled` and one that ended `budget_exhausted` each left an effect dispatched with neither record. Three findings go to fix inserts the coordinator names:

   | requirement | on the composed run |
   |---|---|
   | REQ-RUN-342 | a run that ends with an effect still dispatched writes no close group |
   | REQ-RUN-317 | an idempotent effect stopped without acknowledgement is not re-executed |
   | (none named) | a `write` recorded as stopped `hard` later settles `timeout{cooperative, acknowledged: true}`, and the run goes on |

10. **A drain during a model call, read by a probe and not a case.** `engine.close` landed after the call's first event past `start`.

    | the wrapper on the abort | the call | the run | the drain answers |
    |---|---|---|---|
    | returns | `aborted` | `suspended{host_shutdown}` | `suspended: 1` |
    | throws | `unknown` | `failed`/`budget_unpriced` | `suspended: 0` |

    So the `failed` end T103e read comes from its aim's throw, as with a cancel (ADR-453 decision 9). One difference stays open: T103e's note gives that call's class as `aborted`, and this probe reads `unknown`. The probe's process exited 1, on an unhandled `ERR_INVALID_STATE` store error when the eval went on after the drain. Both readings were complete by then, but a run that ends so is not a case.

## Consequences

- **An LV-10 job with a cut call no longer holds.** Only a spend with no public record does.
- **D-T105-1 is met in part:** the two cancels, INJ-10p and the conservation check, at fixture. INJ-10o and INJ-10q are owed after the fixes, before the paid runs.
- **Not shown here:** anything live, a real process killed by a real placement, and a lease's reservation on a real account.

## Alternatives considered

- **Calling `EffectGate.close` or re-executing the write from test code.** Not taken: it would hide the findings of decision 9.
- **INJ-10p on r5, with the mid-tool cancel.** Not possible: a run takes one cancel.
- **INJ-10p in line 99's own form.** Not taken: the second write would leave no record to read.
- **Counting a lease's reservation without a finding.** Not taken: an open lease would pass at live unseen.

## Revisit trigger

- A fix makes the composed run close open effects or re-execute an idempotent one: build INJ-10o and INJ-10q, and re-read decision 9.
- The kernel runs a turn's calls in parallel: re-read decision 4, since line 99's own form may then work.
- `shell` offers its command a cooperative stop: re-read decision 3.
- T105e's insert settles INJ-10p's live run: change the placement and decision 5.
