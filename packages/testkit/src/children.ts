/**
 * A job's children (SD-054; L7 §6.1): CI and participant processes run with an isolated HOME and an
 * explicit allowlist of variable names, under SD-176's spawn-environment contract, never with the
 * parent's environment or a scrubbed copy of it.
 * - Before any child starts, `openJobChildren` takes the job's named credentials out of the
 *   environment object it reads and hands them to the job's broker, keeping only their keyed
 *   fingerprints under a key made for the job. The broker returns its `PlacementCredentials`, whose
 *   `env` (proxy URLs and placeholders) is merged after the allowlist; a name in both refuses.
 * - Every value is checked before a child starts, and every argument at its start: one holding a held
 *   credential, or credential-shaped, refuses the child. A refusal names variables or argument
 *   positions, never values, and a record holds names only, so no credential reaches a child's
 *   environment, its arguments or a log.
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import {
  type Refusal,
  type RegisteredFingerprints,
  type Result,
  credentialFingerprint,
  err,
  findCredentials,
  matchFingerprint,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  PlacementCredentials,
  SpawnEnvironment,
  SpawnEnvironmentRecord,
} from "@heniochos/contracts/compute";
import type { RedactedCommand } from "./evidence.js";
import type { JobPlan } from "./jobs.js";

/** The job's custody of its credentials (T100 binds it to the custody and broker sidecar). */
export interface JobBroker {
  /** Takes the job's credentials, by name, and mints the children's placeholders and routes. */
  hold(credentials: ReadonlyMap<string, string>): Promise<PlacementCredentials>;
}
export interface JobChildrenDeps {
  /** What the job reads allowlisted values from (Node's `process.env` in a real job); the job's named credentials leave it. */
  readonly environment: Record<string, string | undefined>;
  /** The job's own directory, made for it: every child's HOME, with TMPDIR under it. Never the parent's HOME. */
  readonly home: string;
  readonly broker: JobBroker;
}
/** One child's end, and its command as evidence: names and an output digest, never a value. */
export interface JobChild {
  readonly exitCode: number | null;
  readonly signal: string | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly command: RedactedCommand;
}
export interface JobChildren {
  /** What every child's environment holds, by name. */
  readonly record: SpawnEnvironmentRecord;
  /** Starts one child by its executable's absolute path, with no shell, or refuses it. */
  start(executable: string, args: readonly string[]): Promise<JobChild | Refusal>;
}

const NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/u;
const OWN = new Set(["HOME", "TMPDIR"]);

/** The first variable whose value is a held credential, else the first credential-shaped one. */
function leaked(
  env: Readonly<Record<string, string>>,
  held: RegisteredFingerprints,
): Refusal | null {
  const names = Object.keys(env).sort();
  const secret = names.find((n) => matchFingerprint(env[n] as string, held) !== null);
  if (secret !== undefined) {
    return refusal("secret_in_environment", `${secret} holds a job credential`, [
      "environment",
      secret,
    ]);
  }
  const shaped = names.find((n) => findCredentials(env[n] as string).length > 0);
  return shaped === undefined
    ? null
    : refusal("credential_pattern_in_environment", `${shaped} holds a credential-shaped value`, [
        "environment",
        shaped,
      ]);
}

/** The allowlist from `plan.childEnvNames`, with the job's own HOME and TMPDIR, or a refusal. */
function allowlistOf(
  plan: JobPlan,
  deps: JobChildrenDeps,
): Result<Record<string, string>, Refusal> {
  const isOwnHome = typeof deps.home === "string" && deps.home.startsWith("/");
  if (!isOwnHome || deps.home === deps.environment.HOME) {
    return err(refusal("invalid_params", "a child's HOME is the job's own directory", ["home"]));
  }
  const allowlist: Record<string, string> = { HOME: deps.home, TMPDIR: join(deps.home, "tmp") };
  for (const name of plan.childEnvNames) {
    const at = ["plan", "childEnvNames", name];
    if (plan.credentials.includes(name)) {
      return err(refusal("secret_in_environment", `${name} is a job credential`, at));
    }
    if (!NAME.test(name) || OWN.has(name)) {
      return err(refusal("invalid_params", `${name} is not an allowlistable name`, at));
    }
    const value = deps.environment[name];
    if (typeof value === "string") {
      allowlist[name] = value;
    }
  }
  return ok(allowlist);
}

