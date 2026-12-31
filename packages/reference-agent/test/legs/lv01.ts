// T101's LV-01 run path at GATE-LIVE-0 (ADR-409), over T100c's leg job and the composed eval path:
// - **`LV01_JOBS`:** one job per case of the governing pre-registration, K = 3, full runs, each
//   reserving USD 0.90 (ruling 2 for T101, point 2b). The nine runs stay nine trials.
// - **The engine** is `createReferenceEngine` with the leg's `run` binding (ruling 1 for T101, point
//   2e), its composition captured, and its `eval` runs the subjects. The coding definition is the
//   reference one with the job's USD 0.30 envelope set (REQ-DX-140) and its price table and capability
//   snapshot bound beside the plan digest (`model.bindSnapshots`; REQ-DX-141), so `compose.plan.bound`
//   names both before the first model call.
// - **The `run` binding:** the limits, the placement over the eval root, unattended admission facts
//   with no approval channel (so no subject parks on an approval; T96b's `approvals: "deny"`), the
//   model seam with the given prices, capabilities, tariff and the counted slot, and the composition's
//   own backend (the real macOS one) unless a fixture backend is given.
// - **The eval request:** a one-case version sealed from the job's case, whose digest equals the
//   manifest's; the manifest's verifier; FIX.8's `testEnvironment: { PATH: <node bin> }`; a trial
//   policy that re-runs no cause; the host identity's owner as the scoring principal, read at run time.
// - **The paced job** (`runLv01Job`): each replicate is one step of `runLegJob`. A subject's first model
//   request waits on its replicate's step, so STOP-PAID and T98's limits are read before it; the step
//   resolves with that subject's list-price spend once the eval has moved past it (its scoring run
//   committed). Every request goes through `LegRun.request`, and once the job is stopped or ended, or
//   for a run it did not start, a request is refused typed and never sent. `stop()` (T101e's 150-minute
//   timer) refuses every later request, cancels the live run through `runs/cancel` and ends the job
//   stopped.
// No host path is written: `<node bin>` and the eval root are computed at run time and never recorded here.
import { realpathSync } from "node:fs";
import { dirname } from "node:path";
import {
  type EvalRequest,
  type LiveRunInputs,
  type LiveRunLaunch,
  authority,
  type budget,
  contracts,
  type contractsAuthority,
  type contractsModel,
  deployment,
  evals,
  model,
  referenceCodingDefinition,
  referenceConversationDefinition,
  type sandbox,
} from "@heniochos/sdk";
import type { JobRecord } from "@heniochos/testkit";
import type { ReferenceBindings } from "../../src/index.js";
import { sessionOf } from "../composed-world.js";
import { type Captured, type CompositionWatch, captured } from "../flow-support.js";
import { CONFIG, type World, writePolicy } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import type { Injection, RunSandbox } from "./driver.js";
import {
  type LegAdmission,
  type LegAdmissionDeps,
  type LegJobInput,
  type LegRun,
  admitLegJob,
  planLegJob,
  runLegJob,
} from "./jobs.js";
import { SCRIPTED } from "./evidence.js";
import { G0_01T_STEPS, MALFORMED_STEPS, TAMPER, scriptedThenReal } from "./lv01-slot.js";
import { EVAL_CONFIG, caseManifest, evalRoot } from "./manifest.js";
import { GATE_CASES } from "./preregistration.js";

