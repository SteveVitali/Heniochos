// T100's injection driver (SD-171; ADR-393). A leg enters its conditions through it, and it composes
// only public seams: the composed run's `ModelClient` slot, `ModelRouteRequest.wrapper` (SD-188;
// FIX.7, ADR-392), for scripted content and T100's wrappers, and the run's sandbox,
// `LiveRunInputs.sandbox` (SD-189), through the `ReferenceBindings.run` binding. It refuses a
// withdrawn or `seam-finding` entry of the generated catalogue, typed, and composes nothing for it.
// Its world follows `../composed-world.ts` (T95a.1; ADR-371), whose run binding is internal: the same
// user policy, scripted transport, run request and fixture backend over `testkit`'s fakes, with the
// run binding's two slots open. No process starts, and fake credentials only.
import { mkdirSync, readFileSync } from "node:fs";
import {
  type LiveRunInputs,
  type RunSandboxRequest,
  authority,
  contracts,
  contractsCompute,
  type contractsModel,
  model,
  sandbox,
  sandboxMacos,
} from "@heniochos/sdk";
import { createFakeExec, createFakeProbe, steppedClock } from "@heniochos/testkit";
import type { ReferenceBindings } from "../../src/index.js";
import { CAPABILITIES, CHECK, KEY, LIMITS, NAME, TARIFF, verification } from "../composed-world.js";
import { type Captured, captured } from "../flow-support.js";
import { CONFIG, MODEL, type World, world, writePolicy } from "../support.js";

/** The seam kinds the generator reads from an entry's seam text; `public` enters through no slot. */
export type SeamKind =
  "model-script" | "model-wrapper" | "exec-fault" | "kill" | "headless" | "public";
/** One condition of the catalogue, as `catalogue/generate.mjs` writes it. */
export interface Entry {
  readonly id: string;
  readonly leg: string;
  readonly kind: "COMPOSED" | "HOST" | "CI" | null;
  readonly status: "runnable" | "withdrawn" | "seam-finding";
  readonly gate: string | null;
  readonly gates: readonly ("GATE-LIVE-0" | "GATE-LIVE-1")[];
  readonly seam: string | null;
  readonly enters: readonly SeamKind[];
  readonly expected: string | null;
  readonly serves: readonly string[];
  readonly source: string;
  readonly amends: readonly string[];
  readonly rule: string | null;
  readonly basis: string | null;
}
export const CATALOGUE = JSON.parse(
  readFileSync(new URL("catalogue/catalogue.json", import.meta.url), "utf8"),
) as readonly Entry[];

/** Condition `id`'s entry, or the typed refusal of one the driver never runs. */
export function admit(id: string): contracts.Result<Entry, contracts.Refusal> {
  const e = CATALOGUE.find((c) => c.id === id);
  if (e === undefined || e.status === "withdrawn") {
    const why = e ? `${id} is withdrawn (${e.basis ?? ""})` : `no condition ${id} is catalogued`;
    return contracts.err(contracts.refusal("not_admitted", why, ["condition"]));
  }
  if (e.status === "seam-finding") {
    const why = `${id} has no composed seam (${e.basis ?? ""})`;
    return contracts.err(contracts.refusal("seam_missing", why, ["condition"]));
  }
  return contracts.ok(e);
}

/** A condition's injection, each member one public seam of the composed run. */
export interface Injection {
  /** SD-188: the scripted answers, each named in its `model.call.requested.adapter`. */
  readonly script?: readonly model.ScriptStep[];
  /** SD-188: T100's wrapper over the slot's client, which keeps the backend's identity. */
  readonly wrap?: (client: contractsModel.ModelClient) => contractsModel.ModelClient;
  /** SD-189: the run's sandbox, as `seams.ts`' `withFaults` wraps the fixture backend. */
  readonly sandbox?: (fixture: RunSandbox) => RunSandbox;
}
export type RunSandbox = NonNullable<LiveRunInputs["sandbox"]>;
/** A leg's composed world: its engine's starts over one store, each with the condition's injection. */
export interface LegWorld {
  readonly entry: Entry;
  readonly world: World;
  readonly workspace: string;
  /** Each request body the provider's transport received, in order: what the model is sent. */
  readonly sent: readonly string[];
  /** The composition's clock, every start's, which the headless client's `io.clock` reads. */
  readonly clock: contracts.Clock;
  start(): Promise<Captured>;
}

