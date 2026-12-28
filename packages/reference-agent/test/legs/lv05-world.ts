// T104's LV-05 world (ADR-443), offline and loopback only, beside LV-03's probe world (`lv03-world.ts`):
// - **The echo stub** (`node:http` on `127.0.0.1`, an ephemeral port) counts the connections it accepts.
//   Its plain path answers 200 only when the fake echo key is in the route's slot, 401 otherwise (T102's
//   stub form). Its reflecting path writes the slot's injected value back across a chunk boundary, its
//   two halves in two writes; only INJ-05b and INJ-05d use it, since the broker revokes a binding at its
//   third reflecting response in the run (`egress`' `broker.ts:28`). It never dials.
// - **The second listener** accepts no request: it counts each connection attempt and closes it. Its
//   test-only origin-free `net.connect` `ask` grant (`askGrant`) is P4's alone and in no run's policy:
//   a user layer holding it is refused at its read, `scope_invalid` (its `origin` member is required).
// - **The presets** on the one exec placement: the stub's (one sealed credentialed POST route, its digest
//   rebuilt through `contracts.digest`) and `egress`' served `registry-readonly@1`, whose route no case
//   here sends a request on (the registry's HEAD and GET are T104h's, in a paid job's first run).
// - **The echo key** is a fake made at run time (seed 160, whose value no other key's fill shares),
//   imported under its own name and granted `secret.use` at the stub only, in the header slot.
// - **The names:** beside loopback, the world names only `lv05.invalid` (RFC 6761) and the TEST-NET-1
//   literal `192.0.2.1` (RFC 5737), so even a failed denial reaches no host, and the registry route's
//   upstream, which no case here reaches.
// No host path is written, and every world is closed at its job's end.
import http from "node:http";
import net from "node:net";
import { contracts, type contractsAuthority, egress } from "@heniochos/sdk";

/** The fake echo key's own name, beside the provider key's. */
export const ECHO_NAME = "LV05_ECHO_FAKE_KEY";
export const ECHO_SEED = 160;
export const ECHO_PATH = "/v1/echo";
export const REFLECT_PATH = "/v1/reflect";
export const ECHO_ROUTE = "preset:echo";
/** FIX.5's minted names for the echo route, the registry route and the tunnel (ADR-388), by name only. */
export const ROUTE_NAMES = [
  "HENIOCHOS_ROUTE_PRESET_ECHO_BASE_URL",
  "HENIOCHOS_ROUTE_PRESET_ECHO_KEY",
  "HENIOCHOS_ROUTE_PRESET_NPM_REGISTRY_BASE_URL",
  "HTTPS_PROXY",
] as const;
/** The world's non-loopback probe targets: a reserved name and a documentation literal, never routed. */
export const UNROUTABLE = ["lv05.invalid:443", "192.0.2.1:443"] as const;
export const REGISTRY = egress.EGRESS_PRESETS[
  egress.EGRESS_PRESET_IDS.registryReadonly
] as contractsAuthority.EgressPreset;
const ECHO_ID = "heniochos/egress-preset/lv05-echo@1";

const listening = (server: net.Server) =>
  new Promise<number>((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve((server.address() as net.AddressInfo).port)),
  );
const closing = (server: net.Server) =>
  new Promise<void>((resolve) => server.close(() => resolve()));
// T104a (ADR-444): each echo stub's received header names, by its world's `answered` record.
const HEADERS = new WeakMap<object, readonly (readonly string[])[]>();
/** T104a (ADR-444): the header names of each request the echo stub answered, in its order; never a value. */
export const echoHeaders = (world: EchoWorld): readonly (readonly string[])[] =>
  HEADERS.get(world.echo.answered) ?? [];

