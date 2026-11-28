# @heniochos/evals

The evals part measures runs without changing them. It scores a frozen run's terminal under a declared scorer, keeps not-scorable results out of every rate, seals datasets into content-addressed versions, runs a sandboxed reward-file verifier in a scoring run of its own, and walks a dataset version through an injected engine with the local-task runner. It is a standalone core package with `@heniochos/contracts` as its only dependency. It imports no kernel, and importing it has no side effect.

This package contains no third-party proprietary material.

## Measurement records

- **Declarations.** A scorer declares its scale (binary, ordinal, numeric or categorical), its direction, and whether it gates with a threshold. `checkDeclaration` admits one, `declarationDigest` addresses it, `declares` matches a scorer to it, `checkValue` holds a value to its scale and `passes` applies its threshold. `checkValidatorDeclaration` admits a validator's declaration only with its pass rule and its not-scorable handling.
- **One outcome.** A score is `contracts`' `ScoreRecord`, holding exactly one outcome: scored with its value, not-scorable, or errored. `scoreRecord` builds it and `checkScoreRecord` admits it against the declarations. A scorer that throws, or returns an invalid result, is an instrument error (`instrumentError`, `INSTRUMENT_ERRORS`), never a value.
- **Not-scorable reasons.** Each is a value of the registered `outcome.not-scorable-reason@1` domain with its source note, and `qualify` names it. A value two notes spell needs its note.
- **Read-only measurement.** `createMeasurement` scores a frozen run through the subject's reader and appends only to the scoring run's sink, as `evals.score.recorded` (`scoreRecordedBody`, `MEASUREMENT_SCHEMAS`). `appendOwned` refuses any kind `evals` does not own, so the subject's records read the same before and after.

## Aggregates and trial causes

`aggregate` reports, per scorer, the scored, not-scorable, errored, excluded and no-answer counts (`ScorerAggregate`). The denominator is the scored results alone, so a not-scorable trial is missing data, never a zero, and a rate is null when nothing scored. A trial's one cause comes from its run's ending. `DEFAULT_TRIAL_POLICY` scores a subject ending and never re-runs it, re-runs an infrastructure ending up to twice and then counts it not-scorable, and excludes an operator ending. `checkTrialPolicy` refuses a policy that would re-run subject endings, `retryAllowed` reads it, and `checkTrial` admits a trial.

## Dataset versions and the benchmark-fixture format

`sealDataset` seals cases into a version addressed by the digest of its content (`DatasetVersion`). A case's id is its source's durable id, or else its content hash (`caseRecord`), and a changed version under an old address is refused. `createDatasetStore` holds versions by address. The benchmark-fixture format is `BENCHMARK_FIXTURE_SCHEMA_ID`, checked by `checkBenchmarkFixture`, and `fixtureDataset` seals a fixture into a version. Each case carries its instruction, its starting files and its protected tests.

## The reward-file verifier and scoring runs

- **The verifier.** `createRewardFileVerifier` (`REWARD_FILE_KIND`) runs only after the subject's terminal is its run's head, in a placement of its own whose profile differs from the subject's. It stages the declared artifacts, then the case's protected test files, which must match the validated tuple `instrumentDigest` gives. It clears stale result files first (`CLEAR_PROGRAM`), and reads the reward file, never the exit code, as the reward (`readRewards`, `rewardValue`). Output is validated before any score, within `VERIFIER_LIMITS`. A failure to judge is a typed not-scorable reason, such as `reward_key_missing` or `verifier_timeout`, never a zero.
- **Scoring runs.** `createScoringRuns` opens one scoring run per attempt, separate from the subject's, through the injected `OpenScoringRun` seam. Its header events are caused by the subject's terminal and carry the trial's correlation keys. It records `evals.verifier.started`, the verifier's effect, then one `evals.score.recorded` with the run's terminal (`SCORING_PRODUCERS`, `MAX_SCORING_ATTEMPTS`). An unsealed subject opens nothing.

## The local-task runner, the identity closure and dataset custody

- **The runner.** `createLocalTaskRunner` (`LOCAL_TASK_RUNNER`, the one C0 runner) walks one dataset version K times, 1 to 64 (`RUNNER_LIMITS`). Each trial has its identity: experiment, cell, case and replicate, with a stable id from `trialId`. Each attempt's subject starts through the injected `Engine` with the case's instruction only, never its protected tests, and the runner reads the subject's end from the committed records, waking on an injected hint and never sleeping. An ending whose cause the trial policy re-runs starts the next attempt, and only the final attempt is scored, once sealed. Each trial's score is read back from its scoring run, and the aggregate is computed from those stored records (`LocalTaskReport`).
- **The identity closure.** `identityClosure` builds `IDENTITY_CLOSURE_SCHEMA_ID` for a run: the store, experiment and cell, the dataset version and its cases, the scorers, and each trial's attempt chain and scoring runs with their causes. Each source run has one cut, closed at its terminal or a declared prefix. `checkIdentityClosure` refuses a closure that misses an identity, repeats a trial, or cuts a run inconsistently.
- **Dataset custody.** A case's content reaches the store only as each subject's task, captured as keyed content in the subject's own erasure scope at its first write. A subject whose header does not carry its task keyed is refused `task_not_in_custody`, and nothing is scored. The report and the closure carry identities, digests and positions, never content.

