/**
 * `createReferenceEngine` (SD-166; REQ-DX-300; U2 §3.1; OQ-21 A over SD-200). The reference agent
 * builds `sdk`'s round-1 `LiveCoreComposition` from `sdk`'s public exports only, and every later surface
 * uses only the started engine and the schema-defined client over it. In order:
 * 1. It checks the configuration and the bindings, then the host against the target manifest (the
 *    preflight, T95c; ADR-373), constructing nothing on a refusal.
 * 2. It binds the configured envelope and price digests into both shipped definitions (FIX.24;
 *    ADR-461), and compiles each through `compileDefinition`, with `production: true` and the
 *    host's implementation digests, so a definition that sets a research-only knob, such as the
 *    compaction's `stateCarrier: "off"`, is refused with compose's code (D-T76-3). The compiled plans'
 *    published component lists build the command tree.
 * 3. It reads the host's operator and user policy files, at the paths the installation's layout gives,
 *    through `readPolicyFiles` with the `documents-yaml` parser, and hands their `policy@1` data to the
 *    composition's authority configuration, which each run's `createAuthority` takes. It reads no file
 *    itself. A malformed file is refused with the reader's code, at a path naming its layer.
 * 4. It constructs the composition and starts it through the deployment supervisor (custody, then the
 *    store, then the engine), and answers the started engine. A started composition whose engine is
 *    not ready is drained at once, so no child is left running behind a refusal. The composition's one
 *    export destination is the `presentation@1` buffer, which only the headless gate reads (T96c).
 * Every refusal is a typed value with its part's own code; nothing is thrown for a refusal.
 */
import {
  type ComposedRunSeams,
  type HostPolicies,
  type LiveCoreComposition,
  type LiveCoreDeps,
  type LiveRunInputs,
  type LiveRuns,
  type PublishedDefinition,
  type authority,
  budget,
  compileDefinition,
  compositionRoots,
  contracts,
  contractsEngine,
  contractsModel,
  type contractsRun,
  createLiveCoreComposition,
  deployment,
  documentsYaml,
  model,
  readPolicyFiles,
  referenceCodingDefinition,
  referenceConversationDefinition,
} from "@heniochos/sdk";
import { VIEW_FLOWS, registerFlows } from "./call-map.js";
import {
  type CommandNode,
  type DefinitionEntry,
  commandTree,
  definitionEntry,
} from "./commands.js";
import type { EngineHealth, FlowHost } from "./flows.js";
import { type Onboarding, createOnboarding } from "./onboarding.js";
import { preflight } from "./preflight.js";
import { type Presentation, createPresentation } from "./presentation.js";

const PART = "reference-agent";

