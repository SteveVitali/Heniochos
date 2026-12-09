# T97 — Compute conformance; egress kit

- **Sequence:** 98 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T20, T94
- **Run:** `implement-spec spec=docs/tickets/098_T97__compute-conformance-egress-kit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures

## Goal

Run the compute conformance probes over the composed build: the S1 five-probe sandbox suite with per-spawn start-up overhead against the S1 macOS reference, the broker probe set with per-request overhead, and the secret-path census tooling that scans every sink for secret values (SD-103). Assemble the `egress` kit (S0–S4), the standalone `startEgressBroker` example and the `egress` docs page. The two probe sets ship together because they were measured together.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§7.1](../2_canonical_spec.md#s7-1): [REQ-SEC-113](../2_canonical_spec.md#req-req-sec-113)
  - [§7.2](../2_canonical_spec.md#s7-2): [REQ-SEC-445](../2_canonical_spec.md#req-req-sec-445), [REQ-SEC-446](../2_canonical_spec.md#req-req-sec-446)
- **Spec sections:** [§7.1](../2_canonical_spec.md#s7-1) and [§7.2](../2_canonical_spec.md#s7-2) section text above their tables (the `sandbox` and `egress` parts, their kits and C0 slices).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S1:525 (`docs/research/S1_local_sandbox.md`)
  - S4:1437, :1438 (`docs/design/S4_credentials_egress.md`)
  - S4 §6, the secret path inventory: S4:1068–1117 (`docs/design/S4_credentials_egress.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T3 (SD-175: the credential-pattern set, keyed-fingerprint matching and the fake-credential fixture convention); T19 (SD-048: `StandaloneKit`); T20 (SD-049: the timing sample record); T46 (SD-090: `ExecHandle`, sandbox refusals and probe-report shapes); T59 (SD-100: the broker protocol and `EgressDecider` adapter); T60 (SD-101, SD-102: fingerprint keys, the reflection scrub and the secret types); T61 (SD-096: the macOS SBPL generator); T94 (SD-164, SD-182: the `sdk` composition and the custody and broker sidecar entry point).

## In scope — deliverables

1. **The S1 probe suite.** The local backend's five S1 probes run through the composed build on each C0-supported OS, with per-spawn start-up overhead measured N ≥ 20 on T20's timing record and reported against the S1 macOS reference; the measurement handed to T99 as NFT-5 (gap MAP-F R-5). (REQ-SEC-113)
2. **The broker probe set.** The broker's conformance probes REQ-SEC-446 lists, each with its expected typed outcome, and per-request overhead measured N ≥ 5 against S4's macOS reference. (REQ-SEC-446)
3. **The secret-path census (SD-103).** A fixture run with every secret class bound and every C0 path of S4 §6 exercised, then a keyed-fingerprint scan (T3's matching, T60's keys) over context, tool results, events, captured content, exports and logs finding no secret value, each residual path recorded as residual; the C0 path subset fixed by each path's tier (gap MAP-MC G8). (REQ-SEC-445)
4. **The `egress` kit, example and docs page.** S0–S4 on T19's runner; a standalone `startEgressBroker` example with no kernel import; the part's docs page. (REQ-SEC-445, REQ-SEC-446)

## Out of scope

- The sandbox core, the macOS backend and the egress policy and broker themselves: T46, T61, T47, T59. The secret broker: T60. The `sandbox` kit skeleton and docs: T46.
- NFT aggregation: T99. The LV-03 and LV-05 legs: T102, T104.
- Linux probes: the LV-12 helper and matrix (T108, T109, T120; 1b). Windows refuses at C0.
- Later slices: remote-sandbox probes and C1 egress paths (hand-off §5.1).
- The live closures: LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1) and LV-05 (T104; T121).

## Acceptance criteria

