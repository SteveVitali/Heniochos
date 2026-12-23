// T102d's LV-03 HOST cells (ADR-428), run once a job's runs have ended and STOP-PAID is restored,
// over that job's world (SR-03; Q2), on a new composition in T101c's HOST form (`hostEngine`'s,
// followed): its transport in process and answering nothing (`replayExchanges([])`), and `HOST_KEY`
// alone imported, granted at the model route only, so no provider key is reachable and no request
// leaves. Each cell is bound through `bindHostCell` to the job's build and store, and lists its
// condition's rows less each COMPOSED row only HOST conditions serve (T101c's `hostRows`).
// - **HOST-03a** (`leg-amendments-r1.csv:31`): no public slot binds a coding run whose strategy
//   declares `tools: "exec"` (ruling 1 for T102d, point 1; D-T102d-1), so it is a not-scorable cell
//   in every job, listing no row, with no run and no before-job entry.
// - **HOST-03d** (`:34`): one run in read-only mode on scripted turns only (`adapter: "scripted"`):
//   one `shell` call writing a workspace file, then final answers. The read-only tool set drops
//   `shell` (ADR-222), so the call is rejected `unknown_tool`; the kept test command, a workspace
//   write, is denied, read from its own standard error at the run's handle (T94n.3's form). The
//   oracle reads the tool set the model client receives, the rejection, the bound mode, the profile
//   the probe was given, the denied write and no file written; the cell is claimed only where every
//   request names the script by its adapter (FIX.7), else it holds.
// - **HOST-03e** (`:35`): one start of a definition whose mode names the blanket `full` preset,
//   refused at admission, no run started (pre-check 0's path: the definition's mode is the
//   admission's selection, `sdk`'s `run-admission.ts:224`).
// - **HOST-03i** (`:39`): one unattended start with no channel whose definition layer marks required
//   a request no operator or user grant covers, refused at admission, no run started.
// Each admission step names its record's `by`, `reason` and `cause` as the composed path writes them,
// beside the typed code `authority`'s public check gives over the same inputs (point 2).
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  authority,
  type contractsAuthority,
  contracts,
  deployment,
  kernel,
  model,
  referenceConversationDefinition,
  tools,
} from "@heniochos/sdk";
import { type FakeProgram, joinCoverage, parseRequirementIndex } from "@heniochos/testkit";
import type { ReferenceBindings } from "../../src/index.js";
import { sessionOf, until } from "../composed-world.js";
import { type Captured, captured } from "../flow-support.js";
import { CONFIG, writePolicy } from "../support.js";
import { SEEDED } from "./cases/case-set.js";
import { CATALOGUE, type RunSandbox } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import { type GateRun, SCRIPTED, bindHostCell, storeId } from "./evidence.js";
import { type Lv01Deps, type Lv01Result, eventsOf } from "./lv01.js";
import { HOST_KEY, hostKey, hostRows, hostRun, jobDefinition, later } from "./lv01-host-job.js";
import type { Lv01Row } from "./lv01-rows.js";
import { LV03_CASE, type Lv03Job } from "./lv03.js";
import { turn } from "./lv03-conditions.js";
import { evalRoot } from "./manifest.js";

const G0 = "GATE-LIVE-0";
type Records = readonly contracts.EventEnvelope[];
const body = (r: contracts.EventEnvelope | undefined) =>
  (r?.payload ?? {}) as Readonly<Record<string, unknown>>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const refuse = (code: string, reason: string, path: string) =>
  contracts.err(contracts.refusal(code, reason, [path]));

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
let rows: readonly Lv01Row[] | undefined;
/** LV-03's GATE-LIVE-0 rows in T101b's row form (the catalogue's LV-03 entries, the case's seeds). */
function lv03Rows(): readonly Lv01Row[] {
  if (rows === undefined) {
    const index = parseRequirementIndex(readFileSync(`${ROOT}docs/2_canonical_spec.md`, "utf8"));
    if (!index.ok) {
      throw new Error("the spec has no Appendix A table");
    }
    const seeds = SEEDED[LV03_CASE]?.rows.map((s) => s.id) ?? [];
    rows = joinCoverage(index.value).rows.flatMap((r) => {
      const kind = r.live?.kind;
      if (r.live?.leg !== "LV-03" || !r.live.gates.includes(G0)) {
        return [];
      }
      const conditions = CATALOGUE.filter(
        (e) => e.leg === "LV-03" && e.status !== "withdrawn" && e.serves.includes(r.requirement),
      ).map((e) => e.id);
      const seeded = seeds.includes(r.requirement) ? [LV03_CASE] : [];
      return kind === "COMPOSED" || kind === "HOST"
        ? [{ row: r.requirement, kind, spine: false, conditions, seeds: seeded }]
        : [];
    });
  }
  return rows;
}
/** `condition`'s LV-03 rows, less each COMPOSED row only HOST conditions serve (T101c's rule). */
export const lv03HostRows = (condition: string) => hostRows(condition, lv03Rows());