/** The reference agent's configuration, as I-JSON. It carries references only, never a secret value. */
export interface ReferenceConfig {
  /** The deployment's identifier, which the supervisor's reports carry. */
  readonly deployment: string;
  /** The scope's store, which the engine serves. */
  readonly scope: contracts.StoreScope;
  /** The deployment profile the supervisor starts; at C0 the local profile. */
  readonly profile: deployment.DeploymentProfile;
  /** The model the shipped definitions bind, by reference. */
  readonly model: { readonly endpoint: string; readonly model: string };
  /** The orchestrator's variables imported as secrets at start-up, by name. */
  readonly importedSecrets?: readonly string[];
  /**
   * The operator layer's settings, handed to each run's authority (FIX.9; ADR-401): `workspaceInclude`
   * names the excluded host paths a workspace's `local` entries may copy in, each absolute and resolved.
   * None, or no member, states none; nothing is read from the environment and nothing is defaulted.
   * `designation` is the operator `productionIdentity` binds the host's identity to (FIX.11; ADR-403);
   * it is never handed to authority.
   */
  readonly operator?: {
    readonly workspaceInclude?: readonly string[];
    readonly designation?: string;
  };
  /**
   * The inputs `productionRun` builds each run's request and seams from (FIX.11a; ADR-404): the
   * kernel limits, the run's one workspace root (absolute and resolved), the admission mode and
   * approval channel, the model's capability records and the tariff. No member is defaulted, and an
   * operator include is refused with the mode `unattended` (REQ-SEC-518).
   *
   * The optional controls (FIX.24; ADR-461) reach every run; one left out changes nothing:
   * - `reasoning` is what each model request asks, as estimated and as sent. A mode other than `off`
   *   still ends a run that replays a reasoning block (D-T101e-4).
   * - `maxRequestBytes` bounds each rendered request body: a larger one, or one of a form whose size
   *   cannot be read, is refused `bounds_exceeded` before it is sent.
   * - `prices` is the table each completed call is priced from; its digest and the digest of
   *   `capabilities` are recorded beside both shipped definitions' plans. A changed table, or changed
   *   capabilities beside one, changes the definitions, so an open run is refused
   *   `definition_unavailable` at its resume.
   * - `envelope` overrides the profile `default@1` in both shipped definitions, so each run is held
   *   to it and its header records it. A changed envelope changes the definitions, so an open run is
   *   refused `definition_unavailable` at its resume.
   *
   * The last two are bound by `createReferenceEngine`, which refuses them beside a host's own
   * `definitions`.
   */
  readonly runs?: {
    readonly limits: LiveRunInputs["request"]["limits"];
    readonly workspace: string;
    readonly admission: Pick<authority.AdmissionFacts, "mode" | "channel">;
    readonly capabilities: NonNullable<ComposedRunSeams["model"]["capabilities"]>;
    readonly tariff: NonNullable<ReturnType<NonNullable<ComposedRunSeams["tariff"]>>>;
    readonly reasoning?: NonNullable<contractsModel.ModelRequest["reasoning"]>;
    readonly maxRequestBytes?: number;
    readonly prices?: contractsModel.PriceTable;
    readonly envelope?: contractsRun.ExecutionEnvelopeOverrides;
  };
}
type Runs = NonNullable<ReferenceConfig["runs"]>;
/** The public factories and existing parts the reference agent composes (U2's `PublicBindings`). */
export interface ReferenceBindings extends contracts.AmbientDeps {
  /** The host port: `createCompositionHost()` in production, injected readers in a test. */
  readonly host: LiveCoreDeps["host"];
  /** The transport the composition's model routes confine to the broker's route base. */
  readonly fetch: typeof fetch;
  /** The host's local identity (`authority`'s `bootstrapLocalIdentity`). */
  readonly identity: authority.LocalIdentity;
  /** Each run's inputs that no published data carries: its limits, placement, admission and seams. */
  readonly run: LiveRuns["run"];
  /** The policy files' YAML parse seam; default `documents-yaml`'s parser at its defaults. */
  readonly yaml?: documentsYaml.BoundedYamlParser;
  /** The shipped definitions by tag; default the coding definition and the conversation definition. */
  readonly definitions?: Readonly<Record<string, PublishedDefinition>>;
  /** The composition's constructor; default `sdk`'s `createLiveCoreComposition`. */
  readonly createComposition?: typeof createLiveCoreComposition;
}
/** One client of the started engine: the schema-defined client over one credential's binding. */
export interface ReferenceConnection {
  readonly client: contractsEngine.EngineClient;
  /** A subscription's frames, in order, as the engine delivers them to this client (T96a). */
  frames(subscription: string): AsyncIterable<contractsEngine.EngineFrame>;
  /** Closes the client: its credential is dropped and refused from then on. */
  close(): void;
}
/**
 * The started reference engine: the one `Engine`, its command tree with the registered flows, the
 * shipped definitions, and the composition's governance calls, which C0 serves no engine method for.
 */
export interface ReferenceEngine extends contractsEngine.Engine, FlowHost {
  readonly scope: contracts.StoreScope;
  readonly commands: CommandNode;
  readonly definitions: readonly DefinitionEntry[];
  /** Binds `credential`, or the owner's new auth session, and answers the schema-defined client over it. */
  open(credential?: unknown): contracts.Result<ReferenceConnection, contracts.Refusal>;
  /** Drains the composition by `deadline`: the engine, then the store, then custody. */
  close(deadline: contracts.Instant): ReturnType<LiveCoreComposition["drain"]>;
  /** Starts a run of a `start` leaf, verified or explicitly unverified (T95b; ADR-372). */
  readonly onboard: Onboarding["onboard"];
  /** The composition's `status()` and the store's recovery hold, read now (T95b; ADR-372). */
  health(): EngineHealth;
  /** The `presentation@1` destination the composition exports to, and its buffer (T96c; ADR-378). */
  readonly presentation: Presentation;
  /** Settles once the engine's start-up sweep has ended, however it ended; never rejects (ADR-464). */
  readonly swept: Promise<void>;
}

