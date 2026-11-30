# T95 — Reference agent entry and flows

- **Sequence:** 96 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94
- **Run:** `implement-spec spec=docs/tickets/096_T95__reference-agent-entry-and-flows.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures

## Goal

Build the `reference-agent` composition's entry and flows on public `sdk` exports and the schema-defined Engine session only: `createReferenceEngine` and its command tree, the flow-to-method call map with a typed feature-unavailable refusal, the resume and unpark flows, the session and diff views, the install summary showing the actual broker mode and enforcement, packaging under the Node floor and custody policy, and framework release admission. Under OQ-21 the reference agent reads the operator and user policy files and passes `policy@1` data to `createAuthority`, through T94's policy-file reader (SD-200). It owns SD-166, which T96 and T110 consume.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§12.1](../2_canonical_spec.md#s12-1): [REQ-DX-300](../2_canonical_spec.md#req-req-dx-300), [REQ-DX-301](../2_canonical_spec.md#req-req-dx-301), [REQ-DX-302](../2_canonical_spec.md#req-req-dx-302), [REQ-DX-309](../2_canonical_spec.md#req-req-dx-309), [REQ-DX-311](../2_canonical_spec.md#req-req-dx-311), [REQ-DX-312](../2_canonical_spec.md#req-req-dx-312), [REQ-DX-328](../2_canonical_spec.md#req-req-dx-328), [REQ-DX-332](../2_canonical_spec.md#req-req-dx-332)
- **Spec sections:** [§12.1](../2_canonical_spec.md#s12-1) section text above its table (the `reference-agent` composition, its C0 flows and surfaces); [§3.7](../2_canonical_spec.md#s3-7) (the C0 support statement the install summary shows).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R44b and R44a (A-19, REQ-DX-332's hosted-writes clause moved to a later slice) and R14b, R14a, R15b and R15a (A-07, REQ-DX-301 and -311 re-placed as HOST rows).
- **Leg amendment:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`, the LV-01 row for HOST-01q and the LV-02 row for INJ-02i (spec [§3.4.2](../2_canonical_spec.md#s3-4-2)).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - U2:722, :723, :724, :731, :733, :734, :750, :754 (`docs/design/U2_reference_agent_cli.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T94 (SD-164: the `sdk` surface and `LiveCoreComposition`; SD-200: the policy-file reader of the compositions); T93 (SD-165: the default coding definition); T77 (SD-141: the Engine registry, methods and receipts); T41 (SD-073: the Resumer, park and unpark); T42 (SD-074: wait records); T38 (SD-070: replay and inspect); T46 (SD-091: the support statement); T85 (SD-017: the deployment supervisor and home layout); T30 (SD-106: `policy@1`); T31 (SD-110: local principals); T2 (SD-150, SD-151: signals and streams).

## In scope — deliverables

1. **Entry and command tree (SD-166).** `createReferenceEngine` and the command tree over stable public `sdk` exports and the schema-defined Engine session, with no private import. (REQ-DX-300)
2. **Call map and refusal.** Every user flow mapped to a public method or capability; a flow whose method or capability is unavailable at C0 refused with a typed feature-unavailable reason and no private fallback. (REQ-DX-301)
3. **Resume and unpark.** Resume and unpark as schema-defined operations with their in-process or wire tier, authority, idempotency and recovery semantics declared before the flow ships, over T41's Resumer; diff, fork and idle activation declared the same way where C0 has them, and refused where it does not. C0 slice. (REQ-DX-302)
4. **Session and diff views.** The session view exposing run and turn lineage, world binding, parking and holds and immutable terminal outcomes, without implying filesystem rollback; the C0 diff view built from `runs.events` and `content.read`, distinguishing recorded effects from the current workspace, exposing completeness and base identity, and never editing, reverting or committing. (REQ-DX-311, REQ-DX-312)
5. **Install summary.** Install and clone UX showing the actual broker mode and sandbox enforcement from T46's support statement; C0 slice (A-19 moves the hosted-writes clause to C1). (REQ-DX-332)
6. **Packaging and release admission.** Packaging under the accepted Node floor, manifest, helper and custody policy, with no first-run download and no unenforced fallback (PTY and SEA are C1); framework release admission that covers the target's whole dependency closure, exactly, under the accepted policy, together with the supported terminal matrix. (REQ-DX-328, REQ-DX-309)
7. **Policy files (OQ-21; SD-200).** The reference agent reads the operator and user policy files through T94's policy-file reader (SD-200), which parses them through the injected seam and passes `policy@1` data to `createAuthority`; this ticket builds no reader of its own. (REQ-DX-300)

## Out of scope

- `sdk`, `LiveCoreComposition`, the sidecar entry point and the policy-file reader (SD-200): T94. The default definition data: T93. The headless and CI client: T96. The plain interactive surface, approval UI and the reference-agent docs page: T110 (1b).
- The Resumer, waits and Engine methods themselves: T41, T42, T77, T79. The support statement content: T46.
- Later slices: REQ-DX-332's hosted-writes clause (C1, A-19); fork and idle activation flows and REQ-DX-302's and -312's C1 and C2 slices; PTY and SEA packaging (REQ-DX-328's C1 slice); REQ-DX-301's C1 slice (hand-off §5.1).
- Publishing a package: never in round 1 (REQ-ARCH-1210).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); LV-02 (T103; T121); LV-05 (T104; T121); LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — An import scan of `reference-agent` finds only public `sdk` exports and the Engine session schema; a mutant importing a part's internal path fails T8's graph gate; `createReferenceEngine` builds the command tree from the published component list. (REQ-DX-300) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The call map lists every user flow with its public method or capability; requesting a C1 flow (for example fork) returns the typed feature-unavailable refusal naming its mapping, and a trace of the call shows no fallback path. (REQ-DX-301) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Resume and unpark each carry a schema declaring tier, authority, idempotency and recovery semantics, and a flow without a complete declaration does not register; an unpark repeated with the same operation id is applied once; resume of a parked run returns the Resumer's typed refusal and appends nothing. (REQ-DX-302) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The session view over a fixture store shows lineage, world binding, parking and holds and the terminal outcome, and no view text or action implies a filesystem rollback; the diff view over a workspace changed outside the run separates recorded effects from the current workspace and shows completeness and base identity, and the workspace and store are byte-identical before and after it. (REQ-DX-311, REQ-DX-312) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The install summary prints the broker mode and the enforcement level the composition actually established (a fixture with a degraded backend shows the degraded value, never the configured one). (REQ-DX-332) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The packed artifact declares the Node floor and the manifest, helper and custody policy; first run makes no network download (an egress-denied fixture install runs); an unenforceable sandbox yields the typed refusal, never an unsandboxed fallback; release admission over the exact dependency closure passes for the accepted set and refuses a closure with one unadmitted package or an unsupported terminal entry. (REQ-DX-328, REQ-DX-309) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Policy files reach `createAuthority` as `policy@1` data through T94's reader (SD-200), imported from `sdk`, with T30's layer precedence; a malformed file is refused with a typed reason; an import scan finds no second policy-file reader in `reference-agent`. (REQ-DX-300) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-300 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); the HOST rows REQ-DX-301 and -311 on LV-01 under their Amendment 1 condition HOST-01q, bound by T100 to the LV-01 gate run under SR-03 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-DX-302 on LV-02 under its Amendment 1 condition INJ-02i (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-DX-312 on LV-02 (T103; T121); REQ-DX-332 on LV-05, its C0 slice (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1); the CI rows REQ-DX-309 and -328 on LV-11 over the composed build's artifacts (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADRs: SD-166 (`createReferenceEngine`, the command tree, call map, feature-unavailable refusal, session and diff views); the C0 diff view from `runs.events` and `content.read` with no `runs.diff` (gap MAP-MS G1); and the OQ-21 answer for the reference agent, over T94's reader (SD-200). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-300
REQ-DX-301
REQ-DX-302
REQ-DX-309
REQ-DX-311
REQ-DX-312
REQ-DX-328
REQ-DX-332

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the reference agent is an optional composition on public exports only), **enforced safety by default** (no unenforced fallback; fail-closed), **one ledger identity** (views are projections; terminal outcomes immutable), **live-first acceptance**, **out of scope** (no publication), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-166 createReferenceEngine, command tree, call map, feature-unavailable refusal, session and diff views.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-150, SD-151 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-106 (T30); SD-110 (T31); SD-070 (T38); SD-073 (T41); SD-074 (T42); SD-091 (T46); SD-141 (T77); SD-017 (T85); SD-165 (T93); SD-164, SD-200 (T94).
- **Anchors to re-confirm at build time:** U2:722–724, :731, :733, :734, :750, :754 (the row anchors).
- **Kit:** none of its own; the reference-agent docs page is T110's (MAP-MS MS-12).
- **Open questions and gaps:**
  - Gap MAP-MS G1 (class 2): the C0 diff view is built from C0 methods only (AC4, AC9).
  - OQ-21 (answered A, no amendment): the reference agent reads the policy files through T94's reader (SD-200; AC7, AC9).
  - OQ-02 (answered Mixed; A-07): HOST-01q re-places REQ-DX-301 and -311 as HOST rows; INJ-02i defines REQ-DX-302's LV-02 condition (AC8).
  - A-19 (Amendment 1 confirmations): REQ-DX-332's hosted-writes clause is a later slice, so its C0 slice stays on its LV-05 cell and GATE-LIVE-0 keeps all 118 spine rows (spec §3.4.2). The row is scored on that cell, not recorded unscorable.

