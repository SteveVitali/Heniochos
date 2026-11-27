/**
 * The C0 `DeploymentProfile` (SD-017; L5 §3.2) and its structural checks. A profile names its topology,
 * its target platform, a binding for each required role and its readiness limits. Only the local
 * topology (the embedded SDK and the local CLI) is C0; every other one is refused with a typed reason
 * before anything else is read. Readiness at C0 bounds the run and maintenance limits only: the upload
 * and client-queue limits are C1, so a profile that sets one is refused rather than run without it.
 */
import {
  type Issue,
  type JsonSchema,
  type Refusal,
  checkIJson,
  refusal,
  validator,
} from "@heniochos/contracts";

/** The part label this package's refusals carry (Appendix A names `platform`; the package is `deployment`). */
export const PART = "deployment";

/** The profile's schema id. */
export const DEPLOYMENT_SCHEMA = "heniochos/deployment@1";

/** The roles a C0 local deployment requires, in start order: custody, then the store, then the engine. */
export const DEPLOYMENT_ROLES = ["custody", "store", "engine"] as const;
export type DeploymentRole = (typeof DEPLOYMENT_ROLES)[number];

/** L5 §3.1's topologies and the tier each first ships at; `none` is out of scope for spec 1. */
export const TOPOLOGIES = Object.freeze({
  local: "C0",
  "local-daemon": "C1",
  "team-server": "C1",
  "cloud-template": "C4",
  hosted: "none",
} as const);

/** The readiness limits and their tiers (REQ-PLAT-323 as Amendment 1 revised it). */
export const DEPLOYMENT_LIMITS = Object.freeze({
  activeRuns: "C0",
  gcBatch: "C0",
  uploadBytes: "C1",
  clientQueueBytes: "C1",
} as const);
export type DeploymentLimitName = keyof typeof DEPLOYMENT_LIMITS;

/** The platforms a C0 local profile may target: macOS and Linux. Windows refuses at C0. */
export const C0_PLATFORMS = ["darwin", "linux"] as const;

/** One role's binding: which implementation of the role the profile asks for. Its port judges it. */
export interface RoleBinding {
  readonly kind: string;
}

/** The readiness limits a profile sets, each a positive integer. */
export interface DeploymentLimits {
  /** The most runs active at once. */
  readonly activeRuns?: number;
  /** The most items one maintenance (collection) batch handles. */
  readonly gcBatch?: number;
  /** C1: the largest upload. */
  readonly uploadBytes?: number;
  /** C1: the bytes one client's queue holds. */
  readonly clientQueueBytes?: number;
}

/** The limits an admitted C0 profile runs under. */
export interface AdmittedLimits {
  readonly activeRuns: number;
  readonly gcBatch: number;
}

/** A deployment profile, `heniochos/deployment@1`. */
export interface DeploymentProfile {
  readonly schema: typeof DEPLOYMENT_SCHEMA;
  readonly topology: string;
  readonly target: { readonly platform: string };
  readonly roles: Readonly<Partial<Record<DeploymentRole, RoleBinding>>>;
  readonly limits: DeploymentLimits;
  /** The listener: `none` at C0, where the engine is embedded or driven by the local CLI. */
  readonly listen?: string;
}

/** A profile the supervisor will not run: a typed code and reason, and every located issue found. */
export interface DeploymentRefusal extends Refusal {
  readonly issues: readonly Issue[];
}

const NAME = { type: "string", minLength: 1, maxLength: 64, pattern: "^[a-z0-9][a-z0-9-]*$" };
const BINDING = {
  type: "object",
  additionalProperties: false,
  required: ["kind"],
  properties: { kind: NAME },
};
const COUNT = { type: "integer", minimum: 1, maximum: 2_147_483_647 };

