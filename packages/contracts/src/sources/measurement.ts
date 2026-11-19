/**
 * The Measurement-plane record of the `Scorer` port (SD-041; ADR-066; spec §4.1; A3 §5.2, K6 §4.1,
 * X1 §9), C0 slice: what a scorer judges. The target is a frozen subject in its own run; a score
 * never marks an old completion verified. The measurement records themselves are T86's. Off the
 * export map (ADR-023).
 */
import { Type } from "typebox";
import { eventRef, id, immutableRef, object, recordRef, runRef, scope } from "./identity.js";

export const ScoringSubjectSchema = object(
  {
    trial: object({
      scope: scope(),
      trial: id("trial"),
      subject: runRef(),
      scoring: Type.Array(object({ run: runRef(), causedBy: eventRef() })),
    }),
    case: immutableRef(),
    subject: object({ run: runRef(), terminal: eventRef() }),
    evidence: Type.Array(recordRef()),
  },
  "heniochos/scoring-subject@1",
);

export const measurementSources = { ScoringSubject: ScoringSubjectSchema } as const;
