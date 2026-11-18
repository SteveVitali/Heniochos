# T21 — Kind registry runtime and envelope validation

- **Sequence:** 22 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T18
- **Run:** `implement-spec spec=docs/tickets/022_T21__kind-registry-runtime-and-envelope-validation.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures

## Goal

Start the `ledger` part with the runtime that decides what may be appended: the kind registry loaded from T5's generated kind table (accept-list, durability and retention classes, content slots, body cap, intent key, the `_` rule and `KindSpec.owner` enforcement at append), envelope and identity validation with the `AppendError` union, the C0 taxonomy, `owner.noun.verb` and `_<owner>.<noun>.<verb>` kinds, the producer reference, per-kind schema versions with permanent decoding of older versions, and the UUIDv7 helper. No store yet; T23 adds commit groups on top.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-OBS-118](../2_canonical_spec.md#req-req-obs-118), [REQ-POS-1407](../2_canonical_spec.md#req-req-pos-1407), [REQ-RUN-104](../2_canonical_spec.md#req-req-run-104), [REQ-RUN-106](../2_canonical_spec.md#req-req-run-106), [REQ-RUN-111](../2_canonical_spec.md#req-req-run-111), [REQ-RUN-115](../2_canonical_spec.md#req-req-run-115), [REQ-RUN-200](../2_canonical_spec.md#req-req-run-200), [REQ-RUN-211](../2_canonical_spec.md#req-req-run-211), [REQ-RUN-212](../2_canonical_spec.md#req-req-run-212), [REQ-RUN-213](../2_canonical_spec.md#req-req-run-213), [REQ-RUN-215](../2_canonical_spec.md#req-req-run-215), [REQ-RUN-216](../2_canonical_spec.md#req-req-run-216), [REQ-RUN-223](../2_canonical_spec.md#req-req-run-223)
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-POS-606](../2_canonical_spec.md#req-req-pos-606)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) section text above its table (responsibility, streams, tiers); [§5.3](../2_canonical_spec.md#s5-3), REQ-POS-606's row only; [§2.6](../2_canonical_spec.md#s2-6) (streams and transaction domains); [Appendix D.2](../2_canonical_spec.md#appx-d) (only exact registered entries admit writes).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P12:719 (`docs/research/P12_positioning_and_g1_readout.md`)
  - P6:769 (`docs/research/P6_vendor_harness_sdks.md`)
  - R1:843, :845, :850, :854 (`docs/research/R1_ledger_prior_art.md`)
  - R2:958, :969, :970, :971, :973, :974, :983 (`docs/design/R2_ledger_design.md`)
  - T1:951 (`docs/design/T1_otel_mapping.md`)
  - R2 §3 Part 1, the ledger core: envelope, identity, ordering, fencing, R2:347–619 (`docs/design/R2_ledger_design.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` for the OQ-07 answer.
- **Earlier tickets:** T1 (layout, LV-11 registry); T2 (SD-153 identifier grammars); T3 (identity and ref types, digests); T5 (SD-027 envelope, SD-029 registry admission, SD-177 `KindSpec` and the generated kind table); T16 (SD-015); T18 (SD-047 bare loop and fakes for the ledger kit cases).

## In scope — deliverables

1. **Kind registry runtime (SD-055).** The `ledger` package (from T1's template) loading the generated kind table; per kind its owner, schema versions, durability (`durable`/`ephemeral`), retention class, closed content slots, body cap, tier and intent key; authority decisions, approvals and effect outcomes `durable` with at least `audit` retention; ephemeral kinds publishable only on P-live and refused `ephemeral_kind` on append; `KindSpec.owner` enforced at append. (REQ-RUN-106, REQ-RUN-211, REQ-RUN-223)
2. **Envelope and identity validation (SD-056).** Validation of the envelope at append with the `AppendError` union; event identity `(runId, seq)` with no random per-event id; UUIDv7 ids for runs and conversations through an injected id source; run-local ordinals for turn, step and effect; provider and participant identifiers recorded as `surface` fields, never join keys; scope ids and optional correlation attributes on the envelope; the `producer` reference with part, component instance id, version and participant reference; non-text media carried by artifact reference. (REQ-RUN-200, REQ-RUN-111, REQ-RUN-216, REQ-POS-1407)
3. **Versioning on load.** A per-kind schema version on every event and the spec version on `ledger.run.created`; readers that decode every older version permanently, never migrate stored events in place, and refuse a newer version with a typed error; an explicit accept-list on load for every persisted schema, with resumable state blobs only ever projections of the ledger. (REQ-RUN-104, REQ-POS-606)
4. **The C0 taxonomy and naming.** The C0 family set REQ-RUN-213 lists, with later families refused at C0; standard kinds where a fact matches their schema and `_<owner>.<noun>.<verb>` kinds otherwise, stored opaquely; directives carried in the payload of their executing event, with no `kernel.directive.issued` kind; the registry entries and schemas for the fields the OTel mapping needs on `model.call.*`, tool events and spawns. (REQ-RUN-213, REQ-RUN-215, REQ-RUN-212, REQ-OBS-118)
5. **Taxonomy review.** The record of R1's §5 families, projections and envelope fields as the starting taxonomy, with each deviation and its reason. (REQ-RUN-115)

## Out of scope

- Commit groups, CAS, streams, the store-profile refusal, the memory store and the suite harness: T23. The SQLite store and hash chain: T24. Run lease and fences: T25.
- The producers that emit these kinds: model (T44, T45), kernel (T51), tools (T54, T68), effects (T37). Their tickets close the composed rows this ticket registers (gap MAP-RUN G-10).
- The ledger kit and invariant checker: T72 (this ticket adds kit cases). The C1 and later families.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-02 HOST-02f (T103; T121), LV-09 (T118, 1b), LV-11 (T106; T121; REQ-POS-1407 at GATE-LIVE-1 only).

## Acceptance criteria

- [ ] AC1 — The registry loads the generated kind table byte-for-byte; a kind missing owner, schema versions, durability, retention, content slots, body cap or tier is refused at load; an authority, approval or effect-outcome kind declared other than `durable` with at least `audit` retention is refused. (REQ-RUN-106, REQ-RUN-211) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Appending an ephemeral kind is refused `ephemeral_kind`; appending a kind under a producer that is not its `KindSpec.owner` is refused; a metadata body carrying an error body, command line, path, argument or output field fails the kit case. (REQ-RUN-211, REQ-RUN-223) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Envelope validation accepts a conforming event and returns a typed `AppendError` for each malformed field; no event carries a random per-event id; run and conversation ids are UUIDv7 from the injected source; a provider identifier used as a join key fails a check. (REQ-RUN-200, REQ-RUN-111) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The `producer` reference carries part, component instance id, version and participant reference; a media payload by artifact reference validates and an inline binary payload is refused. (REQ-RUN-216, REQ-POS-1407) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A reader decodes fixtures of every older schema version of a kind, never rewrites them, and refuses a newer version with a typed error; a persisted schema without a version, or loaded outside its accept-list, is refused; `ledger.run.created` records the spec version. (REQ-RUN-104, REQ-POS-606) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The C0 taxonomy admits exactly the REQ-RUN-213 families plus the control family and `compose.plan.bound`, and refuses a C1 family kind; `_<owner>.<noun>.<verb>` kinds with an npm-scope or reverse-DNS owner are stored and returned opaquely, and a malformed `_` kind is refused; a `kernel.directive.issued` append is refused. (REQ-RUN-213, REQ-RUN-215, REQ-RUN-212) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The registry entries for `model.call.*`, tool events and spawns carry the fields REQ-OBS-118 names, checked against fixtures; the composed rows close when their producers emit them on LV-01. (REQ-OBS-118, REQ-RUN-212) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Review AC: the PR records the R1 §5 family, projection and envelope-field mapping with every deviation and its reason; REQ-RUN-115 closes at engineered review and is listed as not live-verified. *(agentic · layer: engineered)*
- [ ] AC9 — Ledger kit cases for the above are added for T72's kit. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-OBS-118, REQ-RUN-104, -111, -200, -212, -213, -216 and -223 on LV-01 (T101, three cases; T121, all cases); REQ-POS-606 on LV-02 HOST-02f (T103; T121), bound to the composed run's build and stores; REQ-RUN-215 on LV-09 (T118, 1b); the CI rows REQ-RUN-106 and -211 on LV-11 (T106; T121) and REQ-POS-1407 on LV-11 at GATE-LIVE-1 only (T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADRs: one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-OBS-118
REQ-POS-606
REQ-POS-1407
REQ-RUN-104
REQ-RUN-106
REQ-RUN-111
REQ-RUN-115
REQ-RUN-200
REQ-RUN-211
REQ-RUN-212
REQ-RUN-213
REQ-RUN-215
REQ-RUN-216
REQ-RUN-223

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (one record, many projections; every record in exactly one stream), **reserved strings** (only exact registered entries admit writes), **confidentiality** (content slots, never metadata), **live-first acceptance**, **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-055 the kind registry runtime with `KindSpec.owner` enforcement at append; SD-056 the `AppendError` union.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-153 (T2); SD-024, SD-026 (T3); SD-027, SD-029, SD-177 (T5); SD-015 (T16); SD-047 (T18).
- **Anchors to re-confirm at build time:** R2:958–983; R1:843–854; T1:951; P6:769; P12:719; R2 Part 1.
- **Open questions and gaps:**
  - OQ-07 #1 (answered): `supply_chain.*` kinds stay out of the C0 taxonomy; supply-chain decisions are committed audit files (T14).
  - Gap MAP-RUN G-10 (class 2): this ticket verifies registry, schemas and fixtures for REQ-OBS-118, REQ-POS-1407 and REQ-RUN-212; the producers' tickets make the composed rows observable.
  - Gap MAP-RUN G-2 (class 2): `KindSpec.owner` enforcement has one owner, here; T41 consumes it for the reconstructed `model.call.failed`.
  - A-AC co-location: REQ-POS-606 rides the versioning deliverable (twin REQ-RUN-104); no conflicting clause was found.
