/**
 * The `heniochos/capability@2` vocabulary as the authority part reads it (REQ-SEC-206; S3 §3.3;
 * ADR-129). The kinds are T11's `CAPABILITY_KINDS` in `contracts/authority`, never a second list,
 * and a kind is admitted only as an exact entry of the registered `capability@2` domain: an unknown
 * kind, a namespace or a pattern is refused, so it is denied. `@1`'s `exec.unsandboxed` maps
 * mechanically to `exec` plus `sandbox.weaken{mode:'none', placement:'exec'}`; every other `@1`
 * kind maps unchanged.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  admitValue,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  CAPABILITY_KINDS,
  type CapabilityKind,
  type CapabilityRequirement,
  GRANT_SET_VOCABULARIES,
} from "@heniochos/contracts/authority";
import type { ResolvedPlan } from "@heniochos/contracts/compose";
import { normalizeCapability } from "./scopes.js";

/** The vocabulary id every requirement and grant is spelled in, recorded per run. */
export const CAPABILITY_VOCABULARY = GRANT_SET_VOCABULARIES.capability;

/** The registered domain the kinds are exact entries of (spec Appendix D.2). */
const DOMAIN = "capability@2";

/** The three kinds `@2` added (S3 §3.3: `sandbox.weaken`, `net.connect`, `budget.extend`). `@1` has none of them. */
const ADDED_IN_V2: readonly CapabilityKind[] = ["sandbox.weaken", "net.connect", "budget.extend"];

/** `capability@1`'s kinds: `@2`'s sixteen less the three it added, plus `exec.unsandboxed`, which `@2` replaced. */
export const CAPABILITY_V1_KINDS: readonly string[] = Object.freeze([
  ...CAPABILITY_KINDS.filter((k) => !ADDED_IN_V2.includes(k)),
  "exec.unsandboxed",
]);

/**
 * Admits `kind` when it is an exact entry of `capability@2`. Anything else is refused
 * `capability_kind_unknown`, which a decision records as a deny with basis `unknown-kind`.
 */
export function admitCapabilityKind(kind: unknown): Result<CapabilityKind, Refusal> {
  const entry = admitValue(DOMAIN, kind);
  if (!entry.ok || !(CAPABILITY_KINDS as readonly unknown[]).includes(kind)) {
    return err(
      refusal(
        "capability_kind_unknown",
        "the kind is not an exact entry of heniochos/capability@2, so it is denied",
        ["kind"],
      ),
    );
  }
  return ok(kind as CapabilityKind);
}

/**
 * Maps one `@1` requirement or grant to `@2` (S3 §3.3 rule 2): `exec.unsandboxed{s}` becomes
 * `exec{s}` and `sandbox.weaken{mode:'none', placement:'exec'}`, and a shared kind maps unchanged.
 * Each result is normalised; a kind `@1` never had is refused `capability_kind_unknown`. The `@2`
 * scope fields `@1` lacked (`commands`, `destination`, `bindings`) come from the `requires`
 * functions that derive a call's requirements, so the input carries them.
 */
export function fromCapabilityV1(
  value: unknown,
): Result<readonly CapabilityRequirement[], Refusal> {
  const kind: unknown =
    typeof value === "object" && value !== null
      ? Object.getOwnPropertyDescriptor(value, "kind")?.value
      : undefined;
  if (typeof kind !== "string" || !CAPABILITY_V1_KINDS.includes(kind)) {
    return err(
      refusal("capability_kind_unknown", "the kind is not a heniochos/capability@1 kind", ["kind"]),
    );
  }
  if (kind !== "exec.unsandboxed") {
    const one = normalizeCapability(value);
    return one.ok ? ok([one.value]) : one;
  }
  if (Reflect.ownKeys(value as object).some((k) => k !== "kind" && k !== "scope")) {
    return err(refusal("capability_invalid", "a capability has only its kind and scope"));
  }
  const exec = normalizeCapability({
    kind: "exec",
    scope: Object.getOwnPropertyDescriptor(value, "scope")?.value as unknown,
  });
  if (!exec.ok) {
    return exec;
  }
  return ok([exec.value, { kind: "sandbox.weaken", scope: { mode: "none", placement: "exec" } }]);
}

/**
 * The authority member of a run's resolved plan (`heniochos/plan@1` `bindings.authority`): the
 * policy by digest and the vocabulary id. Compose records it in the run header's plan binding, so
 * each run records the vocabulary its requirements and grants were spelled in.
 */
export function planAuthorityBinding(policyDigest: Digest): ResolvedPlan["bindings"]["authority"] {
  return Object.freeze({ policyDigest, vocabulary: CAPABILITY_VOCABULARY });
}
