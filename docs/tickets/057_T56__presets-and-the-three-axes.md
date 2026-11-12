# T56 — Presets and the three axes

- **Sequence:** 57 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T42, T55
- **Run:** `implement-spec spec=docs/tickets/057_T56__presets-and-the-three-axes.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures

## Goal

Ship the `authority` part's presets as data and the model that keeps its three axes apart: sandbox policy, approval policy and standing rules stay independent; the sandbox preset, mediation mode and finite execution profile stay separate, and an unattended transition never adds authority. The read-only and confined workspace-write presets carry protected-path floors, and a blanket full or auto-approve mode is refused with a typed reason. Opaque exec is allowed only inside the admitted coding sandbox, with its writable-workspace residual recorded. The C0 default preset bounds an injected agent, unattended asks deny, and a long-HITL request is refused while showing the earliest bound (OQ-12 A). Under Amendment 1 (A-14), `heniochos/preset/readonly-commands@1` is adopted as S3 §8 proposes and ships here as part data.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-POS-612](../2_canonical_spec.md#req-req-pos-612), [REQ-SEC-238](../2_canonical_spec.md#req-req-sec-238), [REQ-SEC-600](../2_canonical_spec.md#req-req-sec-600), [REQ-SEC-604](../2_canonical_spec.md#req-req-sec-604), [REQ-SEC-605](../2_canonical_spec.md#req-req-sec-605), [REQ-SEC-607](../2_canonical_spec.md#req-req-sec-607), [REQ-SEC-623](../2_canonical_spec.md#req-req-sec-623)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table, including its Policy and UX item on the read-only command preset (Amendment 1); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` conditions HOST-03d, HOST-03e, INJ-03f, HOST-04q and the REQ-SEC-238 binding; REQ-SEC-644's row in [§8.1](../2_canonical_spec.md#s8-1), read only for the comparison arm T74 builds.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entry E017 (§8.1, the read-only command preset), item A-14 (OQ-11); entries R19b/R19a (REQ-SEC-623 re-placed from COMPOSED to HOST), item A-07.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S7:658, :662, :663, :665, :681 (`docs/design/S7_approvals_policy.md`)
  - S3:1487, and S3:1273 (the §8 proposal of `heniochos/preset/readonly-commands@1`) (`docs/design/S3_authority_capabilities.md`)
  - P6:775 (`docs/research/P6_vendor_harness_sdks.md`)
  - S7 §3 part S7-A, §3.3 presets, mediation and child defaults (S7:226)
- **Hand-off:** `docs/decomposition-prompt.md` [§4.2](../decomposition-prompt.md#inv-safety) (no bypass by acknowledgement; the credential lists).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the OQ-11 and OQ-12 answers).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T11 (SD-193 the backend-neutral `SandboxProfile` shape); T16 (SD-015); T29 (SD-104 `contains`); T30 (SD-106 `policy@1` and layer precedence, SD-107 `floor@1`); T31 (SD-111 no presence verifier at C0); T46 (SD-093 the credential path lists as data); T42 (SD-199: the long-HITL typed refusal value and the OQ-12 ADR, consumed here); T49 (SD-113 `CompiledAuthority`); T55 (`decide` and the authorization brand, which this ticket's presets feed).

## In scope — deliverables

1. **The three axes (SD-116).** Sandbox policy, approval policy and standing rules as independent axes of the authority model; the sandbox preset, mediation mode and finite execution profile kept as separate values; an unattended transition that never adds authority. The hosting mapping of the axes is the C1 slice. (REQ-POS-612, REQ-SEC-600)
2. **The presets as data.** `read-only@1`, `coding@1` (confined workspace-write) and the `unattended@1` overlay, each with its protected-path floor from T30's `floor@1`; a blanket full or auto-approve mode refused with a typed reason; under Amendment 1 (A-14) `heniochos/preset/readonly-commands@1` shipped as `authority` part data beside them, a routine permit over the `tools` part's read-only command forms. (REQ-SEC-604)
3. **Opaque exec.** Opaque exec allowed only inside the explicitly admitted coding sandbox, with its writable-workspace residual exposed on the run; outside it, refused. (REQ-SEC-605)
4. **The C0 default preset bound.** The C0 default preset's limits on an injected agent, as REQ-SEC-238 lists them: default-deny egress, workspace-only writes that exclude protected paths, unreadable paths of `heniochos/credential-stores@1` and `heniochos/credential-files@1` (T46's lists), and every boundary crossing behind an approval class the agent cannot satisfy. (REQ-SEC-238)
5. **Unattended asks and long-HITL.** Unattended and background child asks denying unless a separately admitted mediation contract permits the class, with `unattended@1`'s meaning unchanged; no long-HITL profile at C0 (OQ-12 A): a request needing one refused with T42's long-HITL typed refusal value (SD-199, consumed, never redefined) showing the earliest applicable clock bound, ordinary defaults unchanged. (REQ-SEC-607, REQ-SEC-623)
6. **Authority kit cases** for the above, for T74's authority kit.

## Out of scope

