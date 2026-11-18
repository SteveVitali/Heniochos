# T3 — Schema pipeline, digests, identity types and credential patterns

- **Sequence:** 4 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T2
- **Run:** `implement-spec spec=docs/tickets/004_T3__schema-pipeline-digests-identity-types-and.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1190 changed lines excl. generated/fixtures

## Goal

Give `contracts` its schema pipeline and its pure hashing core, and declare the identity model every later part records against: the `contracts` subpath list, one TypeBox source per shape with committed generated JSON Schema and a drift gate (covering T2's definitions too), a bounded non-generating `Check`, the canonical `canonicalize`/`digest`/`keyedDigest` functions with their refusals, the X1 §2 identity and reference types, the entity hierarchy and run class, the namespaced type pairs, and the one credential-pattern set with keyed-fingerprint matching and the fake-credential fixture convention that the build scan and every redaction or refusal site later consume.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-108](../2_canonical_spec.md#req-req-arch-108), [REQ-ARCH-113](../2_canonical_spec.md#req-req-arch-113), [REQ-ARCH-200](../2_canonical_spec.md#req-req-arch-200), [REQ-ARCH-201](../2_canonical_spec.md#req-req-arch-201), [REQ-ARCH-204](../2_canonical_spec.md#req-req-arch-204), [REQ-ARCH-218](../2_canonical_spec.md#req-req-arch-218)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-122](../2_canonical_spec.md#req-req-dx-122), [REQ-DX-158](../2_canonical_spec.md#req-req-dx-158)
  - [§13.2](../2_canonical_spec.md#s13-2): [REQ-PLAT-226](../2_canonical_spec.md#req-req-plat-226)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-312](../2_canonical_spec.md#req-req-scope-312)
- **Spec sections:** [§4.1](../2_canonical_spec.md#s4-1) (responsibility and boundary; tiers; data, events and vocabulary); [§2.2](../2_canonical_spec.md#s2-2) (the `contracts` subpaths it names); [§2.4](../2_canonical_spec.md#s2-4) invariant 1; [Appendix D.1](../2_canonical_spec.md#appx-d) glossary entries for the identity terms.
- **Spec artifact:** `docs/2_canonical_spec_artifacts/package-graph.csv` (SHA256 `2213cb9f…474b`, Amendment 1), the `contracts` row ("pure contract functions").
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:754, :759 (`docs/design/A3_ontology_seed.md`)
  - A4:579 (`docs/research/A4_prior_program_lessons.md`)
  - L3:498 (`docs/design/L3_dependency_policy.md`)
  - U1:1374, :1406 (`docs/design/U1_sdk_packages.md`)
  - X1:557, :874, :875, :878, :892 (`docs/design/X1_ontology_convergence.md`)
  - X1 §2 canonical identity and entity model, X1:24–122 (`docs/design/X1_ontology_convergence.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (functions in `contracts` and spec §2.4 invariant 1).
- **Earlier tickets:** T1 (SD-001, SD-004, the LV-11 check registry); T2 (SD-146, SD-147 `Refusal`, SD-148, SD-153 identifier validators, SD-154 the one code-free validator engine, over which `Check` applies its bounds).

## In scope — deliverables