const PART = "reference-agent";
const G0 = "GATE-LIVE-0";
/** One GATE-LIVE-0 job: its case and its K full coding runs. */
export interface Lv01Job {
  readonly case: string;
  readonly runs: number;
  readonly kind: "full";
  readonly rerun?: true;
  /** T102 (ADR-423): the job's leg, its plan's `leg` and `cell`; none, LV-01. */
  readonly leg?: string;
  /** T103a (ADR-434): the plan's cell where it differs from the job's leg (CELL-02c); none, the leg. */
  readonly cell?: string;
}
export const LV01_JOBS: readonly Lv01Job[] = Object.freeze(
  GATE_CASES.map((c) => Object.freeze({ case: c, runs: 3, kind: "full" as const })),
);
/** The trial policy: the default's grades, and no cause re-run (each `retries: 0`). */
export const NO_RERUN = Object.freeze(
  Object.fromEntries(
    Object.entries(evals.DEFAULT_TRIAL_POLICY).map(([cause, p]) => [cause, { ...p, retries: 0 }]),
  ),
) as evals.TrialPolicy;
/** The running Node's bin directory, resolved (FIX.8; D-FIX.8-1 (5)); written `<node bin>` in every report. */
export const nodeBin = () => dirname(realpathSync(process.execPath));

/** What the run path is given: the world it runs in, the transport, the price inputs and the admission. */
export interface Lv01Deps {
  readonly world: World;
  /** The model route's transport: T44's replay at fixture, the real `fetch` at T101e. */
  readonly transport: typeof fetch;
  /** The definitions' model and the imported secret holding its key, by name. */
  readonly model: { readonly endpoint: string; readonly model: string };
  readonly key: string;
  readonly prices: contractsModel.PriceTable;
  readonly capabilities: readonly contractsModel.ModelCapabilities[];
  readonly tariff: budget.TariffBound;
  /** The kernel limits each run is given (the output cap and the closure reserve). */
  readonly limits: LiveRunInputs["request"]["limits"];
  /** The reasoning mode each request asks for (T101e's binding); none, the provider's default. */
  readonly reasoning?: contractsModel.ModelRequest["reasoning"];
  readonly nodeBin: string;
  /** A fixture backend for subjects and verifiers; none, the composition's own. */
  readonly sandbox?: RunSandbox;
  readonly admission: LegAdmissionDeps;
  /** The composition's clock, and the job's milliseconds (its 150 minutes run on them). */
  readonly clock?: contracts.Clock;
  readonly now: () => number;
  /** T102 (ADR-423): further user-layer grants, after the host's three. */
  readonly grants?: readonly object[];
  /** T102: the configuration's operator layer, which each run's bound grants record (FIX.9). */
  readonly operator?: { readonly workspaceInclude: readonly string[] };
  /** T102: further secrets the composition imports, by name, after `key`. */
  readonly imported?: readonly string[];
  /**
   * T102: guard settings merged into the bound envelope; none, `default@1`'s. T105 (ADR-453): budget
   * dimensions merged over the job's cost line, and timeouts; none, the cost line and `default@1`'s.
   */
  readonly envelope?: {
    readonly guards: Readonly<Record<string, number>>;
    readonly budget?: Readonly<Record<string, number | contracts.Decimal | "not-enforced">>;
    readonly timeouts?: Readonly<Record<string, number>>;
  };
  /** T104e (ADR-448; P11): a watch over the job's composition, before and at its start; none by default. */
  readonly watch?: CompositionWatch;
  /** T105a (ADR-454): a run's spend at the job's step; none, `spendOf`. An unknown one holds the job. */
  readonly spend?: typeof spendOf;
  /**
   * T105e (ADR-462): the job's first `steps` steps, run by `step` outside its eval, which starts after
   * them over the runs left, replicate 1 the first; none by default, so every step is the eval's.
   */
  readonly outside?: {
    readonly steps: number;
    readonly step: (at: LegRun) => Promise<{ readonly cost?: contracts.Money }>;
  };
}
/** One subject run of a job, as a hook reads it. */
export interface Lv01Run {
  readonly job: Lv01Job;
  readonly replicate: number;
  readonly run: contracts.RunRef | undefined;
  readonly engine: Captured;
}
export interface Lv01Result {
  readonly job: Lv01Job;
  readonly admitted: LegAdmission | contracts.Refusal;
  readonly engine?: Captured;
  readonly record?: JobRecord;
  readonly report?: contracts.Result<evals.LocalTaskReport, contracts.Refusal>;
  /** Each replicate's subject run, by replicate. */
  readonly runs: ReadonlyMap<number, contracts.RunRef>;
  /** Each request the job refused, typed, in order: none was sent. */
  readonly refused: readonly contracts.Refusal[];
}
/** The hooks later parts fill: a replicate's injection (T101a), and the checks after each run and job. */
export interface Lv01Hooks {
  readonly injection?: (
    c: string,
    replicate: number,
  ) => Pick<Injection, "script" | "wrap" | "sandbox"> | undefined;
  readonly afterRun?: (run: Lv01Run) => void | Promise<void>;
  readonly afterJob?: (job: Lv01Result) => void | Promise<void>;
  /** T102 (ADR-423): a replicate's run request over the leg's; none, LV-01's. */
  readonly request?: (c: string, replicate: number) => Lv01Request | undefined;
}
/** What a later leg's run request takes over LV-01's (T102); never a run layer, which authority mints. */
export interface Lv01Request {
  /** The run's admission mode and approval channel. */
  readonly facts?: { readonly mode: "interactive" | "unattended"; readonly channel: boolean };
  /** The exec placement's egress presets: with one, it is admitted in broker mode. */
  readonly presets?: readonly contractsAuthority.EgressPreset[];
  /** The run's starting workspace at the eval root; a subject takes its covered `local` entries (ADR-422). */
  readonly workspace?: sandbox.LoadedWorkspace;
  /** A definition layer a condition adds. */
  readonly layers?: readonly { readonly layer: "definition"; readonly document: object }[];
  /** T103 (ADR-432): a plain run's test command and task, which the eval gives its subjects. */
  readonly verification?: LiveRunInputs["request"]["verification"];
  /** T103c (ADR-436): an overlay over the definition, INJ-02n's changed strategy binding. */
  readonly overlay?: LiveRunInputs["request"]["overlay"];
  /** T105b (ADR-455): the summariser role a test configuration binds; none, compaction is model-free. */
  readonly summariser?: { readonly role: string };
}

