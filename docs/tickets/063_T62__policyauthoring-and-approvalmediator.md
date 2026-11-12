# T62 — PolicyAuthoring and ApprovalMediator

- **Sequence:** 63 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T58
- **Run:** `implement-spec spec=docs/tickets/063_T62__policyauthoring-and-approvalmediator.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1190 changed lines excl. generated/fixtures

## Goal

Give approvals their two trusted surfaces for C0. `PolicyAuthoring` normalizes and displays exact scope semantics, and binds each preview to the policy, compiler, preset, workspace and fidelity digests. The `ApprovalMediator` offers durable list, watch and answer through a privileged answer handle that never leaves it. The `ApprovalView` contract gives every C0 surface the same scope, deny and preview semantics, with no accidental approval. History is kept apart from current refusals, uncertain operations are reconciled without replaying an approval, and prior-version records get the typed unsupported-revision outcome.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-815](../2_canonical_spec.md#req-req-arch-815)
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-SEC-602](../2_canonical_spec.md#req-req-sec-602), [REQ-SEC-603](../2_canonical_spec.md#req-req-sec-603), [REQ-SEC-609](../2_canonical_spec.md#req-req-sec-609), [REQ-SEC-614](../2_canonical_spec.md#req-req-sec-614), [REQ-SEC-624](../2_canonical_spec.md#req-req-sec-624), [REQ-SEC-625](../2_canonical_spec.md#req-req-sec-625), [REQ-SEC-626](../2_canonical_spec.md#req-req-sec-626), [REQ-SEC-627](../2_canonical_spec.md#req-req-sec-627)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table (approval surfaces and the mediator); [§2.5](../2_canonical_spec.md#s2-5) invariant 2 (history and earlier approvals never confer authority).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S7:660, :661, :667, :672, :682, :683, :684, :685 (`docs/design/S7_approvals_policy.md`)
  - X2:907 (`docs/design/X2_scenario_walks.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T29 (SD-104: scope forms and normal forms); T30 (SD-106: `policy@1` parse and layer precedence); T31 (SD-110: local principals and the principal-method registry); T57 (SD-117: the approval record, `bindingDigest`, `AnswerCallResult`, operation dedupe); T58 (stages B and C).

## In scope — deliverables

1. **`PolicyAuthoring` (SD-119).** Each supported scope form (the five REQ-SEC-602 lists) normalized and shown exactly, deny-overrides and exclusions included; a policy preview bound to the policy, compiler, preset, workspace and fidelity digests, with a changed binding refused before commit. (REQ-SEC-602, REQ-SEC-603)
2. **`ApprovalMediator` (SD-119).** Durable approval resources through list, watch and answer, never server-initiated permission requests; the privileged answer handle kept inside the trusted mediator; decider identity derived from authenticated service state. (REQ-SEC-609, REQ-SEC-614)
3. **The `ApprovalView` contract (SD-119).** Equal explicit scope, deny and preview semantics on every C0 surface (rich, plain and headless; web and ACP are C1), with no approval from a stray Enter or a paste; unavailable routes, uncertain clocks, failed appends and absent enforcement treated as typed refusal, hold or deadline denial, never approval. (REQ-SEC-625, REQ-SEC-624)
4. **History and reconciliation.** Historical approval displayed apart from a current dispatch refusal; uncertain operation ids reconciled without replaying an approval. (REQ-SEC-627)
5. **Unsupported revision.** Prior-version approval and verification records never cast to current authority; current calls on them return the typed unsupported-revision outcome. (REQ-ARCH-815)
6. **Auth changes, C0 slice.** REQ-SEC-626 is a NONE (later) row whose C0 slice is an unexercised path (its Appendix A hook): the view contract carries the auth-change behaviour and a fixture exercises it; no live path is built. (REQ-SEC-626)
7. Authority kit cases for T74's kit.

## Out of scope

- The pending request, classes, answers and dedupe: T57. Issuance, the grant mint and stage C: T58. Resume-time revalidation: T63.
- The surfaces that render `ApprovalView`: T96 (headless and CI) and T110 (plain interactive, 1b). The authority kit and docs page: T74.
- Later slices: rich and web surfaces and ACP (C1), and the C1 slices of REQ-SEC-609, -614, -626 and -627 (hand-off §5.1).
- The live closures: LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — Each supported scope form normalizes to one canonical display (snapshot per form), with deny-overrides and exclusions shown; a preview whose policy, compiler, preset, workspace or fidelity digest changes before commit is refused (one fixture per digest). (REQ-SEC-602, REQ-SEC-603) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Approvals are reachable only through list, watch and answer; no code path issues a server-initiated permission request (static check); the answer handle cannot be obtained outside the mediator (API test); the decider identity comes from the authenticated session, and a client-supplied identity is ignored. (REQ-SEC-609, REQ-SEC-614) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The `ApprovalView` contract suite runs against each C0 surface adapter with identical results for scope, deny and preview; a stray Enter and a pasted answer without a deliberate action approve nothing; an unavailable route, an uncertain clock, a failed append and absent enforcement each yield a typed refusal, hold or deadline denial. (REQ-SEC-625, REQ-SEC-624) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A view shows a historical approval and a current dispatch refusal as separate items; reconciling an uncertain operation id returns its recorded result and never issues a second approval. (REQ-SEC-627) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A store fixture holding an approval record at a prior contract revision returns the typed unsupported-revision outcome on approval and consumption calls, and confers no authority. (REQ-ARCH-815) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A fixture auth-change event disables controls, clears previews, discards old-generation data, requires reauthentication before any control is re-enabled (with the fixture's reauthentication failing, the controls stay disabled) and refreshes state through the view contract. This NONE (later) row closes at fixture-verified in round 1 and is listed as not live-verified. (REQ-SEC-626) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-602, -603, -609, -614, -624 and -627 on LV-04 (T115, 1b); REQ-SEC-625 on LV-04 at GATE-LIVE-1 only (T115, 1b); the HOST row REQ-ARCH-815 on LV-04 at GATE-LIVE-1 only (T115, 1b), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-602 and -625 on LV-04 by INJ-04g (answers through each surface, including a stray Enter, a paste, an expired and an already-resolved request, and a grant revoked while displayed); REQ-SEC-603 by INJ-04o (a workspace change after preview, before commit); REQ-ARCH-815, re-placed from COMPOSED to HOST, by HOST-04k (current calls on a prior-version record in a patched store copy). AC1, AC3 and AC5 cover the same branches at fixture layer. The live condition itself is owed to T115 and recorded by this contract's leg-closure record AC. (REQ-SEC-602, REQ-SEC-603, REQ-SEC-625, REQ-ARCH-815) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADR: SD-119. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-815
REQ-SEC-602
REQ-SEC-603
REQ-SEC-609
REQ-SEC-614
REQ-SEC-624
REQ-SEC-625
REQ-SEC-626
REQ-SEC-627

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (history, receipts and earlier approvals never confer current authority), **one ledger identity**, **reserved strings** (`heniochos/approval-continuation@4`), **live-first acceptance**, **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-119 ApprovalMediator, PolicyAuthoring and ApprovalView contracts.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-104 (T29); SD-106 (T30); SD-110 (T31); SD-117 (T57).
- **Anchors to re-confirm at build time:** S7:660–685 (the row anchors); X2:907.
- **Open questions and gaps:**
  - Gap MAP-AUTH R12 (class 2): this ticket owns the `ApprovalView` contract; T96 and T110 render it.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-04g, INJ-04o and HOST-04k (AC8); nothing in this ticket is withheld.
