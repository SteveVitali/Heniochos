/**
 * The round-1 `LiveCoreComposition` (spec §3.2; SD-164's assembly half; REQ-DX-110; D-T85-3; D-T61-4;
 * ADR-299). It assembles six of §3.2's seven fields from the parts' public exports, each bound to its
 * kind; the seventh, `eval`, is T94i's:
 * - `engine`: kernel's in-process `createEngine`, started by the supervisor's engine role, whose four
 *   seams the composition binds at that start from `deps.runs`, the store, custody and the gate (T94h);
 * - `model`: `model`'s client over model-aisdk's backend, of the `anthropic-messages` dialect, on a
 *   brokered credential handle;
 * - `sandbox`: the sandbox core per run over the macOS backend (`sandbox.macos-seatbelt`) at C0;
 * - `store`: the scope's one SQLite store, under `createLedger`;
 * - `keystore`: the keystore port with `custody: "sidecar"` over the custody child;
 * - `egress`: the broker client over the same child (deny by default, the model-provider preset);
 * - `eval`: `evals`' local-task runner over the engine and the store, each trial scored in its own
 *   scoring run, its verifier admitted in a placement of its own (T94i; `eval-path.ts`); an eval
 *   bound at construction is mapped at the engine role's start, before its start-up sweep (FIX.18;
 *   ADR-433).
 * It starts through T85's supervisor, custody, then the store, then the engine, after taking the
 * imported secrets from the orchestrator's environment, and admits no engine while custody is not
 * ready. Construction checks the configuration and the seams and calls no port, reads no file, clock
 * or environment, and starts no process. Each run seam a later insert binds stays a typed input.
 */
import {
  type AmbientDeps,
  type Instant,
  type Refusal,
  RefusedError,
  type Result,
  type StoreScope,
  err,
  ok,
  refusal,
  requireSeams,
  validateConfig,
} from "@heniochos/contracts";
import { SECRET_LIMITS, SECRET_NAME_PATTERN } from "@heniochos/contracts/compute";
import {
  type DeploymentGate,
  type DeploymentHandle,
  type DeploymentHealth,
  type DeploymentProfile,
  type DeploymentRefusal,
  type DrainReport,
  createDeploymentSupervisor,
  defaultLayout,
} from "@heniochos/deployment";
import {
  type BrokerClientDeps,
  type BrokerStart,
  type EgressBrokerHandle,
  connectBroker,
} from "@heniochos/egress";
import type { CustodyKeystore } from "@heniochos/keystore";
import { uuidv7 } from "@heniochos/ledger";
import type { EraseCoordinator, Governance } from "@heniochos/ledger";
import { takeImportedSecrets } from "@heniochos/sandbox/macos";
import type { LocalTaskReport } from "@heniochos/evals";
import { type LiveRuns, startEnginePlane } from "./composed-engine.js";
import type { ExportDestination } from "./engine-content.js";
import type { RestoreSources } from "./engine-governance.js";
import { type EvalRequest, evalPath } from "./eval-path.js";
import { type CompositionHost, compositionRoots } from "./host.js";
import { bindLeaseChannel } from "./lease-frames.js";
import { type ModelRoute, type ModelRouteRequest, buildModelRoute } from "./model-route.js";
import {
  type LiveEngine,
  type LiveStore,
  type RoleSlots,
  custodyPort,
  enginePort,
  storePort,
} from "./roles.js";
import { type RunSandbox, type RunSandboxRequest, buildRunSandbox } from "./run-sandbox.js";

const PART = "sdk";

