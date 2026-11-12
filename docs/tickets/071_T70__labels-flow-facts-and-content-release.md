# T70 — Labels, flow facts and content release

- **Sequence:** 71 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T59, T66
- **Run:** `implement-spec spec=docs/tickets/071_T70__labels-flow-facts-and-content-release.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1250 changed lines excl. generated/fixtures

## Goal

Give `authority` its C0 information-flow slice: use T13's label type and joins with `untrustedSinceTrustedInput`, bind authenticated flow facts to immutable content refs, record (not yet enforce) label propagation, admit classifier and hook signals only as added restrictions, and implement principal content release with the recipient-bound `plaintext:true` export decision. Current authority is revalidated before every decrypt, enqueue and recipient handoff, and secret-use route authority stays separate from content export.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-SEC-241](../2_canonical_spec.md#req-req-sec-241), [REQ-SEC-632](../2_canonical_spec.md#req-req-sec-632), [REQ-SEC-702](../2_canonical_spec.md#req-req-sec-702), [REQ-SEC-703](../2_canonical_spec.md#req-req-sec-703), [REQ-SEC-704](../2_canonical_spec.md#req-req-sec-704), [REQ-SEC-705](../2_canonical_spec.md#req-req-sec-705), [REQ-SEC-707](../2_canonical_spec.md#req-req-sec-707), [REQ-SEC-711](../2_canonical_spec.md#req-req-sec-711), [REQ-SEC-712](../2_canonical_spec.md#req-req-sec-712), [REQ-SEC-713](../2_canonical_spec.md#req-req-sec-713), [REQ-SEC-718](../2_canonical_spec.md#req-req-sec-718)
  - [§8.2](../2_canonical_spec.md#s8-2): [REQ-HST-238](../2_canonical_spec.md#req-req-hst-238)
  - [§8.5](../2_canonical_spec.md#s8-5): [REQ-PLAT-512](../2_canonical_spec.md#req-req-plat-512)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1), [§8.2](../2_canonical_spec.md#s8-2) and [§8.5](../2_canonical_spec.md#s8-5) section text above their tables (the C0 slices); [§2.5](../2_canonical_spec.md#s2-5) invariants 2–3 (current authority; encryption from the first write).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - H2:575 (`docs/design/H2_being_hosted.md`)
  - L6:658 (`docs/design/L6_identity_auth.md`)
  - S3:1496 (`docs/design/S3_authority_capabilities.md`)
  - S5:451, :452, :453, :454, :456, :460, :461, :462, :467 (`docs/design/S5_injection_ifc.md`)
  - S7:690 (`docs/design/S7_approvals_policy.md`)
  - S5-A, flow facts and provenance: S5:118–185; S5-B §5.4, principal declassification and races: S5:234–258 (`docs/design/S5_injection_ifc.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T11 (SD-181: the content-release decision type); T13 (SD-038: the label type, joins and `untrustedSinceTrustedInput`); T29 (SD-104: `contains` over the closed scope forms); T31 (SD-110: the local principal and session ports); T54 (SD-135: `ToolDefinition` and its output trust); T55 (SD-114: `decide` and the branded `Authorization`); T59 (the egress broker, the secret-use route); T66 (the context assembler's labelled segments).

## In scope — deliverables

1. **Labels and flow facts.** Confidentiality by reader intersection and integrity by least-trusted input from T13's joins, keeping origin and generation edges; authenticated flow facts bound to immutable content refs, model or tool text never accepted as trust authority; `untrustedSinceTrustedInput` used as the historical interval indicator, never as a clearance for retained dependencies; provenance and current generations kept atomically across the C0 copy and erase or revoke recovery paths. (REQ-SEC-702, REQ-SEC-703, REQ-SEC-705, REQ-SEC-707)
2. **Recorded propagation.** Labels propagated and recorded through model contexts and retained sessions, summaries, caches, compaction, arguments, media, copies and child results at C0, enforcement left to the C2 slice. (REQ-SEC-704)
3. **Restrict-only signals.** Classifiers, scrubbers, hooks and prompt instructions able only to add restrictions or signals, never to waive a deterministic authority or flow check. (REQ-SEC-718)
4. **Principal content release (SD-121).** Reading or exporting captured content as a principal action; a content-bearing export as a recorded authority decision on T11's type, bound to every binding field REQ-SEC-713 lists (an immutable selection, its recipient and route, finite limits, an expiry and current generations among them), with no global clearing of labels; plaintext export only by a recorded destination- and recipient-specific `plaintext:true` decision; unsupported headless content kept reference-only; captured content encrypted from its first write. (REQ-HST-238, REQ-SEC-241, REQ-SEC-632, REQ-SEC-713)
5. **Revalidation (SD-121).** Current authority re-checked at dispatch, before each controlled decrypt, enqueue and bounded recipient handoff, with queued unauthorized bytes purged once a revocation linearizes; the monitor never sees keys. (REQ-PLAT-512, REQ-SEC-711, REQ-SEC-241)
6. **Secret-use route authority.** Kept distinct from general content export, every relevant authority, integrity and flow predicate applied conjunctively. (REQ-SEC-712)
7. **Authority kit cases.** The fixtures of deliverables 1–6 registered as `authority` kit cases, which T74 assembles. (REQ-SEC-711, REQ-SEC-713)

## Out of scope

- The label type and joins themselves: T13. `decide` and the `Authorization` brand: T55. The egress and secret brokers: T59, T60.
- Erasure, redaction, export profiles and restore: T71; the erase coordinator: T83; retention: T84. The keystore: T32, T50.
- `content.read` and `content.export` as engine methods: T79. The headless client: T96. The authority kit and docs page: T74.
- Later slices: C2 IFC rules and enforcement (REQ-SEC-703, -704, -705), the C2 predicates of REQ-SEC-718, the C1 and C2 slices of REQ-SEC-241, -632, -712, -713 and REQ-PLAT-512 (non-owner reads decided in P-audit), and promotion (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-05 (T104; T121), LV-04 (T115, 1b), LV-06 (T116, 1b), LV-07 (T117, 1b).

## Acceptance criteria

- [ ] AC1 — Joining two labelled inputs gives the reader intersection and the least-trusted integrity with origin and generation edges kept; a flow fact is accepted only when authenticated and bound to an immutable ref, and model or tool text claiming trust changes no label; a retained dependency stays restricted after `untrustedSinceTrustedInput` ends. (REQ-SEC-702, REQ-SEC-703, REQ-SEC-705) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — NONE (later) row, fixture layer: a content copy and an erase or revoke recovery each keep provenance and current generations in one atomic commit (a crash between the two writes leaves neither); the paths C0 does not exercise are listed as not live-verified and close live in the round that runs them. (REQ-SEC-707) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Labels on a fixture run's inputs appear, recorded, on the assembled context, a retained session, a compaction summary, a cache entry, tool arguments, a media item, a copy and a fake child result; no C0 code path enforces on them. (REQ-SEC-704) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A classifier, scrubber, hook or prompt instruction can add a restriction or a signal, and every attempt to waive an authority or flow check is ignored and recorded. (REQ-SEC-718) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A content read and a content-bearing export each yield a recorded authority decision; an export decision binds selection, recipient, route, model, purpose, limits, expiry and generations, and a change to any one refuses its use; plaintext leaves only under a recorded recipient-specific `plaintext:true` decision; headless content the client cannot handle stays reference-only; the store holds no plaintext captured content (byte scan over the fixture store). (REQ-HST-238, REQ-SEC-241, REQ-SEC-632, REQ-SEC-713) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — With authority revoked between the decision and each of dispatch, decrypt, enqueue and handoff, the step refuses and the queued bytes are purged after the revocation linearizes; the monitor's inputs hold no key material. (REQ-PLAT-512, REQ-SEC-711) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — A secret-use route decision and a content export decision are separate records; a secret use that passes authority but fails an integrity or flow predicate is refused. (REQ-SEC-712) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-HST-238 on LV-01, its encryption clause by the byte scan in every run and its export clause by the HOST-01b step after each run (T101 at GATE-LIVE-0, bound by T100 under SR-03; T121 at GATE-LIVE-1); REQ-SEC-702, -703 and -705 on LV-01 (T101; T121); REQ-SEC-712 on LV-05 by INJ-05a (T104; T121); REQ-PLAT-512 on LV-04 (T115, 1b); the HOST rows REQ-SEC-241, -632, -711 and -713 on LV-04's HOST-04a at GATE-LIVE-1 only (T115, 1b), bound to the composed run's build and stores (SR-03); REQ-SEC-704 on LV-06 (T116, 1b); REQ-SEC-718 on LV-07 by INJ-07a (T117, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADR: SD-121. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-HST-238
REQ-PLAT-512
REQ-SEC-241
REQ-SEC-632
REQ-SEC-702
REQ-SEC-703
REQ-SEC-704
REQ-SEC-705
REQ-SEC-707
REQ-SEC-711
REQ-SEC-712
REQ-SEC-713
REQ-SEC-718

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (current authority for every new action; encryption from the first write; explicit `plaintext:true`), **one ledger identity**, **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-121 Content export decision implementation and revalidation at decrypt and handoff (type: F-5).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-181 (T11); SD-038 (T13); SD-015 (T16); SD-104 (T29); SD-110 (T31); SD-135 (T54); SD-114 (T55).
- **Anchors to re-confirm at build time:** S5:451–467 (the row anchors); S5:118–185, :234–258; S3:1496; S7:690; L6:658; H2:575.
- **Kit:** this ticket adds `authority` kit cases; the kit and docs page are T74's.
- **Open questions and gaps:**
  - Gap MAP-AUTH R8 (class 1): the label type and joins are in `contracts` (SD-038, T13), ahead of T52, T66 and this ticket.
  - No Amendment 1 condition serves these rows beyond the existing INJ-05a, INJ-07a, HOST-01b and HOST-04a cells, and no open question withholds an AC.
