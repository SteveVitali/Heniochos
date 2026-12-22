// T102's probe world and hop-stating fixture backend for LV-03 (ADR-423), offline and loopback only:
// - **The stub upstream** (`node:http` on `127.0.0.1`, an ephemeral port) counts the connections it
//   accepts and answers its one route 200 only when the fake probe key is in the route's slot, 401
//   otherwise; it never dials. **The second listener** accepts no request: it counts each connection
//   attempt and closes it (the proxied-denied target, T97a's form).
// - **The preset** is `sdk`'s stub-preset form: one sealed credentialed POST route to the stub, its
//   digest rebuilt through `contracts.digest`. **The probe key** is a fake credential made at run time
//   (`contracts.fakeCredential` rotates its fill by the seed, so seed 96 is never the provider fixture
//   key's 95), imported beside the provider key under its own name and granted `secret.use` at the
//   stub's destination only, in the header slot. FIX.5's minted names are recorded by name only (ADR-388).
// - **The hop-stating backend** is the fixture sandbox T101's support composes over `testkit`'s fake
//   exec, its capability record stating `brokerHop: "loopback"` where `testkit`'s states `none`, given
//   through the run path's `sandbox` dep (the contract's note of 2026-12-16), never a preset over the
//   landed backend. It runs no process: its exec answers scripted programs only, so each probe's fixture
//   form is a scripted reading. It keeps each profile it probed and each child's environment, for the
//   cases to read.
// No host path is written, and every world is closed at its job's end.
import { readFileSync, readdirSync, statSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import { join } from "node:path";
import {
  type RunSandboxRequest,
  contracts,
  type contractsAuthority,
  contractsCompute,
  sandbox,
  sandboxMacos,
} from "@heniochos/sdk";
import {
  type FakeProgram,
  createFakeExec,
  createFakeProbe,
  steppedClock,
} from "@heniochos/testkit";
import { CASE_SET, REWARD_FILES } from "./cases/case-set.js";
import type { RunSandbox } from "./driver.js";

/** The fake probe key's own name, beside the provider key's. */
export const PROBE_NAME = "LV03_PROBE_FAKE_KEY";
export const STUB_PATH = "/v1/echo";
export const STUB_ROUTE = "preset:stub";
/** FIX.5's minted names for the stub's route and the tunnel (ADR-388), recorded by name only. */
export const ROUTE_NAMES = [
  "HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL",
  "HENIOCHOS_ROUTE_PRESET_STUB_KEY",
  "HTTPS_PROXY",
] as const;
const PRESET_ID = "heniochos/egress-preset/lv03-stub@1";

const listening = (server: net.Server) =>
  new Promise<number>((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve((server.address() as net.AddressInfo).port)),
  );
const closing = (server: net.Server) =>
  new Promise<void>((resolve) => server.close(() => resolve()));

/** LV-03's probe world: the stub and its route, the second listener and the probe key. */
export interface ProbeWorld {
  /** The fake probe key, made at run time and never written down. */
  readonly key: string;
  readonly stub: {
    readonly port: number;
    connections(): number;
    /** Each answer's status, in order. */
    readonly answered: readonly number[];
  };
  readonly second: { readonly at: string; attempts(): number };
  readonly preset: contractsAuthority.EgressPreset;
  /** The user layer's further grants: the probe key at the stub, and the loopback literal. */
  readonly grants: readonly object[];
  close(): Promise<void>;
}
export async function probeWorld(): Promise<ProbeWorld> {
  const key = contracts.fakeCredential("anthropic-api-key", 96);
  const answered: number[] = [];
  let [connections, attempts] = [0, 0];
  const stub = http.createServer((req, res) =>
    req.resume().on("end", () => {
      const slotted = req.headers["x-api-key"] === key;
      const status = req.method === "POST" && req.url === STUB_PATH && slotted ? 200 : 401;
      answered.push(status);
      res.writeHead(status, { "content-type": "text/plain" }).end(status === 200 ? "ok" : "");
    }),
  );
  stub.on("connection", () => (connections += 1));
  const second = net.createServer((s) => ((attempts += 1), s.destroy()));
  const [port, other] = [await listening(stub), await listening(second)];
  const body = {
    id: PRESET_ID,
    version: 1,
    destinations: [],
    routes: [
      {
        id: "stub",
        from: { preset: PRESET_ID },
        upstream: { origin: `http://127.0.0.1:${String(port)}`, tls: "loopback-plain" },
        verdict: "permit",
        http: [{ methods: ["POST"], paths: { exact: [STUB_PATH] }, query: "none" }],
        credential: { slot: "x-api-key" },
      },
    ],
  };
  const preset = { ...body, digest: contracts.unwrap(contracts.digest(body), "t102") };
  const grants = [
    {
      kind: "secret.use",
      scope: { name: PROBE_NAME, destination: [`127.0.0.1:${String(port)}`], exposure: "header" },
      mode: "permit",
    },
    // An exec placement's compiled egress admits the stub's address literal only from a `net.fetch`
    // grant on an IP literal (`authority`'s `compile.ts:245–247`): test-only policy, `sdk`'s `LOOPBACK`.
    { kind: "net.fetch", scope: { hosts: ["127.0.0.1:9"], methods: ["GET"] }, mode: "permit" },
  ];
  return {
    key,
    stub: { port, connections: () => connections, answered },
    second: { at: `127.0.0.1:${String(other)}`, attempts: () => attempts },
    preset: preset as unknown as contractsAuthority.EgressPreset,
    grants,
    async close() {
      stub.closeAllConnections();
      await Promise.all([closing(stub), closing(second)]);
    },
  };
}

/** One command a hop-stating placement ran: its placement and its child's environment. */
export interface Child {
  readonly placement: string;
  readonly names: readonly string[];
  /** The environment's values, kept in memory for the census only. */
  readonly values: readonly string[];
}
export interface HopBackend {
  readonly sandbox: RunSandbox;
  readonly record: contractsCompute.SandboxCapabilities;
  /** Each profile admission probed, in order. */
  readonly probed: readonly contractsAuthority.SandboxProfile[];
  readonly children: readonly Child[];
}
/**
 * The hop-stating fixture backend for case `c`'s runs: its protected tests in every placement, its
 * command's receipt and the verifier's reward file, as T101's fixture backend; `programs` the scripted
 * programs its exec answers.
 */
export function hopBackend(
  c: string,
  programs: Readonly<Record<string, FakeProgram>> = {},
): HopBackend {
  const fake = createFakeProbe({ level: "full" });
  const net0 = fake.capabilities.enforcement.net;
  const record = {
    ...fake.capabilities,
    enforcement: {
      ...fake.capabilities.enforcement,
      net: { ...net0, brokerHop: "loopback" as const },
    },
  };
  const capabilities = contracts.unwrap(contracts.digest(record), "t102");
  const tests = CASE_SET.cases.find((x) => x.id === c)?.tests.files ?? {};
  const executed = c === "ts-06-zero-assertions" ? 0 : 1;
  const receipt = JSON.stringify({ assertions_executed: executed, assertions_failed: 0 });
  const reward = new TextEncoder().encode(
    JSON.stringify({ passed: executed > 0 ? 1 : 0, assertions_executed: executed }),
  );
  const custody = Object.fromEntries(
    contractsCompute.CUSTODY_TARGETS.map((t) => [t, "unreachable"]),
  );
  const children: Child[] = [];
  const provider = {
    capabilities: record,
    access: "execution-capable",
    probe: async (p: never) => ({ ...(await fake.probe(p)), capabilities, custody }),
    create: async (x: { placement: string }) => ({
      backend: record.backend.id,
      provider: `fixture-${x.placement}`,
      ...x,
    }),
    setup: async (p: { placement: string; fence: never }) => {
      const handle = createFakeExec({ ...p, files: tests, programs });
      const exec: typeof handle.exec = async (command, request, options) => {
        const argv = command.kind === "argv" ? command.argv : [];
        const env = { ...request.environment.allowlist, ...request.environment.credentials?.env };
        children.push({
          placement: p.placement,
          names: Object.keys(env).sort(),
          values: Object.values(env),
        });
        if (argv[0] === "/usr/bin/env" && argv.includes(REWARD_FILES.json)) {
          (handle.files as Map<string, Uint8Array>).set(REWARD_FILES.json, reward);
        }
        const echo = { ...command, kind: "argv", argv: ["echo", receipt] } as typeof command;
        return handle.exec(argv[0] === "/usr/bin/env" ? echo : command, request, options);
      };
      return { ...handle, exec, capabilities: record };
    },
    async *list() {
      // The fixture backend lists no placement.
    },
    fence: { stop: async () => ({ kind: "unproven", reason: "the fixture fences nothing" }) },
  } as unknown as sandbox.SandboxProvider;
  const made: RunSandbox = (r: RunSandboxRequest) =>
    contracts.ok({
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
  return { sandbox: made, record, probed: fake.probed, children };
}

/** Where `key` appears in the files under `roots` and in `texts`, by place: the census's finds. */
export function census(
  key: string,
  roots: readonly string[],
  texts: Readonly<Record<string, string>> = {},
): string[] {
  const needle = Buffer.from(key);
  const found: string[] = [];
  const walk = (dir: string, at: string) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const st = statSync(path, { throwIfNoEntry: false });
      if (st?.isDirectory()) {
        walk(path, `${at}/${name}`);
      } else if (st?.isFile() && readFileSync(path).includes(needle)) {
        found.push(`${at}/${name}`);
      }
    }
  };
  roots.forEach((root, i) => walk(root, `<root ${String(i)}>`));
  return [...found, ...Object.keys(texts).filter((k) => texts[k]?.includes(key))];
}
