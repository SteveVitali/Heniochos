/**
 * The projection records and the replay-mode vocabulary (SD-069, SD-070; ADR-156, ADR-157; spec
 * §5.1, §5.2; R2 §6.2, R4 §5.2): a projection's declaration (its sources, dropped fields, maximum
 * lag, keying and update), a per-run cursor, and `heniochos/replay-mode@1`. Off the export map: the
 * public types are derived by the schema pipeline (ADR-023).
 */
import { Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";
import { PROJECTION_DROPPABLE_FIELDS, REPLAY_MODES } from "../run/vocabulary.js";
import { eventSeq, literals, object, runRef } from "./identity.js";

const projectionId = () =>
  Type.String({ pattern: "^P-[a-z][a-z0-9]*(?:-[a-z0-9]+)*$", maxLength: 32 });
const kind = () => Type.String({ pattern: identifierPatterns.eventKind, maxLength: 128 });

/**
 * What a projection declares (REQ-RUN-242; R2 §6.2): the kinds it consumes (`all`: every durable
 * kind), whether it also carries ephemeral deltas, the envelope fields it drops (they read as absent
 * to its reducer), its maximum lag behind the commit, how its rows are keyed, and when it updates.
 */
export const ProjectionDeclarationSchema = object(
  {
    id: projectionId(),
    schemaVersion: Type.Integer({ minimum: 1, maximum: 1_000_000 }),
    sources: Type.Union([
      Type.Literal("all"),
      Type.Array(kind(), { minItems: 1, maxItems: 256, uniqueItems: true }),
    ]),
    ephemeral: Type.Boolean(),
    drops: Type.Array(literals(PROJECTION_DROPPABLE_FIELDS), {
      maxItems: PROJECTION_DROPPABLE_FIELDS.length,
      uniqueItems: true,
    }),
    maxLagMs: Type.Union([
      Type.Literal("synchronous"),
      Type.Integer({ minimum: 0, maximum: 86_400_000 }),
    ]),
    rows: literals(["per-run", "per-step", "per-trial", "none"] as const),
    update: literals(["on-demand", "after-commit"] as const),
  },
  "heniochos/projection-declaration@1",
);
/** A projector's per-run cursor (REQ-RUN-240; R2 F17): the last position of `run` it applied; 0 before any. */
export const ProjectionCursorSchema = object(
  { projection: projectionId(), run: runRef(), seq: Type.Union([Type.Literal(0), eventSeq()]) },
  "heniochos/projection-cursor@1",
);
/** `heniochos/replay-mode@1` (REQ-RUN-440). */
export const ReplayModeSchema = Type.Union(literals(REPLAY_MODES).anyOf, {
  $id: "heniochos/replay-mode@1",
});

export const projectionSources = {
  ProjectionDeclaration: ProjectionDeclarationSchema,
  ProjectionCursor: ProjectionCursorSchema,
  ReplayMode: ReplayModeSchema,
} as const;
