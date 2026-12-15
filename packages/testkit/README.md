# @heniochos/testkit

Execution evidence and the per-part conformance kits every Heniochos part runs against. Every part
takes `testkit` as a devDependency; its one dependency is `@heniochos/contracts`. This page has one
section per piece:
- **Evidence**: the one outcome vocabulary, acceptance over it, coverage and the round-one exit.
- **Bare loop and seam fakes**: the hand-rolled reference adopter and the fakes it runs over.
- **Conformance kits**: `StandaloneKit`, the stage runner and the `ConformanceReport`.
- **Fixtures, oracles and timing**: the fixture contract, golden comparison, the oracles and mutants,
  the walk catalogue, the time basis and the timing record.
- **Shared vectors**: data that two parts with no edge between them both run.

This package contains no third-party proprietary material.

## Evidence

The evidence module is the one vocabulary that kits, live legs and gate reports use. Its rule is
that no result can be promoted, merged or silently dropped.

**Cells and reports.** An `EvidenceCell` is execution evidence: what ran and how. Each cell binds
its subject, definition, `runtimeDigest`, fixture and oracle digests, its target, `Mode`, layer and
enforcement, and every attempt with its clocks, `RedactedCommand` records and artifact digests. An
`EvidenceReport` holds the cells of one subject. A documentation example binding refers to a cell by
its id, and a cell has no field that points back. No report type has a completeness flag: a finite
set of cells is evidence of those cells only.

**Validation.** `validateReport(report, { scheduled })` rejects any of the following:
- a result that lacks a binding, or carries one in the wrong shape;
- an unknown field;
- two cells with one id, or a scheduled cell missing from the report;
- a dropped or renumbered attempt;
- a passed attempt with no artifacts;
- a recorded or synthetic mode (`pure`, `simulated`, `transport-replay`) that claims a live or public layer;
- a command that still holds a credential.

Each issue names its rule and path, never the value.

**Outcomes.** Each attempt is `passed`, `failed` or `not-run`. A not-run attempt also gives its
`NotRun` class, one of these, and a reason code:
- `blocked`: a prerequisite or authority is missing;
- `unavailable`: a resource is absent;
- `skipped`: deliberately not run.

An observation that ran but could not be scored is missing data. It is a not-run `unavailable`
attempt with the reason `not-scorable` (`NOT_SCORABLE`), and the fold lists it apart, never as a
pass or a failure.

`foldReport` keeps failed, blocked, unavailable and skipped distinct. It returns `passed` only when
at least one required cell ran and every required cell passed. A report with no cells folds to
`skipped`.

**Reruns, flakes and quarantine.** `rerunCell` appends a new attempt that names the attempt it
reruns. It draws on an explicit `RerunBudget` and refuses once that budget is spent. A failed attempt
keeps its cell failed whatever a rerun shows. `quarantineCell` takes one failed cell out of required
acceptance, with a dated, expiring `QuarantineRecord` and a complete `FlakeRecord`. It refuses a safety
failure with `quarantine_safety_failure`. A safety failure is the cell's declared safety property;
a failure in a recorded or synthetic mode counts as a deterministic mismatch.

**Retention and export.** `redactCommand` replaces credential text with its pattern id, keeps
environment names only and keeps the output as its digest. `retain` keeps redacted commands, raw
samples and encrypted content up to a declared byte cap per kind, and refuses beyond the cap with
`artifact_budget`. A kind with no declared cap retains nothing. `exportArtifacts` emits only
artifacts marked `authorized-safe` and refuses every other one by digest.

**Coverage and obligations.** `parseRequirementIndex` reads an index in the spec's Appendix A form.
`joinCoverage` gives each C0 row its fixture cell, the owning part's kit in its round. It also gives
the row either a live cell (leg, kind, gates, named cells and binding) or, for a NONE row, its
statement that no live leg can observe it. Every gap is reported. A routed `ObligationRecord` keeps
its original required evidence. It stays open until a readout of that same evidence is attached, at
the required layer or above and actually run.