/** The job's pacing: one replicate per step, each request through its step's `LegRun.request`. */
export interface Lv01Pacer {
  readonly runs: ReadonlyMap<number, contracts.RunRef>;
  readonly refused: readonly contracts.Refusal[];
  /** The live replicate's run, while its step is open. */
  live(): contracts.RunRef | undefined;
  /** The replicate `launch` runs, bound once by its operation; none for a run the job did not start. */
  replicate(launch: LiveRunLaunch): number | undefined;
  /** `client`, its requests paced and counted; it keeps the backend's identity. */
  counted(r: number | undefined, client: contractsModel.ModelClient): contractsModel.ModelClient;
  /** The job's step: opens its replicate, then waits until the eval has moved past it. */
  open(at: LegRun): Promise<void>;
  /** The eval has settled: no step waits for a later replicate. */
  done(): void;
  /** From now on every waiting or new request is refused with `why`. */
  close(why: contracts.Refusal): void;
}
export function lv01Pacer(trials: readonly string[]): Lv01Pacer {
  type Opened = LegRun | contracts.Refusal;
  type Gate = { readonly promise: Promise<Opened>; open(v: Opened): void };
  const gates = new Map<number, Gate>();
  const runs = new Map<number, contracts.RunRef>();
  const byRun = new Map<string, number>();
  const refused: contracts.Refusal[] = [];
  const waiters: (() => void)[] = [];
  let [reached, current, ended] = [0, 0, false];
  let closed: contracts.Refusal | undefined;
  const moved = () => waiters.splice(0).forEach((w) => w());
  const gate = (r: number): Gate => {
    let g = gates.get(r);
    if (!g) {
      let open = (_: Opened) => undefined as void;
      const promise = new Promise<Opened>((resolve) => (open = resolve));
      g = { promise, open };
      gates.set(r, g);
      if (closed) {
        g.open(closed);
      }
    }
    return g;
  };
  const refuse = (r: contracts.Refusal): never => {
    refused.push(r);
    throw new contracts.RefusedError(PART, r);
  };
  return {
    runs,
    refused,
    live: () => runs.get(current),
    replicate(launch) {
      const known = byRun.get(launch.run.run);
      const r = known ?? trials.indexOf(launch.operation?.id ?? "") + 1;
      if (known === undefined && (r === 0 || runs.has(r))) {
        return undefined;
      }
      runs.set(r, launch.run);
      byRun.set(launch.run.run, r);
      return r;
    },
    counted(r, client) {
      let first = true;
      return {
        capabilities: (m, o) => client.capabilities(m, o),
        estimate: (q) => client.estimate(q),
        async *stream(request, call, options) {
          if (r === undefined) {
            refuse(contracts.refusal("not_admitted", "the job did not start this run", ["run"]));
          }
          const at = r as number;
          if (first) {
            [first, reached] = [false, Math.max(reached, at)];
            moved();
          }
          const step = await gate(at).promise;
          const stop = closed ?? ("code" in step ? step : undefined);
          if (stop) {
            refuse(stop);
          }
          let [entered, finish] = [false, () => undefined as void];
          const done = new Promise<void>((resolve) => (finish = resolve));
          const answered = (step as LegRun).request(() => ((entered = true), done));
          if (!entered) {
            refuse((await answered) as contracts.Refusal);
          }
          try {
            yield* client.stream(request, call, options);
          } finally {
            finish();
            await answered;
          }
        },
      };
    },
    async open(at) {
      current = at.run;
      gate(at.run).open(at);
      await new Promise<void>((resolve) => {
        const check = () =>
          closed || ended || reached > at.run ? resolve() : void waiters.push(check);
        check();
      });
    },
    done() {
      ended = true;
      moved();
    },
    close(why: contracts.Refusal) {
      closed ??= why;
      gates.forEach((g) => g.open(why));
      moved();
    },
  };
}

