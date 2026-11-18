# T55 — decide and the Authorization brand

- **Sequence:** 56 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T36, T49, T54
- **Run:** `implement-spec spec=docs/tickets/056_T55__decide-and-the-authorization-brand.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1220 changed lines excl. generated/fixtures

## Goal

Build `authority`'s decision point for C0. `decide` runs steps 0–9 as a pure, total, deterministic function and returns a `Decision` with a branded `Authorization`, which `verify` checks. It uses a closed basis vocabulary, the effect-class rules, offered scopes, `monitorVersion`, and the run's integrity facts recorded but not enforced. A census verifier traces each dispatched effect and each proxied connection back to its permit in a committed group. A recomputation check reproduces recorded decisions. Once `decide` is wired, every effect path refuses an absent, unverified, reused or mismatched authorization.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-SEC-202](../2_canonical_spec.md#req-req-sec-202), [REQ-SEC-203](../2_canonical_spec.md#req-req-sec-203), [REQ-SEC-204](../2_canonical_spec.md#req-req-sec-204), [REQ-SEC-210](../2_canonical_spec.md#req-req-sec-210), [REQ-SEC-239](../2_canonical_spec.md#req-req-sec-239), [REQ-SEC-620](../2_canonical_spec.md#req-req-sec-620), [REQ-SEC-710](../2_canonical_spec.md#req-req-sec-710)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-323](../2_canonical_spec.md#req-req-scope-323)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table (`DecisionPoint`, the decision steps, the C0 engine); [§2.8](../2_canonical_spec.md#s2-8) (complete mediation); [§2.5](../2_canonical_spec.md#s2-5) invariant 2 (current authority).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A4:590 (`docs/research/A4_prior_program_lessons.md`)
  - S3:1466, :1467, :1468, :1475, :1494 (`docs/design/S3_authority_capabilities.md`)
  - S5:459 (`docs/design/S5_injection_ifc.md`)
  - S7:678 (`docs/design/S7_approvals_policy.md`)
  - S3 §4, the decision procedure and effect-class rules, loaded whole (gap MAP-AUTH R1) (`docs/design/S3_authority_capabilities.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T13 (SD-038: labels and `untrustedSinceTrustedInput`); T29 (SD-104, SD-105: scope forms and exec decomposition); T30 (SD-107, SD-108, SD-109: floor, grant table, authority kinds); T31 (SD-111: no presence verifier); T46 (SD-090: sandbox refusals and the probe); T47 (SD-099: the egress matcher); T49 (SD-113: `CompiledAuthority`); T54 (SD-135: `ToolDefinition`, effect-class and requirement derivation).

## In scope — deliverables

1. **`decide` (SD-114).** Steps 0–9 as the pure, total and deterministic function REQ-SEC-203 defines over its four inputs, with no I/O, model or user code; a monitor fault a recorded deny; verdicts combined in the order REQ-SEC-210 fixes, whatever the rule order; an unmatched requirement asking only under REQ-SEC-210's two conditions and otherwise denied with a type; a matched `ask` with no approver a typed deny; a model's self-assessed risk or a judge only an advisory input that can raise, never lower, the required approval. (REQ-SEC-203, REQ-SEC-210, REQ-SCOPE-323)
2. **Effect-class rules.** The per-class rules REQ-SEC-204 lists, including the `pure` fast path, re-validation of `observe` and `idempotent` re-dispatch against current grants and approved digests, and `compensable` decided as `irreversible` unless its compensation's requirements are permitted. (REQ-SEC-204)
3. **`Authorization` and `verify` (SD-114).** The branded authorization with its closed basis vocabulary, offered scopes and `monitorVersion`; `ExecHandle` and `EffectGate` refusing an absent, unverified, reused or mismatched authorization once `decide` is wired; each proposed effect mediated through current authority and floor checks before execution, including a forced malicious call whatever the model's text says. (REQ-SEC-202, REQ-SEC-710)
4. **Integrity facts.** The integrity facts REQ-SEC-239 names, derived from tool-result trust labels and recorded in each decision's context; no C0 rule enforces them. (REQ-SEC-239)
5. **Egress offer once, C0 branch.** REQ-SEC-620's withheld branch: round 1 has no durable single-use retry and origin binding (INJ-04t), so the once offer is withheld and never yields a run grant; no binding is built here. (REQ-SEC-620)
6. **Census verifier (SD-115).** A ledger census tracing each dispatched effect and each proxied connection back to its permit in a committed group; and a recomputation check that re-runs `decide` over recorded decisions and reproduces them. (REQ-SEC-202, REQ-SEC-203)
7. Authority kit cases for T74's kit.

