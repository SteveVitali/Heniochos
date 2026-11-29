// T94 AC5's hand assembly (REQ-KRN-231; K7 AC-A1; ADR-296): the reference coding agent's plan built by
// hand from its published component list, with no `compose`. This module imports nothing from
// compose, and `digests.test.ts` holds that by reading its imports. It follows K7 §4.3's identity
// rules, which `contracts` states:
// - each knob resolved to its set value or its default;
// - the configuration digest over the resolved knobs;
// - the instance id over its domain, kind, slot, configuration digest and ordinal in its slot;
// - the envelope resolved from `RunSettings`' profile through budget's resolver;
// - the plan digest, the canonical digest of the plan's behaviour projection.
import { type Digest, type JsonObject, type JsonValue, digest, unwrap } from "@heniochos/contracts";
import { type ResolvedPlan, behaviorProjection } from "@heniochos/contracts/compose";
import { resolveExecutionEnvelope } from "@heniochos/budget";
import type { CodingDefinition } from "@heniochos/sdk";

const sha = (v: unknown): Digest => unwrap(digest(v), "sdk.hand");

/** The definition's plan, assembled by hand. */
export function handPlan(definition: CodingDefinition): ResolvedPlan {
  const ordinals = new Map<string, number>();
  const instances = definition.plan.components.map(({ declaration, config = {} }) => {
    const [slot] = declaration.fills as [string];
    const knobs: JsonObject = Object.fromEntries(
      declaration.knobs.map((k) => [
        k.name,
        (Object.hasOwn(config, k.name) ? config[k.name] : k.default) as JsonValue,
      ]),
    );
    const configDigest = sha(knobs);
    const ordinal = ordinals.get(slot) ?? 0;
    ordinals.set(slot, ordinal + 1);
    const kind = declaration.kind;
    const id = sha({ domain: "heniochos/component-instance@1", kind, slot, configDigest, ordinal });
    return {
      configDigest,
      id,
      identity: { kind, version: declaration.version },
      knobs,
      ordinal,
      placement: declaration.placement,
      slot,
    };
  });
  const { profile } = definition.settings.envelope as { readonly profile: string };
  return {
    schema: "heniochos/plan@1",
    participantClass: "native",
    identified: false,
    researchOnly: false,
    overlays: [],
    instances,
    bindings: { ...definition.plan.bindings, envelope: resolveExecutionEnvelope(profile) },
  } as unknown as ResolvedPlan;
}

/** The hand-assembled plan's digest: the canonical digest of its behaviour projection. */
export const handDigest = (plan: ResolvedPlan): Digest => sha(behaviorProjection(plan));
