# ADR-074: `AssemblyRecord` and segment metadata

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T13
- **Requirement ids:** SD-179 (REQ-KRN-504, REQ-KRN-505 and REQ-KRN-508 are read; their acceptance is `context`'s)
- **Spec:** §9.1; K2 §3.4 and §4.2; R2's content class

## Context

The `AssemblyRecord` rides on `model.call.requested`. The context assembler, the model part, the kernel and the evaluators read it, and so do caching rules and inflation accounting.

## Decision

- **`AssemblySegment`** (`heniochos/assembly-segment@1`) carries a tier, source, ref, content class, trust, role, chunk digest and `TokenCount`. Its union admits `structural` only for a `plan` or `framework` source (`STRUCTURAL_SOURCES`). Every other source is `content`. Trust is the flow label's integrity (ADR-076), the safe enum, never a raw label.
- **`AssemblyRecord`** (`heniochos/assembly-record@1`) carries:
  - the assembler's component identity, the need's view and the epoch;
  - the four tiers as `TierRange` records (first chunk, chunk count and tokens), so an empty tier is a count of 0;
  - the candidate cache boundaries at the stable, context and history ends, with an optional lookback guard (REQ-KRN-505);
  - tokens by source, notices, any prefix reuse, the window with its provenance, and the estimate with its method and error bound (REQ-KRN-508).
- **`ContextNeed`** holds the C0 views: `full`, `fresh` and `summarize`. **`CompactionReason`** is K2 §4.2's closed set.
- `TokenCount`, `TierRange` and `ArgError` are registered as their own sources, because they recur (ADR-056).

## Consequences

- T66 and T67 write the record, and T44 and T45 read its boundaries. A cache marker outside a boundary has no index to name.
- K2's `b1` to `b4` are named for the tier ends they mark.

## Alternatives considered

- **K2's `first`/`last` ranges.** These cannot state an empty tier.
- **The `metadata_only` view.** It belongs to RLM-style roots (C1), so it is absent at C0.

## Revisit trigger

A C1 view or tier, or a dialect whose cache rule needs a boundary these do not name.
