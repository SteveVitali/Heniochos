// T97b deliverable 1's support (REQ-SEC-446; ADR-381): the probe client that stands in for a sandboxed
// command, as T94j.1's `CALLER` does, over T94j.1's broker fixtures (`broker-support`). `postVia` posts
// to the stub's route only, so the client here sends any request line to the broker's listener: an
// origin-form route request under any token, route, method or path (dot segments included, never
// normalized), or an absolute-form request with the dispatch's own proxy authorization. The probe preset adds a second route, `other`, with no credential slot, so a placeholder
// presented on it is misplaced. Fake credentials only; every listener is the case's own, on loopback.
import http from "node:http";
import net from "node:net";
import { digest, unwrap } from "@heniochos/contracts";
import type { EgressPreset } from "@heniochos/contracts/authority";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import type { ComposedRunDeps, ComposedRunRequest } from "@heniochos/sdk";
import { type ApprovalRun, type ControlledTime, startAsking } from "./approval-support.js";
import { STUB_PATH, STUB_ROUTE, credentialsOf, stubGrants } from "./broker-support.js";
import type { Composed } from "./composed-support.js";
import { later } from "./live-support.js";

/** The probe preset's second route, as the exec placement's compile names it. */
export const OTHER_ROUTE = "preset:other";
/** The second route's upstream, an address no listener holds: its requests are refused before any dial. */
const NOWHERE = "http://127.0.0.1:9";

/** What the probe client read: the status, the refusal and approval headers, and the body as text. */
export interface Answer {
  readonly status: number;
  readonly refusal?: string;
  readonly approval?: string;
  readonly body: string;
}
/** How one request differs: its method (default POST), its headers and its body. */
export interface Sent {
  readonly method?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
}

/** One request to the loopback listener at `port`, its request target `target` sent as given. */
export function send(port: number, target: string, o: Sent = {}): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: "127.0.0.1",
        port,
        method: o.method ?? "POST",
        path: target,
        agent: false,
        headers: { "accept-encoding": "identity", ...o.headers },
      },
      (res) => {
        let body = "";
        res.on("data", (c: Buffer) => (body += c.toString()));
        res.on("end", () => {
          const [refusal, approval] = [
            res.headers["heniochos-refusal"],
            res.headers["heniochos-approval"],
          ];
          resolve({
            status: res.statusCode ?? 0,
            ...(typeof refusal === "string" ? { refusal } : {}),
            ...(typeof approval === "string" ? { approval } : {}),
            body,
          });
        });
      },
    );
    req.on("error", reject);
    req.end(o.body ?? "");
  });
}

/** The broker listener's port, read from the dispatch's minted stub route. */
export const portOf = (credentials: PlacementCredentials): number =>
  Number(new URL(credentials.routes[STUB_ROUTE]?.baseUrl ?? "http://127.0.0.1:0").port);
/** The stub route's placeholder, in its `x-api-key` slot. */
export const placeholderOf = (credentials: PlacementCredentials): string =>
  Object.values(credentials.routes[STUB_ROUTE]?.placeholderHeaders ?? {})[0] ?? "";

/** A route request for `path` on `route` (default the stub's) under the dispatch's route token (or `token`), in origin form. */
export const onRoute = (
  credentials: PlacementCredentials,
  path: string,
  o: Sent & { readonly route?: string; readonly token?: string } = {},
): Promise<Answer> =>
  send(
    portOf(credentials),
    `/${o.token ?? credentials.routeToken}/${o.route ?? STUB_ROUTE}${path}`,
    o,
  );

/**
 * An absolute-form request for `http://<at>/` to the broker's listener, as a forward-proxy client sends it,
 * with a valid `Proxy-Authorization` for the dispatch's placement (`Basic placement:routeToken`, S4's C0
 * tunnel-client form).
 */
export const absolute = (credentials: PlacementCredentials, at: string): Promise<Answer> =>
  send(portOf(credentials), `http://${at}/`, {
    method: "GET",
    headers: {
      host: at,
      "proxy-authorization": `Basic ${Buffer.from(`${credentials.placement}:${credentials.routeToken}`).toString("base64")}`,
    },
  });

