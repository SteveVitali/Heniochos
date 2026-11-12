# T52 — Context events, handles and P-transcript

- **Sequence:** 53 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T38
- **Run:** `implement-spec spec=docs/tickets/053_T52__context-events-handles-and-p-transcript.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 980 changed lines excl. generated/fixtures

## Goal

Build the event-sourced core of `context` for C0. Context events use R1 family 9 and its epochs. The ticket defines one handle grammar with lineage-monotonic ordinals and a handle table, plus the C0 edit operations `replace` and `refresh_prefix`. Typed placeholders stand in for credential-pattern segments and for erased, redacted or expired content. The P-transcript projection is built on T38's `Projection` contract, and resume re-folds the handle table, transcript, epoch and manifest from the lineage, so nothing is held in memory across a crash.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.1](../2_canonical_spec.md#s9-1): [REQ-KRN-513](../2_canonical_spec.md#req-req-krn-513), [REQ-KRN-514](../2_canonical_spec.md#req-req-krn-514), [REQ-KRN-545](../2_canonical_spec.md#req-req-krn-545), [REQ-KRN-546](../2_canonical_spec.md#req-req-krn-546), [REQ-KRN-547](../2_canonical_spec.md#req-req-krn-547), [REQ-KRN-548](../2_canonical_spec.md#req-req-krn-548), [REQ-KRN-550](../2_canonical_spec.md#req-req-krn-550), [REQ-KRN-553](../2_canonical_spec.md#req-req-krn-553), [REQ-KRN-554](../2_canonical_spec.md#req-req-krn-554), [REQ-KRN-556](../2_canonical_spec.md#req-req-krn-556)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-708](../2_canonical_spec.md#req-req-pos-708)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-149](../2_canonical_spec.md#req-req-dx-149)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-305](../2_canonical_spec.md#req-req-scope-305)
- **Spec sections:** [§9.1](../2_canonical_spec.md#s9-1) section text above its table (`context` events, handles, edits and the C0 slice); [§2.5](../2_canonical_spec.md#s2-5) (state durable before visible; unknown typed).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A4:572 (`docs/research/A4_prior_program_lessons.md`)
  - K2:1391, :1392, :1429, :1430, :1431, :1432, :1434, :1437, :1438, :1442 (`docs/design/K2_context_compaction.md`)
  - P4r1:968 (`docs/research/P4r1_gemini_kilo_completion.md`)
  - U1:1398 (`docs/design/U1_sdk_packages.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T3 (SD-175: credential patterns and matching); T12 (SD-040: component model types); T13 (SD-038: label type and joins); T21 (SD-055); T32 (SD-122: custody, for content-state reads); T33 (SD-062: `ArtifactRef` and content states); T38 (SD-069: `Projection<Row>` and cursors).

## In scope — deliverables

1. **Context events and epochs (SD-131).** Only family 9's three kinds, durable with `replay` retention, plus the DK2-1 … DK2-5 payload additions, and no new kind; every edit starting an epoch; history edits appended as events, never destructive rewrites, each record type versioned. (REQ-KRN-556, REQ-POS-708)
2. **Handles (SD-132).** One grammar with the C0 dereference path (`read` with a handle); kinds registered to an owning part, never positional or random; ordinals one more than the lineage maximum of the kind and never reused, with no counter outside the ledger fold; a handle bound inline in its creating event, its blob in the same commit group, printed only in requests dispatched after that commit; `proc` handles kept through compaction and resolving `ended` after session exit or resume; handles stable across resume and backed by durable storage. (REQ-DX-149, REQ-KRN-545, REQ-KRN-546, REQ-KRN-547, REQ-SCOPE-305)
3. **The handle table.** A projection resolving to the six states REQ-KRN-548 lists; the C0 `out` and `hist` dereference returning typed results, never empty bytes. (REQ-KRN-548)
4. **C0 edits.** `context.edit.recorded` with `replace` and `refresh_prefix` under rules E1–E6 as they apply to those two operations; `rewind` and `omit` refused at C0 with a typed reason. (REQ-KRN-553)
5. **Placeholders.** A rendered segment matching the credential patterns replaced before dispatch and recorded with reason `credential_pattern`; an `erased`, `redacted` or `expired` history item rendered as a typed placeholder, recorded with reason `content_state` before the next request; a `missing` blob refusing assembly. (REQ-KRN-514, REQ-KRN-554)
6. **P-transcript and resume.** The P-transcript reducer on T38's contract, folding the lineage, applying overlays and edits in seq order, declaring sources, no drops and synchronous lag, never including judge calls; resume re-folding the handle table, transcript view, epoch and manifest from the lineage. (REQ-KRN-513, REQ-KRN-550)
7. Context kit cases for T76's kit.

## Out of scope

