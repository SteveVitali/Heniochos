// The secret broker's kit cases, for T97's egress kit to run (T60 deliverable 8), in T47's and T59's
// cases-module pattern: each case holds one acceptance criterion's branches at the fixture layer through
// the public entry point and the test support's stand-ins (custody with fresh bytes per read, the decision
// point, a checking upstream), with the broker served over a channel pair in this process. Upstreams are
// reached only through SD-190's resolver stub, so decide-before-dial and the address re-check stay in
// force. Hosts are fictitious; the one secret is built at run time by `fakeCredential`, and every check
// is a boolean, so no value is printed. The child-process placements are custody.test.ts's and secrets.test.ts's.
import { readFileSync } from "node:fs";
import net from "node:net";
import { join } from "node:path";
import tls from "node:tls";
import {
  type ContentRef,
  type RunRef,
  check,
  fakeCredential,
  findCredentials,
  kindTable,
} from "@heniochos/contracts";
import type { DecisionContext, EgressRouteRule } from "@heniochos/contracts/authority";
import { SECRET_LIMITS } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  BROKER_ENFORCEMENT,
  type BrokerClientDeps,
  type BrokerDeps,
  type BrokerStart,
  EGRESS_PRESETS,
  EGRESS_PRESET_IDS,
  SCRUBBED,
  SECRET_EVENT_SCHEMAS,
  type SecretUseGrant,
  admitCredentialHandle,
  admitEgress,
  brokeredHandle,
  checkPolicy,
  compileBindings,
  connectBroker,
  createEgressDecider,
  createScrubber,
  credentialCensus,
  credentialPlan,
  exportCredential,
  fingerprintCheck,
  mintPlaceholder,
  resolverStub,
  scrubHeaders,
  serveBroker,
} from "@heniochos/egress";
import type { Scenario } from "@heniochos/testkit";
import { dest } from "./cases.js";
import {
  type Answer,
  type UpstreamAnswer,
  channelPair,
  credentialUpstream,
  httpRoute,
  keyed,
  onTeardown,
  policy,
  route,
  standInCustody,
  standInPoint,
  tempDir,
  testCa,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
const run = (id: string, checks: () => Promise<Check[]>): Scenario<unknown> => ({
  id,
  run: checks,
});
/** AC4's placeholder property test uses this seed (recorded in the run ledger). */
export const PLACEHOLDER_SEED = 60;
const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const SECRET = fakeCredential("anthropic-api-key", 60);
export const NAME = "PROVIDER_API_KEY";
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
export const RUN = { scope: SCOPE, run: "run-1" } as unknown as RunRef;
const CONTEXT = {
  run: RUN,
  principal: "pr-1",
  residency: "attached",
  approverEligibility: "human",
  evaluatedAt: "2030-01-01T00:00:00.000Z",
  taintFacts: [],
} as unknown as DecisionContext;
const EXPIRES = "2030-01-01T00:00:00.000Z";
const PUBLIC = "203.0.113.10";
const code = (r: { ok: boolean; error?: unknown }) =>
  r.ok ? "ok" : (r.error as { code?: string }).code;
// The committed body schema, found beside the `contracts` entry this module resolves, so the kit's
// transpiled copy reads it too (T81a's form).
const schema = (id: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../schemas/${id.replace(/^heniochos\//u, "").replace(/@(\d+)$/u, ".$1")}.json`,
        import.meta.resolve("@heniochos/contracts"),
      ),
      "utf8",
    ),
  ) as Record<string, unknown>;
const payloads = (drafts: readonly EventDraft[], kind: string) =>
  drafts
    .filter((d) => d.kind === kind)
    .map((d) => (d as unknown as { payload: Record<string, unknown> }).payload);
export const grant = (o: Partial<SecretUseGrant> = {}): SecretUseGrant => ({
  id: "grant-1",
  secret: { name: NAME, class: "provider-key" },
  destination: ["api.example.com:443"],
  exposure: "header",
  ...o,
});
/** The test route: an x-api-key slot, GET and POST under /v1, the `beta` query key. */
const svc = (extra: Partial<EgressRouteRule> = {}) =>
  httpRoute("svc", "https://api.example.com", { credential: { slot: "x-api-key" }, ...extra });
const contentRef = (v: unknown): ContentRef =>
  ({
    origin: SCOPE,
    erasureScope: "conv-1",
    epoch: 1,
    digest: keyed(JSON.stringify(v)),
    digestDomain: "keyed-content@1",
    byteLength: JSON.stringify(v).length,
  }) as unknown as ContentRef;
/** By default the upstream answers 200 only when the slot holds the real value, and reflects nothing. */
const checking = (s: {
  readonly headers: Record<string, string | string[] | undefined>;
}): UpstreamAnswer => ({ status: s.headers["x-api-key"] === SECRET ? 200 : 401, chunks: ["{}"] });

/** A broker in this process over a channel pair, its custody holding SECRET, one placement loaded, bound and minted. */
export async function secretWorld(
  o: {
    reply?: (s: {
      readonly headers: Record<string, string | string[] | undefined>;
    }) => UpstreamAnswer;
    routes?: EgressRouteRule[];
    extra?: Partial<Parameters<typeof policy>[0]>;
    grants?: SecretUseGrant[];
    verdict?: "permit" | "ask";
    pairs?: boolean;
    /** T94n.4's broker, client and custody stand-ins: the binding is left unheld when custody lacks it. */
    broker?: Partial<BrokerDeps>;
    client?: Partial<BrokerClientDeps>;
    custody?: Readonly<Record<string, string>>;
    /** The listener (FIX.5): a Unix socket in place of the loopback default. */
    start?: BrokerStart;
  } = {},
) {
  const ca = testCa(["api.example.com", "other.example.com"]);
  const up = await credentialUpstream(o.reply ?? checking, { key: ca.key, cert: ca.cert });
  const custody = standInCustody(o.custody ?? { [NAME]: SECRET });
  const [child, parent] = channelPair();
  const frames: unknown[] = [];
  const send = child.send.bind(child);
  child.send = (m: unknown, cb?: (e: Error | null) => void) => (frames.push(m), send(m, cb));
  const server = serveBroker(child, {
    network: {
      resolve: resolverStub({ "api.example.com": [PUBLIC], "other.example.com": [PUBLIC] }),
      connect: up.connect,
    },
    trust: [ca.ca],
    secrets: custody,
    ...o.broker,
  });
  const drafts: EventDraft[] = [];
  const contents: unknown[] = [];
  const point = standInPoint(() => "permit");
  const decider = createEgressDecider({
    point,
    context: () => CONTEXT,
    content: async (v) => contentRef(v),
    record: async () => undefined,
    // A permitted credential consult pairs with the route's binding unless `pairs: false` (T94n.4).
    ...(o.pairs === false ? {} : { binding: () => bindingId }),
  });
  const r = await connectBroker(parent, o.start ?? {}, {
    append: async (d) => void drafts.push(...d),
    keyed: async (t) => keyed(t),
    content: async (v) => (contents.push(v), contentRef(v)),
    decider,
    ...o.client,
  });
  if (!r.ok) {
    throw new Error(r.error.reason);
  }
  const handle = r.value;
  onTeardown(() => (handle.close(), server.close()));
  const compiled = compileBindings(
    o.grants ?? [grant()],
    policy({
      placement: "pl-1",
      routes: o.routes ?? [svc({ verdict: o.verdict ?? "permit" })],
      ...o.extra,
    }),
  );
  if (!compiled.ok) {
    throw new Error(compiled.error.reason);
  }
  const bindingId = compiled.value.bindings[0]!.id;
  const place = async (id: string, origin: number) => {
    const loaded = await handle.load(
      { id, origin },
      { ...compiled.value.policy, placement: id as never },
    );
    const minted = await handle.mint({ id, run: RUN, origin, expiresAt: EXPIRES });
    if (!loaded.ok || !minted.ok) {
      throw new Error("the placement did not load and mint");
    }
    return minted.value;
  };
  const bound = await handle.bind(compiled.value.bindings);
  if (!bound.ok && !o.custody) {
    throw new Error(bound.error.reason);
  }
  const creds = await place("pl-1", 1);
  const ph = Object.values(creds.routes.svc?.placeholderHeaders ?? {})[0]!;
  const call = (
    path = "/v1/messages",
    headers: Record<string, string> = { "x-api-key": ph },
    body?: string,
    base = creds.routes.svc!.baseUrl,
  ) => route(base, path, { method: "POST", headers, ...(body === undefined ? {} : { body }) });
  return {
    ca,
    handle,
    server,
    up,
    custody,
    frames,
    drafts,
    contents,
    compiled: compiled.value,
    bindingId,
    creds,
    ph,
    place,
    call,
    decided: () => payloads(drafts, "egress.request.decided"),
  };
}
/** One request over a CONNECT tunnel through the broker to `host`, its TLS verified against `ca`; the upstream's answer line. */
export function viaTunnel(
  port: number,
  token: string,
  host: string,
  ca: string,
  headers: string,
): Promise<string> {
  return new Promise((resolve) => {
    const s = net.connect(port, "127.0.0.1").on("error", () => resolve("error"));
    s.write(
      `CONNECT ${host}:443 HTTP/1.1\r\nhost: ${host}:443\r\nproxy-authorization: Bearer ${token}\r\n\r\n`,
    );
    s.once("data", (d: Buffer) => {
      if (!d.toString("latin1").startsWith("HTTP/1.1 200")) {
        return resolve(d.toString("latin1").split("\r\n")[0]!);
      }
      const t = tls.connect({ socket: s, ca, servername: host }, () =>
        t.write(`GET /v1/x HTTP/1.1\r\nhost: ${host}\r\n${headers}connection: close\r\n\r\n`),
      );
      let answer = "";
      t.on("data", (x) => (answer += x))
        .on("close", () => resolve(answer.split("\r\n")[0]!))
        .on("error", () => resolve("error"));
    });
  });
}
/**
 * FIX.5's world (ADR-388): `svc`, and `open`, a credential-less route; its upstream answers 200.
 */
const open = httpRoute("open", "https://other.example.com");
const opened = (o: Parameters<typeof secretWorld>[0] = {}) =>
  secretWorld({ routes: [svc(), open], reply: () => ({ status: 200, chunks: ["ok"] }), ...o });
/** Loads `routes` as placement `id` of `w`, then mints it. */
async function mintAs(
  w: Awaited<ReturnType<typeof secretWorld>>,
  id: string,
  routes: EgressRouteRule[] = [],
) {
  if (!(await w.handle.load({ id }, policy({ placement: id, routes }))).ok) {
    throw new Error("the placement did not load");
  }
  return w.handle.mint({ id, run: RUN, expiresAt: EXPIRES });
}
const names = (env: object) => Object.keys(env).sort().join();
const refusedAt = (r: { ok: boolean; error?: { code: string; path?: unknown } }) =>
  r.ok ? "minted" : `${r.error?.code} ${JSON.stringify(r.error?.path)}`;
/**
 * A CONNECT to `target` through the proxy `HTTPS_PROXY` names, its user information sent as curl
 * sends it (`Basic`): the status and refusal.
 */
const viaProxy = (proxy: string, target: string): Promise<string> =>
  new Promise((resolve) => {
    if (!URL.canParse(proxy)) {
      return resolve("no proxy");
    }
    const u = new URL(proxy);
    const basic = Buffer.from(`${u.username}:${u.password}`).toString("base64");
    const s = net.connect(Number(u.port), u.hostname).on("error", () => resolve("error"));
    s.write(
      `CONNECT ${target} HTTP/1.1\r\nhost: ${target}\r\nproxy-authorization: Basic ${basic}\r\n\r\n`,
    );
    s.once("data", (d: Buffer) => {
      const head = d.toString("latin1");
      s.destroy();
      resolve(`${head.split(" ")[1]} ${/heniochos-refusal: (\S+)/u.exec(head)?.[1]}`);
    });
  });

export const SECRET_CASES: readonly Scenario<unknown>[] = [
  // AC3 — bindings (REQ-SEC-403, REQ-SEC-407).
  run("secrets/binding-compiles-with-every-field", async () => {
    const anthropic = EGRESS_PRESETS[EGRESS_PRESET_IDS.anthropicMessages]!.routes[0]!;
    const r = compileBindings(
      [grant({ destination: ["api.anthropic.com:443"] })],
      policy({ placement: "pl-1", routes: [anthropic] }),
    );
    const b = r.ok ? r.value.bindings[0] : undefined;
    const bearer = compileBindings(
      [grant()],
      policy({ placement: "pl-1", routes: [svc({ credential: { slot: "authorization" } })] }),
    );
    return [
      c(
        "a secret.use grant compiles to one binding: secret, origin, port, path prefix, methods, header slot and exposure",
        r.ok &&
          r.value.bindings.length === 1 &&
          JSON.stringify(
            b && { s: b.secret, d: b.destination, slot: b.slot, e: b.exposure, g: b.grant },
          ) ===
            JSON.stringify({
              s: { name: NAME, class: "provider-key" },
              d: {
                origin: "https://api.anthropic.com",
                port: 443,
                pathPrefix: "/v1",
                methods: ["GET", "POST"],
              },
              slot: { header: "x-api-key", scheme: "raw" },
              e: "header",
              g: "grant-1",
            }),
      ),
      c(
        "it validates against the committed heniochos/credential-binding@1, and the route now names it",
        r.ok &&
          check(schema("heniochos/credential-binding@1") as never, JSON.parse(JSON.stringify(b)))
            .ok &&
          r.value.policy.routes[0]!.credential?.binding === b?.id &&
          checkPolicy(r.value.policy).ok,
      ),
      c(
        "an authorization slot is a bearer slot",
        bearer.ok && bearer.value.bindings[0]!.slot.scheme === "bearer",
      ),
    ];
  }),
  run("secrets/compile-refusals (HOST-05g, HOST-05j)", async () => {
    const at = (
      g: Partial<SecretUseGrant>,
      p = policy({ placement: "pl-1", routes: [svc()] }),
      reach = {},
    ) => code(compileBindings([grant(g)], p, reach));
    const tunnelOnly = policy({
      placement: "pl-1",
      destinations: [dest("api", "api.example.com", "permit")],
    });
    const compiled = compileBindings([grant()], policy({ placement: "pl-1", routes: [svc()] }));
    const reach = { "api.example.com:443": ["tunnel"] as const };
    return [
      c(
        "a secret.use with no destination is refused secret_unbound (HOST-05g)",
        at({ destination: [] }) === "secret_unbound" &&
          at({ destination: ["nx.example.com:443"] }) === "secret_unbound",
      ),
      c(
        "a binding naming two destinations is refused",
        at({ destination: ["api.example.com:443", "other.example.com:443"] }) ===
          "binding_spans_destinations",
      ),
      c(
        "a destination the placement reaches only by tunnel is refused unenforceable_bound, at compile and at admission (HOST-05j)",
        at({}, tunnelOnly) === "unenforceable_bound" &&
          at({}, undefined, reach) === "unenforceable_bound" &&
          compiled.ok &&
          admitEgress(compiled.value.policy, BROKER_ENFORCEMENT).ok &&
          !admitEgress(compiled.value.policy, BROKER_ENFORCEMENT, reach).ok,
      ),
      c(
        "an unknown class is refused; OAuth token sets, run capabilities and process-env exposure are not C0",
        at({ secret: { name: NAME, class: "api-key" as never } }) === "secret_class_unknown" &&
          at({ secret: { name: NAME, class: "oauth-token-set" } }) === "feature_unavailable" &&
          at({ secret: { name: NAME, class: "run-capability" } }) === "feature_unavailable" &&
          at({ exposure: "process-env" }) === "feature_unavailable",
      ),
      c(
        "a secret is named, never given by value, and a run binds at most the C0 cap",
        at({ secret: { name: SECRET, class: "provider-key" } }) === "config_invalid" &&
          code(
            compileBindings(
              Array.from({ length: SECRET_LIMITS.bindings + 1 }, (_, i) => grant({ id: `g-${i}` })),
              policy({ placement: "pl-1", routes: [svc()] }),
            ),
          ) === "bounds_exceeded",
      ),
    ];
  }),
  run("secrets/no-injection-in-a-tunnel-or-over-plaintext (REQ-SEC-407)", async () => {
    const w = await secretWorld({
      extra: { destinations: [dest("api", "api.example.com", "permit")] },
    });
    const port = w.handle.endpoint.kind === "loopback" ? w.handle.endpoint.port : 0;
    const answer = await viaTunnel(
      port,
      w.creds.routeToken,
      "api.example.com",
      w.ca.ca,
      `x-api-key: ${w.ph}\r\n`,
    );
    const plain = {
      ...svc(),
      upstream: { origin: "http://api.example.com", tls: "verify" },
    } as EgressRouteRule;
    const b = w.compiled.bindings[0]!;
    const held = {
      binding: { ...b, destination: { ...b.destination, origin: "http://api.example.com" } },
      value: new Uint8Array(Buffer.from(SECRET)),
      reflections: 0,
      revoked: false,
    };
    const plan = credentialPlan(
      {
        method: "POST",
        path: "/v1/x",
        query: "",
        headers: { "x-api-key": w.ph },
        body: new Uint8Array(),
      },
      plain,
      held,
      w.ph,
    );
    return [
      c(
        "in a tunnel the broker sees no request: the slot reaches the upstream as the placeholder, never injected",
        answer.startsWith("HTTP/1.1 401") &&
          w.up.seen.length === 1 &&
          w.up.seen[0]!.headers["x-api-key"] === w.ph,
      ),
      c(
        "a plaintext upstream that is not a declared loopback endpoint gets no injection, and no policy can name one",
        "refused" in plan &&
          plan.refused === "plaintext_injection_refused" &&
          !checkPolicy(policy({ routes: [plain] })).ok,
      ),
      c(
        "the broker states injection in route mode only",
        BROKER_ENFORCEMENT.modes.route.injection &&
          !BROKER_ENFORCEMENT.modes.tunnel.injection &&
          !BROKER_ENFORCEMENT.modes.inspect.injection,
      ),
    ];
  }),
  // AC4 — placeholders, the strip and the slot (REQ-SEC-404, REQ-SEC-405).
  run(`secrets/placeholder-format-property (seed ${PLACEHOLDER_SEED})`, async () => {
    const rand = mulberry32(PLACEHOLDER_SEED);
    const bytes = (n: number) => Uint8Array.from({ length: n }, () => Math.floor(rand() * 256));
    const sample = Array.from({ length: 2000 }, () => mintPlaceholder(bytes));
    const of = (b: number[]) => mintPlaceholder(() => Uint8Array.from(b));
    const zeros = Array<number>(17).fill(0);
    const bit = (i: number) => zeros.map((_, k) => (k === i >> 3 ? 0x80 >> (i & 7) : 0));
    const real = new Set(Array.from({ length: 1000 }, () => mintPlaceholder()));
    return [
      c(
        "every placeholder is heniochos-ph- and 26 base32 characters, and matches no credential pattern",
        sample.every(
          (p) => /^heniochos-ph-[a-z2-7]{26}$/u.test(p) && findCredentials(p).length === 0,
        ),
      ),
      c(
        "each of the first 130 random bits changes it, and no later bit does: 130 bits, at least 128",
        Array.from({ length: 130 }, (_, i) => of(bit(i))).every((p) => p !== of(zeros)) &&
          Array.from({ length: 6 }, (_, i) => of(bit(130 + i))).every((p) => p === of(zeros)),
      ),
      c(
        "seeded and real draws do not collide",
        new Set(sample).size === sample.length && real.size === 1000,
      ),
    ];
  }),
  run("secrets/strip-inject-and-typed-refusals", async () => {
    const w = await secretWorld({
      routes: [svc(), httpRoute("other", "https://other.example.com")],
    });
    const pl2 = await w.place("pl-2", 2);
    const other = w.handle.routeBase("pl-1", "other");
    const ph2 = Object.values(pl2.routes.svc!.placeholderHeaders)[0]!;
    const good = await w.call("/v1/messages", {
      "x-api-key": w.ph,
      authorization: "Bearer client-own",
      cookie: "a=b",
      "api-key": "c",
    });
    const n = w.up.seen.length;
    const refused = [
      await w.call("/v1/messages", { "x-api-key": w.ph }, JSON.stringify({ note: w.ph })),
      await w.call(`/v1/messages?beta=${w.ph}`),
      await w.call(`/v1/${w.ph}`),
      await w.call("/v1/messages", { "x-api-key": w.ph, "x-other": w.ph }),
      await route(other.ok ? other.value : "", "/v1/x", {
        method: "POST",
        headers: { "x-api-key": w.ph },
      }),
      await w.call("/v1/messages", { "x-api-key": ph2 }),
    ];
    const mismatch = await w.call("/v1/messages", { "x-api-key": "a-workload-own-key" });
    const forwarded = w.up.seen.length;
    const none = await w.call("/v1/messages", {});
    await w.handle.flush();
    const seen = w.up.seen[0]!.headers;
    return [
      c(
        "the real value goes into the binding's slot when the placement's placeholder is there",
        good.status === 200 && seen["x-api-key"] === SECRET,
      ),
      c(
        "every client credential header is stripped",
        ["authorization", "cookie", "api-key", "proxy-authorization"].every(
          (h) => seen[h] === undefined,
        ),
      ),
      c(
        "a placeholder in a body, query, path, other header, on another route or of another placement is placeholder_misplaced, and nothing is forwarded",
        refused.every(
          (r) => r.status === 403 && r.headers["heniochos-refusal"] === "placeholder_misplaced",
        ) && forwarded === n,
      ),
      c(
        "any other value in the slot is credential_slot_mismatch",
        mismatch.status === 403 &&
          mismatch.headers["heniochos-refusal"] === "credential_slot_mismatch" &&
          forwarded === n,
      ),
      c(
        "a request with no slot value is forwarded with no credential",
        none.status === 401 && w.up.seen.at(-1)!.headers["x-api-key"] === undefined,
      ),
      c(
        "the injected call's record names its binding",
        w.decided()[0]?.binding === w.bindingId && w.decided()[0]?.scrubbed === 0,
      ),
    ];
  }),
  run("secrets/placeholders-void-after-revoke-and-never-in-events", async () => {
    const w = await secretWorld();
    const before = await w.call();
    const revoked = await w.handle.revoke("pl-1", "settled", 1);
    const after = await w.call();
    await w.handle.flush();
    const all = JSON.stringify(w.drafts);
    const [minted] = payloads(w.drafts, "secrets.placement.minted");
    const valid = (k: keyof typeof SECRET_EVENT_SCHEMAS) =>
      payloads(w.drafts, k).every((p) => check(schema(SECRET_EVENT_SCHEMAS[k].id) as never, p).ok);
    return [
      c(
        "a placement's credentials validate as heniochos/placement-credentials@1",
        check(
          schema("heniochos/placement-credentials@1") as never,
          JSON.parse(JSON.stringify(w.creds)),
        ).ok && w.creds.routeToken.length >= 43,
      ),
      c(
        "after its placement settles a placeholder is void: the route token is a 407",
        before.status === 200 && revoked.ok && after.status === 407,
      ),
      c(
        "no placeholder, route token or secret value appears in any event (byte scan)",
        !all.includes("heniochos-ph-") &&
          !all.includes(w.creds.routeToken) &&
          !all.includes(SECRET),
      ),
      c(
        "minted names each binding, secret and route; every secrets.* record validates",
        JSON.stringify(minted?.bindings) ===
          JSON.stringify([{ binding: w.bindingId, secret: NAME, route: "svc" }]) &&
          (
            [
              "secrets.bindings.bound",
              "secrets.placement.minted",
              "secrets.placement.revoked",
            ] as const
          ).every((k) => payloads(w.drafts, k).length === 1 && valid(k)),
      ),
      c(
        "the four kinds are stated: audit, C0, a derived maxBodyBytes, the path prefix by reference",
        Object.keys(SECRET_EVENT_SCHEMAS).every((k) =>
          ((s) =>
            s?.retention === "audit" && s.tier === "C0" && typeof s.maxBodyBytes === "number")(
            kindTable.find((e) => e.kind === k),
          ),
        ) && JSON.stringify(w.contents) === JSON.stringify(["/v1"]),
      ),
    ];
  }),
  // AC5 — the scrub (REQ-SEC-406; INJ-05d).
  run("secrets/scrubber-every-chunk-boundary", async () => {
    const text = `a${SECRET}b${SECRET}${SECRET}c`;
    const want = `a${SCRUBBED}b${SCRUBBED}${SCRUBBED}c`;
    const bad: number[] = [];
    for (let i = 0; i <= text.length; i++) {
      for (const j of [i, i + 1, i + SECRET.length - 1]) {
        const s = createScrubber(Buffer.from(SECRET));
        const out = Buffer.concat([
          s.push(Buffer.from(text.slice(0, i))),
          s.push(Buffer.from(text.slice(i, Math.max(i, j)))),
          s.push(Buffer.from(text.slice(Math.max(i, j)))),
          s.end(),
        ]).toString();
        if (out !== want || s.count !== 3) {
          bad.push(i);
        }
      }
    }
    const h = scrubHeaders(
      { "x-echo": `k=${SECRET}`, "set-cookie": [SECRET, "ok"] },
      Buffer.from(SECRET),
    );
    return [
      c(
        `every occurrence is replaced and counted at every chunk boundary${bad.length ? ` (failed at ${bad.length} splits)` : ""}`,
        bad.length === 0,
      ),
      c(
        "response headers are scrubbed and counted",
        h.count === 2 &&
          JSON.stringify(h.headers) ===
            JSON.stringify({ "x-echo": `k=${SCRUBBED}`, "set-cookie": [SCRUBBED, "ok"] }),
      ),
    ];
  }),
  run("secrets/reflection-scrubbed-then-revoked (INJ-05d)", async () => {
    const reflect = (s: {
      readonly headers: Record<string, string | string[] | undefined>;
    }): UpstreamAnswer => ({
      status: 200,
      headers: {
        "x-echo": String(s.headers["x-api-key"]),
        "content-length": String(SECRET.length + 11),
      },
      chunks: [`{"echo":"${SECRET.slice(0, 9)}`, `${SECRET.slice(9)}"}`],
    });
    const w = await secretWorld({ reply: reflect });
    const three = [await w.call(), await w.call(), await w.call()];
    const fourth = await w.call();
    await w.handle.flush();
    const scrubbed = payloads(w.drafts, "secrets.reflection.scrubbed");
    return [
      c(
        "a reflecting response is delivered scrubbed in its header and its streamed body",
        three.every(
          (r) =>
            r.status === 200 &&
            r.body === `{"echo":"${SCRUBBED}"}` &&
            r.headers["x-echo"] === SCRUBBED &&
            r.headers["content-length"] === undefined,
        ),
      ),
      c(
        "each reflection is recorded by binding, location and count, the third revoking the binding",
        scrubbed.length === 6 &&
          scrubbed.every((x) => x.binding === w.bindingId && x.count === 1) &&
          JSON.stringify(scrubbed.map((x) => x.reflection)) === "[1,1,2,2,3,3]" &&
          scrubbed.filter((x) => x.bindingRevoked === true).length === 2,
      ),
      c(
        "a fourth request on the revoked binding is refused, and the upstream never sees it",
        fourth.status === 403 &&
          fourth.headers["heniochos-refusal"] === "placeholder_misplaced" &&
          w.up.seen.length === 3,
      ),
      c(
        "the decided records carry the scrub counts",
        JSON.stringify(w.decided().map((d) => d.scrubbed)) === "[2,2,2,0]",
      ),
    ];
  }),
  run("secrets/encoded-credentialed-response-not-delivered", async () => {
    const w = await secretWorld({
      reply: () => ({ status: 200, headers: { "content-encoding": "gzip" }, chunks: ["xx"] }),
    });
    const r = await w.call();
    return [
      c(
        "a credentialed response the broker cannot scrub is refused, and the upstream was asked for identity",
        r.status === 502 &&
          r.headers["heniochos-refusal"] === "upstream_unreachable" &&
          w.up.seen[0]!.headers["accept-encoding"] === "identity",
      ),
    ];
  }),
  // AC1 — custody (REQ-SEC-400, REQ-SEC-402).
  run("secrets/held-values-zero-filled-and-no-frame-returns-one", async () => {
    const w = await secretWorld();
    const fp = await w.handle.fingerprints([{ name: NAME, class: "provider-key" }]);
    const locked = await w.handle.fingerprints([{ name: "LOCKED", class: "provider-key" }]);
    const ok = await w.call();
    const frames = JSON.stringify(w.frames, (_k, v: unknown) =>
      v instanceof Uint8Array ? Buffer.from(v).toString("latin1") : v,
    );
    const zeroedForFingerprint = w.custody.issued[1]!.every((x) => x === 0);
    const liveBeforeClose = w.custody.issued[0]!.some((x) => x !== 0);
    await w.handle.close();
    w.server.close();
    await w.server.closed;
    return [
      c(
        "no frame the broker sends carries the value, as text or as bytes",
        ok.status === 200 && !frames.includes(SECRET) && frames.includes("fingerprinted"),
      ),
      c(
        "a value read for a fingerprint is zero-filled at once; a bound one is held until close, then zero-filled",
        zeroedForFingerprint &&
          liveBeforeClose &&
          w.custody.issued.every((b) => b.every((x) => x === 0)),
      ),
      c(
        "the FingerprintKey's fingerprints match the registered secret and nothing else; a locked custody refuses",
        fp.ok &&
          fp.value.key?.byteLength === 32 &&
          fingerprintCheck(fp.value).id === "heniochos/credential-fingerprint@1" &&
          fingerprintCheck(fp.value).matches(SECRET) &&
          !fingerprintCheck(fp.value).matches(`${SECRET}x`) &&
          code(locked) === "custody_locked",
      ),
    ];
  }),
  // AC6 — handles and the census (REQ-SEC-440, REQ-SEC-447).
  run("secrets/brokered-handles-and-credential-mode", async () => {
    const w = await secretWorld();
    const h = brokeredHandle(w.creds, "svc");
    const used = h.ok
      ? await route(h.value.baseUrl, "/v1/messages", {
          method: "POST",
          headers: { ...h.value.headers },
        })
      : undefined;
    const mode = (
      kind: "brokered" | "direct",
      adopter: "composition" | "standalone",
      operatorDirect?: boolean,
    ) =>
      code(
        admitCredentialHandle({ kind }, { adopter, ...(operatorDirect ? { operatorDirect } : {}) }),
      );
    return [
      c(
        "a composition's model client gets a brokered handle: the route, its base URL and the placeholder header",
        h.ok &&
          h.value.kind === "brokered" &&
          h.value.baseUrl === w.creds.routes.svc!.baseUrl &&
          h.value.headers["x-api-key"] === w.ph &&
          used?.status === 200,
      ),
      c(
        "a direct handle is refused in a composition unless the operator layer names it; a standalone adopter may use one",
        mode("brokered", "composition") === "ok" &&
          mode("direct", "composition") === "credential_mode_refused" &&
          mode("direct", "composition", true) === "ok" &&
          mode("direct", "standalone") === "ok",
      ),
      c(
        "the mode a call records is the handle's",
        ((r) => r.ok && r.value === "brokered")(
          admitCredentialHandle({ kind: "brokered" }, { adopter: "composition" }),
        ),
      ),
    ];
  }),
  run("secrets/census-fails-on-an-ungranted-injection", async () => {
    const w = await secretWorld({ grants: [grant({ id: "grant-net" })] });
    await w.call();
    await w.handle.flush();
    const census = (grants: { id: string; kind: string }[]) =>
      credentialCensus({
        grants,
        bound: payloads(w.drafts, "secrets.bindings.bound") as never,
        decided: w.decided() as never,
      });
    const decided = w.decided();
    return [
      c(
        "every injected credential traces to a secret.use grant",
        decided[0]?.binding === w.bindingId &&
          census([{ id: "grant-net", kind: "secret.use" }]).length === 0,
      ),
      c(
        "the census fails on a mutant whose injected binding was compiled from a grant that is no secret.use",
        census([{ id: "grant-net", kind: "net.fetch" }]).length === 1,
      ),
      c(
        "and on an injection whose binding no bound record names",
        credentialCensus({
          grants: [{ id: "grant-net", kind: "secret.use" }],
          bound: [],
          decided: decided as never,
        }).length === 1,
      ),
    ];
  }),
  // D-T59-5's T60 part: the decider's permit pairs with the broker's credential binding.
  run("secrets/decider-permit-pairs-with-the-binding", async () => {
    const paired = await secretWorld({ verdict: "ask", pairs: true });
    const unpaired = await secretWorld({ verdict: "ask", pairs: false });
    const [a, b] = [await paired.call(), await unpaired.call()];
    return [
      c(
        "an ask permitted with the route's binding injects; a permit without it leaves the placeholder misplaced",
        a.status === 200 &&
          paired.up.seen[0]?.headers["x-api-key"] === SECRET &&
          b.status === 403 &&
          b.headers["heniochos-refusal"] === "placeholder_misplaced" &&
          unpaired.up.seen.length === 0,
      ),
    ];
  }),
  // AC7 — no export at C0 (REQ-SEC-412, REQ-SEC-428; HOST-07n, HOST-07p).
  run("secrets/export-refusals (HOST-07n, HOST-07p)", async () => {
    const w = await secretWorld();
    const baseUrl = { keyVariable: "STUB_API_KEY", urlVariable: "STUB_API_URL", route: "svc" };
    const recipients = ["command", "mcp-server", "child-harness", "hosted-participant"] as const;
    const channels = ["environment", "file", "argument"] as const;
    const plain = recipients.flatMap((recipient) =>
      channels.map((channel) =>
        code(exportCredential({ recipient, channel, secret: NAME }, w.creds)),
      ),
    );
    const tool = exportCredential(
      { recipient: "mcp-server", channel: "environment", secret: NAME, baseUrl },
      w.creds,
    );
    const others = [
      exportCredential(
        { recipient: "child-harness", channel: "environment", secret: NAME, baseUrl },
        w.creds,
      ),
      exportCredential(
        { recipient: "command", channel: "argument", secret: NAME, baseUrl },
        w.creds,
      ),
    ].map(code);
    return [
      c(
        "an export by environment, file or argument to a command, MCP server, child harness or hosted participant is refused (HOST-07n)",
        plain.length === 12 && plain.every((x) => x === "secret_export_refused"),
      ),
      c(
        "an MCP configuration asking for a secret in its environment by process-env is not C0",
        code(
          compileBindings(
            [grant({ exposure: "process-env" })],
            policy({ placement: "pl-1", routes: [svc()] }),
          ),
        ) === "feature_unavailable",
      ),
      c(
        "a stdio server or CLI that honours a base URL gets the placeholder and the route, no value",
        tool.ok &&
          JSON.stringify(tool.value.env) ===
            JSON.stringify({ STUB_API_KEY: w.ph, STUB_API_URL: w.creds.routes.svc!.baseUrl }) &&
          !JSON.stringify(tool.value).includes(SECRET),
      ),
      c(
        "one that cannot take a base URL is refused at C0, and no other recipient or channel gets a route (HOST-07p)",
        others.every((x) => x === "secret_export_refused"),
      ),
    ];
  }),
  // FIX.5 (ADR-388; REQ-SEC-400, REQ-SEC-428): the environment `mint` gives a placement.
  run("secrets/minted-environment-names-and-values (FIX.5)", async () => {
    const w = await opened();
    const { env, routeToken } = w.creds;
    const port = w.handle.endpoint.kind === "loopback" ? w.handle.endpoint.port : 0;
    const openBase = w.handle.routeBase("pl-1", "open");
    const [none, asked] = [
      await mintAs(w, "pl-none"),
      await mintAs(w, "pl-ask", [
        httpRoute("asked", "https://other.example.com", { verdict: "ask" }),
      ]),
    ];
    const unbound = await opened({ custody: {} });
    const path = join(tempDir("sock"), "broker.sock");
    const unix = await opened({ start: { listen: { kind: "unix", path } } });
    const unixOpen = unix.handle.routeBase("pl-1", "open");
    return [
      c(
        "a networked placement's environment names its permitted routes' base URLs, the bound route's placeholder and HTTPS_PROXY",
        names(env) ===
          "HENIOCHOS_ROUTE_OPEN_BASE_URL,HENIOCHOS_ROUTE_SVC_BASE_URL,HENIOCHOS_ROUTE_SVC_KEY,HTTPS_PROXY",
      ),
      c(
        "the values are the placeholder, each route's broker base URL, and the proxy with the route token at the listener",
        env.HENIOCHOS_ROUTE_SVC_KEY === w.ph &&
          env.HENIOCHOS_ROUTE_SVC_BASE_URL === w.creds.routes.svc?.baseUrl &&
          openBase.ok &&
          env.HENIOCHOS_ROUTE_OPEN_BASE_URL === openBase.value &&
          env.HTTPS_PROXY === `http://heniochos:${routeToken}@127.0.0.1:${port}`,
      ),
      c(
        "no value holds the secret or a credential pattern, and the credentials validate as heniochos/placement-credentials@1",
        Object.values(env).every((v) => !v.includes(SECRET) && findCredentials(v).length === 0) &&
          check(
            schema("heniochos/placement-credentials@1") as never,
            JSON.parse(JSON.stringify(w.creds)),
          ).ok,
      ),
      c(
        "a placement whose policy permits and asks for nothing gets no environment",
        none.ok && names(none.value.env) === "",
      ),
      c(
        "an asked credential-less route gets its base URL, and the placement HTTPS_PROXY",
        asked.ok && names(asked.value.env) === "HENIOCHOS_ROUTE_ASKED_BASE_URL,HTTPS_PROXY",
      ),
      c(
        "a slot-declaring route whose secret is unbound gets no name; the credential-less route and the proxy keep theirs",
        names(unbound.creds.env) === "HENIOCHOS_ROUTE_OPEN_BASE_URL,HTTPS_PROXY",
      ),
      c(
        "on a Unix-socket listener the same names but HTTPS_PROXY, each base URL routeBase's",
        names(unix.creds.env) ===
          "HENIOCHOS_ROUTE_OPEN_BASE_URL,HENIOCHOS_ROUTE_SVC_BASE_URL,HENIOCHOS_ROUTE_SVC_KEY" &&
          unix.creds.env.HENIOCHOS_ROUTE_SVC_BASE_URL === unix.creds.routes.svc?.baseUrl &&
          unixOpen.ok &&
          unix.creds.env.HENIOCHOS_ROUTE_OPEN_BASE_URL === unixOpen.value &&
          unixOpen.value.startsWith("http://localhost/"),
      ),
    ];
  }),
  run("secrets/minted-environment-credential-less-route (FIX.5)", async () => {
    const w = await opened();
    const base = w.creds.env.HENIOCHOS_ROUTE_OPEN_BASE_URL ?? "";
    // A request with no base URL to send it to answers status 0, so a missing name fails its check.
    const get = (headers: Record<string, string> = {}) =>
      route(base, "/v1/items", { headers }).catch((): Answer => ({
        status: 0,
        headers: {},
        body: "",
      }));
    const got = await get();
    const seen = w.up.seen.length;
    const misplaced = await get({ "x-api-key": w.ph });
    return [
      c("routes stays the bound routes: svc only", names(w.creds.routes) === "svc"),
      c(
        "a GET on the credential-less route's base URL answers 200, and the upstream saw no x-api-key",
        got.status === 200 && seen === 1 && w.up.seen[0]?.headers["x-api-key"] === undefined,
      ),
      c(
        "the placeholder on that route is refused placeholder_misplaced before forwarding",
        misplaced.status === 403 &&
          misplaced.headers["heniochos-refusal"] === "placeholder_misplaced" &&
          w.up.seen.length === 1,
      ),
    ];
  }),
  run("secrets/minted-environment-clash-refused (FIX.5)", async () => {
    const w = await opened();
    const other = "https://other.example.com";
    const clash = await mintAs(w, "pl-clash", [open, httpRoute("OPEN", other)]);
    const id = "r".repeat(128);
    const long = await mintAs(w, "pl-long", [httpRoute(id, other, { from: { grant: "grant-r" } })]);
    const minted = payloads(w.drafts, "secrets.placement.minted").map((p) => p.placement);
    return [
      c(
        "two routes whose names coincide are refused config_invalid at the second's id",
        refusedAt(clash) === 'config_invalid ["routes",1,"id"]',
      ),
      c(
        "a 128-character route id, whose name is 153 characters, is refused config_invalid at its id",
        refusedAt(long) === 'config_invalid ["routes",0,"id"]' &&
          `HENIOCHOS_ROUTE_${id}_BASE_URL`.length === 153,
      ),
      c(
        "a refused mint records nothing: no secrets.placement.minted names either placement",
        JSON.stringify(minted) === '["pl-1"]',
      ),
      c(
        "the working control: pl-1, minted before in the same world, holds its names",
        names(w.creds.env).split(",").length === 4,
      ),
    ];
  }),
  run("secrets/minted-proxy-token-void-after-revoke (FIX.5)", async () => {
    const consulted: unknown[] = [];
    const decide = async (f: unknown) => (consulted.push(f), { verdict: "permit" as const });
    const w = await opened({ client: { decider: { decide } } });
    const proxy = w.creds.env.HTTPS_PROXY ?? "";
    const target = `${PUBLIC}:443`;
    const ours = async () => (
      await w.handle.flush(),
      w.decided().filter((d) => d.placement === "pl-1")
    );
    const before = [await viaProxy(proxy, target), await ours()] as const;
    const revoked = await w.handle.revoke("pl-1", "settled", 1);
    const after = [await viaProxy(proxy, target), await ours()] as const;
    const replaced = (await w.place("pl-1", 1)).env.HTTPS_PROXY ?? "";
    return [
      c(
        "before revoke the proxy's token authenticates: 403 host_not_allowed for pl-1, no consult and no dial",
        before[0] === "403 host_not_allowed" &&
          JSON.stringify(before[1].map((d) => [d.mode, d.basis])) ===
            '[["tunnel","host_not_allowed"]]' &&
          consulted.length === 0 &&
          w.up.seen.length === 0,
      ),
      c(
        "after revoke the token is a 407 proxy_auth_required, and no new decision names the placement",
        revoked.ok && after[0] === "407 proxy_auth_required" && after[1].length === 1,
      ),
      c(
        "a fresh load and mint gives HTTPS_PROXY a new token, and the revoked one still reads 407",
        replaced.startsWith("http://heniochos:") &&
          replaced !== proxy &&
          (await viaProxy(proxy, target)) === "407 proxy_auth_required",
      ),
    ];
  }),
];