const ID = "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$";
const COUNT = { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER } as const;
const POSITIVE = { ...COUNT, minimum: 1 } as const;
const FLAG = { type: "boolean" } as const;
const LABEL = { type: "string", minLength: 1, maxLength: 256, pattern: "^\\S+$" } as const;
const DIGEST = { type: "string", pattern: "^sha256:[0-9a-f]{64}$" } as const;
const INSTANT = {
  type: "string",
  pattern:
    "^[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](?:\\.[0-9]{1,9})?Z$",
} as const;
/** An object of `properties` and nothing else, those named in `required` always present. */
const closed = <P extends object>(properties: P, required: readonly (keyof P & string)[] = []) =>
  ({ type: "object", additionalProperties: false, required, properties }) as const;
const DECIMAL = closed(
  {
    coefficient: { type: "string", pattern: "^(?:0|-?[1-9][0-9]{0,127})$" },
    scale: { type: "integer", minimum: 0, maximum: 18 },
  },
  ["coefficient", "scale"],
);
/** Decimals keyed by a name of the form `key`. */
const decimals = (key: string) =>
  ({ type: "object", additionalProperties: false, patternProperties: { [key]: DECIMAL } }) as const;
const RATES = closed(
  {
    input: DECIMAL,
    output: DECIMAL,
    cacheRead: DECIMAL,
    cacheWrite: decimals("^(?:[1-9][0-9]{0,5}[mh]|provider|unknown)$"),
  },
  ["input", "output"],
);
const FACTORS = decimals("^\\S{1,256}$");
/** One `PriceRecord`. Its `denominator` is never zero, which would price nothing. */
const PRICE_RECORD = closed(
  {
    key: closed({ endpoint: LABEL, model: LABEL, upstream: LABEL }, ["endpoint", "model"]),
    kind: { enum: ["list", "contracted", "free", "amortized"] },
    currency: { type: "string", pattern: "^[A-Z]{3}$" },
    denominator: { type: "string", pattern: "^[1-9][0-9]{0,127}$" },
    rates: RATES,
    tiers: {
      type: "array",
      items: closed(
        {
          when: closed(
            { promptTokensAbove: { type: "string", pattern: "^(?:0|[1-9][0-9]{0,127})$" } },
            ["promptTokensAbove"],
          ),
          rates: RATES,
        },
        ["when", "rates"],
      ),
    },
    modifiers: closed({
      inferenceGeo: FACTORS,
      serviceTier: FACTORS,
      speed: FACTORS,
      batch: DECIMAL,
    }),
    source: closed(
      {
        kind: { enum: ["official", "catalogue", "gateway", "operator"] },
        url: { type: "string", maxLength: 2048 },
        retrievedAt: INSTANT,
        digest: DIGEST,
      },
      ["kind", "retrievedAt"],
    ),
    validFrom: INSTANT,
    validUntil: INSTANT,
  },
  ["key", "kind", "currency", "denominator", "rates", "source", "validFrom"],
);
/**
 * An `ExecutionEnvelopeOverrides`. `budget`'s resolver checks each dimension's name and bound; it
 * reads no other member's values, and replaces a retry's `backoff` whole.
 */