**Round-one exit.** `roundOneExit` builds the `RoundOneExit` record for GATE-LIVE-1. Each requirement
gets one of `pass`, `hold`, `not-live`, `platform-held` or `release-gate`. `platformsClaimed` lists only
platforms whose legs all passed. `renderRoundOneExit` prints each status as itself, so a hold always
reads `hold`.

## Bare loop and seam fakes

The bare loop is the hand-rolled reference adopter. Each standalone-required part's kit runs against
it, and so does the `context` kit (REQ-POS-1305). It is framework-free: it imports only `contracts`,
and it loads no kernel, `compose` or composition module.

**The loop.** `createBareLoop(config, deps)` takes the run's identities as JSON `config`: the model,
run, account, principal, generation, policy, fence and case. Its `deps` hold seven seams: `model`,
`sink`, `reader`, `exec`, `decisions`, `meter` and `scorer`. On each step, `run(task, { maxSteps })`:
1. offers the model request to the hooks;
2. reserves one model call on the meter;
3. streams the model and settles the reservation;
4. has the decision point decide each tool call, and runs a permitted one;
5. appends the step to the run.

The built-in `exec` tool runs its `argv` through the `ExecHandle`, under the permit. The run ends with
one of these outcomes:
- `completed` on a finished turn with no tool call;
- `budget_exhausted` when the meter refuses, or at the step limit;
- `refused` when a hook refuses a request;
- `cancelled` on an aborted stream;
- `failed` on a model error.

The loop then appends the terminal event, reads the run back through the `LedgerReader`, and has the
`Scorer` score it. `LoopResult` carries the outcome, the step count, the terminal event's reference
and the score.

**Attaching a part.** A `LoopAttachment` brings a wrapped `model` client, more `tools` (each a
`LoopTool` that names the capability it needs), or `attach` hooks. The hooks are `beforeModel`,
`afterModel`, `beforeTool`, `afterTool` and `onEnd`, and a `before` hook may replace or refuse what it
is given. Any seam the part does not provide is a fake.

**The fakes.** Each fake implements its `contracts` declaration and is made by the factory convention,
`createFakeX(config, deps)`:
- `createFakeLedger`: an `EventSink` per run (`sink(run)`) and a `LedgerReader` over the scope. An
  append commits its group whole and returns its position. A bad kind, an empty group or another scope
  refuses. Every event records one producer reference and the run's conversation, both configurable.
- `createFakeModel`: replays scripted `FakeTurn`s as normalized streams. Each stream ends with exactly
  one terminal event, and usage and cost are explicit unknowns.
- `createFakeExec`: an emulated workspace. It has a built-in `echo` and scripted programs, refuses a
  stale fence, and checks the pre-image before a write.
- `createFakeProbe`: a sandbox backend's capability record and enforcement probe, the shape run
  admission binds. Each probe reports the configured level (`full`, `partial` or `none`) for the
  profile it was given, and runs nothing.
- `createFakeDecisionPoint`: permits or asks by requirement kind, and denies by default. A permit
  carries an `Authorization` that `verify` binds to its effect and generation.
- `createFakeBudget`: reserves within integer allocations and refuses past them (`budget_exhausted`).
  A repeated operation returns its first outcome and is never charged twice.
- `createFakeScorer`: scores a run by its case's verdict after reading the terminal event. A missing
  event or verdict is `not-scorable`, never a zero.

Under `steppedClock`, `sequentialIds` and `seededRandom`, every fake and the loop are deterministic.
`createLoopFixture()` wires all six for one synthetic run. Its clock starts at the Unix epoch, so no
fixture instant is a real date.

**The adoption check.** `checkPlainLibrary(construct, config, deps)` constructs a part once and
watches for the five lookups that REQ-KRN-200 forbids: an `environment-variable`, a `global`, a
`registry`, a `container` and a `context-object`. It passes only a part made from its seams and its
typed configuration alone. A finding names the lookup and where it was made, never a value.

**Examples.** Each landed example exports `adopt(seams)`, which returns its attachment. Rule R9
compiles the example and runs it against this loop over the fixture. The example passes when the run
completes.