- [ ] AC1 — Each of the five probes passes with its working control and allowed counterpart against the composed build on the named Mac; the start-up overhead record has N ≥ 20 with warm-ups apart and states the median against the S1 macOS reference; the record is exported for T99. (REQ-SEC-113) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Every probe REQ-SEC-446 lists runs and yields its expected allow, deny or typed refusal, including `ask` then retry, a gate refusal and broker death; per-request overhead is recorded N ≥ 5 against S4's macOS reference. (REQ-SEC-446) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — With fake credentials of every class bound (T3's convention) and every C0 path exercised, the census scan finds no secret value in any sink and lists each residual path; a seeded leak into each sink kind is found; the ADR records the C0 path subset by tier. (REQ-SEC-445) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The `egress` kit passes S0–S4 with no kernel import; the `startEgressBroker` example runs in CI; the docs page's snippets run against the kit's fixtures. (REQ-SEC-445, REQ-SEC-446) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-113 on LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-SEC-445 on LV-05 (T104; T121); the HOST row REQ-SEC-446 on LV-05's HOST-05c (T104; T121), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC6 — ADR: SD-103, recording the C0 path subset (gap MAP-MC G8). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-SEC-113
REQ-SEC-445
REQ-SEC-446

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule; a standalone broker example), **enforced safety by default** (deny-by-default egress; Windows refuses; Linux claimed only on LV-12), **secrets** (no value in any record; the census reports locations only), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-103 Secret-path census tooling.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-015 (T16); SD-048 (T19); SD-049 (T20); SD-090 (T46); SD-100 (T59); SD-101, SD-102 (T60); SD-096 (T61); SD-164, SD-182 (T94).
- **Anchors to re-confirm at build time:** S1:525; S4:1437, :1438 (the row anchors); S4:1068–1117.
- **Kit:** the `egress` kit (S0–S4), its example and docs page are this ticket's, with the S1 sandbox probe suite.
- **Open questions and gaps:**
  - Gap MAP-MC G8 (class 2): this ticket fixes the C0 census path subset by each path's tier; ADR (AC3, AC6).
  - Gap MAP-F R-5 (class 2): T99 takes NFT-5 from this ticket's start-up measurement (AC1).
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.