const ENVELOPE = closed({
  budget: {
    type: "object",
    properties: { cost_usd: { anyOf: [{ const: "not-enforced" }, DECIMAL] } },
  },
  onExhausted: { enum: ["end", "yield_to_principal"] },
  guards: closed({
    maxConsecutiveMalformed: POSITIVE,
    maxConsecutiveToolErrors: POSITIVE,
    maxIdenticalToolErrors: POSITIVE,
    noProgressMs: COUNT,
    maxParallelCalls: POSITIVE,
  }),
  timeouts: closed({
    modelFirstChunkMs: COUNT,
    modelCallMs: COUNT,
    toolCallMs: COUNT,
    stepMs: COUNT,
    approvalDeadlineMs: COUNT,
  }),
  retry: closed({
    retryable: {
      type: "array",
      uniqueItems: true,
      items: { enum: contractsModel.MODEL_ERROR_CLASSES },
    },
    maxAttempts: POSITIVE,
    backoff: closed(
      {
        initialMs: COUNT,
        factor: { type: "number", minimum: 1, maximum: 16 },
        capMs: COUNT,
        jitter: FLAG,
        honorRetryAfter: FLAG,
      },
      ["initialMs", "factor", "capMs", "jitter", "honorRetryAfter"],
    ),
  }),
  validation: closed({
    finalOutput: closed(
      { id: { type: "string", pattern: contracts.identifierPatterns.schemaId }, digest: DIGEST },
      ["id", "digest"],
    ),
    maxRepairAttempts: COUNT,
  }),
  steering: closed({ maxQueued: COUNT, followUpWhenIdle: FLAG }),
  streamRecovery: { enum: ["retry_step", "continue_from_partial"] },
});
/** `runs`' optional controls (FIX.24; ADR-461), each closed in its `contracts` type's form. */
const CONTROLS = {
  reasoning: closed(
    {
      mode: { enum: ["off", "effort", "budget", "provider-default"] },
      effort: LABEL,
      budgetTokens: COUNT,
      display: { enum: ["full", "summary", "omitted"] },
    },
    ["mode"],
  ),
  maxRequestBytes: POSITIVE,
  prices: closed({ entries: { type: "array", items: PRICE_RECORD }, digest: DIGEST }, [
    "entries",
    "digest",
  ]),
  envelope: ENVELOPE,
} as const;
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["deployment", "scope", "profile", "model"],
  properties: {
    deployment: { type: "string", pattern: ID },
    scope: { type: "object" },
    profile: { type: "object" },
    model: {
      type: "object",
      additionalProperties: false,
      required: ["endpoint", "model"],
      properties: {
        endpoint: { type: "string", minLength: 1, maxLength: 256 },
        model: { type: "string", minLength: 1, maxLength: 256 },
      },
    },
    importedSecrets: { type: "array", items: { type: "string" } },
    // The bound record's bounds (contracts' `SET_BOUNDS.operator`: 256 paths of up to 4,096 characters).
    operator: {
      type: "object",
      additionalProperties: false,
      properties: {
        workspaceInclude: {
          type: "array",
          maxItems: 256,
          items: { type: "string", minLength: 1, maxLength: 4096 },
        },
        // `authority`'s identifier pattern, which `bootstrapLocalIdentity` checks the operator against.
        designation: { type: "string", pattern: ID },
      },
    },
    // Closed here; its limits, capabilities and tariff are checked by the run's start (FIX.11a).
    runs: {
      type: "object",
      additionalProperties: false,
      required: ["limits", "workspace", "admission", "capabilities", "tariff"],
      properties: {
        limits: { type: "object" },
        workspace: { type: "string", minLength: 1, maxLength: 4096 },
        admission: {
          type: "object",
          additionalProperties: false,
          required: ["mode", "channel"],
          properties: {
            mode: { enum: ["interactive", "unattended"] },
            channel: { type: "boolean" },
          },
        },
        capabilities: { type: "array", items: { type: "object" } },
        tariff: { type: "object" },
        ...CONTROLS,
      },
    },
  },
} as const;
/** `CONTROLS` at their configured path, with the capabilities a price table is bound beside. */
const CONTROLS_SCHEMA = closed({
  runs: closed({
    ...CONTROLS,
    capabilities: {
      type: "array",
      items: {
        type: "object",
        required: ["model"],
        properties: {
          model: {
            type: "object",
            required: ["endpoint", "model"],
            properties: { endpoint: LABEL, model: LABEL },
          },
        },
      },
    },
  }),
});
/** The envelope profile the shipped definitions run under, which `runs.envelope` overrides. */
const PROFILE = budget.DEFAULT_EXECUTION_ENVELOPE.profile;
const BINDINGS = ["host", "fetch", "identity", "run"] as const;
/** The installation roots each run's authority protects, by purpose. */
const PROTECTED = ["custody", "keystore", "secrets"] as const;

