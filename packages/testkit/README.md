# @heniochos/testkit

Execution evidence and the per-part conformance kits every Heniochos part runs against. Every part
takes `testkit` as a devDependency; its one dependency is `@heniochos/contracts`. This page has one
section per piece:
- **Evidence**: the one outcome vocabulary, acceptance over it, coverage and the round-one exit.
- **Bare loop and seam fakes**: the hand-rolled reference adopter and the fakes it runs over.
- **Conformance kits**: `StandaloneKit`, the stage runner and the `ConformanceReport`.

The fixtures, oracles and timing record join as their own section when they land.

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
  refuses.
- `createFakeModel`: replays scripted `FakeTurn`s as normalized streams. Each stream ends with exactly
  one terminal event, and usage and cost are explicit unknowns.
- `createFakeExec`: an emulated workspace. It has a built-in `echo` and scripted programs, refuses a
  stale fence, and checks the pre-image before a write.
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

**Running kits in CI.** A part's kit is `test/kit.ts` in its package, and it exports `kit`. The LV-11
check `krn-221.conformance-kits` runs every landed kit in a fresh process over the built packages,
with S0, S1 and the probe from the CI side, and seals each such part's plan once its example runs
kernel-free. `testkit`'s own kit drives `runStandalone` over a bounded fake part kit. `arch-901.standalone-set` checks that each landed standalone-required part has its kit
and a smallest adopter that loads no kernel, composer or server.

**Example.** This is `examples/testkit/kit.ts`, the package's adoption example:

```ts
// A third party's part, checked by testkit's stage runner with no other Heniochos part loaded.
import { type KitAdoption, type LoopSeams, type StandaloneKit, admitForShipping, runStandalone } from "@heniochos/testkit";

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
  const report = await runStandalone(kit, { subject: { version: "0.1.0", implDigest: `sha256:${"0".repeat(64)}` } });
  return { status: report.summary.status, ships: admitForShipping(report).ok };
}
```
