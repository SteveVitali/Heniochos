# T88 — Strategies

- **Sequence:** 89 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T64, T87
- **Run:** `implement-spec spec=docs/tickets/089_T88__strategies.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 700 changed lines excl. generated/fixtures

## Goal

Ship the `strategies` part: the `tool-loop` and `verify-retry` implementations of T13's `ControlStrategy` contract, as pure deterministic functions over state rebuilt from ledger facts that emit only typed directives; each strategy's identity, version, family, declared requirements and knob schema, with the bound strategy and its `knobsHash` recorded at run start; swapping strategies as a data change; and the `strategies` kit (S0–S4), its CI-run example and docs page.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.5](../2_canonical_spec.md#s9-5): [REQ-DX-111](../2_canonical_spec.md#req-req-dx-111), [REQ-KRN-106](../2_canonical_spec.md#req-req-krn-106), [REQ-KRN-107](../2_canonical_spec.md#req-req-krn-107), [REQ-KRN-108](../2_canonical_spec.md#req-req-krn-108), [REQ-KRN-110](../2_canonical_spec.md#req-req-krn-110)
- **Spec sections:** [§9.5](../2_canonical_spec.md#s9-5) section text above its table (the `strategies` part and its C0 slice); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` row HOST-01h (the condition AC6 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K1:1412, :1413, :1414, :1416 (`docs/design/K1_loop_control_envelope.md`)
  - U1:1367 (`docs/design/U1_sdk_packages.md`)
  - K1 Part 2, the control-strategy contract and the initial family: K1:470–656 (`docs/design/K1_loop_control_envelope.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T12 (SD-040: the component model, `KnobSpec`, `plan@1` and `RunSettings`); T13 (SD-042: `Directive`, `ControlStrategy` and `StrategyBinding`); T19 (SD-048: `StandaloneKit` and the stage runner); T27 (SD-053: knob declaration and the validator); T64 (the kernel's strategy-requirement check at admission); T87 (SD-140: validator records, the pass rule and the verification summary that `verify-retry` uses).

## In scope — deliverables

1. **The package and contract.** A `strategies` package depending only on `contracts`, importing no kernel, holding the C0 strategies and their combinators; each implementing `ControlStrategy` with pure `init`, `decide` and `reduce` over serialisable state rebuilt from ledger facts, emitting only typed directives and never calling a model, tool, sandbox or store. (REQ-DX-111, REQ-KRN-106)
2. **The C0 family.** `tool-loop` and `verify-retry` (the latter over T87's validator records and pass rule), each with its published conformance fixtures. (REQ-KRN-110)
3. **Identity and knobs.** Each strategy's stable id, semver version, family, declared requirements and knob schema; the bound strategy, its version and the hash of the resolved knob values recorded at run start; every knob with a registered reader and an effect test. (REQ-KRN-107)
4. **Swap by data.** A strategy change made purely in the agent definition's data, with runs whose sole difference is the binding sharing the execution envelope, parts, event kinds and terminal vocabulary. (REQ-KRN-108)
5. **The `strategies` kit, example and docs page.** S0–S4 on T19's runner, a CI-run example that swaps the strategy by data, and the part's docs page. (REQ-DX-111, REQ-KRN-110)

## Out of scope

- The contract types: T13. The kernel driver that executes directives: T51; admission's requirement check: T64.
- The validator and task contract: T87; verification integrity: T89.
- Later slices: `plan-execute`, `state-graph` and `code-mode` with recursive sub-calls (REQ-KRN-110's C1 slice) (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); the property row's API report on LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — A graph check finds `strategies` depending on `contracts` only and importing no kernel; property row: generated ledger histories fed to each strategy give identical directives on every repetition, the state round-trips through serialisation, and spies show no model, tool, sandbox or store call (the property row's fixture half; its API report over the composed build is recorded in AC6). (REQ-DX-111, REQ-KRN-106) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `tool-loop` and `verify-retry` each pass their published conformance fixtures; `verify-retry` retries or stops as T87's pass rule decides. (REQ-KRN-110) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Each strategy declares id, semver version, family, requirements and knob schema; run start records the binding, its version and the resolved-knob hash, and changing one knob value changes the hash; every knob has a reader and an effect test that fails when the knob is ignored. (REQ-KRN-107) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Two runs whose definitions differ only in the strategy binding record the same envelope, parts, event kinds and terminal vocabulary; the swap needs no code change. (REQ-KRN-108) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The `strategies` kit passes S0–S4 with no kernel import; the CI example runs in the pipeline; the docs page exists and its snippets run against the kit's fixtures. (REQ-DX-111, REQ-KRN-110) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-111, REQ-KRN-107 and -110 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); the property row REQ-KRN-106's API report over the composed build, on LV-11 where the check runs (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1), which AC1's fixture half pairs with; REQ-KRN-108, re-placed from COMPOSED to HOST by Amendment 1 ([§3.4.2](../2_canonical_spec.md#s3-4-2)), on LV-01 by HOST-01h (model-free compiles under `tool-loop` and under `verify-retry` in each LV-01 job; T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), bound to the composed run's build and stores (SR-03); AC4 covers it at fixture layer. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-111
REQ-KRN-106
REQ-KRN-107
REQ-KRN-108
REQ-KRN-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (`strategies` is standalone-required with its own kit; no part imports the kernel), **one ledger identity** (strategy state rebuilt from ledger facts), **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-040 (T12); SD-042 (T13); SD-015 (T16); SD-048 (T19); SD-053 (T27); SD-140 (T87).
- **Anchors to re-confirm at build time:** K1:1412–1416 (the row anchors); K1:470–656; U1:1367.
- **Kit:** the `strategies` kit (S0–S4), its CI example and docs page are this ticket's.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed): Amendment 1 defines HOST-01h and re-places REQ-KRN-108 as a HOST row (AC6); nothing here is withheld.

> Amended 2026-11-27: this ticket also depends on T87a, the run-time insert at chain row 88a of `00_MANIFEST.md` (`088a_T87a__verdict-records-and-kernel-binding.md`; see that manifest's `## Plan extensions` line of 2026-11-27T08:53:23Z). By the coordinator's ruling 1 for T87 of 2026-11-27, a gitignored work file cited by name and SHA256, `2026-11-27-T87-ruling-1.txt` (`6d14714d425528fc89cad9e0518162e494f006e0ee587d51e95e425f4466a9a7`), T87's recording of verdicts and the kernel's half of its completion gate moved to T87a: the two kinds `verify.requirement.verdict` and `verify.task.verdict`; the commit-first rule, under which `Observation.validations` holds only records rebuilt from committed verdicts, the gate's `retry` feedback among them; the kernel's `deps.completion`, with the admission of a strategy that declares validators, which the kernel refuses at the tree T87 left; and the kernel's `completed` verification summary. Where this contract names T87 as the source of the verification summary that `verify-retry` uses (Load's Earlier tickets), or of a verdict `verify-retry` observes or folds (deliverable 2), read T87a for the kernel's summary, the verdict kinds and their delivery to the strategy. SD-140, the validator records and the pass rule stay T87's (ADR-282), so deliverable 2's and AC2's "T87's pass rule" stand. The `validate` directive stays unbound, and `verify-retry` works through the gate's `retry` feedback (ADR-282 decision 9; D-T87-2). Nothing else here changes.
