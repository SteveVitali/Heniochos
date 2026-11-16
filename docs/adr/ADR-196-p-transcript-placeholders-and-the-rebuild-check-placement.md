# ADR-196: The P-transcript reducer, resume, the placeholder pass and where the rebuild check runs

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T52
- **Requirement ids:** REQ-KRN-513, REQ-KRN-550, REQ-KRN-514, REQ-KRN-554, REQ-KRN-553
- **Spec:** §9.1; §2.5; K2 §3.6, §5.2, §6.5–§6.6 and §7 (K2:1391–1438); SD-069 (ADR-156–158); ADR-047, ADR-048, ADR-183, ADR-188

## Context

T38 put the `Projection<Row>` contract and `projectEvent` in `contracts/run`, and its runner and `assertRebuildEqualsIncremental` in `ledger` (packages/ledger/src/projection.ts:160). `context`'s graph row (package-graph.csv row 25) has `contracts` as its only dependency. A devDependency on `ledger` is refused as `r0.edge-not-in-graph`, and SD-080's exception covers only the `effects` and `budget` suites. `effects`' `inspect` takes its transcript and handle views as injected projections (T38). The content port's reads give seven states: `ok`, `erased`, `redacted`, `expired`, `missing`, `corrupt` and `unavailable` (T33). REQ-KRN-554 names only the first five. K2 §5.2's state manifest is T76's. The glossary bans a bare "manifest", so T52 names its slice the state record (`ContextState`).

## Decision

- **P-transcript** (`TRANSCRIPT`, on T38's contract, one row per run). Its declaration has id `P-transcript`, schema version 1, its sources, `drops: []`, `maxLagMs: "synchronous"` and update on demand. The sources are `ledger.run.created` (the task), `model.call.requested`, `.completed` and `.failed`, `effects.effect.settled` and family 9's three kinds.
  - Items are folded in seq order, by reference.
  - A completion enters only when its request in the lineage has purpose `main`, `plan` or `validation`. A judge call never enters, and neither does a completion whose request the lineage lacks.
  - An edit marks its item `replaced` (an overlay). An applied compaction marks its covered items `covered`, applies its cleared placeholders and appends its replacement items. Nothing is removed.
  - The view carries the epoch, the open model calls (the E2 boundary), the last prefix refresh and the state record: the task, pins and delivered facts by item, plus the last recorded state digest.
  - The ledger's `input` kinds join the sources when the loop-control ticket (T65) states their bodies.
- **Resume** (`resumeContext`, and `foldLineage` for an event list). It reads the run's lineage through `LedgerReader` and folds both projections from empty: the transcript view, the handle table, the epoch and the state record. Nothing in the part outlives a call. At C0 the lineage is the run's own events. A run whose `ledger.run.created` names `forkOf` is refused `feature_unavailable`, because fork lineage folding is C1.
- **The placeholder pass** (`prepareHistory`) reads each live item: the item's replacement where it has one, else its own content.
  - A credential-pattern match has only its spans replaced by typed placeholder text.
  - An `erased`, `redacted` or `expired` item becomes one typed placeholder.
  - Each placeholder is captured, and its `replace` edit (reason `credential_pattern` or `content_state`) is drafted for the commit group before the next request (K2 §7, group 2).
  - A `missing` blob refuses assembly (`content_missing`).
  - **`corrupt` and `unavailable` refuse too** (`content_corrupt`, and `content_unavailable` naming the read's code). They are never placeholders. A placeholder edit is durable, and it would stand in for the content in every later request. A corrupt blob is a defect, as a missing one is. An unavailable read is transient: the content still exists. `resolveHandle` and `readHandle` read them the same way, as refusals.
- **C0 edits** (`editDrafts`). The rules E1–E6 apply to `replace` and `refresh_prefix`:
  - E1: an edit only appends.
  - E2: an edit lands with no model call open (`edit_not_on_boundary`), and a replace names an exact transcript item (`edit_target_unknown`).
  - E4: the handles it binds are checked.
  - E5: each edit takes the next epoch.
  - E6: the state record is unchanged.

  `rewind` and `omit` are refused `feature_unavailable`. E3 (rewind receipts) and E6's rewound inputs come with them at C1.
- **Where the rebuild check runs** (coordinator rule 1). The check runs in `context`'s own tests, with no new edge. `test/support.ts`'s `rebuildEqualsIncremental` makes `assertRebuildEqualsIncremental`'s comparison: a row maintained incrementally, as groups commit, against a rebuild of the same projection from empty over the committed events read through testkit's fake `LedgerReader`. Both sides apply every event through `projectEvent`, and both are compared by applied position and canonical encoding. No `ledger` function moved or was re-exported, and neither `testkit` nor `ledger` changed version. The ledger's own runner first runs `TRANSCRIPT` and `HANDLE_TABLE` on the composed run (D-T52-3, LV-02).
- **`inspect` is not wired here** (coordinator rule 4). The composition passes `TRANSCRIPT` and `HANDLE_TABLE` as `inspect`'s `projections.transcript` and `.handles`. That is T94's `LiveCoreComposition`, and T95's flows consume it (D-T52-7).

## Consequences

- The same reducers serve the kernel's message projection (T66's assembler reads the view), `inspect`, replay and resume.
- The pass sits before dispatch and after the ledger's capture-time redactor (T33), so a credential that reached history by another path is still never sent.
- The kit cases read the committed body schemas from the workspace (`test/support.ts`). T76's kit, run from a transpiled copy, supplies them as a fixture module.

## Alternatives considered

- **Promote `assertRebuildEqualsIncremental` into `testkit` or `contracts/run`, with `ledger` re-exporting it.** Rejected for T52. Its input is `ledger`'s `Projector` and its memory projection store, so a move would carry the runner with it. A `testkit` bump also sizes as breaking (`KIT_VERSION`). The comparison it makes is a few lines over `projectEvent`, the contract both sides share, as ADR-183 and ADR-188 did with no new edge.
- **Render `corrupt` and `unavailable` as placeholders.** Rejected: that is silent degradation (§2.5), and it is recorded permanently.
- **Hold the view in memory between steps.** Rejected by REQ-KRN-550. A caller may cache a row it rebuilt, but it is never the source.

## Revisit trigger

A `testkit` or `contracts` home for the rebuild check lands, or fork lineage folding (C1), or T75's compaction record changes its overlay fields.