- The `Projection` contract and runner: T38. The context assembler: T66. Assembly budgets, needs and notices: T67. Compaction: T75. The summariser and the state manifest, and the context kit and docs page: T76.
- Tool output offloading that creates `out` handles: T68. Content storage and encryption: T33. Erasure and redaction: T71.
- Later slices: `rewind` and `omit` (C1), fork lineage folding (C1), `read_handle` (C1), and REQ-DX-149's C1 slice (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-05 (T104; T121), LV-06 (T116, 1b), LV-08 (T107; T121).

## Acceptance criteria

- [ ] AC1 — The context part writes only family 9's three kinds (registry check); each is durable with `replay` retention; every edit increments the epoch; an edit never removes an earlier event (store diff); every record carries a schema version. (REQ-KRN-556, REQ-POS-708) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Handles parse and print under one grammar; an unregistered kind or a positional address is refused; across a lineage with erasure the next ordinal is the maximum plus one and no ordinal repeats; no handle counter exists outside the fold (a mutant that caches one fails resume). (REQ-DX-149, REQ-KRN-545, REQ-KRN-547, REQ-SCOPE-305) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A handle appears in its creating event and its blob commits in the same group; a request built before that commit cannot print it; a `proc` handle survives a compaction fixture and resolves `ended` after session exit and after resume. (REQ-KRN-546, REQ-DX-149) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The handle table resolves each of the six states from fixture stores; dereferencing `out` and `hist` returns a typed result in every state, never empty bytes. (REQ-KRN-548) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `replace` and `refresh_prefix` follow rules E1–E6 on turn and step boundaries; `rewind` and `omit` are refused with a typed reason at C0. (REQ-KRN-553) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A seeded fake credential in a rendered segment is replaced before dispatch with a `credential_pattern` edit recorded; erased, redacted and expired items render as typed placeholders with a `content_state` edit before the next request; a `missing` blob refuses assembly. (REQ-KRN-514, REQ-KRN-554) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — P-transcript rebuilt from empty equals the incremental view (`assertRebuildEqualsIncremental`); it declares sources, no drops and synchronous lag; a judge call never appears; after a simulated crash, resume re-folds handle table, transcript, epoch and manifest with no state carried in memory. (REQ-KRN-513, REQ-KRN-550) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-149, REQ-KRN-545, -546 and REQ-SCOPE-305 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-513, -547 and -550 on LV-02 (T103; T121); REQ-KRN-514 on LV-05 (T104; T121); REQ-KRN-556 on LV-06 (T116, 1b); the HOST rows REQ-KRN-548 and -554 on LV-08 at GATE-LIVE-1 (T121) and REQ-POS-708 on LV-01 by HOST-01c (T121; at GATE-LIVE-0 only when its case is among the three gate cases, T101), each bound to the composed run's build and stores (SR-03). REQ-KRN-553 owes no LV-06 closure: it is decided at round-1 exit and recorded unscorable on LV-06 (AC9). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Recall residual (OQ-02, Mixed; [§3.4.2](../2_canonical_spec.md#s3-4-2)): Amendment 1 leaves REQ-KRN-553's LV-06 condition undefined; §3.4.2 names the row among the ten decided at round-1 exit, beside REQ-SEC-435's OQ-10 cell (Amendment 1 with its 2026-11-12 erratum), with code d (not definable at C0). The row stays unscorable on LV-06, never reported passed; round-1 exit decides it by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)). The PR and the `BUILD_INDEX.md` row say so. (REQ-KRN-553) *(deterministic · layer: engineered)*
- [ ] AC10 — ADRs: SD-131 and SD-132. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-149
REQ-KRN-513
REQ-KRN-514
REQ-KRN-545
REQ-KRN-546
REQ-KRN-547
REQ-KRN-548
REQ-KRN-550
REQ-KRN-553
REQ-KRN-554
REQ-KRN-556
REQ-POS-708
REQ-SCOPE-305

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (harness-plane parts keep no durable state of their own and are rebuilt from Run-plane facts; projections are derived), **secrets** (credential-pattern placeholders; fake credentials in fixtures), **reserved strings** (family 9's kinds only), **live-first acceptance** (an unscorable row is never passed), **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-131 Context event payloads and epoch numbering; SD-132 Handle scheme, kind-to-owner registry, lineage-monotonic ordinals, handle-table states.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-040 (T12); SD-038 (T13); SD-015 (T16); SD-055 (T21); SD-122 (T32); SD-062 (T33); SD-069 (T38).
- **Anchors to re-confirm at build time:** K2:1391–1442 (the row anchors, including REQ-KRN-553's); U1:1398; P4r1:968; A4:572.
- **Open questions and gaps:**
  - Gap MAP-RUN G-11 (class 1): the P-transcript reducer is this ticket's, on T38's contract.
  - Gap MAP-F G-2 (class 2): the credential-pattern set and matching are T3's; this ticket consumes them.
  - Gap MAP-AUTH R8 (class 1): the label type and joins precede this ticket in `contracts`.
  - OQ-02 (answered, Mixed): REQ-KRN-553's LV-06 condition stays undefined after Amendment 1 and is withheld from any pass (AC9).
