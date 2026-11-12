# T16 — Licences, notices and governance artifacts

- **Sequence:** 17 of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T14
- **Run:** `implement-spec spec=docs/tickets/017_T16__licences-notices-and-governance-artifacts.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures

## Goal

Build licence admission and the project's own licence and governance artifacts. Licence classification reads the shipped artifact's licence files, records SPDX branch choices and blocks unknown or contradictory terms; notices are bound to each packed artifact and verified after extraction; copied OSI source is tracked in a ledger. The repository gets its Apache-2.0 LICENSE and NOTICE and a one-licence-per-package manifest convention that every later package follows. The governance, security-contact, private-evidence and standards-alignment artifacts are built at engineered and close at the first operator-approved release gate. Under Amendment 1 (A-05), REQ-PLAT-601 joins that release group: DCO sign-off is deferred to the release gate (HUMAN-H16), and this ticket writes the ADR for that governance decision.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-100](../2_canonical_spec.md#req-req-pos-100), [REQ-POS-101](../2_canonical_spec.md#req-req-pos-101)
  - [§13.2](../2_canonical_spec.md#s13-2): [REQ-PLAT-200](../2_canonical_spec.md#req-req-plat-200), [REQ-PLAT-201](../2_canonical_spec.md#req-req-plat-201), [REQ-PLAT-202](../2_canonical_spec.md#req-req-plat-202), [REQ-PLAT-203](../2_canonical_spec.md#req-req-plat-203), [REQ-PLAT-204](../2_canonical_spec.md#req-req-plat-204)
  - [§13.3](../2_canonical_spec.md#s13-3): [REQ-PLAT-600](../2_canonical_spec.md#req-req-plat-600), [REQ-PLAT-601](../2_canonical_spec.md#req-req-plat-601), [REQ-PLAT-602](../2_canonical_spec.md#req-req-plat-602), [REQ-PLAT-603](../2_canonical_spec.md#req-req-plat-603), [REQ-PLAT-604](../2_canonical_spec.md#req-req-plat-604), [REQ-PLAT-624](../2_canonical_spec.md#req-req-plat-624)
  - [§15.2](../2_canonical_spec.md#s15-2): [REQ-ARCH-1110](../2_canonical_spec.md#req-req-arch-1110)
- **Spec sections:** [§13.3](../2_canonical_spec.md#s13-3) section text above its table; [§13.2](../2_canonical_spec.md#s13-2) section text above its table; [§3.6](../2_canonical_spec.md#s3-6) the Release item (the release group, 22 rows after Amendment 1).
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R05b/R05a (REQ-PLAT-601) and E012–E014 (the release group), item A-05 (OQ-17), whose ADR this ticket owns.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L3:472, :473, :474, :475, :476 (`docs/design/L3_dependency_policy.md`)
  - L4:436, :437, :438, :439, :440, :460 (`docs/research/L4_licence_governance_naming.md`)
  - X5:1212 (`docs/research/X5_risks_landscape_delta.md`)
  - P1:637, :638 (`docs/research/P1_mastra_voltagent.md`)
  - L3 §3 Part A licence classification and distribution scope (L3:172–233); L4 Parts A–C (L4:147, :191, :236)
- **Hand-off:** `docs/decomposition-prompt.md` [§4.5](../decomposition-prompt.md#inv-confidentiality) (published text uses only the neutral phrase, Q-61); [§4.9](../decomposition-prompt.md#settled-wording) (REQ-PLAT-600's licence is settled by Q-68); [§7.5](../decomposition-prompt.md#release-gate) (the release-gate HUMAN rows).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, `§ Human prerequisites` (HUMAN-H8, -H9, -H16).
- **Earlier tickets:** T1 (SD-001, SD-002, SD-004; SD-006 the pack-all and isolated install harness, for after-extraction checks); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T8 (SD-045); T14 (SD-010 the admission and evidence schemas, SD-011 the evaluator wrapper).

## In scope — deliverables

1. **Licence classification (SD-014).** `LicenceSubject` and `LicenceDecision` records; classification from the published artifact's own licence files and the exact distributed file set and scope, never a forge-reported identifier or badge, with any disagreement recorded; automatic admission only for the reviewed permissive set, other OSI terms routed to scoped review; SPDX branch choices recorded and combined obligations met; unknown or contradictory terms blocking automatic admission. (REQ-ARCH-1110, REQ-PLAT-200, REQ-PLAT-201, REQ-PLAT-202)
2. **Notices and the copied-source ledger (SD-014).** Notices, attribution and any source or relink materials bound to each shipped artifact and verified after extraction from the packed tarball; copied OSI source tracked by upstream commit and path, grant, notices, modifications and destination. (REQ-PLAT-203, REQ-PLAT-204)
3. **Project licence and the manifest convention (SD-015).** Root Apache-2.0 LICENSE and NOTICE; the package `license` field convention every later package follows (one licence per published package, no directory-scoped dual licensing); third-party grants preserved and no implied trademark licence; no copied or derived non-OSI incumbent code, with interop through documented wire formats only. (REQ-PLAT-600, REQ-POS-101, REQ-POS-100)
4. **Contribution intake with DCO deferred (SD-016; Amendment 1, A-05).** The contribution-intake terms written as a governance artifact, with DCO 1.1 sign-off not enforced on the chain's history in round 1 and carried to the first public release gate as HUMAN-H16. (REQ-PLAT-601)
5. **Release-group governance artifacts, engineered.** The maintainer roster and decision process; the security-contact and disclosure artifact, with no contact claimed until HUMAN-H9 (OBS-L4-003) is done; the private security-evidence handling rule; the standards-alignment record with no affiliation claim. (REQ-PLAT-602, REQ-PLAT-603, REQ-PLAT-604, REQ-PLAT-624)
6. **LV-11 registration.** Each CI row's check and its mutant registered in T1's registry (SD-002) over the composed build's packed artifacts. (REQ-ARCH-1110, REQ-PLAT-200, REQ-PLAT-201, REQ-PLAT-202, REQ-PLAT-203, REQ-PLAT-204, REQ-PLAT-600, REQ-POS-100, REQ-POS-101)

## Out of scope

- Dependency admission and the release-age floor: T14. Provenance, feeds and install-execution policy: T15. The pack harness and the LV-11 entry point: T1.
- Release collection, the release manifest and per-target SPDX documents: T112 (1b), which consumes SD-014 and SD-016. Tested trains: T111 (1b). Docs tooling: T113 (1b).
- The operator's release-gate work: HUMAN-H16 (DCO), HUMAN-H9 (security staffing and the private route), HUMAN-H8 (trademark review of the name), HUMAN-H12 (signing custody).
- The encryption mechanism for captured content: T33 (content store) and T32 (keystore custody); REQ-PLAT-604 here is the governance rule only.
- Publication of any kind (hand-off §4.10). The live closures: LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — Classification fixtures: a package whose licence file disagrees with its forge-reported identifier is classified from the file and the disagreement recorded; a badge-only package is not admitted; each reviewed permissive licence is admitted automatically; another OSI licence goes to scoped review and is not banned; an SPDX `OR` expression records its branch choice; unknown or contradictory terms block automatic admission. (REQ-ARCH-1110, REQ-PLAT-200, REQ-PLAT-201, REQ-PLAT-202) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Notices: each tarball from T1's pack harness carries the notices bound to it, verified after extraction; removing one fails the check. A fixture file copied from OSI source with no ledger entry fails; a complete entry passes. (REQ-PLAT-203, REQ-PLAT-204) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Project licence: the root LICENSE is the Apache-2.0 text and NOTICE exists; every package manifest declares exactly one licence, and a fixture with directory-scoped dual licensing fails; the copied-source ledger and a path check find no file from the non-OSI incumbent locations REQ-POS-100 names. REQ-PLAT-600's licence follows Q-68 (Apache-2.0 final) per the settled-wording table; the spec is not edited. (REQ-PLAT-600, REQ-POS-100, REQ-POS-101) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Confidentiality of published text: LICENSE, NOTICE, package metadata and every governance artifact use only the neutral phrase of hand-off §4.5 (Q-61) and name no prior project; the build's confidentiality sweep (T4) passes over them. (REQ-PLAT-600, REQ-PLAT-602) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — REQ-PLAT-601 under Amendment 1 (A-05): the contribution-intake artifact states the DCO 1.1, inbound-terms and third-party-provenance rules and that DCO sign-off is deferred to the first public release gate (HUMAN-H16); no check enforces DCO on chain commits. The row is reported `release-gate`, closes at the first operator-approved release gate (REQ-ARCH-1502 (3)) and never blocks round-1 exit. (REQ-PLAT-601) *(deterministic · layer: engineered)*
- [ ] AC6 — Release-group artifacts exist and are reviewable: the roster and decision process grant no runtime authority; the security-contact artifact claims no contact or exercised route until HUMAN-H9 is done; the private-evidence rule points at the content-store and keystore mechanisms; the standards-alignment record makes no affiliation claim. Each is reported `release-gate` and closes at the first operator-approved release gate. (REQ-PLAT-602, REQ-PLAT-603, REQ-PLAT-604, REQ-PLAT-624) *(deterministic · layer: engineered)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-1110, REQ-PLAT-200, -201, -202, -203 and -204 (REQ-PLAT-203 a spine row), REQ-POS-100 and -101 on LV-11 over the composed build's artifacts (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-PLAT-600 on LV-11 at GATE-LIVE-1 only (T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — ADRs: SD-014, SD-015 and SD-016; and Amendment 1's A-05 governance ADR (deferring DCO to the release gate and re-homing REQ-PLAT-601 to the release group), which may be one record with SD-016's. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1110
REQ-PLAT-200
REQ-PLAT-201
REQ-PLAT-202
REQ-PLAT-203
REQ-PLAT-204
REQ-PLAT-600
REQ-PLAT-601
REQ-PLAT-602
REQ-PLAT-603
REQ-PLAT-604
REQ-PLAT-624
REQ-POS-100
REQ-POS-101

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **confidentiality** (the neutral phrase only in published text), **library of parts** (one licence per published package; build tooling private), **live-first acceptance** (release-group rows reported `release-gate`, never passed), **out of scope** (no publication), **precedence and the settled-wording table** (Q-68 for REQ-PLAT-600); and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-014 `LicenceSubject` and `LicenceDecision` records, notice binding, copied-source ledger (consumers T45, T82, T112); SD-015 Apache-2.0 LICENSE and NOTICE, package license field convention (consumers T17 to T121); SD-016 DCO sign-off deferred to the release gate (OQ-17; HUMAN-H16; consumer T112).
- **Amendment 1 ADR owned:** A-05 (OQ-17), "Yes: deferring DCO is a governance decision. The ADR lands in T16" (record entries E001, E002; R05).
- **Shared decisions consumed:** SD-001, SD-002, SD-004, SD-006 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-045 (T8); SD-010, SD-011 (T14).
- **Anchors to re-confirm at build time:** L3:472–476; L4:436–440 and :460; X5:1212; P1:637–638; L3 Part A; L4 Parts A–C.
- **Open questions and gaps:**
  - Gap MAP-PLAT G8 (class 3): answered by OQ-17 and written as Amendment 1 item A-05 (R05). AC5 builds REQ-PLAT-601 to its release-group text; nothing is withheld.
  - Gap MAP-PLAT K6 (class 2): ordering only; T14–T16 land before the first satellite tickets (T27, T45).
  - A-AC co-location: REQ-POS-100 and REQ-POS-101 ride the §13.3 licence rows (REQ-POS-101 has no single C0 twin; plan.md A-AC record).
