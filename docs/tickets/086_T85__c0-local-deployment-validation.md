# T85 — C0 local deployment validation

- **Sequence:** 86 of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T19
- **Run:** `implement-spec spec=docs/tickets/086_T85__c0-local-deployment-validation.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 650 changed lines excl. generated/fixtures

## Goal

Create the kernel-free C0 `deployment` package that Amendment 1 adds (A-12) and implement in it the L5-A `DeploymentProfile` and `DeploymentSupervisor` for the local topology (embedded SDK and local CLI): `validate`, `start`, `drain` and `status` over injected ports, the start order custody → store → engine, fail-closed custody loss and an exposed degraded state, C0 readiness limits of run and maintenance only, the home and data-root default layout (SD-017), an S0–S2 kit, the docs page and the topology-transcript template. `sdk` (T94) and the reference agent (T95) consume it. This ticket writes the A-12 ADR.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-300](../2_canonical_spec.md#req-req-plat-300), [REQ-PLAT-310](../2_canonical_spec.md#req-req-plat-310), [REQ-PLAT-323](../2_canonical_spec.md#req-req-plat-323), [REQ-PLAT-324](../2_canonical_spec.md#req-req-plat-324), [REQ-PLAT-325](../2_canonical_spec.md#req-req-plat-325)
- **Spec sections:** [§13.4](../2_canonical_spec.md#s13-4) section text above its table (topologies, and the C0 home of deployment validation that Amendment 1 adds); [§2.2](../2_canonical_spec.md#s2-2), the paragraph after the 40-part table as amended (the `deployment` package); [§2.4](../2_canonical_spec.md#s2-4) (AdoptionGraph invariants; the re-check note Amendment 1 appends); [§13.6](../2_canonical_spec.md#s13-6), the census paragraph as amended; [§3.6](../2_canonical_spec.md#s3-6) (the release group).
- **Artifacts:** `docs/2_canonical_spec_artifacts/package-graph.csv` (SHA256 `2213cb9f…474b`), the `deployment` row and the `sdk` row's new edge; `docs/2_canonical_spec_artifacts/a1-census-supplement.csv` (the `deployment` package row and the re-homed `server::deployment` facet); `a1-graph-check.txt` (acyclic and tier-monotone re-check).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries E004, E005, E006, E020, E021, R34b, R34a, P01, P02 and N02 (A-12; operator answer OQ-05 and the Amendment 1 name confirmation, "Confirm both (Recommended)"), and its section "Artifacts the amendment list names that are not edited, and why", item A-12.
- **Leg amendment:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`, the LV-05 row for HOST-05h (spec [§3.4.2](../2_canonical_spec.md#s3-4-2)).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L5:478, :488, :501, :502, :503 (`docs/design/L5_deployment_topologies.md`)
- **Design-note anchors for the seam** (re-confirm at build time): L5:120 (Part L5-A), L5 §3.2 (`validate` over injected ports, no kernel import), L5 §5.1 (the home and data-root table), L5:260 (Part L5-C, custody and admission state).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T19 (SD-048: `StandaloneKit` and the stage runner); T1 (SD-001: the package template); T2 (SD-146 to SD-148: errors, `Refusal` and the factory convention).

## In scope — deliverables

1. **The `deployment` package (A-12).** `<scope>/deployment` as a `standalone` core package with `contracts` as its only dependency and no side effect on import, matching its `package-graph.csv` row; T8's graph gate re-run with the new row and `sdk`'s new edge (acyclic, tier-monotone, no kernel import). (REQ-PLAT-325)
2. **`DeploymentProfile` and `DeploymentSupervisor` (SD-017).** `validate`, `start`, `drain` and `status` over injected ports for the local topology; the home and data-root default layout from the L5 §5.1 table; a team-server, cloud-template or hosted profile refused with a typed reason at C0. (REQ-PLAT-300, REQ-PLAT-325)
3. **Readiness, start order and custody.** Readiness validates every required role and the run and maintenance limits only (the upload and client-queue limits are C1); custody readiness precedes store and engine admission; custody loss fails closed with no fallback to plaintext server-secret files or stale token verification; degraded state exposed through `status`, never by silently weakening a profile. (REQ-PLAT-310, REQ-PLAT-323)
4. **Kit, docs page and transcript template.** The `deployment` kit, S0–S2 on T19's runner (S2: bare-loop adoption with no reference agent or kernel); the docs page; and the topology-transcript template (installation, fault, recovery, erasure and restore, with unverified cells disclosed) that the release gate fills. (REQ-PLAT-325, REQ-PLAT-324)

## Out of scope

- The real custody process (the custody+broker sidecar entry point, SD-182) and the default compositions that wire this supervisor: T94; the reference agent's install summary and flows: T95. The keystore custody module: T32; the egress broker module: T59.
- Storage mobility, operations and snapshot distribution seams beyond deployment validation (REQ-PLAT-325's C1 slices); the C1 team server and its listener, uploads and client queues (REQ-PLAT-300, -310 and -323 C1 slices); restore (REQ-PLAT-328) (hand-off §5.1).
- Filling the topology transcripts and publishing them: the first operator-approved release gate (REQ-ARCH-1210).
- The live closures: LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1); LV-05 (T104; T121); LV-11 at GATE-LIVE-1 (T121).

## Acceptance criteria

- [ ] AC1 — The package's manifest lists `contracts` as its only dependency; importing it has no side effect (a test imports it with a throwing clock, filesystem and environment); T8's graph gate passes with the `deployment` row and `sdk`'s edge, and a mutant that adds a kernel import to `deployment` fails it. (REQ-PLAT-325) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `validate` accepts the local profile over fake ports and returns typed issues with paths for a missing role, an unset run or maintenance limit and an unsupported target; a team-server, cloud or hosted profile is refused with a typed reason; the default home and data-root paths match the L5 §5.1 table on macOS. (REQ-PLAT-300, REQ-PLAT-323, REQ-PLAT-325) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `start` with fake custody, store and engine ports calls them in the order custody, store, engine and admits no engine while custody is not ready; after custody loss the next brokered call through the fake fails closed, no plaintext secret file is opened (a filesystem census of the run) and a stale token is refused; `status` reports `degraded` with its reason and the profile's limits are unchanged. `drain` stops admission and reports completion. (REQ-PLAT-310, REQ-PLAT-323) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The `deployment` kit passes S0–S2 on T19's runner, S2 driving the supervisor from a hand-rolled loop installed from a packed tarball with no reference-agent or kernel import; the docs page's snippets run against the kit's fixtures. (REQ-PLAT-325) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The topology-transcript template exists with its five sections and an unverified-cells list; it is reported `release-gate` and closes at the first operator-approved release gate, never at round-1 exit. (REQ-PLAT-324) *(agentic · layer: engineered)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-PLAT-300 and -323 on LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1); REQ-PLAT-310 on LV-05 under its Amendment 1 condition HOST-05h, with the loss branch bound to LV-05's broker-kill injection (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1); the CI row REQ-PLAT-325 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — ADR: Amendment 1 item A-12 and SD-017. It records the `deployment` package (part label `platform`, standalone, `contracts` only, `sdk` imports it; operator confirmation of the name), why `server` cannot host it (C1, and an `sdk` ↔ `server` cycle), the re-homed `server::deployment` census facet, the C0 limits (run and maintenance only), the supervisor contract and the home and data-root layout. It also records the acceptance review's qualification (d): the row's `layer` cell reads "Platform", a value outside §2.1's nine planes and layers, which breaks no invariant or check. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-PLAT-300
REQ-PLAT-310
REQ-PLAT-323
REQ-PLAT-324
REQ-PLAT-325

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the normative graph with its new row; factories `createX(config, deps)`; no import side effects), **enforced safety by default** (custody loss fails closed), **secrets** (no plaintext secret file), **live-first acceptance** (the release row reported `release-gate`), **out of scope** (no hosted SaaS; no publication), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-017 C0 DeploymentSupervisor contract and home/data-root layout (subject to OQ-05).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-048 (T19).
- **ADR owned:** A-12 (`a1-amendment-record.md` E004–E006, E020, E021, R34b, R34a, P01, P02, N02): a package-graph decision (AC7), recorded with SD-017 and the review's qualification (d).
- **Anchors to re-confirm at build time:** L5:478, :488, :501, :502, :503 (the row anchors); L5:120, L5 §3.2, L5 §5.1, L5:260.
- **Kit:** the `deployment` kit (S0–S2) and its docs page are this ticket's (MAP-PLAT PLAT-6).
- **Open questions and gaps:**
  - OQ-05 (answered; A-12) settles gaps MAP-PLAT G1, G13 and K2 (class 3): the new package row, and the C0 limits of run and maintenance only (AC1–AC3, AC7).
  - OQ-02 (answered Mixed; A-07): HOST-05h defines REQ-PLAT-310's LV-05 host cell (AC6); its listener clause is the C1 serving daemon.
  - The seam diagram in §2.2 does not draw `deployment` (also noted by the acceptance review); the ADR notes it and changes no spec text.

> Amended 2026-11-27: split at the core and kit seam by the coordinator's ruling 1 for T85 of 2026-11-27 on this ticket's plan check, which sized it at about 1,560 changed lines raw, about 2,500 with its 60% margin, against its 650-line budget read at 1.75 times (about 1,140). Both are gitignored work files, cited by name and SHA256: `2026-11-27-T85-ruling-1.txt` (`99999a33b3120facddea2b8dd8620160ddc84267d27d4441d1316e8f1a940b8f`) and `T85-plan-check.md` (`1849cd8de71f7e9d4072f87b44417943169746db0a93c3bf50ff4f128c2780d6`). The run-time insert T85a, at chain row 86a of `00_MANIFEST.md` (`086a_T85a__deployment-kit-docs-and-transcript-template.md`; see that manifest's `## Plan extensions` line of 2026-11-27T04:54:58Z), takes from this contract: deliverable 4, the `deployment` kit (S0–S2, with `construct` for S2's plain-library check; S0–S4 in T85a, by its ruling 0), its adopter, the packed-tarball S2 loop, the docs page with its test and the topology-transcript template (REQ-PLAT-325's kit part and REQ-PLAT-324); AC4 and AC5, with REQ-PLAT-324 reported `release-gate`; and AC6's row for REQ-PLAT-325 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1). The indexed example the plan check proposed (`examples/platform/local.ts` and the `platform` row of `examples/index.csv`) is T85a's too, and this ticket writes none. Where the Goal, § Cross-cutting invariants, § Out of scope and Notes name this ticket as the source of the `deployment` kit, its docs page, the topology-transcript template, REQ-PLAT-324's `release-gate` report or REQ-PLAT-325's LV-11 closure (the Goal's "an S0–S2 kit, the docs page and the topology-transcript template"; the release row under **live-first acceptance**; § Out of scope's LV-11 at GATE-LIVE-1; Notes' Kit line), read T85a. REQ-PLAT-324 goes with AC5: T85a stamps it whole, and this ticket does not, although its `## Requirement IDs` section still lists it. REQ-PLAT-325 is stamped as a part by both: T85a's part is the kit, and this ticket's is the package, the graph row and the supervisor, each naming the part the other holds (ruling 1, seam item 3). The generated index keeps both ids at this ticket. This ticket keeps deliverables 1 to 3, AC1 to AC3, AC6's rows for REQ-PLAT-300 and -323 on LV-01 and REQ-PLAT-310 on LV-05, AC7 and the universal phase-gate AC, and stamps REQ-PLAT-300, REQ-PLAT-310 and REQ-PLAT-323 whole. By the ruling's seam, this ticket writes its fake ports (custody, store, engine, clock and filesystem) as kit-ready test modules (exported, importing `@heniochos/deployment` by name, never `../src`, and reading no files at run time), names them and their exports in its ADR, and writes no `test/kit.ts`; ADR-279 names them as `test/fakes.ts` and `test/fixtures/profiles.fixture.ts`. The size budget stays 650.
