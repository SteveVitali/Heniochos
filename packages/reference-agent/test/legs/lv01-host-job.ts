// T101c's LV-01 HOST cells that ride each job (ADR-412), run by `perJobCells` once the job's last run has
// ended and STOP-PAID is restored, over the job's own definition, composed build, store and usage. None
// adds a model run.
// - **HOST-01h** (`leg-amendments-r1.csv:2`): the job's definition, bound to the build's implementation
//   digests, compiled through `compose`'s public `toPlan` to the job's recorded plan. Each covered input
//   moves the digest, one at a time: the adapter identity (`testkit`'s fake model's, which has no
//   implementation digest), one config value, the envelope, and the policy, sandbox, workspace and
//   profile digests. `haiku.ts`'s table and snapshot, and an altered copy of each, are recorded beside
//   the digest and never move it. Tool-loop and verify-retry differ only in the strategy instance; a
//   wraps cycle, a missing `requires` target and a duplicate instance are refused with typed issues and
//   paths; one undigested component is `identified: false`.
// - **HOST-01i** (`:3`): attempt 1 is a run whose binding leaves `seams.decisions` unbound, so no tools
//   plane is bound and verify-retry's `tools: "any"` is unmet: `refused/unsupported_requirement`, with
//   no other strategy (worker ruling 1 for T101c). Attempts 2 to 4 have no C0 path through `runs/start`,
//   each a not-scorable cell listing its row alone (D-T101c-1).
// - **HOST-01j** (`:4`): three runs on scripted turns only (FIX.7's slot, `adapter: "scripted"`): on
//   HOST-01h's undigested plan (a host port that reports no digest for one kind), with `shell`'s
//   per-call classifier throwing (`seams.registry`), and with the decision facts throwing.
// - **HOST-01t** (`:14`): each sent call's recorded usage priced by `model`'s `priceCall` against an
//   expired copy of `haiku.ts`'s record keyed to the job's model: `unpriced/price_expired`.
// Every composition here is new, over the job's store: its transport is in process and answers nothing
// (`replayExchanges([])`), and its one imported secret is a fake made at run time under a HOST-only name
// (worker ruling 2 for T101c), so no request leaves and no real key is reachable. T101b's per-job checks
// then re-read the store. A cell lists its condition's rows less each COMPOSED row only HOST conditions
// serve (ruling 3 for T101, point 2): HOST-01t's cell is then a scope record.
import { existsSync, mkdirSync } from "node:fs";
import {
  authority,
  budget,
  compose,
  contracts,
  deployment,
  model,
  referenceCodingDefinition,
  referenceConversationDefinition,
  strategies,
  tools,
  verify,
} from "@heniochos/sdk";
import { createFakeModel } from "@heniochos/testkit";
import type { ReferenceBindings } from "../../src/index.js";
import { sessionOf, until, verification } from "../composed-world.js";
import { type Captured, captured } from "../flow-support.js";
import { CONFIG, writePolicy } from "../support.js";
import { CATALOGUE } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import { type GateRun, type LegBuild, SCRIPTED, bindHostCell, storeId } from "./evidence.js";
import { HAIKU_CAPABILITIES, HAIKU_PRICE, HAIKU_PRICES } from "./haiku.js";
import { type Lv01Deps, type Lv01Result, eventsOf } from "./lv01.js";
import { type JobChecks, type JobScans, afterJobChecks } from "./lv01-checks.js";
import { CHANGED } from "./lv01-conditions.js";
import { lv01Rows } from "./lv01-rows.js";
import { evalRoot } from "./manifest.js";

