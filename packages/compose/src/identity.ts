/**
 * Plan identity (SD-050; ADR-107; REQ-KRN-205, REQ-DX-141, REQ-KRN-206; K7 §4.3). Every digest is
 * `contracts`' canonical one (RFC 8785 then SHA-256, SD-025), so two machines agree byte for byte.
 * - A component's configuration digest covers every declared knob, the default applied where
 *   nothing is set, so stating a default and leaving it out are the same configuration.
 * - Its instance id covers its kind, the digest of its code when known, its slot key with the
 *   contract major, that configuration digest and its ordinal in the slot.
 * - The plan digest covers the canonical plan's behaviour projection (ADR-065): everything the
 *   plan holds except a hosted participant's reported version. Price tables and capability
 *   snapshots are not in the plan; they are recorded beside the digest.
 */
import {
  type Digest,
  type JsonObject,
  type JsonValue,
  type Refusal,
  type Result,
  canonicalize,
  digest,
} from "@heniochos/contracts";
import {
  type ComponentDeclaration,
  type ResolvedPlan,
  type SlotKey,
  behaviorProjection,
} from "@heniochos/contracts/compose";

/** Every declared knob of `declaration` with its value: the one `config` sets, else its default. Undeclared names are not carried. */
export function resolveKnobs(
  declaration: ComponentDeclaration,
  config: JsonObject = {},
): JsonObject {
  return Object.fromEntries(
    declaration.knobs.map((k) => [
      k.name,
      Object.hasOwn(config, k.name) ? (config[k.name] as JsonValue) : (k.default as JsonValue),
    ]),
  );
}

/** The canonical digest of resolved knob values; a value outside I-JSON is refused. */
export const configDigest = (knobs: JsonObject): Result<Digest, Refusal> => digest(knobs);

/** What a component instance id is derived from (REQ-KRN-205). */
export interface InstanceIdInput {
  readonly kind: ComponentDeclaration["kind"];
  readonly implDigest?: Digest;
  readonly slot: SlotKey;
  readonly configDigest: Digest;
  readonly ordinal: number;
}

/** The instance id: the digest of its kind, code digest when known, slot key with major, configuration digest and ordinal in the slot. */
export function componentInstanceId(input: InstanceIdInput): Result<Digest, Refusal> {
  const { kind, implDigest, slot, configDigest: config, ordinal } = input;
  return digest({
    domain: "heniochos/component-instance@1",
    kind,
    ...(implDigest === undefined ? {} : { implDigest }),
    slot,
    configDigest: config,
    ordinal,
  });
}

/** The plan digest: the canonical digest of the plan's behaviour projection. */
export const planDigest = (plan: ResolvedPlan): Result<Digest, Refusal> =>
  digest(behaviorProjection(plan));

/** Whether two JSON values are the same canonical value. */
export const sameValue = (a: unknown, b: unknown): boolean => {
  const x = canonicalize(a);
  const y = canonicalize(b);
  return x.ok && y.ok && x.value === y.value;
};
