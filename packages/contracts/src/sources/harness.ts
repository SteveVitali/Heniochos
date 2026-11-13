/**
 * The Harness-plane records the participation, context-control and verification ports carry
 * (SD-039, SD-041, SD-134; ADR-063, ADR-066 to ADR-068; spec §4.1; A3 §5.2, K1 §3.3, X1 §8, K5 §3.2
 * and §4.3, K6 §4.2–§4.3), C0 slices: the principal's input and the run spec; the exact context
 * item, position, edit and receipt of `ContextControl`'s replace and refresh subset; the
 * instruction-manifest and skills-index items; and the verification `TaskContract`. Off the export
 * map (ADR-023).
 */
import { Type } from "typebox";
import { componentIdentity, planBinding } from "./compose.js";
import { contentRef, digest, eventRef, head, id, immutableRef, literals, object, runRef, safeUInt, scope } from "./identity.js";
import { reason } from "./outcomes.js";
import { effectRef, operationRef } from "./run.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });
const position = () => Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER });

const principalInput = ($id?: string) =>
  object({ parts: Type.Array(Type.Union([object({ kind: Type.Literal("text"), text: Type.String({ minLength: 1 }) }), object({ kind: Type.Literal("content"), ref: contentRef() })]), { minItems: 1 }) }, $id);
/** What a principal sends a run: text, or captured content by reference. */
export const PrincipalInputSchema = principalInput("heniochos/principal-input@1");
/** What to run (A3 §5.2, R2's header inputs): the conversation, the principal, the task, the plan binding and correlation ids. */
export const runSpec = ($id?: string) =>
  object(
  {
    conversation: object({ scope: scope(), conversation: id("conversation") }),
    principal: Type.Union([id("principal"), Type.Literal("unknown")]),
    task: Type.Optional(principalInput()),
    plan: Type.Optional(planBinding()),
    correlate: Type.Optional(object({ experiment: Type.Optional(id("experiment")), cell: Type.Optional(digest()), trial: Type.Optional(id("trial")), case: Type.Optional(id("case")) })),
  },
  $id,
);
export const RunSpecSchema = runSpec("heniochos/run-spec@1");

const contextItemRef = ($id?: string) => object({ event: eventRef(), item: position() }, $id);
/** One exact item within an event; an event-only selection is ambiguous and never valid. */
export const ContextItemRefSchema = contextItemRef("heniochos/context-item-ref@1");
const contextPosition = ($id?: string) => object({ run: runRef(), head: head(), epoch: safeUInt(), boundary: eventRef() }, $id);
export const ContextPositionSchema = contextPosition("heniochos/context-position@1");
const C0_EDITS = ["replace", "refresh_prefix"] as const;
/** The C0 edit subset: replace an exact item, or refresh the stable prefix. Rewind and omit are the C1 extension. */
export const ContextEditSchema = Type.Union(
  [
    object({ op: Type.Literal("replace"), item: contextItemRef(), replacement: contentRef(), reason: literals(["content_state", "credential_pattern", "redaction"] as const) }),
    object({
      op: Type.Literal("refresh_prefix"),
      tiers: Type.Array(literals(["stable", "context"] as const), { minItems: 1, uniqueItems: true }),
      binding: immutableRef(),
      reason: literals(["tool_set_change", "instruction_change"] as const),
    }),
  ],
  { $id: "heniochos/context-edit@1" },
);
/** An accepted edit's receipt: the positions before and after, the commit, unresolved work and the new state record. Handles created by an edit join with T13 (D-T12-2). */
export const ContextEditReceiptSchema = object(
  { operation: operationRef(), op: literals(C0_EDITS), before: contextPosition(), after: contextPosition(), recorded: eventRef(), unresolved: Type.Array(effectRef()), stateManifest: immutableRef() },
  "heniochos/context-edit-receipt@1",
);