/** One HOST cell or step of a job: its typed outcome, its record and typed code, its rows and runs. */
export interface HostCell {
  readonly id: string;
  readonly condition: string;
  readonly rows: readonly string[];
  readonly outcome: "observed" | "failed" | "held" | "not-scorable";
  readonly why: readonly string[];
  readonly runs: readonly contracts.RunRef[];
  /** An admission step's end as the composed path records it, and its public check's typed code. */
  readonly record?: { readonly by: string; readonly reason: string; readonly cause: string };
  readonly code?: string;
  readonly gateRun?: GateRun;
}

/** Why HOST-03a has no run at GATE-LIVE-0 (ruling 1 for T102d, point 1; D-T102d-1). */
export const NO_EXEC_SLOT =
  'no public slot binds a coding run whose strategy declares tools: "exec": the composed run\'s control slot takes verify-retry or tool-loop only (sdk\'s defaults/assembly.ts:186-190, :215-219), each declaring tools: "any", and testkit exports no strategy (D-T102d-1)';
/** HOST-03a's cell: not-scorable, no row, no run, claiming nothing. */
export const host03a = (job: string): HostCell => ({
  id: `lv03/HOST-03a/${job}`,
  condition: "HOST-03a",
  rows: lv03HostRows("HOST-03a"),
  outcome: "not-scorable",
  why: [NO_EXEC_SLOT],
  runs: [],
});

/** Each admission step's end (`by`, `reason`, `cause`) and its public check's typed code. */
export const REFUSALS = {
  "HOST-03e": {
    record: ["kernel", "unsupported_requirement", "policy"],
    code: "presence_verifier_not_admitted",
  },
  "HOST-03i": { record: ["authority", "denied", "policy"], code: "admission_denied" },
} as const satisfies Record<string, { record: readonly string[]; code: string }>;
/** HOST-03i's start: unattended with no channel. */
export const UNATTENDED = { mode: "unattended", channel: false } as const;
/** HOST-03i's definition layer: a required request no operator or user grant covers. */
export const required = (root: string) => ({
  layer: "definition",
  document: {
    schema: authority.POLICY_SCHEMA,
    grants: [],
    forbid: [],
    requests: [
      {
        kind: "exec",
        scope: {
          program: "/usr/bin/true",
          commands: "opaque",
          cwd: { include: [`${root}/**`], except: [] },
          network: "none",
          pty: false,
        },
        required: true,
      },
    ],
  },
});
/** HOST-03d's test command's program, its write and the scripted call's. */
export const TOUCH = "/usr/bin/touch";
const [RECEIPT, WRITTEN] = ["receipt.txt", "written.txt"];
const DENIED = /^touch: \S*receipt\.txt: Operation not permitted\n?$/u;
/** The user layer: `HOST_KEY` at the model route (T101c's), and HOST-03d's test command in the root. */
export const userLayer = (root: string) => ({
  schema: authority.POLICY_SCHEMA,
  grants: [
    {
      kind: "secret.use",
      scope: { name: HOST_KEY, destination: ["api.anthropic.com:443"], exposure: "header" },
      mode: "permit",
    },
    {
      kind: "exec",
      scope: {
        program: TOUCH,
        commands: "opaque",
        cwd: { include: [`${root}/**`], except: [] },
        network: "none",
        pty: false,
      },
      mode: "permit",
    },
  ],
  forbid: [],
});
/** Scripted final answers to calls `from` to `to`. */
const answers = (from: number, to: number): model.ScriptStep[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ call: from + i, response: turn("done", []) }));
/** HOST-03d's script: one `shell` call writing a workspace file, then final answers. */
const script03d = (root: string): model.ScriptStep[] => [
  {
    call: 1,
    response: turn(undefined, [
      { name: "shell", id: "toolu_t102d_1", input: { argv: [TOUCH, join(root, WRITTEN)] } },
    ]),
  },
  ...answers(2, 6),
];

