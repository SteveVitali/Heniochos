# T93 — Default coding definition data

- **Sequence:** 94 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T45, T74, T85, T90, T92
- **Run:** `implement-spec spec=docs/tickets/094_T93__default-coding-definition-data.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 650 changed lines excl. generated/fixtures

## Goal

Create the default coding definition as data inside the `sdk` package, ahead of the composition that re-exports and census-checks it: the definition documents and `RunSettings` with the `default@1` envelope and the reference compaction values, a verification `TaskContract` bound consistently with its strategy, zero spawns, the sandbox on with no automated reviewer, ablation overlays, and the debt and calibration records that go with every uncalibrated default.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-POS-508](../2_canonical_spec.md#req-req-pos-508)
  - [§12.1](../2_canonical_spec.md#s12-1): [REQ-DX-303](../2_canonical_spec.md#req-req-dx-303), [REQ-DX-305](../2_canonical_spec.md#req-req-dx-305), [REQ-DX-307](../2_canonical_spec.md#req-req-dx-307)
- **Spec sections:** [§12.1](../2_canonical_spec.md#s12-1) section text above its table (the reference agent and `sdk`; their C0 slice); [§4.2](../2_canonical_spec.md#s4-2) (product defaults live in compositions).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P5:711 (`docs/research/P5_batteries_harness_libraries.md`)
  - U2:725, :727, :729 (`docs/design/U2_reference_agent_cli.md`)
  - U2 §3.2, binding, defaults and assumption records: U2:150–182 (`docs/design/U2_reference_agent_cli.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T13 (SD-191: `ExecutionEnvelopePolicy` and `BudgetVector`); T45 (the `model-aisdk` backend the definition binds); T74 (the authority kit and its presets); T85 (the C0 deployment validation); T90 (the kernel binder); T92 (the `local-task` runner).

## In scope — deliverables

1. **The definition and `RunSettings` (SD-165).** The coding definition documents and `RunSettings` in `sdk`, with U2 §3.2's finite envelope (`default@1`) and compaction values, versioned plan digests, debt records and calibration obligations; ablation overlays as data over the same definition; the package that exports it recorded in an ADR (gap MAP-MS G6). (REQ-DX-305)
2. **Verification binding.** A verification `TaskContract` and strategy bound consistently in the published definition, a definition missing its required verification refused, and unverified conversation labelled apart from verified work. (REQ-DX-303)
3. **Zero spawns.** The C0 default allowing no spawns. (REQ-DX-307)
4. **Sandbox on, no automated reviewer.** The definition never defaulting to an unsandboxed host shell with an empty command denylist, and binding no automated approval reviewer at C0. (REQ-POS-508)
5. **The `sdk` docs section** for the default definition, its values and its debt records. (REQ-DX-305)

## Out of scope

