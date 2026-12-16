/**
 * The component model and plan identity (SD-040, SD-192; ADR-064, ADR-065, ADR-069; spec §4.1, §4.2; K7
 * §3.3–§4.4, U1 §5.1–§5.5, X1 §11.2 and ruling XR-14, I3 §3.1–§3.2, R2 §3.5): slot keys and
 * contracts, ordering, knobs, component identity, declarations and instances, `heniochos/plan@1`
 * with its exact profile and capability binding, `RunSettings`, `PlanBinding`, the
 * `compose.plan.bound` payload and the bodies of compose's other C0 lifecycle events (T26). Types
 * only: `compose` resolves, assembles and emits (T22, T26, T27). Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { GRANT_SET_VOCABULARIES } from "../authority/vocabulary.js";
import {
  COMPONENT_PLACEMENTS,
  PLAN_INSTANCE_LIMIT,
  RUN_SEAM_NAMES,
  SLOT_KINDS,
} from "../compose/vocabulary.js";
import { SECRET_NAME_PATTERN } from "../compute/vocabulary.js";
import { identifierPatterns } from "../identifiers.js";
import { executionEnvelopeOverrides, executionEnvelopePolicy } from "./control.js";
import {
  contentRef,
  digest,
  id,
  literals,
  object,
  runRef,
  safeUInt,
  structuralRef,
} from "./identity.js";
import { modelRef } from "./model.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });
const partId = () => Type.String({ pattern: "^_?[a-z][a-z0-9]*(?:-[a-z0-9]+)*$" });
export const semver = () =>
  Type.String({
    pattern:
      "^(?:0|[1-9][0-9]*)\\.(?:0|[1-9][0-9]*)\\.(?:0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$",
  });
const slotKey = () =>
  Type.Unsafe<`${string}/${string}@${number}`>(
    Type.String({ pattern: identifierPatterns.slotKey }),
  );
const componentKind = () =>
  Type.Unsafe<`${string}#${string}`>(Type.String({ pattern: identifierPatterns.componentKind }));
const eventKind = () => Type.String({ pattern: identifierPatterns.eventKind });
const knobName = () => Type.String({ pattern: identifierPatterns.fieldName });

/** `<part>/<name>@<major>` (T2's grammar, SD-153): package-scoped and versioned, never a bare string. */
export const SlotKeySchema = Type.Unsafe<`${string}/${string}@${number}`>(
  Type.String({ pattern: identifierPatterns.slotKey, $id: "heniochos/slot-key@1" }),
);
export const SlotKindSchema = Type.Union(literals(SLOT_KINDS).anyOf, {
  $id: "heniochos/slot-kind@1",
});
/** A slot's shape; its owner decides its semantics. `owner-default` marks a slot whose owning part ships the default filler. */
export const SlotContractSchema = object(
  {
    key: slotKey(),
    kind: Type.Union(SlotKindSchema.anyOf),
    cardinality: object({
      min: Type.Union([Type.Literal(0), Type.Literal(1)]),
      max: Type.Union([Type.Literal(1), Type.Literal("many")]),
    }),
    default: Type.Optional(Type.Union([componentKind(), Type.Literal("owner-default")])),
    removable: Type.Boolean(),
    owner: partId(),
    /** A `chain` slot's filler form: a `stage` function (the default when absent) or a `strategy` object, an ordered strategy list (K7 §3.4; ADR-300). */
    chainFiller: Type.Optional(literals(["stage", "strategy"] as const)),
  },
  "heniochos/slot-contract@1",
);
/** Ordering constraints, declared on the component and sorted by the compiler; document order is only a tiebreaker. */
const ordering = ($id?: string) =>
  object(
    {
      position: Type.Optional(literals(["outermost", "innermost"] as const)),
      wraps: Type.Optional(Type.Array(componentKind())),
      wrappedBy: Type.Optional(Type.Array(componentKind())),
      requires: Type.Optional(Type.Array(componentKind())),
    },
    $id,
  );
export const OrderingSchema = ordering("heniochos/ordering@1");
/** A knob's observable effect: ledger kinds and fields, model-visible request bytes, or exec arguments. */
const knobEffect = () =>
  Type.Union([
    object({
      observable: Type.Literal("event"),
      kind: eventKind(),
      fields: Type.Array(Type.String({ minLength: 1 })),
    }),
    object({ observable: Type.Literal("model-request") }),
    object({ observable: Type.Literal("exec-arguments") }),
  ]);
/** The one knob declaration: bounds live in its JSON Schema; every knob names its effect and the test that flips it. */
export const knobSpec = ($id?: string) =>
  object(
    {
      name: knobName(),
      schema: Type.Unknown(),
      default: Type.Unknown(),
      effect: Type.Array(knobEffect(), { minItems: 1 }),
      effectTest: label(),
      precondition: Type.Optional(Type.String({ minLength: 1 })),
      researchOnly: Type.Optional(Type.Literal(true)),
    },
    $id,
  );