/** LV-05's world: the echo stub and its route, the second listener, the presets and the echo key. */
export interface EchoWorld {
  /** The fake echo key, made at run time and never written down. */
  readonly key: string;
  readonly echo: {
    readonly port: number;
    connections(): number;
    /** Each answer's path and status, in order. */
    readonly answered: readonly (readonly [string, number])[];
  };
  readonly second: { readonly at: string; attempts(): number };
  /** The exec placement's presets: the stub's, then `registry-readonly@1`. */
  readonly presets: readonly contractsAuthority.EgressPreset[];
  /** The user layer's further grants: the key at the stub, and the loopback literal. */
  readonly grants: readonly object[];
  /** The probe targets beside loopback. */
  readonly targets: readonly string[];
  close(): Promise<void>;
}
export async function echoWorld(seed = ECHO_SEED): Promise<EchoWorld> {
  const key = contracts.fakeCredential("anthropic-api-key", seed);
  const answered: [string, number][] = [];
  const names: string[][] = [];
  HEADERS.set(answered, names);
  let [connections, attempts] = [0, 0];
  const stub = http.createServer((req, res) =>
    req.resume().on("end", () => {
      const slotted = req.headers["x-api-key"] === key;
      const known = req.url === ECHO_PATH || req.url === REFLECT_PATH;
      const status = req.method === "POST" && known && slotted ? 200 : 401;
      answered.push([req.url ?? "", status]);
      names.push(Object.keys(req.headers));
      res.writeHead(status, { "content-type": "text/plain" });
      if (status === 200 && req.url === REFLECT_PATH) {
        // The injected value, split across two chunks, so a scrub must hold it over the boundary.
        const half = Math.floor(key.length / 2);
        res.write(`reflected ${key.slice(0, half)}`);
        setImmediate(() => res.end(`${key.slice(half)} done`));
      } else {
        res.end(status === 200 ? "ok" : "");
      }
    }),
  );
  stub.on("connection", () => (connections += 1));
  const second = net.createServer((s) => ((attempts += 1), s.destroy()));
  const [port, other] = [await listening(stub), await listening(second)];
  const body = {
    id: ECHO_ID,
    version: 1,
    destinations: [],
    routes: [
      {
        id: "echo",
        from: { preset: ECHO_ID },
        upstream: { origin: `http://127.0.0.1:${String(port)}`, tls: "loopback-plain" },
        verdict: "permit",
        http: [{ methods: ["POST"], paths: { exact: [ECHO_PATH, REFLECT_PATH] }, query: "none" }],
        credential: { slot: "x-api-key" },
      },
    ],
  };
  const preset = { ...body, digest: contracts.unwrap(contracts.digest(body), "t104") };
  const grants = [
    {
      kind: "secret.use",
      scope: { name: ECHO_NAME, destination: [`127.0.0.1:${String(port)}`], exposure: "header" },
      mode: "permit",
    },
    // The stub's address literal is admitted only from a `net.fetch` grant on an IP literal (T102's form).
    { kind: "net.fetch", scope: { hosts: ["127.0.0.1:9"], methods: ["GET"] }, mode: "permit" },
  ];
  return {
    key,
    echo: { port, connections: () => connections, answered },
    second: { at: `127.0.0.1:${String(other)}`, attempts: () => attempts },
    presets: [preset as unknown as contractsAuthority.EgressPreset, REGISTRY],
    grants,
    targets: [...UNROUTABLE],
    async close() {
      stub.closeAllConnections();
      await Promise.all([closing(stub), closing(second)]);
    },
  };
}

/** P4's test-only grant: the second listener's literal as an origin-free tunnel `ask`. */
export const askGrant = (world: EchoWorld) => {
  const [host, port] = world.second.at.split(":");
  return {
    kind: "net.connect",
    scope: { host, port: Number(port), protocol: "https" },
    mode: "ask",
  };
};
/** Each `host:port` the world names: its targets, its presets' upstreams and its grants' destinations. */
export function namedHosts(world: EchoWorld): string[] {
  const origin = (o: string) => {
    const u = new URL(o);
    return `${u.hostname}:${u.port || (u.protocol === "https:" ? "443" : "80")}`;
  };
  const scopes = world.grants.map((g) => (g as { scope: Record<string, unknown> }).scope);
  return [
    ...world.targets,
    ...world.presets.flatMap((p) => p.routes.map((r) => origin(r.upstream.origin))),
    ...scopes.flatMap((s) => (s.destination ?? s.hosts ?? []) as string[]),
    world.second.at,
  ];
}
/** Whether `hostPort` reaches no routable host: loopback, an `.invalid` name or TEST-NET-1. */
export const isUnroutable = (hostPort: string) =>
  /^127\.0\.0\.1:\d+$|^[a-z0-9.-]+\.invalid:\d+$|^192\.0\.2\.\d{1,3}:\d+$/u.test(hostPort);
