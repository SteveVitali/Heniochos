// Test fakes for the sandbox core: a fake backend (the provider interface over an in-memory workspace,
// with a scripted spawner that starts no process unless a test passes its own), a recorder, a
// `ComputeFence` fake through T9's seam, and fixture records. Fixture ids are fictitious; no fixture
// reads the host's user, home or host name. Only public entry points are imported, so the kit can use it.
import type { Digest, Id, RecordRef, Refusal, RunRef } from "@heniochos/contracts";
import { CREDENTIAL_LISTS, type Authorization, type SandboxProfile } from "@heniochos/contracts/authority";
import type { Command, ComputeFence, ExecHandle, ExecRequest, ExecResult, FileEntry, HolderGeneration, SandboxCapabilities } from "@heniochos/contracts/compute";
import { PROBE_DIMENSIONS, type DimensionProbe, type ProbeDimension, type ProbeReport, type SandboxFact, type SandboxProvider, type SandboxSessionRef, capabilitiesDigest, profileDigest } from "@heniochos/sandbox";

export const SCOPE = { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 } as RunRef["scope"];
export const RUN = { scope: SCOPE, run: "run-sandbox-1" } as RunRef;
export const FENCE = { holder: "holder-1", generation: 1 } as HolderGeneration;
export const PLATFORM = { os: "darwin", arch: "arm64", version: "14.4" } as const;
/** The tests' clock: the epoch, so a fixture authorization expiring a minute in is current. */
export const CLOCK = { now: () => 0 };
const sha = (c: string) => `sha256:${c.repeat(64)}` as Digest;

/** A record that claims every dimension, with an os-sandbox isolation class and a loopback broker hop. */
export function record(overrides: { readonly id?: string; readonly isolation?: SandboxCapabilities["isolation"]; readonly location?: "local" | "remote"; readonly brokerHop?: SandboxCapabilities["enforcement"]["net"]["brokerHop"]; readonly denyAll?: boolean } = {}): SandboxCapabilities {
  return {
    backend: { id: (overrides.id ?? "fixture.os-sandbox") as Id<"backend">, version: "0.0.0", location: overrides.location ?? "local" },
    isolation: overrides.isolation ?? "os-sandbox",
    enforcement: { fsRead: { roots: true, denyBelowRoot: true }, fsWrite: { roots: true, protectedPaths: true }, net: { denyAll: overrides.denyAll ?? true, brokerHop: overrides.brokerHop ?? "loopback" }, proc: { killTree: true, noNewPrivs: true }, env: { allowlistOnly: true } },
    features: { snapshot: [], writeSet: "digest-diff", fence: "process-group", pty: false },
  };
}

export function profile(placement = "placement-1", extra: Partial<Pick<SandboxProfile, "net" | "extensions">> = {}): SandboxProfile {
  return {
    placement: placement as Id<"placement">,
    grantSet: sha("a"),
    fs: { read: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [], unmatched: "deny" }, write: { allow: [{ path: "/fixture/ws", match: "subtree" }], deny: [] }, forbid: [...CREDENTIAL_LISTS] },
    ...extra,
  } as SandboxProfile;
}

export const authorization = (expiresAt = "1970-01-01T00:01:00.000Z"): Authorization =>
  ({ scope: SCOPE, generation: { storeEpoch: 0, session: 0, placement: 0, principalPolicy: 0, grants: 0, writer: 1, scopeFreeze: 0 }, effect: { run: RUN, ordinal: 1 }, args: `hmac-sha256:${"b".repeat(64)}`, expiresAt, decision: recordRef(1), requirements: sha("c"), singleUse: true }) as Authorization;
export const execRequest = (over: Partial<ExecRequest> = {}): ExecRequest => ({ environment: { allowlist: {}, exposures: [] }, timeoutMs: 5_000, stop: "cooperative", fence: FENCE, writeSet: "none", authorization: authorization(), ...over }) as ExecRequest;
export const recordRef = (seq: number): RecordRef => ({ stream: { kind: "run", ref: RUN }, seq, hash: sha("d") }) as RecordRef;

