# ADR-164: The long-HITL typed refusal value and the OQ-12 A reading

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T42
- **Requirement ids:** REQ-RUN-624, REQ-SEC-623 (shared decision SD-199; consumer T56; the operator's OQ-12 answer)
- **Spec:** §5.1 (REQ-RUN-624's C0 slice; later: the C1 long-HITL profile surface); R5 §4.3 (the explicit clock contract and the long-HITL profile); the manifest's operator answers (OQ-12, verbatim from `a1-operator-answers.md`)

## Context

REQ-RUN-624: "A long-HITL profile shall declare clocks/limits sufficient for its intended wait, preserve accumulated budgets across restart and record uncertain crash intervals without silently relaxing ordinary defaults." Its tier cell is C0 · 1, and the profile surface is C1.

The operator answered OQ-12 with "Refuse and display (Recommended)". The option text reads: "No long-HITL profile at C0: it refuses with a typed reason and shows the earliest bound; counters survive restart and no default is relaxed."

R5 §4.3 gives the clocks that bound a HITL wait: the approval deadline, the step timeout, the no-progress window, the turn wall and an optional run lifetime. Under K1's ordinary `default@1`, the earliest of them is minutes. T56's presets refuse a start whose approval wait exceeds the default clock, and they must use this ticket's value, never a second one. `authority` imports `contracts` only.

## Decision

1. **The value is a `contracts` source.** `heniochos/long-hitl-refusal@1` (`LongHitlRefusal`, in `contracts/run`) has three members:
   - `code: 'long_hitl_unsupported'` (`LONG_HITL_REFUSAL`);
   - `earliest: { clock, ms }`, with `clock` one of `HITL_CLOCKS`: `approvalDeadlineMs`, `stepMs`, `noProgressMs`, `turn_wall_ms`, `run_wall_ms`;
   - `requested: { profile?, waitMs? }`.

   The value is inert data, so T56 builds and returns it from `contracts` alone.
2. **The decision is `ledger`'s `longHitl(policy, request)`,** over a resolved `ExecutionEnvelopePolicy`.
   - The earliest bound is the smallest of the approval deadline (always a bound) and each other clock that is enforced and positive. Ties go to `HITL_CLOCKS` order.
   - A request naming any long-HITL profile is refused. So is a requested wait longer than the earliest bound.
   - Otherwise it admits and reports the bound. It reads the policy and never returns a relaxed one.
3. **Counters across restart.** The wait record's counters are never reset (ADR-163). A stop nobody recorded is reconstructed with the counters carried unchanged and the uncertain interval recorded as its own fact, never counted idle.

## Consequences

- T56's AC5 refuses with this value and cites this ADR; it writes no second refusal type.
- No ordinary default moves. A run whose approval wait would outlast its envelope is refused before it starts, not silently extended.
- C1's long-HITL profile surface adds a profile that declares its clocks. This value then stays the refusal for a request that names no admitted profile.

## Alternatives considered

- **Put the decision in `contracts`.** Rejected: the manifest keeps decision logic out of `contracts`, so the value is data and the decision is a part's.
- **A generic `Refusal` with a code only.** Rejected: OQ-12 A asks that the refusal show the earliest bound, so the value carries it as typed members.
- **Raise the ordinary defaults for long waits.** Rejected by REQ-RUN-624 and R5 §4.3.

## Revisit trigger

Reopen when the C1 long-HITL profile surface lands, or when T43's envelope profiles change the clocks a HITL wait is bounded by.