```ts
import { refusal } from "@heniochos/contracts";
import { type LoopAttachment, checkPlainLibrary, createBareLoop, createLoopFixture } from "@heniochos/testkit";

// A part that refuses any request whose history is over its budget, attached through a hook.
const guard: LoopAttachment = {
  attach: { beforeModel: async (request) => (request.messages.length > 20 ? refusal("history_over_budget", "the history is too long") : request) },
};

const fixture = createLoopFixture();
const deps = { ...fixture.seams, ...fixture.deps, ...guard };
const result = await createBareLoop(fixture.config, deps).run(fixture.task, { maxSteps: 4 });
const adopted = await checkPlainLibrary(createBareLoop, fixture.config, deps);
export const summary = { outcome: result.outcome, score: result.score.kind, adoption: adopted.outcome };
```

## Conformance kits

Every part of the 40-part map ships a conformance kit at its tier. A kit is a `StandaloneKit`, and
`runStandalone(kit, options)` runs it over the bare loop and the seam fakes into a JSON
`ConformanceReport`. The runner runs every stage and reports each one:
- **S0**, static isolation, and **S1**, public API only, need a parser and the package graph. The CI
  side runs them and passes them in as `options.stages`.
- **S2**, bare-loop adoption: `checkPlainLibrary` over the part's `construct`, a loop run that
  completes with the part's `adopt` attached, and the CI side's module-load probe (`options.probe`).
- **S3**, contract scenarios: the owner's `scenarios`, plus the cases every kit owes:
  - each `required` configuration key and seam, removed in turn, refuses at construction with a typed
    `Refusal` and no permissive default;
  - each embedded policy (`PolicyCase`) switched off makes no attempt, and every attempt shows in the
    part's events;
  - every event is in the part's `namespace` and carries the event envelope;
  - after `dispose`, no global slot or process listener is left registered;
  - for `authority`, no input the run supplies (`FloorCase`: prompt content, tool output, a mode
    switch) lowers the default decision.
- **S4**, knobs and limits: every configuration key needs a case. A `KnobCase` is observed at two
  values, and equal observations make it inert. A `LimitCase` must trip below its boundary and hold at
  and above it. A knob with a dormant precondition is not-run. Only a knob whose test passed is
  `eligible` as an experiment factor, and only for the report's `implDigest`.
- **S5**, one foreign loop, starts at C1. **S6**, a live leg, runs the kit's `live` scenarios through
  the `options.live` hook (`LiveLeg`), and only for a part with a real backend. With no backend it is
  not-run with the reason `not-applicable`.

**Which stages a part needs.** `STAGE_TABLE` is the per-part stage table. `requiredStages(part, tier)`
reads it, and a part outside the map takes S0–S4. A composition is refused: its census checks it.
Each stage folds its assertions with `foldStage`, in the evidence vocabulary above. `summarise` passes
a report only when every required stage passed and no stage failed, so a not-run stage is never a
pass.

**The report.** `validateConformanceReport` checks every binding and every stage's outcome against its
assertions. It also checks the summary against the stages. `admitForShipping` admits only a passing
report. It refuses an inert knob (`knob_inert`), a failed stage (`stage_failed`) and a required stage
that did not run (`stage_not_run`). A flaky scenario is quarantined only by T17's dated, expiring
`QuarantineRecord`, which the report lists. A failure in a recorded or synthetic mode is never
quarantined.

**The standalone set and the plan.** `STANDALONE_REQUIRED` declares the thirteen standalone-required
parts, each at the tier it is first required (`hosting`, `trace` and `experiments` at C1).
`NEXT_ADOPTION_TIER` names `context`, `tools`, `instructions` and `verify`. `conformancePlan` seals a
part version's S0–S6 plan by digest: its kernel-free public adoption, its actual backend and its
foreign-consumer stage. `checkConformancePlan` refuses a plan missing any of them, a stage weaker than
the table, or a digest that does not match.