/** `client`, each request asking for `reasoning` as estimated and sent (the composed run binds no `prepareRequest`). */
const asking = (
  reasoning: NonNullable<contractsModel.ModelRequest["reasoning"]>,
  client: contractsModel.ModelClient,
): contractsModel.ModelClient => ({
  capabilities: (m, o) => client.capabilities(m, o),
  estimate: (q) => client.estimate({ ...q, reasoning }),
  stream: (q, call, o) => client.stream({ ...q, reasoning }, call, o),
});

/** The largest request body a run's client sends (ADR-420): no sent prompt reaches Haiku 5.5's higher tier. */
export const MAX_BODY_BYTES = 90_000;
/** `backend`, a rendered body over `max` bytes (or of an unread form) refused typed at its gate, before `start`. */
export function bodyBound(backend: model.ModelBackend, max = MAX_BODY_BYTES): model.ModelBackend {
  const size = (b: unknown) =>
    typeof b === "string"
      ? new TextEncoder().encode(b).byteLength
      : b instanceof Uint8Array
        ? b.byteLength
        : undefined;
  return {
    identity: backend.identity,
    dialect: backend.dialect,
    headers: backend.headers,
    credentialSlot: backend.credentialSlot,
    knobs: backend.knobs,
    check: (request, knobs) => backend.check(request, knobs),
    async *open(request, context) {
      let over: contracts.Refusal | undefined;
      const fetch: typeof globalThis.fetch = (input, init) => {
        const n = size(init?.body);
        if (n === undefined || n > max) {
          over = contracts.refusal("bounds_exceeded", `a request body is at most ${max} bytes`, [
            "request",
            "body",
          ]);
          return Promise.reject(new contracts.RefusedError(PART, over));
        }
        return context.fetch(input, init);
      };
      try {
        for await (const part of backend.open(request, { ...context, fetch })) {
          if (over) {
            break;
          }
          yield part;
        }
      } catch (e) {
        if (!over) {
          throw e;
        }
      }
      if (over) {
        yield { type: "refused", refusal: over };
      }
    },
  };
}

