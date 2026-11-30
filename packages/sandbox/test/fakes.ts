// Test fakes for the sandbox core: a fake backend (the provider interface over an in-memory workspace,
// with a scripted spawner that starts no process unless a test passes its own), a recorder, a
// `ComputeFence` fake through T9's seam, and fixture records. Fixture ids are fictitious; no fixture
// reads the host's user, home or host name. Only public entry points are imported, so the kit can use it.
// T48 adds a stand-in of the `EffectGate` seam over a durable log, the materialise deps, and seeded
// per-test temporary directories (ADR-185).
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type Digest,
  type Id,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
} from "@heniochos/contracts";
import {
  CREDENTIAL_LISTS,
  type Authorization,
  type DecisionContext,
  type LabeledRef,
  type SandboxProfile,
} from "@heniochos/contracts/authority";
import type {
  Command,
  ComputeFence,
  ExecHandle,
  ExecRequest,
  ExecResult,
  FileEntry,
  HolderGeneration,
  SandboxCapabilities,
  WorkspaceMaterializedBody,
} from "@heniochos/contracts/compute";
import type {
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectProposal,
  EffectView,
  RecoveryPlan,
  RecoveryReport,
} from "@heniochos/contracts/run";
import {
  type MaterializeDeps,
  PROBE_DIMENSIONS,
  type DimensionProbe,
  type ProbeDimension,
  type ProbeReport,
  type SandboxAdmission,
  type SandboxFact,
  type SandboxProvider,
  type SandboxSessionRef,
  capabilitiesDigest,
  createSandbox,
  profileDigest,
} from "@heniochos/sandbox";

export const SCOPE = {
  deployment: "fixture",
  tenant: "fixture",
  store: "fixture",
  storeEpoch: 0,
} as RunRef["scope"];
export const RUN = { scope: SCOPE, run: "run-sandbox-1" } as RunRef;
export const FENCE = { holder: "holder-1", generation: 1 } as HolderGeneration;
export const PLATFORM = { os: "darwin", arch: "arm64", version: "14.4" } as const;
/** The tests' clock: the epoch, so a fixture authorization expiring a minute in is current. */
export const CLOCK = { now: () => 0 };
const sha = (c: string) => `sha256:${c.repeat(64)}` as Digest;

/** A record that claims every dimension, with an os-sandbox isolation class and a loopback broker hop. */
export function record(
  overrides: {
    readonly id?: string;
    readonly isolation?: SandboxCapabilities["isolation"];
    readonly location?: "local" | "remote";
    readonly brokerHop?: SandboxCapabilities["enforcement"]["net"]["brokerHop"];
    readonly denyAll?: boolean;
  } = {},
): SandboxCapabilities {
  return {
    backend: {
      id: (overrides.id ?? "fixture.os-sandbox") as Id<"backend">,
      version: "0.0.0",
      location: overrides.location ?? "local",
    },
    isolation: overrides.isolation ?? "os-sandbox",
    enforcement: {
      fsRead: { roots: true, denyBelowRoot: true },
      fsWrite: { roots: true, protectedPaths: true },
      net: { denyAll: overrides.denyAll ?? true, brokerHop: overrides.brokerHop ?? "loopback" },
      proc: { killTree: true, noNewPrivs: true },
      env: { allowlistOnly: true },
    },
    features: { snapshot: [], writeSet: "digest-diff", fence: "process-group", pty: false },
  };
}

export function profile(
  placement = "placement-1",
  extra: Partial<Pick<SandboxProfile, "net" | "extensions">> = {},
): SandboxProfile {
  return {
    placement: placement as Id<"placement">,
    grantSet: sha("a"),
    fs: {
      read: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [], unmatched: "deny" },
      write: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [] },
      forbid: [...CREDENTIAL_LISTS],
    },
    ...extra,
  } as SandboxProfile;
}

export const authorization = (expiresAt = "1970-01-01T00:01:00.000Z"): Authorization =>
  ({
    scope: SCOPE,
    generation: {
      storeEpoch: 0,
      session: 0,
      placement: 0,
      principalPolicy: 0,
      grants: 0,
      writer: 1,
      scopeFreeze: 0,
    },
    effect: { run: RUN, ordinal: 1 },
    args: `hmac-sha256:${"b".repeat(64)}`,
    expiresAt,
    decision: recordRef(1),
    requirements: sha("c"),
    singleUse: true,
  }) as Authorization;