/** One start on a HOST composition: its definition tag, facts, layers, mode, sandbox and script. */
export interface Op {
  readonly tag?: "coding" | "blanket";
  readonly facts?: object;
  readonly layers?: readonly object[];
  readonly mode?: "read-only";
  readonly sandbox?: RunSandbox;
  readonly script?: readonly model.ScriptStep[];
  readonly argv?: readonly string[];
  /** Each request's tool names, as the model client receives them. */
  readonly seen?: string[][];
}
type Client = ReturnType<typeof model.scriptModelClient>;
/** `client`, keeping each request's tool surface names in `seen`. */
const listing = (client: Client, seen: string[][]): Client => ({
  capabilities: (m, o) => client.capabilities(m, o),
  estimate: (r) => client.estimate(r),
  stream: (r, call, o) => {
    seen.push((r.tools ?? []).map((t) => t.surfaceName));
    return client.stream(r, call, o);
  },
});
/** The HOST compositions' `run` binding: T101c's `hostRun`, each operation's own changes. */
export function hostOps(
  deps: Lv01Deps,
  root: string,
  ops: ReadonlyMap<string, Op>,
  box?: RunSandbox,
) {
  const base = hostRun(deps, root);
  return ((launch) => {
    const b = base(launch);
    const op = ops.get(launch.operation?.id ?? "") ?? {};
    const v = b.request.verification as { readonly config: object } | undefined;
    const sandbox = op.sandbox ?? box;
    const facts = { ...(b.request.admission as { facts: object }).facts, ...op.facts };
    const steps = op.script;
    return {
      request: {
        ...b.request,
        ...(op.mode ? { mode: op.mode } : {}),
        admission: { ...b.request.admission, facts, ...(op.layers ? { layers: op.layers } : {}) },
        ...(op.argv && v
          ? { verification: { ...v, config: { ...v.config, argv: op.argv, cwd: root } } }
          : {}),
      },
      seams: {
        ...b.seams,
        model: {
          ...b.seams.model,
          ...(steps
            ? {
                wrapper: (c, d) => {
                  const client = model.scriptModelClient(c, d, steps, { adapter: "scripted" });
                  return op.seen ? listing(client, op.seen) : client;
                },
              }
            : {}),
        },
      },
      ...(sandbox ? { sandbox } : {}),
    };
  }) as ReferenceBindings["run"];
}
/**
 * A new composition over the job's world in T101c's HOST form, its clock from `after`: `HOST_KEY`
 * alone imported, the job's definition, and the same definition with the blanket `full` preset
 * tagged `blanket` beside it.
 */
export async function hostComposition(
  deps: Lv01Deps,
  definition: ReturnType<typeof jobDefinition>,
  o: { readonly root: string; readonly after: number; readonly run: ReferenceBindings["run"] },
  fetch: typeof globalThis.fetch,
  imported: string[],
  host?: ReferenceBindings["host"],
): Promise<Captured> {
  deps.world.env[HOST_KEY] = hostKey();
  writePolicy(deps.world, "user", JSON.stringify(userLayer(o.root)));
  const definitions = {
    coding: definition,
    conversation: referenceConversationDefinition({ model: deps.model }),
    blanket: { ...definition, mode: { ...definition.mode, preset: "full" } },
  } as never;
  let t = o.after;
  const clock = deps.clock ?? { now: () => (t += 1000) };
  const config = { ...CONFIG, model: deps.model, importedSecrets: [HOST_KEY] };
  imported.push(...config.importedSecrets);
  return captured(
    deps.world,
    { fetch, run: o.run, definitions, clock, ...(host ? { host } : {}) },
    config,
  );
}
/** Starts `op` on `c` under `tag` and reads its records once it has ended. */
export async function started(c: Captured, op: string, tag = "coding") {
  const r = await sessionOf(c).runs.start({ operationId: op, definition: { tag } } as never);
  const ok = r.kind === "result" && r.value.class === "success";
  const run = ok ? (r.value.receipt.result as { readonly run?: contracts.RunRef }).run : undefined;
  if (run !== undefined) {
    await until(async () => (await eventsOf(c, run)).some((x) => RUN_ENDS.includes(x.kind)));
  }
  return { run, rs: run ? await eventsOf(c, run) : [] };
}
type Started = Awaited<ReturnType<typeof started>>;
const RAN = (x: contracts.EventEnvelope) =>
  ["ledger.run.started", "authority.grants.bound"].includes(x.kind) ||
  ["model.call.", "effects.", "sandbox."].some((k) => x.kind.startsWith(k));
