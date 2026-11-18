# T80 — C0 extension trust rules

- **Sequence:** 81 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T15, T26
- **Run:** `implement-spec spec=docs/tickets/081_T80__c0-extension-trust-rules.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 940 changed lines excl. generated/fixtures

## Goal

Ship the C0 extension trust rules in the `instructions` part: digest identity for every extension kind C0 loads, the load-time tree-digest recheck, no install path from any run, `heniochos/admission@1` records with their append-only status history in the run store's authority stream, self-declared permissions recorded as requests, inert repository-supplied code-bearing resources, and the C0 `trust.*` events. Under Amendment 1 (A-13) the round-1 instructions loader is the C0 writer of the `trust.admission.*` facts, with `trust` (C1) kept as their semantic owner; this ticket writes that ADR and owns SD-142, which T81 and T82 consume.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-810](../2_canonical_spec.md#req-req-arch-810)
  - [§9.2](../2_canonical_spec.md#s9-2): [REQ-SEC-302](../2_canonical_spec.md#req-req-sec-302), [REQ-SEC-303](../2_canonical_spec.md#req-req-sec-303), [REQ-SEC-313](../2_canonical_spec.md#req-req-sec-313), [REQ-SEC-314](../2_canonical_spec.md#req-req-sec-314), [REQ-SEC-322](../2_canonical_spec.md#req-req-sec-322), [REQ-SEC-326](../2_canonical_spec.md#req-req-sec-326), [REQ-SEC-342](../2_canonical_spec.md#req-req-sec-342)
- **Spec sections:** [§9.2](../2_canonical_spec.md#s9-2) section text above its table (the `instructions` part and its C0 slice); [§8.3](../2_canonical_spec.md#s8-3), the Tiers paragraph as amended (the C0 writer of the admission facts); [§9.3](../2_canonical_spec.md#s9-3), the Tiers paragraph as amended (C0 refuses an HTTP MCP server); [§3.7](../2_canonical_spec.md#s3-7) "Extensions at C0" (admission is digest-only).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries E018 (A-13; operator answer OQ-08) and E019 with R38b and R38a (A-16, REQ-SEC-302's HTTP clause; operator answer OQ-14).
- **Leg amendment:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`, the LV-07 rows for INJ-07g, INJ-07m and HOST-07n (spec [§3.4.2](../2_canonical_spec.md#s3-4-2)).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S6:972, :973, :986, :993, :998, :1002, :1007 (`docs/design/S6_supply_chain_trust.md`)
  - X2:902 (`docs/design/X2_scenario_walks.md`)
- **Registry:** X1 `event-registry.csv` lines 406–412 (the `trust.*` entries; `semantic_owner` stays `trust`), adopted by reference (hand-off §4.8).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T11 (SD-037: the admission-subject and evaluator types, `admission@1`); T15 (SD-013: the install-execution policy and the refusal-only C0 install step); T22 (SD-051: placement and trust refusal codes); T26 (SD-052: compose C0 events and `compose.plan.bound`).

## In scope — deliverables

1. **Digest identity.** Tree digests for skills and plugins, installed tree digests for packages, and binary and package digests for stdio MCP servers; version ranges, `@latest`, tags, branches and paths treated as resolution inputs resolved to digests before verification. An HTTP MCP server is refused with a typed reason at C0 (A-16); registry integrity is C1. (REQ-SEC-302)
2. **Load-time recheck.** Each load of an admitted artifact recomputes the installed tree digest, with no exclusion list, before any byte runs or enters context; a mismatch refuses and records the load-refused event; C0 slice. (REQ-SEC-303)
3. **No install path.** No source type runs code to produce an extension, no model tool for installing is offered, a definition cannot install (T15's refusal-only step), and a run-written workspace file stays inert until a principal admits it. (REQ-SEC-313)
4. **Admission records (SD-142, A-13).** `heniochos/admission@1` records, content-addressed over the row's fields, with the append-only status history, written by the instructions loader into the run store's authority stream outside every compiled sandbox profile and repository; read by `tools-mcp` through T11's `contracts` types; a revoke is a configuration change recorded at the next admission. C0 store slice only. (REQ-SEC-314)
5. **Requests, not grants; inert repository resources.** Self-declared permissions recorded as requests or claims, never grants; repository-supplied code-bearing resources inert unless admitted at workspace or higher scope by digest, and when the set's digest changes, its new or changed members stay inert until a new decision. (REQ-SEC-322, REQ-SEC-326)
6. **The C0 `trust.*` events.** The C0 slice of the row's event kinds with audit retention and structural bodies only, the admission facts written by the instructions loader as §8.3 places them; `compose.plan.bound` lists the admission ids of in-process instances and component-host trust domains outside the plan digest (through T26). (REQ-SEC-342)
7. **Re-consent on a capability-changing update.** An extension update that changes its capability summary or provenance expectations requires full re-consent; the C0 slice only, since C0 admission is digest-only and has no age floor. (REQ-ARCH-810)
8. **Instructions kit cases** for 1–7, written so T81's `instructions` kit runs them. (REQ-SEC-302, REQ-SEC-303, REQ-SEC-313, REQ-SEC-314, REQ-SEC-322, REQ-SEC-326, REQ-SEC-342, REQ-ARCH-810)

## Out of scope

- Agent Skills (YAML constraints, disclosure, invocation provenance, the admitted skill directory) and the `instructions` kit and docs page: T81. The `tools-mcp` client, its admission reads and its HTTP refusal at the client: T82. The instruction manifest: T53.
- Provenance, feeds, registry signatures and the install-execution policy: T15. `assemble` and `compose.plan.bound`: T26.
- Later slices: registry integrity and the HTTP MCP server clause (REQ-SEC-302, C1, A-16); the C1 trust store, admission flow and admission events (REQ-SEC-303, -314, -326, -342 C1 slices); `trust` as a part (C1); the age-floor and provenance-waiver clauses of REQ-ARCH-810 (C1 extension admission, §3.7) (hand-off §5.1).
- The live closures: LV-07 (T117, 1b, at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — A skill, a package and a stdio MCP server fixture each resolve to the digest kind the row names; a range, `@latest`, tag, branch or path input is resolved to a digest before verification and is never itself the identity; an HTTP MCP server configuration is refused with a typed reason and nothing from it loads (A-16). (REQ-SEC-302) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A one-byte change to an admitted skill's tree (including a file an exclusion list would have skipped) is refused at load before any byte runs or enters context, and the load-refused event with its `digest_mismatch` reason is recorded; an unchanged tree loads and records the load-verified event. (REQ-SEC-303) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The offered tool set holds no install tool; a definition declaring an install step is refused through T15's refusal-only path and never executed; a skill directory and an MCP configuration written by a run stay inert at the next admission until a principal admits them. (REQ-SEC-313) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Admission records validate against `heniochos/admission@1`, are content-addressed (one changed field changes the address), and carry an append-only status history through `active`, `superseded`, `revoked` and `quarantined` (a rewrite attempt is refused); they are written by the instructions loader into the run store's authority stream, a store-location test shows them outside every compiled sandbox profile and repository, and a revoke appears as a configuration change at the next admission. (REQ-SEC-314) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — An extension's `allowed-tools`, manifest permissions, MCP annotations and catalog description are recorded as requests or claims and grant nothing (the authority decision is unchanged by them); a repository-supplied MCP configuration, hook or skill with a script stays inert without a workspace-or-higher admission by digest, and after the set's digest changes its new or changed members stay inert until a new decision. (REQ-SEC-322, REQ-SEC-326) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The C0 `trust.*` kinds are emitted with structural bodies only (a byte scan finds no captured content) and audit retention, exactly as registered; the admission facts are written by the instructions loader; `compose.plan.bound` lists the admission ids and trust domains, and the plan digest is unchanged when only they change. (REQ-SEC-342) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — An update whose capability summary or provenance expectations change is refused until full re-consent is recorded; an update with both unchanged needs none. (REQ-ARCH-810) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-302, -314, -322 and -342 and REQ-SEC-303 (CELL-07d) on LV-07 (T117, 1b, at GATE-LIVE-1); REQ-SEC-313 on LV-07 under its Amendment 1 conditions INJ-07m and HOST-07n (T117, 1b); REQ-SEC-326 on LV-07 under its Amendment 1 condition INJ-07g (T117, 1b). REQ-ARCH-810 is not listed: LV-07's CELL-07e (T117, 1b) is partial evidence for it only, and the row is decided at round-1 exit (AC9). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — REQ-ARCH-810's floor and waiver clauses are not definable at C0 (spec §3.4.2, decision (d)): the row is recorded as unscorable on LV-07 beyond CELL-07e, decided at round-1 exit by a per-leg REQ-SCOPE-316 waiver or a hold, and never reported passed. *(deterministic · layer: engineered)*
- [ ] AC10 — ADR: Amendment 1 item A-13, the instructions loader as the C0 writer of `trust.admission.proposed`, `.recorded` and `.status` with `trust` as semantic owner, admissions in the run store's authority stream, the `contracts` read seam and revoke-as-configuration; and SD-142 (`admission@1` use, the tree-digest computation and the C0 `trust.*` emission), listing which kinds C0 writes from REQ-SEC-342's C0 slice and §8.3 as amended. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-810
REQ-SEC-302
REQ-SEC-303
REQ-SEC-313
REQ-SEC-314
REQ-SEC-322
REQ-SEC-326
REQ-SEC-342

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (fail-closed refusal; current authority, never self-declared permissions), **one ledger identity** (admissions are records in one stream of the run store), **live-first acceptance**, **reserved strings** (the `trust.*` spellings and `heniochos/admission@1` exactly as registered; no sibling), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-142 admission@1, tree-digest computation, C0 trust.* emission (subject to OQ-08).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-037 (T11); SD-013 (T15); SD-015 (T16); SD-051 (T22); SD-052 (T26).
- **ADR owned:** A-13 (`a1-amendment-record.md` E018): a writer placement (AC10), recorded with SD-142.
- **Anchors to re-confirm at build time:** S6:972, :973, :986, :993, :998, :1002, :1007, X2:902 (the row anchors); X1 `event-registry.csv` lines 406–412.
- **Kit:** this ticket adds cases to the `instructions` kit; the kit and docs page are T81's.
- **Open questions and gaps:**
  - OQ-08 (answered; A-13) settles gap MAP-HAR G-TRUST (class 3): the loader writes the admission facts at C0 (AC4, AC6, AC10).
  - OQ-14 (answered; A-16) settles gap MAP-HAR G-MCP-HTTP (class 3) for REQ-SEC-302: C0 refuses an HTTP MCP server (AC1).
  - OQ-02 (answered Mixed; A-07): INJ-07g, INJ-07m and HOST-07n define REQ-SEC-326's and -313's LV-07 conditions (AC8). REQ-ARCH-810 stays undefined beyond CELL-07e and is decided at exit (AC9).
  - REQ-SEC-342's part-table cell reads "later: C1 admission events" while §8.3 as amended has the loader write the three admission facts at C0. The ADR records the split from both texts (AC10); no event kind is added or invented.