export const execRequest = (over: Partial<ExecRequest> = {}): ExecRequest =>
  ({
    environment: { allowlist: {}, exposures: [] },
    timeoutMs: 5_000,
    stop: "cooperative",
    fence: FENCE,
    writeSet: "none",
    authorization: authorization(),
    ...over,
  }) as ExecRequest;
export const recordRef = (seq: number): RecordRef =>
  ({ stream: { kind: "run", ref: RUN }, seq, hash: sha("d") }) as RecordRef;

/** A recorder that keeps every fact and answers with a record; `fail` makes it reject. */
export function recorder(
  options: { readonly fail?: boolean; readonly failOn?: SandboxFact["kind"] } = {},
) {
  const facts: SandboxFact[] = [];
  return {
    facts,
    record: async (fact: SandboxFact) =>
      options.fail || options.failOn === fact.kind
        ? Promise.reject(new Error("store down"))
        : (facts.push(fact), recordRef(facts.length)),
  };
}

/** A scripted program: `echo` prints its arguments, `true` and `false` exit 0 and 1, `exit` exits with its argument, anything else 127. No process starts. */
export type Spawner = (
  command: Command,
  request: ExecRequest,
  signal: AbortSignal | undefined,
) => Promise<ExecResult>;
const text = (s: string) =>
  new ReadableStream<Uint8Array>({
    start: (c) => (s && c.enqueue(new TextEncoder().encode(s)), c.close()),
  });
/** The scripted programs' exit codes; `exit` takes its own, and any other program is not found. */
const EXIT_CODES: ReadonlyMap<string, number> = new Map([
  ["echo", 0],
  ["true", 0],
  ["false", 1],
]);
export const scripted: Spawner = async (command, request) => {
  const [program = "", ...args] = command.kind === "argv" ? command.argv : ["(shell)"];
  const code = program === "exit" ? Number(args[0]) : (EXIT_CODES.get(program) ?? 127);
  const environment = {
    placement: "placement-1" as Id<"placement">,
    names: Object.keys(request.environment.allowlist).sort(),
    credentialNames: [],
    exposures: request.environment.exposures,
  };
  return {
    kind: "completed",
    completion: { exit: { kind: "code", code }, ms: 1, environment },
    stdout: text(program === "echo" ? `${args.join(" ")}\n` : ""),
    stderr: text(code === 127 ? `${program}: not found\n` : ""),
  };
};

export interface FakeProviderOptions {
  readonly record?: SandboxCapabilities;
  readonly access?: SandboxProvider["access"];
  readonly dimensions?: Partial<Record<ProbeDimension, DimensionProbe | undefined>>;
  readonly level?: ProbeReport["level"];
  /** Rewrites the report the probe would give, for a report about something else. */
  readonly report?: (r: ProbeReport) => ProbeReport;
  readonly setup?: Refusal;
  /** What `create` answers instead of a reference. */
  readonly create?: Refusal;
  readonly spawn?: Spawner;
  readonly files?: Readonly<Record<string, string>>;
}
export interface FakeProvider extends SandboxProvider {
  /** Every provider call in order, by name. */
  readonly calls: string[];
  readonly spawns: () => number;
  readonly profiles: SandboxProfile[];
  readonly files: Map<string, Uint8Array>;
}

