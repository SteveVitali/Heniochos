/**
 * Retention governance and the generation gate (SD-125; T84; spec §8.5; L6 §6.2, §6.3; REQ-PLAT-524,
 * -525, -526). This module holds the governance policy's pure parts and the gate; every policy change
 * is appended by the governance module (`governance.ts`), the one `data.*` writer.
 * - **Defaults.** Each retention class REQ-PLAT-524 lists has a finite default tied to a purpose, with
 *   its rationale and a deployment ceiling. They are L6 §6.2's proposals, not measured or legal periods.
 * - **Changes.** An override sets one class's expiry and a restriction holds one scope until a finite
 *   review instant. Each is decided against the policy version it names, so it lands as a versioned
 *   decision (`data.policy.changed`). An override past the ceiling, without authority, without a version
 *   or unbounded is refused. A restriction is a separate decision with its own review.
 * - **Expiry.** Expiry is computed from a run's immutable creation and closure records, never from a
 *   read or a suspension, and the gate appends nothing, so no access extends an expiry.
 * - **The gate** implements T13's `ResumeGate`. It refuses while the store is in recovery hold, for a run
 *   a restore recovered, for an erased scope, for a frozen one (the erasure's cancellation hold, the set
 *   T83's guard holds) and for expired retention.
 */