/** Merges SD-176's two parts, the allowlist first: a name in both refuses. */
function merged(environment: SpawnEnvironment): Result<Record<string, string>, Refusal> {
  const env = { ...environment.allowlist };
  for (const [name, value] of Object.entries(environment.credentials?.env ?? {})) {
    if (Object.hasOwn(env, name) || typeof value !== "string") {
      return err(
        refusal("env_name_conflict", `the allowlist and the broker both name ${name}`, [
          "environment",
          name,
        ]),
      );
    }
    env[name] = value;
  }
  return ok(env);
}

/** Takes the job's credentials to its broker and makes its children's environment, or refuses. */
export async function openJobChildren(
  plan: JobPlan,
  deps: JobChildrenDeps,
): Promise<JobChildren | Refusal> {
  const own = allowlistOf(plan, deps);
  if (!own.ok) {
    return own.error;
  }
  const allowlist = own.value;
  const key = randomBytes(32);
  const taken = new Map<string, string>();
  for (const name of plan.credentials) {
    const value = deps.environment[name];
    if (typeof value === "string") {
      taken.set(name, value);
    }
    delete deps.environment[name];
  }
  const fingerprints = [...taken.values()].flatMap((v) => {
    const f = credentialFingerprint(key, v);
    return f.ok ? [f.value] : [];
  });
  const held: RegisteredFingerprints = { key, fingerprints };
  const credentials = await deps.broker.hold(taken);
  taken.clear();
  const spawnEnvironment: SpawnEnvironment = { allowlist, credentials, exposures: [] };
  const built = merged(spawnEnvironment);
  if (!built.ok) {
    return built.error;
  }
  const env = built.value;
  const leak = leaked(env, held);
  if (leak) {
    return leak;
  }
  await mkdir(allowlist.TMPDIR as string, { recursive: true });
  const record: SpawnEnvironmentRecord = {
    placement: credentials.placement,
    names: Object.keys(allowlist).sort(),
    credentialNames: Object.keys(credentials.env).sort(),
    exposures: [],
  };
  const start = (executable: string, args: readonly string[]) =>
    startChild(executable, args, { env, home: deps.home, held, record }, () =>
      plan.credentials.filter((n) => Object.hasOwn(deps.environment, n)),
    );
  return { record, start };
}

/** Checks one child's arguments and the parent's environment, then runs it with piped streams. */
async function startChild(
  executable: string,
  args: readonly string[],
  ctx: {
    readonly env: Readonly<Record<string, string>>;
    readonly home: string;
    readonly held: RegisteredFingerprints;
    readonly record: SpawnEnvironmentRecord;
  },
  returned: () => readonly string[],
): Promise<JobChild | Refusal> {
  const back = returned();
  if (back.length > 0) {
    return refusal("secret_in_environment", `${back.join(", ")} came back to the job`, [
      "environment",
      ...back,
    ]);
  }
  const words = [executable, ...args];
  const at = words.findIndex(
    (w) => findCredentials(w).length > 0 || matchFingerprint(w, ctx.held) !== null,
  );
  if (at >= 0) {
    const where = at === 0 ? ["executable"] : ["args", at - 1];
    return refusal("credential_in_argv", "a credential never travels as an argument", where);
  }
  const child = spawn(executable, args, {
    env: ctx.env,
    cwd: ctx.home,
    stdio: ["ignore", "pipe", "pipe"],
    shell: false,
  });
  const out: Buffer[] = [];
  const err: Buffer[] = [];
  child.stdout.on("data", (b: Buffer) => out.push(b));
  child.stderr.on("data", (b: Buffer) => err.push(b));
  const [exitCode, signal] = await new Promise<[number | null, string | null]>((resolve) => {
    child.on("error", () => resolve([null, null]));
    child.on("close", (code, sig) => resolve([code, sig]));
  });
  const stdout = Buffer.concat(out).toString("utf8");
  const stderr = Buffer.concat(err).toString("utf8");
  const hash = createHash("sha256").update(stdout).update("\u0000").update(stderr);
  const command: RedactedCommand = {
    executable,
    args: [...args],
    envNames: [...ctx.record.names, ...ctx.record.credentialNames].sort(),
    cwdClass: "job-home",
    exitCode,
    outputDigest: `sha256:${hash.digest("hex")}`,
  };
  return { exitCode, signal, stdout, stderr, command };
}
