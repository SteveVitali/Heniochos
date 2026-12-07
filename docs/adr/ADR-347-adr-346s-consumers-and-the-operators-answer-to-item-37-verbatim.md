# ADR-347: ADR-346's consumers and the operator's answer to item 37, verbatim (amends ADR-346; written after its commit)

- **Status:** Accepted
- **Date:** 2026-12-07
- **Ticket:** T94n.4
- **Requirement ids:** REQ-DX-110, as ADR-346 records its part. Bound, not stamped, as ADR-346: REQ-SEC-712, REQ-SEC-202, REQ-SEC-203, REQ-SEC-413, REQ-SEC-421, REQ-SEC-406, REQ-SEC-447.
- **Spec:** amends ADR-346 (the record, not its decisions); the T94n.4 contract's AC10 and its Notes ("ADR owned").

## Context

ADR-346 was committed in T94n.4's change commit (`f8ac6df9`). Re-read before the final gate, it falls short of its contract's AC10 in two places:
- **Its consumers.** AC10 asks it to name its consumers, and it does not name them together. Its Revisit trigger and Decision name T94n.4a, T94n.4b, T104 and REC.2, but T94n.8 appears nowhere, and T94o only as the closer of REQ-DX-110.
- **The operator's answer.** Its Context quotes the answer to item 37 as "(a2) Request authorization", which drops the answer's last word.

A landed ADR takes no edit and no appended note other than a `Superseded by` line (BM-ADR-01). The history check refuses one. So the correction is this new record.

## Decision

1. **ADR-346's consumers** are these:
   - T94n.4a, whose mint sits beside the consult and meets a credential consult's `secret.use` ask;
   - T94n.4b, which lands the model route's request-bound authorization and removes ADR-346 decision 5's stand-in;
   - T94n.8, whose credential handle is admitted on the routes the consult covers;
   - T104, whose LV-05 leg re-checks REQ-SEC-712 live;
   - T94o, whose docs page describes the check;
   - REC.2, for the readings in D-T94n.4-1.
2. **The operator's answer to item 37** (`docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `a95720add67abaf9c2e7c2f9e5e85bfcab2ac9adb1fe551c38cd7d1fc88c0101`, addendum 25) reads, verbatim: "(a2) Request authorization (Recommended)".

Nothing else in ADR-346 changes. Its decisions, consequences and REC.2 marks stand as written.

## Consequences

- A reader of ADR-346 takes its consumers and the operator's words from this record.
- ADR-346 stays `Accepted`. This record supersedes none of it.

## Alternatives considered

- **Edit ADR-346 in place, or append a note to it.** Refused. A committed ADR is immutable, and the staged history check rejects both.
- **Rewrite the change commit.** Rejected. Text committed on the ticket's branch is frozen.
- **Leave the gap to the PR body.** Rejected. AC10 asks the ADR to name its consumers.

## Revisit trigger

- ADR-346 is superseded. Its successor then names its own consumers.