## C0 limits

- One runner, `local-task`, with no imported environments.
- The identity closure binds the C0 subset of the full closure. The portable bundle and its capsule are C1.
- Datasets reach a store only through each subject's task capture. Copies into a dataset scope, and exports, are C1.
- A composition binds the engine, the store, the wake hint and each trial's placements. This page's adopter and examples bind them by hand.

## Adopting `evals` by hand

A hand-rolled loop adopts the part through its public exports, with no kernel, composer or reference agent loaded. This is `test/adopter.ts`, which the conformance kit runs on testkit's bare loop over its stand-in seams. When the loop ends, the runner walks two cases twice, and the loop fails unless every trial has its identity, holds one recorded outcome, was sealed before its own scoring run opened, and the aggregate and the identity closure both hold:

```ts
// The evals part's smallest adopter (spec §11.2, standalone adoption; ADR-100; ADR-292): testkit's
// bare loop, a hand-written loop, adopts the local-task runner with no kernel, composer or reference
// agent loaded. When the loop's run ends, the runner walks a fixture dataset version of two cases K = 2
// times over T92's stand-in seams (runner-support.ts): its engine, the custody stand-in that keys each
// task, the sealing store, the wake hint, the scoring-run opener and each case's reward-file verifier.
// The loop fails unless there is one trial per case and replicate with its identity, each trial holds
// exactly one recorded outcome of its scorer, each subject was sealed before its own scoring run
// opened, the aggregate equals T86's `aggregate` over the stored score records, and the identity
// closure passes `checkIdentityClosure`. The kit's S2 runs `adopt` on the bare loop.
import type { EvalsScoreRecorded, ScoreRecord } from "@heniochos/contracts/measurement";
import {
  type LocalTaskReport,
  type TrialRecord,
  aggregate,
  checkIdentityClosure,
  trialId,
} from "@heniochos/evals";
import type { KitAdoption, LoopSeams } from "@heniochos/testkit";
import { DECLARATION, world } from "./runner-support.js";

/** The adoption's own inputs: K for the runner, the K its checks expect, and a stored score to drop. */
export interface AdoptInputs {
  readonly replicates: number;
  readonly expected: number;
  readonly drop?: boolean;
}
type World = Awaited<ReturnType<typeof world>>;

/** Each check `report` fails, by name: none when the adoption holds. */
async function problems(w: World, report: LocalTaskReport, inputs: AdoptInputs) {
  const out: string[] = [];
  const want = w.fixture.cases.flatMap((c) =>
    Array.from({ length: inputs.expected }, (_, i) => `${c.id}#${i + 1}`),
  );
  const got = report.trials.map(({ identity: { trial, ...rest } }) =>
    trial === trialId(rest) ? `${rest.case}#${rest.replicate}` : "unidentified",
  );
  if (got.join() !== want.join()) {
    out.push("one trial per case and replicate, each with its identity");
  }
  const stored: TrialRecord[] = [];
  for (const [i, t] of report.trials.entries()) {
    const read = (await w.events(t.scoring.run))
      .filter((e) => e.kind === "evals.score.recorded")
      .map((e) => e.payload as EvalsScoreRecorded);
    const bodies = inputs.drop && i === 0 ? [] : read;
    if (
      bodies.length !== 1 ||
      !bodies.every((b) => ["scored", "not-scorable"].includes(b.outcome))
    ) {
      out.push(`${t.identity.trial} holds one recorded outcome of its scorer`);
    }
    const end = t.attempts.at(-1)?.terminal;
    const head = end && (await w.ledger.head(end.run));
    const opened = w.opened.find(
      (o) => (o.header.correlate as { trial?: string } | undefined)?.trial === t.identity.trial,
    );
    const cause = opened?.causes[0];
    if (!end || head?.seq !== end.seq || cause?.seq !== end.seq || cause.hash !== end.hash) {
      out.push(`${t.identity.trial}'s subject was sealed before its scoring run opened`);
    }
    if (t.attempts.some((a) => a.run.run === t.scoring.run.run)) {
      out.push(`${t.identity.trial}'s scoring run is separate from its subject`);
    }
    const results = bodies.map((b) => ({
      scorer: b.scorer,
      declaration: b.declaration,
      outcome: b.outcome === "scored" ? { kind: "scored", raw: b.value } : { kind: b.outcome },
    }));
    stored.push({ ...t.record, results: results as unknown as ScoreRecord[] });
  }
  if (JSON.stringify(aggregate(stored, [DECLARATION])) !== JSON.stringify(report.aggregate)) {
    out.push("the aggregate equals the counts recomputed from the stored score records");
  }
  if (!checkIdentityClosure(report.closure).ok) {
    out.push("the identity closure passes its check");
  }
  return out;
}

