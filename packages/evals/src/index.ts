/**
 * `@heniochos/evals`, T86's slice: the measurement records (SD-159, SD-160; ADR-281; spec §11.2).
 * Scorer declarations and score values over `contracts`' shared score record, the one-outcome
 * rule, the source-qualified not-scorable vocabulary, per-scorer aggregates that keep not-scorable
 * results out of every denominator, the per-cause trial retry and grade policy over T13's
 * `run.cause@1`, content-addressed dataset versions with stable case ids, the benchmark-fixture
 * format, and read-only measurement. `contracts` is its only dependency, and importing it does
 * nothing. T91's slice: the C0 scorer, the reward-file verifier `heniochos/verifier@1` in a sandbox
 * placement of its own, with its protected instruments and cause-based missingness (SD-162), and one
 * scoring run per scoring attempt, its header caused by the subject's terminal (SD-161; ADR-290). T92's
 * slice (SD-163; ADR-291): the `local-task` runner, which walks one dataset version over K replicates
 * through an injected engine and scores each trial in its own scoring run, and the C0 identity
 * closure. The kit's adoption and knob stages, the docs page and the full example are T92a's.
 */
export { type ScorerAggregate, aggregate } from "./aggregate.js";
export {
  PART,
  checkDeclaration,
  checkValue,
  declarationDigest,
  declares,
  passes,
} from "./declaration.js";
export {
  BENCHMARK_FIXTURE_SCHEMA,
  BENCHMARK_FIXTURE_SCHEMA_ID,
  type BenchmarkCase,
  type BenchmarkFixture,
  type CaseInput,
  type CaseRecord,
  type DatasetStore,
  type DatasetVersion,
  caseRecord,
  checkBenchmarkFixture,
  createDatasetStore,
  fixtureDataset,
  sealDataset,
} from "./dataset.js";
export {
  type Measurement,
  type MeasurementConfig,
  type MeasurementDeps,
  appendOwned,
  createMeasurement,
  scoreRecordedBody,
} from "./measure.js";
export {
  INSTRUMENT_ERRORS,
  type InstrumentError,
  MEASUREMENT_SCHEMAS,
  checkScoreRecord,
  checkValidatorDeclaration,
  instrumentError,
  qualify,
  scoreRecord,
} from "./record.js";
export {
  type ClosureAttempt,
  type ClosureInput,
  type ClosureScoring,
  type ClosureTrial,
  IDENTITY_CLOSURE_SCHEMA,
  IDENTITY_CLOSURE_SCHEMA_ID,
  type IdentityClosure,
  type Position,
  type SourceCut,
  checkIdentityClosure,
  identityClosure,
} from "./identity.js";
export {
  LOCAL_TASK_RUNNER,
  type LocalTaskConfig,
  type LocalTaskDeps,
  type LocalTaskReport,
  type LocalTaskRunner,
  type LocalTrial,
  RUNNER_LIMITS,
  type SubjectAttempt,
  type TrialIdentity,
  createLocalTaskRunner,
  trialId,
} from "./runner.js";
export {
  type CausePolicy,
  DEFAULT_TRIAL_POLICY,
  MAX_RETRIES,
  TRIAL_GRADES,
  type TrialGrade,
  type TrialPolicy,
  type TrialRecord,
  checkTrial,
  checkTrialPolicy,
  retryAllowed,
} from "./trial.js";
export {
  type AttemptSeams,
  MAX_SCORING_ATTEMPTS,
  type OpenScoringRun,
  SCORING_PRODUCERS,
  SCORING_SCHEMAS,
  type ScoringAttempt,
  type ScoringRuns,
  type ScoringRunsConfig,
  type ScoringRunsDeps,
  type VerifierPlacement,
  createScoringRuns,
} from "./scoring.js";
export {
  CLEAR_PROGRAM,
  type ExecuteSeams,
  type PlacementView,
  type PrepareSeams,
  type Prepared,
  REWARD_FILE_KIND,
  type RewardFileConfig,
  type RewardFileSpec,
  type RewardFileVerifier,
  type RewardReading,
  type StagedFile,
  VERIFIER_LIMITS,
  VERIFIER_SPEC,
  VERIFIER_TOOL,
  type VerifierIntent,
  type VerifierRun,
  createRewardFileVerifier,
  instrumentDigest,
  readRewards,
  rewardValue,
} from "./verifier.js";
