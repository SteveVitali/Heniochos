# T49 — createAuthority, compile and enforceability

- **Sequence:** 50 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T47
- **Run:** `implement-spec spec=docs/tickets/050_T49__createauthority-compile-and-enforceability.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 970 changed lines excl. generated/fixtures

## Goal

Give `authority` its C0 entry point. `createAuthority` and `admit` record `authority.grants.bound` in the run header. One compile per grant-set version produces the monitor table, a backend-neutral `SandboxProfile` instance per placement and the egress policy, all stamped with the grant-set digest, and every absent field compiles to deny. An enforceability check judged against the sandbox probe refuses anything that cannot be enforced, including when a backend is absent. Every compiled profile denies the custody directory and the other paths REQ-SEC-438 lists.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-POS-518](../2_canonical_spec.md#req-req-pos-518)
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-SEC-215](../2_canonical_spec.md#req-req-sec-215), [REQ-SEC-216](../2_canonical_spec.md#req-req-sec-216), [REQ-SEC-240](../2_canonical_spec.md#req-req-sec-240)
  - [§8.2](../2_canonical_spec.md#s8-2): [REQ-SEC-438](../2_canonical_spec.md#req-req-sec-438)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table (admission, compile and the C0 engine); [§8.2](../2_canonical_spec.md#s8-2) section text (custody and the paths every profile denies); [§2.5](../2_canonical_spec.md#s2-5) invariant 2 (current authority).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P5:721 (`docs/research/P5_batteries_harness_libraries.md`)
  - S3:1479, :1480, :1495 (`docs/design/S3_authority_capabilities.md`)
  - S4:1432 (`docs/design/S4_credentials_egress.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the OQ-03 record).
- **Earlier tickets:** T3 (SD-175); T11 (SD-193: the backend-neutral `SandboxProfile` shape); T23 (SD-058: header group order and `RunHeader`); T29 (SD-104: `contains` and normal forms); T30 (SD-106, SD-107, SD-108, SD-109: `policy@1`, `floor@1`, the grant table, the authority kinds); T46 (SD-090: the probe and capability record); T47 (SD-099: `egress-policy@1` and its matcher).

## In scope — deliverables

1. **`createAuthority` and `admit` (SD-112).** The factory, `RunAuthority` and typed `AdmissionRefusal`; `authority.grants.bound` written in the header group at admission, in the order T23 fixes.
2. **One compile per version (SD-113).** For each grant-set version, one compile producing the monitor table, one `SandboxProfile` instance per placement (base plus per-authorization extensions) and the egress policy, each stamped with the grant-set digest; an absent field compiles to its deny value. (REQ-SEC-215)
3. **Enforceability.** The check at admission and on every grant-set change, with the four issue codes REQ-SEC-216 names, judged per dimension against the probe; any issue refuses; a policy that cannot be enforced on a granted capability, including one supplied through a factory, refused at configuration time. (REQ-SEC-216, REQ-POS-518)
4. **Backend absent.** Exec admitted only when the bound backend's probe reports enforcement on every dimension the profile uses; a backend that disappears or is absent refuses runs; the C1 and C2 fallbacks are not built, and the per-call human-interactive fallback is unavailable at C0 with a typed refusal. (REQ-SEC-240)
5. **Custody denial.** Every compiled profile denies the custody directory, the keystore, macOS keychain services, the session bus and unapproved Unix sockets on Linux, and other processes' memory and environment; the probe asserts each unreachable. (REQ-SEC-438)
6. Authority kit cases for T74's kit.

## Out of scope

- `decide`, the branded `Authorization` and the census verifier: T55. Presets and the three axes: T56. Approvals: T57, T58.
- The policy parse, layers, floor and grant table: T30. Capability scopes: T29. The sandbox probe and backends: T46, T61. Egress presets and the matcher: T47.
- Custody paths as data: T32 (argued in the plan: the deny is this ticket's REQ-SEC-438).
- Later slices: the remote (C1) and local VM (C2) fallbacks and REQ-SEC-240's later slice (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-03 (T102; T121).

## Acceptance criteria

- [ ] AC1 — `admit` on a valid grant set writes `authority.grants.bound` in the header group in T23's order and returns a `RunAuthority`; invalid input returns a typed `AdmissionRefusal`. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Compiling one grant-set version yields exactly the three artifacts, each stamped with the same grant-set digest; a second compile of the same version is served without recompiling (compile counter); one profile instance per placement; deleting any field from the input compiles that field to deny (table-driven over every field). (REQ-SEC-215) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Each of the four enforceability issues is produced by a fixture probe and refuses with its code, at admission and after a grant-set change. (REQ-SEC-216) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — OQ-03 item 1 extra check: path rules granted alongside an unconfined shell, and a capability supplied through a factory that the bound backend cannot enforce, are both refused at configuration time with a typed reason. (REQ-POS-518) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — With the backend reported missing (macOS `sandbox-exec` absent; Windows with no helper) exec is refused; a request for the human-interactive fallback is refused as unavailable at C0. (REQ-SEC-240) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Every compiled profile carries the REQ-SEC-438 denies (snapshot over the generated profiles), and the probe fixture reports each target unreachable; a mutant profile missing one fails. (REQ-SEC-438) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-215 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-SEC-438 on LV-03 (T102; T121); the HOST rows REQ-POS-518, REQ-SEC-216 and -240 on LV-03, bound to the composed run's build and stores (SR-03; T102, T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — ADRs: SD-112 and SD-113. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-POS-518
REQ-SEC-215
REQ-SEC-216
REQ-SEC-240
REQ-SEC-438

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (deny-first; fail-closed when enforcement cannot be established; current authority), **library of parts** (`authority` is standalone-required; per-placement instances of the `contracts` shape), **one ledger identity** (`authority.grants.bound` in the header group), **reserved strings** (`capability@2`), **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-112 createAuthority, admit, RunAuthority, AdmissionRefusal; SD-113 CompiledAuthority: MonitorTable, per-placement SandboxProfile instances (shape: F-5), EgressPolicy, EnforceabilityIssue codes, protected and deny paths.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-193 (T11); SD-015 (T16); SD-058 (T23); SD-104 (T29); SD-106, SD-107, SD-108, SD-109 (T30); SD-090 (T46); SD-099 (T47).
- **Anchors to re-confirm at build time:** S3:1479, :1480, :1495; S4:1432; P5:721.
- **Open questions and gaps:**
  - OQ-03 item 1 (answered, no amendment; gap MAP-F G-6): REQ-POS-518 is met as the extra check in AC4.
  - Gap MAP-MC R6 (class 1): `CompiledAuthority` holds per-placement instances only; the shape is T11's.
  - Gap MAP-MC R7 (class 2): T60 owns the secret rule and its verifier; this ticket carries the compile hook it consumes.