**S3 in shards.** A kit whose owner scenarios take long may declare `shards`: a list of shards, each
a list of scenario ids, with no id twice and no shard empty. `runShard(kit, index)` runs one shard's
scenarios alone, as S3 runs them: each on a fresh fixture, with its events checked for the namespace
and the event envelope. It returns a JSON `ShardResult`. `runStandalone(kit, { …, shards })` then
takes each declared shard's verdicts from its one matching result, in the kit's own order, and runs
the scenarios in no shard itself. It applies the kit's quarantine records at its own instant, so the
merged report equals the in-process one in every member but `at` and the report's Node, OS and
architecture record. A declared shard with no result is not-run `blocked`
(`shard-result-not-supplied`), never a pass. A result from another kit, for an undeclared shard, a
second result for one shard, or a result with other ids fails S3 by name, and so does a declaration
that names an unknown id, names one twice or holds an empty shard. Without the option, every
scenario runs in-process.

**Running kits in CI.** A part's kit is `test/kit.ts` in its package, and it exports `kit`. The LV-11
check `krn-221.conformance-kits` runs every landed kit in a fresh process over the built packages,
with S0, S1 and the probe from the CI side, and seals each such part's plan once its example runs
kernel-free. A kit that declares shards runs each one in its own process, at most three at once,
then its main run with their results, all under the kit's one deadline; the probe covers every one
of those processes. `testkit`'s own kit drives `runStandalone` over a bounded fake part kit. `arch-901.standalone-set` checks that each landed standalone-required part has its kit
and a smallest adopter that loads no kernel, composer or server.

**Example.** This is `examples/testkit/kit.ts`, the package's adoption example:

```ts
// A third party's part, checked by testkit's stage runner with no other Heniochos part loaded.
import {
  type KitAdoption,
  type LoopSeams,
  type StandaloneKit,
  admitForShipping,
  runStandalone,
} from "@heniochos/testkit";

/** The part: a hook that counts the model requests the loop makes. */
export function createRequestCounter(): KitAdoption & { readonly requests: () => number } {
  let n = 0;
  return { attach: { beforeModel: async (request) => ((n += 1), request) }, requests: () => n };
}

/** The adoption entry: the part, attached to the bare loop's seams. */
export const adopt = (_seams: LoopSeams): KitAdoption => createRequestCounter();

/** Its kit at C0. It gives S2 only, so S3 and S4 are not-run, and S0 and S1 wait on the CI side. */
export const kit: StandaloneKit = { part: "request-counter", tier: "C0", adopt };

/** Its report never ships while a stage its tier requires has not run. */
export async function check(): Promise<{ readonly status: string; readonly ships: boolean }> {
  const report = await runStandalone(kit, {
    subject: { version: "0.1.0", implDigest: `sha256:${"0".repeat(64)}` },
  });
  return { status: report.summary.status, ships: admitForShipping(report).ok };
}
```

## Fixtures, oracles and timing

These are the deterministic inputs and independent checks that kits and live legs rely on. The rule
throughout is that a deterministic fixture never stands in for stochastic quality, an elapsed wait or
stop evidence.

**Fixtures.** A `FixtureBundle` is the `heniochos/fixture@1` contract (`FIXTURE_SCHEMA`). It fixes a
cell's exogenous inputs: the clock, the id sequence, the random algorithm and seed, the world, the
transport order and the fault barriers. Its digest (`fixtureDigest`) is the cell's `fixtureDigest`.
`admitFixture` admits a bundle only when:
- its source and provenance are complete. A synthetic bundle claims no capture. A captured one names
  when, through which adapter and in which released paid leg it was captured.
- every exogenous input is fixed.
- each model exchange carries its exact `RequestIdentity`, and a continuation its continuation
  digest. An inline request's digest is recomputed.
- its sanitation identity is named. A sanitized release bundle is a new bundle, with its original
  and a transformation report.
- captured content is sealed from its first write (a `ContentRef`), never plaintext
  (`capture_not_encrypted`).
- it holds no credential (`fixture_secret`).
- it carries only its declared members (`unknown_field`), so no content rides outside these rules.

A kit lists its bundles in `fixtures`, and S3 admits each one.

