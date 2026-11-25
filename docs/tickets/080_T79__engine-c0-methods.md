# T79 — Engine C0 methods

- **Sequence:** 80 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T62, T71, T78
- **Run:** `implement-spec spec=docs/tickets/080_T79__engine-c0-methods.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 990 changed lines excl. generated/fixtures

## Goal

Implement the engine's C0 methods on T77's registry: `runs.start` with a definition by digest, tag or inline; content-addressed, immutable definitions with compare-and-set names; the closed set of stream frames with nothing published before its commit; approvals as resources answered with their `bindingDigest`; `content.read` and `content.export` as principal actions under T70's export decision; and the full C0 surface conformance suite.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-809](../2_canonical_spec.md#req-req-arch-809)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-DX-202](../2_canonical_spec.md#req-req-dx-202), [REQ-DX-203](../2_canonical_spec.md#req-req-dx-203), [REQ-DX-208](../2_canonical_spec.md#req-req-dx-208), [REQ-DX-210](../2_canonical_spec.md#req-req-dx-210), [REQ-DX-213](../2_canonical_spec.md#req-req-dx-213), [REQ-DX-214](../2_canonical_spec.md#req-req-dx-214), [REQ-DX-216](../2_canonical_spec.md#req-req-dx-216), [REQ-POS-215](../2_canonical_spec.md#req-req-pos-215), [REQ-POS-309](../2_canonical_spec.md#req-req-pos-309), [REQ-POS-412](../2_canonical_spec.md#req-req-pos-412)
- **Spec sections:** [§9.6](../2_canonical_spec.md#s9-6) section text above its table and its engine method inventory (the C0 methods); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` row INJ-01r (the condition AC8 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P2:931 (`docs/research/P2_deepseek_harness_cordis.md`)
  - P3:1015 (`docs/research/P3_pi_openclaw.md`)
  - P4:1003 (`docs/research/P4_opencode_kilo_qwen_gemini.md`)
  - U4:981, :982, :987, :990, :993, :994, :996 (`docs/design/U4_server_api.md`)
  - X2:901 (`docs/design/X2_scenario_walks.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T11 (SD-181: the content-release decision type); T57 (SD-117: the approval record, `bindingDigest` and eligibility); T62 (SD-119: `ApprovalMediator` and `ApprovalView`); T65 (SD-130: `PrincipalInput`); T70 (SD-121: the content export decision and revalidation); T71 (SD-071: the export profile and provenance index); T77 (SD-141: the engine registry, router and receipts); T78 (resume and unpark).

## In scope — deliverables

1. **`runs.start` and definitions.** `runs.start` taking a definition by digest, by tag name or inline (stored first), answering only after the run's header group commits and returning the header cursor; definitions stored under their `sha256` JCS digest and never mutated, names as pointers moved only by compare-and-set, each run recording the digest it used. (REQ-DX-203, REQ-DX-216)
2. **Stream frames.** The closed frame set the row lists, `event` frames for committed facts only with content by `ArtifactRef` only, `delta` frames ephemeral and tagged with the cursor they follow; no frame, event body or error carrying captured content; no run state, event or document change shown to an observer before its durable commit. (REQ-DX-208, REQ-POS-309)
3. **Approvals as resources.** Approvals listed, and pushed to each subscribed session marked `eligible` or not for that session's principal, answered by `approvals/answer` carrying the `bindingDigest`, through T62's mediator, and never sent as a server-initiated request; each approval carrying its class, sandbox-widening ones satisfiable only by an interactive principal, enforced in the authority service with the decider kind recorded. (REQ-DX-210, REQ-POS-412)
4. **Content methods.** `content.read` as a principal action, the owner reading without a per-read decision, a denied read returning `denied` with its decision, and the `erased`, `redacted`, `expired` and `missing` states passed through, decryption only in the engine process; `content.export` always a recorded `content.export` decision under T70's implementation, with no content by default, plaintext only with an explicit `plaintext: true`, and the export recorded with its destination in T71's provenance index; an export to a non-run recipient needing current read and recipient export authority and the recorded `plaintext:true` decision over an immutable bounded selection, re-checked before decrypt, enqueue and each handoff; no telemetry or session content leaving the machine by default, any export an explicit configuration recorded on the ledger. (REQ-DX-213, REQ-DX-214, REQ-ARCH-809, REQ-POS-215)
5. **C0 surface conformance.** The C0 method set of REQ-DX-202 served in process, and a conformance suite asserting the row's protocol-only subset over one recorded transcript. (REQ-DX-202)

## Out of scope

- The registry, router, receipts and `createEngine`: T77. `runs.resume` and `runs.unpark`: T78.
- The approval stages and records: T57, T58; the mediator: T62. The export decision: T70; the export profile and provenance index: T71.
- The sdk, reference agent and headless clients: T94 to T96.
- Later slices: non-owner reads decided in P-audit on a team server, the server's persistence rules, `server/participants`, `sinks/*` and the other C1 methods (the C1 slices of REQ-DX-202, -210, -213 and -214) (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-05 (T104; T121), LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — `runs.start` with a digest, a tag and an inline definition each starts the run, the inline one stored first; the reply arrives only after the header group's commit (a commit-delay fake) and returns the header cursor; a stored definition's bytes never change; a name moves only by compare-and-set and a stale compare is refused; each run records its definition digest. (REQ-DX-203, REQ-DX-216) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A subscriber sees only frames of the closed set; every `event` frame is committed and carries content only by `ArtifactRef`; each `delta` names the cursor it follows; a byte scan over frames, event bodies and errors of a run fixture finds no captured content; with commit delayed, no observer sees the fact before its commit. (REQ-DX-208, REQ-POS-309) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A pending approval is listed and pushed to two sessions with the right `eligible` flag each; an answer with the wrong `bindingDigest` is refused; the engine sends no server-initiated approval request; a sandbox-widening approval answered by a non-interactive decider fake is refused in the authority service, and the decider kind is on the record. (REQ-DX-210, REQ-POS-412) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The owner reads content with no per-read decision; a denied read returns `denied` with its decision; each of the four content states passes through; plaintext exists only inside the engine process (a spy on every outbound path). (REQ-DX-213) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Every `content.export` writes a `content.export` decision; the default export holds no content; plaintext leaves only with `plaintext: true` and a recorded recipient-bound decision over an immutable bounded selection; with authority revoked before decrypt, enqueue or a handoff, that step refuses; the export and its destination are in the provenance index; with default configuration no telemetry or session content leaves the process, and an enabled export is recorded on the ledger. (REQ-DX-214, REQ-ARCH-809, REQ-POS-215) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The in-process engine serves every C0 method of REQ-DX-202 and passes the protocol-only conformance subset over one recorded transcript. (REQ-DX-202) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-203, -208, -216 and REQ-POS-309 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-POS-215 on LV-05 (T104; T121); REQ-DX-202, -210 and -213 on LV-04 (T115, 1b); the HOST rows REQ-ARCH-809 and REQ-DX-214 on LV-04's HOST-04a at GATE-LIVE-1 only (T115, 1b), bound to the composed run's build and stores (SR-03). REQ-DX-214's export also runs as LV-01's HOST-01b step at GATE-LIVE-0 for T89's REQ-KRN-629 (gap MAP-HAR R-HOST01b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-DX-208 on LV-01 by INJ-01r (a slow subscriber that falls behind its bounded queue and reconnects from its last cursor); AC2 covers it at fixture layer. The live condition itself is owed to T101 and T121 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — REQ-POS-412 is recorded as unscorable on LV-04: its live condition (an auto-approver or routine approver) does not exist at C0 and Amendment 1 leaves it undefined, so T115 reports the cell unscorable, never passed, and round-1 exit decides it by a REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)). This ticket's fixture AC3 proceeds. *(deterministic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-809
REQ-DX-202
REQ-DX-203
REQ-DX-208
REQ-DX-210
REQ-DX-213
REQ-DX-214
REQ-DX-216
REQ-POS-215
REQ-POS-309
REQ-POS-412

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (current authority before decrypt and each handoff; explicit `plaintext:true`; no approval bypass), **one ledger identity** (state durable before visible), **live-first acceptance** (an unscorable cell is never a pass), **reserved strings** (the closed frame set; `content.export`), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-181 (T11); SD-015 (T16); SD-117 (T57); SD-119 (T62); SD-130 (T65); SD-121 (T70); SD-071 (T71); SD-141 (T77).
- **Anchors to re-confirm at build time:** U4:982–996 (the row anchors); X2:901; P2:931; P3:1015; P4:1003.
- **Kit:** none of its own; the kernel census is T90's.
- **Open questions and gaps:**
  - Gap MAP-HAR R-HOST01b (class 1): `content.export` is in the pre-G0 set because the HOST-01b export step at GATE-LIVE-0 needs it (AC7).
  - Recall residual (MAP-LEGS §6; §3.4.2's undefined rows): REQ-POS-412 stays unscorable on LV-04 (AC9); its claim is withheld until round-1 exit decides it.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-01r for REQ-DX-208 (AC8).

> Amended 2026-11-25: this ticket also depends on T78a, the run-time insert at chain row 79a of `00_MANIFEST.md` (`079a_T78a__resume-unpark-methods-and-store-kill.md`; see that manifest's `## Plan extensions` line of 2026-11-25T13:27:51Z). By the coordinator's ruling 1 for T78 of 2026-11-25, `runs.resume` and `runs.unpark` move from T78 to T78a. So in § Load, "T78 (resume and unpark)" reads as T78 for the kernel's resume and unpark entry points and T78a for the two engine methods, and § Out of scope's "`runs.resume` and `runs.unpark`: T78" reads as T78a. T78a exports the two handlers under a name its ADR states. Where this ticket assembles the C0 handlers for `createEngine`'s `methods`, it includes T78a's two unchanged. Nothing else here changes, and the size budget stays 990.
