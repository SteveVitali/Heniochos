# T15 — Provenance, feeds and install-execution policy

- **Sequence:** 16 of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T14
- **Run:** `implement-spec spec=docs/tickets/016_T15__provenance-feeds-and-install-execution-policy.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures

## Goal

Extend T14's dependency admission in the private build tooling with the supply-chain checks that come after admission: fixed provenance expectations with reviewed absence waivers, registry signatures, the malware and vulnerability feeds, the evidence states that block a release, and package-manager isolation. It also owns the install-execution policy, at Amendment 1's refusal-only C0 slice: lifecycle execution stays off, no Heniochos package ships an install hook, and a closure package requiring a build or native step gets the `trust/install_script` refusal; at C0 no install step is executed. The CI rows register as LV-11 checks. The three release-group policy rows are built at engineered and close at the first operator-approved release gate.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§13.2](../2_canonical_spec.md#s13-2): [REQ-DX-513](../2_canonical_spec.md#req-req-dx-513), [REQ-PLAT-209](../2_canonical_spec.md#req-req-plat-209), [REQ-PLAT-211](../2_canonical_spec.md#req-req-plat-211), [REQ-PLAT-212](../2_canonical_spec.md#req-req-plat-212), [REQ-PLAT-213](../2_canonical_spec.md#req-req-plat-213), [REQ-PLAT-214](../2_canonical_spec.md#req-req-plat-214), [REQ-PLAT-215](../2_canonical_spec.md#req-req-plat-215), [REQ-PLAT-216](../2_canonical_spec.md#req-req-plat-216), [REQ-PLAT-220](../2_canonical_spec.md#req-req-plat-220), [REQ-SEC-308](../2_canonical_spec.md#req-req-sec-308)
- **Spec sections:** [§13.2](../2_canonical_spec.md#s13-2) section text above its table; [§3.6](../2_canonical_spec.md#s3-6) the Release item (how a release-group row closes).
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R02b/R02a (REQ-DX-513) and R03b/R03a (REQ-SEC-308), item A-03 (OQ-15 item 2): the C0 slice is refusal-only.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L3:481, :483, :484, :485, :486, :487, :488, :492 (`docs/design/L3_dependency_policy.md`)
  - U5:674 (`docs/design/U5_distribution.md`)
  - S6:981 (`docs/design/S6_supply_chain_trust.md`)
  - L3 §4 Part B admission, pinning and updates (L3:234–303) and §5 Part C CI evaluation, inventory and release identity (L3:304–371)
- **Hand-off:** `docs/decomposition-prompt.md` [§7.7](../decomposition-prompt.md#standing-limits) (installs only under the floor; no network outside LV-11).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001; SD-002 the LV-11 check registry and check-result record; SD-004; SD-174 lifecycle scripts disabled in the workspace configuration); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T8 (SD-045 the graph rules that define the closure); T14 (SD-010 admission and evidence schemas, SD-011 the collectors and offline evaluator wrapper, SD-012 the floor-exception and provenance-absence records).

## In scope — deliverables

1. **Provenance expectations and waivers.** Expected provenance fixed per direct dependency and verified at admission and update; a reviewed absence waiver bound to one exact artifact, recorded with T14's provenance-absence record (SD-012); a downgrade needing a recorded human re-consent. (REQ-PLAT-211)
2. **Signatures and feeds.** Registry signature verification where the policy requires it; the malware feed rejecting a flagged artifact; release gating on fresh feeds with a scoped vulnerability review; one public feed chosen under the release-age floor with no account (gap MAP-PLAT K7). Tests use recorded fixtures; live reads happen only in LV-11. (REQ-PLAT-212)
3. **Release-blocking evidence.** CI consent, stale required evidence and an unknown critical evidence-bundle schema each produce a release-blocking outcome through T14's evaluator wrapper (SD-011). (REQ-PLAT-220)
4. **Install-execution policy (SD-013), C0 slice refusal-only.** Lifecycle execution off by default on top of T1's workspace setting (SD-174); no published Heniochos package carries an install hook; a package in an extension's closure that needs a build or native step refused with `trust/install_script`; at C0 every install step refused with a typed reason and never executed, the admitted sandboxed-exec step being the later slice (Amendment 1, A-03). (REQ-PLAT-213, REQ-DX-513, REQ-SEC-308)
5. **Package-manager isolation.** The package-manager configuration isolated from user and global configuration; unreviewed hooks, configuration dependencies and build caches rejected. (REQ-PLAT-214)
6. **Release-group policy rules, engineered.** The pnpm-only rule for Heniochos-managed extension installs; the update cadence and its immediate re-review triggers as policy data; rollback limited to retained, unrevoked artifacts that pass current policy, never lowering the floor or changing the source. (REQ-PLAT-209, REQ-PLAT-215, REQ-PLAT-216)
7. **LV-11 registration.** Each CI row's check registered in T1's LV-11 registry (SD-002), emitting the location-only check-result record over the composed build's artifacts. (REQ-PLAT-211, REQ-PLAT-212, REQ-PLAT-213, REQ-PLAT-214, REQ-PLAT-220, REQ-DX-513, REQ-SEC-308)

## Out of scope

- Dependency admission, the release-age floor and its Q-47 exception, the closure collectors and the offline evaluator wrapper: T14. The workspace lifecycle setting and the LV-11 entry point: T1.
- Licence classification, notices and governance artifacts: T16. Release collection and the release manifest: T112 (1b). Tested trains: T111 (1b).
- Applying the install policy where C0 loads an extension: T80 (C0 extension trust rules) and T82 (`tools-mcp`); the Linux helper's build: T108 (1b). Each consumes SD-013.
- Later slices: admitting and executing a bounded sandboxed build or install step (the C1 slices of REQ-DX-513 and REQ-SEC-308); the product `trust` part (round 2).
- Any network fetch in a test. The live closures: LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — Provenance: a direct-dependency fixture matching its fixed expectation is admitted; one with provenance absent and no waiver is refused; a waiver admits only the exact artifact it names, and the same waiver offered for another digest is refused; a provenance downgrade is refused until a recorded re-consent exists. (REQ-PLAT-211) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Feeds and signatures, over recorded fixtures with the network denied to the test process: a missing or invalid registry signature where required is refused; a malware-flagged artifact is rejected; a feed snapshot older than its bound blocks the release; the vulnerability review is scoped to the closure it names. The ADR names the chosen public feed and its floor status. (REQ-PLAT-212) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Each of CI consent, stale required evidence and an unknown critical bundle schema yields a release-blocking outcome, never a warning or a pass. (REQ-PLAT-220) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Install execution: a fixture dependency with a lifecycle script installs without running it (a sentinel file is never written); a closure package requiring a build or native step gets the `trust/install_script` refusal, spelled exactly as reserved; a static check over every Heniochos package manifest finds no install hook. (REQ-PLAT-213, REQ-SEC-308, REQ-DX-513) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Amendment 1 (A-03) C0 slice: every install step, including one presented as admitted with exact inputs and outputs, is refused with a typed reason and never executed (the sentinel is never written and no process is spawned); the PR states that admitting and running the sandboxed step is REQ-DX-513's and REQ-SEC-308's later slice and is not built here. (REQ-DX-513, REQ-SEC-308) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Package-manager isolation: an unreviewed hook, a configuration dependency and a build cache are each rejected with a typed finding; user or global package-manager configuration does not change the workspace result. (REQ-PLAT-214) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Release-group rows, engineered: the pnpm-only rule refuses another installer for a Heniochos-managed extension install; the cadence and re-review triggers exist as policy data with a test per trigger; rollback to a revoked, unretained or policy-failing artifact is refused and never lowers the floor. Each is reported `release-gate` and closes at the first operator-approved release gate (REQ-ARCH-1502 (3)), never at round-1 exit. (REQ-PLAT-209, REQ-PLAT-215, REQ-PLAT-216) *(deterministic · layer: engineered)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-513 and REQ-SEC-308 (spine) and REQ-PLAT-211, -212, -213, -214 and -220 on LV-11 over the composed build's artifacts (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1); this ticket registers each check and its mutant in T1's registry. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADRs: SD-013 (the install-execution policy and its refusal-only C0 slice), and the public-feed choice (gap MAP-PLAT K7). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-513
REQ-PLAT-209
REQ-PLAT-211
REQ-PLAT-212
REQ-PLAT-213
REQ-PLAT-214
REQ-PLAT-215
REQ-PLAT-216
REQ-PLAT-220
REQ-SEC-308

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (build tooling stays private, outside the product graph and census), **enforced safety by default** (fail closed: an install step is refused, never run), **secrets**, **reserved strings** (`trust/install_script` exactly), **live-first acceptance**, **out of scope** (no publication), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-013 Install-execution policy: separately admitted steps, `trust/install_script`, the refusal-only C0 install step (OQ-15 #2). Consumers: T80, T82, T108.
- **Shared decisions consumed:** SD-001, SD-002, SD-004, SD-174 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-045 (T8); SD-010, SD-011, SD-012 (T14).
- **Anchors to re-confirm at build time:** L3:481–492 (the row anchors); U5:674; S6:981; L3 Parts B and C.
- **Open questions and gaps:**
  - Gap MAP-PLAT G10 (class 3): answered by OQ-15 item 2 and written as Amendment 1 item A-03 (R02, R03). AC5 implements the refusal-only slice; nothing is withheld.
  - Gap MAP-PLAT K7 (class 2): the public feed, chosen here with an ADR; reads only in LV-11, recorded fixtures in tests.
  - Release-group rows REQ-PLAT-209, -215 and -216 are reported `release-gate` (AC7), not live-verified in round 1.
