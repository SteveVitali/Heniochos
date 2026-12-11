# T99 — NFT benchmarks

- **Sequence:** 100 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T72, T95, T97
- **Run:** `implement-spec spec=docs/tickets/100_T99__nft-benchmarks.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 700 changed lines excl. generated/fixtures

## Goal

Assemble the non-functional benchmarks in `testkit`: NFT-1 per-step overhead and the NFT-2 ledger regression benchmark under one aggregation, NFT-3 cold start and NFT-4 resident memory per role on the C0 composition, NFT-5 sandbox start-up per platform, and NFT-6 cap behaviour at every bounded queue or page. Every result is recorded with its sample size and warm-ups, and a missed target holds the performance claim instead of passing.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-909](../2_canonical_spec.md#req-req-arch-909), [REQ-ARCH-910](../2_canonical_spec.md#req-req-arch-910), [REQ-ARCH-911](../2_canonical_spec.md#req-req-arch-911)
- **Spec sections:** [§4.1](../2_canonical_spec.md#s4-1) section text above its table (the NFT targets and the claims they gate).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - X3:1655, :1656, :1657 (`docs/design/X3_architecture_and_g2_readout.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T17 (SD-043: the evidence vocabulary); T20 (SD-049: the timing sample record); T72 (the NFT-2 append and replay measurement); T94 (SD-164: the `sdk` composition); T95 (the reference agent, the C0 composition measured); T97 (the start-up overhead measurement that NFT-5 takes).

## In scope — deliverables

1. **NFT-1 and NFT-2.** A regression benchmark of per-step overhead on the declared envelopes, N ≥ 5 with warm-ups discarded, aggregated with T72's NFT-2 append and replay results; a miss holding the performance claim. (REQ-ARCH-909)
2. **NFT-3 and NFT-4.** Cold start and resident memory per role measured on the C0 composition before any public performance claim. (REQ-ARCH-910)
3. **NFT-5 and NFT-6.** Sandbox start-up overhead per platform taken from T97's measurement (gap MAP-F R-5); each bounded queue or page shown to refuse or record loss at its cap, relying on every part's S4 "limits fire" stage results. (REQ-ARCH-911)
4. **The NFT report and docs.** One report over NFT-1 to NFT-6 in T17's evidence vocabulary, each line with its sample size, warm-ups, platform and verdict, and the NFT section of the `testkit` docs page. (REQ-ARCH-909, REQ-ARCH-910, REQ-ARCH-911)

## Out of scope

- The NFT-2 measurement itself: T72. The S1 probe suite and start-up measurement: T97. Each part's S4 kit stage: its part ticket.
- The LV-11 pipeline and check registry: T1, T106.
- Later slices: the C1 targets of REQ-ARCH-909 and -911 (Postgres, remote sandboxes) and any public performance claim, which waits for an operator-approved release gate (hand-off §5.1, §7.7).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-03 (T102; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The NFT-1 benchmark records N ≥ 5 with warm-ups discarded on each declared envelope; the aggregate includes T72's NFT-2 lines; a seeded regression past a target reports the claim as held, never passed. (REQ-ARCH-909) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Cold start and resident memory are recorded per role on the C0 composition built from the packed artifacts, with N ≥ 5 on T20's record; the report states that no public performance claim follows from them before a release gate. (REQ-ARCH-910) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — NFT-5 carries T97's start-up record per platform (the named Mac; Linux only from LV-12 evidence); for every bounded queue or page in the C0 parts, a test past its cap shows a refusal or a recorded loss, and the report lists each with the S4 stage result it relies on. (REQ-ARCH-911) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The NFT report validates against T17's evidence vocabulary and covers NFT-1 to NFT-6, each line with sample size, warm-ups, platform and verdict; the `testkit` docs section exists. (REQ-ARCH-909, REQ-ARCH-910, REQ-ARCH-911) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the CI row REQ-ARCH-909 on LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-ARCH-910 on LV-01 (T101; T121); the HOST row REQ-ARCH-911 on LV-03 (T102; T121), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-909
REQ-ARCH-910
REQ-ARCH-911

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (a miss is a hold, never a pass), **out of scope** (no public performance claim and no publication in round 1), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-043 (T17); SD-049 (T20); SD-164 (T94).
- **Anchors to re-confirm at build time:** X3:1655–1657 (the row anchors).
- **Kit:** none of its own; it adds the NFT section of the `testkit` docs page.
- **Open questions and gaps:**
  - Gap MAP-F R-5 (class 2): NFT-5 comes from T97's measurement on the shared timing record, and NFT-6 relies on each part's S4 stage (AC3).
  - Gap MAP-RUN G-9 (class 1): a missed target holds the performance claim (REQ-ARCH-909; AC1).
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.

> Amended 2026-11-29: by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), the `sdk` composition's assembly moved from T94 to T94b, the run-time insert at chain row 95b of `00_MANIFEST.md` (`095b_T94b__live-core-assembly-and-start-order.md`; see that manifest's `## Plan extensions` line of 2026-11-29T22:43:28Z). Where this ticket names T94 (SD-164) as the source of the C0 composition, read T94b's ADR. Deliverable 2's per-role cold start and resident memory measure the roles T94b starts through T85's supervisor: custody (T94a's sidecar), the SQLite store and the in-process engine, in that order. Nothing else here changes.

> Amended 2026-12-10: this ticket also depends on T95c, the run-time insert at chain row 96c of `00_MANIFEST.md`, after T95b (`096c_T95c__packaging-and-release-admission.md`; see that manifest's `## Plan extensions` line of 2026-12-10T07:30:39Z). By the coordinator's ruling 1 for T95 of 2026-12-09 (`2026-12-09-T95-ruling-1.txt`, a gitignored work file, SHA256 `ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3`), the reference agent's packed artifacts are T95c's (ADR-373). Where AC2 records cold start and resident memory on the C0 composition built from the packed artifacts, read T95c's packed box (`packages/reference-agent/test/packed.test.ts`) for how they are packed, extracted and started offline. Nothing else here changes.

> Amended 2026-12-11: this ticket also depends on T97a, the run-time insert at chain row 98a of `00_MANIFEST.md`, after T97 (`098a_T97a__s1-probes-and-nft5.md`; see that manifest's `## Plan extensions` line of 2026-12-11T04:04:28Z), by the coordinator's ruling 1 for T97 of 2026-12-11 (`2026-12-11-T97-ruling-1.txt`, a gitignored work file, SHA256 `230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f`). Where deliverable 3, AC3 and the gap note on MAP-F R-5 take NFT-5 from T97's start-up measurement, read T97a's: T20's timing record of `/usr/bin/true` through the composition's real per-run macOS sandbox against a plain spawn, 3 warm-ups apart and N ≥ 20 per condition, committed at `docs/build/reports/T97a-nft5-macos.json` with the run's load and swap, each condition's median stated against S1's macOS reference, and no verdict (ADR-380). NFT-5's record names its durability, the fence registry's fsync'd appends (each `exec` on the macOS handle appends three fence-registry rows), and S1's reference timed bare `sandbox-exec` against the same command, round-robin, so this ticket reads the comparison as qualified by both, and states that qualification in its verdict (the coordinator's ruling 2 for the T97 split of 2026-12-11, `2026-12-11-T97-split-ruling-2.txt`, a gitignored work file, SHA256 `8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382`, point 4). This ticket judges it against NFT-5's target. Nothing else here changes.
