# ADR-464: `run wait` reads past a driver stop until the start-up sweep has ended

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** FIX.25, chain row 109g, under ruling 1 for FIX.25. T105e's probe found the gap (ADR-462; ruling 2 for T105e).
- **Requirement ids:** none. The contract stamps none. REQ-DX-320's C0 slice is stamped at T96b.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts`, the sweep, the kernel, the resume or the drain. There is no new refusal code, dependency or exit code. The packages that change:
  - **`sdk`:** `LiveEngine` gains `swept` (`src/defaults/roles.ts`).
  - **`reference-agent`:** `ReferenceEngine` gains `swept` (`src/engine.ts`), and the headless client reads on by it (`src/headless.ts`).
- **Amends:** ADR-376 decision 7, its sentence on a wait that reads the suspended head before the sweep's resume record; ADR-377 decision 7, "Reading on", and its consequence; ADR-377 decision 9, on cases that start a wait only once the resumed run is under way.
- **Builds on:** ADR-307 (the start-up sweep), ADR-376 and ADR-377 (the headless client), ADR-393 (the A5 seam), ADR-433 (the engine plane's `swept`), ADR-453 (LV-10's spend) and ADR-462 (the packed `bin`).
- **Consumers:** T105g, T105h, T105i, T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/FIX.25.md`.

## Context

A run stopped by its host is meant to be picked up by the next invocation. `run wait <run>` opens an engine over the same store, and that engine's start-up sweep resumes the run.

The engine does not wait for its sweep, and the client stopped at a suspended head as soon as it read one. So a `run wait` started at once read the old suspension, exited 7 and closed the engine, which ended the sweep. The run was never resumed. ADR-376 decision 7 states that stop. The landed cases missed it because each started its wait only after the resumed run had reached its model call, and no operator's process can know that.

## Decision

1. **The rule.** A driver stop's suspension is a place to wait, not an end, until the engine's start-up sweep has ended. Everything else about where an observation stops is as it was.
   - It holds for `run wait`, and for a `run` whose replayed start observes a drained run.
   - It reads the suspension's own `driverStop`, never a list the client keeps.
2. **The sweep's end is public.** `LiveEngine.swept` is a promise that settles once that engine's start-up sweep has ended, however it ended, and at once where there is nothing to sweep. It never rejects and carries no report. `ReferenceEngine.swept` is the same promise, over the engine its connections use.
3. **The end is sampled before each read, never after it.** Writing a page and answering its approvals both come between a read and its stop test. An end sampled at the stop test could belong to a head that is already stale.
4. **One last read decides.** Once an observation has gone on past a driver stop, the first read begun after the sweep's end is where it stops, and it exits by what the records then say.
   - **A `running` head ends it too,** with 7. A resume can commit `ledger.run.resumed` and exit recording nothing, and nobody then drives the run.
   - **One exception.** Where the client's own denial of an approval was accepted, that answer's takeover drives the run, so a `running` head is read on as a live run's.
   - **An observation that met no such head is as it was.** A settled sweep never ends it.
5. **No timer and no poll.** The wait races the next frame, the client's own stop and the sweep's end. A frame still awaited when the sweep ends is kept for the next wait.
6. **The client sends no `runs/resume`.** An observing command gains no mutation and no `run.control` authority. The sweep already owns the order, the lease and the gate.
7. **The `cancel` job's steps 2 and 3** (T105e's form) each gain their resume: `run wait` on a new process, started at once with a bounded `--wait-ms`, read to the run's terminal record.
   - **In the matrix** they run through the A5 `headless()` seam, which gains the `run wait` command line.
   - **The spend is read once, after the resume.** `lv10Spend` is unchanged: a call the drain cut is its `cut` part, and the resumed run's call its priced record.
   - **A reader closed before the first call** leaves a run that has sent nothing. That part is a known zero, and the resume makes the run's first call.
   - **`Injection.prices`** (`legs/driver.ts`) is new and optional. Without a price table, the seam's resumed call would have no price, and the job would be held.
   - **`seamControl`** reads a control with no resume, for T105e's cases, whose assertions stand.
8. **The packed `bin`'s resume.** Two gated cases, each run once (2026-12-31T13:52:08Z to 13:52:22Z), start `run wait` on a new `bin` process as soon as the first has exited. The model call is answered on the host from a recorded exchange, with a fake key.

   | first process | its exit | `run wait`'s exit | records, before and after | the run's end | spend, cut and priced |
   |---|---:|---:|---|---|---|
   | `--wait-ms` expired, its call held | 7 | 0 | 33, 70 | `completed`, `answered` | USD 0.000623375, USD 0.0000013 |
   | its reader closed before the first record | 141 | 0 | 12, 39 | `completed`, `answered` | zero, USD 0.0000013 |

   - Neither process attempted a network call or asked for a child it was refused.
   - **`/bin/ps`.** The contract expected each resume's fence to read the process table. The denial therefore passes `/bin/ps` by its exact path, and records it, only under the query member `fence=ps`, which the resuming process alone is given. The answering form still refuses it.
   - **Neither resume asked for it: it was started 0 times.** Neither run had recorded a placement for a command, so its takeover had none to fence. That the member passes `/bin/ps` and nothing else is held by a case over a plain Node child, not by a packed `bin`.
9. **Versions.** `sdk` moves from 0.21.2 to 0.22.0, and `reference-agent` from 0.13.0 to 0.14.0 with its peer range on `sdk` at `^0.22.0`. `pnpm semver` sized both (required major in 0.x, recorded major). `TARGET_DECLARATION_DIGEST` is recomputed as `sha256:3e09f34e81d76a2a25a15c06a8d7f075a508b43996345f216eae13c08a0bb507`, after the method reproduced 0.13.0's `sha256:832c1fa0…`.

## Consequences

- **The sweep's end bounds the wait, but not in time.** The sweep may first drive other runs to their exits, and one of those may be held on an approval. Only `--wait-ms` or a signal bounds the wait in time.
- **A run the sweep does not resume still exits 7,** now once the sweep has ended. The wait does not say why: the sweep's refusal is told to nobody (an OPEN FINDINGS line, REC.2's).
- **A signal during the wait** sends one `runs/cancel`, as on a live run. The engine may refuse it while the sweep holds its one slot, and the client then exits at the drain bound.
- **A resume already recorded before the first read is not a driver stop's head.** If one page holds both the suspension and `ledger.run.resumed`, the client reads a `running` head and observes it as a live run's. Were that resume to exit recording nothing, the wait would end only by `--wait-ms` or a signal, as for any run whose driver died without a recorded stop.
- **A run refused after its header** has no driver stop, so a wait on it is outside this rule (T105f's OPEN FINDINGS line).
- **For T105h and T105i:** the live job's steps 2 and 3 start their `run wait` as soon as the first process has exited, with no hold.

## Alternatives considered

- **The client sends `runs/resume` itself.** Not taken: decision 6.
- **The harness holds its wait until the resumed run is under way,** as T96b's cases do. Not taken: no operator's process can do it, so the job would show something an operator does not get.
- **The engine awaits its sweep before it starts.** Not taken: the sweep awaits each resumed run's exit, so the engine would serve nothing, `runs/cancel` included, until every one had ended.
- **Reading on past every suspension until the sweep's end.** Not taken: a run that waits on an approval or a timer has not been stopped by its host, and its reader is told so at once.

## Revisit trigger

- A packed `bin` run that has run a command is resumed: read `/bin/ps` there, through its member.
- The sweep tells its caller which runs it refused: give the wait's exit 7 its reason.
- A resume that exits recording nothing becomes impossible: decision 4's `running` clause can go.
