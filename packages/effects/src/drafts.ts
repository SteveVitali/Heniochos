/**
 * The drafts of the four C0 `effects.effect.*` kinds (SD-068; ADR-153; R3 §3.6). Each names its body
 * by the committed schema's id and digest, and its uniqueness key in `correlationId`: the store's
 * unique effect slot (ADR-111), so a second intent, a second marker for one attempt, or a second
 * settle or resolve of one effect is refused by the store itself (REQ-RUN-356; round 0 at C0).
 */
import type { ContentRef, Digest, SchemaRef } from "@heniochos/contracts";
import type { EffectSettledBodyV2, HandleBinding } from "@heniochos/contracts/harness";
import type {
  EffectDelivery,
  EffectDispatchedBodyV2,
  EffectIntendedBody,
  EffectIntendedBodyV2,
  EffectOutcome,
  EffectProposal,
  EffectResolution,
  EffectResolvedBody,
  EffectSettledBody,
  EventDraft,
  Mediation,
} from "@heniochos/contracts/run";

export const INTENDED_KIND = "effects.effect.intended";
export const SETTLED_KIND = "effects.effect.settled";
export const RESOLVED_KIND = "effects.effect.resolved";

/** The committed body schemas of the four kinds, by id and the digest of the committed file; a test holds each equal to its file. */
export const EFFECT_EVENT_SCHEMAS = Object.freeze({
  "effects.effect.intended": {
    id: "heniochos/effect-intended@1",
    digest: "sha256:260ef0d4b98b248f4468677be5aa38e6e88177939b770e46546792a691bd9e61",
  },
  "effects.effect.dispatched": {
    id: "heniochos/effect-dispatched@1",
    digest: "sha256:e42cdf5befcd14dc14c71ebf7ff2e398d689c10fd9471b8ec2faf1393388b8a3",
  },
  "effects.effect.settled": {
    id: "heniochos/effect-settled@1",
    digest: "sha256:fc7e6a2e498f87b08112cbbf9fcc6a4f9228971aa96f14d7713285cd7312c343",
  },
  "effects.effect.resolved": {
    id: "heniochos/effect-resolved@1",
    digest: "sha256:f9e463176bfb04953fab91bbfa3a97eb0ba5176e57af34142bafe339f8f33784",
  },
} as const satisfies Record<string, SchemaRef>);
type EffectKind = keyof typeof EFFECT_EVENT_SCHEMAS;
/**
 * The marker's revision 2 (T94d worker ruling 5; ADR-302 decision 4), which every marker is written
 * at: its precondition admits a create's `absent` pre-image beside a digest. The table above keeps
 * revision 1, whose stored markers keep their meaning; a test holds this equal to its committed file.
 */
export const EFFECT_MARKER_REVISION = Object.freeze({
  id: "heniochos/effect-dispatched@2",
  digest: "sha256:9bff38b8f2da045fc31514bcdaac5a53c8e462aadc62bb54e03ab8b9b9bd38e8",
} as const satisfies SchemaRef);

/**
 * The settle's revision 2 (D-T69-5; ADR-304), written only for a call whose output spilled: it holds
 * the call's spill bindings inline, K2 §6.3's binding site. Every other settle stays at revision 1,
 * the table's; a test holds this equal to its committed file.
 */
export const EFFECT_SETTLE_REVISION = Object.freeze({
  id: "heniochos/effect-settled@2",
  digest: "sha256:ff59e06feee68d722fa9ccfc176edce24382ce1c035fd174a2012b22b22aab14",
} as const satisfies SchemaRef);

/**
 * The intent's revision 2 (D-T68-5; D-T94n.2a-1; ADR-358), written only through `beginWithPreview`: it
 * holds the call's stored preview and the provider's tool-call id in `surface`. Every other intent stays
 * at revision 1, the table's; a test holds this equal to its committed file.
 */
export const EFFECT_INTENT_REVISION = Object.freeze({
  id: "heniochos/effect-intended@2",
  digest: "sha256:86977e675c54ee261ce969edd840d2903dbf76094b72646a3a04ff541bf771b9",
} as const satisfies SchemaRef);

const draft = (kind: EffectKind, effect: number, payload: unknown): EventDraft =>
  ({
    kind,
    schema: EFFECT_EVENT_SCHEMAS[kind],
    scope: { effect },
    payload,
  }) as unknown as EventDraft;
