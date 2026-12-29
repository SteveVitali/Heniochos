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
  compositionRoots,
  type contractsAuthority,
  contracts,
  contractsCompute,
  deployment,
  egress,
  kernel,
  model,
  referenceConversationDefinition,
  tools,
} from "@heniochos/sdk";
import {
  type FakeProgram,
  createFakeProbe,
  joinCoverage,
  parseRequirementIndex,
} from "@heniochos/testkit";
import type { ReferenceBindings } from "../../src/index.js";
import { sessionOf, until } from "../composed-world.js";
import { type Captured, type CompositionWatch, captured } from "../flow-support.js";
import { CONFIG, writePolicy } from "../support.js";
import { SEEDED } from "./cases/case-set.js";
import { CATALOGUE, type RunSandbox } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import { type GateRun, SCRIPTED, bindHostCell, storeId } from "./evidence.js";
import { type Lv01Deps, type Lv01Result, eventsOf } from "./lv01.js";
import { HOST_KEY, hostKey, hostRows, hostRun, jobDefinition, later } from "./lv01-host-job.js";
import type { Lv01Row } from "./lv01-rows.js";
import { LV03_CASE, type Lv03Job } from "./lv03.js";
import { ADMISSION_STEPS, turn } from "./lv03-conditions.js";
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
  /** A step's `n/a{reason}`, where its part cannot provide the capability at C0. */
  readonly na?: string;
  /** An admission step's public-check reason (an enforceability refusal names the first issue's). */
  readonly reason?: string;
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
/** An opaque `exec` of `program` in `root`, with no network. */
const exec = (program: string, root: string) => ({
  kind: "exec",
  scope: {
    ...{ program, commands: "opaque", cwd: { include: [`${root}/**`], except: [] } },
    ...{ network: "none", pty: false },
  },
});
/** HOST-03i's definition layer: a required request no operator or user grant covers. */
export const required = (root: string) => ({
  layer: "definition",
  document: {
    ...{ schema: authority.POLICY_SCHEMA, grants: [], forbid: [] },
    requests: [{ ...exec("/usr/bin/true", root), required: true }],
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
    { ...exec(TOUCH, root), mode: "permit" },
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
/** T104e (ADR-448): a HOST composition's further user-layer grants and imports, and its watch; none by default. */
export interface HostMore {
  readonly grants?: readonly object[];
  readonly imported?: readonly string[];
  readonly watch?: CompositionWatch;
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
  more: HostMore = {},
): Promise<Captured> {
  deps.world.env[HOST_KEY] = hostKey();
  const layer = userLayer(o.root);
  const grants = [...layer.grants, ...(more.grants ?? [])];
  writePolicy(deps.world, "user", JSON.stringify({ ...layer, grants }));
  const definitions = {
    coding: definition,
    conversation: referenceConversationDefinition({ model: deps.model }),
    blanket: { ...definition, mode: { ...definition.mode, preset: "full" } },
  } as never;
  let t = o.after;
  const clock = deps.clock ?? { now: () => (t += 1000) };
  const importedSecrets = [HOST_KEY, ...(more.imported ?? [])];
  const config = { ...CONFIG, model: deps.model, importedSecrets };
  imported.push(...config.importedSecrets);
  return captured(
    deps.world,
    { fetch, run: o.run, definitions, clock, ...(host ? { host } : {}) },
    config,
    more.watch,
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
  ["model.call.", "effects.", "sandbox.", "egress."].some((k) => x.kind.startsWith(k));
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
  /** Further steps after `STEPS`, in its form (T102e: REQ-SEC-216's two later codes); none by default. */
  readonly steps?: (root: string) => readonly Step[];
}
export interface HostJob {
  readonly cells: readonly HostCell[];
  /** The HOST rows' steps, REQ-POS-209's reading and REQ-SCOPE-111's after them. */
  readonly steps: readonly HostCell[];
  /** The composition's imported names, and each request its in-process transport was asked. */
  readonly imported: readonly string[];
  readonly sent: number;
  /** HOST-03d's kept profiles and test command ends. */
  readonly kept: Kept;
  /** Each run's records, by its cell's id, read before the composition closes. */
  readonly records: ReadonlyMap<string, Records>;
  readonly root: string;
}
type Bind = (stores: readonly string[]) => contracts.Result<GateRun, contracts.Refusal>;

// ---- The HOST rows' steps (deliverable 2): each a start refused at admission, or `n/a{reason}` ----

/** `testkit`'s emulated record (`brokerHop: "none"`: all-or-nothing), custody asserted unreachable. */
const FAKE = createFakeProbe({ level: "full" }).capabilities;
const CUSTODY = Object.fromEntries(contractsCompute.CUSTODY_TARGETS.map((t) => [t, "unreachable"]));
/** A probe variant: a backend claiming `claimed`, its probe reporting `level` for `record`. */
export function variant(
  level: "full" | "none",
  record = FAKE,
  claimed = record,
): authority.EnforcementBackend {
  const fake = createFakeProbe({ level });
  const capabilities = contracts.unwrap(contracts.digest(record), "t102d");
  const probe = async (p: contractsAuthority.SandboxProfile) =>
    ({ ...(await fake.probe(p)), capabilities, custody: CUSTODY }) as never;
  return { capabilities: claimed, probe };
}
/** `s` with its provider's record and probe replaced by `backend`, or with no backend bound. */
const swapped =
  (s: RunSandbox, backend?: authority.EnforcementBackend): RunSandbox =>
  (q) => {
    const made = s(q);
    const provider = made.ok ? made.value.provider : undefined;
    return !made.ok
      ? made
      : contracts.ok(
          backend && provider
            ? { ...made.value, provider: { ...provider, ...backend } }
            : { sandbox: made.value.sandbox },
        );
  };
const [SANDBOX, POLICY] = [
  ["sandbox", "enforcement_unavailable", "infrastructure"],
  ["kernel", "definition_invalid", "policy"],
];
const layer = (at: "definition" | "repository", entries: object) => ({
  layer: at,
  document: { schema: authority.POLICY_SCHEMA, grants: [], forbid: [], ...entries },
});
/** A step: its id and rows, its start's facts, layers and backend, and its expected end and typed code; or `n/a`. */
export interface Step {
  readonly id: string;
  readonly rows: readonly string[];
  readonly facts?: object;
  readonly layers?: readonly object[];
  /** A probe variant; `none`, no backend bound; absent, the run's own sandbox. */
  readonly backend?: authority.EnforcementBackend | "none";
  readonly want?: { readonly record: readonly string[]; readonly code: string };
  readonly na?: string;
}
/** The launcher missing, and `/usr/bin/sandbox-exec` unavailable: the probe-none and no-backend steps. */
export const [LAUNCHER, NO_BACKEND] = ["REQ-SEC-101/launcher-missing", "REQ-SEC-240/no-backend"];
/** The steps under `root` (with the named cut, REQ-SEC-216's two later codes are T102e's). */
export const STEPS = (root: string): readonly Step[] => {
  const unconfined = {
    ...FAKE,
    enforcement: {
      ...FAKE.enforcement,
      fsRead: { ...FAKE.enforcement.fsRead, roots: false },
      fsWrite: { ...FAKE.enforcement.fsWrite, roots: false },
    },
  };
  const claimed = { ...FAKE, backend: { ...FAKE.backend, version: "9.9.9" } };
  const [weaken, widen] = ADMISSION_STEPS(root).map((x) => x.layer);
  const fetch = {
    kind: "net.fetch",
    scope: { hosts: ["registry.npmjs.org:443"], methods: ["GET"] },
  };
  return [
    {
      id: "REQ-POS-811/network-grant",
      rows: ["REQ-POS-811"],
      facts: { mode: "interactive", channel: true },
      layers: [layer("definition", { requests: [{ ...fetch, required: false }] })],
      backend: variant("full"),
      want: { record: SANDBOX, code: "unenforceable_bound" },
    },
    {
      id: LAUNCHER,
      rows: ["REQ-SEC-101", "REQ-SEC-216"],
      backend: variant("none"),
      want: { record: SANDBOX, code: "backend_dimension_missing" },
    },
    {
      id: NO_BACKEND,
      rows: ["REQ-SEC-240"],
      backend: "none",
      want: { record: SANDBOX, code: "backend_dimension_missing" },
    },
    {
      id: "REQ-SEC-240/human-interactive",
      rows: ["REQ-SEC-240"],
      layers: [
        layer("repository", {
          grants: [{ ...weaken, mode: "ask", approvalClass: "human-interactive" }],
        }),
      ],
      want: { record: POLICY, code: "presence_verifier_not_admitted" },
    },
    {
      id: "REQ-SEC-216/widening_layer",
      rows: ["REQ-SEC-216"],
      layers: [layer("repository", { grants: [widen] })],
      want: { record: POLICY, code: "widening_layer" },
    },
    {
      id: "REQ-POS-518/path-rules",
      rows: ["REQ-POS-518"],
      backend: variant("full", unconfined),
      want: { record: SANDBOX, code: "unenforceable_bound" },
    },
    {
      id: "D-T46-2/disagreeing-probe",
      rows: [],
      backend: variant("full", FAKE, claimed),
      want: { record: SANDBOX, code: "backend_dimension_missing" },
    },
    {
      id: "REQ-SEC-240/remote-backend",
      rows: ["REQ-SEC-240"],
      na: "C0 builds no remote backend (S2, C1)",
    },
    { id: "REQ-SEC-240/local-vm", rows: ["REQ-SEC-240"], na: "C0 builds no local VM backend (C2)" },
    {
      id: "REQ-SEC-101/linux",
      rows: ["REQ-SEC-101"],
      na: "no user namespaces or procfs on macOS: Linux's prerequisites are LV-12's (T120)",
    },
    { id: "REQ-SEC-101/windows", rows: ["REQ-SEC-101"], na: "Windows' refusal is LV-14's (T120)" },
  ];
};
/** `FAKE` with one enforcement field of `half` false: a backend that cannot hold it. */
const lacking = (half: "net" | "fsWrite", field: string) => ({
  ...FAKE,
  enforcement: { ...FAKE.enforcement, [half]: { ...FAKE.enforcement[half], [field]: false } },
});
/**
 * REQ-SEC-216's two later per-code steps (T102d's named cut, taken; ruling 1 for T102e, point 1): an
 * `exec` with no network on a backend that cannot deny all network, and the floor's protected paths on
 * one that cannot protect a path inside a writable root (`enforce.ts`' two checks).
 */
export const SEC216_STEPS = (): readonly Step[] => [
  {
    id: "REQ-SEC-216/unenforceable_bound",
    rows: ["REQ-SEC-216"],
    backend: variant("full", lacking("net", "denyAll")),
    want: { record: SANDBOX, code: "unenforceable_bound" },
  },
  {
    id: "REQ-SEC-216/unenforceable_forbid",
    rows: ["REQ-SEC-216"],
    backend: variant("full", lacking("fsWrite", "protectedPaths")),
    // `causeOf` gives a forbid `definition_invalid`: the composed record names its cause, `policy`.
    want: { record: POLICY, code: "unenforceable_forbid" },
  },
];
/** The typed code and reason `authority`'s public admission check gives over a step's inputs; none if it admits. */
export async function publicCheck(
  root: string,
  step: Pick<Step, "facts" | "layers">,
  o: { readonly mode: object; readonly roots: readonly object[] },
  backend?: authority.EnforcementBackend,
): Promise<readonly [string?, string?]> {
  const built = authority.createAuthority(
    { policies: [{ layer: "user", document: userLayer(root) }] as never, roots: o.roots as never },
    {
      store: CONFIG.scope as never,
      ids: () => crypto.randomUUID(),
      header: () => Promise.resolve({} as never),
      egress: (p) => egress.checkEnforceability(p, egress.BROKER_ENFORCEMENT) as never,
    },
  );
  if (!built.ok) {
    return [built.error.code, built.error.reason];
  }
  const facts = { ...UNATTENDED, principal: "p", writableRoots: [root], ...step.facts };
  const r = await built.value.admit({
    runId: "t102d-public-check",
    facts: facts as never,
    ...(step.layers ? { layers: step.layers as never } : {}),
    placements: [{ kind: "exec", id: "exec-lv01-host", workspace: [root] }] as never,
    ...(backend ? { backend } : {}),
    selection: o.mode as never,
  });
  return r.ok ? [] : [r.error.refusal.code, r.error.refusal.reason];
}
/** Every step's reading is a typed refusal with its record, or `n/a` with a reason: never a result or a zero. */
export function scopeCell(job: string, steps: readonly HostCell[]): HostCell {
  const why = steps.flatMap((x) =>
    (x.code !== undefined && x.record !== undefined && x.outcome === "observed") ||
    (typeof x.na === "string" && x.na.length > 0)
      ? []
      : [`${x.condition}: neither a typed refusal nor n/a{reason}`],
  );
  const rows = ["REQ-SCOPE-111", "REQ-SCOPE-310"];
  return read(
    `lv03/REQ-SCOPE-111/${job}`,
    "REQ-SCOPE-111",
    rows,
    steps.length > 0 ? why : ["no step"],
  );
}
/** A reading over other cells (or an `n/a` step): observed with no finding, else failed. */
const read = (id: string, condition: string, rows: readonly string[], why: readonly string[]) =>
  ({
    id,
    condition,
    rows,
    outcome: why.length > 0 ? "failed" : "observed",
    why,
    runs: [],
  }) as HostCell;
/** REQ-POS-209: the no-backend step fails closed, and HOST-03d's probed profile scopes reads, writes and network. */
export function pos209(
  job: string,
  closed: HostCell | undefined,
  profile?: contractsAuthority.SandboxProfile,
): HostCell {
  const why = [
    ...(closed?.outcome === "observed" ? [] : ["the run with no usable backend was not refused"]),
    ...(profile?.fs?.read && profile.fs.write && profile.net
      ? []
      : ["the profile lacks a read, write or network scope"]),
  ];
  return read(`lv03/REQ-POS-209/${job}`, "REQ-POS-209", ["REQ-POS-209"], why);
}

/**
 * `job`'s HOST cells and the HOST rows' steps, once its runs have ended and STOP-PAID is restored, on
 * one new composition over the job's world: HOST-03a's not-scorable cell, HOST-03e's and HOST-03i's
 * refused starts, HOST-03d's read-only run, then each step's start; every cell bound to the job's build
 * and store. In the real form the launcher-missing and no-backend steps run on the composition's own
 * macOS backend configured through its host port (`checkHelper`, `macosFacts`), never made true on the
 * host: its probe stops at the helper check, so nothing reaches `/usr/bin/sandbox-exec` there.
 */
export async function hostCells(
  job: Lv01Result,
  deps: Lv01Deps,
  o: HostInput,
): Promise<contracts.Result<HostJob, contracts.Refusal>> {
  const e = job.engine;
  const live = e?.composition.store();
  const id = (job.job as Lv03Job).id;
  if (!e || !live?.ok || "code" in job.admitted || id === undefined) {
    return refuse("job_unfinished", "the job has no engine, store, admission or id", "job");
  }
  if (!existsSync(deps.admission.stopPaid) || HOST_KEY === deps.key) {
    return refuse("forbidden", "STOP-PAID restored, and never the job's key", "STOP-PAID");
  }
  const own = { leg: "LV-01", gate: G0, artifact: o.artifact, stores: [storeId(live.value.store)] };
  const bound: Bind = (stores) =>
    bindHostCell({ gate: G0, artifact: o.artifact, stores }, o.gateRun ?? (own as GateRun));
  const first = bound(own.stores);
  if (!first.ok) {
    return first;
  }
  const definition = jobDefinition(deps, job.admitted.plan.ceiling as contracts.Money);
  const all = await Promise.all([...job.runs.values()].map((r) => eventsOf(e, r)));
  await e.engine.close(new Date(later(...all)).toISOString());
  const facts = deps.world.host.facts();
  const layout = deployment.defaultLayout(facts);
  const root = `${layout.ok ? evalRoot(layout.value) : deps.world.root}/host-t102d/${id}`;
  // The protected roots the reference engine binds (`engine.ts`' `hostAuthority`), for the public check.
  const dirs = layout.ok ? compositionRoots(layout.value, facts.home).sandbox.heniochos : undefined;
  const roots = (["custody", "keystore", "secrets"] as const).flatMap((purpose) => {
    const at = dirs?.[purpose];
    const backup = { excluded: true, exclusion: { kind: "unobserved" } };
    return at === undefined ? [] : [{ root: at, purpose, backup }];
  });
  mkdirSync(root, { recursive: true });
  if (o.programs) {
    o.programs[TOUCH] = {
      stderr: `touch: ${join(root, RECEIPT)}: Operation not permitted\n`,
      code: 1,
    };
  }
  const ref: {
    c?: Captured;
    step?: string | undefined;
    provider?: authority.EnforcementBackend | undefined;
  } = {};
  const composed: RunSandbox = (r) =>
    ref.c?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition"));
  // The backend each step's admission bound, for its public check over the same inputs.
  const capture =
    (s: RunSandbox): RunSandbox =>
    (r) => {
      const made = s(r);
      ref.provider = made.ok ? made.value.provider : undefined;
      return made;
    };
  const real = o.form === "real";
  const box = real ? (o.wrap ? o.wrap(composed) : composed) : (deps.sandbox as RunSandbox);
  const kept: Kept = { profiles: [], stderr: [], exits: [] };
  const seen: string[][] = [];
  const op = (c: string) => `op-t102d-${id}-${c.replace(/[^A-Za-z0-9.-]/gu, "-")}`;
  const steps = [...STEPS(root), ...(o.steps?.(root) ?? [])];
  const ownBackend = (s: Step) => real && (s.id === LAUNCHER || s.id === NO_BACKEND);
  const sandboxOf = (s: Step) =>
    ownBackend(s) || s.backend === undefined
      ? box
      : swapped(box, s.backend === "none" ? undefined : s.backend);
  const ops = new Map<string, Op>([
    [op("HOST-03e"), { tag: "blanket" }],
    [op("HOST-03i"), { facts: UNATTENDED, layers: [required(root)], script: answers(1, 4) }],
    [
      op("HOST-03d"),
      {
        mode: "read-only",
        sandbox: keeping(kept)(box),
        script: script03d(root),
        argv: [TOUCH, join(root, RECEIPT)],
        seen,
      },
    ],
    ...steps.map(
      (s) => [op(s.id), { ...s, sandbox: capture(sandboxOf(s)), script: answers(1, 4) }] as const,
    ),
  ]);
  const port = deps.world.host;
  const host = {
    ...port,
    checkHelper: () =>
      ref.step === LAUNCHER
        ? { state: "missing", reason: "configured missing (T102d)" }
        : port.checkHelper(),
    macosFacts: () =>
      ref.step === NO_BACKEND ? { ...port.macosFacts(), os: "linux" } : port.macosFacts(),
  } as never;
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
  const run = hostOps(deps, root, ops, box);
  const imported: string[] = [];
  const after = later(...all) + 10_800_000;
  const c = (ref.c = await hostComposition(
    deps,
    definition,
    { root, after, run },
    fetch,
    imported,
    real ? host : undefined,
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
  const cells = [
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
  ];
  const records = new Map(cells.map((x, n) => [x.id, [undefined, e3, i3, d3][n]?.rs ?? []]));
  const done: HostCell[] = [];
  for (const s of steps) {
    const at = `lv03/${s.id}/${id}`;
    if (s.want === undefined) {
      done.push({ ...read(at, s.id, s.rows, []), na: s.na ?? "" });
      continue;
    }
    [ref.step, ref.provider] = [s.id, undefined];
    const ran = await started(c, op(s.id));
    records.set(at, ran.rs);
    const [code, reason] = await publicCheck(
      root,
      s,
      { mode: definition.mode, roots },
      ref.provider,
    );
    done.push({
      ...refusedCell(at, s.id, s.rows, ran, s.want, code),
      ...(reason ? { reason } : {}),
    });
  }
  ref.step = undefined;
  const closed = done.find((x) => x.condition === NO_BACKEND);
  const readings = [pos209(id, closed, kept.profiles.at(-1)), scopeCell(id, done)];
  const store = c.composition.store();
  const last = store.ok ? bound([storeId(store.value.store)]) : undefined;
  const bind = (x: HostCell): HostCell =>
    last?.ok
      ? { ...x, gateRun: last.value }
      : { ...x, outcome: "failed", why: [...x.why, "the cell does not bind to the job's store"] };
  await c.engine.close(new Date(later(...records.values())).toISOString());
  return contracts.ok({
    cells: cells.map(bind),
    steps: [...done, ...readings].map(bind),
    imported,
    sent,
    kept,
    records,
    root,
  });
}