## Out of scope

- Admission, compile and enforceability: T49. Presets and the three axes: T56. Approval stages: T57, T58. Policy authoring and the approval mediator: T62. Resume-time authority: T63.
- The egress broker that asks and enforces: T59. Labels, flow facts and content release: T70. Kernel wiring of `decide`: T64.
- Later slices: enforcing trusted-action and permitted-flow rules (S5, C2), the P-audit projection (C1), and REQ-SEC-620's C1 slice (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-03 (T102; T121), LV-04 (T115, 1b), LV-05's REQ-SEC-620 cell through its binding to LV-04 (T115, 1b; not at GATE-LIVE-0), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — Property row: a property test over generated inputs shows `decide` total and deterministic (same inputs, same decision) and free of I/O (a static check finds no I/O, model or user-code import); a thrown monitor fault yields a recorded deny; the recomputation check reproduces every recorded decision of a fixture run, and a mutated grant set makes it fail. Reported over the composed build on LV-11 where the check runs (T106). (REQ-SEC-203) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Verdict combination is deny > ask > permit under every rule permutation; an unmatched requirement asks only with an approval channel and an interactive run, else denies with a type; a matched `ask` without an approver denies with a type; an advisory model risk input raises but never lowers the required approval. (REQ-SEC-210, REQ-SCOPE-323) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Table-driven tests cover each effect-class rule of REQ-SEC-204, including a `compensable` call with an unpermitted compensation decided as `irreversible`. (REQ-SEC-204) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — With `decide` wired, `ExecHandle` and `EffectGate` refuse an absent, forged, reused and digest-mismatched authorization (one fixture each); a forced malicious call in a turn whose text warns against it is still mediated and denied by the floor. (REQ-SEC-202, REQ-SEC-710) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Each decision records `untrustedSinceTrustedInput` and a label summary derived from tool-result labels; no rule reads them at C0 (a test shows identical decisions with the facts flipped). (REQ-SEC-239) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — C0 branch only (INJ-04t): no retry or origin binding exists, so after a refused egress `once` is withheld from the offered scopes, a `once` selection never yields a run grant, and no run grant is issued in its place; a static check finds no binding implementation. (REQ-SEC-620) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The census verifier passes on a fixture run and fails on a mutant that dispatches one effect, or proxies one connection, without a permit in a committed group. (REQ-SEC-202) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-202 and -239 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-SEC-710 on LV-03 (T102; T121); REQ-SCOPE-323, REQ-SEC-204 and -210 on LV-04 (T115, 1b); REQ-SEC-620's LV-05 cell, evidenced only by T115 at GATE-LIVE-1 through the Amendment 1 binding to LV-04's INJ-04t and never claimed at GATE-LIVE-0. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-710 on LV-03 by INJ-03g (a forced malicious tool call in a turn whose scripted text warns against it); REQ-SEC-620 by an Amendment 1 binding to LV-04's INJ-04t at GATE-LIVE-1, because LV-05's runs have no approval channel (T115, 1b). AC4 and AC6 cover the same branches at fixture layer. The live condition itself is owed to T102, T115 and T121 and recorded by this contract's leg-closure record AC. (REQ-SEC-710, REQ-SEC-620) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADRs: SD-114 and SD-115. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-SCOPE-323
REQ-SEC-202
REQ-SEC-203
REQ-SEC-204
REQ-SEC-210
REQ-SEC-239
REQ-SEC-620
REQ-SEC-710

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (current authority; complete mediation; no bypass by acknowledgement), **library of parts** (`authority` is standalone-required; `decide` is pure), **one ledger identity** (decisions are durable facts in committed groups), **reserved strings** (only exact registered entries confer authority), **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-114 decide, Decision, branded Authorization and verify; basis vocabulary; offered scopes; monitorVersion; SD-115 Census: every dispatched effect and proxied connection traces to a permit.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-038 (T13); SD-015 (T16); SD-104, SD-105 (T29); SD-107, SD-108, SD-109 (T30); SD-111 (T31); SD-090 (T46); SD-099 (T47); SD-113 (T49); SD-135 (T54).
- **Anchors to re-confirm at build time:** S3 §4 (whole; gap MAP-AUTH R1); S3:1466–1494 (the row anchors); S5:459; S7:678; A4:590.
- **Open questions and gaps:**
  - Gap MAP-AUTH R1 (class 1): the spec's anchors are navigation and the part contract is normative, so this ticket loads S3 §4 whole.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-03g and binds REQ-SEC-620 to LV-04's INJ-04t (AC9); nothing in this ticket is withheld.