**Golden comparison.** `compareGolden(expected, actual, review)` compares typed facts exactly. A
difference passes only when a `ReviewedDifferences` record allows it. That record binds the golden by
digest, names its reviewer and explains its semantic diff. Each of its rules is a `change` of one
value, a one-to-one `remap` of new ids through every reference, or a `range` for a duration. There is
no accept-all rule (`review-blanket`). A difference in a `PROTECTED_CLASSES` member fails whatever the
review says: authority, order (including a reordered list), usage, deadlines, digests, producer
identity and error causes. Each difference is reported by its path and status, never by its value.

**Oracles and mutants.** Each oracle returns `KitAssertion`s:
- `crashOracle` kills a `CrashSubject` at each named barrier (`InjectedCrash`), runs its public
  recovery path and checks the outcome. A barrier never reached, or a kill the subject caught, fails.
- `raceOracle` parks both contenders at their gate, then releases them in each of `RACE_ORDERS`: one
  order, the other, and together. No sleep-based race is an ordering test.
- `modeOracle` fails an observation that shows a fact its mode forbids (`MODE_FORBIDS`). A recorded
  mode makes no provider call, and a live mode runs on no fake clock or emulated sandbox.
- `classOracle` holds each effect class to its world bound (`CLASS_BOUNDS`). For example, an
  `irreversible` effect is applied at most once.
- `ledgerFacts` counts what the ledger claims, and `crossCheck` compares it with what the world shows.
  A disagreement is `world-ledger-divergence`.

`runMutants` runs a `MutantSuite`'s oracle on the original subject, which must pass, and then on each
required mutant, which must be killed. A kit lists its suite in `mutants`, and a surviving mutant
fails S3 with `required-mutant-survived`. A survivor fails the kit; it does not merely lower a score.

**The walk catalogue.** `WALK_CATALOGUE` lists the adverse branches of each scenario walk that has a
C0 cell: S-a, S-e, S-g and S-j's protected-oracle slice. Each branch names the binding it executes
against and the tier slice it belongs to. `checkWalkClaim(walk, cells)` allows a claim only when
every branch at the claimed tier has a passed result at the required layer. A missing, failed,
below-layer or not-scorable result holds the claim.

**The time basis.** A `FakeClockObservation` is fixture time, and an `ObservedElapsedWait` is a wait
measured on a real monotonic clock (`observeElapsedWait`). The two types never stand in for each other,
and `checkElapsedClaim` refuses fixture time at run time too. `acceptStopEvidence` admits only a
confirmed stop with its observed mechanism and proof. It refuses a `TimeoutRecord`
(`timeout_not_stop_evidence`) and a `LeaseExpiryRecord` (`lease_expiry_not_stop_evidence`).

**The timing record.** `sampleTiming` keeps each raw iteration, with warm-ups apart from samples, and
records how the samples were taken (`TIMING_COLLECTIONS`). Samples taken inside the parallel test
suite are `parallel-suite`, which is noisy. `timingRecord` builds a `TimingRecord` and refuses mixed
clock bases. `checkTimingClaim` refuses any of the following:
- fewer than `TIMING_MIN_SAMPLES` samples in a condition;
- warm-ups mixed into the samples;
- a condition without raw iterations;
- a missing host (`timingHost`), durability or workload qualification;
- fixture time;
- conditions sampled in different ways.

A comparison is made only between two conditions of one record, as matched raw samples. The record has
no field for an old figure.

```ts
import { acceptStopEvidence, checkTimingClaim, sampleTiming, timingHost, timingRecord } from "@heniochos/testkit";

// Time a step on the real monotonic clock: two warm-ups kept apart, then five raw samples.
const sampled = await sampleTiming("noop", () => {}, { warmups: 2, samples: 5, collection: "isolated" });
const qualification = { host: timingHost(), durability: { store: "none", mode: "in-memory" }, workload: { name: "noop", parameters: {} } };
const record = timingRecord({ claim: "noop step cost", subjectDigest: `sha256:${"0".repeat(64)}`, qualification }, [sampled]);
export const admitted = checkTimingClaim(record).ok;

// A timeout ends the wait, not the target: it is never stop evidence.
export const stop = acceptStopEvidence({ kind: "timeout", afterMs: 30_000 });
```

