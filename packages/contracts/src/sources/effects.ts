/**
 * The `EffectGate`'s records and the four C0 `effects.effect.*` bodies (SD-068; ADR-153; spec §5.2;
 * R3 §3.3–§3.6), C0 slice: `accepted` and `input_required` are C1 and have no body here. Every body
 * is bounded, names its uniqueness key in `correlationId` (the store's unique effect slot, ADR-111:
 * the ordinal's text form `e<n>`, and `e<n>.a<k>` for one attempt's marker), and carries captured
 * content only as a keyed `ContentRef`. Off the export map: the public types are derived by the
 * schema pipeline (ADR-023).
 */
import { Type } from "typebox";
import {
  EFFECT_CLASSES,
  EFFECT_STATES,
  MEDIATION_ORIGINS,
  RECOVERY_ACTIONS,
  RECOVERY_STEPS,
  UNKNOWN_POLICIES,
} from "../run/vocabulary.js";
import { ProposedEffectSchema } from "./authority.js";
import { CallOutcomeSchema } from "./calls.js";
import { handleBinding } from "./harness.js";
import {
  contentRef,
  digest,
  id,
  instant,
  literals,
  object,
  ordinal,
  recordRef,
  runRef,
  safeUInt,
} from "./identity.js";
import {
  EffectDeliverySchema,
  EffectSpecSchema,
  EffectStateSchema,
  RecoveryPlanSchema,
  effectRef,
  stopEvidence,
  takeoverReason,
} from "./run.js";

const ORDINAL = "[1-9][0-9]{0,15}";
/** The text form of an effect's ordinal, `e<n>`: the key of its intent, its settle and its resolve. */
const effectSlot = () => Type.String({ pattern: `^e${ORDINAL}$` });
/** One attempt's marker slot, `e<n>.a<k>` (REQ-RUN-356, round 0 at C0). */
const attemptSlot = () => Type.String({ pattern: `^e${ORDINAL}\\.a${ORDINAL}$` });
const code = () => Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$", maxLength: 64 });
const tool = () =>
  object({
    id: id("tool"),
    version: Type.String({
      pattern:
        "^(?:0|[1-9][0-9]{0,8})\\.(?:0|[1-9][0-9]{0,8})\\.(?:0|[1-9][0-9]{0,8})(?:-[0-9A-Za-z.-]{1,64})?$",
    }),
  });
const fence = () => Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER });

/**
 * One effect's outcome (R3 §3.4 `EffectOutcome`): K3's `CallOutcome` members for a dispatched call,
 * the crash-loop `tool_error{resource_limit, crash_loop}` the gate settles a re-executable effect with
 * once its durable attempts reach the cap (REQ-RUN-341; no tool wrote its text, so it carries the
 * typed reason instead of a message), `denied` (settled in the decide group, linked to its decision
 * by the effect's ordinal), `unknown` with its reason, and `abandoned`, never dispatched. A call
 * rejected at intake is never an effect.
 */
const [, , ok, toolError, timeout, cancelled] = CallOutcomeSchema.anyOf;
const outcomeOf = ($id?: string) =>
  Type.Union(
    [
      ok,
      toolError,
      object({
        kind: Type.Literal("tool_error"),
        tool: id("tool"),
        errorClass: Type.Literal("resource_limit"),
        reason: Type.Literal("crash_loop"),
      }),
      timeout,
      cancelled,
      object({ kind: Type.Literal("denied"), tool: id("tool") }),
      object({ kind: Type.Literal("unknown"), tool: id("tool"), reason: code() }),
      object({
        kind: Type.Literal("abandoned"),
        tool: id("tool"),
        reason: literals(["cancelled", "approval_expired", "recheck_denied", "run_ended"] as const),
      }),
    ],
    $id ? { $id } : {},
  );
// Named shapes: an interface keeps each heavy builder one name in the emitted declarations.
export interface TEffectOutcome extends ReturnType<typeof outcomeOf> {}
export const EffectOutcomeSchema: TEffectOutcome = outcomeOf("heniochos/effect-outcome@1");
const outcome = (): TEffectOutcome => outcomeOf();

const resolutionFields = {
  resolution: literals(["applied", "not_applied", "compensated", "unresolved"] as const),
  by: literals([
    "probe",
    "late_result",
    "reexecution",
    "principal",
    "compensation",
    "run_close",
  ] as const),
  evidence: Type.Optional(recordRef()),
  result: Type.Optional(contentRef()),
};
/** How a settled `unknown` was resolved, or listed unresolved at run close (R3 §3.4 `Resolution`). */
export const EffectResolutionSchema = object(resolutionFields, "heniochos/effect-resolution@1");

