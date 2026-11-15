# ADR-154: The marker-transaction hook for approval stage C

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T37
- **Requirement ids:** REQ-RUN-301 (the marker's own commit); spec §2.5 invariant 2 (current generations checked in the marker's transaction) (shared decision SD-196; consumed by T58's SD-078)
- **Spec:** §2.10 ADR-06 (C commits in the same transaction as the target run's marker); §2.7 (C: current decision + use receipt + dispatch marker); X3 ADR-06; R3 §3.3 CG-2

## Context

ADR-06 commits approval stage C atomically: the current decision, the use receipt, the once consumption or fresh per-use authorization, and the dispatch marker, unique per (effect, attempt, round). C must commit in the same transaction as the target run's marker. T58 builds stage C and needs a typed way into the gate's marker commit. The gate holds a `RunWriter`, which commits one group to the run's stream.

## Decision

- **The hook.** `EffectPreparation.hook` is a `MarkerHook`: `stageC(slot, options) → Result<EventDraft[], Refusal>`. The `MarkerSlot` it receives is the marker about to commit: effect, attempt, fence and key.
- **When it runs.** The gate calls it during `dispatch`, after the attempt is admitted from the durable count, and before the cancellation and lease re-checks.
- **The commit.** Its drafts are appended in the marker's own group, `[marker, …stage C]`, so the store commits both or neither. Each draft is validated against its own kind owner's producer (ADR-103), and each carries the effect's ordinal in `scope.effect`.
- **What writes nothing.** None of the following writes either record, and the attempt is never dispatched:
  - a refusal from the hook (`hook_refused`, carrying the hook's code);
  - a throw (`hook_failed`);
  - an `effects.*` draft (`hook_draft_invalid`; the gate alone writes effects records);
  - a failed append (`append_refused`, rolled back by the store).

## Consequences

- AC9's fixture commits a stage-C stand-in record (`authority.decision.recorded` under fixture fields, D-T37-1) with the marker. A store fault armed between the two records leaves neither.
- Stage C's run-stream records commit through the hook. A stage-C record that belongs on a control stream, such as the issuance's once consumption, cannot join a single-stream `RunWriter` group. It needs the composer's multi-stream transaction (ADR-111 `transact`), the same seam gap as D-T36-6. T58 meets it when it builds C, through a composed writer or a seam the composition (T94) provides.

## Alternatives considered

- **The hook committing on its own.** Atomicity with the marker would then rest on the hook, and a crash between the two would split C from its marker.
- **Stage C as a field of the marker body.** C's records are `authority`'s own kinds and bodies (ADR-103), and an `effects` body would become a second declaration site.

## Revisit trigger

T58 needs a stage-C record on a stream other than the run's. Or a `contracts/run` seam for multi-stream commit lands (D-T36-6). Or the C1 round-keyed marker index changes the slot the hook sees.