/** The composition's configuration, as I-JSON. */
export interface LiveCoreConfig {
  /** The deployment's identifier, which the supervisor's reports carry. */
  readonly deployment: string;
  /** The scope's store: the one SQLite store, and the engine, serve it. */
  readonly scope: StoreScope;
  /** The orchestrator's variables imported as secrets at start-up, held in custody as `env-import`. */
  readonly importedSecrets?: readonly string[];
}
export interface LiveCoreDeps extends AmbientDeps {
  /** The host port: `createCompositionHost()` in production, injected readers in a test. */
  readonly host: CompositionHost;
  /** The caller's transport; the model route confines it to the broker's route base. */
  readonly fetch: typeof fetch;
  /** The engine's run inputs (ADR-311): the host's identity and authority configuration, the shipped definitions and each run's inputs. */
  readonly runs: LiveRuns;
  /**
   * The export configuration (T94l; ADR-324; REQ-POS-215): each destination `content/export` may name,
   * with its delivery adapter. None by default, so every export is refused `export_unconfigured`; a
   * repeated or malformed id is refused at the engine role's start.
   */
  readonly exports?: readonly ExportDestination[];
  /**
   * A restored store's restore sources (T94m.3; ADR-334; D-T84-5): the keystore backup custody's restore
   * reads, and the host's answers for the source installation's fence and the source store's latest
   * system stream. Governance binds its restore ports from them only when the started store is a
   * restored one in recovery hold. None by default; at C0 every recovery hold is refused before any
   * restore, since no principal session carries `data.policy`.
   */
  readonly restore?: RestoreSources;
  /**
   * The eval bound at construction (FIX.18; ADR-433): its mapping is resolved at the engine role's
   * start, after the store's and before the start-up sweep, so the sweep resumes a subject of its
   * version killed with an earlier engine on its case's inputs, and a later `eval` call of its
   * version runs it once the sweep has ended. A mapping that cannot be resolved starts no engine.
   * None by default.
   */
  readonly eval?: EvalRequest;
}
/** §3.2's seven fields, each bound to its kind, and the supervisor's calls. */
export interface LiveCoreComposition {
  /** The in-process engine of the started engine role, and the store scope it serves. */
  engine(): Result<LiveEngine, Refusal>;
  /** A run's model client on its placement's brokered handle. */
  model(request: ModelRouteRequest): Result<ModelRoute, Refusal>;
  /** A run's sandbox core over the macOS backend, from the admission request's members. */
  sandbox(request: RunSandboxRequest): Result<RunSandbox, Refusal>;
  /** The scope's started SQLite store and its ledger. */
  store(): Result<LiveStore, Refusal>;
  /** The keystore port over the custody child of the current start. */
  keystore(): Result<CustodyKeystore, Refusal>;
  /** Connects a run's broker client over the same custody child. */
  egress(start: BrokerStart, deps: BrokerClientDeps): Promise<Result<EgressBrokerHandle, Refusal>>;
  /** Runs one eval over the engine and the store: each trial's subject started, ended and scored in its own scoring run (T94i). */
  eval(request: EvalRequest): Promise<Result<LocalTaskReport, Refusal>>;
  /** The started store's governance module, bound with the engine (T94l; ADR-325); refused before then. */
  governance(): Result<Governance, Refusal>;
  /** The started store's erase coordinator over that module (T94l; ADR-325); refused before then. */
  erasure(): Result<EraseCoordinator, Refusal>;
  /** Takes the imported secrets, then starts custody, the store and the engine through the supervisor. */
  start(profile: DeploymentProfile): Promise<DeploymentHandle | DeploymentRefusal>;
  /** The composition's one run-admission check: the supervisor gate's `admit`. */
  admit(): ReturnType<DeploymentGate["admit"]>;
  recover(): Promise<DeploymentHealth | DeploymentRefusal>;
  drain(deadline: Instant): Promise<DrainReport | DeploymentRefusal>;
  status(): DeploymentHealth;
}

const ID = "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$";
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["deployment", "scope"],
  properties: {
    deployment: { type: "string", pattern: ID },
    scope: {
      type: "object",
      additionalProperties: false,
      required: ["deployment", "tenant", "store", "storeEpoch"],
      properties: {
        deployment: { type: "string", pattern: ID },
        tenant: { type: "string", pattern: ID },
        store: { type: "string", pattern: ID },
        storeEpoch: { type: "integer", minimum: 0 },
      },
    },
    importedSecrets: {
      type: "array",
      uniqueItems: true,
      maxItems: SECRET_LIMITS.bindings,
      items: { type: "string", pattern: SECRET_NAME_PATTERN },
    },
  },
} as const;
const RUN_INPUTS = ["identity", "authority", "definitions", "run"] as const;
const unavailable = (role: string) =>
  err(refusal(`${role}_unavailable`, `the ${role} role is not ready`, [role]));

