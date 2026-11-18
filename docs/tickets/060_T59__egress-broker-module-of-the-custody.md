# T59 — Egress broker module of the custody+broker sidecar

- **Sequence:** 60 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T43, T57
- **Run:** `implement-spec spec=docs/tickets/060_T59__egress-broker-module-of-the-custody.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures

## Goal

Build the egress broker for C0 as the broker module of the one custody+broker sidecar child process, the same process that T32's custody module runs in. Sandbox network egress reaches only this proxy. It is tied to the orchestrator by an IPC lifeline and listens on a per-run listener or socket. Per-placement route tokens attribute each request. The broker canonicalises each destination and dials only after a decision, with the resolved address re-checked and TLS verified. It offers route and tunnel modes and records each request in batches. Misses go to `DecisionPoint` through the `EgressDecider` adapter. An `ask` is refused at once with a 403 `approval_required`, and a budget-lease gate covers broker-carried model traffic. When the broker is unavailable, placements have no network. The ticket also adds the public resolver-stub and upstream fault-hop seam for INJ-05a and INJ-10f.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§7.1](../2_canonical_spec.md#s7-1): [REQ-SEC-105](../2_canonical_spec.md#req-req-sec-105), [REQ-SEC-106](../2_canonical_spec.md#req-req-sec-106), [REQ-SEC-521](../2_canonical_spec.md#req-req-sec-521)
  - [§7.2](../2_canonical_spec.md#s7-2): [REQ-SEC-413](../2_canonical_spec.md#req-req-sec-413), [REQ-SEC-418](../2_canonical_spec.md#req-req-sec-418), [REQ-SEC-420](../2_canonical_spec.md#req-req-sec-420), [REQ-SEC-421](../2_canonical_spec.md#req-req-sec-421), [REQ-SEC-423](../2_canonical_spec.md#req-req-sec-423), [REQ-SEC-424](../2_canonical_spec.md#req-req-sec-424)
- **Spec sections:** [§7.2](../2_canonical_spec.md#s7-2) section text above its table (the broker, its modes and records, and the C0 egress presets as amended); [§7.1](../2_canonical_spec.md#s7-1) section text (egress from the sandbox); [§2.6](../2_canonical_spec.md#s2-6) (the keystore as a separate database in the same sidecar's custody module).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S1:517, :518 (`docs/research/S1_local_sandbox.md`)
  - S2:1126 (`docs/design/S2_remote_sandbox_manifest.md`)
  - S4:1376, :1407, :1409, :1410, :1412, :1413 (`docs/design/S4_credentials_egress.md`)
  - S4:314 and S4:890 (one custody+broker sidecar) (`docs/design/S4_credentials_egress.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T32 (the custody module and the sidecar's process host); T36 (SD-066); T43 (SD-075: the broker-lease API); T47 (SD-099: `egress-policy@1`, the matcher, presets, `egress.basis@1`); T49 (SD-113: the compiled egress policy); T55 (SD-114: `decide`); T57 (SD-117: the approval record).

## In scope — deliverables

1. **The broker module of the sidecar (SD-100).** The broker as a component of the one custody+broker sidecar child process (never on the orchestrator's event loop), with its process protocol and an IPC lifeline; if the broker is down, no placement gets network and a model route ends in a typed transport error; there is never a direct-network fallback. (REQ-SEC-418, REQ-SEC-106)
2. **Listener, route tokens and attribution.** A per-run listener or socket; each placement's own route token, a request without one answered 407; per-authorization extensions applied only to the authorized effect's placement. (REQ-SEC-424)
3. **Decide before dial.** Sandbox egress reaching only this proxy; destination canonicalisation and deny-over-allow with exact `host:port` (and SNI) matching; dialling only after a decision, with the resolved address re-checked against loopback, link-local, metadata and configured private ranges, and verified TLS; route and tunnel modes. (REQ-SEC-105)
4. **`EgressDecider` (SD-100).** Misses sent to `DecisionPoint` as the `ProposedEffect` REQ-SEC-421 gives, passing only normalized requirement fields, pairing a permit with the broker's credential, and recording the decision before the verdict returns. (REQ-SEC-421)
5. **Asks.** A compiled `ask` destination, or a miss answered `ask`, answered immediately with the 403 `approval_required` refusal carrying the approval id, with no connection held; after approval, a retry succeeds only once the minted grant has become a new compiled policy version that the broker holds and the ledger records. (REQ-SEC-420)
6. **Records.** `egress.request.decided` per request with the fields REQ-SEC-423 lists, batched; unmatched targets only as keyed digests; policy loads, broker lifecycle and journal gaps recorded; no secret in any event. (REQ-SEC-423)
7. **Budget lease gate.** The pre-call gate for broker-carried model traffic on a cost lease the guard renews asynchronously; a call the lease cannot cover after the renewal wait refused with a provider-shaped 403 carrying `heniochos-refusal`; refusals counted per participant and turn, and the third same-reason refusal interrupting the turn; the overshoot bound and its record as REQ-SEC-413 states them. (REQ-SEC-413)
8. **Authority-bearing components outside the box.** The broker (with the decision point, the ledger store and writer, the budget guard and the keystore) never placed inside a sandbox; this ticket holds the broker's half of the composition invariant, verified in T94's composition. (REQ-SEC-521)
9. **The fault-hop seam (SD-190).** A public resolver stub and an upstream fault hop for INJ-05a (resolved-address re-check) and INJ-10f (provider faults, including its 529 with retry-after, which this seam alone owns; T44's SD-188 wrapper scripts in-process responses only), entered through public seams only. Egress kit cases for T97's kit.

## Out of scope

- The custody module and the sidecar's process host: T32. The sidecar entry point: T94. The secret broker (secret classes, placeholders, header strip, scrubbing, brokered handles): T60.
- Egress policy, the matcher and presets: T47. The budget lease API and guard: T43. Approvals: T57, T58.
- The compute conformance and egress kit at full stage: T97. The Linux relay to the broker: T109 (1b).
- Later slices: the C1 slice of REQ-SEC-413 (hand-off §5.1); `code-host-readonly` stays refused at C0 (Amendment 1, A-15; T47).
- The live closures: LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-04 (T115, 1b), LV-10 (T105; T121).

## Acceptance criteria

- [ ] AC1 — The broker runs in the sidecar child process (process-tree assertion), never in the orchestrator; killing it leaves placements with no network and model routes failing with a typed transport error; no direct connection succeeds (a fake upstream sees nothing). (REQ-SEC-418, REQ-SEC-106) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A request without a route token gets 407; each request is attributed to its placement and origin effect; an extension granted to one placement does not apply to another. (REQ-SEC-424) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Deny-over-allow with exact `host:port` and SNI matching holds over generated rule sets; a resolved address in a forbidden range is refused after the decision and before the dial (fixture resolver); TLS verification failure refuses; route and tunnel modes each pass their cases. (REQ-SEC-105) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A miss reaches `DecisionPoint` with the REQ-SEC-421 shape and no header value or body (payload snapshot); the decision is recorded before the verdict is returned to the client. (REQ-SEC-421) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — An `ask` destination returns 403 `approval_required` with the approval id at once (no held connection); after approval a retry succeeds only once the new policy version is pushed and recorded. (REQ-SEC-420) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Every handled request yields one `egress.request.decided` with all REQ-SEC-423 fields; an unmatched target appears only as a keyed digest; a seeded fake secret appears in no event (byte scan); policy loads, lifecycle and an injected journal gap are recorded. (REQ-SEC-423) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — A brokered model call the lease cannot cover after the renewal wait gets the provider-shaped 403 with `heniochos-refusal`; the third same-reason refusal in a turn interrupts that turn; with the renewal delayed, the measured overshoot never exceeds one lease and is recorded. (REQ-SEC-413) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — A static and runtime check shows no authority-bearing component placed in a sandbox; the broker's half of REQ-SEC-521 is asserted here and the composed check is T94's. (REQ-SEC-521) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The SD-190 seam stubs DNS resolution and injects upstream faults (a 529 with retry-after, a cut stream) as a test asks; it is the only seam that injects INJ-10f's 529 with retry-after (T44's SD-188 offers none). *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-105, -421, -423, -424 and -521 on LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1), REQ-SEC-105 with INJ-05a; REQ-SEC-413 on LV-10 (T105; T121); REQ-SEC-420 on LV-04 (T115, 1b); the HOST rows REQ-SEC-106 and -418 on LV-05, bound to the composed run's build and stores (SR-03; T104, T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-413 on LV-10 by INJ-10w (three same-reason refusals in one turn); REQ-SEC-420 on LV-04 by INJ-04t (an ask destination, the approval and the retry). AC5 and AC7 cover the same branches at fixture layer. The live condition itself is owed to T105, T115 and T121 and recorded by this contract's leg-closure record AC. (REQ-SEC-413, REQ-SEC-420) *(deterministic · layer: fixture-verified)*
- [ ] AC12 — ADRs: SD-100 and SD-190. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-SEC-105
REQ-SEC-106
REQ-SEC-413
REQ-SEC-418
REQ-SEC-420
REQ-SEC-421
REQ-SEC-423
REQ-SEC-424
REQ-SEC-521

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (deny-by-default egress; the stated residual; fail-closed when the broker is down), **secrets** (no secret in any record), **one ledger identity** (every decision recorded), **reserved strings** (`egress.request.decided`, `egress.basis@1`), **library of parts**, **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-100 Broker process protocol and the EgressDecider adapter; SD-190 Public resolver-stub and upstream fault-hop seam, including INJ-10f's 529 with retry-after (INJ-05a, INJ-10f).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-066 (T36); SD-075 (T43); SD-099 (T47); SD-113 (T49); SD-114 (T55); SD-117 (T57).
- **Anchors to re-confirm at build time:** S4:314, :890; S4:1407–1413 (the row anchors); S1:517–518; S2:1126.
- **Open questions and gaps:**
  - Gaps MAP-MC G1 and MAP-AUTH R9 (class 1): one custody+broker sidecar child process; T32 and this ticket are its modules; the entry point is T94's.
  - Gap MAP-MC G7 (class 2): REQ-SEC-521 is a composition invariant; this ticket and T32 hold their halves, verified in T94.
  - Gap MAP-MC R6 (class 1): the type order holds; `DecisionPoint` (T11) precedes this ticket.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-10w and INJ-04t (AC11); nothing in this ticket is withheld.
