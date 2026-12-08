/**
 * The package's schema registry (REQ-DX-122; SD-024; ADR-012, ADR-023): the one TypeBox source of
 * every shape `contracts` records, exchanges or documents, each with its schema id. The pipeline
 * (`pnpm schemas`) emits each as a committed JSON Schema 2020-12 file under `schemas/` and derives
 * its public TypeScript type into `src/generated/types.ts`; the drift gate fails when either
 * differs from a regeneration. The sources stay off the export map, so no TypeBox type reaches a
 * public signature (REQ-DX-124).
 */
import { Type } from "typebox";
import { identifierPatterns } from "./identifiers.js";
import { accountingSources, budgetSources } from "./sources/accounting.js";
import {
  approvalSources,
  grantsBoundRevisionSources,
  issuedRevisionSources,
  submissionSources,
} from "./sources/approval.js";
import { callSources } from "./sources/calls.js";
import {
  authoritySources,
  decisionSources,
  grantIssuedRevisionSources,
  issuanceSources,
  presetSources,
  requestDecisionSources,
  resolutionSources,
} from "./sources/authority.js";
import {
  assemblyBodySources,
  bodySources,
  erasureBodySources,
  eraseBodySources,
  governanceBodySources,
  policyBodySources,
  guardBodySources,
  runCreatedRevisionSources,
} from "./sources/bodies.js";
import { composeSources } from "./sources/compose.js";
import { contentSources } from "./sources/content.js";
import { compactionBodySources, contextBodySources } from "./sources/context.js";
import { instructionSources } from "./sources/instructions.js";
import { toolsSources } from "./sources/tools.js";
import { controlSources } from "./sources/control.js";
import {
  computeSources,
  fenceSources,
  probeSources,
  sandboxRecordSources,
  workspaceSources,
} from "./sources/compute.js";
import { coordinationSources } from "./sources/coordination.js";
import { custodySources, keystoreRecordSources } from "./sources/custody.js";
import {
  effectSources,
  intendedRevisionSources,
  markerRevisionSources,
  settleRevisionSources,
} from "./sources/effects.js";
import { engineSources } from "./sources/engine.js";
import {
  custodyRecordSources,
  egressBodySources,
  egressSources,
  secretBodySources,
  secretSources,
} from "./sources/egress.js";
import { projectionSources } from "./sources/projection.js";
import { envelopeSources } from "./sources/envelope.js";
import { evidenceSources } from "./sources/evidence.js";
import { flowBodySources, flowSources } from "./sources/flow.js";
import { harnessSources } from "./sources/harness.js";
import { identitySources, object } from "./sources/identity.js";
import { loopBodySources, loopControlBodySources } from "./sources/loop.js";
import { measurementSources, verdictBodySources } from "./sources/measurement.js";
import { modelSources } from "./sources/model.js";
import { outcomeSources } from "./sources/outcomes.js";
import { JsonValueSchema, pairSources } from "./sources/pairs.js";
import { registrySources } from "./sources/registry.js";
import { runSources } from "./sources/run.js";
import { strategySources } from "./sources/strategy.js";
import { trustBodySources } from "./sources/trust.js";

const Path = Type.Array(Type.Union([Type.String(), Type.Integer({ minimum: 0 })]));
const ErrorCode = Type.Unsafe<`${string}/${string}`>(
  Type.String({ pattern: identifierPatterns.errorCode }),
);

export const RefusalSchema = Type.Object(
  {
    kind: Type.Literal("refused"),
    code: Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$" }),
    reason: Type.String(),
    path: Type.Optional(Path),
  },
  { $id: "heniochos/refusal@1", additionalProperties: false },
);

export const IssueSchema = Type.Object(
  { code: Type.String(), path: Path, message: Type.String() },
  { $id: "heniochos/issue@1", additionalProperties: false },
);

const ErrorFields = {
  name: Type.String(),
  code: ErrorCode,
  part: Type.String(),
  message: Type.String(),
  retryable: Type.Boolean(),
  refusal: Type.Optional(RefusalSchema),
  rule: Type.Optional(Type.String()),
};

/** The JSON form of a `HeniochosError`; a nested cause is another error's form, or a foreign cause's type name. */
export const ErrorJsonSchema = Type.Object(
  {
    ...ErrorFields,
    cause: Type.Optional(
      Type.Union([
        Type.Object(ErrorFields),
        Type.Object({ name: Type.String() }, { additionalProperties: false }),
      ]),
    ),
  },
  { $id: "heniochos/error@1" },
);

export const DiagnosticSchema = Type.Object(
  {
    code: ErrorCode,
    part: Type.String(),
    level: Type.Union([
      Type.Literal("debug"),
      Type.Literal("info"),
      Type.Literal("warn"),
      Type.Literal("error"),
    ]),
    message: Type.String(),
  },
  { $id: "heniochos/diagnostic@1", additionalProperties: false },
);