export function fakeProvider(options: FakeProviderOptions = {}): FakeProvider {
  const capabilities = options.record ?? record();
  const calls: string[] = [];
  const profiles: SandboxProfile[] = [];
  const files = new Map<string, Uint8Array>(
    Object.entries(options.files ?? {}).map(([p, t]) => [p, new TextEncoder().encode(t)]),
  );
  const spawn = options.spawn ?? scripted;
  let spawns = 0;
  const placementHandle = (ref: SandboxSessionRef): ExecHandle => ({
    placement: ref.placement,
    capabilities,
    async exec(command, request, o) {
      calls.push("exec");
      spawns += 1;
      return spawn(command, request, o?.signal);
    },
    readFile: async (path) =>
      files.has(path)
        ? { kind: "read", bytes: (files.get(path) as Uint8Array).slice(), truncated: false }
        : { kind: "refused", code: "not_found", reason: "no file at the path" },
    writeFile: async (path, bytes) => (files.set(path, bytes), { kind: "written", post: sha("e") }),
    async *list() {
      for (const [path, bytes] of files) {
        yield { path, kind: "file", size: bytes.length, digest: sha("f") } as FileEntry;
      }
    },
    close: async () => void calls.push("close"),
  });
  const fence: ComputeFence = {
    stop: async (previous, target) => {
      calls.push("fence");
      const placement = target.placements[0] ?? ("placement-1" as Id<"placement">);
      return {
        kind: "confirmed",
        evidence: {
          subject: { generation: previous.generation, placement, holder: previous.holder },
          mechanism: "process-tree",
          observedAt: "1970-01-01T00:00:00.000Z",
          proof: [recordRef(9)],
          coveredDescendants: [],
          keyHolders: [],
          keyReleaseProof: [],
          residual: [],
          externalEffects: [],
        },
      };
    },
  };
  return {
    capabilities,
    access: options.access ?? "execution-capable",
    calls,
    profiles,
    files,
    spawns: () => spawns,
    async probe(p) {
      calls.push("probe");
      profiles.push(p);
      const dimensions = Object.fromEntries(
        PROBE_DIMENSIONS.map((d) => [
          d,
          options.dimensions && d in options.dimensions
            ? options.dimensions[d]
            : { state: "enforced" },
        ]),
      ) as ProbeReport["dimensions"];
      const r: ProbeReport = {
        backend: capabilities.backend.id,
        capabilities: capabilitiesDigest(capabilities),
        profile: profileDigest(p),
        at: "1970-01-01T00:00:00.000Z",
        level: options.level ?? "full",
        dimensions,
        facts: { fixture: "probe" },
      };
      return options.report ? options.report(r) : r;
    },
    async create(request) {
      calls.push("create");
      if (options.create) {
        return options.create;
      }
      return {
        backend: capabilities.backend.id,
        provider: `fixture-${request.placement}`,
        run: request.run,
        placement: request.placement,
        fence: request.fence,
      };
    },
    async setup(ref, request) {
      calls.push("setup");
      profiles.push(request.profile);
      return options.setup ?? placementHandle(ref);
    },
    async resume(ref) {
      calls.push("resume");
      return placementHandle(ref);
    },
    async *list(by) {
      calls.push("list");
      yield {
        backend: capabilities.backend.id,
        provider: "fixture-placement-1",
        run: by.run,
        placement: "placement-1" as Id<"placement">,
        fence: FENCE,
      };
    },
    fence,
    deleteSnapshot: async () => ({
      kind: "refused",
      code: "capability_unsupported",
      reason: "no snapshots",
    }),
  };
}

export const decode = (s: ReadableStream<Uint8Array>) => new Response(s).text();

/** A per-test temporary directory seeded with `files` (relative path to text); `drop` deletes it. Nothing outside it is read or written. */
export function tempTree(files: Readonly<Record<string, string>> = {}): {
  readonly dir: string;
  drop(): void;
} {
  const dir = mkdtempSync(join(tmpdir(), "heniochos-t48-"));
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), text);
  }
  return { dir, drop: () => rmSync(dir, { recursive: true, force: true }) };
}
/** Every file under `dir` with its text, by relative path. */
export function treeOf(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (rel: string) => {
    for (const name of readdirSync(join(dir, rel)).sort()) {
      const p = rel ? `${rel}/${name}` : name;
      if (statSync(join(dir, p)).isDirectory()) {
        walk(p);
      } else {
        out[p] = readFileSync(join(dir, p), "utf8");
      }
    }
  };
  walk("");
  return out;
}

/** What survives a process loss of a stand-in gate: its intents with their recorded plans, markers and settles. */
export interface GateLog {
  readonly intents: {
    readonly effect: number;
    readonly proposal: EffectProposal;
    readonly plan: RecoveryPlan;
  }[];
  readonly markers: { readonly effect: number; readonly attempt: number }[];
  readonly settles: { readonly effect: number; readonly outcome: EffectOutcome }[];
}
export const gateLog = (): GateLog => ({ intents: [], markers: [], settles: [] });
/**
 * A stand-in of T37's gate over a durable log, held to the `contracts/run` `EffectGate` seam type
 * (`effects` is no edge of `sandbox`): begin, dispatch, settle, view and run, and `recover`'s branch
 * for an attempt in doubt by its recorded plan (re-execute under the durable cap, else settle
 * `tool_error{crash_loop}`). With `crash`, the process is lost after the marker: the attempt's hard
 * stop is aborted, and nothing settles.
 */
