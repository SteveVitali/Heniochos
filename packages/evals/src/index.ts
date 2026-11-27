/**
 * `@heniochos/evals`, T86's slice: the measurement records (SD-159, SD-160; ADR-281; spec §11.2).
 * Scorer declarations and score values over `contracts`' shared score record, the one-outcome
 * rule, the source-qualified not-scorable vocabulary, per-scorer aggregates that keep not-scorable
 * results out of every denominator, the per-cause trial retry and grade policy over T13's
 * `run.cause@1`, content-addressed dataset versions with stable case ids, the benchmark-fixture
 * format, and read-only measurement. `contracts` is its only dependency, and importing it does
 * nothing. The local-task runner, the kit and the docs page are T92's.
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
