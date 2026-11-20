/**
 * Flow labels, the C0 typing of reveal, behaviour change, revocation, memory acceptance and selected
 * import, and the authority-flow seam records (SD-038, SD-194, SD-195; ADR-076 to ADR-078; spec §4.1
 * REQ-ARCH-215, REQ-ARCH-216; X1 §8 and §13, S5 §4.1–§4.2). A flow label is stored only encrypted:
 * a `LabeledRef` names it by content reference. The joins over labels are pure (`./authority`); `authority`
 * binds and records them (T70). Off the export map (ADR-023).
 */
import { Type } from "typebox";
import {
  DISCLOSURE_DELIVERIES,
  DISCLOSURE_OPERATIONS,
  FLOW_INTEGRITY,
  FLOW_LIMITS,
  FLOW_SIGNAL_EFFECTS,
  FLOW_SIGNAL_SOURCES,
  FLOW_SOURCE_KINDS,
  FLOW_TRANSFORMS,
} from "../authority/vocabulary.js";
import { authorization, generationTuple } from "./authority.js";
import {
  contentRef,
  digest,
  head,
  id,
  immutableRef,
  instant,
  literals,
  object,
  recordRef,
  runRef,
  safeUInt,
} from "./identity.js";
import { reason } from "./outcomes.js";
import { effectRef } from "./run.js";

const code = () => Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$", maxLength: 64 });
const subject = () => literals(["instruction", "skill", "memory"] as const);

export const FlowIntegritySchema = Type.Union(literals(FLOW_INTEGRITY).anyOf, {
  $id: "heniochos/flow-integrity@1",
});
/**
 * S5's flow label as X1 converges it, in a joinable form: integrity, the reader policies whose
 * intersection may read (`unknown` permits none), coverage, and every origin edge (encrypted
 * provenance with its generations), which survive every join. A bound label has one edge.
 */
export const flowLabel = ($id?: string) =>
  object(
    {
      integrity: Type.Union(FlowIntegritySchema.anyOf),
      readers: Type.Union([
        object({
          kind: Type.Literal("policies"),
          all: Type.Array(immutableRef(), { minItems: 1, uniqueItems: true }),
        }),
        object({ kind: Type.Literal("unknown") }),
      ]),
      coverage: literals(["closed", "opaque"] as const),
      sources: Type.Array(object({ provenance: contentRef(), generation: generationTuple() }), {
        minItems: 1,
      }),
    },
    $id,
  );
export const FlowLabelSchema = flowLabel("heniochos/flow-label@1");
/** Content with its label, the label encrypted at rest: never a plaintext label or a model-editable claim. */
export const labeledRef = ($id?: string) =>
  object({ content: contentRef(), label: contentRef() }, $id);
export const LabeledRefSchema = labeledRef("heniochos/labeled-ref@1");

// ---- REQ-ARCH-216, C0 typing ----

/** `instruction.revealed`: already-bound immutable bytes, named by the plan that bound them; it has no member for new content. */
export const InstructionRevealSchema = object(
  { plan: digest(), item: immutableRef(), content: contentRef() },
  "heniochos/instruction-reveal@1",
);
/** A new instruction, skill or memory version: it applies only through a recompiled plan and a new admitted binding. */
export const BehaviorChangeSchema = object(
  {
    subject: subject(),
    version: immutableRef(),
    recompile: object({ from: digest(), to: digest(), binding: recordRef() }),
  },
  "heniochos/behavior-change@1",
);
/** A current revocation: it withdraws versions from an active set and has no member that adds one, so it only narrows. */
export const RevocationSchema = object(
  {
    subject: subject(),
    prior: immutableRef(),
    withdrawn: Type.Array(immutableRef(), { minItems: 1, uniqueItems: true }),
    recorded: recordRef(),
  },
  "heniochos/revocation@1",
);
/** Memory acceptance in one record: content with its copy lineage, the receipt and the channel's expected-base CAS together, or unreachable. */
export const MemoryAcceptanceSchema = Type.Union(
  [
    object({
      kind: Type.Literal("published"),
      content: contentRef(),
      lineage: object({ copiedFrom: Type.Optional(contentRef()), copy: recordRef() }),
      receipt: recordRef(),
      channel: object({ channel: id("memory-channel"), expectedBase: head(), next: head() }),
    }),
    object({ kind: Type.Literal("unreachable"), reason: reason() }),
  ],
  { $id: "heniochos/memory-acceptance@1" },
);
/**
 * A selected configuration import: inert parse, validate, preview or publish, with each source field
 * listed by pointer and its disposition (complete loss). A secret need is a name only: no member can
 * carry a value, and nothing installs, hooks, launches or spawns.
 */
export const SelectedImportSchema = object(
  {
    source: immutableRef(),
    stage: literals(["parse", "validate", "preview", "publish"] as const),
    inert: Type.Literal(true),
    loss: object({
      complete: Type.Literal(true),
      fields: Type.Array(
        object({
          pointer: Type.String({ pattern: "^(?:/[A-Za-z0-9_.@-]{1,128}){1,32}$" }),
          disposition: literals(["kept", "changed", "dropped"] as const),
          reason: Type.Optional(code()),
        }),
      ),
    }),
    secretNeeds: Type.Array(object({ name: Type.String({ pattern: "^[A-Z][A-Z0-9_]{0,127}$" }) })),
  },
  "heniochos/selected-import@1",
);