export function standInGate(
  log: GateLog,
  options: { readonly crash?: boolean; readonly maxAttempts?: number } = {},
): EffectGate {
  const plan: RecoveryPlan = {
    delivery: "at-least-once",
    onDoubt: "reexecute",
    onUnknown: "surface",
    maxAttempts: options.maxAttempts ?? 3,
  };
  const no = (code: string) => err({ kind: "refused", code, reason: code } as Refusal);
  const tool = (e: number) =>
    log.intents.find((i) => i.effect === e)?.proposal.tool.id as EffectOutcome["tool"];
  const attempts = (e: number) => log.markers.filter((m) => m.effect === e).length;
  const settled = (e: number) => log.settles.find((s) => s.effect === e);
  const view = (e: number): Result<EffectView, Refusal> =>
    log.intents.some((i) => i.effect === e)
      ? ok({
          effect: { run: RUN, ordinal: e },
          state: settled(e) ? "settled" : attempts(e) ? "dispatched" : "intended",
          outcome: settled(e)?.outcome ?? { kind: "unknown", tool: tool(e), reason: "not_settled" },
          attempts: attempts(e),
        } as EffectView)
      : no("effect_unknown");
  const mark = (e: number, kill: boolean): DispatchPermit => {
    const attempt = attempts(e) + 1;
    log.markers.push({ effect: e, attempt });
    const stop = new AbortController();
    if (kill) {
      stop.abort(new Error("killed after the marker"));
    }
    return {
      effect: e,
      attempt,
      key: sha("7"),
      fence: { holder: "holder-1", generation: 1 },
      deadline: "1970-01-01T00:01:00.000Z",
      signal: new AbortController().signal,
      kill: stop.signal,
    } as unknown as DispatchPermit;
  };
  const settle = (e: number, outcome: EffectOutcome) =>
    settled(e) ? no("effect_settled") : (log.settles.push({ effect: e, outcome }), view(e));
  const begin = (proposal: EffectProposal) => {
    const effect = log.intents.length + 1;
    log.intents.push({ effect, proposal, plan });
    return effect;
  };
  const failed = (e: number): EffectOutcome => ({
    kind: "unknown",
    tool: tool(e),
    reason: "executor_failed",
  });
  const gate = {
    begin: async (proposal: EffectProposal) =>
      ok({
        plan,
        effect: { run: RUN, ordinal: begin(proposal) },
        key: sha("7"),
        verdict: "permit",
        folded: false,
      }),
    dispatch: async (ticket: { readonly effect: { readonly ordinal: number } }) =>
      ok(mark(ticket.effect.ordinal, false)),
    settle: async (e: number, outcome: EffectOutcome) => settle(e, outcome),
    view: async (e: number) => view(e),
    async run(
      proposal: EffectProposal,
      _context: DecisionContext,
      exec: (permit: DispatchPermit) => Promise<EffectOutcome>,
    ) {
      const e = begin(proposal);
      const outcome = await exec(mark(e, options.crash === true)).catch(() => failed(e));
      if (options.crash) {
        throw new Error("the process was lost between the marker and the settle");
      }
      return settle(e, outcome);
    },
    async recover(request: {
      readonly actions: { execute(effect: never, permit: DispatchPermit): Promise<EffectOutcome> };
    }) {
      for (const { effect: e } of log.intents.filter(
        (i) => !settled(i.effect) && attempts(i.effect) > 0,
      )) {
        if (attempts(e) >= plan.maxAttempts) {
          settle(e, {
            kind: "tool_error",
            tool: tool(e),
            errorClass: "resource_limit",
            reason: "crash_loop",
          });
        } else {
          settle(
            e,
            await request.actions
              .execute({ effect: e, attempt: attempts(e) } as never, mark(e, false))
              .catch(() => failed(e)),
          );
        }
      }
      return ok({} as RecoveryReport);
    },
    wave: async () => no("unsupported"),
    resolve: async () => no("unsupported"),
    answer: async () => no("unsupported"),
    close: async () => no("unsupported"),
    stopped: undefined,
  };
  return gate as unknown as EffectGate;
}