- The `sdk` re-exports, `LiveCoreComposition`, the census of the reference definitions and the sidecar entry point: T94. The reference agent's entry and flows: T95.
- The `default@1` values' resolution and `effectiveEnvelope` recording: T43, T64. Compaction mechanics: T75, T76. The strategies and verifier: T88, T89.
- The automated reviewer (admitted at C1, REQ-SEC-616) and the child-enabled composition carving `subagents@1` (REQ-DX-307's C1 slice) (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1) and LV-03 (T102; T121).

## Acceptance criteria

- [ ] AC1 — The definition's envelope equals `default@1` and its compaction values equal U2 §3.2's, every value finite; each value has a debt record and calibration obligation; the plan digest is versioned and changes when a value changes; an ablation overlay changes only the values it names. (REQ-DX-305) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Compiling the published definition binds a verification task and strategy that agree; a variant with its required verification removed is refused; a run's unverified conversation output is labelled separately from verified results. (REQ-DX-303) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The default definition admits zero spawns, and a spawn request under it is refused with a typed reason. (REQ-DX-307) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The definition binds the default-on sandbox and a non-empty command policy; a static check over the definition finds no unsandboxed shell placement and no automated reviewer. (REQ-POS-508) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The `sdk` docs section lists the default values with their debt records, and its snippets compile the definition. (REQ-DX-305) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-303, -305 and -307 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-POS-508 on LV-03 (T102; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — ADR: SD-165, recording that the definition lives in `sdk` and `reference-agent` re-exports it (gap MAP-MS G6). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-303
REQ-DX-305
REQ-DX-307
REQ-POS-508

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (product defaults live in compositions), **enforced safety by default** (sandbox on, budgets on, deny-first), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-165 Default coding definition and RunSettings; package that exports it (ADR).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-191 (T13); SD-015 (T16).
- **Anchors to re-confirm at build time:** U2:725, :727, :729 (the row anchors); U2:150–182; P5:711.
- **Kit:** none of its own; it adds the `sdk` docs section, and T94 owns the `sdk` census and S0.
- **Open questions and gaps:**
  - Gap MAP-MS G6 (class 2): this ticket creates the definition data inside `sdk`, and T94 re-exports and census-checks it; ADR (AC7).
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.

> Amended 2026-11-27: this ticket also depends on T90a, the run-time insert at chain row 91a of `00_MANIFEST.md` (`091a_T90a__restore-any-command-path.md`; see that manifest's `## Plan extensions` line of 2026-11-27T21:43:39Z). By the operator's answer of 2026-11-27, "Restore K1's `any` (Recommended)" (addendum 17, item 24, of the gitignored record `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`), T88's `toolLoop` and `verifyRetry` declare `tools: "any"` (K1:509, :550). The kernel offers an `any` strategy's permits the run's `ExecHandle` only when the run's placement is admitted with sandbox enforcement, and otherwise ends the run `refused/enforcement_unavailable` at its first exec call (T90a's ADR). So the strategy deliverable 2 binds is U2's `verifyRetry` around `toolLoop` (U2:152) as T88 landed them, at version 0.1.0, and no strategy of an id of its own declares `exec`. Deliverable 4's default-on sandbox is what gives that strategy its command path. The A3 overlay's `toolLoop` (U2:156) declares `any` too. D-T88-5 is closed by T90a. Nothing else here changes.

> Amended 2026-11-28: split at the consumer seam by the coordinator's ruling 1 for T93 of 2026-11-28 on this ticket's plan check, which sized it at about 1,395 changed lines raw, about 2,230 with its 60% margin, against its 650-line budget read at 1.75 times (about 1,140). Both are gitignored work files, cited by name and SHA256: `2026-11-28-T93-ruling-1.txt` (`53fa741423cc01a5ed9545e73151b2960fefaa9bc9f7bf44b6b234caa4b73944`) and `T93-plan-check.md` (`6ddf2101559e76f4801026e91bf871d638b34be0ae43929efb2f02fcc4969951`). The run-time insert T93a, at chain row 94a of `00_MANIFEST.md` (`094a_T93a__verification-binding-and-sdk-docs.md`; see that manifest's `## Plan extensions` line of 2026-11-28T04:40:30Z), takes from this contract (D-T93-3): deliverable 2, the verification binding (the task contract from the plan's validator and the strategy's `maxRounds`, the refused variant and the labelling of unverified conversation), with its package test and the tooling run test over `commandWorld`; deliverable 5, the `sdk` docs section, with its docs test; AC2; AC5; and AC6's row for REQ-DX-303. Where the Goal ("a verification `TaskContract` bound consistently with its strategy"), Notes' Kit line ("it adds the `sdk` docs section") and the 2026-11-27 note ("the strategy deliverable 2 binds") name this ticket as the source of those items, read T93a. REQ-DX-303 goes with AC2: T93a stamps it whole, and this ticket did not, although its `## Requirement IDs` section still lists it. REQ-DX-305 is stamped as a part by both, each naming the part the other holds: this ticket's part is AC1 (the values, the versioned plan digests, the debt records with their calibration obligations, and the overlays), and T93a's is AC5's docs section. The generated index keeps both ids at this ticket. This ticket kept the `sdk` package and its edges, deliverables 1, 3 and 4, AC1, AC3, AC4, AC7, AC6's rows for REQ-DX-305, REQ-DX-307 and REQ-POS-508 (D-T93-1, D-T93-2), the census invariant case and the universal phase-gate AC, and stamped REQ-DX-307 and REQ-POS-508 whole. It landed at 17f9720 (PR #117; about 1,103 lines). By the ruling's seam, ADR-293 decision 12 names the exports T93a builds on (`referenceCodingDefinition`, with the definition's `strategy` and `verify.stopOn`; the `tests-pass` component in `CODING_COMPONENTS`; `CODING_VALUES.repair.maxRounds`; and `ABLATE_VALIDATOR.verify`) and what T93a supplies. ADR-293 also records the ruling's four readings of the plan check: the A2 overlay does not ship at C0, because its edit-strategy knob is C1 (REQ-KRN-429, REQ-POS-1311) and `tools` declares no such knob, so this ticket publishes A1 and A3, and D-T93-4 hands A2 to T94's REQ-KRN-231 and the C1 slice; `minSavingsTokens` 1024 and `stateBlockBudgetTokens` 4096 are U2's own values (U2:169), the only values typed into the definition; the test argv sits outside the plan digest, in the task contract's oracle identity as the digest of the test-command configuration; and krn-224 lists `sdk` in `details.pending`, never run or passed. The size budget stays 650.