## Shared vectors

`HOST_VECTORS` is the one host-containment set that `authority`'s `contains` and `egress`'s host
matcher both run (ADR-183). Each `HostVector` is a grant's host entry, a canonical request `host:port`
and whether the grant holds it: a wildcard holds every depth below its domain but never the domain
itself, an IP literal is never under a wildcard, and the port must be equal.

`CAPABILITY_VECTORS` hold `tools`' requirement builders and `authority`'s `contains` to one reading
(ADR-202). Each `CapabilityVector` is what a builder is given (`derive`), the requirement it states in
`authority`'s normal form, a grant, and whether the grant contains the requirement. `tools` runs the
builders against `requirement`; `authority` checks the normal form and the containment.

`EFFECT_CLASS_VECTORS`, `CLASS_READING_VECTORS` and `EFFECT_SPEC_VECTORS` hold `tools` and `effects` to
one caution order, `contracts`' `EFFECT_CLASSES` (ADR-201): the lower-only clamp of a classifier's answer under
a declared class, a consumer's reading of a recorded class (an unregistered value is `irreversible`),
and the registry rule's verdict on an effect spec.

`AUTHORIZATION_VECTORS` hold `authority`'s decision point and the enforcement points that check its
`Authorization` (`sandbox`'s `ExecHandle`, `effects`' gate) to one answer for each presentation (ADR-205):
none (`absent`), one never minted (`forged`), the minted one with its digest replaced (`mismatched`), and a
single-use one presented twice (`reused`). `createStandInAuthority` is the stand-in the enforcement points'
suites mint and check with, and `standInDecisionDrafts` the stand-in of `authority`'s drafts builder that
the gate's suite commits; `authority`'s suite holds its real guard, `verify` and drafts to both.

`APPROVAL_VIEW_VECTORS` and `approvalViewSuite` hold every C0 surface that renders `contracts`'
`ApprovalView` (rich, plain and headless) to one contract (ADR-218). Each `ApprovalViewVector` is a
requirement in `authority`'s normal form, the exact scope lines `authority`'s `displayScope` gives it,
and a view in a state the contract treats differently: pending, held on an uncertain clock, with no
reachable route, with absent enforcement, and approved with a later dispatch refusal. A surface runs
the suite through its own `ApprovalViewAdapter` (`show`, `input`, `authChanged`) and every
`ViewCheck` must hold: the scope lines shown verbatim, deny one deliberate action, an approval only by
an offered scope plus a separate confirmation, nothing from a stray Enter, a paste or navigation, typed
holds shown and never approvable, history apart from the current state, and on an auth change controls
off and preview text cleared until a reauthentication succeeds.

## Live-job control (T98)

Every paid or credentialed job of round 1 runs through `admitJob` and `runJob` (SD-054, ADR-384),
and nothing in them calls a provider: each step is the caller's. `ROUND_ONE_JOBS` is the round's
finite list (`RoundOneJobs`): its jobs (each a `RoundOneJob`, LV-01 to LV-13, with its `LiveGate`s
and whether it spends money), the live core's four parts (`model`, `sandbox`, `ledger`, `evals`),
and its two witnesses, S-HR1 standalone and the reference agent's run composed. LV-14 is optional
and is not on it, and a job that is not on it, or not at one of its gates, is refused.

`createJobBook` makes the round's `JobBook` over its cap. `release` gives each gate its share once,
under the operator's release reference, and refuses releases past the cap; `remaining` is what a
gate's release still holds, and `entry` is one job's `JobEntry`. `admitJob` takes a `JobPlan` and
its `JobAdmissionDeps` (the book, a presence check by name, and a STOP-PAID reading) and returns a
`JobAdmission` or a refusal. A paid job is admitted only when STOP-PAID is absent, the plan's
`authorization` is its gate's release, its route credential is among its named credentials and
each is present (a `JobCredential` records `provided: yes/no`, never a value), its worst case is
priced by a `JobPrice` under `JobLimits`, and that worst case fits what the gate's release still
holds. The worst case is then reserved.

