# T31 — Local identity and the C0 refusals

- **Sequence:** 32 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T30
- **Run:** `implement-spec spec=docs/tickets/032_T31__local-identity-and-the-c0-refusals.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1180 changed lines excl. generated/fixtures

## Goal

Give `authority` the C0 local identity model and the refusals that keep C0 honest about what it cannot verify: the local deployment with its tenant and owner bootstrapped through the trusted local host, `ScopedPrincipalPort` and the closed principal-method registry, the invariant that no run ever holds a principal action, no presence verifier at C0 so `human-interactive` is unavailable with a typed refusal, every weaker sandbox mode and every unsandboxed-execution or provenance-exception request refused with a reason naming the missing verifier, and operator-layer settings recorded through the existing admission records with mid-run changes refused (OQ-07 #3).

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-806](../2_canonical_spec.md#req-req-arch-806)
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-POS-522](../2_canonical_spec.md#req-req-pos-522)
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-ARCH-1500](../2_canonical_spec.md#req-req-arch-1500), [REQ-HST-231](../2_canonical_spec.md#req-req-hst-231), [REQ-SEC-209](../2_canonical_spec.md#req-req-sec-209), [REQ-SEC-615](../2_canonical_spec.md#req-req-sec-615)
  - [§8.5](../2_canonical_spec.md#s8-5): [REQ-PLAT-500](../2_canonical_spec.md#req-req-plat-500), [REQ-PLAT-502](../2_canonical_spec.md#req-req-plat-502), [REQ-PLAT-505](../2_canonical_spec.md#req-req-plat-505), [REQ-PLAT-508](../2_canonical_spec.md#req-req-plat-508), [REQ-PLAT-522](../2_canonical_spec.md#req-req-plat-522)
  - Amendment 1 (spec at SHA256 `134431b2…8bfa`) re-placed REQ-PLAT-502 from COMPOSED to HOST: read its amended part-table and Appendix A rows there (`docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R18b/R18a, item A-07), [§3.4.2](../2_canonical_spec.md#s3-4-2), and `leg-amendments-r1.csv` condition HOST-04l.
- **Spec sections:** [§8.5](../2_canonical_spec.md#s8-5) section text above its table (identity has no C0 package; its rows live in `authority`, `keystore` and `ledger`); [§8.1](../2_canonical_spec.md#s8-1) section text above its table; [§3.4.1](../2_canonical_spec.md#s3-4-1) INJ-04c and INJ-04f; [§2.5](../2_canonical_spec.md#s2-5) invariant 2.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - H2:568 (`docs/design/H2_being_hosted.md`)
  - L6:215, :407, :646, :648, :651, :654, :668 (`docs/design/L6_identity_auth.md`)
  - P5:725 (`docs/research/P5_batteries_harness_libraries.md`)
  - S3:1461 (`docs/design/S3_authority_capabilities.md`)
  - S7:673 (`docs/design/S7_approvals_policy.md`)
  - X2:898 (`docs/design/X2_scenario_walks.md`)
  - L6 §3.3 the C0/C1 identity split (`docs/design/L6_identity_auth.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the OQ-07 and OQ-19 answers).
- **Earlier tickets:** T11 (decision, approval and admission-subject types); T16 (SD-015); T23 (SD-057 `StoreScope`, against which tenant and store are chosen); T29 (`capability@2`); T30 (SD-107 `floor@1`, SD-108 the grant table and `GrantSetView`).

## In scope — deliverables

1. **Local identity (SD-110).** The local deployment, tenant and owner principal bootstrapped through the trusted local host (pairing is C1; OQ-19 #3); `TenantRef`, `PrincipalRef`, `PrincipalSession` and `ScopedPrincipalPort`; the six identity kinds REQ-PLAT-500 lists kept distinct and opaque, with explicit membership and a finite status set, at their C0 slice; authentication and an admitted tenant and store chosen before every public resource lookup, a cross-scope id refused without revealing whether it exists. (REQ-PLAT-500, REQ-PLAT-508, REQ-PLAT-502)
2. **Principal methods and actions.** The closed principal-method registry; ordinary run credentials refused for every principal-control namespace and receipt path, and unable to gain any of the five powers REQ-HST-231 names through an adapter; the floor invariant that no run's grant table holds `approval.answer` or any other principal action, a run credential presented for one refused. (REQ-PLAT-505, REQ-HST-231, REQ-SEC-209)
3. **No presence at C0 (SD-111).** No presence verifier admitted at C0, so the `human-interactive` approval class is unavailable; presence evidence required to be admitted, fresh, bound to session, run and digest, and one-use, with absent or client-asserted evidence refused; none of the six signals REQ-ARCH-1500 rules out (TTY, keystroke and the rest) ever accepted as presence; approval resolution consuming presence only when an admitted requirement applies, keeping `not-required` and `consumed` distinct. (REQ-ARCH-1500, REQ-SEC-615, REQ-ARCH-806)
4. **Weaker-mode refusals.** Each weaker mode REQ-ARCH-1500 names (`sandbox.weaken` and the others, an out-of-sandbox command, the provenance exceptions) refused with a typed reason that names the verifier C0 lacks, and never turned into a prompt; no acknowledgement, setting, definition field or auto-approval rule able to disable per-call approval of an unsandboxed command, a request to do so (with or without an unsafe acknowledgement) refused and recorded on the run. (REQ-ARCH-1500, REQ-PLAT-522, REQ-POS-522)
5. **Operator-layer settings.** The machine operator as the C0 operator-scope holder (a host-configured identity outside the workspace and every run's credentials); operator-layer settings (the floor, `workspace.include`, a `direct` credential handle) taken only at admission and recorded on the run through the existing admission records, a mid-run change refused (OQ-07 #3). (REQ-ARCH-1500)
6. **Authority kit cases** for the above, for T74's kit, including the presence-negative fixture.

## Out of scope

- The policy layers, floor contents and grant table: T30 (consumed). `createAuthority` and admit: T49. `decide`: T55. Presets: T56. Approval stages: T57, T58.
- The keystore and ledger halves of the identity rows: T32, T50 and the ledger tickets.
- Pairing, teams, devices beyond the local host and the principal-action vocabulary (C1 slices of REQ-PLAT-500, -505, -508, REQ-SEC-209 and -615); container-backend defaults (REQ-POS-522's C1 clause); hosting adapters (round 2).
- The live closures: LV-04 at GATE-LIVE-1 (T115, 1b; REQ-HST-231 under INJ-04c, REQ-ARCH-1500 and REQ-POS-522 under INJ-04f); LV-11 for the presence negatives and REQ-SEC-209 (T106; T121).

## Acceptance criteria

- [ ] AC1 — Bootstrap on a fixture host creates the local deployment, tenant and owner; the six identity kinds are distinct opaque types with explicit membership and a finite status set; a pairing request is refused as C1. (REQ-PLAT-500, REQ-PLAT-508) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A public lookup without authentication, or before a tenant and store are chosen, is refused; a lookup with a foreign `StoreId` is refused with the same response whether or not the foreign record exists (timing-independent comparison in the test). (REQ-PLAT-502) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The principal-method registry is closed (an unregistered method is refused); a run credential is refused on every principal-control namespace and receipt path, and through a fixture adapter it cannot obtain any of the five powers REQ-HST-231 lists. (REQ-PLAT-505, REQ-HST-231) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The no-principal-action fixture: no run grant table can hold `approval.answer` or another principal action (minting one is refused), and a run credential presented for one is refused. (REQ-SEC-209) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Presence negatives: a request for `human-interactive` is refused with a typed reason naming the missing verifier; absent evidence, client-asserted evidence and each of a TTY, keystroke, accessibility automation, active socket, peer flag and cookie are refused as presence; resolution records `not-required` when no admitted requirement applies and never records `consumed` then. (REQ-ARCH-1500, REQ-SEC-615, REQ-ARCH-806) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `sandbox.weaken`, each other weaker mode, an unsandboxed command and a provenance exception are each refused with the missing-verifier reason and never produce a prompt; a request to disable per-call approval of an unsandboxed command is refused with and without an unsafe acknowledgement, and the refusal is on the run record. (REQ-ARCH-1500, REQ-PLAT-522, REQ-POS-522) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Operator-layer settings: each of the three is read only at admission and appears in the run's admission record; a mid-run change is refused with a typed reason; the operator-scope holder is not a principal reachable from the workspace or any run credential. (REQ-ARCH-1500) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-806, -1500, REQ-HST-231, REQ-PLAT-500, -505, -508, -522, REQ-POS-522 and REQ-SEC-615 on LV-04 at GATE-LIVE-1 (T115, 1b), with INJ-04c and INJ-04f where Appendix A names them and both INJ-04f branches expecting a typed refusal; the HOST row REQ-PLAT-502 on LV-04 at GATE-LIVE-1 only (T115, 1b), bound to the composed run's build and stores (SR-03); REQ-SEC-209 and REQ-ARCH-1500's presence negatives on LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 host condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-PLAT-502, whose LV-04 cells were unscorable as first written, is re-placed from COMPOSED to HOST and observed only by HOST-04l at GATE-LIVE-1: two model-free lookups through the Engine's public resource lookup, one with another existing store's `StoreId` (a second home in the job) and one with a `StoreId` that does not exist, both refused the same way so the foreign store's existence is not revealed. AC2 covers the same branch at fixture layer. The live condition itself is owed to T115 and recorded by this contract's leg-closure record AC. (REQ-PLAT-502) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADRs: one per owned shared decision below; OQ-19 #3 (REQ-PLAT-508's C0 slice read as local bootstrap through the trusted host, pairing at C1); OQ-07 #3 (operator-layer settings recorded through admission records, mid-run changes refused). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-806
REQ-ARCH-1500
REQ-HST-231
REQ-PLAT-500
REQ-PLAT-502
REQ-PLAT-505
REQ-PLAT-508
REQ-PLAT-522
REQ-POS-522
REQ-SEC-209
REQ-SEC-615

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (no bypass by acknowledgement; weaker modes only as named capabilities granted and recorded; current authority), **reserved strings** (`sandbox.weaker-mode@1` and the principal-action values exactly; nothing invented), **one ledger identity**, **secrets**, **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-110 the local `TenantRef`, `PrincipalRef`, `PrincipalSession`, `ScopedPrincipalPort` and principal-method registry; SD-111 no presence verifier at C0, `human-interactive` unavailable with a typed refusal.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-057 (T23); SD-107, SD-108 (T30).
- **Anchors to re-confirm at build time:** L6:215, :407 and :646–668; S3:1461; S7:673; H2:568; X2:898; P5:725; L6 §3.3.
- **Open questions and gaps:**
  - OQ-07 #3 (answered): operator-layer settings are recorded through the existing admission records; mid-run changes are refused; nothing new is registered (gap MAP-MC G9's spellings follow the reserved values).
  - OQ-19 #3 (answered): REQ-PLAT-508's C0 reading is confirmed; ADR here (gap MAP-AUTH R13).
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): HOST-04l defines REQ-PLAT-502's LV-04 cell first written as unscorable (AC9); none stays undefined.
  - Gap MAP-MC R5 (settled by §3.4.1 INJ-04f and REQ-ARCH-1500): a typed refusal in both branches.