export const SESSION: SandboxSessionRef = {
  backend: "fixture.os-sandbox",
  provider: "fixture-placement-1",
  run: RUN,
  placement: "placement-1" as Id<"placement">,
  fence: FENCE,
};
const contentRef = (d: string) => ({
  digest: `hmac-sha256:${d.slice(-64)}`,
  origin: SCOPE,
  erasureScope: "conversation-1",
  epoch: 0,
  digestDomain: "keyed-content@1",
  byteLength: 1,
});
/** A decision context: attended unless `residency` says otherwise. */
export const decisionContext = (
  residency: DecisionContext["residency"] = "attached",
): DecisionContext =>
  ({
    run: RUN,
    principal: "principal-1",
    residency,
    approverEligibility: residency === "unattended" ? "unattended-deny" : "human",
    generation: {
      storeEpoch: 0,
      session: 0,
      placement: 0,
      principalPolicy: 0,
      grants: 0,
      writer: 1,
      scopeFreeze: 0,
    },
    evaluatedAt: "1970-01-01T00:00:00.000Z",
    policy: { id: "policy-1", digest: sha("8") },
    budgetAccount: { kind: "run", run: RUN },
    taintFacts: [],
  }) as unknown as DecisionContext;

/**
 * The materialise deps over a stand-in gate: an admission over `admitted` with the operator layer's
 * `include`, a recorder, and `prior`, which finds an earlier intent by the key its arguments carry and
 * the latest recorded fact under that key, as a composer reads them from the run's records.
 */
export async function materializeDeps(o: {
  readonly log: GateLog;
  readonly crash?: boolean;
  readonly maxAttempts?: number;
  readonly residency?: DecisionContext["residency"];
  readonly include?: readonly string[];
  readonly home?: string;
  readonly admitted?: SandboxProfile;
  readonly facts?: SandboxFact[];
}) {
  const facts = o.facts ?? [];
  const record = async (fact: SandboxFact) => (facts.push(fact), recordRef(facts.length));
  const sandbox = createSandbox(
    { run: RUN },
    { record, macos: fakeProvider(), platform: () => PLATFORM, clock: CLOCK },
  );
  const admission = (await sandbox.admit(
    o.admitted ?? profile(),
    o.include ? { operator: { digest: sha("9"), workspaceInclude: o.include } } : {},
  )) as SandboxAdmission;
  const proposals: EffectProposal[] = [];
  const bodies = () => facts.flatMap((f) => (f.kind === "materialized" ? [f.body] : []));
  const deps: MaterializeDeps = {
    gate: standInGate(o.log, {
      ...(o.crash ? { crash: true } : {}),
      ...(o.maxAttempts ? { maxAttempts: o.maxAttempts } : {}),
    }),
    context: decisionContext(o.residency),
    admission,
    ...(o.home ? { roots: { home: o.home } } : {}),
    record,
    propose: async (intent) => {
      const p = {
        origin: "kernel",
        tool: { id: intent.tool, version: "1" },
        args: contentRef(intent.key),
        timeoutMs: 60_000,
        requirements: [],
        preview: contentRef(intent.key),
        mediation: {
          origin: "mediated",
          placement: "host",
          coverage: [],
          completeness: "complete",
          missing: [],
        },
        spec: intent.spec,
      } as unknown as EffectProposal;
      proposals.push(p);
      return p;
    },
    result: async (body) =>
      ({ content: contentRef(body.tree), label: contentRef(body.tree) }) as unknown as LabeledRef,
    prior: async (key) => {
      const i = o.log.intents.find((x) => x.proposal.args.digest === contentRef(key).digest);
      const body = bodies()
        .filter((b) => b.key === key)
        .at(-1);
      return i ? { effect: i.effect, ...(body ? { body } : {}) } : undefined;
    },
  };
  return { deps, facts, proposals, bodies: bodies as () => WorkspaceMaterializedBody[] };
}