`runJob` takes the admission and its `JobRunDeps` and runs one `JobStep` at a time, once. Before
every paid step it reads STOP-PAID, and the step's worst case must fit each of `JOB_LIMITS` (a
`JobLimit`: call, trial, job and aggregate). A step's `JobUsage` that the price table cannot settle
(a count left out, an unpriced tier, a step that throws) holds the job: its reservation stays,
never counted as zero, until `JobBook.reconcile` records the cost. There is no retry and no
fallback. The `JobRecord` holds the outcome, the exact spend, and the stop's or hold's reason. Each
refusal, stop and hold carries a `JobCode` of `JOB_REFUSALS`, a code another part already spells:
STOP-PAID is `forbidden` with the path naming it, a limit is `budget_exhausted` with the path
naming the limit, and a hold is `reservation_held`.

The book outlives a process through its journal (ADR-396): `JobBook.journal` returns a frozen
`JobJournal`, each gate's release and each attempt's entry in order, and `createJobBook({ cap,
journal })` restores the book from it, with the same shares, entries and next attempt. A journal
that does not replay (a release that `release` refuses, an entry out of its job's attempt order,
under no release or not in USD) is refused `invalid_params`.

`openJobChildren` gives a job's CI and participant processes (`JobChildren`) an isolated HOME, with
TMPDIR under it, and an explicit allowlist of names, under `contracts`' spawn-environment contract
(SD-176). Before any child starts it takes the job's named credentials out of the environment
object it reads (`JobChildrenDeps`) and hands them to the job's `JobBroker`, whose placeholders and
routes are merged after the allowlist, so a model key is reached only through the broker. A value
holding one of the job's credentials or a credential-shaped one refuses (`secret_in_environment`,
`credential_pattern_in_environment`), as does an argument holding one (`credential_in_argv`) or a
name in both parts (`env_name_conflict`). Each child runs by its executable's path with piped
streams and no shell, and its `JobChild` carries its command as names-only evidence.

The example below is `test/live-job.ts` as it is. testkit's docs test runs it with a step that
drives the bare loop over `createLoopFixture`: the fake model meters nothing, so the job is held.

```ts
// One paid job under live-job control: GATE-LIVE-0's release, LV-10's admission, and its run.
import type { Money, Refusal } from "@heniochos/contracts";
import {
  type JobBook,
  type JobRecord,
  type JobRunDeps,
  admitJob,
  createJobBook,
  runJob,
} from "@heniochos/testkit";

const usd = (coefficient: string, scale = 0): Money => ({
  currency: "USD",
  amount: { coefficient, scale },
});
const KEY = "ANTHROPIC_API_KEY";

/** `present` says whether a credential is set, by name; `stopPaid` reads the STOP-PAID file. */
export async function liveJob(
  deps: Pick<JobRunDeps, "stopPaid" | "step"> & { present: (name: string) => boolean },
): Promise<{ book: JobBook; record?: JobRecord; refused?: Refusal }> {
  const book = createJobBook({ cap: usd("162") });
  book.release("GATE-LIVE-0", usd("27"), "release-g0");
  const admission = admitJob(
    {
      id: "LV-10",
      gate: "GATE-LIVE-0",
      authorization: "release-g0",
      credentials: [KEY],
      routeCredential: KEY,
      trials: 2,
      callsPerTrial: 3,
      callBounds: { inputTokens: 8192, outputTokens: 1024 },
      price: { inputPerMTok: usd("10", 2), outputPerMTok: usd("50", 2) },
      limits: { call: usd("1", 2), trial: usd("30", 2), job: usd("60", 2) },
      childEnvNames: ["PATH", "LANG"],
    },
    { book, present: deps.present, stopPaid: deps.stopPaid },
  );
  if ("kind" in admission) {
    return { book, refused: admission };
  }
  return { book, record: await runJob(admission, { book, ...deps }) };
}
```

## The NFT report (T99)

