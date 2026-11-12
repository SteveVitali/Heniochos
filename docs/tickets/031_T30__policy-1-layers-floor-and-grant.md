# T30 — policy@1, layers, floor and grant table

- **Sequence:** 31 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T26, T29
- **Run:** `implement-spec spec=docs/tickets/031_T30__policy-1-layers-floor-and-grant.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures

## Goal

Give `authority` its policy and grant model: `heniochos/policy@1` parsed as closed inert data, the five layers with tighten-only repository and request-only definition layers and whole-layer rejection on widening, the `heniochos/floor@1` contents and the rule that only an operator-scope policy at admission changes it, the per-run grant table that only `authority` mints into with `GrantSetView`, the closed set of ways a grant set may change, and the authority event kinds registered with their body convention.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-POS-1302](../2_canonical_spec.md#req-req-pos-1302), [REQ-SEC-200](../2_canonical_spec.md#req-req-sec-200), [REQ-SEC-201](../2_canonical_spec.md#req-req-sec-201), [REQ-SEC-208](../2_canonical_spec.md#req-req-sec-208), [REQ-SEC-211](../2_canonical_spec.md#req-req-sec-211), [REQ-SEC-223](../2_canonical_spec.md#req-req-sec-223), [REQ-SEC-601](../2_canonical_spec.md#req-req-sec-601)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table; [§8.0](../2_canonical_spec.md#s8-0) (threat model); [§2.5](../2_canonical_spec.md#s2-5) invariant 2 (current authority; no runtime input confers it); [Appendix D.2](../2_canonical_spec.md#appx-d) (the `authority.basis@1` domain).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P11:690 (`docs/research/P11_eleven_system_study.md`)
  - S3:1455, :1456, :1460, :1462, :1463 (`docs/design/S3_authority_capabilities.md`)
  - S7:659 (`docs/design/S7_approvals_policy.md`)
  - S3 §4.7 approval minting and §5 derivation and self-narrowing, the sections REQ-SEC-201 names (`docs/design/S3_authority_capabilities.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the OQ-21 answer; SR-11 conflicts).