/** A recorder that keeps every fact and answers with a record; `fail` makes it reject. */
export function recorder(options: { readonly fail?: boolean } = {}) {
  const facts: SandboxFact[] = [];
  return { facts, record: async (fact: SandboxFact) => (options.fail ? Promise.reject(new Error("store down")) : (facts.push(fact), recordRef(facts.length))) };
}

/** A scripted program: `echo` prints its arguments, `true` and `false` exit 0 and 1, `exit` exits with its argument, anything else 127. No process starts. */
export type Spawner = (command: Command, request: ExecRequest, signal: AbortSignal | undefined) => Promise<ExecResult>;
const text = (s: string) => new ReadableStream<Uint8Array>({ start: (c) => (s && c.enqueue(new TextEncoder().encode(s)), c.close()) });
export const scripted: Spawner = async (command, request) => {
  const [program = "", ...args] = command.kind === "argv" ? command.argv : ["(shell)"];
  const code = program === "echo" || program === "true" ? 0 : program === "false" ? 1 : program === "exit" ? Number(args[0]) : 127;
  const environment = { placement: "placement-1" as Id<"placement">, names: Object.keys(request.environment.allowlist).sort(), credentialNames: [], exposures: request.environment.exposures };
  return { kind: "completed", completion: { exit: { kind: "code", code }, ms: 1, environment }, stdout: text(program === "echo" ? `${args.join(" ")}\n` : ""), stderr: text(code === 127 ? `${program}: not found\n` : "") };
};

export interface FakeProviderOptions {
  readonly record?: SandboxCapabilities;
  readonly access?: SandboxProvider["access"];
  readonly dimensions?: Partial<Record<ProbeDimension, DimensionProbe | undefined>>;
  readonly level?: ProbeReport["level"];
  /** Rewrites the report the probe would give, for a report about something else. */
  readonly report?: (r: ProbeReport) => ProbeReport;
  readonly setup?: Refusal;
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
  const files = new Map<string, Uint8Array>(Object.entries(options.files ?? {}).map(([p, t]) => [p, new TextEncoder().encode(t)]));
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
    readFile: async (path) => (files.has(path) ? { kind: "read", bytes: (files.get(path) as Uint8Array).slice(), truncated: false } : { kind: "refused", code: "not_found", reason: "no file at the path" }),
    writeFile: async (path, bytes) => (files.set(path, bytes), { kind: "written", post: sha("e") }),
    async *list() {
      for (const [path, bytes] of files) yield { path, kind: "file", size: bytes.length, digest: sha("f") } as FileEntry;
    },
    close: async () => void calls.push("close"),
  });
  const fence: ComputeFence = {
    stop: async (previous, target) => {
      calls.push("fence");
      const placement = target.placements[0] ?? ("placement-1" as Id<"placement">);
      return { kind: "confirmed", evidence: { subject: { generation: previous.generation, placement, holder: previous.holder }, mechanism: "process-tree", observedAt: "1970-01-01T00:00:00.000Z", proof: [recordRef(9)], coveredDescendants: [], keyHolders: [], keyReleaseProof: [], residual: [], externalEffects: [] } };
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
      const dimensions = Object.fromEntries(PROBE_DIMENSIONS.map((d) => [d, options.dimensions && d in options.dimensions ? options.dimensions[d] : { state: "enforced" }])) as ProbeReport["dimensions"];
      const r: ProbeReport = { backend: capabilities.backend.id, capabilities: capabilitiesDigest(capabilities), profile: profileDigest(p), at: "1970-01-01T00:00:00.000Z", level: options.level ?? "full", dimensions, facts: { fixture: "probe" } };
      return options.report ? options.report(r) : r;
    },
    async create(request) {
      calls.push("create");
      return { backend: capabilities.backend.id, provider: `fixture-${request.placement}`, run: request.run, placement: request.placement, fence: request.fence };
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
      yield { backend: capabilities.backend.id, provider: "fixture-placement-1", run: by.run, placement: "placement-1" as Id<"placement">, fence: FENCE };
    },
    fence,
    deleteSnapshot: async () => ({ kind: "refused", code: "capability_unsupported", reason: "no snapshots" }),
  };
}

export const decode = (s: ReadableStream<Uint8Array>) => new Response(s).text();
