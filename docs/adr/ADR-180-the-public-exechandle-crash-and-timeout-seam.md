# ADR-180: The public ExecHandle crash and timeout seam

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T46
- **Requirement ids:** (SD-189; no requirement of its own. It serves INJ-01f, REQ-POS-602's crashed and timeout tool failures, and the LV-02 and LV-10 conditions for T100, T103 and T105)
- **Spec:** §3.4.1 (deterministic elicitation; REQ-ARCH-1301: injections are named); ADR-171 (T44's public wrapper seam, the pattern this follows); T40's run ledger (its scripted executors stood in for this seam)

## Context

SD-189 is this ticket's: a public seam that kills a command at a boundary and ignores one cooperative stop, entered through the public API only. T100's harness composes public seams only, with no private hook. T40 tested its unacknowledged-stop and crash branches with scripted executors in place of this seam (D-T40-2). REQ-ARCH-1301 asks that every injection be named.

## Decision

- **`injectExecFaults(handle, faults)`** wraps any `ExecHandle` (a sandbox handle, or a backend's) and returns an `ExecHandle` with an `injected` list. Each fault names the 1-based exec call it hits. A malformed plan is refused at construction (`config_invalid`): a call number below 1, a repeated call, an unknown boundary, or both kinds of fault on one entry.
- **Kill at a boundary.** Each kill reports the `SIGKILL` signal exit with no output, so the consumer sees a crash:
  - `before-spawn`: the command never starts;
  - `running`: the command starts under a hard stop, and the seam aborts it at the next timer turn after the call is issued;
  - `after-exit`: the command runs to its end, and its outcome is lost. Its streams are cancelled.
- **Ignore a cooperative stop once.** The caller's first cooperative stop is not passed on, so the command runs to its own timeout or its end. A hard stop is never ignored. The fault is listed only when a stop was actually ignored.
- **Named.** Every applied fault is appended to `injected` (`{ call, kill }` or `{ call, ignored: "cooperative-stop" }`), which the leg records as its injection.

## Consequences

- T100 composes this seam for INJ-01f and the LV-02 and LV-10 conditions, and T61's backend handles are wrapped as they are. The `running` boundary depends on the backend honouring a hard stop, which the backend's own kit checks.
- The core's own tests drive `running` and the ignored stop against a real `node -e` process. It is spawned from argv with no shell, in a per-test temporary directory removed at teardown. The core itself spawns nothing.

## Alternatives considered

- **A fault hook inside the provider interface.** Every backend would have to implement it, and a leg could reach it only through a private path.
- **Timing a `running` kill by milliseconds.** That is load-sensitive. The next timer turn follows every microtask of the call's set-up, so the command has started.
- **Reporting `killed{stop}` for a kill.** A crash is not a stop the caller asked for. INJ-01f's typed `crashed` failure needs the signal exit.

## Revisit trigger

- T100 needs a boundary this list lacks, such as one between a write and its write set.
- A backend starts commands asynchronously after its `exec` call resolves its set-up, so that `running` can land before the start.