/** One tool call that passed intake, as the gate's caller proposes it: the decision point sees it with the ordinal the gate assigns. */
const proposalOf = ($id?: string) =>
  object(
    {
      tool: tool(),
      spec: object(EffectSpecSchema.properties),
      args: contentRef(),
      requirements: ProposedEffectSchema.properties.requirements,
      origin: ProposedEffectSchema.properties.origin,
      preview: contentRef(),
      mediation: ProposedEffectSchema.properties.mediation,
      timeoutMs: Type.Integer({ minimum: 1, maximum: 86_400_000 }),
      parent: Type.Optional(ordinal()),
      repeatOf: Type.Optional(ordinal()),
    },
    $id,
  );
export interface TEffectProposal extends ReturnType<typeof proposalOf> {}
export const EffectProposalSchema: TEffectProposal = proposalOf("heniochos/effect-proposal@1");

/** What `begin` returns: the effect, its key and recorded plan, the decision's verdict, and whether its first marker folded into the decide group. */
export const EffectTicketSchema = object(
  {
    effect: effectRef(),
    key: digest(),
    plan: object(RecoveryPlanSchema.properties),
    verdict: literals(["permit", "ask", "deny"] as const),
    folded: Type.Boolean(),
  },
  "heniochos/effect-ticket@1",
);

/** The fold's view of one effect: its state, its durable attempt count, and its outcome, `unknown` until a settle has committed. */
export const EffectViewSchema = object(
  {
    effect: effectRef(),
    state: Type.Union(EffectStateSchema.anyOf),
    attempts: safeUInt(),
    outcome: outcome(),
  },
  "heniochos/effect-view@1",
);

/** `effects.effect.intended` (CG-1): the authoritative arguments by reference, the tool, and T28's delivery record with its recovery plan. */
export const EffectIntendedBodySchema = object(
  {
    correlationId: effectSlot(),
    tool: tool(),
    args: contentRef(),
    delivery: object(EffectDeliverySchema.properties),
    timeoutMs: Type.Integer({ minimum: 1, maximum: 86_400_000 }),
    parent: Type.Optional(ordinal()),
    repeatOf: Type.Optional(ordinal()),
  },
  "heniochos/effect-intended@1",
);
/** `effects.effect.dispatched` (CG-2): durable before the attempt's external action, under the writer's fence; an edit's pre-image is content. */
export const EffectDispatchedBodySchema = object(
  {
    correlationId: attemptSlot(),
    attempt: ordinal(),
    fence: fence(),
    round: Type.Literal(0),
    deadline: instant(),
    precondition: Type.Optional(object({ pre: digest(), post: Type.Optional(digest()) })),
    preimage: Type.Optional(contentRef()),
  },
  "heniochos/effect-dispatched@1",
);
/** `effects.effect.settled` (CG-4): the one outcome, the attempt it settles (none for a deny or an abandon), and who observed it. */
export const EffectSettledBodySchema = object(
  {
    correlationId: effectSlot(),
    attempt: Type.Optional(ordinal()),
    outcome: outcome(),
    mediation: literals(MEDIATION_ORIGINS),
  },
  "heniochos/effect-settled@1",
);
/** `effects.effect.resolved` (CG-5): the one resolution of a settled `unknown`. */
export const EffectResolvedBodySchema = object(
  { correlationId: effectSlot(), ...resolutionFields },
  "heniochos/effect-resolved@1",
);

/**
 * What one in-doubt recovery did (SD-072; ADR-159; R3 §6.2; REQ-RUN-340), for the kernel (T41, T51)
 * and the recovery tickets after it (T40, T73, T78): the steps in the order they ran; the takeover it
 * followed; the compute fence's observed stop evidence, or why none was recorded (then no
 * at-most-once effect is probed, compensated or re-dispatched); one row per effect, from its folded
 * state through the action the table names to its state after; the interrupted effects with their
 * attempt and stable key (REQ-POS-802); the effects left uncertain under their `unknown` policy, with
 * the run's end when one is `fail`; the effects whose unknown-delivery reservation was held; and
 * whether a success closure is admissible (never after an ambiguous handoff, REQ-SEC-717). `halted`
 * says the request's guard stopped it after the fence (the resumer's crash-loop guard, T41), so no
 * effect was folded or acted on.
 */