/** The profile's structural schema. Which roles and limits are set is judged after it, each at its path. */
export const PROFILE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["schema", "topology", "target", "roles", "limits"],
  properties: {
    schema: { const: DEPLOYMENT_SCHEMA },
    topology: NAME,
    target: {
      type: "object",
      additionalProperties: false,
      required: ["platform"],
      properties: { platform: NAME },
    },
    roles: {
      type: "object",
      additionalProperties: false,
      properties: { custody: BINDING, store: BINDING, engine: BINDING },
    },
    limits: {
      type: "object",
      additionalProperties: false,
      properties: {
        activeRuns: COUNT,
        gcBatch: COUNT,
        uploadBytes: COUNT,
        clientQueueBytes: COUNT,
      },
    },
    listen: NAME,
  },
} as const satisfies JsonSchema;

const issue = (code: string, path: readonly (string | number)[], message: string): Issue => ({
  code,
  path,
  message,
});

/** A refusal with no located issue. */
export const refused = (code: string, reason: string): DeploymentRefusal => ({
  ...refusal(code, reason),
  issues: [],
});

/** The refusal of a profile with located issues. */
export const invalid = (issues: readonly Issue[]): DeploymentRefusal => ({
  ...refusal("profile_invalid", "the deployment profile has issues; each names its path"),
  issues,
});

/** The refusal of a topology that is not C0, or null for the local topology and any unknown name. */
function topologyRefusal(topology: unknown): DeploymentRefusal | null {
  const tier =
    typeof topology === "string" && Object.hasOwn(TOPOLOGIES, topology)
      ? TOPOLOGIES[topology as keyof typeof TOPOLOGIES]
      : null;
  if (tier === null || tier === "C0") {
    return null;
  }
  if (tier === "none") {
    return refused("topology_out_of_scope", "hosted SaaS is out of scope for spec 1");
  }
  return refused("feature_unavailable", `the ${String(topology)} topology arrives at ${tier}`);
}

/** The located issues of a schema-valid profile that no port judges: topology, target, roles, limits and listener. */
function profileIssues(profile: DeploymentProfile): Issue[] {
  const out: Issue[] = [];
  if (!Object.hasOwn(TOPOLOGIES, profile.topology)) {
    out.push(issue("topology_unknown", ["topology"], "an unknown topology"));
  }
  if (!(C0_PLATFORMS as readonly string[]).includes(profile.target.platform)) {
    out.push(issue("target_unsupported", ["target", "platform"], "no C0 deployment target"));
  }
  for (const role of DEPLOYMENT_ROLES) {
    if (profile.roles[role] === undefined) {
      out.push(issue("role_missing", ["roles", role], "a required role has no binding"));
    }
  }
  for (const [name, tier] of Object.entries(DEPLOYMENT_LIMITS)) {
    const isSet = profile.limits[name as DeploymentLimitName] !== undefined;
    if (tier === "C0" && !isSet) {
      out.push(issue("limit_unset", ["limits", name], "a C0 readiness limit is required"));
    }
    if (tier === "C1" && isSet) {
      out.push(issue("limit_unavailable", ["limits", name], "a C1 limit, not enforced at C0"));
    }
  }
  if ((profile.listen ?? "none") !== "none") {
    out.push(issue("listener_unavailable", ["listen"], "a listener is the C1 serving daemon"));
  }
  return out;
}

/** A compiled profile check: the profile once it is I-JSON, schema-valid and free of structural issues, or its refusal. */
export function profileChecker(): (
  value: unknown,
) => { readonly profile: DeploymentProfile } | DeploymentRefusal {
  const schema = validator(PROFILE_SCHEMA);
  return (value) => {
    const early = topologyRefusal((value as { readonly topology?: unknown } | null)?.topology);
    if (early) {
      return early;
    }
    const json = checkIJson(value);
    const shaped = json.ok ? schema(value) : json;
    if (!shaped.ok) {
      return invalid(shaped.error);
    }
    // The schema has checked every member, so the value has the profile's shape.
    const profile = value as DeploymentProfile;
    const issues = profileIssues(profile);
    return issues.length ? invalid(issues) : { profile };
  };
}
