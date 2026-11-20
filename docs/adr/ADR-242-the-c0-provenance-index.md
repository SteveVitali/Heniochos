# ADR-242: The C0 provenance index (gap MAP-RUN G-3)

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T71
- **Requirement ids:** REQ-RUN-222, REQ-RUN-227; gap MAP-RUN G-3 (class 2)
- **Spec:** §5.1; R2 §4.4 (datasets and exports are new scopes), §7.1 item 3, §7.4 (the fan-out through the provenance index); L6:469 (`data.copy.*` system-stream facts)

## Context

REQ-RUN-222 fans an erasure out to the scopes copied from the erased one, and REQ-RUN-227 records every export with its destination in the provenance index. Neither the spec nor R2 fixes the index's C0 form (gap MAP-RUN G-3). T33's `RunContentWriter.copy` re-encrypts content into a dataset or export scope and returns a `ScopeProvenance` link, but nothing durable held it, so no erasure could find the copy. T83 later owns copy reservations and the durable copy manifest (REQ-PLAT-528, -531), through the `data.copy.*` facts, which have one writer in the ledger's governance module.

## Decision

- **The index is the system stream's `data.copy.published` records** (`heniochos/ledger/copy-published@1`), folded by `foldSystem` into `SystemIndex.copies`, in record order. There is no separate table or file.
- **One record per copy or export.** It holds:
  - `sources`: the erasure scopes whose content the copy holds, at most 16;
  - `destination`: either another erasure scope of this store (`scope`), or an external destination with the export profile's digest and the loss report's digest (`external`);
  - `copies`: each in-store copy's source and target refs, at most 16, in the content slots `from` and `to`;
  - `items`, `by` and a snake_case `purpose`.
- **Membership is atomic.** `Governance.copy` stages the re-encrypted blobs on the system writer, and they commit in the same transaction as their record, so no copy exists unindexed and no record names a blob that was never committed.
- **Every export is recorded.** A metadata-only export has no sources and records only its destination, profile and loss report. A content-bearing export lists the scopes whose content left.
- **The fan-out.** Erasure follows `scope` destinations transitively from the erased scope, freezes them with it (`data.erase.frozen.copies`) and destroys each one's keys. External destinations cannot be reached; erasure returns them as `external` (R2 §7.4).

## Consequences

- An erasure finds every in-store copy made through the governance module. A copy made through a run writer's `content.copy` alone is not indexed. T83's reservations route every copy through this record (D-T71-6).
- The bounds keep a record inside one store record (65,536 B). A larger copy is several records.
- T83 extends the index with reservations, derivations, summaries and collateral-deletion scopes, through `data.copy.reserved` and a revision of this body, without a second index.

## Alternatives considered

- **A store table keyed by source scope.** Rejected for C0. It needs a numbered schema step on SQLite, and it splits the index from the chained record of what was copied.
- **The blob header.** Rejected. It cannot hold an external destination, and finding the copies would mean scanning every blob.
- **`trace.export.recorded`.** Rejected. It is `trace`'s C1 kind, for content-bearing OTel batches only, and it records no in-store copy.

## Revisit trigger

T83's copy manifest needs a field this body cannot hold, a store grows past what a fold over the system stream reads in a governance call, or C1 adds remote destinations (REQ-RUN-227's C1 slice).
