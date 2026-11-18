# ADR-066: `Participant`, `Scorer`, `Spawner` and the engine ports

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T12
- **Requirement ids:** REQ-ARCH-217's seam side (SD-041)
- **Spec:** §4.1 (the seam list); A3 §5.2; K1 §3.3; W1 §3.3; K6 §4.1; X1 §8 and §11.2; U1 §3.5

## Context

`seamTypeHomes` (T2) places `Participant` in `./harness`, `Spawner` in `./coordination` and `Scorer` in `./measurement`. SD-041's consumers are the kernel (T51) and the measurement records (T86). "Engine ports" could mean the participant's run ports, or the one engine protocol in `contracts/engine`. That protocol is T77's (SD-141, REQ-DX-200).

## Decision

- **The engine ports** are the participant's run ports: `RunEnv` (the injected sink, decision point and budget, and optionally the model, exec handle and spawner), `RunHandle` (send, cancel, and committed events then live deltas), `RunSpec` and `PrincipalInput`. They sit in `./harness` with `Participant`, which declares its class and never infers it. The `Engine` interface and `heniochos/engine@1` stay T77's, and `./engine` is not opened here.
- **`Spawner`** (`./coordination`) spawns from a `SpawnRequest`: the child's spec, its `capability@2` requirements and its budget carve. It re-attaches to a child after a resume. It returns a `RunHandle` or a typed refusal.
- **`Scorer`** (`./measurement`) judges a `ScoringSubject` (the trial, the case, the frozen subject and the evidence). It returns T5's `OutcomeRecord`: scored, not-scorable or errored, never a zero for missing data.
- **`ContextControl`** (`./harness`, SD-039's C0 subset): `capabilities()` types `replace` and `refreshPrefix` true, and `rewind` and `omit` false. `ContextEdit` holds only the replace and refresh edits, on an exact `ContextItemRef`. `apply` returns the accepted receipt or the other `ControlOutcome` branches.
- **Homes.** `ContextControl` and `Assembly` join `seamTypeHomes`.

## Consequences

- T51 implements `Participant` over `RunEnv`. `evals` implements `Scorer`, and `subagents` (C1) implements `Spawner`.
- Three members wait for their owners' types: `RunEnv.effects` for the `EffectGate` seam (T37), `RunHandle.done` for T13's terminal outcome (D-T12-4), and `ContextEditReceipt.createdHandles` for T13's handle binding (D-T12-2).

## Alternatives considered

- **Declare `Engine` here.** That would be a second declaration site for T77's protocol.
- **Type `done` over T5's five-value run outcome.** T13 would then make a breaking change to the handle.

## Revisit trigger

T77 needs a port in `./harness`, or a C1 coordination port (W4's delegation port) needs `Spawner` refined.