/** Assembles the composition. It calls no port and reads nothing until `start`. */
export function createLiveCoreComposition(
  config: LiveCoreConfig,
  deps: LiveCoreDeps,
): LiveCoreComposition {
  const c = validateConfig<LiveCoreConfig>(PART, CONFIG_SCHEMA, config);
  requireSeams(PART, deps, ["host", "fetch", "runs"]);
  for (const input of RUN_INPUTS) {
    const given = (deps.runs as unknown as Readonly<Record<string, unknown>>)[input];
    if ((typeof given !== "object" && typeof given !== "function") || given === null) {
      throw new RefusedError(
        PART,
        refusal("seam_missing", `the engine's ${input} input is required`, ["deps", "runs", input]),
      );
    }
  }
  const { host } = deps;
  const ambient: AmbientDeps = {
    ...(deps.clock ? { clock: deps.clock } : {}),
    ...(deps.ids ? { ids: deps.ids } : {}),
  };
  const imported = c.importedSecrets ?? [];
  const slots: RoleSlots = {};
  // The composition itself, which the engine's runs reach through its fields once started.
  const self: { value?: LiveCoreComposition } = {};
  // The eval path (T94i): its runner's subjects start through the engine, which asks it for their inputs.
  const evals = evalPath({
    fields: () => self.value as LiveCoreComposition,
    custody: () => custodyOf(),
    host,
    runs: deps.runs,
    // A scoring run's id is a UUIDv7 its creator mints, as the engine mints a run's, on the composition's clock.
    ids: (
      (minted) => () =>
        minted.next()
    )(uuidv7(deps.clock ? { clock: deps.clock } : {})),
    ...(deps.eval ? { bound: deps.eval } : {}),
    swept: () => swept,
  });
  // The current engine start's sweep, which a later call of the bound eval waits for (FIX.18).
  let swept: Promise<void> = Promise.resolve();
  // The values taken at start-up, handed to the first custody start only and then dropped.
  let pending: ReadonlyMap<string, string> = new Map();
  const take = () => {
    const values = pending;
    pending = new Map();
    return values;
  };
  const supervisor = createDeploymentSupervisor(
    { deployment: c.deployment },
    {
      ...ambient,
      host,
      custody: custodyPort(slots, take, ambient),
      // The ledger seals through the current custody start's port, so a restarted child is reached;
      // a lost child's port refuses `custody_unavailable` itself.
      store: storePort(slots, c.scope, (scope) => slots.custody?.scoped(scope), ambient),
      // The engine's seams are bound at its role's start, over the started store and custody and the gate.
      engine: enginePort(slots, c.scope, async (start) => {
        if (!slots.store || !slots.custody) {
          return unavailable("store");
        }
        // The bound eval's mapping first, so the sweep the plane begins finds it (FIX.18; ADR-433).
        const mapped = await evals.bind(slots.store);
        if (!mapped.ok) {
          return mapped;
        }
        const plane = await startEnginePlane({
          start,
          live: slots.store,
          custody: slots.custody,
          runs: deps.runs,
          host,
          fields: () => self.value as LiveCoreComposition,
          ambient,
          evals: evals.ask,
          ...(deps.exports ? { exports: deps.exports } : {}),
          ...(deps.restore ? { restore: deps.restore } : {}),
        });
        if (plane.ok) {
          swept = plane.value.swept;
        }
        return plane;
      }),
    },
  );
  let gate: DeploymentGate | undefined;
  // Starts run one at a time, so a second start's take never replaces the values the first took.
  let starts: Promise<unknown> = Promise.resolve();
  const begin = async (profile: DeploymentProfile) => {
    // An invalid profile is refused by the supervisor as it is, before anything is taken or made.
    if ((await supervisor.validate(profile)).kind !== "valid") {
      return supervisor.start(profile);
    }
    const facts = host.facts();
    const layout = defaultLayout(facts);
    const made = layout.ok ? host.prepare(layout.value) : null;
    if (made && !made.ok) {
      return {
        ...refusal("profile_invalid", "the installation's directories could not be made"),
        issues: [
          { code: made.error.code, path: made.error.path ?? [], message: made.error.reason },
        ],
      };
    }
    // Before anything is spawned: the values leave the environment for custody's first start.
    pending = takeImportedSecrets(imported, host.environment());
    const started = await supervisor.start(profile);
    pending = new Map();
    if (started.kind === "started") {
      gate = started.gate;
    }
    return started;
  };
  const custodyOf = () =>
    supervisor.status().roles.custody === "ready" ? slots.custody : undefined;
  const ready = <T>(role: "store" | "engine", value: T | undefined): Result<T, Refusal> =>
    value !== undefined && supervisor.status().roles[role] === "ready"
      ? ok(value)
      : unavailable(role);
  /** A member the started engine bound over the started store: none exists before both roles start. */
  const bound = <K extends "governance" | "erasure">(k: K) => {
    const store = ready("store", slots.store);
    const data = store.ok ? ready("engine", slots.data) : store;
    return data.ok ? ok(data.value[k]) : data;
  };

  self.value = Object.freeze({
    engine: () => ready("engine", slots.engine),
    store: () => ready("store", slots.store),
    keystore: () => {
      const current = custodyOf();
      return current ? ok(current.keystore) : unavailable("custody");
    },
    egress: async (start: BrokerStart, clientDeps: BrokerClientDeps) => {
      const current = custodyOf();
      if (!current) {
        return unavailable("custody");
      }
      const broker = await connectBroker(current.sidecar.channel, start, clientDeps);
      if (broker.ok) {
        bindLeaseChannel(broker.value.endpoint, current.sidecar.channel);
      }
      return broker;
    },
    model: (request: ModelRouteRequest) => buildModelRoute(deps.fetch, request, ambient),
    eval: (request: EvalRequest) => evals.run(request),
    governance: () => bound("governance"),
    erasure: () => bound("erasure"),
    sandbox: (request: RunSandboxRequest) => {
      const facts = host.facts();
      const layout = defaultLayout(facts);
      if (!layout.ok) {
        return err(layout.error);
      }
      try {
        return ok(
          buildRunSandbox(host, compositionRoots(layout.value, facts.home), imported, request),
        );
      } catch (e) {
        if (e instanceof RefusedError) {
          return err(e.refusal);
        }
        throw e;
      }
    },
    start: (profile: DeploymentProfile) => {
      const next = starts.then(() => begin(profile));
      // The chain only orders the starts; each caller still receives its own result or rejection.
      starts = next.catch(() => undefined);
      return next;
    },
    admit: () => gate?.admit() ?? { kind: "refused", code: "not_ready" },
    recover: () => supervisor.recover(),
    drain: (deadline: Instant) => supervisor.drain(deadline),
    status: () => supervisor.status(),
  });
  return self.value;
}
