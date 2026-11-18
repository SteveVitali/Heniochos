# ADR-217: The local process-group `ComputeFence` with `StopEvidence` (SD-097)

- **Status:** Accepted
- **Date:** 2026-11-18
- **Ticket:** T61
- **Requirement ids:** REQ-DX-154 (stamped by T25; this is its `sandbox` implementation); related: REQ-RUN-340, REQ-RUN-333
- **Spec:** §7.1 (teardown and the declared gap of the Linux partial mode); T9's ADR-051 (`ComputeFence` in `contracts/compute`); T39's ADR-159 (`stopOf`, the gate's proof check); S2:547; X1r1 canonical-event-registry.csv:4179

## Context

T39's recovery calls `ComputeFence.stop(previous, target)` after a takeover. It acts on an at-most-once effect only on a `confirmed` result whose evidence meets four tests:
- a stop mechanism;
- proof, with no residual holder and no unreleased key holder;
- the previous holder generation on a target placement;
- every proof a committed record on the run's own stream (packages/effects/src/recovery.ts:56, gate.ts:539).

A takeover usually runs in a new orchestrator process, so the fence cannot rely on in-memory child handles. T46 left the fence a fake (SD-097: there is one local implementation, and it is T61's).

## Decision

1. **A durable registry** (`FenceRegistry`): one JSON-lines file per run in the backend's state root, which the box can neither read nor write.
   - Before a command starts: `starting`, with the run, placement and holder generation.
   - Once its process group exists: `started`, with the group id and the start time.
   - After it ends: `exited`.
   - Each line is synced before the next step.
   - Every command runs in a new process group. When its leader exits, the rest of the group is killed, and the output pipes close within `DRAIN_MS`.
2. **A stop** (`createProcessGroupFence`):
   - It takes the previous generation's live executions on the target placements and reads the process table (`/bin/ps`).
   - It kills each recorded group whose leader is still the recorded process, judged by start time, so a reused process id is never signalled.
   - It then observes, until the target's deadline, that no group keeps a member.
   - It is `confirmed` only with nothing unaccounted for. These hold the stop: a `starting` with no group (`start_unrecorded`), a process descended from a group but outside it (`descendant_outside_group`), a group alive at the deadline (`group_survived`), and an unreadable registry or table.
   - The stop is recorded first, as `sandbox.fence.applied` through the injected recorder (T64 binds it), and the evidence's `proof` cites that record.
   - A stop that cannot be recorded, or a malformed target, is `unsupported`.
   - The mechanism is `process-tree`, the subject is the target's first placement, and `keyHolders` is empty.
3. **The kind.** `sandbox.fence.applied` is stated: body `heniochos/sandbox-fence-applied@1` in contracts 0.27.5 (`./compute`, additive), retention `audit`, tier C0, no content slots, `maxBodyBytes` 33,858. The body holds the previous fence, the placements (at most 256, the plan instance limit), the method, the stopped and unaccounted counts, whether the stop is confirmed, and its duration. It holds no path, command or process id.

## Consequences

- `effects` is not a graph edge of `sandbox`. The suite checks the evidence field by field against `stopOf`'s reading and the gate's proof read-back, over testkit's fake ledger. The two first meet on LV-02 (D-T39-1, T103; T41's pattern).
- **A gap is declared.** A descendant that leaves its group after its parent has exited is not in the table, so the fence cannot see it. This is the gap the spec declares for the Linux partial mode, closed by the start-up sweep (REQ-RUN-333). A descendant still parented in the group holds the stop.
- The start time has second precision. A two-second slack separates the recorded process from a reused id.

## Alternatives considered

- **Tracking `ChildProcess` handles in memory.** Rejected: they are lost at the crash a takeover follows.
- **Also killing descendants outside the group.** Rejected: a descendant outside the group shows the group no longer bounds the execution, so confirming would claim more than was observed. The fence holds, and the kill is left to the recovery that follows.
- **A stop with no record.** Rejected by T39's gate: a stop counts only once its proof is a committed record.

## Revisit trigger

LV-02's first composed run with this fence (D-T39-1); a macOS change to `ps`'s fields; a later slice with background processes (`start`), which would need the registry to cover them; or a finding that the descendant gap is reachable on a C0 path.