/** K5's `InstructionSource`, one item of the bound instruction manifest: paths, scope and text are captured content, never plaintext metadata. */
export const InstructionItemSchema = object(
  {
    id: id("instruction-source"),
    version: immutableRef(),
    path: contentRef(),
    root: id("workspace-root"),
    scope: object({ base: contentRef(), targets: contentRef(), actions: Type.Array(literals(["read", "write", "delete", "rename", "execute"] as const), { minItems: 1, uniqueItems: true }) }),
    profile: immutableRef(),
    content: contentRef(),
    bytes: safeUInt(),
    required: Type.Boolean(),
    precedence: object({ sourceRank: safeUInt(), depth: safeUInt(), ordinal: safeUInt() }),
    truncation: Type.Union([object({ state: Type.Literal("none"), originalBytes: safeUInt() }), object({ state: Type.Literal("excluded"), reason: reason(), originalBytes: safeUInt() })]),
  },
  "heniochos/instruction-item@1",
);
/** K5's `SkillVersion`, one entry of a run's pinned skills index: a qualified id, an immutable tree and what it asks for, never a grant. */
export const SkillIndexItemSchema = object(
  {
    id: object({ namespace: id("skill-source"), name: label() }),
    tree: immutableRef(),
    format: Type.Literal("agentskills-69ef37e9424c"),
    validationProfile: immutableRef(),
    files: immutableRef(),
    name: Type.String({ minLength: 1, maxLength: 64 }),
    description: Type.String({ minLength: 1, maxLength: 1024 }),
    metadata: Type.Record(label(), Type.String(), { additionalProperties: false }),
    requestedTools: Type.Array(label()),
    executableSummary: contentRef(),
    origin: immutableRef(),
    scope: immutableRef(),
    validity: literals(["valid", "invalid"] as const),
  },
  "heniochos/skill-index-item@1",
);

const requirementId = () => Type.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$" });
const onOutcome = () => literals(["retry", "block", "escalate"] as const);
const validatorInstance = () => id("component-instance");
/**
 * One accepted requirement (K6 §4.2): its closed predicate, the exact oracle bound to it (a
 * `verify/validator@1` instance), evidence, coverage and freshness, and separate policies for a
 * failed and a not-scorable outcome: not-scorable is never a failure and never an error.
 */
const requirementPredicate = () =>
  object({
    id: requirementId(),
    statement: contentRef(),
    predicate: object({ kind: literals(["exact-equality", "schema", "assertion-group", "conjunction"] as const), definition: immutableRef() }),
    oracle: object({ component: componentIdentity(), configDigest: digest(), instance: validatorInstance() }),
    evidence: Type.Array(immutableRef()),
    trigger: literals(["post-effect", "pre-finish", "both"] as const),
    coverage: object({
      domain: contentRef(),
      exclusions: Type.Array(contentRef()),
      adequacy: literals(["bounded-fixture", "reviewed-invariant", "formal", "unassessed"] as const),
      acceptedLimitations: Type.Array(contentRef()),
    }),
    freshness: object({ workspace: Type.Literal("exact-generation") }),
    onFail: onOutcome(),
    onNotScorable: onOutcome(),
  });
/**
 * `verification.TaskContract` (K6 §4.2, X1 §8's completion contract): the immutable accepted task.
 * `acceptance.required` is the one authoritative required set; `binding.stopOn` lists exactly the
 * validator instances bound to it, in order, under the declared aggregation; `maxRounds` counts
 * the initial round plus repairs. Distinct from `coordination.DelegationTaskContract`.
 */
export const TaskContractSchema = object(
  {
    id: id("task"),
    revision: safeUInt(),
    previous: Type.Optional(immutableRef()),
    instruction: contentRef(),
    authoredBy: Type.Union([
      object({ kind: Type.Literal("principal"), principal: id("principal") }),
      object({ kind: Type.Literal("run"), run: runRef() }),
      object({ kind: Type.Literal("template"), template: immutableRef() }),
    ]),
    scope: object({ workspace: immutableRef(), exclusions: Type.Array(contentRef()) }),
    requirements: Type.Array(requirementPredicate()),
    acceptance: object({ required: Type.Array(requirementId()), mode: Type.Literal("all"), class: literals(["verified", "unverified"] as const) }),
    binding: object({ stopOn: Type.Array(validatorInstance()), aggregation: immutableRef() }),
    maxRounds: Type.Integer({ minimum: 1, maximum: 64 }),
  },
  "heniochos/verification/task-contract@1",
);

export const harnessSources = {
  PrincipalInput: PrincipalInputSchema,
  RunSpec: RunSpecSchema,
  ContextItemRef: ContextItemRefSchema,
  ContextPosition: ContextPositionSchema,
  ContextEdit: ContextEditSchema,
  ContextEditReceipt: ContextEditReceiptSchema,
  InstructionItem: InstructionItemSchema,
  SkillIndexItem: SkillIndexItemSchema,
  TaskContract: TaskContractSchema,
} as const;