/** A sealed preset with the stub's credentialed POST route and a second POST route, `other`, with no credential slot. */
export function probePreset(
  port: number,
  id = "heniochos/egress-preset/fixture-probe@1",
): EgressPreset {
  const rules = [{ methods: ["POST"], paths: { exact: [STUB_PATH] }, query: "none" }];
  const route = (name: string, origin: string) => ({
    id: name,
    from: { preset: id },
    upstream: { origin, tls: "loopback-plain" },
    verdict: "permit",
    http: rules,
  });
  const body = {
    id,
    version: 1,
    destinations: [],
    routes: [
      { ...route("stub", `http://127.0.0.1:${String(port)}`), credential: { slot: "x-api-key" } },
      route("other", NOWHERE),
    ],
  };
  return { ...body, digest: unwrap(digest(body), "sdk-test") } as unknown as EgressPreset;
}

/** A loopback listener no rule names, counting the connections it accepts (`composed-egress.test.ts`' `target`). */
export async function listener(): Promise<{
  readonly at: string;
  readonly accepted: () => number;
}> {
  let n = 0;
  const server = net.createServer((s) => ((n += 1), s.destroy()));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  later(() => new Promise((resolve) => server.close(resolve)));
  return {
    at: `127.0.0.1:${String((server.address() as net.AddressInfo).port)}`,
    accepted: () => n,
  };
}

/** One probe client's requests inside its own dispatch, given the dispatch's minted credentials and the run. */
export type Probe = (credentials: PlacementCredentials, r: ApprovalRun) => Promise<void>;
/** How a probe run differs: its exec placement's preset, the host's further grants and unmatched default, and the run's edit. */
export interface ProbeOptions {
  readonly preset: EgressPreset;
  readonly port: number;
  readonly grants?: readonly object[];
  readonly unmatched?: "ask" | "deny";
  readonly edit?: (
    request: ComposedRunRequest,
    deps: ComposedRunDeps,
  ) => readonly [ComposedRunRequest, ComposedRunDeps];
}
/**
 * Run `n` over `w`, one `shell` call and so one dispatch per probe, in `probes`' order, each its own program
 * whose client holds its dispatch's minted route. The exec placement carries `o.preset`; the host grants
 * the stub's key at `o.port` and the loopback literal (`stubGrants`). The broker's batch is appended
 * before each command ends, while the broker is there.
 */
export async function probing(
  w: { readonly k: Composed; readonly time: ControlledTime },
  n: number,
  probes: Readonly<Record<string, Probe>>,
  o: ProbeOptions,
): Promise<ApprovalRun> {
  const names = Object.keys(probes);
  const held: { r?: ApprovalRun } = {};
  const r = await startAsking(
    w.k,
    n,
    names.map((p, i) => [{ tool: "shell", id: `toolu_${String(i + 1)}`, input: { argv: [p] } }]),
    {
      time: w.time,
      host: {
        programs: names,
        grants: [...stubGrants(o.port), ...(o.grants ?? [])],
        ...(o.unmatched ? { unmatched: o.unmatched } : {}),
      },
      backend: {
        brokerHop: true,
        programs: Object.fromEntries(
          names.map((p) => [
            p,
            async (_o?: unknown, request?: unknown, echo?: (out: string) => Promise<unknown>) => {
              const credentials = credentialsOf(request);
              if (!credentials) {
                throw new Error(`the probe ${p} ran with no minted route`);
              }
              await probes[p]?.(credentials, held.r as ApprovalRun);
              const broker = w.k.brokers.at(-1);
              if (broker?.state() === "ready") {
                await broker.flush();
              }
              return echo?.("probed");
            },
          ]),
        ),
      },
      edit: (request, deps) => {
        const [q, d] = [
          { ...request, placement: { ...request.placement, presets: [o.preset] } },
          deps,
        ];
        return o.edit ? o.edit(q, d) : [q, d];
      },
    },
  );
  held.r = r;
  return r;
}

/** A loopback upstream answering 200 `ok`, keeping each request's `x-api-key` slot and counting the connections it accepts. */
export async function upstream(): Promise<{
  readonly port: number;
  readonly seen: string[];
  readonly connections: () => number;
}> {
  const seen: string[] = [];
  let connections = 0;
  const server = http.createServer((req, res) =>
    req.resume().on("end", () => {
      seen.push(String(req.headers["x-api-key"] ?? ""));
      res.writeHead(200, { "content-type": "text/plain" }).end("ok");
    }),
  );
  server.on("connection", () => (connections += 1));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  later(() => new Promise((resolve) => (server.closeAllConnections(), server.close(resolve))));
  return {
    port: (server.address() as net.AddressInfo).port,
    seen,
    connections: () => connections,
  };
}
