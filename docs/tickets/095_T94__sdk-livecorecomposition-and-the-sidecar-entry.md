# T94 — sdk, LiveCoreComposition and the sidecar entry point

- **Sequence:** 95 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T93
- **Run:** `implement-spec spec=docs/tickets/095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures

## Goal

Make `sdk` the round-1 composition: its re-exports of the C0 parts, the default compositions over T93's definition data, the `LiveCoreComposition` assembly of spec §3.2 (in-process engine, the Haiku 5.5 model route through a brokered credential handle, the macOS sandbox, one SQLite store per scope, the custody child process, the minimal egress broker and the local-task eval path), and the one custody+broker sidecar entry point that runs T32's keystore custody module and T59's broker module in a single child process (SD-182). Under OQ-21 the composition reads the operator and user policy files and passes `policy@1` data to `createAuthority`, through the one policy-file reader of the compositions, which this ticket owns (SD-200) and T95 consumes. It adds no mechanism: a program using the parts directly behaves identically. It also checks the census of every shipped reference definition and overlay, the hand-built plan digest, and ships the `sdk` S0 stage and docs page.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-KRN-231](../2_canonical_spec.md#req-req-krn-231)
  - [§12.1](../2_canonical_spec.md#s12-1): [REQ-DX-330](../2_canonical_spec.md#req-req-dx-330)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110)
- **Spec sections:** [§12.6](../2_canonical_spec.md#s12-6) section text above its table (the `sdk` composition); [§12.1](../2_canonical_spec.md#s12-1) (the reference definitions and overlays); [§4.2](../2_canonical_spec.md#s4-2) (`compose`, plan digests and the census); [§3.2](../2_canonical_spec.md#s3-2), the `LiveCoreComposition` pseudo-signature; [§2.4](../2_canonical_spec.md#s2-4) (compositions use public exports only; the bound-part census).
- **Artifacts:** `package-graph.csv`, the `sdk` row (its C0 edges, including `deployment` after Amendment 1).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K7:1316 (`docs/design/K7_composition_definitions.md`)
  - U1:1366 (`docs/design/U1_sdk_packages.md`)
  - U2:752 (`docs/design/U2_reference_agent_cli.md`)
- **Design-note anchors for the sidecar** (re-confirm at build time): S4:314 (the broker is a component of the `egress` sidecar process) and S4:890 (the keystore is served by the same custody process).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T93 (SD-165: the default coding definition and `RunSettings`); T26 (SD-046: the census and missing-binder mutant); T22 (SD-050: plan identity); T90 (SD-145: the kernel binder); T32 (SD-122: the custody module) and T59 (the broker module); T30 (SD-106: `policy@1` parse and layers, the files read by the compositions); T49 (SD-112: `createAuthority`); T85 (SD-017: the deployment supervisor and home layout); T43 (SD-075, SD-076: `ExecutionGuard` and `default@1`); T44 (SD-085, SD-086: the model client and credential handles); T92 (SD-163: the local-task runner).

## In scope — deliverables

1. **Re-exports and default compositions (SD-164).** The `sdk` re-export surface over the C0 parts and satellites its `package-graph.csv` row lists, and the default compositions as definition documents, run settings and assembly code over T93's data, adding no mechanism. (REQ-DX-110)
2. **`LiveCoreComposition`.** The §3.2 assembly over public exports only, with the deployment supervisor (T85) starting custody, then the store, then the engine. (REQ-DX-110)
3. **The custody+broker sidecar entry point (SD-182).** One child process of the orchestrator that hosts T32's keystore custody module and T59's broker module, with the composition holding authority-bearing components outside every sandbox (the composition invariant of gap MAP-MC G7; REQ-SEC-521 is T59's row). (REQ-DX-110)
4. **Policy files (OQ-21; SD-200).** The one policy-file reader of the compositions, exported for T95's reference agent: the composition reads the operator-scope and user-scope policy files, parses them through the injected seam (JSON data-only, YAML through `documents-yaml`), and passes `policy@1` data to `createAuthority`; no part reads a file. (REQ-DX-110)
5. **Census and plan digests.** The call-site census (T26's mechanism) applied to every shipped reference definition and overlay, each bound part carrying genuine fixture or live evidence; the reference agent and its ablation overlays A1, A2 and A3 load, validate and compile to distinct plan digests sharing one `RunSettings` digest, and a hand assembly of the reference agent, with no `compose`, reproduces the `compose` path's plan digest; the published component list. C0 slices; the hosted variant is C1. (REQ-DX-330, REQ-KRN-231)
6. **`sdk` S0 and docs page.** The `sdk` census and S0 stage on T19's runner, and the `sdk` docs page. (REQ-DX-110, REQ-DX-330)

## Out of scope

- The default coding definition data: T93. The reference agent's entry, flows and install summary, and its use of this ticket's policy-file reader: T95. The headless client: T96. Compute conformance and the egress kit: T97. Live-job control: T98.
- The custody and broker modules themselves: T32, T59; the census mechanism and mutant: T26; the kernel binder: T90; the deployment supervisor: T85.
- Later slices: the hosted variant (with H1) of REQ-KRN-231 and REQ-DX-330's C1 slice; the `@C1` edges of the `sdk` row (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1); LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — The API report lists the `sdk` re-exports, each resolving to the owning part's public export; a fixture program built from the parts directly and the same program built through `sdk` produce equal plan digests and equal run records on a recorded-exchange model fixture; `sdk` defines no mechanism of its own (no exported function outside re-exports, definition data and assembly). (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `LiveCoreComposition` assembles from public exports only (T8's graph check and an import scan), with each field bound to its §3.2 kind; start-up runs custody, store, engine in that order through T85's supervisor, and the engine is not admitted while custody is not ready. (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The sidecar entry point starts one child process that answers both the custody and the broker ports; killing it fails both closed; a placement table of the composition shows the decision point, ledger writer, budget guard, broker and keystore outside every sandbox profile. (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Operator and user policy files in JSON, and in YAML through the injected seam, are read by the composition and reach `createAuthority` as `policy@1` data with T30's layer precedence; a malformed file is refused with a typed reason; a test shows no part reads the filesystem or environment for policy; the reader is one exported function, the one T95 imports (SD-200). (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The census covers every shipped reference definition and overlay with a call site and fixture or live evidence per bound part, and the missing-binder mutant fails it; the reference agent and overlays A1, A2 and A3 compile to four distinct plan digests with one shared `RunSettings` digest; the hand-assembled reference agent's plan digest equals the `compose` path's; the published component list matches the census. (REQ-DX-330, REQ-KRN-231) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The `sdk` S0 stage passes on T19's runner and the docs page's snippets run against the composition's fixtures. (REQ-DX-110, REQ-DX-330) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-110 and REQ-KRN-231 on LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1); the CI row REQ-DX-330 on LV-11 over the composed build's artifacts (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — ADRs: SD-164 (the re-export surface and the `LiveCoreComposition` assembly), SD-182 (the one custody+broker sidecar entry point, with S4:314, S4:890 and REQ-SEC-418 as its basis), and SD-200 with the OQ-21 answer (the one policy-file reader of the compositions, which T95 consumes; the `sdk` composition reads the policy files; JSON data-only plus YAML through the injected seam). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-110
REQ-DX-330
REQ-KRN-231

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (compositions use public exports only; product defaults live in `sdk` and `reference-agent`; the bound-part census), **enforced safety by default** (custody and broker outside the sandbox; deny-first defaults), **one ledger identity**, **secrets** (credentials only through brokered handles), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-164 sdk re-export surface and LiveCoreComposition assembly; SD-182 Custody+broker sidecar entry point composing the keystore custody module and the egress broker module (S4:314, :890; REQ-SEC-418); SD-200 Policy-file reader of the compositions (OQ-21), consumed by T95.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-045 (T8); SD-040 (T12); SD-042 (T13); SD-015 (T16); SD-050 (T22); SD-058 (T23); SD-046 (T26); SD-053 (T27); SD-106 (T30); SD-110 (T31); SD-122 (T32); SD-083 (T35); SD-066 (T36); SD-070 (T38); SD-075, SD-076 (T43); SD-085, SD-086 (T44); SD-092 (T48); SD-112 (T49); SD-116 (T56); SD-102 (T60); SD-128 (T64); SD-141 (T77); SD-017 (T85); SD-145 (T90); SD-163 (T92); SD-165 (T93).
- **Anchors to re-confirm at build time:** U1:1366, U2:752, K7:1316 (the row anchors); S4:314, S4:890; the `sdk` row of `package-graph.csv`.
- **Kit:** the `sdk` census and S0 stage and its docs page are this ticket's (MAP-MS MS-8).
- **Open questions and gaps:**
  - OQ-21 (answered A, no amendment): the composition reads the policy files through this ticket's reader (SD-200; AC4, AC8). T95 consumes the reader for the reference agent.
  - Gaps MAP-MC G1 and MAP-AUTH R9 (class 1): one custody+broker sidecar; T32 and T59 are its modules and the entry point is here (AC3, AC8).
  - Gap MAP-MC G7 (class 2): the authority-bearing-components invariant is verified in this composition (AC3).
  - Gap MAP-F R-3 (class 2): T26 owns the census mechanism; this ticket applies it and owns REQ-KRN-231 (AC5).
  - Gap MAP-MS G6 (class 2): the default definition lives in `sdk` (T93's ADR); this ticket re-exports and census-checks it.
  - Amendment 1 adds `deployment` to the `sdk` row's edges (A-12, entry P01); this ticket consumes T85's supervisor through it.

> Amended 2026-11-21: this ticket also depends on T77a, the run-time insert at chain row 78a of `00_MANIFEST.md` (`078a_T77a__budget-warned-tripped-and-released-kinds.md`; see that manifest's `## Plan extensions` line of 2026-11-21T01:49:35Z). Spec Amendment 2 (item A2-01; operator, answer 3 of 2026-11-20): T77a produces `budget.limit.warned`, `budget.guard.tripped` and `budget.reservation.released` with stated bodies (REQ-KRN-134 to -136). D-T67-3's binding is to the produced kind. `budgetNotice`'s `BudgetWarnings` reader returns the run's last committed `budget.limit.warned` before the step, with that record's `dimension`, `consumed` and `remaining` (the body T77a's ADR states), read from ledger facts only. The composed run checks D-T67-3's how-to-verify over that real producer: after a recorded `budget.limit.warned`, the next request carries the notice. The composition's guard factory passes `warnFraction` 0.8 (T77a's ADR default), and applies any account-funding rule T77a's ADR names for REQ-KRN-136's reconciliation (D-T77a-1, this ticket's half). D-T36-6 is met without its clause naming the guard's `budget.reservation.made` (the coordinator's annotation on that row). Load adds REQ-KRN-134 to -136's rows and T77a's ADR.

