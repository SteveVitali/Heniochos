# T71 — Data governance: erase, redact, export, restore

- **Sequence:** 72 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T50, T70
- **Run:** `implement-spec spec=docs/tickets/072_T71__data-governance-erase-redact-export-restore.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1050 changed lines excl. generated/fixtures

## Goal

Give the `ledger` its data-governance primitives: the store-wide, fenced and hash-chained system stream for maintenance facts; `erase(scope)` through `Keystore.destroy`, including the refusal and the `cancelRuns` path for an in-use scope; post-capture redaction; the export profile with no captured content by default and a loss report; replay modes that never store plaintext; and restore into a new `StoreId` under recovery hold.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-928](../2_canonical_spec.md#req-req-arch-928), [REQ-ARCH-929](../2_canonical_spec.md#req-req-arch-929)
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-RUN-214](../2_canonical_spec.md#req-req-run-214), [REQ-RUN-222](../2_canonical_spec.md#req-req-run-222), [REQ-RUN-225](../2_canonical_spec.md#req-req-run-225), [REQ-RUN-227](../2_canonical_spec.md#req-req-run-227)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-RUN-487](../2_canonical_spec.md#req-req-run-487)
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-306](../2_canonical_spec.md#req-req-plat-306)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) section text above its table (the `ledger` part and its C0 slice); [§2.6](../2_canonical_spec.md#s2-6) (streams and stores; the keystore outside ledger backups).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L5:484 (`docs/design/L5_deployment_topologies.md`)
  - R2:972, :982, :985, :987 (`docs/design/R2_ledger_design.md`)
  - R4:1169 (`docs/design/R4_recovery_fork_replay.md`)
  - X3:1674, :1675 (`docs/design/X3_architecture_and_g2_readout.md`)
  - R2 §7.1 and §7.4, the provenance index the export records into (`docs/design/R2_ledger_design.md`; gap MAP-RUN G-3)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T11 (SD-181: the content-release decision type); T21 (SD-055: the kind registry runtime); T23 (SD-057, SD-060: StoreScope, the stream model and the suite harness); T24 (SD-059: the chain format and verify report); T33 (SD-062, SD-064: content refs and the redactor seam); T38 (SD-069: projections and the rebuild helper); T50 (SD-123: `destroy`, the ratchet and the `ledger.erasure.applied` fields); T70 (SD-121: the content export decision and revalidation).

## In scope — deliverables

1. **The system stream (SD-071).** One store-wide stream, itself fenced and hash-chained in T24's format, receiving every maintenance fact (retention, redaction, erasure, projection rebuilds, composition swaps) and never a closed run's; the terminal lifecycle event last in its run, a later append refused `closed`. (REQ-RUN-214)
2. **`erase(scope)` (SD-071).** Scope keys held outside the ledger store and every sandbox profile; erasure destroying the keys through T50's `Keystore.destroy`, deleting reachable ciphertext, recording `ledger.erasure.applied` in the system stream and fanning out to scopes copied from the erased one; afterwards every content ref of the scope reading `erased` while the run's chain verifies and its metadata projections rebuild; erasure of an in-use scope refused without an explicit `cancelRuns`, and with it the scope epoch frozen first, live and suspended runs cancelled and observed stopped while quiescing (blocked while unresolved), and only then the keys destroyed; the freeze and quiesce steps built as the one scope freeze/quiesce primitive (SD-071), which T83's erase coordinator consumes. (REQ-RUN-222, REQ-ARCH-929)
3. **Redaction.** `ledger.redaction.applied` appended to the system stream, the target's ciphertext deleted, the old ref reading `redacted` with its replacement ref, the run's events and chain unchanged. (REQ-RUN-225)
4. **The export profile (SD-071).** Every C0 export through a profile whose default carries no captured content, included content passing the profile's redactors (T33's seam), a loss report naming each dropped or redacted field, and the export recorded with its destination in the provenance index, in the C0 form this ticket's ADR fixes (gap MAP-RUN G-3); content-bearing exports governed by T70's decision. (REQ-RUN-227)
5. **Replay without plaintext.** No replay mode storing plaintext outside the content store; snapshots and seeds holding no content; a fork placed in its source's erasure scope, so erasing that scope reaches the fork too. (REQ-RUN-487)
6. **Restore and store identity.** A `StoreId` that survives an intact restart; every restore, at C0 too, minting a new `StoreId`, starting in recovery hold and forcing foreign cursors to resync before replay. (REQ-ARCH-928, REQ-PLAT-306)
7. **Ledger kit cases.** The fixtures of deliverables 1–6 registered as `ledger` kit cases, which T72 assembles. (REQ-RUN-222, REQ-RUN-225)

## Out of scope

- The erase coordinator's sequence (plan, freeze and quiesce through this ticket's primitive, destroy, propagate, report; REQ-PLAT-527, -529; SD-124), copy reservations and the copy manifest: T83, which consumes the freeze/quiesce primitive (SD-071) and builds no second one. Retention defaults, the start-up and resume generation gate and restore under recovery hold as a governance policy: T84.
- The keystore's `destroy` and ratchet: T50. The content store and first-write encryption: T33. Projections and replay modes: T38. The engine's `content.export`: T79. The headless client's export: T96.
- The ledger kit and its docs page: T72.
- Later slices: clone and destination-tier creation (REQ-PLAT-306's C1 slice) and the C1 export kinds of REQ-RUN-227 (hand-off §5.1).
- The live closures: LV-08 (T107 at GATE-LIVE-0; T121 at GATE-LIVE-1) and LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — Each maintenance fact kind lands in the system stream, whose chain verifies and whose writer is fenced (a stale fence holder is refused); an append to a run after its terminal lifecycle event is refused `closed`. (REQ-RUN-214) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — On memory and SQLite fixtures, `erase(scope)` calls `Keystore.destroy` on a fake keystore, removes every reachable ciphertext of the scope and of a scope copied from it, and appends `ledger.erasure.applied`; afterwards each content ref reads `erased`, the run's chain verifies and its metadata projections rebuild equal; a static check finds no scope key in the ledger store or a sandbox profile. (REQ-RUN-222) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — This ticket builds the scope freeze/quiesce primitive (SD-071) as an exported API, the only implementation (a census finds no second one), for T83's erase coordinator to call. Erasing an in-use scope without `cancelRuns` is refused with a typed reason; with it, the primitive records the epoch freeze first, cancels live and suspended runs and observes them stopped, keeps erasure blocked while a stop is unresolved, and the keys are destroyed only after. (REQ-ARCH-929) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A redaction appends `ledger.redaction.applied`, deletes the target ciphertext and leaves the run's events and chain byte-identical; reading the old ref returns `redacted` with the replacement ref. (REQ-RUN-225) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — An export under the default profile carries no captured content; with content included, the profile's redactors run and the loss report names each dropped or redacted field; the export and its destination are in the provenance index; a content-bearing export without T70's decision is refused. The ADR records the C0 provenance-index form. (REQ-RUN-227) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A byte scan after each replay mode finds no plaintext outside the content store; snapshots and seeds hold no content; erasing a source scope also erases its fork's content. (REQ-RUN-487) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — An intact restart keeps the `StoreId`; a restore mints a new one, starts in recovery hold, and a foreign cursor is refused replay until it resyncs. (REQ-ARCH-928, REQ-PLAT-306) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence), each HOST row bound to the composed run's build and stores (SR-03): REQ-PLAT-306 on LV-08 (T107 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-ARCH-928, -929, REQ-RUN-214, -222, -225 and -487 on LV-08 at GATE-LIVE-1 (T121); REQ-RUN-227 on LV-04's HOST-04a at GATE-LIVE-1 only (T115, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADRs: SD-071, including the scope freeze/quiesce primitive that T83 consumes, and the C0 provenance-index form (gap MAP-RUN G-3). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-928
REQ-ARCH-929
REQ-PLAT-306
REQ-RUN-214
REQ-RUN-222
REQ-RUN-225
REQ-RUN-227
REQ-RUN-487

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (one stream per record; the keystore a separate database; a terminal subject receives no later facts), **enforced safety by default** (no plaintext captured content stored; explicit `plaintext:true`), **live-first acceptance**, **reserved strings** (`ledger.erasure.applied` and `ledger.redaction.applied` as registered), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-071 System-stream maintenance facts, erase and redact flow, the scope freeze/quiesce primitive (REQ-ARCH-929; T83's erase coordinator consumes it), export profile and loss report.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-181 (T11); SD-015 (T16); SD-055 (T21); SD-057, SD-060 (T23); SD-059 (T24); SD-062, SD-064 (T33); SD-069 (T38); SD-123 (T50); SD-121 (T70).
- **Anchors to re-confirm at build time:** R2:972, :982, :985, :987 (the row anchors); R2 §7.1 and §7.4; R4:1169; X3:1674, :1675; L5:484.
- **Kit:** this ticket adds `ledger` kit cases; the kit and its docs page are T72's.
- **Open questions and gaps:**
  - Gap MAP-RUN G-3 (class 2): the C0 form of the provenance index is unspecified; this ticket chooses it in an ADR (AC5, AC9).
  - Gap MAP-F R-2 (class 2): REQ-ARCH-928 is re-sized into this ticket.
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.
