/**
 * The pure contract functions of the Run plane (SD-031, SD-032; ADR-028, ADR-050, ADR-051): rules two
 * implementations must agree on. Each is total, synchronous and deterministic, and does no I/O.
 */
import { canonicalize, digest } from "../canonical.js";
import { type Refusal, refusal } from "../errors.js";
import type {
  ClosureAdmission,
  ClosureDemand,
  ClosureProfile,
  Digest,
  OperationLookup,
  OperationRef,
  RecordRef,
  RequestCommitment,
  StoreCapabilities,
} from "../generated/types.js";
import { type Result, err } from "../result.js";
import { ID_PATTERN } from "../sources/identity.js";
import type { CLOSURE_REFUSAL_CODES } from "./vocabulary.js";

const RUN_ID = new RegExp(ID_PATTERN, "u");

/**
 * The idempotency key of one effect: `sha256:` and the hex SHA-256 of `JCS({ runId, effect })`
 * (R3 §4.4). The attempt and the writer fence are not inputs, so the key is stable across attempts,
 * writers, takeovers and recoveries of the effect; a new effect ordinal or run gives a new key.
 */
export function idempotencyKey(runId: string, effect: number): Result<Digest, Refusal> {
  if (typeof runId !== "string" || !RUN_ID.test(runId)) {
    return err(
      refusal("run_id_invalid", "a run id is an opaque id of 1 to 128 characters", ["runId"]),
    );
  }
  if (!Number.isSafeInteger(effect) || effect < 1) {
    return err(
      refusal("effect_ordinal_invalid", "an effect ordinal is a safe integer from 1", ["effect"]),
    );
  }
  return digest({ runId, effect });
}

/** What the store holds under an operation id: a recorded outcome, nothing, or a tombstone past the receipt horizon. */
export type StoredOperation = Extract<
  OperationLookup,
  { readonly kind: "accepted" | "refused" | "not-found" | "receipt-expired" }
>;

export interface OperationQuery {
  /** The submitted request's commitment when resolving a submission; absent for a lookup. */
  readonly requestDigest?: RequestCommitment;
  /** Whether current authorization discloses the operation to the caller now. */
  readonly disclosed: boolean;
  /** The subject's mutable state, consulted only when no durable record exists. */
  readonly subject: "open" | "terminal";
}

/**
 * A lookup's answer, or for a submission: `conflict` (the id is taken with another request digest,
 * `operation/payload_conflict`), `subject-terminal` (no record, and the subject takes no new fact),
 * or `new` (no record: the acceptance transaction validates the subject next).
 */
export type OperationResolution =
  | OperationLookup
  | { readonly kind: "conflict"; readonly operation: OperationRef; readonly fence: RecordRef }
  | { readonly kind: "subject-terminal" }
  | { readonly kind: "new" };

const same = (a: RequestCommitment, b: RequestCommitment): boolean => {
  const x = canonicalize(a);
  const y = canonicalize(b);
  return x.ok && y.ok && x.value === y.value;
};

/**
 * The REQ-ARCH-202 lookup rule (X1 §3). The durable operation record is consulted before any
 * mutable subject state; absence is never definitive; current disclosure is separate and only
 * hides a record, never rewrites it; an accepted request stays accepted after its subject closes;
 * and a second request under the same id with another digest is refused.
 */
export function resolveOperation(
  stored: StoredOperation,
  query: OperationQuery,
): OperationResolution {
  const submitted = query.requestDigest;
  if (stored.kind === "not-found") {
    if (submitted === undefined) {
      return { kind: "not-found", definitive: false };
    }
    return query.subject === "terminal" ? { kind: "subject-terminal" } : { kind: "new" };
  }
  if (!query.disclosed) {
    return { kind: "not-visible" };
  }
  if (stored.kind === "receipt-expired") {
    return stored;
  }
  const operation = stored.kind === "accepted" ? stored.receipt.operation : stored.operation;
  const recorded =
    stored.kind === "accepted" ? stored.receipt.binding.requestDigest : stored.requestDigest;
  if (submitted !== undefined && !same(recorded, submitted)) {
    return {
      kind: "conflict",
      operation,
      fence: stored.kind === "accepted" ? stored.receipt.accepted : stored.fence,
    };
  }
  if (stored.kind === "accepted" && submitted !== undefined) {
    return { kind: "accepted", receipt: { ...stored.receipt, replayed: true } };
  }
  return stored;
}