> Amended 2026-11-29: the policy-file reader of the compositions (SD-200; OQ-21) and the custody+broker sidecar entry point (SD-182), which this ticket names as T94's, are T94a's. T94a is the run-time insert at chain row 95a of `00_MANIFEST.md` (`095a_T94a__sidecar-entry-and-policy-reader.md`; see that manifest's `## Plan extensions` line of 2026-11-29T19:27:24Z). They moved by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`). Deliverable 7, AC7 and AC9 read T94a's reader, imported from `sdk` under the name its SD-200 ADR gives. It reads only the files at the absolute paths its caller passes, and takes the YAML parser injected, so this ticket supplies the operator and user files' paths and the `documents-yaml` parser, and builds no reader of its own. Where this ticket names T94 for `sdk`'s surface or `LiveCoreComposition`, read T94 and the insert ruling 1 routes the item to. Nothing else here changes.

> Amended 2026-11-29: this ticket also depends on T94b, the run-time insert at chain row 95b of `00_MANIFEST.md` (`095b_T94b__live-core-assembly-and-start-order.md`; see that manifest's `## Plan extensions` line of 2026-11-29T22:43:28Z). By the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), T94 was split eight ways, and its `LiveCoreComposition` assembly moved to T94b. Where this ticket names T94 (SD-164) as the source of `LiveCoreComposition`, read T94b's ADR for the assembly: its six bound fields (the `eval` field is T94i's), its start-up through T85's supervisor with custody first, the production host port, which is the one `sdk` module that reads the platform, the home directory and the orchestrator's environment, and the macOS backend's wiring. T94's ADR still holds the `sdk` re-export surface. The install summary's broker mode and sandbox enforcement (deliverable 5) read the composition's model route, which takes only a brokered handle, and its macOS backend, which T94b's ADR names. The composed run's other bindings are T94c to T94i's, each by its own note. Nothing else here changes.

> Amended 2026-11-30: this ticket also depends on T94c, the run-time insert at chain row 95c of `00_MANIFEST.md` (`095c_T94c__composed-run-start-and-admission.md`; see that manifest's `## Plan extensions` line of 2026-11-30T04:38:53Z). By the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`) amends it, the composed coding run's start moved from T94 to T94c. Where this ticket's flows start, admit or run a composed run over `sdk`, read T94c's ADR for the run's start. It covers the start function, the admission through `createAuthority` over `readPolicyFiles`' layers and the run's macOS sandbox, the decision point, the sandbox's records and the completion gate's binding. The install summary's sandbox enforcement (deliverable 5) is the admission's probe reports, which T94c's ADR names. The tools plane and the model client's per-run ports are T94d's, and the broker mode's per-run bindings T94e's and T94j's, each by its own note. Nothing else here changes.

> Amended 2026-11-30: this ticket also depends on T94d, the run-time insert at chain row 95d of `00_MANIFEST.md` (`095d_T94d__tools-plane-and-model-ports.md`; see that manifest's `## Plan extensions` line of 2026-11-30T11:02:26Z). By the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`) amends it, the composed run's tools plane and the model client's per-run ports moved from T94 to T94d, and T94c's decision point followed by the coordinator's ruling 1 for T94c's worker (`2026-11-30-T94c-worker-ruling-1.txt`, SHA256 `100ed17e1442517fe4d923563527eee53b981e5cfa0533dbc7b8f15ba602f6dc`). Where this ticket's flows run a composed run's tool calls, final output or model calls over `sdk`, read T94d's ADRs: the kernel's tools plane over `tools`' intake and `dispatch`, the final-output check, the built-ins on the permit's handle, the run's decision point, and the model client's `content` port, `identify` and call recorder. The session view's tool outcomes and decisions are those records. Nothing else here changes.

> Amended 2026-11-30: this ticket also depends on T94e, the run-time insert at chain row 95e of `00_MANIFEST.md` (`095e_T94e__spend-and-secret-bindings.md`; see that manifest's `## Plan extensions` line of 2026-11-30T18:23:54Z). By the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, a gitignored work file, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`), the composed run's spend and its secret bindings at admission moved to T94e. The install summary's broker mode (deliverable 5) is the credential mode each run records: T94e's model route carries the brokered handle minted for each run, so it is `brokered`. Admitting a `direct` handle that the operator layer bound at admission names is T94n's, the run-time insert at chain row 95n, by its own note. Read T94e's ADRs for each run's broker and its bindings at admission, and the run's meter and tariff, whose absence refuses a run under an enforced cost ceiling. The broker's decider, a tool placement's `mint` and `revoke` and the reflection revocation are T94j's, and its lease gate T94m's, each by its own note. Nothing else here changes.

> Amended 2026-11-30: this ticket also depends on T94f, the run-time insert at chain row 95f of `00_MANIFEST.md` (`095f_T94f__composed-run-resume-and-takeover.md`; see that manifest's `## Plan extensions` line of 2026-11-30T22:30:49Z). By the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`) re-letters it, the composed run's resume moved from T94 to T94f. Where deliverable 3's resume and unpark flows resume a composed run over T41's Resumer, read T94f's ADR: the composition's resume and unpark, the generation gate asked before each, the takeover over the run's store with the writer's hand-over, and the resumed run's authority reopened from its recorded grant set. The engine's `runs/resume` and `runs/unpark` handlers over it are T94h's, and a pending approval at resume is T94j's, each by its own note. Nothing else here changes.
