/**
 * `@heniochos/contracts/measurement`, C0 slice: the `Scorer` port and what it judges (SD-041;
 * ADR-066; spec §4.1; U1 §3.5), and T86's measurement records (SD-159; ADR-281): the scorer
 * declaration, the score value, the source-qualified not-scorable reason, the validator
 * declaration, the one result record and the `evals.score.recorded` body, and T91's
 * `evals.verifier.started` body, a scoring run's first event (SD-161). `evals` implements the
 * port and checks the records; `verify` shares them. `verify`'s two verdict bodies over the same
 * record (T87a): the gate's decisions carry them as drafts, and the kernel commits them before it acts.
 */
export type { Scorer } from "./seams.js";
export type {
  EvalsScoreRecorded,
  EvalsVerifierStarted,
  NotScorableReason,
  ScoreRecord,
  ScoreScalar,
  ScoreValue,
  ScorerDeclaration,
  ScorerRef,
  ScoringSubject,
  ValidatorDeclaration,
  VerifyRequirementVerdictBody,
  VerifyTaskVerdictBody,
} from "../generated/types.js";
export {
  NOT_SCORABLE_HANDLING,
  NOT_SCORABLE_REASONS,
  NOT_SCORABLE_REASON_DOMAIN,
  SCALE_KINDS,
  SCORE_DIRECTIONS,
  VERIFIER_CONTRACT,
  VERIFIER_KINDS,
} from "./vocabulary.js";