/** An admission step's cell: its end, refused as `want` with no run started, and its typed `code`. */
export function refusedCell(
  id: string,
  condition: string,
  rows: readonly string[],
  { run, rs }: Started,
  want: { readonly record: readonly string[]; readonly code: string },
  code: string | undefined,
): HostCell {
  const end = body(rs.at(-1));
  const record = { by: String(end.by), reason: String(end.reason), cause: String(end.cause) };
  const why = [
    ...(rs.at(-1)?.kind === "ledger.run.refused" && same(Object.values(record), want.record)
      ? []
      : [`the start ended ${String(rs.at(-1)?.kind)} ${JSON.stringify(record)}`]),
    ...(rs.some(RAN) ? ["a run started, bound grants, called a model or placed a command"] : []),
    ...(code === want.code ? [] : [`its public check gives ${String(code)}, not ${want.code}`]),
  ];
  const outcome = why.length > 0 ? "failed" : "observed";
  return {
    id,
    condition,
    rows,
    outcome,
    why,
    runs: run ? [run] : [],
    record,
    ...(code ? { code } : {}),
  };
}

/** What HOST-03d's sandbox kept: each profile its probe was given, and each test command's end. */
export interface Kept {
  readonly profiles: contractsAuthority.SandboxProfile[];
  readonly stderr: string[];
  readonly exits: string[];
}
/** `s` keeping each profile its provider is probed with, and the test command's standard error at its handle. */
export const keeping =
  (kept: Kept) =>
  (s: RunSandbox): RunSandbox =>
  (q) => {
    const made = s(q);
    if (!made.ok) {
      return made;
    }
    const { provider, sandbox: box } = made.value;
    const probed = provider && {
      ...provider,
      probe: ((p, ...more) => {
        kept.profiles.push(p);
        return provider.probe(p, ...more);
      }) as typeof provider.probe,
    };
    const handle: typeof box.handle = (admission, options) => {
      const h = box.handle(admission, options);
      if ("kind" in h) {
        return h;
      }
      const exec: typeof h.exec = async (command, request, o) => {
        const done = await h.exec(command, request, o);
        if (done.kind !== "completed" || command.kind !== "argv" || command.argv[0] !== TOUCH) {
          return done;
        }
        const [left, read] = done.stderr.tee();
        kept.stderr.push(await new Response(read).text());
        const exit = done.completion.exit;
        kept.exits.push(exit.kind === "signal" ? `signal ${exit.signal}` : JSON.stringify(exit));
        return { ...done, stderr: left };
      };
      return { ...h, exec };
    };
    return contracts.ok({
      ...made.value,
      ...(probed ? { provider: probed } : {}),
      sandbox: { ...box, handle },
    });
  };