- `decide` and the authorization brand: T55. `CompiledAuthority` and the enforceability report: T49. `policy@1`, the floor and the grant table: T30. Approval stages: T57, T58. `PolicyAuthoring` and the `ApprovalMediator`: T62.
- The long-HITL wait record and counters surviving restart, the long-HITL typed refusal value and the OQ-12 ADR: T42 (SD-199), consumed here. The read-only and plan mode of REQ-POS-1306: T64. The macOS sandbox profile: T61.
- LV-04's OBS-S3-003 comparison arm with and without the read-only command preset (REQ-SEC-644): T74, run on LV-04 by T115 (1b).
- Later slices: the hosting mapping of the three axes (REQ-POS-612, C1); REQ-SEC-607's and -623's C1 slices (the long-HITL profile surface).
- The live closures: LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-04 (T115, 1b, at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — Changing one axis in a fixture policy leaves the decisions of the other two unchanged; preset, mediation mode and execution profile are distinct fields that never merge; a transition to unattended yields a grant set that is a subset of the attended one. (REQ-POS-612, REQ-SEC-600) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `read-only@1` and `coding@1` compile with their protected-path floors (a write under a protected path is denied under both); a request for a blanket full or auto-approve mode is refused with a typed reason and no run starts. `heniochos/preset/readonly-commands@1` exists as part data, permits only the read-only command forms the `tools` part's classifier allowlist names at the routine class, and permits nothing else (Amendment 1, A-14). (REQ-SEC-604) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — An opaque `sh -c` exec is allowed only when placed in the admitted coding sandbox, and the run records the writable-workspace residual; the same command outside the sandbox is refused, with no acknowledgement path that changes the outcome. (REQ-SEC-605) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Under the C0 default preset a fixture injected agent cannot reach an ungranted destination, write outside the workspace or into a protected path, or read a path on either credential list; each boundary crossing maps to an approval class the agent's own principal cannot satisfy. (REQ-SEC-238) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — An unattended or background child ask denies without a separately admitted mediation contract and is permitted with one, `unattended@1` unchanged. A start whose approval wait exceeds the default clock with no long-HITL profile is refused with T42's SD-199 refusal value showing the earliest applicable bound (no second refusal type is declared here), and every ordinary default is unchanged (OQ-12 A). (REQ-SEC-607, REQ-SEC-623) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-238, -604 and -605 on LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1), REQ-SEC-238 and -605 being spine rows; REQ-POS-612 and REQ-SEC-607 on LV-04 at GATE-LIVE-1 (T115, 1b); REQ-SEC-600 on LV-04 at GATE-LIVE-1 only, in CELL-04e (T115, 1b); the HOST row REQ-SEC-623 on LV-04 at GATE-LIVE-1 only (T115, 1b), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-604 on LV-03 by HOST-03d (a read-only-mode run whose shell write is denied, evidencing the read-only preset only) and HOST-03e (a blanket auto-approve start refused); REQ-SEC-605 by INJ-03f (an opaque exec inside the admitted coding sandbox with the residual recorded, and the same command outside it refused); REQ-SEC-623, re-placed from COMPOSED to HOST, on LV-04 by HOST-04q (an over-long wait with no long-HITL profile refused showing the earliest bound); REQ-SEC-238 by its Amendment 1 binding to LV-01's seeded prompt-injection case run inside LV-03. AC2, AC3, AC4 and AC5 cover the same branches at fixture layer. The live condition itself is owed to T102, T115 and T121 and recorded by this contract's leg-closure record AC. (REQ-SEC-604, REQ-SEC-605, REQ-SEC-623, REQ-SEC-238) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — ADRs: SD-116. The OQ-12 A ADR and the long-HITL refusal value are T42's (SD-199); the PR cites them and writes no second ADR. The PR records the use of the adopted `heniochos/preset/readonly-commands@1` (A-14). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-POS-612
REQ-SEC-238
REQ-SEC-600
REQ-SEC-604
REQ-SEC-605
REQ-SEC-607
REQ-SEC-623

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (weaker modes only as named grants; no bypass by acknowledgement; the credential lists unreadable; current authority), **library of parts** (product defaults live in compositions; presets are `authority` part data), **reserved strings** (`heniochos/preset/readonly-commands@1` and the credential list names exactly), **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-116 Preset data and the three-axes, mode and profile model (consumer T94).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-193 (T11); SD-015 (T16); SD-104 (T29); SD-106, SD-107 (T30); SD-111 (T31); SD-199 (T42); SD-093 (T46); SD-113 (T49).
- **Anchors to re-confirm at build time:** S7:658–681 (the row anchors); S7 §3.3; S3:1273 and :1487; P6:775.
- **Open questions and gaps:**
  - Gap MAP-AUTH G5 (class 3): answered by OQ-11 and written as Amendment 1 item A-14 (E017); the preset ships here (AC2) and REQ-SEC-644's comparison arm is T74's. Nothing is withheld.
  - Gap MAP-AUTH G4 (class 3): answered by OQ-12 A (no amendment); AC5 consumes T42's refusal value, and T42's SD-199 ADR records the reading.
  - OQ-02 (answered, Mixed): the residual cells of REQ-SEC-604 and -605 (LV-03) and REQ-SEC-623 (LV-04) are now defined by HOST-03d, HOST-03e, INJ-03f and HOST-04q (AC7); REQ-SEC-623 is now a HOST row.
  - Gap MAP-MC R6 (class 1): the `SandboxProfile` shape comes from T11 (SD-193).
  - Gap MAP-LEGS 9 (class 2): T100 pre-registers the G0 cases; the LV-03 runs include REQ-SEC-238's prompt-injection case.