/** The credential-pattern set as versioned data (SD-175; ADR-027): public token shapes only. */
export const CredentialPatternSetSchema = object(
  {
    version: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    patterns: Type.Array(
      object({
        id: Type.String({ pattern: "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$" }),
        description: Type.String(),
        pattern: Type.String({ minLength: 1 }),
      }),
      { minItems: 1 },
    ),
  },
  "heniochos/credential-patterns@1",
);

/**
 * The type of `schemaSources`, named so its declaration prints as this intersection of the groups'
 * own types rather than one inferred literal past the compiler's serialization limit (TS7056, first hit
 * by T43's body); every key keeps its own schema type, which the pipeline's `typeof` lookups read.
 */
type SchemaSources = {
  readonly Refusal: typeof RefusalSchema;
  readonly Issue: typeof IssueSchema;
  readonly HeniochosErrorJson: typeof ErrorJsonSchema;
  readonly Diagnostic: typeof DiagnosticSchema;
  readonly CredentialPatternSet: typeof CredentialPatternSetSchema;
} & typeof identitySources &
  typeof pairSources &
  typeof envelopeSources &
  typeof outcomeSources &
  typeof registrySources &
  typeof runSources &
  typeof accountingSources &
  typeof budgetSources &
  typeof modelSources &
  typeof computeSources &
  typeof evidenceSources &
  typeof authoritySources &
  typeof approvalSources &
  typeof custodySources &
  typeof contentSources &
  typeof composeSources &
  typeof harnessSources &
  typeof coordinationSources &
  typeof measurementSources &
  typeof controlSources &
  typeof flowSources &
  typeof callSources &
  typeof strategySources &
  typeof bodySources &
  typeof effectSources &
  typeof projectionSources &
  typeof egressSources &
  typeof workspaceSources &
  typeof probeSources &
  typeof erasureBodySources &
  typeof loopBodySources &
  typeof contextBodySources &
  typeof instructionSources &
  typeof toolsSources &
  typeof decisionSources &
  typeof presetSources &
  typeof resolutionSources &
  typeof submissionSources &
  typeof issuanceSources &
  typeof egressBodySources &
  typeof secretSources &
  typeof secretBodySources &
  typeof fenceSources &
  typeof loopControlBodySources &
  typeof assemblyBodySources &
  typeof flowBodySources &
  typeof governanceBodySources &
  typeof compactionBodySources &
  typeof engineSources &
  typeof guardBodySources &
  typeof trustBodySources &
  typeof eraseBodySources &
  typeof policyBodySources &
  typeof verdictBodySources &
  typeof sandboxRecordSources &
  typeof markerRevisionSources &
  typeof custodyRecordSources &
  typeof settleRevisionSources &
  typeof grantsBoundRevisionSources &
  typeof keystoreRecordSources &
  typeof grantIssuedRevisionSources &
  typeof issuedRevisionSources &
  typeof requestDecisionSources &
  typeof runCreatedRevisionSources &
  typeof intendedRevisionSources;
/** Every schema source whose public type the pipeline derives, by that type's name. */
export const schemaSources: SchemaSources = {
  Refusal: RefusalSchema,
  Issue: IssueSchema,
  HeniochosErrorJson: ErrorJsonSchema,
  Diagnostic: DiagnosticSchema,
  CredentialPatternSet: CredentialPatternSetSchema,
  ...identitySources,
  ...pairSources,
  ...envelopeSources,
  ...outcomeSources,
  ...registrySources,
  ...runSources,
  ...accountingSources,
  ...budgetSources,
  ...modelSources,
  ...computeSources,
  ...evidenceSources,
  ...authoritySources,
  ...approvalSources,
  ...custodySources,
  ...contentSources,
  ...composeSources,
  ...harnessSources,
  ...coordinationSources,
  ...measurementSources,
  ...controlSources,
  ...flowSources,
  ...callSources,
  ...strategySources,
  ...bodySources,
  ...effectSources,
  ...projectionSources,
  ...egressSources,
  ...workspaceSources,
  ...probeSources,
  ...erasureBodySources,
  ...loopBodySources,
  ...contextBodySources,
  ...instructionSources,
  ...toolsSources,
  ...decisionSources,
  ...presetSources,
  ...resolutionSources,
  ...submissionSources,
  ...issuanceSources,
  ...egressBodySources,
  ...secretSources,
  ...secretBodySources,
  ...fenceSources,
  ...loopControlBodySources,
  ...assemblyBodySources,
  ...flowBodySources,
  ...governanceBodySources,
  ...compactionBodySources,
  ...engineSources,
  ...guardBodySources,
  ...trustBodySources,
  ...eraseBodySources,
  ...policyBodySources,
  ...verdictBodySources,
  ...sandboxRecordSources,
  ...markerRevisionSources,
  ...custodyRecordSources,
  ...settleRevisionSources,
  ...grantsBoundRevisionSources,
  ...keystoreRecordSources,
  ...grantIssuedRevisionSources,
  ...issuedRevisionSources,
  ...requestDecisionSources,
  ...runCreatedRevisionSources,
  ...intendedRevisionSources,
};

/** Sources whose public type stays declared by hand because it is recursive (`JsonValue`, in json.ts), bound by a type test. */
export const declaredSchemaSources = [JsonValueSchema] as const;
