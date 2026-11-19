/**
 * Mediation evidence (REQ-ARCH-203; X1 §4 and X1:85–93, XR-04; ADR-057), C0 slice: X1's `Mediation`
 * product type, under the name `MediationEvidence` because T10's `Mediation` is its origin set. The
 * origin says who observed a fact and `detectedBy` how; each rule keeps its own mechanism
 * (`via`), placement, grade, evidence layer and caveats. A mediated intent or a recorded deny never
 * proves a workload obeyed it, unknown stays unknown, and no member combines the rules into a scalar
 * safety score. The envelope carries one as `evidence` (D-T5-5). Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { MEDIATION_ORIGINS } from "../run/vocabulary.js";
import { literals, object, recordRef } from "./identity.js";
import { reason } from "./outcomes.js";

const PLACEMENTS = ["host", "workload", "provider", "peer", "offline"] as const;

export const mediationEvidence = ($id?: string) =>
  object(
    {
      origin: literals(MEDIATION_ORIGINS),
      detectedBy: Type.Optional(
        literals([
          "protocol",
          "hook",
          "heuristic",
          "import",
          "native",
          "participant-report",
          "host-observed",
        ] as const),
      ),
      placement: literals(PLACEMENTS),
      coverage: Type.Array(
        object({
          rule: Type.String({ minLength: 1, maxLength: 256 }),
          grade: literals(["host", "participant", "observe", "none", "unknown"] as const),
          via: literals([
            "box",
            "broker",
            "decision-point",
            "meter",
            "participant",
            "none",
          ] as const),
          placement: literals(PLACEMENTS),
          layer: literals(["engineered", "fixture-verified", "live-executed", "public"] as const),
          evidence: Type.Array(recordRef()),
          caveats: Type.Array(reason()),
        }),
      ),
      completeness: literals(["complete", "partial", "unknown"] as const),
      missing: Type.Array(reason()),
    },
    $id,
  );
export const MediationEvidenceSchema = mediationEvidence("heniochos/mediation-evidence@1");

export const evidenceSources = { MediationEvidence: MediationEvidenceSchema } as const;
