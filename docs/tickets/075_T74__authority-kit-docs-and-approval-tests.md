# T74 — Authority kit, docs and approval tests

- **Sequence:** 75 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T56, T62, T63, T70
- **Run:** `implement-spec spec=docs/tickets/075_T74__authority-kit-docs-and-approval-tests.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 980 changed lines excl. generated/fixtures

## Goal

Close the `authority` part as a standalone, separately adoptable part: its conformance kit (S0–S4) and docs page, a smallest adopter with no kernel, the public standalone ports for policy authoring, approval mediation and flow facts, a surface-parameterized approval and revocation test suite, the C0 refusal of release actions, and the engineered review record of the part's threat model, claim tiers and residuals.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-811](../2_canonical_spec.md#req-req-arch-811)
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-PLAT-420](../2_canonical_spec.md#req-req-plat-420)
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-SEC-205](../2_canonical_spec.md#req-req-sec-205), [REQ-SEC-608](../2_canonical_spec.md#req-req-sec-608), [REQ-SEC-644](../2_canonical_spec.md#req-req-sec-644), [REQ-SEC-700](../2_canonical_spec.md#req-req-sec-700), [REQ-SEC-701](../2_canonical_spec.md#req-req-sec-701), [REQ-SEC-709](../2_canonical_spec.md#req-req-sec-709), [REQ-SEC-733](../2_canonical_spec.md#req-req-sec-733), [REQ-SEC-734](../2_canonical_spec.md#req-req-sec-734)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table (the `authority` part, its kit, its C0 slice and the read-only command preset item that Amendment 1 adds); [§3.6](../2_canonical_spec.md#s3-6) (the review and later NONE groups); [§3.10](../2_canonical_spec.md#s3-10) (acceptance layers).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entry E017 (A-14, `heniochos/preset/readonly-commands@1`; operator answer OQ-11).
- **Leg amendment:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`, the LV-04 row for INJ-04g (spec [§3.4.2](../2_canonical_spec.md#s3-4-2)).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L7:814 (`docs/design/L7_test_strategy_ci.md`)
  - S3:1457 (`docs/design/S3_authority_capabilities.md`)
  - S5:449, :450, :458, :482, :483 (`docs/design/S5_injection_ifc.md`)
  - S7:666, :702 (`docs/design/S7_approvals_policy.md`)
  - X2:903 (`docs/design/X2_scenario_walks.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T19 (SD-048: `StandaloneKit` and the stage runner); T49 (SD-112: `createAuthority`, `admit`, `RunAuthority`, `AdmissionRefusal`); T62 (SD-119: `ApprovalMediator`, `PolicyAuthoring` and `ApprovalView`); T56 (the presets, including the adopted read-only command preset); T63 (revalidation and resume-time authority); T70 (labels, flow facts and content release).

## In scope — deliverables

1. **The `authority` kit and smallest adopter.** S0–S4 on T19's runner, and a standalone example: a hand-rolled loop with an in-memory decision sink that gets recorded decisions, a floor and call-bound approvals, with `contracts` as the only dependency, injected seams only and resource-bound handles. (REQ-SEC-205)
2. **Standalone ports.** Policy authoring and approval mediation (T62's contracts) and the flow-fact and guard contracts (T70's) exported as public standalone ports with no kernel, reference-client or model-SDK dependency, each exercised by the kit. (REQ-SEC-608, REQ-SEC-709)
3. **Approval and revocation test suite.** A surface-parameterized suite over T62's `ApprovalView` and mediation contracts that clears stale plaintext and control state and reconciles authorized receipts without replaying an approval, run here against an in-memory surface fixture; C0 slice only. (REQ-PLAT-420)
4. **Release-action refusal (C0 slice).** A release action without its own exact authority and tool profile is refused with a typed reason, distinct from run grants; an ambiguous publication or tag outcome is held, never retried. No C0 path performs a release. (REQ-ARCH-811)
5. **Docs page and review record.** The `authority` docs page with its threat model per admitted profile, the C0/C1/C2 claim tiers kept distinct in the API and in claims, the hosted-flow claims it refuses with the residuals it retains, the claim-advancement rule by evidence layer, and the open approval-fatigue observation with the adopted read-only command preset as LV-04's comparison arm (A-14). (REQ-SEC-644, REQ-SEC-700, REQ-SEC-701, REQ-SEC-733, REQ-SEC-734)

## Out of scope

- `createAuthority` and compile: T49; `decide` and the brand: T55; the presets themselves, including `heniochos/preset/readonly-commands@1`: T56; approval stages A to C: T57, T58; authoring and mediation implementations: T62; revalidation: T63; labels, flow facts and content release: T70.
- The real approval surfaces: the headless client T96 and the plain terminal T110 (1b). Their live runs through this suite's scenarios are LV-04's INJ-04g (T115, 1b).
- The keystore kit: T50. The LV-11 entry point and CI-11a wiring: T1, T106.
- Later slices: REQ-PLAT-420's C1 slice; REQ-SEC-701's C1 restricted compositions and C2 flow enforcement; REQ-SEC-709's C2 rules; REQ-SEC-644's C1 slice; REQ-SEC-733's C2 slice; REQ-SEC-734's C1–C2 layers (hand-off §5.1).
- No release, publication or tag happens in round 1 (REQ-ARCH-1210; hand-off §4.10).

## Acceptance criteria

- [ ] AC1 — The `authority` kit passes S0–S4 on T19's runner: a broken policy yields a typed refusal, decisions land in an in-memory sink, approvals are bound to the call, and runtime input never lowers the floor; the package's only workspace dependency is `contracts`, and no kernel import exists (T8's graph check). (REQ-SEC-205) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The standalone example runs from a packed tarball with a hand-rolled loop and an in-memory sink and records a decision, the floor and a call-bound approval; a test shows a tool acting only through a resource-bound handle and a grant naming its resource and rights together. (REQ-SEC-205) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The authoring, mediation and flow-fact and guard ports are public exports in the API report; a consumer fixture imports each with no kernel, reference-client or model-SDK dependency and exercises it through the kit. (REQ-SEC-608, REQ-SEC-709) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The approval and revocation suite runs against the in-memory surface fixture: after a revocation and after an answered request, no stale plaintext or control state remains displayed, and receipt reconciliation re-reads the authorized receipt without re-issuing or replaying the approval (a counter of issued approvals is unchanged). (REQ-PLAT-420) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A release action under run grants or under optimizer approval is refused with a typed reason; one with an ambiguous publication or tag outcome is held pending reconciliation and never retried; no code path publishes. (REQ-ARCH-811) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Review: the docs page states the attacker-controlled surfaces, assets, principal-intent boundary, TCB and residual side channels for each admitted profile; the C0, C1 and C2 claim tiers are distinct in the API report and in the page's claims; the page refuses stronger hosted flow claims and keeps the provider-only resolver and fronting residuals and the implicit and temporal residuals; every claim names its evidence layer and leaves unrun gates open; the approval-fatigue observation is listed open until LV-04 runs, with the read-only command preset as its comparison arm (A-14). Recorded as an engineered review, listed as not live-verified. (REQ-SEC-644, REQ-SEC-700, REQ-SEC-701, REQ-SEC-733, REQ-SEC-734) *(agentic · layer: engineered)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the CI rows REQ-SEC-205, -608 and -709 on LV-11's CI-11a, kit stage S2, over the composed build's artifacts (T121 at GATE-LIVE-1); REQ-PLAT-420 on LV-04 under its Amendment 1 condition INJ-04g, answers through both real surfaces (T115, 1b, at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — NONE rows: REQ-ARCH-811 closes at fixture-verified (later group); REQ-SEC-644, -700, -701, -733 and -734 close at engineered review (review group). The round-1 exit report lists all six as not live-verified, and none is claimed live. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-811
REQ-PLAT-420
REQ-SEC-205
REQ-SEC-608
REQ-SEC-644
REQ-SEC-700
REQ-SEC-701
REQ-SEC-709
REQ-SEC-733
REQ-SEC-734

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule; `authority` is in the standalone-required set), **enforced safety by default** (current authority; no bypass by acknowledgement), **live-first acceptance** (kits alone never close a C0 row; NONE rows listed as not live-verified), **reserved strings** (the preset id exactly as registered), **out of scope** (no publication), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-048 (T19); SD-112 (T49); SD-119 (T62).
- **Anchors to re-confirm at build time:** S3:1457, S3:1273 (the adopted preset), S5:449, :450, :458, :482, :483, S7:666, :702, X2:903, L7:814.
- **Kit:** the `authority` kit (S0–S4) and its docs page are this ticket's (MAP-AUTH AUTH-12). REQ-KRN-221 pulls them before GATE-LIVE-0, where T106 runs CI-11a over every kit.
- **Open questions and gaps:**
  - OQ-11 (answered A; A-14): the preset is adopted as written; T56 records its use and this ticket's review record names it as LV-04's comparison arm (AC6). Nothing is withheld.
  - OQ-02 (answered Mixed; A-07): REQ-PLAT-420's LV-04 condition is INJ-04g, at GATE-LIVE-1 only (AC7).
  - No map gap touches these rows.