export const KnobSpecSchema = knobSpec("heniochos/knob-spec@1");
export const ComponentPlacementSchema = Type.Union(literals(COMPONENT_PLACEMENTS).anyOf, {
  $id: "heniochos/component-placement@1",
});
/** A component's identity: its kind, its human version handle, and the digest of the code that runs (absent: unidentified). */
export const componentIdentity = ($id?: string) =>
  object({ kind: componentKind(), version: semver(), implDigest: Type.Optional(digest()) }, $id);
export const ComponentIdentitySchema = componentIdentity("heniochos/component-identity@1");
/** K7's component manifest (`ComponentManifest`, named for the glossary): plain data, so a loop with no `compose` reads it. */
export const ComponentDeclarationSchema = object(
  {
    kind: componentKind(),
    version: semver(),
    fills: Type.Array(slotKey(), { minItems: 1 }),
    ordering: Type.Optional(ordering()),
    knobs: Type.Array(knobSpec()),
    needs: Type.Array(literals(RUN_SEAM_NAMES), { uniqueItems: true }),
    emits: Type.Array(eventKind()),
    placement: Type.Union(ComponentPlacementSchema.anyOf),
    silent: Type.Optional(object({ reason: Type.String({ minLength: 1 }) })),
  },
  "heniochos/component-declaration@1",
);
/** One placed component: its resolved knob values hold every default applied, and `configDigest` is their canonical digest. */
const componentInstance = ($id?: string) =>
  object(
    {
      id: id("component-instance"),
      identity: componentIdentity(),
      slot: slotKey(),
      ordinal: safeUInt(),
      knobs: Type.Record(knobName(), Type.Unknown(), { additionalProperties: false }),
      configDigest: digest(),
      placement: Type.Union(ComponentPlacementSchema.anyOf),
    },
    $id,
  );
export const ComponentInstanceSchema = componentInstance("heniochos/component-instance@1");
const unavailable = () => object({ unavailable: Type.Literal(true) });
/**
 * I3's exact profile binding: the domain, the capability binding used to select behaviour, the
 * compiled overlay, the component closure and each applied rule's content all bear on the digest.
 * Debt revisions, evidence manifests and eligibility receipts are audit data recorded beside it.
 */
const profileBinding = ($id?: string) =>
  object(
    {
      id: label(),
      version: semver(),
      behaviorDigest: digest(),
      domain: object({
        provider: label(),
        requestedModel: label(),
        immutableSnapshot: Type.Union([label(), unavailable()]),
        endpoint: label(),
        route: digest(),
        upstream: Type.Union([label(), unavailable()]),
        dialect: object({ id: label(), revision: label() }),
        adapter: digest(),
        capabilityEvidence: digest(),
        effectiveDefaults: digest(),
        requestConfig: digest(),
        identityAssurance: literals(["immutable-snapshot", "declared-route"] as const),
      }),
      capabilityBinding: digest(),
      compiledOverlay: digest(),
      componentClosure: digest(),
      rules: Type.Array(object({ id: label(), content: digest() })),
    },
    $id,
  );
export const ProfileBindingSchema = profileBinding("heniochos/profile-binding@1");
/**
 * `heniochos/plan@1`, the frozen resolved plan: every value that selects behaviour, and nothing
 * that does not. `hosted.participantVersion` is the one reported member; the behaviour projection
 * drops it (ADR-065). The envelope is the complete resolved `ExecutionEnvelopePolicy` (U1 §5.1 rule 1;
 * ADR-072); the effect policy is bound by digest.
 */
export const ResolvedPlanSchema = object(
  {
    schema: Type.Literal("heniochos/plan@1"),
    participantClass: literals(["native", "hosted"] as const),
    definition: Type.Optional(object({ digest: digest(), apiVersion: label() })),
    overlays: Type.Array(digest()),
    instances: Type.Array(componentInstance()),
    bindings: object({
      model: object({ ref: modelRef(), adapter: componentIdentity() }),
      profile: Type.Optional(profileBinding()),
      authority: object({
        policyDigest: digest(),
        vocabulary: Type.Literal(GRANT_SET_VOCABULARIES.capability),
      }),
      sandbox: object({
        backend: label(),
        configDigest: digest(),
        workspaceManifest: Type.Optional(digest()),
      }),
      envelope: executionEnvelopePolicy(),
      effects: object({ policyDigest: digest() }),
      secrets: Type.Array(Type.String({ pattern: SECRET_NAME_PATTERN }), { uniqueItems: true }),
    }),
    hosted: Type.Optional(
      object({
        adapter: componentIdentity(),
        participantVersion: Type.Union([label(), Type.Literal("unknown")]),
        capabilityRecordDigest: digest(),
        opaque: Type.Literal(true),
      }),
    ),
    identified: Type.Boolean(),
    researchOnly: Type.Boolean(),
  },
  "heniochos/plan@1",
);
/** The run-settings body (U1 §5.1): the execution envelope as a profile plus per-field overrides, the authority policy reference and the sandbox. */
export const RunSettingsSchema = object(
  {
    envelope: object({ profile: label(), set: Type.Optional(executionEnvelopeOverrides()) }),
    authority: object({ policy: label() }),
    sandbox: object({
      backend: label(),
      network: Type.Optional(Type.Union([Type.Literal("none"), label()])),
      workspace: Type.Optional(contentRef()),
    }),
  },
  "heniochos/run-settings@1",
);
/** R2's plan binding on the run header: the digest, the stored plan as a structural artifact, and the refreshed facts recorded beside the digest. */
export const planBinding = ($id?: string) =>
  object(
    {
      planDigest: digest(),
      definitionDigest: Type.Union([digest(), Type.Literal("sdk-built")]),
      identified: Type.Boolean(),
      /** The stored plan, a structural artifact: plain `sha256:` over its canonical text (REQ-RUN-224). */
      plan: structuralRef(),
      bindings: object({
        priceTable: Type.Optional(digest()),
        capabilities: Type.Optional(digest()),
        profile: Type.Optional(digest()),
        authorityPolicy: Type.Optional(digest()),
        sandboxConfig: Type.Optional(digest()),
        workspaceManifest: Type.Optional(digest()),
      }),
      // The trust facts the run relied on, outside the plan digest (REQ-SEC-342; S6 §3.4 rule 3; T80):
      // the admission ids of its in-process instances and the trust domains of its component hosts.
      trust: Type.Optional(
        object({
          admissions: Type.Array(id("admission"), {
            maxItems: PLAN_INSTANCE_LIMIT,
            uniqueItems: true,
          }),
          domains: Type.Array(digest(), { maxItems: PLAN_INSTANCE_LIMIT, uniqueItems: true }),
        }),
      ),
    },
    $id,
  );