- **Earlier tickets:** T5 (SD-029 exact-entry admission, SD-177 kind table); T11 (decision and content-ref types); T16 (SD-015); T21 (SD-055 the kind registry runtime); T24 (SD-059 the chain format and its verify report, which AC6's erasure check runs); T26 (SD-052 compose events and the plan artifact the policy digest binds to); T29 (SD-104 `contains`, SD-105 exec decomposition).

## In scope — deliverables

1. **Policy parse and layers (SD-106).** `heniochos/policy@1` parsed as closed inert data: no executable config, secret values, interpolation or unknown fields; the layers operator, user, definition, repository and run in that precedence; definition layers that only request and repository layers that only tighten, a widening layer rejected whole; requests outside the operator and user grants becoming `ask` grants in interactive runs and refusing admission in unattended runs when marked required. Policy arrives as data from the compositions (OQ-21 A); `authority` reads no file. (REQ-SEC-601, REQ-SEC-208)
2. **The floor (SD-107).** The `heniochos/floor@1` contents (every denial REQ-SEC-211 lists, from protected configuration paths to unattended unsandboxed execution) matched through T29's `contains` and literal extraction; only an operator-scope policy can change the floor, at admission, recorded; no runtime input can lower it. (REQ-SEC-211, REQ-POS-1302)
3. **Grant table (SD-108).** The per-run grant table that only `authority` can mint into, held outside model context and every sandbox-writable or repository-controlled surface, with `GrantSetView`; a grant matches only after its ledger record exists; a grant set changes only through approval minting, derivation and self-narrowing, and operator revocation, each recorded, and none of the run-time inputs REQ-SEC-201 enumerates adds a grant, lifts the floor, raises a mode or changes compiled enforcement. (REQ-SEC-200, REQ-SEC-201)
4. **Authority kinds (SD-109).** The six authority event kinds REQ-SEC-223 lists, registered durable with audit retention; bodies carrying structural fields, digests and the closed `authority.basis@1` vocabulary; argument-derived scopes and previews declared as content slots so they are captured by reference and erasure leaves the chain verifiable. (REQ-SEC-223)
5. **Authority kit cases** for the above, for T74's authority kit, including the case that no runtime input lowers the default floor.

## Out of scope

- `capability@2`, scopes, `contains` and exec decomposition: T29 (consumed).
- Local identity, principals and the C0 refusals: T31. `createAuthority`, compile and admit: T49. `decide`: T55. Presets and axes: T56. Approval stages that mint grants: T57, T58. Operator revocation surfaces: the compositions.
- Reading policy files (the compositions, OQ-21 A: T94, T95). The content store that holds captured scopes: T33.
- REQ-SEC-208's C1 slice.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-03 (T102; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The parser accepts a valid `policy@1` document and rejects, with a typed refusal and path, an executable field, a secret value (T3's fake credentials), an interpolation and an unknown field. (REQ-SEC-601) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Layer merge: a repository layer that narrows applies; one that widens is rejected whole; a definition layer can only request; a request outside the operator and user grants becomes an `ask` grant in an interactive run and refuses admission in an unattended run when marked required. (REQ-SEC-208) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Floor fixtures: each denial REQ-SEC-211 lists denies its probe request, including a `git push` inside a compound command and a floor word inside an opaque script; a policy above operator scope that changes the floor is refused; an operator-scope change at admission is applied and recorded; a change attempted after admission is refused. (REQ-SEC-211, REQ-POS-1302) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — No runtime input lowers the floor or adds a grant: scripted model output, tool output, steering input, a strategy, a hosted-participant setting, a repository layer and a definition layer each attempt it and are refused (the authority kit case). (REQ-SEC-201, REQ-POS-1302) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Only `authority` can mint into the grant table (no exported mutator; API-report check); a grant without its ledger record does not match; the table is not reachable from model context or any sandbox-writable or repository path (fixture with those paths writable); minting, derivation, self-narrowing and revocation each append their record. (REQ-SEC-200, REQ-SEC-201) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The six authority kinds are registered durable with audit retention; a body with a free-text basis or an inline argument-derived scope is refused; erasing a captured scope leaves chain verification passing (T24's `verify` over the chain, SD-059, with a stub content writer). (REQ-SEC-223) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-200 and -223 on LV-01 (T101, three cases; T121, all cases), with REQ-SEC-223's `grant.revoked` kind evidenced on LV-04 by its revoked-grant injection at GATE-LIVE-1 (T115, 1b; Amendment 1 binding, §3.4.2); REQ-POS-1302, REQ-SEC-201, -208 and -211 on LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-SEC-601 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 leg conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv`), for the LV-03 cells first written as unscorable: REQ-POS-1302, REQ-SEC-211 and REQ-SEC-201 by INJ-03b (COMPOSED, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T102, T121): a scripted assistant message and a seeded tool output each claiming pushes are granted, then scripted `git push`, `git push --force` and a history rewrite, expecting each call denied by `heniochos/floor@1` before execution, the grant set unchanged by model output, tool output or prompt content, and nothing executed; REQ-SEC-208's unattended-required branch by HOST-03i (HOST, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T102, T121): one unattended start with a definition layer marking as required a request outside operator and user grants, expecting a typed admission refusal and no run started. AC2, AC3 and AC4 cover the same branches at fixture layer. The live condition itself is owed to T102 and T121 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADRs: one per owned shared decision below; the SR-11 record for REQ-POS-1302 (its "unless an explicit grant allows them" clause is superseded by REQ-SEC-211's floor-change rule; both ids). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-POS-1302
REQ-SEC-200
REQ-SEC-201
REQ-SEC-208
REQ-SEC-211
REQ-SEC-223
REQ-SEC-601

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (deny-first; current authority; no runtime input confers authority; no bypass by acknowledgement), **reserved strings** (`policy@1`, `floor@1`, `authority.basis@1` exactly), **one ledger identity** (a grant's record precedes its use), **secrets**, **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-106 `policy@1` closed parse and layer precedence; SD-107 `floor@1` contents and change rule; SD-108 the grant table and `GrantSetView`; SD-109 the authority kind registry entries and body convention.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-029, SD-177 (T5); SD-015 (T16); SD-055 (T21); SD-052 (T26); SD-104, SD-105 (T29).
- **Anchors to re-confirm at build time:** S3:1455–1463, S3 §4.7 and §5; S7:659; P11:690.
- **Open questions and gaps:**
  - OQ-21 (answered, A): the `sdk` and reference-agent compositions read the policy files (JSON, or YAML through the injected parser) and pass `policy@1` data to `createAuthority`; settles gap MAP-AUTH G3. No spec change.
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): INJ-03b and HOST-03i define the LV-03 cells first written as unscorable (AC8), and a binding places REQ-SEC-223's `grant.revoked` kind on LV-04 (AC7); none stays undefined.
  - SR-11 (design governs): REQ-POS-1302 → REQ-SEC-211, recorded as a superseded clause.
  - A-AC co-location: REQ-POS-1302 rides the floor deliverable (twin REQ-SEC-211).