/** An absolute, resolved path, by authority's operator-layer rule: no empty, `.` or `..` segment and no NUL. */
export const resolved = (p: string): boolean =>
  p.startsWith("/") &&
  p.length > 1 &&
  !p.includes("\u0000") &&
  p
    .slice(1)
    .split("/")
    .every((seg) => seg !== "" && seg !== "." && seg !== "..");

/** The first operator include that is not absolute and resolved, refused at its index (FIX.9). */
function includeIssue(config: ReferenceConfig): contracts.Refusal | undefined {
  const at = (config.operator?.workspaceInclude ?? []).findIndex((p) => !resolved(p));
  return at < 0
    ? undefined
    : contracts.refusal(
        "config_invalid",
        "the configuration is invalid: an operator include is an absolute, resolved path",
        ["config", "operator", "workspaceInclude", at],
      );
}

/** Runs `build`, answering the refusal a part's check throws as a value. */
function attempt<T>(build: () => T): contracts.Result<T, contracts.Refusal> {
  try {
    return contracts.ok(build());
  } catch (e) {
    if (e instanceof contracts.RefusedError) {
      return contracts.err(e.refusal);
    }
    throw e;
  }
}

/** `runs`' controls once checked: its price table bound with its capabilities as `snapshots`. */
interface RunControls extends Pick<Runs, "reasoning" | "maxRequestBytes" | "envelope"> {
  readonly snapshots?: model.BoundSnapshots;
}
/** `cause`, the binding part's own refusal of `runs[member]`, at that member's path. */
const unbound = (member: keyof Runs, cause: contracts.Refusal) =>
  contracts.err(
    contracts.refusal(
      "config_invalid",
      `the configuration is invalid: ${cause.code}, ${cause.reason}`,
      ["config", "runs", member],
    ),
  );

/**
 * `runs`' optional controls, checked against their schema and then by the part that binds each:
 * `budget` resolves the envelope, and `model` binds the price table with the capabilities.
 */
export function controlsOf(runs: Runs): contracts.Result<RunControls, contracts.Refusal> {
  const { reasoning, maxRequestBytes, envelope, prices, capabilities } = runs;
  const controls = {
    ...(reasoning === undefined ? {} : { reasoning }),
    ...(maxRequestBytes === undefined ? {} : { maxRequestBytes }),
    ...(envelope === undefined ? {} : { envelope }),
  };
  const given = { ...controls, ...(prices === undefined ? {} : { prices, capabilities }) };
  const valid = attempt(() => contracts.validateConfig(PART, CONTROLS_SCHEMA, { runs: given }));
  if (!valid.ok) {
    return valid;
  }
  const resolved = attempt(() => budget.resolveExecutionEnvelope(PROFILE, envelope));
  if (!resolved.ok) {
    return unbound("envelope", resolved.error);
  }
  if (prices === undefined) {
    return contracts.ok(controls);
  }
  const snapshots = model.bindSnapshots(prices, capabilities);
  if (!snapshots.ok) {
    const at = snapshots.error.path?.[0] === "capabilities" ? "capabilities" : "prices";
    return unbound(at, snapshots.error);
  }
  return contracts.ok({ ...controls, snapshots: snapshots.value });
}

/** `definition` under the configured envelope, the price table's digests recorded beside its plan. */
function configured<D extends PublishedDefinition>(definition: D, controls: RunControls): D {
  const { envelope: set, snapshots } = controls;
  const envelope = set === undefined ? undefined : { profile: PROFILE, set };
  const { settings, plan } = definition;
  return {
    ...definition,
    settings: envelope ? { ...settings, envelope } : settings,
    plan: {
      ...plan,
      ...(envelope ? { bindings: { ...plan.bindings, envelope } } : {}),
      ...(snapshots ? { beside: snapshots.bindings } : {}),
    },
  };
}

/**
 * `config` against `CONFIG_SCHEMA`, each operator include absolute and resolved (FIX.9), and
 * REQ-SEC-518's floor at configuration (FIX.11a; ADR-404): a non-empty include is refused with the
 * admission mode `unattended`, since the sandbox's include floor keys on the definition's
 * residency, not the mode.
 */
