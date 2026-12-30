# ADR-456: An answer or a cancel sent while a held run is closing

- **Status:** Accepted
- **Date:** 2026-12-30
- **Ticket:** FIX.23, chain row 109c, under rulings 1 and 2 for FIX.23 and worker ruling 1 for FIX.23.
- **Requirement ids:** none stamped, and none bound. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry or `contracts`. There is no new refusal code, package export or dependency. Extends ADR-339 decision 4: its write form now also takes a run that the engine still holds and no longer drives. Closes ADR-317's F7 for such a run. It rewrites neither. Amends ADR-434 decisions 7 and 11 in LV-02's test child alone (decision 8 below). Builds on ADR-260 (the host's driver stop), ADR-297 (one live run), ADR-311 (the run methods' held handles), ADR-328 (the broker's close in a run's exit), ADR-342 (the resumed run's approved calls), ADR-363 (the slot a resume waits for) and ADR-374 (a construction that is refused or throws).
- **Consumers:** T105c and the leg jobs after it, T106, T115 (LV-04, for the listing of a parked run), and REC.2.
- **Evidence:** the run ledger `docs/build/runs/FIX.23.md`.

## Context

An engine that resumes a run into an approval wait does not let go of the run at once. The kernel counts the approvals still pending, releases the run's lease and exits. Then the composition closes the run's servers and its egress broker, and only after that does the engine drop the run. From the count to that point the engine held the run and could no longer act on it. This record calls it **the span**.

T105b found the first symptom in LV-02's `appr` job (ADR-455): an answer sent in the span was refused `ledger_unavailable`, nothing was recorded, and the job stopped at its bound. The engine asked only whether it held the run. ADR-339's takeover serves a run that no engine drives, so it was never reached.

Pa1 probed the landed source before the change. Each reading was taken with the exit held open by a promise:

| What was sent | What the landed engine did |
|---|---|
| an approve in the span, after the lease's release | offered it (`approve: true`), then answered `unavailable` `ledger_unavailable`, nothing recorded |
| an approve between the count and the lease's release | answered `success` and recorded it; **nothing drove the run on** until a later `runs/resume` |
| a cancel in the span | `outcome-unknown` `handler_fault` before the kernel's exit and `run_not_driven` after it, nothing recorded |
| an answer to a started run stopped at its ask, its broker closing | `unavailable` `ledger_unavailable` |
| `runs/resume` of a run the engine drives | refused `run_limit_reached`, **and the engine dropped the run it was driving**: its next ask was denied, and `runs/send` was refused `run_not_driven` |
| a `runs/resume` refused in an unparked run's span | the same: an answer was then refused, and a drain did not wait for the exit |
| an answer whose takeover was still building as the engine drained, or one sent just after the drain had read its runs | took the run over and drove it to its end, while the drain was open |

The second row is the worst of them: the client was told that its approval was taken, and it had no effect. LV-02's own case shows it over real processes (Decision 7).

## Decision

1. **The signal.** A run's kept drive carries one signal that says whether it can act on an answer or a cancel now (`DriveSignal`, `composed-run.ts:429`): `open()`, and `changed()`, which settles at its next change. It is a member of `StartedRun` and stays off the public `ComposedRun`.
   - **A started run's** signal opens as its drive starts.
   - **A resumed run's** signal opens when its resume counts no approval pending (`counted`, `composed-run.ts:2243`; `composed-resume.ts:316`). With one pending it never opens: that drive is leaving, and an answer committed through it would reach nobody.
   - **Both shut** when the kernel's own exit settles, ahead of every close that follows it (`shutAt`, `composed-run.ts:673`).
2. **The host keeps two holds** (`composedHost`, `composed-engine.ts:237`): the drive the engine keeps, until that drive's exit settles, and a resume's late handle, until the resume is kept or refused. The kept drive stands for the run while both exist. So a refused `runs/resume` or `runs/unpark` leaves the run held as it was: its asks are offered and answered, and a drain waits for its exit.
3. **The route** (`routed`, `composed-engine.ts:875`), for `approvals/answer` and `runs/cancel` alike:
   - **In place** while the kept drive's signal is open, with no wait.
   - **Otherwise the call waits** until the signal opens, or until no drive is kept and no resume is pending. After each wait it reads again which drive is kept.
   - **Then ADR-339's path,** unchanged: the pre-check, the takeover, and the answer or the cancel committed through it. A shell call's approve is therefore still refused `recovery_unsupported`, with nothing recorded.
   - **One waiting call of a run at a time,** in the order they came. The next one reads what the one before it left, so a second approve is answered `already_resolved`, a cancel after an answer cancels the run which that answer drove on, and an answer after a cancel is refused `closed`.
   - **It never sends twice.** A refusal is the client's to read. Nothing is polled or re-asked.
4. **A cancel** of a run whose terminal is committed is refused `closed` before any wait. After a wait the terminal is read again, before the takeover.
5. **What ends a wait.** The wait has no timer of its own. Three things end it:
   - the exit it waits on (the list below);
   - the caller's `signal`: the call is answered `unavailable` `ledger_unavailable`, and no takeover follows;
   - the engine's drain: the call is answered `unavailable` `host_shutdown` at once.
6. **The drain's mark** (`composed-engine.ts:1170`) is set before the drain reads its held runs. A takeover for an answer or a cancel reads it after its claim and again after its build, before the resume or the cancel takes the lease (`composed-engine.ts:697` and `:726`; `composed-resume.ts:76` and `:134`). A drive that is kept after the mark, which the drain never read, is stopped `host_shutdown` (`composed-engine.ts:673`).
7. **LV-02's case.** The resuming child reads the approval, waits for the last record the takeover commits (the binding of the last context the killed run had bound) from the store's commit notification, and answers once. T105b sent the answer the same way on the landed build and read `ledger_unavailable` in five of five. With only the route's reading put back (this ticket's mutant), the answer landed between the count and the release: recorded, `success`, and the run went no further. With the fix it succeeds in all five replicates and each run goes on to its end.
8. **LV-02's approval aim holds** (worker ruling 1 for FIX.23; `reference-agent`'s `test/lv02-engine.child.ts` alone). This amends ADR-434 decision 7, which says that each aim reports one line and holds. The approval aim reported its line and let the run go on, so how far the run got before the kill depended on the load.
   - **The hold.** Where the read shows the request as the run's last record, the child writes its line and then blocks the process, for at most 10 s. Nothing more is committed before the kill. A child that nobody kills goes on, and its case reads red.
   - **The line leaves before the block.** A line can stay queued only behind bytes that the job has not read. The job's grant of the step's model request shows that it had read all that came before, and since then the child has sent only that step's few short lines. So the channel takes this one at once. Measured apart from the job: with 0 to 7,000 unread bytes ahead of it the line left at once, though the reader was busy; behind 100,000 it did not.
   - **CELL-02c's third trial is not held** (`parks`): it must go on to park and to answer.
   - **A run that had parked anyway** is resumed by the resuming child through `runs/resume` before it answers. `approve` is unchanged.
   - **Shown** with the job's kill delayed by 500 ms and the children on the host's clock. With the hold, five snapshots of five end at the request. Without it, all five end parked, at `ledger.run.suspended`, and each run is still resumed, answered and driven to its end.
   - **ADR-434 decision 11** says that no persisted wait stands after the kill, so that the next engine's sweep takes the run over. That holds for a kill at the request's commit. After the park it does not: the wait stands `waiting`, the sweep skips the run, and the engine lists no approval for a run it has never driven.

