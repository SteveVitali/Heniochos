# T56a — Policy-derived scopes in authority bodies

- **Sequence:** 57a of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T55, T56
- **Run:** `implement-spec spec=docs/tickets/057a_T56a__policy-derived-scopes-in-authority-bodies.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 400 changed lines excl. generated/fixtures

## Goal

Let a real store append `authority.grants.bound` for a run whose definition requests `fs.*` or `exec`, without weakening the content rule anywhere else.
- The ledger's name-based content check skips only the exact scope members that a kind's registry entry declares, and only for REQ-SEC-223's six authority kinds.
- Every other content field stays refused, including one beside a declared member in the same scope.
- The binary, inline-media and slot checks still run on the declared members' values.

This ticket was inserted at run time after T56. Re-confirm each point below at build time.
- **The failure.** T55 bounded and stated `authority.grants.bound` (ADR-204), so a real store now loads the kind. The ledger then refuses any header whose definition-layer request scope has a `paths` or `cwd` member, with `content_field_inline`. A `net.fetch` request appends. So no run whose definition requests `fs.*` or `exec` can be admitted on a real store.
- **Where.**
  - `checkMetadataBody` refuses any member named in `CONTENT_FIELDS` (packages/ledger/src/append.ts:48 and :99). `validateDraft` calls it with the kind's `contentSlots` (append.ts:172). The ledger never checks a body against its schema (append.ts:3–4).
  - The adopted v4 body holds each request scope inline, typed `GrantRequest` (docs/design/X1r4_artifacts/approval-contract.md:222–226, "S3:642: kind/scope/required"), at `admissionOutcomes[*].request.scope` (`grantAdmissionOutcomeOf`, packages/contracts/src/sources/approval.ts:326–330).
  - Only two scope members collide with `CONTENT_FIELDS` (packages/contracts/src/sources/authority.ts:56–64): `paths`, in `fs.read`, `fs.write` and `sandbox.weaken`, and `cwd`, in `exec`.
- **The ruling** (the coordinator's, 2026-11-16, recorded as the newest OPEN FINDING in docs/build/LEDGER.md, and narrowed by this contract's review).
  - Under REQ-SEC-223, only argument-derived scopes and previews in an authority body are captured content, held by reference.
  - A declared member may cover a scope only from the operator or user layer, a shipped preset, or an SDK-built definition. These are structural, and the adopted v4 body is not revised.
  - A scope from a repository layer, or from any other repository- or attacker-chosen source, is content and gets no position (X1:426; R2:667).
  - The operator may overrule the ruling, and REC.2 reconciles it with REQ-RUN-223's wording.
- **Workarounds this ticket removes.** T55's ledger fixture uses a `net.fetch` request, with a comment naming the finding (packages/ledger/test/fixtures/drafts.fixture.ts:81). T56 may have added more of the same; grep for comments naming the finding.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`), each with its section's part table: [REQ-RUN-223](../2_canonical_spec.md#req-req-run-223), [REQ-RUN-224](../2_canonical_spec.md#req-req-run-224), [REQ-SEC-223](../2_canonical_spec.md#req-req-sec-223) and [REQ-SEC-201](../2_canonical_spec.md#req-req-sec-201); [§0.1](../2_canonical_spec.md#s0-1)'s order of precedence.
- **Support for the ruling:**
  - S3 §3.9 (S3:680, S3:688: "scope by `ref` when argument-derived") and S3 §3.5 (S3:536, a structural artifact "when every grant came from a policy document") (`docs/design/S3_authority_capabilities.md`);
  - the adopted v4 contract's `GrantAdmissionOutcome` (approval-contract.md:222–226; approval-event-overlays.csv:11).
- **Counter-texts the ADR must answer:**
  - R2 §3.9 (R2:593, "paths … are content") and R2 §4.3 (R2:667, "anything derived from … the workspace is `content`"), in `docs/design/R2_ledger_design.md`;
  - X1 §7 (`docs/design/X1_ontology_convergence.md:426`, "URLs/paths chosen by an attacker … are captured content");
  - ADR-057:21 and approval.ts:8, which map the v4 body's captured-content scopes to `ContentRef`;
  - CR-02 (X3:553), which moved a command line held in metadata to content;
  - REQ-SEC-201 (S3:1456), which lists the definition layer with the repository layer as run-time input.