export function checkedConfig(
  config: unknown,
): contracts.Result<ReferenceConfig, contracts.Refusal> {
  const valid = attempt(() =>
    contracts.validateConfig<ReferenceConfig>(PART, CONFIG_SCHEMA, config),
  );
  if (!valid.ok) {
    return valid;
  }
  const include = includeIssue(valid.value);
  if (include) {
    return contracts.err(include);
  }
  const included = (valid.value.operator?.workspaceInclude ?? []).length > 0;
  return included && valid.value.runs?.admission.mode === "unattended"
    ? contracts.err(
        contracts.refusal(
          "config_invalid",
          "the configuration is invalid: no operator include is admitted in an unattended run",
          ["config", "runs", "admission", "mode"],
        ),
      )
    : valid;
}

/** Each definition compiled for production under its tag, or compose's first issue as a refusal. */
function compileAll(
  definitions: Readonly<Record<string, PublishedDefinition>>,
  host: ReferenceBindings["host"],
): contracts.Result<readonly DefinitionEntry[], contracts.Refusal> {
  const kinds = Object.values(definitions).flatMap((d) =>
    d.plan.components.map((c) => c.declaration.kind),
  );
  const { digests } = host.implDigests([...new Set(kinds)]);
  const entries: DefinitionEntry[] = [];
  for (const [key, definition] of Object.entries(definitions)) {
    const compiled = compileDefinition(definition, { implDigests: digests });
    if (!compiled.ok) {
      const [issue] = compiled.error;
      const path = ["definitions", key, ...(issue?.path ?? [])];
      return contracts.err(
        contracts.refusal(issue?.code ?? "config_invalid", issue?.message ?? "refused", path),
      );
    }
    entries.push(definitionEntry(key, compiled.value));
  }
  return contracts.ok(Object.freeze(entries));
}

/**
 * The installation's protected roots and its host policy layers, read through `sdk`'s reader, with the
 * configuration's operator include when it gives one (FIX.9; ADR-401) and no other operator member.
 */
async function hostAuthority(
  bindings: ReferenceBindings,
  config: ReferenceConfig,
): Promise<contracts.Result<LiveRuns["authority"], contracts.Refusal>> {
  const facts = bindings.host.facts();
  const layout = deployment.defaultLayout(facts);
  if (!layout.ok) {
    return layout;
  }
  const roots = compositionRoots(layout.value, facts.home);
  const yaml = bindings.yaml ?? documentsYaml.createYamlParser(documentsYaml.YAML_DEFAULTS);
  const read: contracts.Result<HostPolicies, contracts.Refusal> = await readPolicyFiles(
    roots.policyFiles,
    { yaml },
  );
  if (!read.ok) {
    return read;
  }
  const unobserved = { excluded: true, exclusion: { kind: "unobserved" } } as const;
  const protectedRoots = PROTECTED.flatMap((purpose) => {
    const root = roots.sandbox.heniochos?.[purpose];
    return root === undefined ? [] : [{ root, purpose, backup: unobserved }];
  });
  const include = config.operator?.workspaceInclude;
  return contracts.ok({
    policies: read.value.policies,
    roots: protectedRoots,
    ...(include ? { operator: { workspaceInclude: include } } : {}),
  });
}

/** The started engine as the reference engine, over `composition`'s engine field. */
function referenceOf(
  composition: LiveCoreComposition,
  definitions: readonly DefinitionEntry[],
  commands: CommandNode,
  onboarding: Onboarding,
  presentation: Presentation,
): contracts.Result<ReferenceEngine, contracts.Refusal> {
  const live = composition.engine();
  if (!live.ok) {
    return live;
  }
  const { engine, scope } = live.value;
  return contracts.ok(
    Object.freeze({
      scope,
      commands,
      definitions,
      call: (credential: unknown, request: unknown, options?: contracts.CallOptions) =>
        engine.call(credential, request, options),
      bind: (credential: unknown) => engine.bind(credential),
      open(credential?: unknown) {
        const connected = live.value.connect(credential);
        if (!connected.ok) {
          return connected;
        }
        const client = connected.value;
        return contracts.ok(
          Object.freeze({
            client: contractsEngine.engineClient(client.call),
            frames: (subscription: string) => live.value.frames(subscription),
            close: () => client.close(),
          }),
        );
      },
      close: (deadline: contracts.Instant) => composition.drain(deadline),
      governance: () => composition.governance(),
      erasure: () => composition.erasure(),
      onboard: onboarding.onboard,
      health() {
        const store = composition.store();
        const storeHeld = store.ok && store.value.ledger.describe().recoveryHold;
        return Object.freeze({ ...composition.status(), storeHeld });
      },
      presentation,
      swept: live.value.swept,
    }),
  );
}

