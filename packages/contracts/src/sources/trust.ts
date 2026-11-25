/**
 * The C0 `trust.*` bodies (REQ-SEC-342, REQ-SEC-303, REQ-SEC-314; S6 §3.8; X1r1 event-body-contracts
 * `trust-*`; T80, SD-142, ADR-264). `trust` stays their semantic owner, and at C0 the instructions
 * loader writes them (Amendment 1, A-13; spec §8.3). Each is structural and bounded: digests, ids and
 * closed codes only, never a path, an argv or a description. `trust.admission.recorded`'s body is
 * `heniochos/admission@1` itself. Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { ADMISSION_CAUSES, ADMISSION_STATUSES, LOAD_ISSUES } from "../authority/vocabulary.js";
import { digest, id, literals, object } from "./identity.js";

/** `trust.admission.proposed`: the proposal, its capability summary and that summary's diff by digest, and the approval class. */
export const TrustAdmissionProposedSchema = object(
  {
    proposalDigest: digest(),
    capabilitySummaryDigest: digest(),
    diffDigest: digest(),
    approvalClass: literals(["principal", "human-interactive"] as const),
  },
  "heniochos/trust/admission-proposed@1",
);
/** `trust.admission.status`: one appended status change of an admission, its cause, and who made it. */
export const TrustAdmissionStatusSchema = object(
  {
    id: id("admission"),
    newStatus: literals(ADMISSION_STATUSES),
    cause: literals(ADMISSION_CAUSES),
    by: Type.Union([id("principal"), Type.Literal("feed")]),
  },
  "heniochos/trust/admission-status@1",
);
/** `trust.load.verified`: an admitted artifact's tree recomputed at load and equal to the admitted digest. */
export const TrustLoadVerifiedSchema = object(
  { admission: id("admission"), recomputedDigest: digest(), result: Type.Literal("verified") },
  "heniochos/trust/load-verified@1",
);
/** `trust.load.refused`: a load refused before any byte ran or entered context; a digest that could not be computed is `unknown`, never made up. */
export const TrustLoadRefusedSchema = object(
  {
    admission: id("admission"),
    recomputedDigest: Type.Union([digest(), Type.Literal("unknown")]),
    result: Type.Literal("refused"),
    issue: literals(LOAD_ISSUES),
  },
  "heniochos/trust/load-refused@1",
);

export const trustBodySources = {
  TrustAdmissionProposed: TrustAdmissionProposedSchema,
  TrustAdmissionStatus: TrustAdmissionStatusSchema,
  TrustLoadVerified: TrustLoadVerifiedSchema,
  TrustLoadRefused: TrustLoadRefusedSchema,
} as const;