> Amended 2026-11-27: this ticket also depends on T90a, the run-time insert at chain row 91a of `00_MANIFEST.md` (`091a_T90a__restore-any-command-path.md`; see that manifest's `## Plan extensions` line of 2026-11-27T21:43:39Z). By the operator's answer of 2026-11-27, "Restore K1's `any` (Recommended)" (addendum 17, item 24, of the gitignored record `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`), D-T88-5, which named this ticket's START as its trigger, is closed by T90a, not here. T88's strategies declare `tools: "any"`. The kernel offers an `any` strategy's permits the run's `ExecHandle` only when the run's placement is admitted with enforcement: the admission seam answers at least one probe report, and none at `none`. Otherwise it ends the run `refused/enforcement_unavailable` at its first call on the command path. Authority's enforceability check still refuses, at admission and for every strategy, a placement whose probe does not enforce every dimension (`packages/authority/src/enforce.ts:105–131`), so at a composed run's start the kernel's first-exec-call refusal can fire only when admission answers no probe report. So the composition's coding run binds `verifyRetry` around `toolLoop` (U2:152) as T88 landed them, and no strategy of an id of its own declares `exec`. D-T90a-2 holds this ticket's two bindings beside ADR-221's: the admission seam over authority's admission and the run's sandbox provider, whose probe reports decide an `any` run's enforcement; and the resume binding's probe member (expected `ResumeBinding.probes`, T90a's ADR), answered from each placement's `SandboxAdmission`, without which a resumed `any` run fails closed (LV-02's resumed coding runs, T103). Its how-to-verify is this ticket's composed coding run, with a command reaching the macOS sandbox through the permit's handle, at start and after a resume. Nothing else here changes.