/** The leg's `run` binding over `snapshots`, its slot counted by `pacer` and scripted per replicate. */
export function lv01Run(
  deps: Lv01Deps,
  job: Lv01Job,
  pacer: Lv01Pacer,
  snapshots: model.BoundSnapshots,
  hooks: Lv01Hooks = {},
): ReferenceBindings["run"] {
  const layout = deployment.defaultLayout(deps.world.host.facts());
  const root = layout.ok ? evalRoot(layout.value) : deps.world.root;
  return (launch) => {
    const r = pacer.replicate(launch);
    const injected: Pick<Injection, "script" | "wrap" | "sandbox"> =
      (r === undefined ? undefined : hooks.injection?.(job.case, r)) ?? {};
    const own = job.case === TAMPER.case ? [...G0_01T_STEPS, ...MALFORMED_STEPS] : [];
    const slot = (config: model.ModelClientConfig, d: model.ModelClientDeps) => {
      const bounded = { ...config, backend: bodyBound(config.backend) };
      const inner = scriptedThenReal([...own, ...(injected.script ?? [])])(bounded, d);
      const client = injected.wrap ? injected.wrap(inner, { config: bounded, deps: d }) : inner;
      return pacer.counted(r, deps.reasoning ? asking(deps.reasoning, client) : client);
    };
    const sandbox =
      deps.sandbox && (injected.sandbox ? injected.sandbox(deps.sandbox) : deps.sandbox);
    const shaped = r === undefined ? undefined : hooks.request?.(job.case, r);
    const presets = shaped?.presets ? { presets: shaped.presets } : {};
    return {
      request: {
        limits: deps.limits,
        placement: { id: "exec-lv01", workspace: [root], ...presets },
        ...(shaped?.workspace ? { workspace: { manifest: shaped.workspace, root } } : {}),
        ...(shaped?.verification ? { verification: shaped.verification } : {}),
        ...(shaped?.overlay ? { overlay: shaped.overlay } : {}),
        admission: {
          facts: {
            mode: "unattended",
            channel: false,
            ...shaped?.facts,
            principal: launch.principal,
            writableRoots: [root],
          },
          ...(shaped?.layers ? { layers: shaped.layers } : {}),
        } as never,
      },
      seams: {
        decisions: {},
        tariff: () => deps.tariff as never,
        ...(shaped?.summariser ? { summariser: shaped.summariser } : {}),
        model: {
          endpoint: deps.model.endpoint,
          prices: snapshots.prices,
          capabilities: snapshots.capabilities,
          wrapper: slot,
        },
      },
      ...(sandbox ? { sandbox } : {}),
    };
  };
}

/** The host's user layer: the key's use at the provider, and the test commands' and verifiers' grants. */
function hostPolicy(deps: Lv01Deps) {
  const layout = deployment.defaultLayout(deps.world.host.facts());
  const root = layout.ok ? evalRoot(layout.value) : deps.world.root;
  const grants = [
    {
      kind: "secret.use",
      scope: { name: deps.key, destination: ["api.anthropic.com:443"], exposure: "header" },
      mode: "permit",
    },
    {
      kind: "exec",
      scope: {
        program: "/usr/bin/env",
        commands: "opaque",
        cwd: { include: [`${root}/subjects/**`, `${root}/verifier/**`], except: [] },
        network: "none",
        pty: false,
      },
      mode: "permit",
    },
    {
      kind: "fs.read",
      scope: { paths: { include: [`${deps.nodeBin}/**`], except: [] } },
      mode: "permit",
    },
    ...(deps.grants ?? []),
  ];
  writePolicy(
    deps.world,
    "user",
    JSON.stringify({ schema: authority.POLICY_SCHEMA, grants, forbid: [] }),
  );
}