- **Code** (re-confirm at build time):
  - packages/ledger/src/append.ts: `CONTENT_FIELDS`, `checkMetadataBody` with its `seen` set (:78–83), `validateDraft`, and `checkIJson` (:174);
  - packages/ledger/src/registry.ts: `STATED` at :57, the `table` and `extensions` options at :47–49, the kind load at about :77–:95, and `loadKindRegistry` at :103;
  - packages/ledger/src/index.ts:22, and the ledger API report;
  - packages/ledger/test/kit.ts:77–78, append.test.ts:70–85, header.test.ts and fixtures/drafts.fixture.ts;
  - packages/contracts/src/sources/registry.ts:17–33 (`KindSpecSchema`, `heniochos/kind-spec@1`), `CONTRACTS_MAJOR` (packages/contracts/src/factory.ts:76), the reference-part literal (packages/contracts/test/fixtures/reference-part.ts:78), the contracts API report (`KindSpec`), and `packages/contracts/schemas/capability-kind.1.json`;
  - tooling/registry/generate.mjs (`STATED` at :94 and the checks at about :126–:152), bound.mjs (its `$ref` resolution at :113–119), kind-fields.json (the `authority.*` entries), and tooling/api/semver.mjs:112 and :117;
  - packages/contracts/src/sources/approval.ts:284–352 and sources/authority.ts:56–64;
  - packages/authority/src/kinds.ts:38 (`AUTHORITY_KINDS`), policy.ts:331 and :354–356 (which layer's requests fill `admissionOutcomes`), and admit.ts:48–52 and :143–146 (the definition layer as run-supplied data).
- **Records:**
  - ADR-052, ADR-108 and ADR-186 (contracts' version rule; the precedent for an optional member under the same schema id; the last breaking move);
  - ADR-057, ADR-105, ADR-134 and ADR-204;
  - the LEDGER OPEN FINDING, and chain notes "The decision point and the Authorization brand (T55)".
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.

## In scope — deliverables

1. **A declared, closed list of policy-derived scope members per kind** (no requirement id; related to REQ-RUN-223 and REQ-SEC-223).
   - The kind's registry entry, stated in `tooling/registry/kind-fields.json` and generated into its `KindSpec`, carries a closed list of body positions.
   - Each position is a JSON Pointer (RFC 6901) to the colliding member itself, such as `/admissionOutcomes/*/request/scope/paths`. Its only wildcard is `*`, which matches one array index. Record another form only with its reason.
   - The member is optional, under the same schema id. A kind that does not state it has no positions, which is today's behaviour.
   - Run the glossary lint before you name the member.
2. **The generator refuses misuse**, each with a typed failure and a tooling test:
   - a list on a kind outside REQ-SEC-223's six exact names (`authority.grants.bound`, `.decision.recorded`, `.approval.requested`, `.approval.resolved`, `.grant.issued`, `.grant.revoked`). The table has ten `authority.*` kinds, so a prefix test is wrong.
   - a pointer that does not resolve in the kind's committed body schema. A new resolver walks the root `$ref` and `$defs` (the factored form), `properties`, `items` and every `anyOf` and `oneOf` branch. The member's parent must be the `scope` property of a branch whose `kind` const is in `packages/contracts/schemas/capability-kind.1.json`. The pointer must resolve in at least one branch. In every branch where it resolves, the member must be a path set: an object of exactly `include` and `except`, each an array of strings with authority.ts:39's path pattern.
   - a pointer any of whose segments is a declared content slot;
   - a duplicate, empty (whole-body) or malformed pointer.
3. **The ledger's check honours the list.** `checkMetadataBody` takes the kind's positions, and `validateDraft` passes them from the loaded kind.
   - Only the exact declared member skips the `CONTENT_FIELDS` name check. Its value is still walked: inline binary, inline media, and an undeclared or inline content slot are still refused there.
   - Any other content field is still refused, including one beside a declared member in the same scope and one at any undeclared position.
   - Cycle detection follows the ancestor chain, not a global seen-set. Once the verdict depends on position, an object aliased at a declared and an undeclared position must be checked at both.
   - The loader refuses each of these with `kind_spec_invalid`: a malformed, empty or duplicate pointer; a position on any kind outside the six exact names, extension kinds included; and a pointer any of whose segments is a declared content slot. The `table` and `extensions` options bypass the generator, so the loader checks for itself.
   - The six names are one list, kept in `contracts`, which both `ledger` and `authority` import. A tooling test holds the generator's copy equal to it, and a test in `authority` holds `AUTHORITY_KINDS`' keys equal to it.
4. **`authority.grants.bound` declares `/admissionOutcomes/*/request/scope/paths` and `/admissionOutcomes/*/request/scope/cwd`**, and nothing else unless the body schema shows another inline scope member that meets the ruling.
   - Confirm from packages/authority/src/policy.ts:331 and :354–356 that `admissionOutcomes` holds only definition-layer requests (ADR-204 §1). If a repository layer's request can reach it, return TICKET-BLOCKED T56a with the facts.
   - admit.ts takes the definition layer as run-supplied data (:48–52, :143–146). So the ADR states, as a premise the ledger cannot check, that the ruling covers a definition the embedder builds and not one read from a repository file. It records that residual with a revisit trigger.
   - Declare none for the other five authority kinds now. Their producers (T57, T58) declare their own positions under the same rule, citing each scope's derivation. The resolver covers the `byKind` form. A producer whose scope is an `anyScope` (such as `QualifiedSourceGrant`, approval.ts:271–284) extends the resolver under its own ADR.
   - An argument-derived scope never gets a position: it travels by content reference (REQ-SEC-223). When T58 raises `standingImports` above 0, an approval-minted `importedGrant.scope` is argument-derived (S3:536): it is held by `ContentRef` and gets no position (approval.ts:284, :296–300).
5. **The workarounds go.**
   - The ledger's drafts fixture and header test append a grants-bound header whose definition requests `fs.read`, `fs.write` (`paths`) and `exec` (`cwd`), on the generated table.
   - Every comment that names the finding is removed or rewritten.
6. **The conformance kit** (packages/ledger/test/kit.ts, whose cases T72's ledger kit and invariant checker take over).
   - kit.ts:77 passes each kind's declared positions, and that is its only change.
   - It gains cases: a declared member admits a scope with `paths` and `cwd`; a content field beside a declared member, or at an undeclared position, still fails; and a position on a non-authority kind fails to load.
7. **Versions.** `pnpm semver` passes at the bumps it sizes.
   - `contracts` moves to 0.27.0, together with `CONTRACTS_MAJOR`, the reference-part literal (reference-part.ts:78) and every `^0.26.0` peer range (ADR-052; the precedents of ADR-108 and ADR-186:34).
   - `ledger` takes its sized bump.
   - Record another route, such as a separate generated export, only with its reason.
8. **An ADR** records the ruling's mechanism.
   - It argues specific over general: S3 §3.9 and the adopted `GrantAdmissionOutcome` over REQ-RUN-223's and R2's general wording. It does not rest on the order of precedence.
   - It answers each counter-text in Load.
   - It says what the operator or REC.2 would change to reverse it.
   - Its revisit triggers include C1 definition documents (K7), and any producer that would declare a position.

## Out of scope

- **The adopted v4 body.** No revision, rename or re-shape of any adopted or reserved record.
- **Any other kind's positions.** T57 and T58 declare theirs.
- **`CONTENT_FIELDS` itself.** No name is added or removed.
- **Body validation against the schema at append.** The ledger does not do it today, and this ticket does not add it.
- **Admission's bounds check.** `admit` checking `GRANTS_BOUND_LIMITS` is T64's (chain notes, T55).
- **Erasure and the content stores.**
- **The live legs** of REQ-RUN-223 and REQ-SEC-223 (LV-01; T101, T121).

## Acceptance criteria

- [ ] AC1 — A real store on the generated kind table appends an `authority.grants.bound` header whose definition-layer requests include `fs.read`, `fs.write` (`paths`) and `exec` (`cwd`). These variants are refused, each with its exact code:
  - a `stdout` or `args` member beside `paths` in the same scope: `content_inline/content_field_inline`;
  - a `paths` member at an undeclared position: `content_inline/content_field_inline`;
  - one scope object aliased at a declared position and at a later undeclared one, with the declared occurrence first in walk order: `content_inline/content_field_inline` at the undeclared one;
  - an inline binary in a declared member's value: `content_inline/inline_binary`;
  - a base64 data URI in a declared member's value: `content_inline/inline_media`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The generator refuses each misuse in deliverable 2 with its typed failure, and the loader refuses each in deliverable 3 with `kind_spec_invalid`. A kind that states no positions behaves exactly as before. The existing append and kit tests pass, and kit.ts:77 changes only to pass each kind's declared positions. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Mutation checks, each of which must fail a test with its exact code:
  - drop the skip;
  - widen the skip to the whole scope object, or to the whole body;
  - skip a check other than the name check at a declared member;
  - go back to a global seen-set;
  - accept a position on a non-authority kind in the generator, and in the loader.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — No comment or fixture still names the finding as a workaround. `pnpm registry`, `pnpm schemas` and `pnpm api` show only the intended changes, and `pnpm semver` passes at the sized bumps of deliverable 7, with every peer range moved. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The ADR of deliverable 8 is written. The PR records the coordinator's ruling as narrowed, and that the operator may overrule it. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **enforced safety by default:** no content rule is weakened outside the declared members;
- **reserved strings:** kind names and the adopted body stay exact;
- **precedence and the settled-wording table**;
- **live-first acceptance**;
- the **graph rules** (T8): `ledger` and `contracts` keep their edges, and no new edge kind is added.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Related requirement rows (not stamped):** REQ-RUN-223 (the content rule and its conformance case) and REQ-SEC-223 (the authority bodies' content split).
- **Decision owned:** the declared-member mechanism, in one ADR. T57 and T58 consume it, and T72's invariant checker and byte scan honour the positions.
- **The coordinator's part.**
  - It closes the OPEN FINDING with a CLOSED line after this ticket lands, and checks that it is closed before T57 is dispatched.
  - It adds the 57a row to 00_MANIFEST.md. It then appends to T57's and T58's contracts a dated `> Amended` note, pointing at that row, saying they depend on this ticket.
- **Why this is an insert.**
  - T55 found the conflict while closing the grants-bound bounds finding (ADR-204).
  - No ticket before T64, which wires admission into the kernel, owns the ledger's content check.
  - T57 and T58 produce the other authority bodies, so the mechanism should exist before them.
  - The fresh-context reviews of this contract are recorded with it.