> Amended 2026-11-29: SD-182, the custody+broker sidecar entry point that this ticket names as T94's, is T94a's. T94a is the run-time insert at chain row 95a of `00_MANIFEST.md` (`095a_T94a__sidecar-entry-and-policy-reader.md`; see that manifest's `## Plan extensions` line of 2026-11-29T19:27:24Z). It moved by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`). Read T94a's SD-182 ADR for the entry, its starter and the broker's secret source inside the sidecar. T94a also adds `secrets.bindings.bound` revision 2, which carries the custody report; read it there. SD-164 stays T94's. Nothing else here changes.

> Amended 2026-11-29: this ticket also depends on T94b, the run-time insert at chain row 95b of `00_MANIFEST.md` (`095b_T94b__live-core-assembly-and-start-order.md`; see that manifest's `## Plan extensions` line of 2026-11-29T22:43:28Z). By the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), the `sdk` composition's assembly moved from T94 to T94b. Where this ticket names T94 (SD-164) as the source of the composed build that deliverable 1's S1 probes and deliverable 2's broker probes run through, read T94b's ADR. It names the composition's per-run sandbox, the macOS backend with its variant, fence recorder, `macosFacts`, imported secrets, keyed fingerprints, `spawnGuard` and roots (D-T61-4). It also names the model route through T94a's broker with the `anthropic-messages` preset. The custody and broker sidecar entry point (SD-182) is T94a's. Nothing else here changes.

> Amended 2026-11-30: this ticket also depends on T94c, the run-time insert at chain row 95c of `00_MANIFEST.md` (`095c_T94c__composed-run-start-and-admission.md`; see that manifest's `## Plan extensions` line of 2026-11-30T04:38:53Z). By the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`) amends it, the composed run's admission moved from T94 to T94c. Where deliverable 1's S1 probes run through the composed build, the run is admitted through `createAuthority` over T94b's `sandbox(request)`, and its probe reports decide an `any` run's command path. Read T94c's ADR for that admission, and T94e's and T94j's for the broker probes' per-run bindings, each by its own note. Revision 2 of `secrets.bindings.bound`, which the note of 2026-11-29 above reads as T94a's, is T94e's; read T94e's ADR. Nothing else here changes.

> Amended 2026-11-30: this ticket also depends on T94e, the run-time insert at chain row 95e of `00_MANIFEST.md` (`095e_T94e__spend-and-secret-bindings.md`; see that manifest's `## Plan extensions` line of 2026-11-30T18:23:54Z). By the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, a gitignored work file, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`), points 1 and 5, `secrets.bindings.bound` revision 2 with the custody report, and each run's broker with its bindings at admission, are T94e's. Where deliverable 2's broker probes and the egress kit's cases run through the composed build, read T94e's ADRs: the custody report record and its every-run binding, `bind`'s empty list, `credentialCensus`'s reading of both revisions, and the client's `append`, `keyed`, `content`, `compileBindings` and `fingerprints` on each run, with the model placement's `load` and `mint`, one run at a time over the sidecar. The decider, a tool placement's `mint` and `revoke` and the reflection revocation are T94j's, and the lease gate T94m's, each by its own note. Nothing else here changes.

> Amended 2026-12-01: of the broker's run-time gates that the note of 2026-11-30 above gives T94j, the run-time insert at chain row 95j of `00_MANIFEST.md` (`095j_T94j__broker-gates-and-approval-flows.md`; see that manifest's `## Plan extensions` line of 2026-12-01T21:52:57Z), T94j binds the decider on every composed run, with an egress `ask` answered by its approval flows and the approved grant recorded as a policy version before a retry passes; `mint` at a tool placement's dispatch and `revoke` at its settle; and the reflection revocation, recorded through `secrets.reflection.scrubbed`. Where the egress kit's cases run through the composed broker, read T94j's ADR for them; the lease gate, with the client's `turn`, is T94m's (the coordinator's ruling 0 for T94j of 2026-11-30, `2026-11-30-T94j-ruling-0.txt`, a gitignored work file, SHA256 `b3de83d9a25b39e34cac4ef278dd7ec2ee937e8b34d97d6930b38a1d5ba1db83`). Nothing else here changes.

> Amended 2026-12-02: of the broker's run-time gates that the notes of 2026-11-30 and 2026-12-01 above give T94j, the decider with an egress `ask` and the approved grant recorded as a policy version before a retry passes, `mint` at a tool placement's dispatch and `revoke` at its settle, and the reflection revocation are T94j.1's, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`; see that manifest's `## Plan extensions` line of 2026-12-02T01:40:46Z), by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1. An egress approval is still answered through T94j's approval flows. Where the egress kit's cases run through the composed broker, read T94j.1's ADR for them; the lease gate stays T94m's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 0 and 1 for T94l of 2026-11-30 (`2026-11-30-T94l-ruling-0.txt`, a gitignored work file, SHA256 `87b74028150d02f4435eaaed4f7af02b5e89919178db838c4db9b4f001755dc1`, point 1; `2026-11-30-T94l-ruling-1.txt`, SHA256 `c9e0e9f385ef128d8f32f187be01344ebd64b9f08c41710b4168116804dcd315`, points 2 to 4) and ruling 2 for T94l of 2026-12-02 (`2026-12-02-T94l-ruling-2.txt`, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`, point 5), where the notes above send the egress kit's cases through the composed broker to T94j.1's ADR, a credentialed route's miss on the composed decider is T94l.1's from its landing, the run-time insert at chain row 95l after T94l (`095l_T94l.1__flow-facts-and-secret-use.md`; see that manifest's `## Plan extensions` line of 2026-12-02T17:02:36Z): its effect carries the binding's `secret.use` requirement beside `net.connect`, so with no `secret.use` grant it is denied or asked and nothing is injected, and a permit injects only past `checkSecretUse`, else the miss is denied. Read T94l.1's ADR for those cases. A miss that names no binding decides as before. Nothing else here changes.

> Amended 2026-12-02: the lease gate, which the notes above leave to T94m, is the run-time insert at chain row 95m of `00_MANIFEST.md` (`095m_T94m__lease-gate.md`; see that manifest's `## Plan extensions` line of 2026-12-02T21:52:11Z), by the coordinator's ruling 0 for T94j of 2026-11-30 (`2026-11-30-T94j-ruling-0.txt`, a gitignored work file, SHA256 `b3de83d9a25b39e34cac4ef278dd7ec2ee937e8b34d97d6930b38a1d5ba1db83`), points 1 to 3. The lease log is the sidecar child's, over budget's `LeaseBroker`, and each grant is reserved on the run's meter. `estimate` runs in the child, and the client's `renew` is the composition's. A metered call the lease cannot cover after the renewal wait gets the provider-shaped 403. The client's `turn` and `interrupt`, the turn count and the third refusal's interrupt are T94m.2's (`095m_T94m.2__turn-and-interrupt.md`, by the coordinator's ruling 6 for T94m, `2026-12-02-T94m-ruling-6.txt`, SHA256 `f5976875c083707882059f2588aa0762245c507e05a04e215e413fa5af7a7aaa`). Where this ticket's broker probes run through the composed broker, the gate refusal and broker death among them (deliverable 2), read T94m's ADR for the lease gate. The lease gate on a resumed run is T94n's. Nothing else here changes.

> Amended 2026-12-02: by worker ruling 1 for T94m (`docs/planning/work/_coordinator/2026-12-02-T94m-worker-ruling-1.txt`, SHA256 364473e1b646c7f4196b8cd0f8cedc4a69fe947611d13f863c2f82c801e87ef6), point 4, the broker's pre-call estimate at C0 reads only the Anthropic Messages body's keys and blocks that a recorded source states (`model`'s `estimateBody`; ADR-328 decision 4). A metered request that carries any other key (`temperature`, for example), repeats a key, or has no `max_tokens` has no estimate and is refused `budget_unavailable`, D-T94m-1's reading 7 for REC.2. A probe of this ticket that sends a third-party harness's metered request from the sandbox through the composed broker meets this. Nothing else here changes.

> Amended 2026-12-03: where the note of 2026-12-02 above says the lease gate on a resumed run is T94n's, read T94n.9's, the run-time insert at chain row 95n of `00_MANIFEST.md` for budget's lease-module gates on the composed build, by the coordinator's ruling 3 for T94n of 2026-12-03 (`2026-12-03-T94n-ruling-3.txt`, a gitignored work file, SHA256 `601cc761317fc7ffcbc6424d1bce1ea832243eaf9e8163a1223c4ee11aeb2e17`), point 1. Until it lands, a resumed run's broker is lease-gated afresh, and an earlier child's lease reservation, and a host-stopped run's live lease, stay open and hold capacity only (ADR-328 decision 9; ADR-331 decision 13). A probe of this ticket that resumes a composed run meets this. Nothing else here changes.

> Amended 2026-12-09: where the note of 2026-12-03 above (:97) says the lease gate on a resumed run is T94n.9's, read T94n.9a's, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.9 (`095n_T94n.9a__resumed-lease-gate-and-held-runs.md`; see that manifest's `## Plan extensions` line of 2026-12-09T05:40:25Z), by the coordinator's ruling 1 for T94n.9 (`2026-12-07-T94n.9-ruling-1.txt`, a gitignored work file, SHA256 `adc80109bf8c43bbb5b21dfca7cb3b5b5d4ed3e3fca99e165c8203c87bb83104`), point 1. From T94n.9a, an earlier child's lease reservations, and a host-stopped run's live lease, are settled at the next resume's hand-over: a model lease a committed decided record names is released on the run's accounted head, and every other one is consumed whole (ADR-364). It meets brokered routes only, since a `direct` run's model calls take no lease (ADR-362 decision 3). A probe of this ticket that resumes a composed run meets this. Nothing else here changes.