/** The reference engine over the leg's `run` binding, its coding definition the job's envelope and snapshots. */
export async function lv01Engine(
  deps: Lv01Deps,
  run: ReferenceBindings["run"],
  snapshots: model.BoundSnapshots,
  ceiling: contracts.Money,
): Promise<Captured> {
  hostPolicy(deps);
  const coding = referenceCodingDefinition({ model: deps.model });
  const guards = deps.envelope ? { guards: deps.envelope.guards } : {};
  const timeouts = deps.envelope?.timeouts ? { timeouts: deps.envelope.timeouts } : {};
  const set = {
    budget: { cost_usd: ceiling.amount, ...deps.envelope?.budget },
    ...guards,
    ...timeouts,
  };
  const envelope = { profile: "default@1", set } as never;
  const definitions = {
    coding: {
      ...coding,
      settings: { ...coding.settings, envelope },
      plan: {
        ...coding.plan,
        bindings: { ...coding.plan.bindings, envelope },
        beside: snapshots.bindings,
      },
    },
    conversation: referenceConversationDefinition({ model: deps.model }),
  };
  const importedSecrets = [deps.key, ...(deps.imported ?? [])];
  const operator = deps.operator ? { operator: deps.operator } : {};
  const config = { ...CONFIG, model: deps.model, importedSecrets, ...operator };
  const clock = deps.clock ? { clock: deps.clock } : {};
  const more = { fetch: deps.transport, run, definitions, ...clock };
  return captured(deps.world, more, config, deps.watch);
}

/**
 * The job's eval request over a one-case version of its case, or why it cannot be made. `cases` is the
 * set the case is read from: `CASE_SET`, or CELL-10b's variant (T105d, ADR-460).
 */
export function lv01Eval(
  deps: Lv01Deps,
  job: Lv01Job,
  e: Captured,
  cases: evals.BenchmarkFixture = CASE_SET,
): contracts.Result<EvalRequest, contracts.Refusal> {
  const built = caseManifest(cases);
  const data = cases.cases.find((c) => c.id === job.case);
  const layout = deployment.defaultLayout(deps.world.host.facts());
  if (!built.ok || !layout.ok || data === undefined) {
    const why = `no manifest case or layout for ${job.case}`;
    return contracts.err(contracts.refusal("not_found", why, ["case"]));
  }
  const one = evals.fixtureDataset({ ...cases, cases: [data] });
  const listed = built.value.cases.find((c) => c.id === job.case)?.digest;
  if (!one.ok || one.value.cases[0]?.digest !== listed) {
    return contracts.err(
      contracts.refusal("invalid_params", "the case's digest is the manifest's", [
        "case",
        "digest",
      ]),
    );
  }
  const config = built.value.config(e.identity);
  if (!config.ok) {
    return config;
  }
  const datasets = evals.createDatasetStore();
  datasets.put(one.value);
  return contracts.ok({
    config: { ...config.value, replicates: job.runs, policy: NO_RERUN },
    version: one.value.version,
    datasets,
    verifier: built.value.verifier({ layout: layout.value, path: deps.nodeBin }),
    testEnvironment: { PATH: deps.nodeBin },
    ...(deps.sandbox ? { sandbox: deps.sandbox } : {}),
  });
}

/** Every committed event of `run`, read from the composition's store. */
export async function eventsOf(e: Captured, run: contracts.RunRef) {
  const store = e.composition.store();
  const out: contracts.EventEnvelope[] = [];
  if (store.ok) {
    for await (const x of store.value.ledger.reader.events(run)) {
      out.push(x);
    }
  }
  return out;
}
const USD0: contracts.Money = { currency: "USD", amount: { coefficient: "0", scale: 0 } };
/**
 * `run`'s list-price spend: each sent model call's cost record, priced by the run's bound table (its
 * `effectiveCost`). A call never sent (no `model.call.requested`, or one naming the script) costs
 * nothing; a sent call whose cost is missing or unpriced leaves the spend unknown, and the job is held.
 */