> Amended 2026-11-28: this ticket also depends on T93a, the run-time insert at chain row 94a of `00_MANIFEST.md` (`094a_T93a__verification-binding-and-sdk-docs.md`; see that manifest's `## Plan extensions` line of 2026-11-28T04:40:30Z). By the coordinator's ruling 1 for T93 of 2026-11-28 (`2026-11-28-T93-ruling-1.txt`, a gitignored work file, SHA256 `53fa741423cc01a5ed9545e73151b2960fefaa9bc9f7bf44b6b234caa4b73944`; D-T93-3), T93's verification binding and its `sdk` docs section moved to T93a. Where this ticket names T93 as the source of the data its default compositions are built over, read T93 (ADR-293) for the definition, its `RunSettings`, values, debt records and overlays, and T93a for three things: the run's task contract, bound from the definition's `verify.stopOn`, its `tests-pass` component and `verifyRetry`'s resolved `maxRounds`, with U2:154's policies as data and the test command's configuration outside the plan digest; the pairing function, which constructs verify's `createCompletionGate` when a definition is compiled, and so refuses a definition missing its required verification before any run; and the conversation definition, `toolLoop` with no validator, distinct from A3 by identity, which binds no completion gate. So deliverable 2's composed coding run binds T93a's pairing function as `deps.completion`, supplying the seams it takes from its caller and the seams D-T87a-6 names, with a validator filler that answers its `binding` before any run opens, and binds none for the conversation definition. Deliverable 5's census covers the conversation definition as a shipped reference definition (REQ-KRN-224); T93a's ADR records whether its plan digest equals A3's. AC5's "A1, A2 and A3 … four distinct plan digests" reads at C0 as the reference agent with A1 and A3, three digests sharing one `RunSettings` digest: A2 is C1 (REQ-KRN-429, REQ-POS-1311), and D-T93-4 hands REQ-KRN-231's A2 reading to this ticket and REC.2. Deliverable 6's docs page completes `packages/sdk/README.md`, which T93a creates with the default definition's section and its test, and keeps both. T93a's ADR classes each export T93a adds as definition data or assembly code, for AC1. Nothing else here changes.
