/**
 * The C0 `DeploymentSupervisor` (SD-017; REQ-PLAT-310, REQ-PLAT-323; L5 §3.2, §3.3 and §5.1). It
 * validates a local profile over injected role ports and starts the roles in order: custody, then the
 * store, then the engine. No later role starts while custody is not ready. Custody's calls and token
 * checks reach the engine only through the supervisor's gate, which fails closed when custody is lost:
 * there is no fallback to a plaintext server-secret file and no cached token validity, and a token
 * from another custody generation is stale. A lost role puts the deployment in `degraded`, which
 * `status` exposes with its reason while the profile's limits stay as admitted. `drain` stops
 * admission, drains the engine, and stops the roles in reverse order, custody last.
 */
import {
  type AmbientDeps,
  type Digest,
  type Instant,
  type Issue,
  type JsonValue,
  ambient,
  digest,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import { type DeploymentLayout, type HostFacts, type HostPort, defaultLayout } from "./layout.js";
import {
  type AdmittedLimits,
  DEPLOYMENT_ROLES,
  type DeploymentProfile,
  type DeploymentRefusal,
  type DeploymentRole,
  PART,
  type RoleBinding,
  invalid,
  profileChecker,
  refused,
} from "./profile.js";

/** A role port's judgement of its binding: the version that would run, or located issues. */
export type RoleCheck =
  | { readonly kind: "ok"; readonly version: string }
  | { readonly kind: "issues"; readonly issues: readonly Issue[] };
/** A role that did not become ready. */
export interface RoleUnavailable {
  readonly kind: "unavailable";
}
/** A started role. `onLost` registers the supervisor's listener for the role's loss. */
export interface RoleConnection {
  readonly kind: "ready";
  onLost(listener: () => void): void;
  stop(): Promise<void>;
}
/** A token custody minted, bound to the custody generation that minted it. */
export interface CustodyToken {
  readonly generation: number;
  readonly value: string;
}
/** A ready custody: its generation, its brokered calls and its token verification. */
export interface CustodyConnection extends RoleConnection {
  readonly generation: number;
  call(request: JsonValue): Promise<JsonValue>;
  verify(token: CustodyToken): Promise<boolean>;
}
export interface StoreConnection extends RoleConnection {
  readonly storeId: string;
}
/** What the engine's drain reached by its deadline. */
export interface EngineDrain {
  readonly completed: boolean;
  readonly suspended: number;
}
export interface EngineConnection extends RoleConnection {
  drain(deadline: Instant): Promise<EngineDrain>;
}
/** The custody paths of the layout, which only custody receives. */
export interface CustodyRoots {
  readonly keys: string;
  readonly keysDb: string;
  readonly custodyRoot: string;
}
/** The data paths of the layout, which only the store receives. */
export interface StoreRoots {
  readonly dataRoot: string;
  readonly ledger: string;
  readonly trust: string;
}
/** What the engine starts with: the admitted limits, the store's identity and the supervisor's gate. */
export interface EngineStart {
  readonly limits: AdmittedLimits;
  readonly storeId: string;
  readonly gate: DeploymentGate;
}
export interface CustodyPort {
  check(binding: RoleBinding): Promise<RoleCheck>;
  start(binding: RoleBinding, roots: CustodyRoots): Promise<CustodyConnection | RoleUnavailable>;
}
export interface StorePort {
  check(binding: RoleBinding): Promise<RoleCheck>;
  start(binding: RoleBinding, roots: StoreRoots): Promise<StoreConnection | RoleUnavailable>;
}
export interface EnginePort {
  check(binding: RoleBinding): Promise<RoleCheck>;
  start(binding: RoleBinding, input: EngineStart): Promise<EngineConnection | RoleUnavailable>;
}

/** A refusal the gate answers with. */
export interface GateRefusal {
  readonly kind: "refused";
  readonly code: string;
}
/** The engine's only path to admission and to custody. */
export interface DeploymentGate {
  /** Whether a new run may be admitted now: only while the deployment is ready. */
  admit(): { readonly kind: "admitted" } | GateRefusal;
  /** A brokered call through custody; refused `custody_unavailable` while custody is not ready. */
  call(
    request: JsonValue,
  ): Promise<{ readonly kind: "answered"; readonly answer: JsonValue } | GateRefusal>;
  /** A token check through custody, never from a cache; a token of another generation is `token_stale`. */
  verify(token: CustodyToken): Promise<{ readonly kind: "valid" } | GateRefusal>;
}

/** The structural report of a valid profile. It carries no path, listener credential or raw error. */
export interface DeploymentReport {
  readonly kind: "valid";
  readonly deployment: string;
  readonly topology: "local";
  readonly platform: string;
  readonly profileDigest: Digest;
  readonly roleVersions: Readonly<Record<DeploymentRole, string>>;
  readonly limits: AdmittedLimits;
}
export interface DeploymentHandle {
  readonly kind: "started";
  readonly report: DeploymentReport;
  readonly gate: DeploymentGate;
}
export interface DrainReport {
  readonly kind: "drained";
  /** False when the engine did not drain by the deadline or could not drain: the stop was forced. */
  readonly completed: boolean;
  readonly suspended: number;
  /** The roles stopped, in the order they were stopped. */
  readonly stopped: readonly DeploymentRole[];
}
export type DeploymentState =
  "idle" | "starting" | "ready" | "degraded" | "draining" | "stopped" | "refused";
export type RoleState = "stopped" | "ready" | "lost";
export interface DeploymentHealth {
  readonly state: DeploymentState;
  /** Why the deployment is degraded or was refused, as a code. */
  readonly reason?: string;
  /** When the current state was entered; absent while idle, so construction reads no clock. */
  readonly since?: Instant;
  readonly roles: Readonly<Record<DeploymentRole, RoleState>>;
  /** The admitted limits, unchanged by any later state. */
  readonly limits?: AdmittedLimits;
  readonly custodyGeneration?: number;
}
export interface DeploymentSupervisor {
  validate(profile: DeploymentProfile): Promise<DeploymentReport | DeploymentRefusal>;
  start(profile: DeploymentProfile): Promise<DeploymentHandle | DeploymentRefusal>;
  /** From `degraded`: restarts each lost role in start order, custody first. */
  recover(): Promise<DeploymentHealth | DeploymentRefusal>;
  drain(deadline: Instant): Promise<DrainReport | DeploymentRefusal>;
  status(): DeploymentHealth;
}

export interface DeploymentConfig {
  /** The deployment's identifier, which its reports carry. */
  readonly deployment: string;
}
export interface DeploymentDeps extends AmbientDeps {
  readonly host: HostPort;
  readonly custody: CustodyPort;
  readonly store: StorePort;
  readonly engine: EnginePort;
}

const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["deployment"],
  properties: {
    deployment: { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$" },
  },
} as const;

/** A profile that passed every check, with what starting it needs. */
interface Admitted {
  readonly report: DeploymentReport;
  readonly bindings: Readonly<Record<DeploymentRole, RoleBinding>>;
  readonly layout: DeploymentLayout;
}
interface Connections {
  custody?: CustodyConnection;
  store?: StoreConnection;
  engine?: EngineConnection;
}

const unavailable = (role: DeploymentRole): string => `${role}_unavailable`;
/** `work`'s value, or null when it throws or rejects: a port's failure is answered, never propagated. */
async function settled<T>(work: () => Promise<T>): Promise<T | null> {
  try {
    return await work();
  } catch {
    // The caller turns null into a typed refusal or issue; the port's error may hold a private path.
    return null;
  }
}
const prefixed = (role: DeploymentRole, issues: readonly Issue[]): Issue[] =>
  issues.map((i) => ({ ...i, path: ["roles", role, ...i.path] }));

/** Makes the supervisor. Construction checks the configuration and the four seams, and calls no port. */
export function createDeploymentSupervisor(
  config: DeploymentConfig,
  deps: DeploymentDeps,
): DeploymentSupervisor {
  const { deployment } = validateConfig<DeploymentConfig>(PART, CONFIG_SCHEMA, config);
  requireSeams(PART, deps, ["host", "custody", "store", "engine"]);
  const { clock } = ambient(deps);
  const ports = { custody: deps.custody, store: deps.store, engine: deps.engine };
  const checkProfile = profileChecker();
  const roles: Record<DeploymentRole, RoleState> = {
    custody: "stopped",
    store: "stopped",
    engine: "stopped",
  };
  const live: Connections = {};
  let state: DeploymentState = "idle";
  let reason: string | undefined;
  let since: Instant | undefined;
  let admitted: Admitted | undefined;
  // `start`, `recover` and `drain` run one at a time, so no two of them interleave their awaits.
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const next = queue.then(work, work);
    // The queue only orders the work; each caller still receives its own result or rejection.
    queue = next.catch(() => undefined);
    return next;
  };

  const enter = (next: DeploymentState, why?: string): void => {
    state = next;
    reason = why;
    since = new Date(clock.now()).toISOString();
  };
  const lose = (role: DeploymentRole, connection: RoleConnection): void => {
    // A listener of a connection already replaced or stopped has nothing left to report.
    if (live[role] !== connection) {
      return;
    }
    roles[role] = "lost";
    if (state === "ready") {
      enter("degraded", unavailable(role));
    }
  };
  const custodyReady = (): CustodyConnection | undefined =>
    roles.custody === "ready" ? live.custody : undefined;
  /** Enters `ready`, or `degraded` naming the first lost role. */
  const settle = (): void => {
    const lost = DEPLOYMENT_ROLES.find((role) => roles[role] === "lost");
    enter(lost ? "degraded" : "ready", lost ? unavailable(lost) : undefined);
  };

  const gate: DeploymentGate = {
    admit: () => {
      if (state === "ready") {
        return { kind: "admitted" };
      }
      const code = state === "degraded" || state === "draining" ? (reason ?? state) : "not_ready";
      return { kind: "refused", code };
    },
    call: async (request) => {
      const custody = custodyReady();
      if (!custody) {
        return { kind: "refused", code: "custody_unavailable" };
      }
      try {
        return { kind: "answered", answer: await custody.call(request) };
      } catch {
        // A failed call is custody's loss: the gate fails closed and never retries elsewhere.
        lose("custody", custody);
        return { kind: "refused", code: "custody_unavailable" };
      }
    },
    verify: async (token) => {
      const custody = custodyReady();
      if (!custody) {
        return { kind: "refused", code: "custody_unavailable" };
      }
      if (token.generation !== custody.generation) {
        return { kind: "refused", code: "token_stale" };
      }
      try {
        return (await custody.verify(token))
          ? { kind: "valid" }
          : { kind: "refused", code: "token_invalid" };
      } catch {
        // As for a call: custody's loss, answered closed.
        lose("custody", custody);
        return { kind: "refused", code: "custody_unavailable" };
      }
    },
  };

  /** Starts `role` from the admitted profile; null once it is ready, else the refusal code. */
  const launch = async (role: DeploymentRole): Promise<string | null> => {
    // Only `start` and `recover` launch, and both do it after a profile was admitted.
    const a = admitted as Admitted;
    // Custody precedes the store and the engine, and the store precedes the engine.
    const before = DEPLOYMENT_ROLES.slice(0, DEPLOYMENT_ROLES.indexOf(role));
    const notReady = before.find((r) => roles[r] !== "ready");
    if (notReady) {
      return unavailable(notReady);
    }
    const { layout } = a;
    const binding = a.bindings[role];
    // Each role receives only its own paths: custody its key roots, the store its data roots.
    const custodyRoots = {
      keys: layout.keys,
      keysDb: layout.keysDb,
      custodyRoot: layout.custodyRoot,
    };
    const storeRoots = { dataRoot: layout.dataRoot, ledger: layout.ledger, trust: layout.trust };
    const begin: () => Promise<RoleConnection | RoleUnavailable> = {
      custody: () => ports.custody.start(binding, custodyRoots),
      store: () => ports.store.start(binding, storeRoots),
      engine: () =>
        ports.engine.start(binding, {
          limits: a.report.limits,
          storeId: live.store?.storeId ?? "",
          gate,
        }),
    }[role];
    // A start that fails is a role that did not become ready.
    const started = await settled(begin);
    if (started?.kind !== "ready") {
      return unavailable(role);
    }
    Object.assign(live, { [role]: started });
    roles[role] = "ready";
    started.onLost(() => lose(role, started));
    return null;
  };
  /** Stops every started role, engine first and custody last, and lists them in that order. */
  const stopAll = async (): Promise<DeploymentRole[]> => {
    const stopped: DeploymentRole[] = [];
    for (const role of [...DEPLOYMENT_ROLES].reverse()) {
      const connection = live[role];
      if (connection) {
        delete live[role];
        // A role that fails to stop is stopped as far as the supervisor can take it.
        await settled(() => connection.stop());
        stopped.push(role);
      }
      roles[role] = "stopped";
    }
    return stopped;
  };

  const inspect = async (profile: unknown): Promise<Admitted | DeploymentRefusal> => {
    const checked = checkProfile(profile);
    if (!("profile" in checked)) {
      return checked;
    }
    const p = checked.profile;
    const issues: Issue[] = [];
    let host: HostFacts;
    try {
      host = deps.host.facts();
    } catch {
      // The host port's failure is reported as an issue; its error may hold a private path.
      return invalid([{ code: "host_unavailable", path: ["host"], message: "no host facts" }]);
    }
    const layout = defaultLayout(host);
    if (!layout.ok) {
      issues.push({
        code: layout.error.code,
        path: layout.error.path ?? [],
        message: layout.error.reason,
      });
    } else if (host.platform !== p.target.platform) {
      issues.push({
        code: "target_mismatch",
        path: ["target", "platform"],
        message: "the host runs another platform",
      });
    }
    // profileChecker refused a missing role, so every binding is present.
    const bindings = p.roles as Record<DeploymentRole, RoleBinding>;
    const versions: Partial<Record<DeploymentRole, string>> = {};
    for (const role of DEPLOYMENT_ROLES) {
      // A check that fails is reported as the role's issue below.
      const judged = await settled(() => ports[role].check(bindings[role]));
      if (judged?.kind === "ok") {
        versions[role] = judged.version;
      } else {
        const fallback = [
          { code: "role_check_failed", path: [], message: "the role's port did not answer" },
        ];
        issues.push(...prefixed(role, judged?.issues ?? fallback));
      }
    }
    if (issues.length || !layout.ok) {
      return invalid(issues);
    }

    // profileChecker refused an unset C0 limit, so both are numbers here.
    const limits = {
      activeRuns: p.limits.activeRuns as number,
      gcBatch: p.limits.gcBatch as number,
    };
    const report: DeploymentReport = {
      kind: "valid",
      deployment,
      topology: "local",
      platform: p.target.platform,
      profileDigest: unwrap(digest(p), PART),
      roleVersions: versions as Record<DeploymentRole, string>,
      limits: Object.freeze(limits),
    };
    return { report, bindings, layout: layout.value };
  };
  const refuseStart = async (code: string): Promise<DeploymentRefusal> => {
    await stopAll();
    enter("refused", code);
    return refused(code, "a required role did not become ready, so no later role started");
  };

  const supervisor: DeploymentSupervisor = {
    validate: async (profile) => {
      const result = await inspect(profile);
      return "report" in result ? result.report : result;
    },
    start: (profile) =>
      serial(async () => {
        if (state !== "idle" && state !== "refused" && state !== "stopped") {
          return refused("already_started", "the deployment is already started");
        }
        enter("starting");
        const result = await inspect(profile);
        if (!("report" in result)) {
          enter("refused", result.code);
          return result;
        }
        admitted = result;
        for (const role of DEPLOYMENT_ROLES) {
          const failure = await launch(role);
          if (failure) {
            return refuseStart(failure);
          }
        }
        settle();
        return { kind: "started", report: result.report, gate };
      }),
    recover: () =>
      serial(async () => {
        if (state !== "degraded") {
          return refused("not_degraded", "only a degraded deployment recovers");
        }
        for (const role of DEPLOYMENT_ROLES.filter((r) => roles[r] === "lost")) {
          const old = live[role];
          delete live[role];
          // A lost role's old connection is stopped as far as it can be before its restart.
          await settled(async () => old?.stop());
          const failure = await launch(role);
          if (failure) {
            roles[role] = "lost";
            enter("degraded", failure);
            return refused(failure, "a lost role did not become ready again");
          }
        }
        settle();
        return supervisor.status();
      }),
    drain: (deadline) =>
      serial(async () => {
        if (state !== "ready" && state !== "degraded") {
          return refused("not_started", "only a started deployment drains");
        }
        enter("draining");
        const engine = roles.engine === "ready" ? live.engine : undefined;
        // A drain that throws is a forced stop, never reported as a clean one.
        const drained = engine ? await settled(() => engine.drain(deadline)) : null;
        const stopped = await stopAll();
        enter("stopped");
        return {
          kind: "drained",
          completed: drained?.completed ?? false,
          suspended: drained?.suspended ?? 0,
          stopped,
        };
      }),
    status: () => ({
      state,
      ...(reason === undefined ? {} : { reason }),
      ...(since === undefined ? {} : { since }),
      roles: { ...roles },
      ...(admitted ? { limits: admitted.report.limits } : {}),
      ...(live.custody ? { custodyGeneration: live.custody.generation } : {}),
    }),
  };
  return supervisor;
}