/** The adoption over `inputs`: the runner runs at the loop's end, and the loop fails unless every check holds. */
export function adoptWith(inputs: AdoptInputs): (seams: LoopSeams) => Promise<KitAdoption> {
  return async () => {
    const w = await world({ cases: 2, config: { replicates: inputs.replicates } });
    return {
      attach: {
        onEnd: async (result) => {
          if (result.outcome !== "completed") {
            throw new Error(`the loop ended ${result.outcome}`);
          }
          const report = await w.runner().run(w.version.version);
          const failed = await problems(w, report, inputs);
          if (failed.length > 0) {
            throw new Error(`the adoption fails: ${failed.join("; ")}`);
          }
        },
      },
    };
  };
}

/** The kit's S2 adoption: two cases, K = 2. */
export const adopt = adoptWith({ replicates: 2, expected: 2 });
```

The indexed example is `examples/evals/score.ts`: a hand-rolled loop scores its own frozen run in a separate scoring sink, then runs `examples/evals/local-task.ts`. That file binds every seam by hand over `contracts` types alone: an `Engine` whose subject runs hold their task as keyed content, a custody stand-in, a store that refuses a write after a run's terminal, and the verifier's own placement. Its run fails unless the trials, their separate scoring runs, the aggregate and a rebuilt identity closure all hold.

## The conformance kit

`test/kit.ts` runs on testkit's stage runner over the bare loop, and `evals` owes S0 to S4 and S6. Construction is `createLocalTaskRunner`, refused at each of its six required configuration keys and eight seams. S2 checks that the construction is a plain library and runs the adopter above. S3 runs the runner's re-run policy, teardown, the measurement's construction refusals and every case by name, over stand-ins, since `evals` has no other part's edge. S4 shows each configuration key taking effect. S6 is bound to LV-01: its `lv01.` scenarios score the live leg's own run through its sandboxed verifier into a scoring sink of their own, and without the leg they are not run, never passed.

## Claims and their evidence layers

Each claim names the layer its evidence reached, in BM-STATUS-01's words. Nothing here is above `fixture-verified`, and every live leg is owed.

| claim | layer | evidence | the rest is owed to |
|---|---|---|---|
| A score is one outcome under its declaration, and measurement appends only its own kinds to a scoring run | fixture-verified | the kit's S3 cases and `tooling/test/measurement-readonly.test.mjs` | LV-01 (T101, then T121) |
| Aggregates keep not-scorable out of every denominator, and trial causes grade by policy | fixture-verified | the kit's S3 cases | LV-01 (T101, then T121) |
| A dataset version is content-addressed, with stable case ids | fixture-verified | the kit's S3 cases | LV-01 (T101, then T121) |
| The reward-file verifier runs after the seal, in its own placement, over the validated instrument | fixture-verified | the kit's S3 cases, and `tooling/test/verifier-sandbox.test.mjs` through the real macOS sandbox | LV-01 (T101, then T121); HOST-01s; the tamper case G0-01t |
| Each attempt is scored in a scoring run of its own, caused by the subject's terminal | fixture-verified | the kit's S3 cases and `tooling/test/scoring-runs.test.mjs` | LV-01 (T101, then T121) |
| The local-task runner walks a version K times, scores each sealed trial apart and aggregates from the stored records | fixture-verified | the kit's S3 cases and its S2 adoption | LV-01 (T101, then T121) |
| The identity closure binds every trial, run, cause and scorer | fixture-verified | the kit's S3 cases and its S2 adoption | LV-01 (T101, then T121) |
| Dataset content enters the store only keyed, in custody | fixture-verified | the kit's S3 cases and `tooling/test/evals-custody.test.mjs` over the SQLite store and the real keystore | LV-01's byte scan (T101, then T121) |
| The kit's S6 scores a live run apart from its subject | engineered | the `lv01.` scenarios, run over a stand-in context in `test/kit.test.ts` | LV-01 (T101, then T121) |
| The part adopts from its packed tarballs | engineered | the kit's S2 adoption from the workspace build | LV-09 (T118) |
| This page and its adopter, as shown | fixture-verified | `test/docs.test.ts` | LV-11's CI-11a (T106, then T121) |