const G0 = "GATE-LIVE-0";
type Records = readonly contracts.EventEnvelope[];
type Plan = compose.CodePlan;
type Component = compose.PlanComponent;
const body = <T>(r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Partial<T>;
const h = (s: string) => contracts.unwrap(contracts.digest(`T101c ${s}`), "t101c");
/** One HOST cell of a job: its condition (HOST-01i's attempt), typed outcome, listed rows and runs. */
export interface HostCell {
  readonly condition: `HOST-01${"h" | "i" | "j" | "t" | "c" | "p" | "q" | "s" | "v"}`;
  readonly attempt?: "children" | "envelope" | "store" | "capability";
  readonly outcome: "observed" | "failed" | "not-scorable";
  readonly why: readonly string[];
  readonly rows: readonly string[];
  readonly runs: readonly contracts.RunRef[];
}
export const cell = (c: Omit<HostCell, "outcome">, notScorable = false): HostCell => ({
  ...c,
  outcome: notScorable ? "not-scorable" : c.why.length ? "failed" : "observed",
});
/** `condition`'s rows, less each COMPOSED row only HOST conditions serve (ruling 3, point 2). */
export function hostRows(condition: string, rows = lv01Rows()): string[] {
  const host = (c: string) => CATALOGUE.find((e) => e.id === c)?.kind === "HOST";
  return rows
    .filter((r) => r.binding === undefined && r.conditions.includes(condition))
    .filter((r) => r.kind === "HOST" || r.seeds.length > 0 || !r.conditions.every(host))
    .map((r) => r.row);
}
/** The job's coding definition as T101's `lv01Engine` builds it: its envelope, its snapshots beside. */
export function jobDefinition(deps: Lv01Deps, ceiling: contracts.Money) {
  const coding = referenceCodingDefinition({ model: deps.model });
  const envelope = { profile: "default@1", set: { budget: { cost_usd: ceiling.amount } } } as never;
  const beside = contracts.unwrap(model.bindSnapshots(deps.prices, deps.capabilities), "t101c");
  const bound = { ...coding.plan.bindings, envelope };
  const plan = { ...coding.plan, bindings: bound, beside: beside.bindings };
  return { ...coding, settings: { ...coding.settings, envelope }, plan };
}

/** HOST-01h's and HOST-01j's undigested component, the compaction strategy, by its name. */
const UNDIGESTED = "compact";
const toPlan = (p: Plan) =>
  compose.toPlan(p, { resolveEnvelope: budget.resolveExecutionEnvelope, production: true });
/** `p`'s components bound to `digests` by kind, but `drop`. */
const digested = (p: Plan, digests: Readonly<Record<string, string>>, drop?: string): Plan => ({
  ...p,
  components: p.components.map((c) => {
    const d = c.name === drop ? undefined : digests[c.declaration.kind];
    return d === undefined ? c : { ...c, implDigest: d as contracts.Digest };
  }),
});
const component = (p: Plan, name: string, f: (c: Component) => object): Plan => ({
  ...p,
  components: p.components.map((c) => (c.name === name ? (f(c) as Component) : c)),
});
const declared = (more: object) => (c: Component) => ({
  ...c,
  declaration: { ...c.declaration, ...more },
});
const bind = (p: Plan, more: (b: Plan["bindings"]) => object): Plan => ({
  ...p,
  bindings: { ...p.bindings, ...more(p.bindings) } as Plan["bindings"],
});
/** `testkit`'s fake model adapter's identity, read from its first event. */
async function fakeAdapter(): Promise<object> {
  const fake = createFakeModel({ scope: CONFIG.scope, turns: [{ text: "" }] } as never);
  for await (const first of fake.stream({ output: { maxTokens: 1 } } as never, {} as never)) {
    return (first as { readonly adapter: object }).adapter;
  }
  return {};
}
const NA = { unavailable: true };
/** A `heniochos/profile-binding@1`, every digest a T101c label: HOST-01h's profile input. */
const PROFILE = {
  id: "lv01-host-01h",
  version: "0.1.0",
  behaviorDigest: h("profile"),
  domain: {
    ...{ provider: "anthropic", requestedModel: "claude-haiku-5-5", endpoint: "anthropic" },
    ...{ immutableSnapshot: NA, upstream: NA, route: h("route"), adapter: h("adapter") },
    dialect: { id: "anthropic-messages", revision: "1" },
    capabilityEvidence: h("evidence"),
    effectiveDefaults: h("defaults"),
    requestConfig: h("request"),
    identityAssurance: "declared-route",
  },
  ...{ capabilityBinding: h("binding"), compiledOverlay: h("overlay") },
  ...{ componentClosure: h("closure"), rules: [] },
};
/** HOST-01h's covered inputs, each one change to the job's plan. */
export const covered = (adapter: object): Readonly<Record<string, (p: Plan) => Plan>> => ({
  adapter: (p) => bind(p, (b) => ({ model: { ...b.model, adapter } })),
  config: (p) => component(p, UNDIGESTED, (c) => ({ ...c, config: { ...c.config, ...CHANGED } })),
  envelope: (p) => bind(p, () => ({ envelope: { profile: "default@1", set: { budget: {} } } })),
  policy: (p) => bind(p, (b) => ({ authority: { ...b.authority, policyDigest: h("policy") } })),
  sandbox: (p) => bind(p, (b) => ({ sandbox: { ...b.sandbox, configDigest: h("sandbox") } })),
  workspace: (p) => bind(p, (b) => ({ sandbox: { ...b.sandbox, workspaceManifest: h("ws") } })),
  profile: (p) => bind(p, () => ({ profile: PROFILE })),
});
/** HOST-01h's refused definitions, by the issue code each refusal names. */
export const REFUSED: Readonly<Record<string, (p: Plan) => Plan>> = {
  // A second member of the compaction chain: each wraps the other.
  ordering_cycle: (p) => {
    const c = p.components.find((x) => x.name === UNDIGESTED) as Component;
    const kind = "@heniochos/context#t101cCycle";
    const second = {
      ...declared({ kind, ordering: { wraps: [c.declaration.kind] } })(c),
      name: "cycle",
    };
    const first = component(p, UNDIGESTED, declared({ ordering: { wraps: [kind] } }));
    return { ...first, components: [...first.components, second] };
  },
  requires_missing: (p) =>
    component(p, UNDIGESTED, declared({ ordering: { requires: ["@heniochos/absent#part"] } })),
  duplicate_instance: (p) => ({
    ...p,
    components: [...p.components, ...p.components.filter((c) => c.name === UNDIGESTED)],
  }),
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * HOST-01h over the job's source plan `raw` bound to the build's `digests`, `recorded` the plan digest
 * the job's runs recorded: its cell, and the undigested plan's digest.
 */
export async function host01h(
  raw: Plan,
  digests: Readonly<Record<string, string>>,
  recorded: unknown,
) {
  const why: string[] = [];
  const p = digested(raw, digests);
  const base = toPlan(p);
  const at = base.ok && base.value.plan.identified ? base.value.planDigest : undefined;
  if (at === undefined || at !== recorded) {
    why.push("the job's definition compiles to another plan than its runs recorded");
  }
  for (const [name, vary] of Object.entries(covered(await fakeAdapter()))) {
    const v = toPlan(vary(p));
    why.push(...(v.ok && v.value.planDigest !== at ? [] : [`${name}: the digest does not move`]));
  }
  // haiku.ts's table and snapshot, and an altered copy of each: beside the digest, never in it.
  const price = { ...HAIKU_PRICE, validFrom: "2026-12-21T18:07:12Z" };
  const caps = { ...HAIKU_CAPABILITIES, limits: { contextTokens: 1, maxOutputTokens: 1 } };
  for (const [prices, snapshot] of [
    [HAIKU_PRICES, HAIKU_CAPABILITIES],
    [{ entries: [price], digest: model.priceTableDigest([price]) }, HAIKU_CAPABILITIES],
    [HAIKU_PRICES, caps],
  ] as const) {
    const beside = contracts.unwrap(model.bindSnapshots(prices, [snapshot]), "t101c").bindings;
    const v = toPlan({ ...p, beside });
    const kept = v.ok ? v.value.binding.bindings : {};
    if (!v.ok || v.value.planDigest !== at || !same(kept, { ...kept, ...beside })) {
      why.push("the price table or snapshot moves the digest, or is not recorded beside it");
    }
  }
  const { toolLoop, verifyRetry } = strategies;
  const looped = toPlan(
    component(p, "control", (c) => ({
      ...declared({ kind: toolLoop.id, version: toolLoop.version, knobs: [...toolLoop.knobs] })(c),
      implDigest: digests[toolLoop.id],
    })),
  );
  const strategy = [toolLoop.id, verifyRetry.id];
  const rest = (r: typeof base) =>
    r.ok && [
      r.value.plan.bindings,
      r.value.plan.instances.filter((i) => !strategy.includes(i.identity.kind)),
    ];
  if (!looped.ok || looped.value.planDigest === at || !same(rest(looped), rest(base))) {
    why.push("tool-loop's plan and verify-retry's differ beyond the strategy binding");
  }
  for (const [code, refuse] of Object.entries(REFUSED)) {
    const r = toPlan(refuse(p));
    if (r.ok || !r.error.some((i) => i.code === code && i.path.length > 0)) {
      why.push(`${code}: not refused with its typed issue and path`);
    }
  }
  const undigested = toPlan(digested(raw, digests, UNDIGESTED));
  if (!undigested.ok || undigested.value.plan.identified) {
    why.push("the plan with an undigested component is not identified: false");
  }
  const made = cell({ condition: "HOST-01h", why, rows: hostRows("HOST-01h"), runs: [] });
  return { cell: made, undigested: undigested.ok ? undigested.value.planDigest : undefined };
}

/** HOST-01t's expired copy, synthetic test data and never a real price: before the fixture clock. */
export const EXPIRED = { validFrom: "2025-12-01T00:00:00Z", validUntil: "2025-12-31T00:00:00Z" };
/**
 * HOST-01t: each sent call's recorded usage (a call naming the script is never sent) priced through
 * `priceCall` against `haiku.ts`'s record keyed to `ref`, the job's model, with `validity`.
 */
export async function host01t(
  e: Captured,
  records: ReadonlyMap<contracts.RunRef, Records>,
  ref: { readonly endpoint: string; readonly model: string },
  validity = EXPIRED,
): Promise<HostCell> {
  const copy = { ...HAIKU_PRICE, key: { ...ref }, ...validity };
  const table = { entries: [copy], digest: model.priceTableDigest([copy]) };
  const store = e.composition.store();
  const why = model.checkPriceTable(table).ok && store.ok ? [] : ["the copy is no price table"];
  const read: string[] = [];
  const key = (x: contracts.EventEnvelope) =>
    JSON.stringify([body<{ call: 0 }>(x).call, body<{ attempt: 0 }>(x).attempt]);
  for (const [run, rs] of records) {
    const sent = new Set(
      rs
        .filter((x) => x.kind === "model.call.requested")
        .filter((x) => body<{ adapter: { kind: string } }>(x).adapter?.kind !== SCRIPTED)
        .map(key),
    );
    for (const x of rs.filter((r) => r.kind === "model.call.completed" && sent.has(key(r)))) {
      const at = body<{ usage: never }>(x).usage;
      const bytes = at && store.ok ? await store.value.ledger.reader.content(at) : undefined;
      const text = bytes?.state === "ok" ? new TextDecoder().decode(bytes.bytes) : "{}";
      const usage = JSON.parse(text) as Parameters<typeof model.priceCall>[0];
      const enforcement = { stream: { kind: "run", ref: run }, seq: x.seq, hash: x.hash } as never;
      const cost = model.effectiveCost(
        model.priceCall(usage, table, ref, { at: x.at, enforcement }),
      );
      read.push(cost.state === "unpriced" ? `unpriced/${cost.reason}` : cost.state);
    }
  }
  why.push(...read.filter((r) => r !== "unpriced/price_expired").map((r) => `a call read ${r}`));
  why.push(...(read.length ? [] : ["the job recorded no sent call's usage"]));
  return cell({ condition: "HOST-01t", why, rows: hostRows("HOST-01t"), runs: [] });
}

/** HOST-01i's attempts with no C0 path through `runs/start` (D-T101c-1): each row, and why. */
export const NO_C0_PATH = {
  envelope: [
    "REQ-DX-140",
    "no runs/start compares a recorded effectiveEnvelope with the plan's: the kernel records the plan's own",
  ],
  store: [
    "REQ-ARCH-902",
    "no runs/start admits a part's StoreProfile feature, and the SQLite store declares every capability",
  ],
  capability: [
    "REQ-KRN-328",
    "no RunSettings field or runs/start path reads a model capability; only the snapshot's own check does",
  ],
} as const;
/** HOST-01i from attempt 1's run: refused `unsupported_requirement` by the kernel, verify-retry alone. */
export function host01i(rs: Records, run: contracts.RunRef | undefined): HostCell[] {
  const end = rs.at(-1);
  const out = body<{ by: string; reason: string }>(end);
  const bound = rs
    .filter((x) => x.kind === "kernel.strategy.bound")
    .map((x) => body<{ id: string }>(x).id);
  const why = [
    ...(end?.kind === "ledger.run.refused" && out.by === "kernel"
      ? []
      : [`ended ${String(end?.kind)}`]),
    ...(out.reason === "unsupported_requirement" ? [] : [`refused ${String(out.reason)}`]),
    ...(same(bound, [strategies.verifyRetry.id]) ? [] : [`bound ${bound.join(", ")}`]),
    ...(rs.some((x) => x.kind.startsWith("model.call.")) ? ["it reached a model call"] : []),
  ];
  // The snapshot's own check refuses the unsupported capability; no runs/start path reads it.
  const own = model.checkNeeds(HAIKU_CAPABILITIES, ["reasoning:budget"]);
  const runs = run ? [run] : [];
  return [
    cell({ condition: "HOST-01i", attempt: "children", why, rows: hostRows("HOST-01i"), runs }),
    ...(["envelope", "store", "capability"] as const).map((attempt) => {
      const [row, reason] = NO_C0_PATH[attempt];
      const checked =
        attempt === "capability" ? [`checkNeeds: ${own.ok ? "ok" : own.error.code}`] : [];
      return cell(
        { condition: "HOST-01i", attempt, why: [reason, ...checked], rows: [row], runs: [] },
        true,
      );
    }),
  ];
}

/** HOST-01j's script: one read-only `shell` call, declaring one token in and out; later requests run past it. */
const SCRIPT: readonly model.ScriptStep[] = [
  {
    call: 1,
    response: model.scriptedToolCall({
      call: "toolu_t101c_1",
      name: "shell",
      argumentsJson: JSON.stringify({ argv: ["ls"] }),
      model: "scripted",
      usage: {
        input_tokens: 1,
        output_tokens: 1,
        cache_read_input_tokens: 0,
        cache_creation_input_tokens: 0,
      },
    }),
  },
];
/** The host runs, by operation: HOST-01i's attempt 1 and HOST-01j's three. */
export const OPS = {
  children: "op-t101c-host-01i-1",
  undigested: "op-t101c-host-01j-undigested",
  classifier: "op-t101c-host-01j-classifier",
  fault: "op-t101c-host-01j-fault",
} as const;
/** The HOST compositions' one imported secret's name, and its fake value, made at run time. */
export const HOST_KEY = "LV01_HOST_FAKE_KEY";
export const hostKey = () => contracts.fakeCredential("anthropic-api-key", 101);
/** The built-in registry with `shell`'s per-call classifier throwing: its declared class, and the registry. */
function throwing(root: string) {
  const none = () => Promise.reject(new Error("the registry's own built-ins run nothing"));
  const fence = { holder: "holder-t101c", generation: 1 } as never;
  const source = tools.codingTools(
    { root, fence },
    { spill: { store: none, bind: none, read: none } },
  ).source;
  const classify = () => {
    throw new Error("HOST-01j: the classifier throws");
  };
  const listed = source.tools.map((d) =>
    d.id === "shell" ? { ...d, effect: { ...d.effect, classify } } : d,
  ) as typeof source.tools;
  const declaredClass = source.tools.find((d) => d.id === "shell")?.effect?.class;
  const registry = tools.createToolRegistry([{ ...source, tools: listed }]);
  return { declaredClass, registry: contracts.unwrap(registry, "t101c") };
}
/** The HOST compositions' `run` binding: every run scripted, each operation's one changed part. */
export function hostRun(deps: Lv01Deps, root: string, registry?: tools.ToolRegistry) {
  const snapshots = contracts.unwrap(model.bindSnapshots(deps.prices, deps.capabilities), "t101c");
  const kind = verify.TEST_COMMAND_KIND;
  const task = verification(root);
  // Its test command names the build's implementation, as the eval path's does.
  const implDigest = deps.world.host.implDigests([kind]).digests[kind];
  const facts = { mode: "unattended", channel: false, writableRoots: [root] };
  const fault = () => {
    throw new Error("HOST-01j: the decision point's fault");
  };
  return ((launch) => {
    const op = launch.operation?.id;
    return {
      request: {
        limits: deps.limits,
        placement: { id: "exec-lv01-host", workspace: [root] },
        admission: { facts: { ...facts, principal: launch.principal } } as never,
        verification: { ...task, config: { ...task.config, implDigest } } as never,
      },
      seams: {
        // Attempt 1 binds no decision inputs, so its run has no tools plane.
        ...(op === OPS.children ? {} : { decisions: op === OPS.fault ? { facts: fault } : {} }),
        ...(op === OPS.classifier && registry ? { registry } : {}),
        tariff: () => deps.tariff as never,
        model: {
          endpoint: deps.model.endpoint,
          prices: snapshots.prices,
          capabilities: snapshots.capabilities,
          wrapper: (c, d) => model.scriptModelClient(c, d, SCRIPT, { adapter: "scripted" }),
        },
      },
      ...(deps.sandbox ? { sandbox: deps.sandbox } : {}),
    };
  }) as ReferenceBindings["run"];
}
/** A new composition over the job's store and `definition`, its clock after `after`, importing `HOST_KEY` alone. */
export function hostEngine(
  deps: Lv01Deps,
  more: Pick<ReferenceBindings, "fetch" | "run"> & { readonly host?: ReferenceBindings["host"] },
  definition: ReturnType<typeof jobDefinition>,
  after: number,
  imported: string[],
): Promise<Captured> {
  deps.world.env[HOST_KEY] = hostKey();
  const grant = {
    kind: "secret.use",
    scope: { name: HOST_KEY, destination: ["api.anthropic.com:443"], exposure: "header" },
    mode: "permit",
  };
  const policy = { schema: authority.POLICY_SCHEMA, grants: [grant], forbid: [] };
  writePolicy(deps.world, "user", JSON.stringify(policy));
  const definitions = {
    coding: definition,
    conversation: referenceConversationDefinition({ model: deps.model }),
  } as never;
  let t = after;
  const clock = deps.clock ?? { now: () => (t += 1000) };
  const config = { ...CONFIG, model: deps.model, importedSecrets: [HOST_KEY] };
  imported.push(...config.importedSecrets);
  return captured(deps.world, { ...more, definitions, clock }, config);
}
/** Starts `op`'s run on `c` and reads it back once it has ended. */
async function ran(c: Captured, op: string) {
  const r = await sessionOf(c).runs.start({
    operationId: op,
    definition: { tag: "coding" },
  } as never);
  const ok = r.kind === "result" && r.value.class === "success";
  const run = ok ? (r.value.receipt.result as { readonly run: contracts.RunRef }).run : undefined;
  if (run !== undefined) {
    await until(async () => (await eventsOf(c, run)).some((x) => RUN_ENDS.includes(x.kind)));
  }
  return { run, rs: run ? await eventsOf(c, run) : [] };
}
type Ran = Awaited<ReturnType<typeof ran>>;
const decided = (rs: Records) =>
  body<{ effectClass: string }>(
    rs.find(
      (x) =>
        x.kind === "authority.decision.recorded" &&
        body<{ subject: string }>(x).subject === "effect",
    ),
  ).effectClass;
/** HOST-01j over its three runs, each named by the script's adapter and minted the HOST key alone. */
export function host01j(
  runs: Readonly<Record<"undigested" | "classifier" | "fault", Ran>>,
  o: { readonly undigested: string | undefined; readonly declaredClass: string | undefined },
): HostCell {
  const why: string[] = [];
  for (const [name, { run, rs }] of Object.entries(runs)) {
    const named = rs.some(
      (x) =>
        x.kind === "model.call.requested" &&
        body<{ adapter: { kind: string } }>(x).adapter?.kind === SCRIPTED,
    );
    const minted = rs
      .filter((x) => x.kind === "secrets.placement.minted")
      .flatMap((x) => body<{ bindings: { secret: string }[] }>(x).bindings ?? [])
      .map((b) => b.secret);
    if (
      !run ||
      !named ||
      !RUN_ENDS.includes(rs.at(-1)?.kind ?? "") ||
      !same([...new Set(minted)], [HOST_KEY])
    ) {
      why.push(
        `${name}: no run ended on scripted turns, named by the script, minted the HOST key alone`,
      );
    }
  }
  for (const name of ["undigested", "classifier"] as const) {
    const failed = runs[name].rs.filter((x) => x.kind === "model.call.failed");
    if (!failed.some((x) => body<{ error: { class: string } }>(x).error?.class === "transport")) {
      why.push(`${name}: the request past its script did not fail on the in-process transport`);
    }
  }
  const plan = body<{ binding: { planDigest: string; identified: boolean } }>(
    runs.undigested.rs.find((x) => x.kind === "compose.plan.bound"),
  ).binding;
  if (plan?.identified !== false || plan.planDigest !== o.undigested) {
    why.push("the undigested run's plan is not HOST-01h's identified: false plan");
  }
  // The classifier's warning is not recorded: its call is decided at the declared class, the real one's lower.
  const [thrown, real] = [decided(runs.classifier.rs), decided(runs.undigested.rs)];
  if (thrown !== o.declaredClass || real === thrown) {
    why.push(
      `the throwing classifier's call was decided ${String(thrown)}, the real one's ${String(real)}`,
    );
  }
  const end = body<{ reason: string; cause: string }>(runs.fault.rs.at(-1));
  if (
    runs.fault.rs.at(-1)?.kind !== "ledger.run.failed" ||
    !same([end.reason, end.cause], ["seam_fault", "infrastructure"])
  ) {
    why.push(`the faulting decision point ended ${JSON.stringify(end)}`);
  }
  const all = Object.values(runs).flatMap((r) => (r.run ? [r.run] : []));
  return cell({ condition: "HOST-01j", why, rows: hostRows("HOST-01j"), runs: all });
}

/** What `perJobCells` is given beside the job: the build, T101b's injected scans, and the gate run. */
export interface HostJobInput {
  readonly build: LegBuild;
  readonly scans: JobScans;
  /** The gate run each cell binds to (SR-03): by default the job's own build and store. */
  readonly gateRun?: GateRun;
}
export interface HostJob {
  /** The cells listing rows; `scope` those whose rows all read `not-run` at G0 (HOST-01t's). */
  readonly cells: readonly HostCell[];
  readonly scope: readonly HostCell[];
  /** T101b's per-job checks, run again after HOST-01j's writes, and the job read through the last composition. */
  readonly checks: JobChecks;
  readonly result: Lv01Result;
  /** The HOST compositions' imported names, and each request their transport was asked (all refused in process). */
  readonly imported: readonly string[];
  readonly sent: number;
}
const refuse = (code: string, reason: string, path: string) =>
  contracts.err(contracts.refusal(code, reason, [path]));
/** An instant an hour after the latest of `records`, on the composition's own clock. */
export const later = (...records: Records[]) =>
  Math.max(0, ...records.flat().map((x) => Date.parse(x.at))) + 3_600_000;

/**
 * The job's HOST cells, once its last run has ended and STOP-PAID is restored: each bound to the job's
 * build and store (`bindHostCell`), every composition new over that store, with an in-process transport
 * that answers nothing and the HOST-only fake key; then T101b's per-job checks again.
 */
export async function perJobCells(
  job: Lv01Result,
  deps: Lv01Deps,
  input: HostJobInput,
): Promise<contracts.Result<HostJob, contracts.Refusal>> {
  const e = job.engine;
  const live = e?.composition.store();
  if (!e || !live?.ok || "code" in job.admitted) {
    return refuse(
      "job_unfinished",
      `the ${job.job.case} job has no engine, store or admission`,
      "job",
    );
  }
  if (!existsSync(deps.admission.stopPaid)) {
    return refuse("forbidden", "the job's HOST cells run once STOP-PAID is restored", "STOP-PAID");
  }
  if (HOST_KEY === deps.key) {
    return refuse("forbidden", "the HOST key is never the job's", "key");
  }
  const { artifact } = input.build;
  const own = { leg: "LV-01", gate: G0, artifact, stores: [storeId(live.value.store)] } as const;
  const bound = (stores: readonly string[]) =>
    bindHostCell({ gate: G0, artifact, stores }, input.gateRun ?? own);
  const first = bound(own.stores);
  if (!first.ok) {
    return first;
  }
  const records = new Map<contracts.RunRef, Records>();
  for (const run of job.runs.values()) {
    records.set(run, await eventsOf(e, run));
  }
  const all = [...records.values()];
  const recorded = body<{ binding: { planDigest: string } }>(
    all[0]?.find((x) => x.kind === "compose.plan.bound"),
  ).binding?.planDigest;
  const coding = jobDefinition(deps, job.admitted.plan.ceiling as contracts.Money);
  const kinds = [...coding.plan.components.map((c) => c.declaration.kind), strategies.toolLoop.id];
  const digests = deps.world.host.implDigests(kinds).digests;
  const t = await host01t(e, records, deps.model);
  const h1 = await host01h(coding.plan, digests, recorded);
  await e.engine.close(new Date(later(...all)).toISOString());
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
  const layout = deployment.defaultLayout(deps.world.host.facts());
  // The host runs' own empty root: the instruction compile reads the whole of a run's root.
  const root = `${layout.ok ? evalRoot(layout.value) : deps.world.root}/host`;
  mkdirSync(root, { recursive: true });
  const { declaredClass, registry } = throwing(root);
  const run = hostRun(deps, root, registry);
  // The undigested run: a host port reporting no digest for the compaction kind.
  const drop = coding.plan.components.find((c) => c.name === UNDIGESTED)?.declaration.kind;
  const port = deps.world.host;
  const host = {
    ...port,
    implDigests: (k: readonly string[]) => {
      const r = port.implDigests(k);
      return {
        ...r,
        digests: Object.fromEntries(Object.entries(r.digests).filter(([x]) => x !== drop)),
      };
    },
  };
  const imported: string[] = [];
  const a = await hostEngine(deps, { fetch, run, host }, coding, later(...all), imported);
  const undigested = await ran(a, OPS.undigested);
  await a.engine.close(new Date(later(undigested.rs)).toISOString());
  const b = await hostEngine(deps, { fetch, run }, coding, later(undigested.rs), imported);
  const children = await ran(b, OPS.children);
  const j = {
    undigested,
    classifier: await ran(b, OPS.classifier),
    fault: await ran(b, OPS.fault),
  };
  const store = b.composition.store();
  const cellsBound = store.ok ? bound([storeId(store.value.store)]) : first;
  if (!cellsBound.ok) {
    return cellsBound;
  }
  const made = [
    h1.cell,
    ...host01i(children.rs, children.run),
    host01j(j, { undigested: h1.undigested, declaredClass }),
    t,
  ];
  const checks = afterJobChecks(input.scans);
  const result = { ...job, engine: b };
  await checks.afterJob(result);
  return contracts.ok({
    cells: made.filter((c) => c.rows.length > 0),
    scope: made.filter((c) => c.rows.length === 0),
    checks: checks.jobs[0] as JobChecks,
    result,
    imported,
    sent,
  });
}
