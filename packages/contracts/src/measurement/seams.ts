/**
 * The `Scorer` port (SD-041; ADR-066; spec §4.1; A3 §5.2, K6 §4.1): an offline scorer judges a
 * frozen subject and returns the shared outcome record, scored, not-scorable or errored, never a
 * zero for missing data. `evals` implements it; the measurement records are T86's.
 */
import type { CommonCallOptions } from "../cancellation.js";
import type { ComponentIdentity, OutcomeRecord, ScoringSubject } from "../generated/types.js";

export interface Scorer {
  readonly identity: ComponentIdentity;
  score(subject: ScoringSubject, options?: CommonCallOptions): Promise<OutcomeRecord>;
}