// ---- The authority-flow seams (SD-194, SD-195) ----

/**
 * What a re-dispatch, a resume or a compensation asks to have revalidated: the effect and what was
 * recorded for it. A recorded permit or approval is never permission by itself.
 */
export const RevalidationRequestSchema = object(
  {
    purpose: literals(["redispatch", "resume", "compensation"] as const),
    effect: effectRef(),
    recorded: Type.Union([
      object({ kind: Type.Literal("permit"), authorization: authorization() }),
      object({
        kind: Type.Literal("pending-approval"),
        approval: id("approval"),
        binding: digest(),
        deadline: instant(),
      }),
      object({ kind: Type.Literal("none") }),
    ]),
  },
  "heniochos/revalidation-request@1",
);
/** One run's access check at engine start-up or before a resume, at its current head. */
export const ResumeGateRequestSchema = object(
  { run: runRef(), moment: literals(["start-up", "resume"] as const), head: head() },
  "heniochos/resume-gate-request@1",
);
export const ResumeGateVerdictSchema = Type.Union(
  [
    object({ verdict: Type.Literal("admit") }),
    object({ verdict: Type.Literal("refuse"), reason: reason() }),
  ],
  { $id: "heniochos/resume-gate-verdict@1" },
);

export const flowSources = {
  FlowIntegrity: FlowIntegritySchema,
  FlowLabel: FlowLabelSchema,
  LabeledRef: LabeledRefSchema,
  InstructionReveal: InstructionRevealSchema,
  BehaviorChange: BehaviorChangeSchema,
  Revocation: RevocationSchema,
  MemoryAcceptance: MemoryAcceptanceSchema,
  SelectedImport: SelectedImportSchema,
  RevalidationRequest: RevalidationRequestSchema,
  ResumeGateRequest: ResumeGateRequestSchema,
  ResumeGateVerdict: ResumeGateVerdictSchema,
} as const;

// ---- The C0 flow-fact and content-disclosure bodies (SD-121, T70; ADR-240) ----

/** What a flow record makes public: opaque refs, integrity, coverage and reason codes; the label itself, its readers and provenance stay encrypted content. The derived value is `derived`, never the ledger's content-field name `output`. */
const flowFacts = () => ({
  integrity: Type.Union(FlowIntegritySchema.anyOf),
  coverage: literals(["closed", "opaque"] as const),
  signals: Type.Array(
    object({
      by: literals(FLOW_SIGNAL_SOURCES),
      effect: literals(FLOW_SIGNAL_EFFECTS),
      code: code(),
    }),
    { maxItems: FLOW_LIMITS.signals },
  ),
});
const inputs = () => Type.Array(labeledRef(), { minItems: 1, maxItems: FLOW_LIMITS.inputs });
/** `flow.label.bound`: content bound to its label at an admitted source, in one commit. */
export const FlowLabelBoundSchema = object(
  { labeled: labeledRef(), source: literals(FLOW_SOURCE_KINDS), ...flowFacts() },
  "heniochos/authority/flow-label-bound@1",
);
/** `flow.derivation.recorded`: a value derived from every input it was built from, joined conservatively. */
export const FlowDerivationRecordedSchema = object(
  { transform: literals(FLOW_TRANSFORMS), inputs: inputs(), derived: labeledRef(), ...flowFacts() },
  "heniochos/authority/flow-derivation-recorded@1",
);
/** `flow.context.bound`: a whole model context, with the prior retained state it joins and S5's exposure indicator as recorded. */
export const FlowContextBoundSchema = object(
  {
    inputs: inputs(),
    prior: Type.Optional(labeledRef()),
    derived: labeledRef(),
    untrustedSinceTrustedInput: Type.Boolean(),
    ...flowFacts(),
  },
  "heniochos/authority/flow-context-bound@1",
);
/**
 * `content.disclosure.authorized`: a principal's content read or export as a recorded authority
 * decision (REQ-SEC-241, -713). It binds the selection and the recipient by digest, the purpose, finite
 * limits, an expiry and the generations current at the decision; plaintext delivery is only ever the
 * recorded outcome of an explicit `plaintext:true`.
 */
export const DisclosureAuthorizedSchema = object(
  {
    decision: id("disclosure"),
    operation: literals(DISCLOSURE_OPERATIONS),
    principal: id("principal"),
    authSession: id("auth-session"),
    selection: object({
      items: Type.Integer({ minimum: 1, maximum: FLOW_LIMITS.selection }),
      digest: digest(),
    }),
    recipient: digest(),
    purpose: code(),
    limits: object({
      bytes: safeUInt(),
      items: Type.Integer({ minimum: 1, maximum: FLOW_LIMITS.selection }),
      chunks: safeUInt(),
    }),
    expiresAt: instant(),
    generation: generationTuple(),
    delivery: literals(DISCLOSURE_DELIVERIES),
    binding: digest(),
    signals: flowFacts().signals,
  },
  "heniochos/authority/disclosure-authorized@1",
);

export const flowBodySources = {
  FlowLabelBound: FlowLabelBoundSchema,
  FlowDerivationRecorded: FlowDerivationRecordedSchema,
  FlowContextBound: FlowContextBoundSchema,
  DisclosureAuthorized: DisclosureAuthorizedSchema,
} as const;
