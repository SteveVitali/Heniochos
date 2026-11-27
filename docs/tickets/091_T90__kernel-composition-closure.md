# T90 — Kernel composition closure

- **Sequence:** 91 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T67, T76, T79, T82, T88, T89
- **Run:** `implement-spec spec=docs/tickets/091_T90__kernel-composition-closure.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 880 changed lines excl. generated/fixtures

## Goal

Close the `kernel` composition: `createKernelFromAssembly`, the binder from the one `Assembly` type over T12's `PlanBinding`; the kernel's census entry with its missing-binder mutant; the kernel docs page; the deterministic C0 acceptance fixtures for the kernel and tools live-acceptance rows; and the per-package CI checks, including the C0 rule that no vector index over code ships.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.3](../2_canonical_spec.md#s9-3): [REQ-KRN-446](../2_canonical_spec.md#req-req-krn-446)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-129](../2_canonical_spec.md#req-req-krn-129), [REQ-POS-1308](../2_canonical_spec.md#req-req-pos-1308)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-146](../2_canonical_spec.md#req-req-dx-146)
- **Spec sections:** [§9.6](../2_canonical_spec.md#s9-6) section text above its table (the kernel as an optional composition); [§12.6](../2_canonical_spec.md#s12-6) section text (the `Assembly` hub and binders); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` row INJ-01k and the REQ-KRN-129 binding (the conditions AC6 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K1:1435 (`docs/design/K1_loop_control_envelope.md`)
  - K3:1822 (`docs/design/K3_tools_aci.md`)
  - P11:696 (`docs/research/P11_eleven_system_study.md`)
  - U1:1395 (`docs/design/U1_sdk_packages.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T12 (SD-040, SD-192: the component model, `Assembly` and `PlanBinding`); T13 (SD-179: `AssemblyRecord`); T26 (SD-046: the census, `checkCensus` and the missing-binder mutant); T43 (SD-076: envelope profiles and `default@1`); T64 (SD-128: `effectiveEnvelope` recording and the admission call site); T67, T76, T79, T82, T88, T89 (the parts and methods the binder wires).

## In scope — deliverables

1. **The binder (SD-145).** Slot-owning parts exporting pure binders from an `Assembly` to their runtime objects, and `kernel` exporting `createKernelFromAssembly` over T12's `PlanBinding`, so the kernel, a hand-rolled loop and an experiment cell all consume the one `Assembly` type in `contracts`. (REQ-DX-146)
2. **The kernel census and docs page (SD-145).** The kernel's census entry on T26's census, with a missing-binder mutant the census rejects; the kernel docs page. (REQ-DX-146)
3. **Deterministic C0 acceptance fixtures.** The fixture-layer form of the two live-acceptance rows: one coding case through the kernel with a scripted model, the sandbox fake on, the ledger and one eval, and a second run with a tiny budget ending `budget_exhausted`, both with typed outcomes; a coding run that edits and tests a repository through the C0 built-ins under the sandbox, makes one call to a stdio MCP test server whose negotiated revision lands on the ledger, and ends one `shell` call on a hard timeout stop, every outcome typed on the ledger. (REQ-KRN-129, REQ-KRN-446)
4. **Per-package CI checks.** The kernel's per-package CI checks on LV-11, including the C0 negative rule that no vector index over code ships, a code-retrieval part being admissible only after a recorded experiment beats ripgrep plus tree-sitter on a held-out set. (REQ-POS-1308, REQ-DX-146)

## Out of scope

- The kernel driver, admission, loop control, durability and the engine: T51, T64, T65, T77, T78, T79. The census mechanism: T26. `PlanBinding` and `Assembly`: T12.
- The `tools-mcp` client: T82. Built-ins: T69. Strategies: T88. Verification: T89. The eval runner: T91, T92.
- The sdk composition that re-exports and census-checks the binder: T94.
- Later slices: the C1 kernel methods and seams (hand-off §5.1). KRN-446's Linux half is a Linux-claim item (AC6).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-10 (T105; T121), LV-11 (T106; T121), LV-12 (T120, 1b).

## Acceptance criteria

- [ ] AC1 — The kernel, a hand-rolled loop fixture and an experiment-cell fixture each build from the same `Assembly` value through the exported pure binders; `createKernelFromAssembly` consumes the `PlanBinding`; a static check finds the binders free of side effects and the `Assembly` type declared only in `contracts`. (REQ-DX-146) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The census lists the kernel's binder and slots; the missing-binder mutant fails the census check; the kernel docs page exists and its snippets run against the fixtures. (REQ-DX-146) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — With a scripted model, one coding case runs through the kernel to a typed terminal outcome with the sandbox on, the ledger and one eval, and a tiny-budget run ends `budget_exhausted`; both outcomes are recorded. (REQ-KRN-129) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A fixture coding run edits and tests a repository through the built-ins under the sandbox fake, calls one stdio MCP test server and records the negotiated revision, and records a hard-stopped `shell` timeout with a typed outcome. (REQ-KRN-446) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A CI check fails on a seeded vector-index dependency or module over code in a C0 package and passes on the clean build. (REQ-POS-1308) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the CI rows REQ-DX-146 (CI-11b) and REQ-POS-1308 on LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-129 on LV-01 (T101; T121), its tiny-budget clause by its Amendment 1 binding ([§3.4.2](../2_canonical_spec.md#s3-4-2)) to LV-10's step, token and cost ceiling runs (T105; T121); REQ-KRN-446 on LV-01 by INJ-01k (a scripted MCP call and an over-timeout shell call in the three gate cases and the GATE-LIVE-1 runs; T101; T121), with its macOS clause the GATE-LIVE-0 claim. AC3 and AC4 cover the same branches at fixture layer. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — REQ-KRN-446's Linux half has no composed round-1 path (gap MAP-HAR G-LINUX, answered under OQ-02): it is a Linux-claim item bound to LV-12's recorded-stream host cell (T120, 1b), reported `platform-held` if Linux is not claimed (REQ-ARCH-1502 (2)), and never passed on macOS evidence. *(deterministic · layer: engineered)*
- [ ] AC8 — ADR: SD-145. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-146
REQ-KRN-129
REQ-KRN-446
REQ-POS-1308

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kernel an optional composition; the bound-part census with a missing-binder mutant; product defaults in compositions), **enforced safety by default**, **one ledger identity**, **live-first acceptance** (no row passed on another platform's evidence), **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-145 Kernel binder and kernel census entry.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-040, SD-192 (T12); SD-179 (T13); SD-015 (T16); SD-046 (T26); SD-076 (T43); SD-128 (T64).
- **Anchors to re-confirm at build time:** U1:1395; K1:1435; K3:1822; P11:696.
- **Kit:** the kernel has a census instead of a kit (ADR-34); the census entry and docs page are this ticket's.
- **REQ-POS-1308** has no design twin (plan.md A-AC record); it is a negative CI rule kept here.
- **Open questions and gaps:**
  - Gap MAP-HAR G-LINUX (class 3, OQ-02, answered Mixed): KRN-446's Linux half is platform-held on LV-12 (AC7); the macOS claim is not withheld.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-01k and the REQ-KRN-129 binding (AC6).

> Amended 2026-11-27: split at the seam between the composition closure and the acceptance records by the coordinator's ruling 1 for T90 of 2026-11-27 on this ticket's plan check, which sized it at about 1,765 changed lines raw, about 2,820 with its 60% margin, against its 880-line budget read at 1.75 times (about 1,540). Both are gitignored work files, cited by name and SHA256: `2026-11-27-T90-ruling-1.txt` (`ac7af910983302172d8e545491d7199c7ba7f3838fd9fc88cbd1cd52fcbf5508`) and `T90-plan-check.md` (`c3834998b5c2a400016f2171dda2c7712d85170020e42d0fa4330571b2393a0c`). The run-time insert T90b, at chain row 91b of `00_MANIFEST.md` (`091b_T90b__acceptance-fixtures-and-vector-index-check.md`; see that manifest's `## Plan extensions` line of 2026-11-27T21:43:39Z), takes from this contract: deliverable 3, the deterministic C0 acceptance fixtures; deliverable 4, the per-package CI checks with the rule that no vector index over code ships; AC3; AC4; AC5; AC7, REQ-KRN-446's Linux record; and AC6's rows for REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308 (D-T90-2). Where the Goal ("the deterministic C0 acceptance fixtures for the kernel and tools live-acceptance rows; and the per-package CI checks, including the C0 rule that no vector index over code ships"), § Out of scope ("KRN-446's Linux half is a Linux-claim item (AC6)", and the live closures of those rows), § Cross-cutting invariants' **live-first acceptance** ("no row passed on another platform's evidence"), Notes' REQ-POS-1308 line, and Notes' gap MAP-HAR G-LINUX and OQ-02 lines name this ticket as the source of those items, read T90b. REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308 go with them: T90b stamps all three whole, and this ticket does not, although its `## Requirement IDs` section still lists them. The generated index keeps all four ids at this ticket. Deliverable 4's REQ-DX-146 tag stays here: REQ-DX-146 is this ticket's whole, and its CI-11b leg (D-T90-1) reads this ticket's census. T90b's coding run is the run of T90a's exported helper `commandWorld` (`tooling/test/kernel-run.mjs`), extended: `verify-retry` around `tool-loop`, each declaring `any` after T90a, the operator's fix for D-T88-5 at row 91a (operator decisions addendum 17, "Restore K1's `any` (Recommended)"). So no test-only `exec` strategy is written, and every fixture kernel is built through `createKernelFromAssembly`. This ticket kept deliverables 1 and 2, REQ-DX-146 whole, AC1, AC2, AC8, AC6's REQ-DX-146 row, the D-T51-5 close, the D-T87a-6 and D-T89-5 notes and the universal phase-gate AC, and stamped REQ-DX-146 only. ADR-287's Consequences name the exports T90b builds over and what T90b supplies. The size budget stays 880.