**What stays as it was:** the listing (`approve: true` in the span, which is now true for each ask that an answer can rebuild), `runs/resume`, `runs/unpark` and `runs/send`. In the span, `runs/send` is refused `run_not_driven`, a second `runs/resume` waits behind the first, and an unpark with an older head is refused `conflict`.

### What an exit waits on

A waiting call waits for the kept run's exit. Each wait inside that exit was read, and none waits on the waiting call:

- the kernel's release of the lease, an append to the store;
- the close of the run's servers (`mcp.close`), then, for a started run that was stopped, the read of its head and its lease's release (`releaseRecordedStop`);
- the broker's close: the sidecar's reply to `stop`, and the commits already queued on the client (`egress`'s `client.ts`, `close`); then the lease settlements (`leases.close`). A decision still pending on an egress ask is not in that queue;
- the mount's removal, for a run that ended.

Around the takeover:

- the run's slot (`disclosures.resuming`), which a plaintext export of the run can hold. An export ends by its own reads and its revocation, not by an answer;
- the claim, whose one live run may be another run that is closing; its exit is bounded by this same list;
- the reads and the retirement of a scope's content port, in the order `serially` keeps. No waiting call holds a place in it.

## Consequences

- **An answer or a cancel in the span is taken once, after the exit.** The client waits for the broker's close, tens of milliseconds in LV-02's runs, in place of a refusal it had to retry.
- **A stuck close is a stuck wait.** A sidecar that never answers `stop` holds the calls that wait on it, as it already held `runs/resume` and the drain. The caller's `signal` and a drain are the ways out.
- **One bounded circle.** A recovered command that runs before the count can raise an egress ask. An answer to that ask waits, because the resume has not counted, and the command waits for its ask. The command's own timeout ends the circle, the resume then counts, and the answer is taken. Before this change the answer was committed in place. This was read from the code and not run.
- **A cancel that waited may meet a drive that has just opened and is about to fail its replay.** It is then answered by that drive, as a cancel of any driven run is.
- **LV-02's `appr` stops had two causes, and both are closed.** The first is the defect above. The second was the kill that landed after the park (decision 8): the resuming child's `approve` then read an empty listing until its 60 s bound. It was met twice by chance in about 45 jobs of this ticket. Forced in each replicate, it stopped the job at the first one, on this branch and on the base's own `sdk`. The bound itself is unchanged, and stays REC.2's.
- **At fixture, a run past its park does not wait.** The `appr` job's composition clock steps from 2026-01-01, while an ask's deadline is the host's. The wait comes to about 363 days, which is more than a Node timer holds, so it fires after 1 ms and the run ends `failed`, `approval_unresolved`. With the kill delayed by 100 to 500 ms and no hold, the first snapshot therefore ends `ledger.run.failed`, not parked. The hold keeps the job clear of it. The kernel's timer has no guard of its own (`packages/kernel/src/control.ts:41`).
- **Read, and not fixed here** (each has its line in `docs/build/LEDGER.md` § OPEN FINDINGS):
  - an engine that lists no approval of a parked run it has never driven, before a `runs/resume` drives it (decision 8);
  - the kernel's timer, which a deadline more than about 24.8 days away overflows;
  - erasure's stop of a run in the span;
  - a sweep's next run, or a `runs/start` in flight, that outlives a drain. The mark stops a started run at its next boundary, and does not refuse its start;
  - the exited run's content port, which a delayed retirement can close while the next takeover is using it;
  - a plaintext export of a run held by a late handle alone, which waits for that handle while the resume waits for the export's slot.

## Alternatives considered

- **For LV-02, one rerun of a stopped `appr` job, or the resume of a parked run alone.** Refused by worker ruling 1 for FIX.23. The first leaves each later gate and the paid job open to a stop. The second leaves the landed cases that pin the snapshot's last record red on each late kill.
- **Refuse the call in the span with a code that tells the client to retry.** Refused. Every client would need the retry, and the second row above would stay: a recorded approval that nobody acts on.
- **Drop the run from the host at the kernel's exit.** Refused. The next takeover would then find the sidecar's one broker taken, and a drain would not wait for the close.
- **Read the host's hold alone and take the run over whenever the lease is free.** Refused. The lease is released before the broker closes, so the takeover's own broker would be refused; and between the count and the release the lease is not free.
- **A timer that re-asks.** Refused by the contract. It would hide a stuck close and could send an answer twice.
- **Let calls that wait race.** Refused. The second takeover was refused `run_limit_reached`, so one of two valid calls was lost.

## Revisit trigger

- A close that can wait on an answer or a cancel, or a new wait in a run's exit: the list above must be read again.
- More than one live run per engine (ADR-297 decision 3), which changes what a claim waits for.
- A finding above is taken, or LV-02's `appr` bound is ruled on (REC.2).
- An LV-02 `appr` snapshot ends past its request with the hold in place.
- An egress ask raised by a recovered command is seen to cost that command its timeout, because the ask's answer waited.