type ClosureRefusalCode = (typeof CLOSURE_REFUSAL_CODES)[number];
const refuse = (
  code: ClosureRefusalCode,
  reason: string,
  path: (string | number)[],
): ClosureAdmission => ({ kind: "refused", code, reason, path });
const FRONTIER = [
  ["openEffects", "maxOpenEffects"],
  ["openChildren", "maxOpenChildren"],
  ["pendingApprovals", "maxPendingApprovals"],
  ["pendingInputs", "maxPendingInputs"],
  ["frontierSlots", "maxFrontierSlots"],
] as const;
const LIMITS = [
  "maxEventsPerGroup",
  "maxMetadataBytesPerGroup",
  "maxEncryptedContentBytesPerGroup",
  "maxRecordBytes",
] as const;
const N = BigInt;

/**
 * X3 §5.2's closure admission: a parallel or durable feature is admitted only when the worst-case
 * closure of `demand` fits `profile` on `store`, else a typed refusal. Protected events are
 * `3 + 4·openEffects + 2·pendingApprovals + pendingInputs + 3·openChildren`; protected bytes are the
 * sum of each demanded transition's multiplicity times the profile's serialized maximum for it,
 * which must be known. Each transition commits as one group within the journal limits, and the
 * residual entries (one per open effect or child) fit the residual pages. Arithmetic is exact.
 */
export function evaluateClosure(
  profile: ClosureProfile,
  store: StoreCapabilities,
  demand: ClosureDemand,
): ClosureAdmission {
  const f = demand.frontier;
  for (const [k, cap] of FRONTIER) {
    if (f[k] > profile[cap]) {
      return refuse("closure_frontier_over_cap", "the demand opens more than the profile admits", [
        "demand",
        "frontier",
        k,
      ]);
    }
  }
  const limits = profile.limits;
  for (const k of LIMITS) {
    if (limits[k] > store.limits[k]) {
      return refuse(
        "closure_limits_exceed_store",
        "the profile assumes journal limits the store does not give",
        ["profile", "limits", k],
      );
    }
  }
  const key = (t: { readonly schema: { readonly id: string; readonly digest: string } }) =>
    `${t.schema.id} ${t.schema.digest}`;
  const declared = new Map(profile.transitions.map((t) => [key(t), t]));
  // A transition listed more than once counts as one group of the summed multiplicity.
  const listed = new Map<string, bigint>();
  let events = N(0);
  let bytes = N(0);
  for (const [i, t] of demand.transitions.entries()) {
    const at = ["demand", "transitions", i];
    const p = declared.get(key(t));
    const multiplicity = (listed.get(key(t)) ?? N(0)) + N(t.multiplicity);
    listed.set(key(t), multiplicity);
    if (!p || multiplicity > N(p.multiplicity)) {
      return refuse(
        "closure_transition_undeclared",
        "the profile declares no such transition at this multiplicity",
        at,
      );
    }
    if (p.maxEncodedBytes === "unknown") {
      return refuse(
        "closure_maximum_unknown",
        "no generated schema states this transition's serialized maximum",
        at,
      );
    }
    const max = N(p.maxEncodedBytes);
    if (
      max > N(limits.maxRecordBytes) ||
      multiplicity > N(limits.maxEventsPerGroup) ||
      multiplicity * max > N(limits.maxMetadataBytesPerGroup)
    ) {
      return refuse(
        "closure_group_over_limit",
        "a transition's commit group exceeds the journal limits",
        at,
      );
    }
    events += N(t.multiplicity);
    bytes += N(t.multiplicity) * max;
  }
  const protectedEvents =
    N(3) +
    N(4) * N(f.openEffects) +
    N(2) * N(f.pendingApprovals) +
    N(f.pendingInputs) +
    N(3) * N(f.openChildren);
  if (events < protectedEvents) {
    return refuse(
      "closure_transitions_incomplete",
      "the demanded transitions cover fewer events than the closure protects",
      ["demand", "transitions"],
    );
  }
  if (protectedEvents > N(profile.protected.events)) {
    return refuse(
      "closure_reserve_exceeded",
      "the closure needs more protected events than the profile reserves",
      ["profile", "protected", "events"],
    );
  }
  if (bytes > N(profile.protected.metadataBytes)) {
    return refuse(
      "closure_reserve_exceeded",
      "the closure needs more protected bytes than the profile reserves",
      ["profile", "protected", "metadataBytes"],
    );
  }
  if (
    N(f.openEffects) + N(f.openChildren) >
    N(profile.maxResidualEntriesPerPage) * N(profile.maxResidualPages)
  ) {
    return refuse(
      "closure_residual_over_limit",
      "the residual entries exceed the profile's residual pages",
      ["profile", "maxResidualPages"],
    );
  }
  return { kind: "fits", protectedEvents: Number(protectedEvents), protectedBytes: Number(bytes) };
}