/**
 * Builds and starts the reference agent's composition. Refuses `config_invalid` for the configuration
 * (among it an operator include that is not absolute and resolved, one with an unattended run, an
 * invalid control of `runs`, and a configured envelope or price table beside the host's own
 * definitions), `seam_missing` for a binding, the preflight's codes for the host against the target
 * manifest, compose's codes for a definition, the layout's and the policy reader's codes for the
 * host, and the supervisor's refusal when the composition does not start.
 */
export async function createReferenceEngine(
  config: ReferenceConfig,
  bindings: ReferenceBindings,
): Promise<contracts.Result<ReferenceEngine, contracts.Refusal>> {
  // The schema, the operator includes, the unattended floor and the controls, before any binding is called.
  const valid = checkedConfig(config);
  if (!valid.ok) {
    return valid;
  }
  const { runs: inputs } = config;
  const controls = inputs ? controlsOf(inputs) : contracts.ok({});
  if (!controls.ok) {
    return controls;
  }
  const seams = attempt(() => contracts.requireSeams(PART, bindings, [...BINDINGS]));
  if (!seams.ok) {
    return seams;
  }
  // A host's own definitions carry their own envelope and digests, so a configured one would bind
  // nothing: refused, never ignored (FIX.24).
  const ignored = bindings.definitions
    ? (["envelope", "prices"] as const).find((member) => inputs?.[member] !== undefined)
    : undefined;
  if (ignored !== undefined) {
    return contracts.err(
      contracts.refusal(
        "config_invalid",
        "the configuration is invalid: a host's own definitions take no configured envelope or prices",
        ["config", "runs", ignored],
      ),
    );
  }
  // The host against the target manifest, before anything is compiled, read or constructed (T95c).
  const host = preflight({
    node: process.versions.node,
    host: bindings.host,
    profile: config.profile,
  });
  if (!host.ok) {
    return host;
  }
  const definitions = bindings.definitions ?? {
    coding: configured(referenceCodingDefinition({ model: config.model }), controls.value),
    conversation: configured(
      referenceConversationDefinition({ model: config.model }),
      controls.value,
    ),
  };
  const entries = compileAll(definitions, bindings.host);
  if (!entries.ok) {
    return entries;
  }
  const authorityConfig = await hostAuthority(bindings, config);
  if (!authorityConfig.ok) {
    return authorityConfig;
  }

  // The views register beside the map's flows; the onboarding wraps the entry's `run` binding.
  const flows = [...registerFlows().flows, ...registerFlows(VIEW_FLOWS).flows];
  const commands = commandTree(entries.value, flows);
  const onboarding = createOnboarding(commands, definitions, bindings.run);
  const runs: LiveRuns = {
    identity: bindings.identity,
    authority: authorityConfig.value,
    definitions,
    run: onboarding.run,
  };
  // The one export destination, `presentation@1`, whose buffer only the headless gate reads (T96c).
  const presentation = createPresentation();
  const create = bindings.createComposition ?? createLiveCoreComposition;
  const composition = attempt(() =>
    create(
      {
        deployment: config.deployment,
        scope: config.scope,
        ...(config.importedSecrets ? { importedSecrets: config.importedSecrets } : {}),
      },
      {
        host: bindings.host,
        fetch: bindings.fetch,
        runs,
        exports: [presentation.destination],
        ...(bindings.clock ? { clock: bindings.clock } : {}),
        ...(bindings.ids ? { ids: bindings.ids } : {}),
      },
    ),
  );
  if (!composition.ok) {
    return composition;
  }

  const started = await composition.value.start(config.profile);
  if (started.kind !== "started") {
    return contracts.err(started);
  }
  const reference = referenceOf(
    composition.value,
    entries.value,
    commands,
    onboarding,
    presentation,
  );
  if (!reference.ok) {
    // A started composition whose engine is not ready is drained at once, never left running.
    const now = new Date(contracts.ambient(bindings).clock.now()).toISOString();
    await composition.value.drain(now);
  }
  return reference;
}