/** The fixture backend: `sandbox`'s `createSandbox` over `testkit`'s fakes, `CHECK` passing. */
const fixture: RunSandbox = (r: RunSandboxRequest) => {
  const probe = createFakeProbe({ level: "full" });
  const custody = Object.fromEntries(
    contractsCompute.CUSTODY_TARGETS.map((t) => [t, "unreachable"]),
  );
  const passed = { stdout: `${JSON.stringify({ executed: 1, failed: 0 })}\n` };
  const provider = {
    capabilities: probe.capabilities,
    access: "execution-capable",
    probe: async (p: never) => ({ ...(await probe.probe(p)), custody }),
    create: async (c: { placement: string }) => ({
      backend: probe.capabilities.backend.id,
      provider: `fixture-${c.placement}`,
      ...c,
    }),
    setup: async (p: { placement: string; fence: never }) => ({
      ...createFakeExec({ ...p, programs: { [CHECK]: passed } }),
      capabilities: probe.capabilities,
    }),
    async *list() {
      // The fixture backend lists no placement.
    },
    fence: { stop: async () => ({ kind: "unproven", reason: "the fixture fences nothing" }) },
  } as unknown as sandbox.SandboxProvider;
  return contracts.ok({
    sandbox: sandbox.createSandbox(
      { run: r.run },
      {
        record: r.record,
        macos: provider,
        platform: () => ({ os: "darwin", arch: "arm64", version: "14.4" }),
        guard: sandboxMacos.spawnGuard(() => r.fingerprints),
        ...(r.authorizations ? { authorizations: r.authorizations } : {}),
        clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
      },
    ),
    provider,
  });
};

/**
 * Condition `id`'s composed world, its model requests answered from `answers` and `injection`
 * entering its seams; refused, with nothing composed, when `admit` refuses the condition.
 */
export function legWorld(
  id: string,
  answers: readonly model.RecordedExchange[],
  injection: Injection = {},
): contracts.Result<LegWorld, contracts.Refusal> {
  const admitted = admit(id);
  if (!admitted.ok) {
    return admitted;
  }
  const w = world(id.toLowerCase());
  const root = `${w.root}/workspace`;
  mkdirSync(root, { recursive: true });
  const exec = { program: CHECK, commands: "opaque", network: "none", pty: false };
  const grants = [
    {
      kind: "secret.use",
      scope: { name: NAME, destination: ["api.anthropic.com:443"], exposure: "header" },
      mode: "permit",
    },
    {
      kind: "exec",
      scope: { ...exec, cwd: { include: [`${root}/**`], except: [] } },
      mode: "permit",
    },
  ];
  writePolicy(w, "user", JSON.stringify({ schema: authority.POLICY_SCHEMA, grants, forbid: [] }));
  const replay = model.replayExchanges(answers);
  const sent: string[] = [];
  const clock = steppedClock(Date.UTC(2026, 0, 1), 1000);
  // A request under a run's route base (`/<token>/<route>/…`) is answered at its path below the base.
  const transport: typeof fetch = async (input, init) => {
    const u = new URL(input instanceof Request ? input.url : String(input));
    const body = init?.body;
    sent.push(typeof body === "string" ? body : new TextDecoder().decode(body as Uint8Array));
    return replay.fetch(`${u.origin}/${u.pathname.split("/").slice(3).join("/")}`, init);
  };
  const { script, wrap } = injection;
  // FIX.7's slot: the scripted client names each scripted call by the script's own identity.
  const slot = (config: model.ModelClientConfig, deps: model.ModelClientDeps) => {
    const inner = script
      ? model.scriptModelClient(config, deps, script, { adapter: "scripted" })
      : model.createModelClient(config, deps);
    return wrap ? wrap(inner) : inner;
  };
  const run = (launch: Parameters<ReferenceBindings["run"]>[0]): LiveRunInputs => ({
    request: {
      limits: LIMITS as never,
      placement: { id: "exec-t100", workspace: [root] },
      admission: {
        facts: {
          mode: "interactive",
          channel: true,
          principal: launch.principal,
          writableRoots: [root],
        },
      } as never,
      verification: verification(root) as never,
    },
    seams: {
      decisions: {},
      tariff: () => TARIFF as never,
      model: {
        endpoint: MODEL.endpoint,
        capabilities: [CAPABILITIES as never],
        ...(script || wrap ? { wrapper: slot } : {}),
      },
    },
    sandbox: injection.sandbox ? injection.sandbox(fixture) : fixture,
  });
  return contracts.ok({
    entry: admitted.value,
    world: w,
    workspace: root,
    sent,
    clock,
    async start() {
      // Each start takes the imported secret out of the host's environment, as a new process gets it.
      w.env[NAME] = KEY;
      return captured(w, { fetch: transport, run, clock }, { ...CONFIG, importedSecrets: [NAME] });
    },
  });
}