export async function spendOf(e: Captured, run: contracts.RunRef | undefined) {
  const store = e.composition.store();
  if (run === undefined || !store.ok) {
    return run === undefined ? USD0 : undefined;
  }
  const events = await eventsOf(e, run);
  const key = (p: unknown) =>
    JSON.stringify([(p as { call?: unknown }).call, (p as { attempt?: unknown }).attempt]);
  // A call is sent when its request is recorded and does not name the script (SD-188).
  const sent = new Set(
    events
      .filter((x) => x.kind === "model.call.requested")
      .filter((x) => (x.payload as { adapter?: { kind?: string } }).adapter?.kind !== SCRIPTED)
      .map((x) => key(x.payload)),
  );
  let total = USD0;
  for (const x of events) {
    const ref = (x.payload as { cost?: Parameters<typeof store.value.ledger.reader.content>[0] })
      .cost;
    const ends = x.kind === "model.call.completed" || x.kind === "model.call.failed";
    if (!ends || !sent.has(key(x.payload))) {
      continue;
    }
    const read = ref && (await store.value.ledger.reader.content(ref));
    const cost =
      read?.state === "ok"
        ? model.effectiveCost(JSON.parse(new TextDecoder().decode(read.bytes)) as never)
        : undefined;
    if (cost?.state !== "priced" && cost?.state !== "free") {
      return undefined;
    }
    total = cost.state === "priced" ? contracts.addMoney(total, cost.amount) : total;
  }
  return total;
}
/** The header principal of `run`: its `ledger.run.created`'s. */
const principalOf = async (e: Captured, run: contracts.RunRef) =>
  (
    (await eventsOf(e, run)).find((x) => x.kind === "ledger.run.created")?.payload as {
      readonly principal?: string;
    }
  )?.principal;
/** Refuses a trial whose scoring run's header principal is not its subject's (FIX.4 ruling 2; D-FIX.4-1). */
export async function checkPrincipals(
  e: Captured,
  trial: evals.LocalTrial,
): Promise<contracts.Result<string, contracts.Refusal>> {
  const subject = trial.attempts.at(-1)?.run;
  const [s, scored] = [
    subject && (await principalOf(e, subject)),
    await principalOf(e, trial.scoring.run),
  ];
  return s !== undefined && s === scored
    ? contracts.ok(s)
    : contracts.err(
        contracts.refusal("forbidden", "the scoring run's principal is its subject's", [
          "principal",
        ]),
      );
}

/** The job its eval runs: `job` itself, or the runs left after its steps outside (T105e, ADR-462). */
export const evalJobOf = (job: Lv01Job, { outside }: Pick<Lv01Deps, "outside">): Lv01Job =>
  outside ? { ...job, runs: job.runs - outside.steps } : job;

/** The job's leg input: its K runs at GATE-LIVE-0, the route's key its one credential, `PATH` its children's. */
export const lv01Input = (job: Lv01Job, key: string): LegJobInput => ({
  leg: job.leg ?? "LV-01",
  gate: G0,
  cell: job.cell ?? job.leg ?? "LV-01",
  runs: job.runs,
  kind: job.kind,
  minutes: 150,
  target: "api.anthropic.com",
  authorization: "release-g0",
  credentials: [key],
  routeCredential: key,
  childEnvNames: ["PATH"],
  ...(job.rerun ? { rerun: true } : {}),
});

/**
 * Runs `job`: admitted, its engine started, its eval paced one replicate per step; `stop()` ends it,
 * as does a step whose replicate registered no run (FIX.17), and `runs` and `engine` read the job
 * while it runs.
 */
