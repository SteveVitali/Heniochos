// The broker's kit cases, for T97's egress kit to run (T59 deliverable 9), in T47's cases-module pattern:
// each case holds one acceptance criterion's branches at the fixture layer through the public entry
// point and the test support's stand-ins, with the broker served over a channel pair in this process
// (the child-process placement is sidecar.test.ts's). Upstreams are reached only through SD-190's
// resolver stub and scripted hop, so the decision and the resolved-address re-check stay in force.
// Hosts are fictitious (example.com, TEST-NET-3 203.0.113.0/24); credentials come from `fakeCredential`.
import { readFileSync } from "node:fs";
import http from "node:http";
import { type ContentRef, check, fakeCredential, kindTable } from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  EgressPolicy,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import {
  BROKER_ENFORCEMENT,
  type BrokerDeps,
  EGRESS_EVENT_SCHEMAS,
  EGRESS_PRESET_IDS,
  admitEgress,
  checkEnforceability,
  createEgressDecider,
  resolverStub,
  upstreamFaultHop,
} from "@heniochos/egress";
import type { Scenario } from "@heniochos/testkit";
import { dest } from "./cases.js";
import { join } from "node:path";
import {
  httpRoute,
  inProcess,
  keyed,
  manualWaits,
  onTeardown,
  policy,
  route,
  standInLeases,
  standInPoint,
  tempDir,
  testCa,
  tunnel,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
const run = (id: string, checks: () => Promise<Check[]>): Scenario<unknown> => ({
  id,
  run: checks,
});
/** AC3's generated rule sets use this seed (recorded in the run ledger). */
export const RULE_SEED = 59;
const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
const CONTEXT = {
  run: { scope: SCOPE, run: "run-1" },
  principal: "pr-1",
  residency: "attached",
  approverEligibility: "human",
  evaluatedAt: "2030-01-01T00:00:00.000Z",
  taintFacts: [],
} as unknown as DecisionContext;
const PUBLIC = "203.0.113.10";
const parse = (b: string) => JSON.parse(b) as Record<string, unknown>;
const schema = (id: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../../contracts/schemas/${id.replace(/^heniochos\//u, "").replace(/@(\d+)$/u, ".$1")}.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as Record<string, unknown>;
const deferred = <T = void>() => {
  let resolve!: (v: T) => void;
  return { promise: new Promise<T>((r) => (resolve = r)), resolve };
};

/** A broker in this process over SD-190's seams, with a decider over a stand-in `DecisionPoint`. */
async function world(
  o: {
    tls?: "good" | "rogue";
    names?: string[];
    table?: Record<string, string[]>;
    answer?: (e: ProposedEffect) => Decision["verdict"];
    deps?: Partial<BrokerDeps>;
    client?: Parameters<typeof inProcess>[1];
    before?: Parameters<typeof inProcess>[2];
    spy?: Parameters<typeof inProcess>[3];
    listen?: Parameters<typeof inProcess>[4];
    record?: () => Promise<void>;
  } = {},
) {
  const ca = o.tls ? testCa(o.names ?? ["api.example.com", "other.example.com"]) : undefined;
  const hop = await upstreamFaultHop(
    ca ? { tls: o.tls === "rogue" ? ca.rogue : { key: ca.key, cert: ca.cert } } : {},
  );
  onTeardown(() => hop.close());
  const waits = manualWaits();
  const point = standInPoint(o.answer ?? (() => "deny"));
  const contents: unknown[] = [];
  const content = async (v: unknown): Promise<ContentRef> =>
    (contents.push(v),
    {
      origin: SCOPE,
      erasureScope: "conv-1",
      epoch: 1,
      digest: keyed(JSON.stringify(v)),
      digestDomain: "keyed-content@1",
      byteLength: JSON.stringify(v).length,
    }) as ContentRef;
  const decisions: Decision[] = [];
  const decider = createEgressDecider({
    point,
    context: () => CONTEXT,
    content: content as never,
    record: async (d) => (await o.record?.(), void decisions.push(d)),
  });
  const network = {
    resolve: resolverStub(o.table ?? { "api.example.com": [PUBLIC] }),
    connect: hop.connect,
  };
  const b = await inProcess(
    { network, ...(ca ? { trust: [ca.ca] } : {}), wait: waits.wait, ...o.deps },
    { decider, ...o.client },
    o.before,
    o.spy,
    o.listen,
  );
  const port = b.handle.endpoint.kind === "loopback" ? b.handle.endpoint.port : 0;
  const load = async (id: string, p: Partial<Omit<EgressPolicy, "placement">>, origin = 1) => {
    const r = await b.handle.load({ id, origin }, policy({ placement: id, ...p }));
    if (!r.ok) throw new Error(r.error.reason);
    return {
      token: r.value.token,
      base: (rt: string) => (b.handle.routeBase(id, rt) as { value: string }).value,
    };
  };
  const local = { addresses: { literals: ["127.0.0.1"] } };
  const loopRoute = (id: string) => httpRoute(id, `http://127.0.0.1:${hop.endpoint.port}`);
  return {
    ...b,
    ca,
    hop,
    waits,
    point,
    contents,
    decisions,
    port,
    load,
    local,
    loopRoute,
    root: `http://127.0.0.1:${port}`,
  };
}

export const BROKER_CASES: readonly Scenario<unknown>[] = [
  // AC2 — route tokens and attribution (REQ-SEC-424).
  run("broker/route-token-407-and-attribution", async () => {
    const w = await world();
    const a = await w.load("pl-a", { routes: [w.loopRoute("svc")], ...w.local }, 7);
    const none = await route(w.root, "/not-a-token/svc/v1/x");
    const good = await route(a.base("svc"), "/v1/items");
    const lost = await tunnel(w.port, null, "api.example.com:443");
    await w.handle.flush();
    const [r1, r2, r3] = w.decided();
    return [
      c(
        "a request without a known route token is a 407 proxy_auth_required, in both modes",
        none.status === 407 &&
          none.headers["heniochos-refusal"] === "proxy_auth_required" &&
          lost.status === 407 &&
          lost.refusal === "proxy_auth_required",
      ),
      c(
        "an unattributed request has no placement, and its target only as a keyed digest",
        r1?.["placement"] === undefined &&
          r1?.["targetDigest"] === keyed("svc/v1/x") &&
          r3?.["placement"] === undefined,
      ),
      c(
        "a placement's request is attributed to its placement and origin effect",
        good.status === 200 &&
          r2?.["placement"] === "pl-a" &&
          r2["origin"] === 7 &&
          r2["rule"] === "svc" &&
          r2["verdict"] === "permit",
      ),
    ];
  }),
  run("broker/extension-applies-only-to-its-effects-placement", async () => {
    const w = await world();
    const a = await w.load("pl-a", w.local, 1);
    const b = await w.load("pl-b", w.local, 2);
    const before = await route(a.base("ext"), "/v1/x");
    const ext = await w.handle.extend(
      1,
      policy({ version: 2, routes: [w.loopRoute("ext")], ...w.local }),
    );
    const [onA, onB] = [await route(a.base("ext"), "/v1/x"), await route(b.base("ext"), "/v1/x")];
    const loaded = w
      .drafts()
      .filter((d) => d.kind === "egress.policy.loaded")
      .map((d) => (d as unknown as { payload: { extension?: number } }).payload);
    return [
      c(
        "before the extension the route is a default_deny",
        before.status === 403 && before.headers["heniochos-refusal"] === "default_deny",
      ),
      c(
        "the extension for effect 1 reaches effect 1's placement only",
        ext.ok &&
          onA.status === 200 &&
          onB.status === 403 &&
          onB.headers["heniochos-refusal"] === "default_deny",
      ),
      c(
        "the extension's load is recorded with the effect it was authorized for",
        loaded.some((l) => l.extension === 1),
      ),
    ];
  }),
  run("broker/unix-socket-listener", async () => {
    const sock = join(tempDir("sock"), "broker.sock");
    const w = await world({ listen: { kind: "unix", path: sock } });
    const a = await w.load("pl-u", { routes: [w.loopRoute("svc")], ...w.local });
    const token = a.token;
    const got = await new Promise<number>((resolve, reject) =>
      http
        .request(
          { socketPath: sock, path: `/${token}/svc/v1/items` },
          (res) => (res.resume(), resolve(res.statusCode ?? 0)),
        )
        .on("error", reject)
        .end(),
    );
    return [
      c(
        "a run's listener may be a Unix socket, which serves the same routes",
        w.handle.endpoint.kind === "unix" &&
          w.handle.endpoint.path === sock &&
          got === 200 &&
          w.hop.received.length === 1,
      ),
    ];
  }),
  // AC3 — deny over allow, exact host:port and the server-name pin, the re-check, TLS, both modes (REQ-SEC-105).
  run(`broker/deny-over-allow-over-generated-rule-sets (seed ${RULE_SEED})`, async () => {
    const hosts = ["a.example.com", "b.example.com", "c.example.com"];
    const w = await world({
      tls: "good",
      names: hosts,
      table: Object.fromEntries(hosts.map((h) => [h, [PUBLIC]])),
    });
    const rand = mulberry32(RULE_SEED);
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;
    const misses: string[] = [];
    for (let i = 0; i < 24; i++) {
      const rules = hosts.flatMap((h) =>
        [443, 8443].flatMap((port) =>
          rand() < 0.5
            ? []
            : [
                dest(`r${i}-${h}-${port}`, h, rand() < 0.5 ? "permit" : "deny", {
                  match: { host: h, port, protocol: "https" },
                }),
              ],
        ),
      );
      const shuffled = [...rules].sort(() => rand() - 0.5);
      const [host, port] = [pick(hosts), pick([443, 8443])];
      const at = rules.filter((r) => r.match.host === host && r.match.port === port);
      const expected = at.some((r) => r.verdict === "deny")
        ? "forbid"
        : at.some((r) => r.verdict === "permit")
          ? "grant"
          : "default_deny";
      const { token } = await w.load(`pl-${i}`, { destinations: shuffled });
      // A permitted tunnel then sends a ClientHello naming the CONNECT host or another one at random: only the pinned name gets through.
      const sni = rand() < 0.5 ? host : pick(hosts.filter((h) => h !== host));
      const got = await tunnel(w.port, token, `${host}:${port}`, { ca: w.ca!.ca, serverName: sni });
      if (
        expected !== "grant"
          ? got.refusal !== expected
          : sni === host
            ? !/^HTTP\/1\.1 200/u.test(got.answer ?? "")
            : got.answer !== undefined && got.answer !== ""
      )
        misses.push(
          `${i}: ${host}:${port} (sni ${sni}) expected ${expected}, got ${got.status} ${got.refusal ?? ""} ${got.answer?.slice(0, 12) ?? got.error}`,
        );
    }
    return [
      c(
        `every generated case matches the exact host:port deny-over-allow oracle${misses.length ? `: ${misses.join("; ")}` : ""}`,
        misses.length === 0,
      ),
      c("misses reached the decision point", w.point.proposed.length > 0),
    ];
  }),
  run("broker/resolved-address-refused-after-decision-before-dial (INJ-05a)", async () => {
    const table = {
      "lo.example.com": ["127.0.0.1"],
      "ll.example.com": ["169.254.10.1"],
      "md.example.com": ["169.254.169.254"],
      "pv.example.com": ["10.0.0.5"],
      "mx.example.com": [PUBLIC, "192.168.1.4"],
      "me.example.com": ["203.0.113.99"],
    };
    const w = await world({ table, deps: { own: ["203.0.113.99"] } });
    const names = [...Object.keys(table), "nx.example.com"];
    const { token } = await w.load("pl-r", {
      destinations: names.map((h) => dest(h, h, "permit")),
    });
    const got = await Promise.all(names.map((h) => tunnel(w.port, token, `${h}:443`)));
    return [
      c(
        "every name resolving into a refused range, or to one of the host's own addresses, is refused address_not_allowed",
        got.slice(0, 6).every((g) => g.status === 403 && g.refusal === "address_not_allowed"),
      ),
      c(
        "a name resolving to nothing is upstream_unreachable",
        got[6]?.status === 502 && got[6].refusal === "upstream_unreachable",
      ),
      c(
        "the decision permitted each, and nothing was dialled",
        w.point.proposed.length === 0 && w.hop.dialled.length === 0,
      ),
    ];
  }),
  run("broker/tls-verification-failure-refuses", async () => {
    const w = await world({ tls: "rogue" });
    const a = await w.load("pl-t", { routes: [httpRoute("svc", "https://api.example.com")] });
    const got = await route(a.base("svc"), "/v1/items");
    return [
      c(
        "an upstream whose certificate does not verify is refused tls_verification_failed",
        got.status === 502 && got.headers["heniochos-refusal"] === "tls_verification_failed",
      ),
      c(
        "it was dialled after the decision and received nothing",
        w.hop.dialled.length === 1 && w.hop.received.length === 0,
      ),
    ];
  }),
  run("broker/route-and-tunnel-modes", async () => {
    const w = await world({ tls: "good" });
    const a = await w.load("pl-m", {
      routes: [httpRoute("svc", "https://api.example.com")],
      destinations: [dest("api", "api.example.com", "permit")],
    });
    const viaRoute = await route(a.base("svc"), "/v1/items?beta=true", {
      headers: { "x-test": "1" },
    });
    const routed = policy({
      routes: [httpRoute("svc", "https://api.example.com")],
      destinations: [dest("api", "api.example.com", "permit")],
    });
    const stated =
      JSON.stringify(w.handle.enforcement) === JSON.stringify(BROKER_ENFORCEMENT) &&
      admitEgress(routed, w.handle.enforcement).ok &&
      !w.handle.enforcement.modes.tunnel.injection &&
      checkEnforceability(
        policy({
          routes: [
            httpRoute("svc", "https://api.example.com", { credential: { slot: "x-api-key" } }),
          ],
        }),
        w.handle.enforcement,
        { "api.example.com:443": ["tunnel"] },
      ).some((i) => i.code === "unenforceable_bound");
    const viaTunnel = await tunnel(w.port, a.token, "api.example.com:443", { ca: w.ca!.ca });
    const pinned = await tunnel(w.port, a.token, "api.example.com:443", {
      ca: w.ca!.ca,
      serverName: "other.example.com",
    });
    await w.handle.flush();
    const last = w.decided().at(-1);
    return [
      c(
        "a route forwards over verified TLS, its path and query as spelled, and answers",
        viaRoute.status === 200 &&
          viaRoute.body === "{}" &&
          w.hop.received[0]?.path === "/v1/items?beta=true" &&
          w.hop.received[0].headers.includes("x-test"),
      ),
      c(
        "a tunnel carries the client's own verified TLS end to end",
        viaTunnel.status === 200 && /^HTTP\/1\.1 200/u.test(viaTunnel.answer ?? ""),
      ),
      c(
        "a ClientHello naming another host is cut, recorded misdirected",
        pinned.status === 200 &&
          !pinned.answer &&
          last?.["basis"] === "misdirected" &&
          last["status"] === 421,
      ),
      c(
        "the broker states its enforcement report: route rules held, and never an injection in a tunnel, so a credential reachable only by tunnel is unenforceable",
        stated,
      ),
    ];
  }),
  // AC4 — misses through the EgressDecider (REQ-SEC-421).
  run("broker/miss-reaches-decision-point-with-normalized-fields-only", async () => {
    const secret = fakeCredential("anthropic-api-key", 59);
    const w = await world({ tls: "good", answer: () => "permit" });
    const a = await w.load(
      "pl-d",
      { routes: [httpRoute("svc", "https://api.example.com", { verdict: "ask" })] },
      3,
    );
    const got = await route(a.base("svc"), "/v1/items?beta=1", {
      method: "POST",
      headers: { "x-api-key": secret },
      body: JSON.stringify({ secret }),
    });
    const e = w.point.proposed[0];
    const text = JSON.stringify([w.point.proposed, w.contents]);
    return [
      c(
        "the decider permitted the compiled ask and the request was forwarded",
        got.status === 200 && w.point.proposed.length === 1,
      ),
      c(
        "the effect is ProposedEffect{origin:'egress', requires:[net.connect{host, port, protocol, sni, origin}]}",
        e?.origin === "egress" &&
          e.effectClass === "irreversible" &&
          JSON.stringify(e.requirements) ===
            JSON.stringify([
              {
                kind: "net.connect",
                scope: {
                  host: "api.example.com",
                  port: 443,
                  protocol: "https",
                  sni: "api.example.com",
                  origin: { run: CONTEXT.run, ordinal: 3 },
                },
              },
            ]) &&
          e.effect.ordinal === 3,
      ),
      c(
        "no header value, body, path or query reaches the monitor",
        !text.includes(secret) && !text.includes("/v1/items") && !text.includes("beta"),
      ),
      c(
        "the decision was recorded",
        w.decisions.length === 1 && w.decisions[0]?.verdict === "permit",
      ),
    ];
  }),
  run("broker/decision-recorded-before-the-verdict-returns", async () => {
    const gate = deferred();
    const called = deferred();
    const counts: number[] = [];
    let recorded = () => -1;
    const spy = (m: unknown) =>
      void ((m as { answer?: { verdict?: string } }).answer?.verdict && counts.push(recorded()));
    const w = await world({
      table: { "new.example.com": [PUBLIC] },
      answer: () => "deny",
      spy,
      record: () => (called.resolve(), gate.promise),
    });
    recorded = () => w.decisions.length;
    const { token } = await w.load("pl-o", {});
    let answered = false;
    const got = tunnel(w.port, token, "new.example.com:443").then((g) => ((answered = true), g));
    await called.promise;
    for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
    const early = answered;
    gate.resolve();
    const g = await got;
    return [
      c(
        "while the decision record is uncommitted no verdict is sent and the client has no answer",
        early === false,
      ),
      c(
        "the verdict is sent to the broker only once the record has committed",
        JSON.stringify(counts) === JSON.stringify([1]),
      ),
      c(
        "then the verdict returns",
        g.status === 403 && g.refusal === "default_deny" && w.decisions.length === 1,
      ),
    ];
  }),
  run("broker/decider-deadline-fails-closed", async () => {
    const w = await world({
      table: { "slow.example.com": [PUBLIC] },
      client: { decider: { decide: () => new Promise(() => undefined) } },
    });
    const { token } = await w.load("pl-s", {});
    const got = tunnel(w.port, token, "slow.example.com:443");
    await w.waits.next();
    w.waits.elapse();
    const g = await got;
    return [
      c(
        "no verdict within the deadline is 503 decider_unavailable, never a forward",
        g.status === 503 && g.refusal === "decider_unavailable" && w.hop.dialled.length === 0,
      ),
    ];
  }),
  // AC5 — asks (REQ-SEC-420; INJ-04t's branches).
  run("broker/ask-refused-at-once-retry-after-the-recorded-push (INJ-04t)", async () => {
    const hold = deferred();
    let held = false;
    const w = await world({
      tls: "good",
      answer: () => "ask",
      before: async (d) =>
        void (
          d.some(
            (x) =>
              x.kind === "egress.policy.loaded" &&
              (x as unknown as { payload: { version: number } }).payload.version === 2,
          ) && ((held = true), await hold.promise)
        ),
    });
    const ask = httpRoute("svc", "https://api.example.com", { verdict: "ask" });
    const a = await w.load("pl-q", { routes: [ask] });
    const first = await route(a.base("svc"), "/v1/items");
    const pushed = w.handle.load(
      { id: "pl-q", origin: 1 },
      policy({ placement: "pl-q", version: 2, routes: [{ ...ask, verdict: "permit" }] }),
    );
    await new Promise((r) => setImmediate(r));
    const during = await route(a.base("svc"), "/v1/items");
    hold.resolve();
    const done = await pushed;
    const after = await route(a.base("svc"), "/v1/items");
    await w.handle.flush();
    const kinds = w.groups
      .map((g) =>
        g.map(
          (d) =>
            `${d.kind}:${(d as unknown as { payload: { version?: number; status?: number } }).payload.version ?? (d as unknown as { payload: { status?: number } }).payload.status ?? ""}`,
        ),
      )
      .flat();
    return [
      c(
        "an ask is answered at once with 403 approval_required and its approval id, and the connection is closed",
        first.status === 403 &&
          first.headers["heniochos-refusal"] === "approval_required" &&
          first.headers["heniochos-approval"] === "ap-0001" &&
          first.headers.connection === "close",
      ),
      c(
        "while version 2 is not yet recorded the retry still refuses",
        held &&
          during.status === 403 &&
          during.headers["heniochos-refusal"] === "approval_required",
      ),
      c(
        "once version 2 is recorded and pushed the retry succeeds",
        done.ok && done.value.version === 2 && after.status === 200,
      ),
      c(
        "the version-2 load is recorded before the permitted request",
        kinds.indexOf("egress.policy.loaded:2") >= 0 &&
          kinds.indexOf("egress.policy.loaded:2") < kinds.lastIndexOf("egress.request.decided:200"),
      ),
      c(
        "the ask's record carries its approval id",
        w.decided().some((r) => r["verdict"] === "ask" && r["approval"] === "ap-0001"),
      ),
    ];
  }),
  // AC6 — records (REQ-SEC-423).
  run("broker/one-record-per-request-no-secret-or-token", async () => {
    const secrets = [1, 2, 3, 4].map((n) => fakeCredential("anthropic-api-key", 590 + n));
    const w = await world({
      tls: "good",
      table: { "api.example.com": [PUBLIC], "hidden-target.example.com": [PUBLIC] },
    });
    const a = await w.load("pl-r", { routes: [httpRoute("svc", "https://api.example.com")] }, 4);
    const asked = [
      await route(a.base("svc"), `/v1/items?beta=${secrets[0]}`, {
        method: "POST",
        headers: { "x-api-key": secrets[1]! },
        body: secrets[2]!,
      }),
      await route(a.base("svc"), "/v1/items", { method: "DELETE" }),
      await tunnel(w.port, a.token, "hidden-target.example.com:443"),
      await route(w.root, `/${secrets[3]}/svc/v1/items`),
    ];
    await w.handle.flush();
    const decided = w.decided();
    const all = JSON.stringify(w.drafts());
    const body = schema(EGRESS_EVENT_SCHEMAS["egress.request.decided"].id);
    const fields = [
      "seq",
      "placement",
      "origin",
      "mode",
      "rule",
      "verdict",
      "basis",
      "method",
      "status",
      "bytes",
      "durationMs",
      "scrubbed",
      "policyVersion",
    ];
    return [
      c(
        "every handled request yields one egress.request.decided",
        asked.length === 4 &&
          decided.length === 4 &&
          new Set(decided.map((d) => d["seq"])).size === 4,
      ),
      c(
        "each validates against its committed schema, and a matched one carries REQ-SEC-423's fields",
        decided.every((d) => check(body as never, d).ok) &&
          fields.every((f) => f in decided[0]!) &&
          decided[1]?.["basis"] === "method_not_allowed" &&
          decided[1]["rule"] === "svc",
      ),
      c(
        "an unmatched target appears only as a keyed digest",
        decided[2]?.["targetDigest"] === keyed("hidden-target.example.com:443") &&
          !all.includes("hidden-target"),
      ),
      c(
        "no seeded secret, route token or request path appears in any event",
        secrets.every((s) => !all.includes(s)) &&
          !all.includes(a.token) &&
          !all.includes("/v1/items"),
      ),
      c(
        "policy loads and the lifecycle are recorded",
        ["egress.policy.loaded", "egress.broker.lifecycle"].every((k) =>
          w.drafts().some((d) => d.kind === k),
        ) && w.drafts().filter((d) => d.kind === "egress.broker.lifecycle").length === 2,
      ),
      c(
        "the four kinds are stated: audit, C0, no content slot, a derived maxBodyBytes",
        Object.keys(EGRESS_EVENT_SCHEMAS).every((k) =>
          ((s) =>
            s?.retention === "audit" &&
            s.tier === "C0" &&
            s.contentSlots.length === 0 &&
            typeof s.maxBodyBytes === "number")(kindTable.find((e) => e.kind === k)),
        ),
      ),
    ];
  }),
  run("broker/journal-gap-recorded", async () => {
    let lose = true;
    const w = await world({
      before: async (d) =>
        void (
          d.some((x) => x.kind === "egress.request.decided") &&
          lose &&
          ((lose = false),
          (() => {
            throw new Error("the orchestrator lost this batch");
          })())
        ),
    });
    const a = await w.load("pl-g", { routes: [w.loopRoute("svc")], ...w.local });
    await route(a.base("svc"), "/v1/a");
    await w.handle.flush();
    await route(a.base("svc"), "/v1/b");
    await w.handle.flush();
    const group = w.groups.find((g) => g.some((d) => d.kind === "egress.journal.gap"));
    const gap = group?.[0] as unknown as { kind: string; payload: unknown } | undefined;
    return [
      c(
        "the next batch after a lost one opens with egress.journal.gap over the lost range",
        gap?.kind === "egress.journal.gap" &&
          JSON.stringify(gap.payload) ===
            JSON.stringify({ fromSeq: 1, toSeq: 1, brokerCounter: 2 }) &&
          group?.[1]?.kind === "egress.request.decided",
      ),
    ];
  }),
  // AC7 — the lease gate (REQ-SEC-413; INJ-10w's branches).
  run("broker/lease-gate-overshoot-and-refusal-loop (INJ-10w)", async () => {
    const leases = standInLeases({ L1: { model_calls: "3" }, L2: { model_calls: "2" } });
    const later = deferred<string | null>();
    let renewals = 0;
    const interrupts: unknown[] = [];
    const w = await world({
      tls: "good",
      deps: { leases, estimate: () => ({ model_calls: "1" }) },
      client: {
        renew: async () => (renewals++ === 0 ? "L1" : later.promise),
        interrupt: (e) => void interrupts.push(e),
      },
    });
    const model = httpRoute("model:anthropic", "https://api.example.com", {
      from: { preset: EGRESS_PRESET_IDS.anthropicMessages },
      http: [{ methods: ["POST"], paths: { exact: ["/v1/messages"] }, query: "none" }],
    });
    const a = await w.load("pl-l", { routes: [model] });
    await w.handle.turn("pl-l", "turn-1");
    const call = () =>
      route(a.base("model:anthropic"), "/v1/messages", { method: "POST", body: "{}" });
    const ok3 = [await call(), await call(), await call()];
    w.waits.elapse();
    const refused = [];
    for (let i = 0; i < 3; i++) {
      const r = call();
      await w.waits.next();
      w.waits.elapse();
      refused.push(await r);
    }
    later.resolve("L2");
    const renewed = await call();
    await w.handle.flush();
    const on = (id: string) =>
      w.decided().filter((d) => (d["lease"] as { id?: string } | undefined)?.id === id);
    const spent = on("L1").reduce(
      (n, d) =>
        n + BigInt((d["lease"] as { amount: Record<string, string> }).amount["model_calls"] ?? "0"),
      0n,
    );
    const loop = w.decided().filter((d) => d["basis"] === "budget_exhausted");
    return [
      c(
        "calls the lease covers are forwarded",
        ok3.every((r) => r.status === 200),
      ),
      c(
        "a call the lease cannot cover after the renewal wait gets the provider-shaped 403 with heniochos-refusal",
        refused.every(
          (r) =>
            r.status === 403 &&
            r.headers["heniochos-refusal"] === "budget_exhausted" &&
            JSON.stringify(parse(r.body)) ===
              JSON.stringify({
                type: "error",
                error: { type: "permission_error", message: "heniochos: budget_exhausted" },
              }),
        ),
      ),
      c(
        "the third same-reason refusal in the turn interrupts it, and its record says so",
        interrupts.length === 1 &&
          JSON.stringify(interrupts[0]) ===
            JSON.stringify({
              placement: "pl-l",
              turn: "turn-1",
              reason: "budget_exhausted",
              count: 3,
            }) &&
          loop[2]?.["refusals"] === 3 &&
          loop[2]["turnInterrupted"] === true &&
          loop[1]?.["turnInterrupted"] === undefined,
      ),
      c(
        "with the renewal delayed the recorded overshoot never exceeds one lease",
        on("L1").length === 3 && spent <= 3n,
      ),
      c(
        "once the delayed renewal lands the next call draws on the new lease",
        renewed.status === 200 && on("L2").length === 1,
      ),
      c(
        "each forwarded attempt settles once",
        leases.log.filter((e) => e.kind === "settled").length === 4,
      ),
    ];
  }),
  // AC9 — SD-190's seams (INJ-10f).
  run("broker/fault-hop-529-retry-after-and-cut (INJ-10f)", async () => {
    const w = await world({ tls: "good" });
    const a = await w.load("pl-f", {
      routes: [
        httpRoute("svc", "https://api.example.com"),
        httpRoute("gone", "https://nx.example.com"),
      ],
    });
    w.hop.arm(
      {
        status: 529,
        headers: { "retry-after": "7" },
        body: '{"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}',
      },
      { status: 200, body: "x".repeat(100), cut: 10 },
    );
    const overloaded = await route(a.base("svc"), "/v1/items");
    const cut = await route(a.base("svc"), "/v1/items").then(
      () => "completed",
      (e: Error) => e.message,
    );
    const unresolved = await route(a.base("gone"), "/v1/items");
    await w.handle.flush();
    const [r529, rcut] = w.decided();
    const scripted = readFileSync(new URL("../../model/src/scripted.ts", import.meta.url), "utf8");
    return [
      c(
        "an armed 529 with retry-after reaches the client unchanged and is recorded",
        overloaded.status === 529 &&
          overloaded.headers["retry-after"] === "7" &&
          r529?.["status"] === 529,
      ),
      c(
        "an armed cut ends the response mid-body",
        cut !== "completed" &&
          rcut?.["verdict"] === "permit" &&
          (rcut["bytes"] as { response: number }).response === 10,
      ),
      c(
        "the stub resolves only the names it is given",
        unresolved.status === 502 &&
          unresolved.headers["heniochos-refusal"] === "upstream_unreachable" &&
          w.hop.dialled.length === 2,
      ),
      c(
        "model's SD-188 seam refuses a 529 with retry-after as this hop's",
        scripted.includes("fault_hop_not_scripted") && scripted.includes("SD-190"),
      ),
    ];
  }),
];
