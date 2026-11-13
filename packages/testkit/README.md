# @heniochos/testkit

Execution evidence and the per-part conformance kits every Heniochos part runs against. This page
grows with the package; the conformance-kit sections join it as the kits land.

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
