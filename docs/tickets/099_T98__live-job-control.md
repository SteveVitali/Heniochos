# T98 — Live-job control

- **Sequence:** 99 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94
- **Run:** `implement-spec spec=docs/tickets/099_T98__live-job-control.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures

## Goal

Build `testkit`'s live-job control, through which every paid or credentialed job of the round runs: a `JobPlan` admitted by `admitJob` and run by `runJob` only under explicit authorization, with named credentials recorded by presence, priced worst-case and aggregate reservations against the cap, hard limits per call, trial, job and aggregate, an unknown-cost hold, per-gate release and STOP-PAID; children run with an isolated HOME and an environment-name allowlist. It also provides the standalone witnesses S-HR1 and S-HR2.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-KRN-223](../2_canonical_spec.md#req-req-krn-223)
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-PLAT-413](../2_canonical_spec.md#req-req-plat-413), [REQ-PLAT-414](../2_canonical_spec.md#req-req-plat-414), [REQ-PLAT-415](../2_canonical_spec.md#req-req-plat-415)
- **Spec sections:** [§4.2](../2_canonical_spec.md#s4-2) and [§4.4](../2_canonical_spec.md#s4-4) section text above their tables (the `testkit` part and its C0 slice); [§3.8](../2_canonical_spec.md#s3-8) (the round-1 budget, per-gate release and the synthetic-fixture rule for pre-G0 provider fixtures).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K7:1323 (`docs/design/K7_composition_definitions.md`)
  - L7:807, :808, :809 (`docs/design/L7_test_strategy_ci.md`)
  - L7 §4.1, the live-job and fixture rules re-confirmed here (`docs/design/L7_test_strategy_ci.md`; gaps MAP-F R-9, MAP-MC R3)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T10 (SD-176: the spawn-environment contract and `PlacementCredentials`); T17 (SD-043: the evidence vocabulary); T18 (SD-047: the bare loop and seam fakes); T44 (SD-088: the recorded-exchange fixture format); T61 (SD-095: the macOS spawn environment); T92 (SD-163: the `local-task` runner); T94 (SD-164, SD-182: the `sdk` composition and the custody and broker sidecar entry point).

## In scope — deliverables

1. **Job admission and limits (SD-054).** `JobPlan`, `admitJob` and `runJob`: a paid job admitted only with explicit authorization and named credentials recorded as `provided: yes/no`; a priced worst-case reservation per job and an aggregate reservation against the round's cap, released per gate; hard limits per call, trial, job and aggregate; an unknown cost held and reconciled, never counted as zero; STOP-PAID honoured before every paid step. (REQ-PLAT-414)
2. **Isolated children (SD-054).** CI and participant children run with an isolated HOME and an explicit allowlist of environment names (T61's spawn environment), model keys reached only through the broker or API-key authentication (T94's sidecar), and no secret in a log or an argument. (REQ-PLAT-415)
3. **Standalone witnesses.** S-HR1: a hand-rolled bare loop adopting only `ledger`, `sandbox` and `evals`, with no decision point so every weakening request is refused, a ledger store and one recorded score, loading no kernel or composer module; S-HR2: `budget` and `authority` adopted the same way, with fixtures. (REQ-KRN-223)
4. **The round's finite job manifest.** The finite manifest of jobs over which the live core runs (a real model, the local fail-closed sandbox, the durable ledger and one eval), naming its standalone and composed witnesses. (REQ-PLAT-413)
5. **The `testkit` module section** of the docs page for live-job control. (REQ-PLAT-414)

## Out of scope

- The leg harness, G0 case pre-registration and the claim report: T100; every leg ticket's runs: T101 to T107, T115 to T121. Releasing money or pushing to a runner: the HUMAN rows (HUMAN-H1 to HUMAN-H7).
- The budget part's runtime guard: T36, T43. The broker and secret broker: T59, T60. The evidence model: T17.
- Later slices: C1 job kinds and hosted runners (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-05 (T104; T121), LV-10 (T105; T121), LV-09 (T118, 1b).

## Acceptance criteria

- [ ] AC1 — `admitJob` refuses a job without explicit authorization, with an unnamed credential or without a priced worst case; a job whose worst case would pass the aggregate reservation is refused; each limit (call, trial, job, aggregate) stops its job with a typed result; a cost the price table cannot settle holds the job; with STOP-PAID present, no paid step starts; records hold credential presence only. Every fixture is synthetic or a recorded exchange, and no paid call runs in this ticket (spec §3.8). (REQ-PLAT-414) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A child's environment holds only the allowlisted names and an isolated HOME; a secret placed in the parent environment reaches neither the child's environment nor its argv nor any log (fake-credential canaries); the model key is reachable only through the broker path. (REQ-PLAT-415) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — S-HR1 runs over a recorded exchange with only `ledger`, `sandbox` and `evals` loaded (a module-load check finds no kernel or composer), a weakening request is refused for want of a decision point, and one score is recorded; S-HR2 passes with fixtures. (REQ-KRN-223) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The job manifest is finite and enumerable, lists the live core's four parts and names S-HR1 as the standalone witness and the reference-agent run as the composed one; a job outside the manifest is refused. (REQ-PLAT-413) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-PLAT-413 on LV-01 (T101 at GATE-LIVE-0, counted there as in Q-56; T121 at GATE-LIVE-1), its standalone-witness clause closing only at GATE-LIVE-1 on LV-09 (T118, 1b); REQ-PLAT-414 on LV-10 (T105; T121); REQ-PLAT-415 on LV-05 (T104; T121); REQ-KRN-223 on LV-09 at GATE-LIVE-1 only (T118, 1b). Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-223's refusal clause by INJ-09a (a weakening request with no decision point, in the existing LV-09 runs); S-HR2 stays fixture-verified; AC3 covers it at fixture layer. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC6 — ADR: SD-054. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-223
REQ-PLAT-413
REQ-PLAT-414
REQ-PLAT-415

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (standalone witnesses with no kernel), **enforced safety by default** (no weakening without a decision point), **secrets** (presence only; no value in an environment, argv or log), **live-first acceptance** (no paid call outside a released leg), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-054 JobPlan admission, caps, reservations against the cap, per-gate release, STOP-PAID, isolated environment.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-176 (T10); SD-015 (T16); SD-043 (T17); SD-047 (T18); SD-088 (T44); SD-095 (T61); SD-163 (T92); SD-182 (T94).
- **Anchors to re-confirm at build time:** K7:1323; L7:807–809 (the row anchors); L7 §4.1.
- **Kit:** none of its own; it adds the live-job section of the `testkit` docs page.
- **Paid execution:** this ticket is `offline-only`; it builds the controls, and each paid job still waits on its own HUMAN-row release (hand-off §7.7).
- **Open questions and gaps:**
  - Gaps MAP-F R-9, MAP-MC R3 and MAP-LEGS item 4 (class 1): pre-G0 provider fixtures are synthetic or come from released legs (spec §3.8); this PR re-confirms L7 §4.1 (AC1).
  - Gap MAP-F R-4 (class 2): this ticket lands late, after the real parts it witnesses.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-09a for REQ-KRN-223 (AC5); nothing here is withheld.

> Amended 2026-11-29: SD-182, the custody+broker sidecar entry point that this ticket names as T94's, and "T94's sidecar" in deliverable 2, are T94a's. T94a is the run-time insert at chain row 95a of `00_MANIFEST.md` (`095a_T94a__sidecar-entry-and-policy-reader.md`; see that manifest's `## Plan extensions` line of 2026-11-29T19:27:24Z). They moved by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`). Read T94a's SD-182 ADR for the sidecar a child's model keys reach through the broker. SD-164 stays T94's. Nothing else here changes.