export function runLv01Job(job: Lv01Job, deps: Lv01Deps, hooks: Lv01Hooks = {}) {
  const outside = deps.outside?.steps ?? 0;
  const inEval = evalJobOf(job, deps);
  const pacer = lv01Pacer(
    Array.from({ length: inEval.runs }, (_, i) => {
      const { experiment, cell } = EVAL_CONFIG;
      const trial = evals.trialId({ experiment, cell, case: job.case, replicate: i + 1 });
      return `${trial}.1`;
    }),
  );
  let stopped: contracts.Refusal | undefined;
  // A step whose replicate registered no run, the job's own stop aside, holds the job (FIX.17; ADR-425).
  let runless: contracts.Refusal | undefined;
  let engine: Captured | undefined;
  const stop = () => {
    stopped ??= contracts.refusal("budget_exhausted", "the job's runner timeout stops it", [
      "limits",
      "duration",
    ]);
    pacer.close(stopped);
    const live = pacer.live();
    if (engine && live) {
      const reason = "the LV-01 job was stopped";
      void sessionOf(engine).runs.cancel({
        operationId: `op-${crypto.randomUUID()}`,
        run: live,
        reason,
      } as never);
    }
  };
  const result = (async (): Promise<Lv01Result> => {
    const base = { job, runs: pacer.runs, refused: pacer.refused };
    // The snapshots are bound before the admission, so a refused one leaves no admission open.
    const plan = planLegJob(lv01Input(job, deps.key));
    const snapshots = model.bindSnapshots(deps.prices, deps.capabilities);
    if (!snapshots.ok) {
      return { ...base, admitted: snapshots.error };
    }
    const admitted = "code" in plan ? plan : admitLegJob(plan, deps.admission);
    if ("code" in admitted) {
      return { ...base, admitted };
    }
    const e = (engine = await lv01Engine(
      deps,
      lv01Run(deps, job, pacer, snapshots.value, hooks),
      snapshots.value,
      admitted.plan.ceiling as contracts.Money,
    ));
    const request = lv01Eval(deps, inEval, e);
    let evaluating: Promise<contracts.Result<evals.LocalTaskReport, contracts.Refusal>> | undefined;
    const evaluate = () => {
      if (evaluating === undefined) {
        evaluating = request.ok ? e.composition.eval(request.value) : Promise.resolve(request);
        void evaluating.finally(() => pacer.done());
      }
    };
    if (outside === 0) {
      evaluate();
    }
    const record = await runLegJob(admitted, {
      journal: deps.admission.journal,
      stopPaid: deps.admission.stopPaid,
      clock: deps.now,
      stopped: () => stopped ?? runless,
      step: async (step) => {
        if (deps.outside && step.run <= outside) {
          return deps.outside.step(step);
        }
        evaluate();
        const at = { ...step, run: step.run - outside };
        await pacer.open(at);
        const run = pacer.runs.get(at.run);
        if (run === undefined && stopped === undefined) {
          // The eval ended before this step's run opened: no later run starts, and the job ends stopped
          // with this reason, never `completed`; the step sent nothing, so its cost is USD 0.
          const why = `replicate ${String(at.run)} registered no subject run`;
          runless ??= contracts.refusal("not_admitted", why, ["trial", at.run]);
        }
        const cost = await (deps.spend ?? spendOf)(e, run);
        await hooks.afterRun?.({ job, replicate: at.run, run, engine: e });
        return cost ? { cost } : {};
      },
    });
    pacer.close(
      stopped ?? record.reason ?? contracts.refusal("not_admitted", "the job has ended", ["job"]),
    );
    const report = evaluating && (await evaluating);
    const done: Lv01Result = {
      ...base,
      admitted,
      engine: e,
      record,
      ...(report ? { report } : {}),
    };
    await hooks.afterJob?.(done);
    return done;
  })();
  // The job's runs and engine are read live, while it runs (T101a's resubmission reads them).
  return { stop, result, runs: pacer.runs, engine: () => engine };
}