export const PlanBindingSchema = planBinding("heniochos/plan-binding@1");
/** The `compose.plan.bound` payload: the first event after `ledger.run.created` (T26 emits it; the header order is T23's). */
export const PlanBoundSchema = object(
  { run: runRef(), binding: planBinding() },
  "heniochos/compose/plan-bound@1",
);

// ---- compose's own lifecycle events, C0 slice (SD-052; ADR-120; K7 §3.5): every string and array bounded (ADR-105) ----

const boundedSlot = () =>
  Type.Unsafe<`${string}/${string}@${number}`>(
    Type.String({ pattern: identifierPatterns.slotKey, maxLength: 128 }),
  );
const placement = () => Type.Union(ComponentPlacementSchema.anyOf);
/**
 * `compose.plan.resolved`: the plan a run resolved to, by digest and by its stored artifact, with its
 * instance ids in plan order. Each instance's slot, kind, version, digests and placement are in the
 * plan artifact the event references, and each `compose.component.placed` names its slot and
 * placement, so the body stays far under a store's per-record limit (ADR-120).
 */
export const PlanResolvedSchema = object(
  {
    run: runRef(),
    planDigest: digest(),
    /** The stored plan, a structural artifact: plain `sha256:` over its canonical text (REQ-RUN-224). */
    plan: structuralRef(),
    identified: Type.Boolean(),
    researchOnly: Type.Boolean(),
    instances: Type.Array(id("component-instance"), { maxItems: PLAN_INSTANCE_LIMIT }),
  },
  "heniochos/compose/plan-resolved@1",
);
/** `compose.component.placed`: an instance created and placed for the run. */
export const ComponentPlacedSchema = object(
  { instance: id("component-instance"), slot: boundedSlot(), placement: placement() },
  "heniochos/compose/component-placed@1",
);
/**
 * `compose.component.failed`: an instance that threw, when (`create`, `start`, `call` or `stop`), how
 * (a throw or a rejected promise, and the error's type name, never its message), how critical its slot
 * is, and what followed: the assembly refused, the slot degraded, the run ended, the observer dropped,
 * or teardown continued.
 */
export const ComponentFailedSchema = object(
  {
    instance: id("component-instance"),
    slot: boundedSlot(),
    phase: literals(["create", "start", "call", "stop"] as const),
    reason: literals(["threw", "rejected"] as const),
    errorClass: Type.Optional(Type.String({ pattern: "^[A-Za-z_$][A-Za-z0-9_$]{0,63}$" })),
    criticality: literals(["removable", "non-removable"] as const),
    consequence: literals(["refused", "degraded", "run-ended", "dropped", "continued"] as const),
  },
  "heniochos/compose/component-failed@1",
);

export const composeSources = {
  SlotKey: SlotKeySchema,
  SlotKind: SlotKindSchema,
  SlotContract: SlotContractSchema,
  Ordering: OrderingSchema,
  KnobSpec: KnobSpecSchema,
  ComponentPlacement: ComponentPlacementSchema,
  ComponentIdentity: ComponentIdentitySchema,
  ComponentDeclaration: ComponentDeclarationSchema,
  ComponentInstance: ComponentInstanceSchema,
  ProfileBinding: ProfileBindingSchema,
  ResolvedPlan: ResolvedPlanSchema,
  RunSettings: RunSettingsSchema,
  PlanBinding: PlanBindingSchema,
  PlanBound: PlanBoundSchema,
  PlanResolved: PlanResolvedSchema,
  ComponentPlaced: ComponentPlacedSchema,
  ComponentFailed: ComponentFailedSchema,
} as const;