const recoveryReport = ($id?: string) =>
  object(
    {
      run: runRef(),
      steps: Type.Array(literals(RECOVERY_STEPS), { maxItems: RECOVERY_STEPS.length }),
      takeover: object({ fence: fence(), previousFence: fence(), reason: takeoverReason() }),
      stop: Type.Union([
        object({ kind: Type.Literal("confirmed"), evidence: stopEvidence({ confirmed: true }) }),
        object({ kind: Type.Literal("unproven"), reason: code() }),
      ]),
      effects: Type.Array(
        object({
          effect: ordinal(),
          tool: id("tool"),
          class: literals(EFFECT_CLASSES),
          key: digest(),
          found: literals(EFFECT_STATES),
          action: literals(RECOVERY_ACTIONS),
          state: literals(EFFECT_STATES),
          attempts: safeUInt(),
          reason: Type.Optional(code()),
        }),
      ),
      interrupted: Type.Array(
        object({ effect: ordinal(), tool: id("tool"), attempt: ordinal(), key: digest() }),
      ),
      unknown: Type.Array(
        object({
          effect: ordinal(),
          policy: literals(UNKNOWN_POLICIES),
          refused: Type.Optional(code()),
        }),
      ),
      held: Type.Array(ordinal()),
      end: Type.Optional(
        object({ kind: Type.Literal("failed"), reason: Type.Literal("unresolved_effects") }),
      ),
      successClosure: literals(["admissible", "refused"] as const),
      halted: Type.Optional(Type.Literal("guard")),
    },
    $id,
  );
export interface TRecoveryReport extends ReturnType<typeof recoveryReport> {}
export const RecoveryReportSchema: TRecoveryReport = recoveryReport("heniochos/recovery-report@1");

export const effectSources = {
  EffectOutcome: EffectOutcomeSchema,
  EffectResolution: EffectResolutionSchema,
  EffectProposal: EffectProposalSchema,
  EffectTicket: EffectTicketSchema,
  EffectView: EffectViewSchema,
  EffectIntendedBody: EffectIntendedBodySchema,
  EffectDispatchedBody: EffectDispatchedBodySchema,
  EffectSettledBody: EffectSettledBodySchema,
  EffectResolvedBody: EffectResolvedBodySchema,
  RecoveryReport: RecoveryReportSchema,
} as const;

/**
 * `effects.effect.dispatched`, revision 2 (T94d worker rulings 4 and 5; ADR-302 decision 4):
 * revision 1's members, with the precondition's pre-image `absent` beside a digest for a create, as
 * `tools` models a mutation's pre-image. A revision-1 marker keeps its meaning. Registered after
 * every other source, so no earlier type's printed form changes.
 */
export const EffectDispatchedBodyV2Schema = object(
  {
    ...EffectDispatchedBodySchema.properties,
    precondition: Type.Optional(
      object({
        pre: Type.Union([digest(), Type.Literal("absent")]),
        post: Type.Optional(digest()),
      }),
    ),
  },
  "heniochos/effect-dispatched@2",
);
export const markerRevisionSources = {
  EffectDispatchedBodyV2: EffectDispatchedBodyV2Schema,
} as const;

/**
 * `effects.effect.settled`, revision 2 (D-T69-5; T94g ruling 2, point 1; ADR-304): revision 1's
 * members, with the handles the call's output spilled to, so each binding commits in its settle's
 * group (K2 §6.3's binding site). The gate writes it only for a call that spilled; revision 1
 * otherwise. Registered after the custody record's sources, so no earlier type's printed form changes.
 */
export const EffectSettledBodyV2Schema = object(
  {
    ...EffectSettledBodySchema.properties,
    spill: Type.Optional(Type.Array(handleBinding(), { minItems: 1, maxItems: 8 })),
  },
  "heniochos/effect-settled@2",
);
export const settleRevisionSources = {
  EffectSettledBodyV2: EffectSettledBodyV2Schema,
} as const;

/**
 * `effects.effect.intended`, revision 2 (D-T68-5; D-T94n.2a-1; T94n.7a, ADR-358): revision 1's members,
 * with the call's stored preview by reference and the provider's tool-call id inside `surface`, a
 * provider identifier's place (REQ-RUN-200; ADR-104), never a join key. The gate writes it only for a
 * model-proposed call on the composed run's decide path; revision 1 otherwise. Registered after the run
 * header's revision 2, so no earlier type's printed form changes.
 */
export const EffectIntendedBodyV2Schema = object(
  {
    ...EffectIntendedBodySchema.properties,
    preview: Type.Optional(contentRef()),
    surface: Type.Optional(
      object({ toolCallId: Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" }) }),
    ),
  },
  "heniochos/effect-intended@2",
);
export const intendedRevisionSources = {
  EffectIntendedBodyV2: EffectIntendedBodyV2Schema,
} as const;