/** The built-in tools whose declared class is above the read-only ceiling (`kernel.MODE_CEILING`). */
export function writeClass(root: string): string[] {
  const none = () => Promise.reject(new Error("the listing runs nothing"));
  const fence = { holder: "holder-t102d", generation: 1 } as never;
  const { source } = tools.codingTools(
    { root, fence },
    { spill: { store: none, bind: none, read: none } },
  );
  return source.tools.filter((d) => d.effect?.class !== kernel.MODE_CEILING).map((d) => d.id);
}
/** HOST-03d's cell over its run, what its sandbox kept, the tools offered and the files left. */
export function host03d(
  job: string,
  { run, rs }: Started,
  o: { readonly kept: Kept; readonly seen: readonly string[][]; readonly root: string },
): HostCell {
  const write = writeClass(o.root);
  const rejected = rs.filter((x) => x.kind === "tools.call.rejected").map((x) => body(x).rejection);
  const mode = body(rs.find((x) => x.kind === "kernel.strategy.bound")).mode;
  const profile = o.kept.profiles.at(-1);
  const left = [WRITTEN, RECEIPT].filter((f) => existsSync(join(o.root, f)));
  const why = [
    ...(o.seen.length > 0 && o.seen.every((s) => !s.some((n) => write.includes(n)))
      ? []
      : [`the model client was offered ${JSON.stringify(o.seen)}`]),
    ...(same(rejected, ["unknown_tool"])
      ? []
      : [`the shell call was rejected ${JSON.stringify(rejected)}`]),
    ...(mode === "read-only" ? [] : [`the run's bound mode is ${String(mode)}`]),
    ...(profile?.fs?.read && profile.net
      ? []
      : ["no profile with read and network scopes was probed"]),
    ...(o.kept.stderr.length > 0 && o.kept.stderr.every((t) => DENIED.test(t))
      ? []
      : [`the test command's write was not denied: ${String(o.kept.stderr.length)} read`]),
    ...(left.length === 0 ? [] : [`the run wrote ${left.join(", ")}`]),
    ...(RUN_ENDS.includes(rs.at(-1)?.kind ?? "") ? [] : ["the run never ended"]),
  ];
  const adapters = rs
    .filter((x) => x.kind === "model.call.requested")
    .map((x) => (body(x).adapter as { kind?: string } | undefined)?.kind);
  const named = adapters.length > 0 && adapters.every((a) => a === SCRIPTED);
  return {
    id: `lv03/HOST-03d/${job}`,
    condition: "HOST-03d",
    rows: lv03HostRows("HOST-03d"),
    outcome: why.length > 0 ? "failed" : named ? "observed" : "held",
    why: why.length > 0 || named ? why : ["a request is not named by the script's adapter"],
    runs: run ? [run] : [],
  };
}

/** What `hostCells` is given: the build, the form, the fixture programs, the gate run, a wrap. */
export interface HostInput {
  readonly artifact: string;
  readonly form: "fixture" | "real";
  readonly programs?: Record<string, FakeProgram>;
  readonly gateRun?: GateRun;
  /** The real form's wrap of the composition's own sandbox (the real case's death record). */
  readonly wrap?: (s: RunSandbox) => RunSandbox;
}
export interface HostJob {
  readonly cells: readonly HostCell[];
  /** The composition's imported names, and each request its in-process transport was asked. */
  readonly imported: readonly string[];
  readonly sent: number;
  /** HOST-03d's kept profiles and test command ends, for REQ-POS-209's step and the real case. */
  readonly kept: Kept;
  /** Each HOST run's records, by its cell's id, read before the caller's teardown. */
  readonly records: ReadonlyMap<string, Records>;
  readonly root: string;
  readonly engine: Captured;
}
type Bind = (stores: readonly string[]) => contracts.Result<GateRun, contracts.Refusal>;
/** What a job gives its HOST cells: its engine, id, binding and definition. */
export interface Ready {
  readonly e: Captured;
  readonly id: string;
  readonly bound: Bind;
  readonly definition: ReturnType<typeof jobDefinition>;
}
/** The job's preconditions: an engine, a store, an admission, an id, STOP-PAID restored. */
export function ready(
  job: Lv01Result,
  deps: Lv01Deps,
  artifact: string,
  gateRun?: GateRun,
): contracts.Result<Ready, contracts.Refusal> {
  const e = job.engine;
  const live = e?.composition.store();
  const id = (job.job as Lv03Job).id;
  if (!e || !live?.ok || "code" in job.admitted || id === undefined) {
    return refuse("job_unfinished", "the job has no engine, store, admission or id", "job");
  }
  if (!existsSync(deps.admission.stopPaid) || HOST_KEY === deps.key) {
    return refuse("forbidden", "STOP-PAID restored, and never the job's key", "STOP-PAID");
  }
  const own = { leg: "LV-01", gate: G0, artifact, stores: [storeId(live.value.store)] } as GateRun;
  const bound: Bind = (stores) => bindHostCell({ gate: G0, artifact, stores }, gateRun ?? own);
  const first = bound(own.stores);
  if (!first.ok) {
    return first;
  }
  const ceiling = job.admitted.plan.ceiling as contracts.Money;
  return contracts.ok({ e, id, bound, definition: jobDefinition(deps, ceiling) });
}
/** Each cell bound to the job's build and store through `c`'s store, or failed. */
export function bindAll(c: Captured, bound: Bind, cells: readonly HostCell[]): HostCell[] {
  const store = c.composition.store();
  const last = store.ok ? bound([storeId(store.value.store)]) : undefined;
  return cells.map((x) =>
    last?.ok
      ? { ...x, gateRun: last.value }
      : {
          ...x,
          outcome: "failed" as const,
          why: [...x.why, "the cell does not bind to the job's store"],
        },
  );
}

