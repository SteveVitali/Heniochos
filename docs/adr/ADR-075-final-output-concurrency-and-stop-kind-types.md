# ADR-075: Final-output, concurrency-classification and stop-kind types

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T13
- **Requirement ids:** SD-180 (REQ-KRN-416, REQ-KRN-418 and REQ-KRN-119 are read; their acceptance is `tools`' and the kernel's)
- **Spec:** §9.6; K3 §4.6, §4.7, §6.7 and §9.3

## Context

Final outputs, concurrent dispatch and stops are typed facts that `tools`, the kernel and the validators share. K3 also separates whether an output is well-typed, which is its own call, from whether it is acceptable, which belongs to the validators.

## Decision

- **`FinalOutput`** (`heniochos/final-output@1`) has three kinds. `valid` carries the route, the result as content, the repairs applied and the strict state (`enforced`, `downgraded` or `unrepresentable`). `invalid` carries the rejection and at most five argument errors. `truncated` carries no result and no repairs. The kinds read `valid` and `invalid`, never `accepted`, because well-typed is not accepted.
- **`CallConcurrency`** (`heniochos/call-concurrency@1`) is K3's `shared` or `exclusive` with resource keys (`fs:`, `proc:`, `mcp:`, `browser:`, `*`, `*-read`). It is never model-visible, and an absent classification means `exclusive`.
- **`StopKind`** (`heniochos/stop-kind@1`) is `hard` or `cooperative`. It is derived from placement and never declared by a tool.

## Consequences

- T68 and T69 produce these records, T65 plans batches under `maxParallelCalls`, and T82 reads the stop kind.
- A truncated output cannot be shaped as repaired or valid.

## Alternatives considered

- **K3's `accepted` wording.** It confuses typing with acceptance (X1 §8).
- **Free-form resource keys.** These cannot be checked for a known prefix.

## Revisit trigger

A C1 placement brings a stop kind, or a new resource key family.
