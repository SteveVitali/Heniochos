# ADR-102: The `fixture@1` contract, golden comparison, the oracles and mutant harness, the walk catalogue, the time basis and the timing record

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T20
- **Requirement ids:** REQ-PLAT-403, REQ-PLAT-404, REQ-PLAT-405, REQ-PLAT-418, REQ-PLAT-419 (its C0 slice), REQ-ARCH-908 (its C0 walks) (SD-049)
- **Spec:** §4.4 (ADR-34's rules); §14.1 (the walks and their C0 cells); §3.8 (pre-G0 provider fixtures); §13.5 (baselines); §3.4.2 (the recall residual, OQ-02); L7-B (L7:154–261) and L7:797–813; X3 §8 and X3:1654; X2's walk tables; ADR-101's revisit trigger

## Context

§4.4 states that deterministic fixtures never stand in for stochastic quality, elapsed waits or compute-stop evidence. L7-B sketches the machinery: a `FixtureBundle` (`heniochos/fixture@1`), golden traces that normalize nothing load-bearing, independent oracles, and mutation self-tests whose survivors fail the kit. X3 §8 binds each X2 walk to the architecture, and REQ-ARCH-908 asks that each walk's adverse branches run before its feature is claimed. L7:812–813 ask for honest timing and an honest time basis. Five things constrain the design:
- T17's evidence vocabulary is the one outcome set (ADR-095, ADR-096).
- T18's injected clock and fakes are the deterministic sources (ADR-099).
- T19's kit layout is where kits use all of this: `test/kit.ts` and `runStandalone` (ADR-101). Its revisit trigger names this ticket.
- `testkit` loads only `contracts` (ADR-045).
- This ticket is offline-only. Every fixture is synthetic, and no timing sample from a shared machine can carry a bound.

## Decision

- **The home.** Five `testkit` modules, each importing only `contracts` and T17's vocabulary:
  - `src/bundle.ts`: the fixture contract and its admission;
  - `src/golden.ts`: golden comparison;
  - `src/oracles.ts`: the oracles and the mutant harness;
  - `src/walks.ts`: the walk catalogue;
  - `src/timing.ts`: the time basis and the timing record.

  Each is a hand-written check over TypeScript types, as T17 did for the evidence report (ADR-095). These are verification artifacts, not ledger payloads, so no `contracts` schema is added.
- **`fixture@1` and admission (REQ-PLAT-403).** `FixtureBundle` follows L7 §4.1. Its digest (`fixtureDigest`, over its canonical form) is the `fixtureDigest` its cells bind. `admitFixture` lists every rule a bundle breaks, by code and path, never by value:
  - **provenance:** `provenance_missing` for missing sources, reviewer or subject digests, or a capture without its date, adapter digest or released leg; `provenance_invalid` for a synthetic bundle claiming a capture;
  - **exogenous inputs:** `exogenous_input_missing` for the clock, the id sequence (each id once), the random algorithm and seed, the world, the faults, or the transport order (frames numbered from 0 without a gap);
  - **request identity:** `request_identity_missing` for the route, adapter revision, request, tool, schema and profile digests, or usage purpose; `request_digest_mismatch` when an inline request's digest does not recompute;
  - **continuation identity:** `continuation_identity_missing` when a continuation lacks an earlier exchange and its continuation digest, or a continuation digest has no exchange;
  - **sanitation identity:** `sanitation_identity_missing`; a sanitized release bundle names its original and its transformation report, and `sanitized_bundle_not_new` refuses one whose digest equals its original's;
  - **encrypted first capture:** `capture_not_encrypted` for any inline content in a captured bundle. Captured content is T11's sealed `ContentRef` in the `keyed-content@1` domain;
  - **secrets:** `fixture_secret` for a credential anywhere in the canonical bundle;
  - **members:** `unknown_field` for an undeclared member of the bundle, its source, an exchange or a frame, so no content rides outside these rules. An exchange also records its usage provenance and raw terminal reason.

  A synthetic bundle has no capture date, and its instants sit at the Unix epoch, as T18's fixture's do. A captured one names the released paid leg it came from (§3.8).
- **Golden comparison (REQ-PLAT-404).** `compareGolden(expected, actual, review)` diffs the two exactly. A list of the same length whose elements are only reordered is one `order` difference. A difference passes only under a rule of a `ReviewedDifferences` record. That record binds the golden by digest, names its reviewer, is dated and explains its semantic diff. There are three rule kinds:
  - `change`: one path, from one value digest to another;
  - `remap`: newly generated ids, one-to-one, and consistent at every place the old id appears;
  - `range`: a duration within bounds, for performance cases.

  A rule matching every member is refused (`review-blanket`), so there is no accept-all. `PROTECTED_CLASSES` cannot be allowed by any review: authority, order, usage, deadline, digest, producer and cause. These are L7 §4.2's never-normalize list. A difference is protected when it is a reorder, when either value has a digest's shape, or when the member nearest the leaf has a name the class covers. Results give path, status and class, never values.
- **Oracles (REQ-PLAT-405).** Each returns `KitAssertion`s:
  - **`crashOracle`** runs a `CrashSubject` once with no crash, then once per named barrier, killing it there with an `InjectedCrash`. After each kill it runs the subject's public recovery path and its checks. A barrier never reached fails (`crash-point-unreached`), and so does a kill the subject caught (`crash-swallowed`).
  - **`raceOracle`** parks both contenders at their gate, then releases them first-then-second, second-then-first, and together. A contender that never reaches its gate fails (`race-gate-unreached`). No sleep is used.
  - **`modeOracle`** checks observed facts against `MODE_FORBIDS`, over T17's six modes. Recorded and synthetic modes forbid a provider call and network egress. `real-local` and `public-install` forbid a fake clock and an emulated sandbox. `real-provider` forbids a fake clock and a recorded transport. A kit may pass its own table.
  - **`classOracle`** holds each of `contracts`' effect classes to its world bound (`CLASS_BOUNDS`). `pure` and `observe` apply nothing. `idempotent` reaches at most one outcome. `compensable` keeps at most one net application. `irreversible` is applied at most once and never compensated.
  - **`ledgerFacts`** reads only the ledger. **`crossCheck`** compares those counts with counts the caller takes from the world. A disagreement is `world-ledger-divergence`, and nothing to compare is not-run `no-facts`.
- **The mutant harness.** A `MutantSuite` is the original subject, its required mutants, and an oracle.
  - `runMutants` requires the oracle to pass the original (otherwise `oracle-rejects-original`) and to kill each mutant. A survivor is failed `required-mutant-survived`, and a repeated id is `mutant-id-duplicate`.
  - Every listed mutant is required. A kit lists only the mutants it must kill, so there is no optional class and no score.
- **The kit fit (amending ADR-101's kit record).** `StandaloneKit` gains `fixtures` and `mutants`, and S3 runs them:
  - each bundle is admitted (`s3.fixture <id>`, failed `fixture-<code>`);
  - the suite's results join S3 as `s3.mutant <id>`, so a surviving mutant fails S3 and `admitForShipping` refuses the part (`stage_failed`).

  testkit's own kit does three things. It admits a synthetic bundle for the standard task (`test/fixtures/bare-loop.fixture.json`), bound to that run's request digests and to T18's golden by digest. It compares the task's transcript with that golden through `compareGolden`. And its bounded fake part kit kills two required mutants.
- **The walk catalogue (REQ-ARCH-908, C0).** `WALK_CATALOGUE` lists S-a, S-e, S-g and S-j's protected-oracle slice: the four walks §14.1 gives a C0 cell. Each entry carries:
  - its §14.1 path;
  - its X3 §8 disposition, with the binding elements split from that row;
  - one record per adverse branch of X2's table, with its step, its binding and its tier slice. Step a6 of S-a has two adverse branches, so it has two records.

  The slices follow §14.1, X3 §8 and §3.7. S-e's flow guard and browser broker are C2, its malware-feed and waiver branches are C1, S-g's opt-in verify is C1, and S-j's integrity branches are C1. Any other branch whose slice is uncertain is placed at C0, so the claim waits on it. S-a.a10 (reconciliation after terminality) and S-g.g1 (the migration with live runs) carry the OQ-02 residual of §3.4.2. `checkWalkClaim(walk, cells, { tier, layer })` passes only when every branch at or below the tier has a passed result cell, with the branch's id as its id, at the layer or above. The default layer is `live-executed`, REQ-ARCH-908's. A missing, not-run or not-scorable result is `walk_branch_not_run`, a failed one `walk_branch_failed`, and a lower one `walk_branch_below_layer`.
- **The time basis (REQ-PLAT-419, C0).** The two kinds of time are separate types:
  - `FakeClockObservation` (`basis: "fake"`) is fixture time;
  - `ObservedElapsedWait` (`basis: "monotonic-real"`, monotonic readings and wall instants) is a measured wait.

  Neither type-checks as the other. `checkElapsedClaim` also refuses fixture time at run time (`fake_clock_not_elapsed_wait`) and a wait shorter than its claim (`elapsed_wait_short`). `observeElapsedWait` refuses a fake-basis clock. `acceptStopEvidence` admits only a confirmed `StopResult` whose `StopEvidence` names an observed mechanism, proof and time. `target-expiry` is admitted because it is an expiry the target enforced. A `TimeoutRecord` is refused (`timeout_not_stop_evidence`), and so is a `LeaseExpiryRecord`, a lease the target does not enforce (`lease_expiry_not_stop_evidence`). So are a held, unsupported or unproved stop.
- **The timing record (REQ-PLAT-418).** A `TimingRecord` has a claim, a subject digest, a clock basis, and a qualification: the exact host (`timingHost`: OS, release, architecture, CPU model, cores, memory, Node), durability (store and mode) and workload (name and parameters). It also has named conditions. Each condition keeps raw `TimingIteration`s, warm-ups first and apart from the samples, and records how they were taken: `isolated`, or `parallel-suite` (noisy).
  - `sampleTiming` produces a condition from a `TimingClock`, with the clock's basis.
  - `timingRecord` refuses mixed bases (`timing_basis_mixed`).
  - `checkTimingClaim` refuses fewer than five samples, mixed warm-ups, missing raw iterations, a missing host, durability or workload, any basis other than `monotonic-real`, conditions sampled differently, and any undeclared field.

  A comparison is between two conditions of one record, as matched raw samples. The record has no member for an old figure (§13.5).
- **Version.** `testkit` 0.1.2 → 0.1.3 (additions only), with `KIT_VERSION`. The six new async exports are declared in `api/policy.json`.
- **Deviations from L7 §4.1's sketch** (recorded here for REC.2):
  - `oracle.allowedDifferences` becomes `oracle.review`, the digest of the reviewed-differences record, or null. A fixture's author does not allow differences; a reviewed record does.
  - `oracle.expected` is the golden's digest, not a `ContentRef`, because the golden is a committed file.
  - `requestBytes` and `requestDigest` become `request` (inline or sealed) and a `RequestIdentity` carrying L7's request-matching list.
  - Frame bytes are inline for synthetic content and sealed for captured content.
  - `source` adds `leg` (§3.8), `derivedFrom` and `transformationReport`. `ClockAction` is `{ at, byMs }`, and `FixtureCaps` is L7 §4.5's CPU, memory, disk and time caps.
  - `runFixture` and `replayTransport` are not built here. Running a bundle is each kit's scenario, and transport replay is the model part's (FX-MODEL).

## Consequences

- Kits can now carry fixtures and mutants. A part ticket lists its bundles and its required mutants in `test/kit.ts`, and `krn-221.conformance-kits` (CI-11a) runs them.
- T72 builds the ledger invariant checker on `ledgerFacts` and `crossCheck`, T73 the effects crash matrix on `crashOracle`, and T99 its benchmarks on the timing record.
- The fixture ACs close at fixture-verified only:
  - REQ-PLAT-403, -404 and -405 close on LV-11 over the composed build (T106; T121), REQ-PLAT-405 in CI-11a;
  - REQ-PLAT-418 closes on LV-03 HOST (T102; T121);
  - REQ-PLAT-419 is NONE (later): fixture-verified in round 1, live in the round that exercises it.
- REQ-ARCH-908 is decided at round-1 exit. The walks still run on their legs, and `checkWalkClaim` holds each claim until every C0 branch has a passed live result. Because the residual branches stay unscorable in round 1, the S-a and S-g claims stay held.
- The protected classes are found by member name and value shape. A record that hides authority under an unrelated name is still compared, and fails as an unreviewed difference unless a review allows it. A review can allow it, so naming stays the owner's discipline.
- The slice placement of walk branches is this ticket's reading of §14.1, X3 §8 and §3.7, and the uncertain branches are placed at C0. REC.2 can correct the placement.
- Timing samples taken in this build are structural checks only. No test asserts a wall-clock bound.

## Alternatives considered

- **A `contracts` schema for `fixture@1`.** That would add a TypeBox source, an admission record, a minor bump and every peer range for a record no ledger carries. T17's precedent applies (ADR-095).
- **Golden normalization by field list** (scrub ids and timestamps). L7 §4.2 forbids a generic scrub. Reviewed rules over exact comparison keep every difference visible.
- **A mutation score.** L7 says survivors fail the kit and do not merely lower a score. A score would let a kit pass with a survivor.
- **Sleep-based races.** These are nondeterministic and test no specific order. Explicit gates release each order exactly.
- **A branded type for observed waits.** A unique-symbol brand would also stop JSON-loaded records from type-checking. The `basis` literal separates the two kinds just as well, and the run-time check covers untyped callers.
- **Validating `timeBasis` in T17's `validateReport`.** That would change T17's vocabulary, which is out of scope. `modeOracle` and the time-basis types carry the rule here.

## Revisit trigger

- A part ticket needs transport replay or a fixture runner in `testkit` (FX-MODEL).
- A kit needs optional mutants or a mode table beyond `MODE_FORBIDS`.
- T72, T73 or T99 needs a field the oracles or the timing record lack.
- REC.2 or a live leg (T102, T103, T106) corrects a walk branch's slice or binding.
- A later round exercises REQ-PLAT-419's C1 or C2 slice.
