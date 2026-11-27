/**
 * `@heniochos/contracts/measurement`, C0 slice: the `Scorer` port and what it judges (SD-041;
 * ADR-066; spec §4.1; U1 §3.5), and T86's measurement records (SD-159; ADR-281): the scorer
 * declaration, the score value, the source-qualified not-scorable reason, the validator
 * declaration, the one result record and the `evals.score.recorded` body. `evals` implements the
 * port and checks the records; `verify` shares them.
 */
export type { Scorer } from "./seams.js";
export type {
  EvalsScoreRecorded,
  NotScorableReason,
  ScoreRecord,
  ScoreScalar,
  ScoreValue,
  ScorerDeclaration,
  ScorerRef,
  ScoringSubject,
  ValidatorDeclaration,
} from "../generated/types.js";
export {
  NOT_SCORABLE_HANDLING,
  NOT_SCORABLE_REASONS,
  NOT_SCORABLE_REASON_DOMAIN,
  SCALE_KINDS,
  SCORE_DIRECTIONS,
} from "./vocabulary.js";