> Amended 2026-11-29: this ticket also depends on T94b, the run-time insert at chain row 95b of `00_MANIFEST.md` (`095b_T94b__live-core-assembly-and-start-order.md`; see that manifest's `## Plan extensions` line of 2026-11-29T22:43:28Z). By the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), the `sdk` composition's assembly moved from T94 to T94b. Where this ticket names T94 (SD-164) as the source of the live core that deliverable 4's job manifest runs over (a real model, the local fail-closed sandbox, the durable ledger), read T94b's ADR for the composition's fields, and T94i's for its one eval. The model keys reached only through the broker (deliverable 2) take T94b's brokered model route over T94a's sidecar (SD-182). Nothing else here changes.

> Amended 2026-11-30: this ticket also depends on T94c, the run-time insert at chain row 95c of `00_MANIFEST.md` (`095c_T94c__composed-run-start-and-admission.md`; see that manifest's `## Plan extensions` line of 2026-11-30T04:38:53Z). By the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`) amends it, the composed run's start moved from T94 to T94c. Where deliverable 4's live core runs "the local fail-closed sandbox", read T94c's ADR: a composed run is admitted only through `createAuthority` over the run's macOS sandbox, a placement whose probe does not enforce every dimension is refused, and every command carries the run's decision point's authorization. Nothing else here changes.

> Amended 2026-12-12: by the coordinator's ruling 1 for T98 of 2026-12-12 (`2026-12-12-T98-ruling-1.txt`, a gitignored work file, SHA256 `6a12b18c0079d78d527923572dbacc60bdb430eada47406ec035035f704fa2cd`, points 1 and 7), this ticket's deliverable 3 (the standalone witnesses S-HR1 and S-HR2, with their runner), AC3 and REQ-KRN-223 (its PR stamp, and AC5's row for it: LV-09 at GATE-LIVE-1 only, T118, 1b, with Amendment 1's INJ-09a, S-HR2 staying fixture-verified) are T98a's, the run-time insert at chain row 99a of `00_MANIFEST.md`, after this ticket (`099a_T98a__standalone-witnesses.md`; see that manifest's `## Plan extensions` line of 2026-12-12T07:12:41Z). Its plan check priced the whole contract at about 2,550 changed lines at 3.4 times (about 2,175 at 2.9), past its 1,100-line budget read at 1.75 times (about 1,925). Deliverable 4 still names S-HR1 as the round's standalone witness, by id, and T98a binds that name to `examples/witnesses/s-hr1.ts` (ADR-385). D-T98-4 routes each moved item. REQ-KRN-223 stays indexed to this ticket (form A). Nothing else here changes.
