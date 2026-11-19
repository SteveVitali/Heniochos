/**
 * The spawn environment on macOS (SD-095; ADR-215; REQ-SEC-108, -408, -409, -412; T10's contract and
 * `PlacementCredentials`). A placement's command gets exactly its explicit allowlist plus its
 * placement's credential environment (T60's placeholders), never the parent's environment or a
 * scrubbed copy, and the names of both are recorded. Every value is checked before anything starts:
 * one that equals a bound secret by the run's keyed fingerprint, or matches a credential pattern, refuses
 * the placement. At C0 that refusal has no exception: REQ-SEC-409's `process-env` exposure is the C1
 * weaker mode (REQ-SEC-412), so no code path honours an exposure grant, and a request that carries one
 * is refused after the value checks. Values are never read from a workspace file, and a refusal names
 * variables, never values. Variables a composition imports as secrets leave the orchestrator's
 * environment before anything is spawned (`takeImportedSecrets`), and the spawner re-checks that.
 */
import {
  type Refusal,
  type RegisteredFingerprints,
  findCredentials,
  matchFingerprint,
  refusal,
} from "@heniochos/contracts";
import type {
  SpawnEnvironment,
  SpawnEnvironmentRecord,
  SpawnGuard,
  SpawnGuardVerdict,
} from "@heniochos/contracts/compute";
import type { SandboxRefusalCode } from "../refusals.js";

/** The orchestrator's environment as the spawner reads it (Node's `process.env` in production). */
export type OrchestratorEnvironment = Record<string, string | undefined>;
export interface BuiltEnvironment {
  readonly env: Readonly<Record<string, string>>;
  readonly record: SpawnEnvironmentRecord;
}
const NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/u;
const refuse = (
  code: SandboxRefusalCode,
  reason: string,
  path: readonly (string | number)[],
): Refusal => refusal(code, reason, path);
const isMap = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The value check over a merged environment: the names whose value is a bound secret, then those matching a credential pattern. */
function leaked(
  env: Readonly<Record<string, string>>,
  fingerprints: RegisteredFingerprints | undefined,
): {
  readonly code: "secret_in_environment" | "credential_pattern_in_environment";
  readonly names: readonly string[];
} | null {
  const names = Object.keys(env).sort();
  const secrets = fingerprints
    ? names.filter((n) => matchFingerprint(env[n] as string, fingerprints) !== null)
    : [];
  if (secrets.length) {
    return { code: "secret_in_environment", names: secrets };
  }
  const shaped = names.filter((n) => findCredentials(env[n] as string).length > 0);
  return shaped.length ? { code: "credential_pattern_in_environment", names: shaped } : null;
}

/** Builds one placement's environment from its spawn environment, or refuses it. */
export function buildEnvironment(
  placement: string,
  environment: SpawnEnvironment,
  fingerprints?: RegisteredFingerprints,
): BuiltEnvironment | Refusal {
  const allowlist: unknown = environment?.allowlist;
  if (!isMap(allowlist)) {
    return refuse("invalid_params", "a spawn environment carries an explicit allowlist", [
      "environment",
      "allowlist",
    ]);
  }
  const credentials = environment.credentials;
  const credentialEnv: unknown = credentials === undefined ? {} : credentials.env;
  if (!isMap(credentialEnv) || (credentials !== undefined && credentials.placement !== placement)) {
    return refuse("invalid_params", "the credential environment is this placement's own", [
      "environment",
      "credentials",
    ]);
  }
  const env: Record<string, string> = {};
  for (const [from, map] of [
    ["allowlist", allowlist],
    ["credentials", credentialEnv],
  ] as const) {
    for (const [name, value] of Object.entries(map)) {
      if (!NAME.test(name) || typeof value !== "string" || value.includes("\u0000")) {
        return refuse(
          "invalid_params",
          `${name} is not a portable variable name with a string value`,
          ["environment", from, name],
        );
      }
      if (Object.hasOwn(env, name)) {
        return refuse(
          "env_name_conflict",
          `the allowlist and the placement's credential environment both name ${name}`,
          ["environment", name],
        );
      }
      env[name] = value;
    }
  }
  const leak = leaked(env, fingerprints);
  if (leak) {
    return refuse(
      leak.code,
      leak.code === "secret_in_environment"
        ? `${leak.names.join(", ")} holds a bound secret`
        : `${leak.names.join(", ")} holds a credential-shaped value`,
      ["environment", ...leak.names],
    );
  }
  if (Array.isArray(environment.exposures) && environment.exposures.length > 0) {
    return refuse(
      "feature_unavailable",
      "a process-env exposure is the C1 weaker mode (REQ-SEC-412); C0 exports no secret to a command, so no exposure grant is honoured",
      ["environment", "exposures"],
    );
  }
  const record: SpawnEnvironmentRecord = {
    placement: placement as SpawnEnvironmentRecord["placement"],
    names: Object.keys(allowlist).sort(),
    credentialNames: Object.keys(credentialEnv).sort(),
    exposures: [],
  };
  return { env, record };
}

/**
 * T10's guard hook over the same check, for the sandbox core's `deps.guard`: a merged environment is
 * admitted only with no bound secret and no credential-shaped value, whatever exposures it names.
 */
export function spawnGuard(fingerprints?: () => RegisteredFingerprints | undefined): SpawnGuard {
  return (env, context): SpawnGuardVerdict => {
    const leak = leaked(env, fingerprints?.());
    if (leak) {
      return {
        kind: "refused",
        code: leak.code,
        reason:
          leak.code === "secret_in_environment"
            ? "a variable holds a bound secret"
            : "a variable holds a credential-shaped value",
        names: leak.names,
      };
    }
    return {
      kind: "admitted",
      record: {
        placement: context.placement,
        names: Object.keys(env).sort(),
        credentialNames: [],
        exposures: [],
      },
    };
  };
}

/**
 * Removes the variables a composition imports as secrets from the orchestrator's environment and hands
 * their values to the caller (the broker's `env-import` custody), before anything is spawned (REQ-SEC-408).
 * A name absent from the environment is skipped. The values are never logged.
 */
export function takeImportedSecrets(
  names: readonly string[],
  environment: OrchestratorEnvironment,
): ReadonlyMap<string, string> {
  const taken = new Map<string, string>();
  for (const name of names) {
    const value = environment[name];
    if (typeof value === "string") {
      taken.set(name, value);
    }
    delete environment[name];
  }
  return taken;
}

/** The imported names still present in the orchestrator's environment: the spawner refuses while any is. */
export const importedPresent = (
  names: readonly string[],
  environment: OrchestratorEnvironment,
): readonly string[] => names.filter((n) => Object.hasOwn(environment, n));