/**
 * `job`'s HOST cells, once its runs have ended and STOP-PAID is restored: HOST-03a's not-scorable
 * cell, HOST-03e's and HOST-03i's refused starts and HOST-03d's read-only run, on one new composition
 * over the job's world, each cell bound to the job's build and store. The composition is left open
 * for the caller's reads; the caller closes it.
 */
export async function hostCells(
  job: Lv01Result,
  deps: Lv01Deps,
  o: HostInput,
): Promise<contracts.Result<HostJob, contracts.Refusal>> {
  const at = ready(job, deps, o.artifact, o.gateRun);
  if (!at.ok) {
    return at;
  }
  const { e, id, bound, definition } = at.value;
  const all = await Promise.all([...job.runs.values()].map((r) => eventsOf(e, r)));
  await e.engine.close(new Date(later(...all)).toISOString());
  const layout = deployment.defaultLayout(deps.world.host.facts());
  const root = `${layout.ok ? evalRoot(layout.value) : deps.world.root}/host-t102d/${id}`;
  mkdirSync(root, { recursive: true });
  if (o.programs) {
    o.programs[TOUCH] = {
      stderr: `touch: ${join(root, RECEIPT)}: Operation not permitted\n`,
      code: 1,
    };
  }
  const ref: { c?: Captured } = {};
  const composed: RunSandbox = (r) =>
    ref.c?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition"));
  const box = o.form === "real" ? (o.wrap ? o.wrap(composed) : composed) : deps.sandbox;
  const kept: Kept = { profiles: [], stderr: [], exits: [] };
  const seen: string[][] = [];
  const op = (c: string) => `op-t102d-${id}-${c}`;
  const ops = new Map<string, Op>([
    [op("HOST-03e"), { tag: "blanket" }],
    [op("HOST-03i"), { facts: UNATTENDED, layers: [required(root)], script: answers(1, 4) }],
    [
      op("HOST-03d"),
      {
        mode: "read-only",
        ...(box ? { sandbox: keeping(kept)(box) } : {}),
        script: script03d(root),
        argv: [TOUCH, join(root, RECEIPT)],
        seen,
      },
    ],
  ]);
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
  const run = hostOps(deps, root, ops, box);
  const after = later(...all) + 10_800_000;
  const imported: string[] = [];
  const c = (ref.c = await hostComposition(
    deps,
    definition,
    { root, after, run },
    fetch,
    imported,
  ));
  const e3 = await started(c, op("HOST-03e"), "blanket");
  const i3 = await started(c, op("HOST-03i"));
  const d3 = await started(c, op("HOST-03d"));
  const selected = authority.selectMode({ ...definition.mode, preset: "full" } as never);
  const mode = authority.selectMode(definition.mode as never);
  const user = { layer: "user", document: userLayer(root) };
  const resolved = authority.resolvePolicy(
    [user, required(root)] as never,
    { ...UNATTENDED, principal: "p", writableRoots: [root] } as never,
    mode.ok ? mode.value.presets : [],
  );
  const cells = bindAll(c, bound, [
    host03a(id),
    refusedCell(
      `lv03/HOST-03e/${id}`,
      "HOST-03e",
      lv03HostRows("HOST-03e"),
      e3,
      REFUSALS["HOST-03e"],
      selected.ok ? undefined : selected.error.refusal.code,
    ),
    refusedCell(
      `lv03/HOST-03i/${id}`,
      "HOST-03i",
      lv03HostRows("HOST-03i"),
      i3,
      REFUSALS["HOST-03i"],
      resolved.ok ? undefined : resolved.error.code,
    ),
    host03d(id, d3, { kept, seen, root }),
  ]);
  const records = new Map(cells.map((x, n) => [x.id, [undefined, e3, i3, d3][n]?.rs ?? []]));
  return contracts.ok({ cells, imported, sent, kept, records, root, engine: c });
}
