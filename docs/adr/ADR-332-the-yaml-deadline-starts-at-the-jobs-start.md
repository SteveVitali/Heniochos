# ADR-332: The YAML deadline starts at the job's start

- **Status:** Accepted
- **Date:** 2026-12-03
- **Ticket:** T94m.2
- **Requirement ids:** none stamped; it changes where REQ-PLAT-227's bounded work starts its deadline.
- **Spec:** none changed. Amends ADR-125's bounded-work decision, on the deadline's start point only. Settles D-T34a-1's start-point question; the default stays that row's question for REC.2.

## Context

ADR-125 runs each `parse` and `check` of `documents-yaml` in a fresh worker, and starts its deadline (`deadlineMs`) at the worker's `online` event. The worker then loads its job runner, so the deadline also counts the worker's own module load. D-T34a-1 (kind X, OPEN, routed to REC.2) records the risk: at the declared default of 1,000 ms, a parse can be refused `work_deadline_exceeded` under host load. T34a held `documents-yaml`'s own tests to a 30,000 ms test bound for that reason (`test/bounds.ts`), so its tests no longer showed the refusal. The production default and the start point were left to REC.2.

**Where it surfaced.** T94m.2's gate runs 1 and 3 failed `sdk`'s refused-skill case ("a refused skill's input … is captured as keyed content with its load fact"). It recorded two `trust.load.verified` facts where it expects three. Worker ruling 3's diagnosis found the cause:
- The skills loader parses each `SKILL.md`'s frontmatter at `YAML_DEFAULTS` (`sdk/src/defaults/run-skills.ts:292`).
- When `fmt`'s parse was refused, `load()` refused `fmt` but kept its verified fact (`instructions/src/skills.ts:492–499`).
- `fmt` then never reached `index()`'s recheck, so the third fact was never drafted.
- A temporary instrumentation showed the admission reader never answered `undefined` in the failing run.

**Measured on this host:**
- **Probe:** `scratchpad/T94m.2/repro/yaml-probe.mjs`, run at no package change. It makes 300 parses of a 2-line document at `YAML_DEFAULTS`: 60 one at a time, then 30 batches of 8.
  - At 08:57Z, load 29 to 43: 242 answered `ok` and 58 `work_deadline_exceeded`.
  - At 09:43Z, load 32 to 37, swap used 8.3 GB: 294 `ok` and 6 `work_deadline_exceeded`.
- **Worker start:** 328 workers spawned with this package's own options, at 09:44Z (load 33 to 37): 40 one at a time, 20 batches of 8 and 4 batches of 32.
  - From spawn to the runner loaded: median 346 ms, 99th percentile 1,238 ms, slowest 1,450 ms.
  - From `online` to the runner loaded alone: 53 ms to 1,139 ms.

**The operator's answer** (addendum 22, item 33, received 2026-12-03T09:38:21.283Z; `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `abd6c0160e0a0200f8b1a4f3149abecc32b22035928c095cdb5247e4dada8b8c`), verbatim: "Fix deadline start (Recommended)". The option read: "One separate commit in T94m.2 to documents-yaml (about 40 lines, patch 0.1.1), with an ADR amending ADR-125. The deadline starts when the job starts in its worker. A separate startup limit keeps a stuck worker from hanging. The 1,000 ms default stays REC.2's question. Then the whole gate reruns once."

## Decision

1. **The start point.**
   - The worker's fixed boot text now loads the job runner, posts one ready message (`READY`), and only then runs the job and posts its result.
   - The deadline (`deadlineMs`) starts when the parent receives `READY`. The worker's own start and module load no longer count against it. A main-thread stall before the result is taken still counts.
2. **The startup limit.**
   - A fixed internal constant, `STARTUP_MS` = 60,000 ms, runs from spawn to `READY`. It is not a knob and is not exported.
   - **Why that size:** it is about 41 times the slowest start measured above (1,450 ms), so host load does not reach it. It equals the deadline knob's own maximum, so no stuck start waits longer than the longest deadline a caller may set.
   - **Past it:** the worker is terminated and the call answers `work_failed`, with the reason "the bounded worker did not load its job runner within its startup limit and was terminated".
   - **Why `work_failed`:** the job never ran, so `work_deadline_exceeded` ("the work ran past its deadline") would be untrue. `work_failed` already means the bounded worker stopped without a result. No refusal code is added.
3. **The ready message.**
   - Only the fixed boot text sends `READY`. A job's result is a `Result` object, never that string.
   - The parent's one message listener handles both messages:
     - The first `READY` sets a `started` flag and replaces the startup timer with the deadline timer.
     - A later `READY` changes no timer.
     - Any other message is the result, and settles the call when it comes. A result before `READY` starts no timer.
   - Settling clears whichever timer is current, removes the listeners and terminates the worker, as before.
4. **Unchanged:**
   - the `deadlineMs` knob, its 1,000 ms default (REC.2's question, by the operator's answer above), its range, the refusal codes, the exports and the API report;
   - abort handling;
   - the kit's three deadline cases, which still hold, because their work runs past its deadline once started.
   - `test/bounds.ts` keeps its 30,000 ms test bound; its comment now gives the new start point.
5. **Version.** `documents-yaml` 0.1.0 to 0.1.1, a patch with no export change. `sdk`'s range `^0.1.0` admits it.
6. **The cases.** `test/deadline-start.test.ts` holds the call's clock with fake timers, so neither case depends on load:
   - **A whole deadline passing at `online` leaves a small parse to complete.** A spy on Node's own `Worker.emit` moves the clock by `deadlineMs` just after `online`. The old code answered `work_deadline_exceeded`.
   - **A worker that has not loaded its runner by the startup limit answers `work_failed`.** The case moves the clock past the pending timers before the worker can post. The old code answered `ok`.
   - Both failed on the old code in three runs out of three and pass on the new code. No test-only option or identity is added.

## Consequences

- A parse at the default no longer depends on how long its worker takes to start. That covers the skills loader, the C1 `documents` loader that ADR-125 foresees, and any adopter at `YAML_DEFAULTS`.
- A call can now take up to the startup limit plus its deadline. A worker that never loads fails after 60 s instead of at the deadline, and the call names the cause.
- The 1,000 ms default stays D-T34a-1's question for REC.2, so the row stays OPEN with a dated note.
- `sdk`'s watched resume case ("is rebuilt after the takeover…") parses the same frontmatter on its rebuild. The same cause is possible there but not shown, so it stays watched.

## Alternatives considered

- **A longer deadline for the skills loader only** (`run-skills.ts`). The operator declined it ("Longer limit for skills"); it leaves every other caller at the start-counting deadline.
- **No startup limit.** Without it, a worker that never posts `READY` would hang the call, which `online` had covered.
- **`work_deadline_exceeded` past the startup limit.** It would name a deadline the job never started.

## Revisit trigger

- A measured worker start over 15,000 ms (a quarter of the startup limit), or a `work_failed` with the startup-limit reason in any gate.
- REC.2's ruling on the 1,000 ms default.