Spec §14.2's nonfunctional targets are planning targets, and a missed one holds its performance
claim. `NFT_TARGETS` holds them, each an `NftTarget`: its NFT (`NftId`, one of `NFT_IDS`), its
statistic (`NftStatistic`), direction, limit, unit, platform and tier. NFT-5's Linux target stays
unset, a null limit, until LV-12, and nothing meets an unset target.

`judgeNft` sets one condition of a timing record against a target (`NftMeasured`), by nearest rank,
less another condition's median where one is given, as NFT-5 sets its sandboxed command against the
plain one. A record that `checkTimingClaim` refuses, a host other than the target's platform, or a
figure past the limit holds the claim. Only a valid record inside the limit meets it, and nothing is
ever passed. A line that did not run (`NftNotRun`) names T17's not-run class and its reason code.
Each `NftLine` keeps its sample size, its warm-ups, discarded and counted, its platform and its
`NftVerdict`.

`nftReport` builds an `NftReport` over its lines. The report carries `NFT_STATEMENT`: no figure in
it is a public performance claim before a release gate. It holds one `NftClaim` per NFT and platform
at C0, held on any held line and met only when all its lines are met, and a T17 evidence report with
one cell per line. A met line's cell is `passed`, a held line's is `failed` with the reason
`claim-held`, and a not-run line's keeps its class. `checkNftReport` validates the evidence with
`validateReport`, then refuses:
- a line without its sample size (`nft_samples_missing`), warm-ups (`nft_warmups_missing`),
  platform (`nft_platform_missing`) or verdict (`nft_verdict_missing`);
- a measured line under `TIMING_MIN_SAMPLES` samples, and a met line past its limit;
- a cell whose outcome is not its line's verdict, and a claim its lines contradict;
- a report that leaves any of NFT-1 to NFT-6 uncovered.

T99's report, `docs/build/reports/T99-nft-macos.json`, is written by
`node test/nft-report.ts --out <file>`, which runs no measurement. It carries T72's NFT-2 record
and T97a's NFT-5 record from the named Mac, both held, and leaves NFT-1, NFT-3, NFT-4 and NFT-6
not-run until their measurements land.

The example below is `test/nft-example.ts` as it is, and the docs test runs it.

```ts
// NFT-1's p50 target set against a seeded record: steps of 4 ms meet it, and the same steps slowed to
// 6 ms hold the claim. No verdict here is a public performance claim.
import type { Digest } from "@heniochos/contracts";
import { NFT_TARGETS, type NftVerdict, type TimingRecord, judgeNft } from "@heniochos/testkit";

const target = NFT_TARGETS.find(
  (t) => t.name === "step-overhead-p50" && t.platform === "darwin-arm64",
);

/** Five seeded steps of `ms` each on the named Mac, after one warm-up kept apart. */
function seeded(ms: number): TimingRecord {
  const host = { os: "darwin", osVersion: "23.4.0", arch: "arm64", cpu: "seeded", cores: 1 };
  return {
    record: "testkit.timing-record",
    schemaVersion: 1,
    claim: "NFT-1: per-step overhead, seeded",
    subjectDigest: `sha256:${"0".repeat(64)}` as Digest,
    basis: "monotonic-real",
    qualification: {
      host: { ...host, memoryBytes: 1, node: "24.15.0" },
      durability: { store: "sqlite", mode: "sqlite-wal-full-fullfsync" },
      workload: { name: "seeded-steps", parameters: { steps: 5 } },
    },
    conditions: [
      {
        name: "step",
        collection: "isolated",
        warmups: [{ iteration: 1, phase: "warmup", ms }],
        samples: [2, 3, 4, 5, 6].map((iteration) => ({ iteration, phase: "sample" as const, ms })),
      },
    ],
  };
}

/** The verdict on steps of `ms`: met inside NFT-1's 5 ms, held past it, never passed. */
export function verdictAt(ms: number): NftVerdict {
  if (target === undefined) {
    throw new Error("NFT-1's p50 target is missing");
  }
  const record = seeded(ms);
  const line = { cell: "nft-1.example", part: "kernel", target, source: "seeded" };
  return judgeNft({ ...line, record, condition: "step" }).verdict;
}
```