import {
  type AmbientDeps,
  type CallOptions,
  type Digest,
  type EventEnvelope,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  ambient,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import {
  type ErasureScopeRef,
  type PolicyChangedBody,
  type PrincipalAuthSession,
  RETENTION_CLASSES,
} from "@heniochos/contracts/authority";
import type { ResumeGate, ResumeGateVerdict } from "@heniochos/contracts/run";
import { CONTENT_EPOCH } from "./content.js";
import { frozenKeys } from "./guard.js";
import { TERMINAL_KINDS } from "./header.js";
import { type RunLedger, systemIndexOf } from "./ledger.js";
import { type SystemIndex, scopeKey, systemStream } from "./system.js";

const PART = "ledger";
const DAY_MS = 86_400_000;
export type RetentionClass = (typeof RETENTION_CLASSES)[number];
export type PolicyChange = PolicyChangedBody["change"];
/** A class's default: its expiry in days from an immutable fact, the purpose it serves, its deployment ceiling and why. */
export interface RetentionDefault {
  readonly days: number;
  readonly from: "closure" | "session_close" | "version" | "export" | "backup";
  readonly purpose: string;
  readonly ceiling: number;
  readonly rationale: string;
}
/** The finite, purpose-linked defaults (L6 §6.2; REQ-PLAT-524), proposals for O5's confirmation. */
export const RETENTION_DEFAULTS: Readonly<Record<RetentionClass, RetentionDefault>> = Object.freeze(
  {
    content: {
      days: 30,
      from: "closure",
      purpose: "debug_and_replay",
      ceiling: 90,
      rationale:
        "A short debugging and replay window: 30 days after the run closes, and never more than the ceiling, 90 days, after capture. Active or suspended use does not renew the bound, so an abandoned run cannot hold its content indefinitely.",
    },
    metadata: {
      days: 90,
      from: "closure",
      purpose: "replay_eval_and_audit",
      ceiling: 365,
      rationale:
        "Structural history and ordinary audit, 90 days after closure. A nonterminal run counts from its creation, so an inactive run is reviewed or cancelled by then. Only the minimal deletion and provenance evidence outlives it.",
    },
    sessions: {
      days: 30,
      from: "session_close",
      purpose: "security_audit",
      ceiling: 90,
      rationale:
        "Session and enrollment audit, 30 days after the session closes. A security investigation hold is a separate restriction with a scope and a deadline, and failed attempts cannot grow without bound.",
    },
    datasets: {
      days: 90,
      from: "version",
      purpose: "evaluation",
      ceiling: 365,
      rationale:
        "Eval and dataset content, 90 days after the version is created. A reviewed purpose may extend it to the 365-day initial operator ceiling, and access or scoring never refreshes it.",
    },
    exports: {
      days: 30,
      from: "export",
      purpose: "recipient_delivery",
      ceiling: 30,
      rationale:
        "An exported copy should live no longer than its source's remaining lifetime, under a hard ceiling of 30 days. A destination's unsupported deletion is an acknowledged residual, not enforcement.",
    },
    backups: {
      days: 7,
      from: "backup",
      purpose: "operational_recovery",
      ceiling: 30,
      rationale:
        "Operational backups as daily copies with a seven-day rolling lifetime. Keys and roots are excluded under no-escrow, and a backup cannot keep an otherwise expired key by sitting outside the policy.",
    },
  },
);
/** The deployment ceilings, in days, by class: the most any override may set. */
export type RetentionCeilings = Readonly<Record<RetentionClass, number>>;
export const DEFAULT_RETENTION_CEILINGS: RetentionCeilings = Object.freeze(
  Object.fromEntries(RETENTION_CLASSES.map((c) => [c, RETENTION_DEFAULTS[c].ceiling])) as Record<
    RetentionClass,
    number
  >,
);
/** The furthest a restriction's review may be set, in days: a hold is reviewed, never perpetual. */
export const RESTRICTION_REVIEW_DAYS = 90;
/**
 * The store's governance policy (L6 §6.2 `GovernancePolicy`), folded from its system stream's
 * `data.policy.changed` records over the defaults: its version, each class's expiry, the ceilings, the
 * restrictions and, for a restored store, its recovery hold and release.
 */
export interface GovernancePolicy {
  readonly version: Digest;
  readonly defaults: "finite";
  readonly retention: Readonly<
    Record<RetentionClass, { readonly days: number; readonly decision?: RecordRef }>
  >;
  readonly ceilings: RetentionCeilings;
  readonly restrictions: readonly {
    readonly scope: ErasureScopeRef;
    readonly reason: string;
    readonly reviewAt: string;
    readonly decision: RecordRef;
  }[];
  readonly hold?: {
    readonly record: RecordRef;
    readonly change: Extract<PolicyChange, { kind: "recovery_hold" }>;
    readonly released?: RecordRef;
  };
}
/** Current authority for a governance policy change (T31's ports, bound by the composition): the principal it acts for, or a refusal. */
export type GovernanceAuthorize = (
  request: {
    readonly session: PrincipalAuthSession;
    readonly action: "data.policy";
    readonly change: PolicyChange["kind"];
    readonly scopes: readonly ErasureScopeRef[];
  },
  options?: CallOptions,
) => Promise<Result<{ readonly principal: string }, Refusal>>;
export interface OverrideRequest {
  readonly class: RetentionClass;
  /** The new expiry, in whole days: finite, at least 1 and at most the class's ceiling. */
  readonly days: number;
  /** A snake_case purpose code. */
  readonly purpose: string;
  /** The policy version the decision is made against. */
  readonly base: Digest;
  readonly session: PrincipalAuthSession;
}
export interface RestrictionRequest {
  readonly scope: ErasureScopeRef;
  /** A snake_case reason code. */
  readonly reason: string;
  /** The finite review instant, at most `RESTRICTION_REVIEW_DAYS` ahead. */
  readonly reviewAt: string;
  readonly base: Digest;
  readonly session: PrincipalAuthSession;
}
/** A run's expiries under a policy version, from its creation and closure records. */
export interface RunExpiry {
  readonly policy: Digest;
  readonly created: string;
  readonly closed?: string;
  readonly content: string;
  readonly metadata: string;
  /** A current restriction that holds the run's scope, pending its review. */
  readonly restricted?: { readonly reviewAt: string; readonly decision: RecordRef };
}

const CODE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u;
const no = <T>(code: string, why: string, path: readonly (string | number)[] = []) =>
  err(refusal(code, why, path)) as Result<T, Refusal>;
const iso = (ms: number) => new Date(ms).toISOString();
const same = (a: ErasureScopeRef, b: ErasureScopeRef) => scopeKey(a, 0) === scopeKey(b, 0);
/** The first version: the defaults and the ceilings. */
export const initialPolicyVersion = (ceilings: RetentionCeilings): Digest =>
  unwrap(
    digest({
      policy: "heniochos/ledger/governance-policy@1",
      days: Object.fromEntries(RETENTION_CLASSES.map((c) => [c, RETENTION_DEFAULTS[c].days])),
      ceilings,
    }),
    PART,
  );
/** The version a change makes: the digest of the version it was decided against and the change. */
export const nextPolicyVersion = (previous: Digest, change: PolicyChange): Digest =>
  unwrap(digest({ previous, change }), PART);

/** Folds the store's own system-stream records into its policy. A restore's recovered decisions confer nothing in the new store. */
export function foldPolicy(
  records: Iterable<EventEnvelope>,
  ceilings: RetentionCeilings = DEFAULT_RETENTION_CEILINGS,
): GovernancePolicy {
  const retention = Object.fromEntries(
    RETENTION_CLASSES.map((c) => [c, { days: RETENTION_DEFAULTS[c].days }]),
  ) as Record<RetentionClass, { days: number; decision?: RecordRef }>;
  const restrictions: GovernancePolicy["restrictions"][number][] = [];
  let version = initialPolicyVersion(ceilings);
  let hold:
    | {
        record: RecordRef;
        change: Extract<PolicyChange, { kind: "recovery_hold" }>;
        released?: RecordRef;
      }
    | undefined;
  for (const e of records) {
    if (e.kind !== "data.policy.changed") {
      continue;
    }
    const b = e.payload as PolicyChangedBody;
    const by = { stream: e.stream, seq: e.seq, hash: e.hash } as RecordRef;
    const c = b.change;
    if (c.kind === "retention") {
      retention[c.class] = { days: c.days, decision: by };
    } else if (c.kind === "restriction") {
      restrictions.push({ scope: c.scope, reason: c.reason, reviewAt: c.reviewAt, decision: by });
    } else if (c.kind === "recovery_hold") {
      hold ??= { record: by, change: c };
    } else if (hold && !hold.released) {
      hold.released = by;
    }
    version = b.version;
  }
  return {
    version,
    defaults: "finite",
    retention,
    ceilings,
    restrictions,
    ...(hold ? { hold } : {}),
  };
}

/** An override's change, or why it is refused: unversioned or stale, unbounded, above the ceiling or malformed. */
export function checkOverride(
  policy: GovernancePolicy,
  request: Partial<OverrideRequest>,
): Result<PolicyChange, Refusal> {
  const days = request.days;
  if (!RETENTION_CLASSES.includes(request.class as RetentionClass)) {
    return no("request_invalid", "an override names one retention class", ["class"]);
  }
  if (request.base === undefined) {
    return no("policy_version_required", "an override names the policy version it decides on", [
      "base",
    ]);
  }
  if (request.base !== policy.version) {
    return no("policy_version_stale", "the policy changed since the decision's version", ["base"]);
  }
  if (typeof days !== "number" || !Number.isSafeInteger(days)) {
    return no("retention_unbounded", "a retention period is a finite whole number of days", [
      "days",
    ]);
  }
  const cls = request.class as RetentionClass;
  if (days < 1 || !CODE.test(request.purpose ?? "")) {
    return no("request_invalid", "an override sets at least one day for a purpose code");
  }
  if (days > policy.ceilings[cls]) {
    return no(
      "ceiling_exceeded",
      `the deployment ceiling for ${cls} is ${policy.ceilings[cls]} days; a longer hold is a separately reviewed restriction`,
      ["days"],
    );
  }
  return ok({ kind: "retention", class: cls, days, purpose: request.purpose as string });
}
/** A restriction's change, or why it is refused: its review not finite, past the horizon or already passed. */
export function checkRestriction(
  policy: GovernancePolicy,
  request: Partial<RestrictionRequest>,
  now: number,
): Result<PolicyChange, Refusal> {
  if (request.base === undefined || request.base !== policy.version) {
    return no(
      request.base === undefined ? "policy_version_required" : "policy_version_stale",
      "a restriction is decided on the current policy version",
      ["base"],
    );
  }
  const review = Date.parse(request.reviewAt ?? "");
  if (!Number.isFinite(review) || review > now + RESTRICTION_REVIEW_DAYS * DAY_MS) {
    return no(
      "review_unbounded",
      `a restriction names a finite review instant at most ${RESTRICTION_REVIEW_DAYS} days ahead`,
      ["reviewAt"],
    );
  }
  if (review <= now || !request.scope || !CODE.test(request.reason ?? "")) {
    return no("request_invalid", "a restriction holds one scope for a reason until a later review");
  }
  return ok({
    kind: "restriction",
    scope: request.scope,
    reason: request.reason as string,
    reviewAt: iso(review),
  });
}

/** A run's expiries from its records under `policy`: content and metadata, and a restriction now holding its scope. */
export function runExpiry(
  policy: GovernancePolicy,
  records: readonly EventEnvelope[],
  scope: ErasureScopeRef,
  now: number,
): RunExpiry | undefined {
  const first = records[0];
  if (!first) {
    return undefined;
  }
  const last = records.at(-1) as EventEnvelope;
  const created = Date.parse(first.at);
  const closed = TERMINAL_KINDS.includes(last.kind) ? Date.parse(last.at) : undefined;
  const days = (c: RetentionClass) => policy.retention[c].days * DAY_MS;
  const content = Math.min(
    closed === undefined ? Infinity : closed + days("content"),
    created + policy.ceilings.content * DAY_MS,
  );
  const restriction = policy.restrictions
    .filter((r) => same(r.scope, scope) && Date.parse(r.reviewAt) > now)
    .sort((a, b) => Date.parse(b.reviewAt) - Date.parse(a.reviewAt))[0];
  return {
    policy: policy.version,
    created: first.at,
    ...(closed === undefined ? {} : { closed: last.at }),
    content: iso(content),
    metadata: iso((closed ?? created) + days("metadata")),
    ...(restriction
      ? { restricted: { reviewAt: restriction.reviewAt, decision: restriction.decision } }
      : {}),
  };
}

/** Every record of the store's own system stream, and the ledger's system index over its recovered and own ones. */
export async function readGovernance(
  ledger: RunLedger,
): Promise<{ readonly own: readonly EventEnvelope[]; readonly index: SystemIndex }> {
  const own: EventEnvelope[] = [];
  for await (const e of ledger.reader.stream(systemStream(ledger.reader.scope))) {
    own.push(e);
  }
  return { own, index: await systemIndexOf(ledger) };
}

export interface GenerationGateDeps extends AmbientDeps {
  /** The deployment ceilings the policy folds under (default `DEFAULT_RETENTION_CEILINGS`). */
  readonly ceilings?: RetentionCeilings;
}
/** T13's `ResumeGate`, plus a run's expiries as the gate computes them. */
export interface GenerationGate extends ResumeGate {
  expiry(run: RunRef): Promise<RunExpiry | undefined>;
}
const GATE_REASONS = {
  id: "heniochos/ledger/generation-gate@1",
  digest: unwrap(digest("heniochos/ledger/generation-gate@1"), PART),
};
const refuse = (code: string): ResumeGateVerdict =>
  ({ verdict: "refuse", reason: { code, schema: GATE_REASONS } }) as ResumeGateVerdict;

/** The generation gate over `ledger`: it reads the store's records at each check and appends nothing. */
export function createGenerationGate(
  ledger: RunLedger,
  deps: GenerationGateDeps = {},
): GenerationGate {
  const { clock } = ambient(deps);
  const ceilings = deps.ceilings ?? DEFAULT_RETENTION_CEILINGS;
  const { reader } = ledger;
  const recordsOf = async (run: RunRef): Promise<EventEnvelope[]> => {
    const out: EventEnvelope[] = [];
    for await (const e of reader.events(run)) {
      out.push(e);
    }
    return out;
  };
  const expiry = async (run: RunRef, records: readonly EventEnvelope[]) => {
    const { own, index } = await readGovernance(ledger);
    const scope = await reader.erasureScope(run);
    return {
      index,
      scope,
      expiry: runExpiry(foldPolicy(own, ceilings), records, scope, clock.now()),
    };
  };
  return {
    async expiry(run) {
      return (await expiry(run, await recordsOf(run))).expiry;
    },
    async check(request) {
      const head = request?.head;
      if (
        !request?.run ||
        !["start-up", "resume"].includes(request.moment) ||
        head?.kind !== "committed"
      ) {
        return refuse("request_invalid");
      }
      if (ledger.describe().recoveryHold) {
        return refuse("recovery_hold");
      }
      // A run a restore carried here is history: it confers no authority and its effects are never inferred absent.
      if (request.run.scope.store !== reader.scope.store) {
        return refuse("restored_run");
      }
      const records = await recordsOf(request.run);
      const [first, last] = [records[0], records.at(-1)];
      if (!first || !last) {
        return refuse("run_unknown");
      }
      // The same, for a recovered run named under this store's scope: its header names the store it came from.
      if (first.stream.ref.scope.store !== reader.scope.store) {
        return refuse("restored_run");
      }
      if (last.seq !== head.seq || last.hash !== head.hash) {
        return refuse("head_moved");
      }
      const at = await expiry(request.run, records);
      const key = scopeKey(at.scope, CONTENT_EPOCH);
      if (at.index.erased.has(key)) {
        return refuse("scope_erased");
      }
      if (frozenKeys(at.index).has(key)) {
        return refuse("erasure_hold");
      }
      const e = at.expiry;
      const now = clock.now();
      if (e && (Date.parse(e.content) <= now || Date.parse(e.metadata) <= now)) {
        return refuse(e.restricted ? "restricted_pending_review" : "retention_expired");
      }
      return { verdict: "admit" };
    },
  };
}