/** The text form of an effect's ordinal, the key of its intent, settle and resolve. */
export const effectSlot = (effect: number) => `e${effect}`;

/** CG-1's intent: the authoritative arguments by reference, the tool, and the delivery record with its recovery plan. */
export function intendedDraft(
  effect: number,
  proposal: EffectProposal,
  delivery: EffectDelivery,
): EventDraft {
  const body: EffectIntendedBody = {
    correlationId: effectSlot(effect),
    tool: proposal.tool,
    args: proposal.args,
    delivery,
    timeoutMs: proposal.timeoutMs,
    ...(proposal.parent === undefined ? {} : { parent: proposal.parent }),
    ...(proposal.repeatOf === undefined ? {} : { repeatOf: proposal.repeatOf }),
  };
  return draft(INTENDED_KIND, effect, body);
}

/**
 * CG-1's intent at revision 2: `intendedDraft`'s body with the proposal's stored preview and, when given,
 * the provider's tool-call id in `surface` (REQ-RUN-200). An id equal to the intent's own correlation
 * id (`e<n>`) is left out, since the store refuses a provider identifier reused as a join key; that
 * call's resume then answers nothing, as before revision 2 (ADR-358).
 */
export function previewIntendedDraft(
  effect: number,
  proposal: EffectProposal,
  delivery: EffectDelivery,
  toolCallId?: string,
): EventDraft {
  const body: EffectIntendedBodyV2 = {
    ...(intendedDraft(effect, proposal, delivery).payload as EffectIntendedBody),
    preview: proposal.preview,
    ...(toolCallId === undefined || toolCallId === effectSlot(effect)
      ? {}
      : { surface: { toolCallId } }),
  };
  return { ...draft(INTENDED_KIND, effect, body), schema: EFFECT_INTENT_REVISION };
}

/** CG-2's marker of one attempt under the writer's fence, round 0 at C0; an edit's pre-image rides on it as content. */
export function markerDraft(
  effect: number,
  marker: {
    readonly attempt: number;
    readonly fence: number;
    readonly deadline: string;
    readonly precondition?: { readonly pre: Digest; readonly post?: Digest };
    readonly preimage?: ContentRef;
  },
): EventDraft {
  const { attempt, fence, deadline, precondition, preimage } = marker;
  const body = {
    correlationId: `${effectSlot(effect)}.a${attempt}`,
    attempt,
    fence,
    round: 0,
    deadline,
    ...(precondition ? { precondition } : {}),
    ...(preimage ? { preimage } : {}),
  } as EffectDispatchedBodyV2;
  return { ...draft("effects.effect.dispatched", effect, body), schema: EFFECT_MARKER_REVISION };
}

/** CG-4's one settle; `mediation` is `reconstructed` when recovery writes it about an earlier writer's attempt. */
export function settledDraft(
  effect: number,
  outcome: EffectOutcome,
  mediation: Mediation,
  attempt?: number,
): EventDraft {
  const body: EffectSettledBody = {
    correlationId: effectSlot(effect),
    ...(attempt === undefined ? {} : { attempt: attempt as EffectSettledBody["attempt"] & number }),
    outcome,
    mediation,
  };
  return draft(SETTLED_KIND, effect, body);
}

/** CG-4's one settle of a call whose output spilled: revision 2, with its bindings inline (at most 8). */
export function spilledSettleDraft(
  effect: number,
  outcome: EffectOutcome,
  mediation: Mediation,
  attempt: number | undefined,
  spill: readonly HandleBinding[],
): EventDraft {
  const body: EffectSettledBodyV2 = {
    ...(settledDraft(effect, outcome, mediation, attempt).payload as EffectSettledBody),
    spill: spill as EffectSettledBodyV2["spill"] & object,
  };
  return { ...draft(SETTLED_KIND, effect, body), schema: EFFECT_SETTLE_REVISION };
}

/** CG-5's one resolution of a settled `unknown`. */
export function resolvedDraft(effect: number, resolution: EffectResolution): EventDraft {
  const body: EffectResolvedBody = { correlationId: effectSlot(effect), ...resolution };
  return draft(RESOLVED_KIND, effect, body);
}