1. **Subpaths and the seam-type home.** The `contracts` subpath list, including the five §2.2 names, and the rule that every cross-plane seam type is declared in `contracts` with no I/O, enforced by a CI check. (REQ-ARCH-113)
2. **Schema pipeline (SD-024).** One TypeBox definition per recorded, exchanged or documented shape, its TypeScript type derived from it, its JSON Schema 2020-12 generated and committed, and a drift gate over every TypeBox definition in the repository (T2's included) that fails CI when regeneration differs; a bounded, non-generating `Check` for untrusted JSON that applies its bounds over T2's one code-free validator engine (SD-154), with no second engine and no executable extensions or mutable callbacks; each closed sum given one canonical spelling. (REQ-DX-122, REQ-SCOPE-312, REQ-PLAT-226)
3. **Canonical hashing (SD-025).** Pure `canonicalize`, `digest` and `keyedDigest` in `contracts`, refusing out-of-range integers and non-finite numbers through T2's `Refusal` instead of rounding. (REQ-DX-158)
4. **Identity, refs and entities (SD-026).** The X1 §2 identity and reference types (ids, event positions starting at 1, ordinals, store scope, run and stream/record/event refs, heads, the content-ref base); the entity hierarchy with stable ids, trial ownership of one subject run plus scoring runs, and the child run's parent id; separate run, control and recovery discriminants; terminal subjects frozen; read-only indexes that cannot grant writer authority; immutable origin bytes, qualified local references and scoped, keyed commitments with the `StorageConnection`/`StoreScope` naming; run class with an explicit controller kind and no fabricated model participant; distinct conversation, auth session, connection and turn; the namespaced type pairs REQ-ARCH-218 lists, with no false schema merge. Each to its C0 slice only. (REQ-ARCH-108, REQ-ARCH-200, REQ-ARCH-201, REQ-ARCH-204, REQ-ARCH-218)
5. **Credential patterns (SD-175).** The credential-pattern set as versioned data in `contracts` (public token shapes only), the keyed-fingerprint matching function over registered fingerprints, and the fake-credential fixture convention every later test uses. (Shared decision for REQ-KRN-213, REQ-RUN-226, REQ-SEC-401, -409 and REQ-KRN-514, which their owners implement; supports the build scan in T4.)

## Out of scope

- The error family, factory, identifier validators, adopter-schema normaliser and the one code-free validator engine for untrusted schemas (SD-154, which `Check` runs over): T2 (consumed here).
- The ledger-event envelope, outcomes and the contract registry: T5. The declaration census, API reports and schema-id versioning (REQ-DX-113's versioning rule is T6's; this ticket fixes only the subpath list): T6.
- The build secret scan wiring: T4. Fingerprint-key provisioning and the broker scrub: T60. Each redaction or refusal site: its owner (REQ-KRN-213 T27, REQ-RUN-226 T33, REQ-KRN-514 T52, REQ-SEC-401 T60, REQ-SEC-409 T61).
- Run seam types, accounting types and authority types: T9, T10, T11. The ledger's encoding of large integers before hashing: T23.
- Every later slice (C1, C2) of REQ-ARCH-200, -201, -204 and -218.
- The live closures: LV-01 (T101 at GATE-LIVE-0 with three cases; T121 at GATE-LIVE-1) and LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The subpath list is committed and exported; a CI check fails when a cross-plane seam type is declared outside `contracts`, or when `contracts` gains an I/O import (both injected in fixtures). (REQ-ARCH-113) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Every TypeBox definition in the workspace, T2's included, has a committed generated JSON Schema 2020-12 file; editing a definition without regenerating fails the drift gate, and so does editing a generated file by hand. (REQ-DX-122, REQ-SCOPE-312) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A lint fails when a closed sum has two spellings for one member (injected fixture). (REQ-SCOPE-312) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — `Check` applies its bounds over T2's validator engine and declares no engine of its own (a test fails if `Check` validates other than through it); it validates bounded untrusted JSON without generating code (asserted by a guard on `Function`/`eval` and schema compilers), refuses inputs over its bounds with a typed refusal, and accepts no executable extension or mutable callback. (REQ-PLAT-226) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `canonicalize` is order-independent over object keys and stable across runs (golden vectors); `digest` and `keyedDigest` are pure; integers past 2^53 − 1 and non-finite numbers are refused, never rounded (property tests). This is REQ-DX-158's property evidence, re-read over the composed build on LV-11, listed as not live-verified. (REQ-DX-158) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Identity and ref types validate valid and reject invalid values; event positions start at 1; a read-only index type cannot be passed where a writer is required (type test); run, control and recovery discriminants are distinct; a frozen terminal subject type admits no further fact. (REQ-ARCH-201) *(deterministic · layer: fixture-verified)*
- [ ] AC6a — REQ-ARCH-200's clauses at their C0 slice: origin bytes are typed read-only, so a fixture that writes to them after capture does not type-check; an unqualified local reference fails validation and its qualified form passes; a content commitment and a request commitment each carry their scope and key, and one missing either is rejected; the backend type is named `StorageConnection` and the public binding `StoreScope`, and a test over the `contracts` exports fails if a `StoreBinding` name is exported. (REQ-ARCH-200) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Entity fixtures cover conversation, run, turn and step with stable ids, a trial owning exactly one subject run and zero or more scoring runs, and a child run with its parent id; a run-class fixture without an explicit controller kind, or with a fabricated model participant, is rejected; conversation, auth session, connection and turn are four distinct types, none accepted where another is required (type test). (REQ-ARCH-108, REQ-ARCH-204) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Each type pair REQ-ARCH-218 names is two distinct, namespaced schemas; a test fails if any pair shares one schema id. (REQ-ARCH-218) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The credential-pattern set is versioned data; the matcher flags every fake-credential fixture and none of a negative corpus; keyed-fingerprint matching finds a registered fingerprint and returns no match without the key. Fixtures follow the fake-credential convention and contain no real credential. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-108, -200, -201 and -204 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases); the CI rows REQ-ARCH-113, -218, REQ-DX-122, REQ-PLAT-226 and REQ-SCOPE-312 on LV-11 over the composed build (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADRs: the subpath list (gap MAP-MS G5); the credential-pattern set, its matching and fixture convention (gaps MAP-F G-2 and MAP-MC G2); the placement of these pure functions under the `contracts` row of `package-graph.csv`; and one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-108
REQ-ARCH-113
REQ-ARCH-200
REQ-ARCH-201
REQ-ARCH-204
REQ-ARCH-218
REQ-DX-122
REQ-DX-158
REQ-PLAT-226
REQ-SCOPE-312

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the `contracts` rule of the normative graph), **one ledger identity**, **live-first acceptance**, **confidentiality**, **secrets** (fixtures carry fake credentials only), **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** owned by T2.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-024 the schema source and generation pattern with its drift gate; SD-025 `canonicalize`, `digest`, `keyedDigest` and their refusals; SD-026 identity and ref types; SD-175 the credential-pattern set, keyed-fingerprint matching and the fake-credential fixture convention.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-153, SD-154 (T2; SD-154 is the one validator engine `Check` applies its bounds over).
- **Anchors to re-confirm at build time:** X1:874–892 and X1 §2; A3:754 and :759; U1:1374 and :1406; L3:498; A4:579.
- **Open questions and gaps:**
  - Gap MAP-F G-2 / MAP-MC G2 (class 2): one owner of the credential-pattern set, here, before every consumer; its content is public token shapes, and the rows' meaning does not depend on the list. ADR.
  - Gap MAP-MS G5 (class 2): this ticket fixes the subpath list; ADR.
  - Gap MAP-RUN G-1 (class 2): `canonicalize` refuses raw out-of-range values; the ledger encodes them before hashing, and T23 records that layering.
  - A-AC co-location: REQ-SCOPE-312 is met as an AC of its twin REQ-DX-122 (AC2, AC3); no conflicting clause was found.
  - No open question touches this ticket.
