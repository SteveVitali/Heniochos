// The egress kit's cases, for T97's egress kit to run (T47 deliverable 6). Each case holds one
// acceptance criterion's branches at the fixture layer, through the public entry point only, so a
// kit can take them over as they are (S1); the package suite runs them now (cases.test.ts). Hosts,
// addresses and endpoints are fictitious test values (example.com, TEST-NET ranges), apart from the
// two recorded preset origins.
import type {
  EgressDestinationRule,
  EgressPolicy,
  EgressPreset,
  EgressRouteRule,
} from "@heniochos/contracts/authority";
import type { EgressEnforcementReport } from "@heniochos/contracts/compute";
import {
  EGRESS_PRESETS,
  EGRESS_PRESET_IDS,
  type EgressDecision,
  type EgressRequest,
  admitEgress,
  checkAddresses,
  checkEnforceability,
  checkPolicy,
  compileEndpoint,
  decide,
  narrowPreset,
  networkMode,
  presetDocument,
  refusalClass,
} from "@heniochos/egress";
import type { Scenario } from "@heniochos/testkit";

type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
/** Every decision a case makes, so a test can hold each basis to the registered domain. */
export const DECISIONS: EgressDecision[] = [];
const d = (p: EgressPolicy | undefined, r: EgressRequest) => {
  const out = decide(p, r);
  DECISIONS.push(out);
  return out;
};
const is = (x: EgressDecision, verdict: string, basis: string) =>
  x.verdict === verdict && x.basis === basis;

export const policy = (p: Partial<EgressPolicy> = {}): EgressPolicy =>
  ({
    schema: "heniochos/egress-policy@1",
    placement: "base",
    grantSet: `sha256:${"0".repeat(64)}`,
    version: 1,
    default: "deny",
    destinations: [],
    routes: [],
    addresses: { literals: [] },
    presets: [],
    ...p,
  }) as EgressPolicy;
export const dest = (
  id: string,
  host: string,
  verdict: EgressDestinationRule["verdict"],
  extra: Partial<EgressDestinationRule> = {},
): EgressDestinationRule => ({
  id,
  from: { grant: `grant-${id}` },
  match: { host, port: 443, protocol: "https" },
  verdict,
  mode: "tunnel",
  ...extra,
});
export const tunnel = (
  host: string,
  port = 443,
  serverName: string | null = host,
): EgressRequest => ({
  mode: "tunnel",
  host,
  port,
  ...(serverName === null ? {} : { serverName }),
});
const route = (r: string, method: string, path: string, query?: string[]): EgressRequest => ({
  mode: "route",
  route: r,
  method,
  path,
  ...(query ? { query } : {}),
});
const fromPreset = (p: EgressPreset): EgressPolicy =>
  policy({
    routes: p.routes,
    destinations: p.destinations,
    presets: [{ id: p.id, digest: p.digest }],
  });
const permutations = <T>(xs: readonly T[]): T[][] =>
  xs.length <= 1
    ? [[...xs]]
    : xs.flatMap((x, i) =>
        permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]),
      );
const mode = (on: boolean) => ({
  available: on,
  methods: on,
  paths: on,
  query: on,
  injection: on,
  serverNamePinned: on,
});
/** A fake enforcer report that holds everything in route and tunnel mode and has no inspect mode (C0's broker). */
export const report = (
  patch: {
    setter?: EgressEnforcementReport["setter"];
    route?: Partial<ReturnType<typeof mode>>;
    tunnel?: Partial<ReturnType<typeof mode>>;
    inspect?: boolean;
  } = {},
): EgressEnforcementReport => ({
  enforcer: "fake-broker@1",
  setter: patch.setter ?? "broker-hop",
  modes: {
    route: { ...mode(true), serverNamePinned: false, ...patch.route },
    tunnel: { ...mode(false), available: true, serverNamePinned: true, ...patch.tunnel },
    inspect: mode(patch.inspect ?? false),
  },
});
const anthropic = EGRESS_PRESETS[EGRESS_PRESET_IDS.anthropicMessages] as EgressPreset;
const npm = EGRESS_PRESETS[EGRESS_PRESET_IDS.registryReadonly] as EgressPreset;
const refusedWith = (r: { ok: boolean; error?: { code: string } }, code: string) =>
  !r.ok && r.error?.code === code;

const run = (id: string, checks: () => Check[]): Scenario<unknown> => ({
  id,
  run: async () => checks(),
});

export const EGRESS_CASES: readonly Scenario<unknown>[] = [
  // AC1 — the matcher (REQ-SEC-417).
  run("matcher/exact-host-port", () => {
    const p = policy({ destinations: [dest("api", "api.example.com", "permit")] });
    return [
      c("an exact host:port matches", is(d(p, tunnel("api.example.com")), "permit", "grant")),
      c("another port does not", is(d(p, tunnel("api.example.com", 8443)), "deny", "default_deny")),
      c(
        "a subdomain of an exact host does not",
        is(d(p, tunnel("x.api.example.com")), "deny", "default_deny"),
      ),
    ];
  }),
  run("matcher/wildcards-and-ip-literals-only-by-grant", () => {
    const wild = policy({ destinations: [dest("wild", "*.example.com", "permit")] });
    const ip = dest("ip", "198.51.100.7", "permit");
    return [
      c(
        "an explicit wildcard holds any depth below its domain",
        is(d(wild, tunnel("a.b.example.com")), "permit", "grant"),
      ),
      c(
        "a wildcard request host is never a match",
        is(d(wild, tunnel("*.example.com")), "deny", "host_not_allowed"),
      ),
      c(
        "a wildcard never holds its own domain",
        is(d(wild, tunnel("example.com")), "deny", "default_deny"),
      ),
      c(
        "a host no wildcard was granted for does not match",
        is(
          d(
            policy({ destinations: [dest("api", "api.example.com", "permit")] }),
            tunnel("other.example.com"),
          ),
          "deny",
          "default_deny",
        ),
      ),
      c(
        "an IP literal without its literal grant is refused",
        is(d(wild, tunnel("198.51.100.7")), "deny", "host_not_allowed"),
      ),
      c(
        "an IP literal rule without its literal grant is refused as policy data",
        refusedWith(checkPolicy(policy({ destinations: [ip] })), "policy_invalid"),
      ),
      c(
        "an IP literal with its grant matches its own rule",
        is(
          d(
            policy({ destinations: [ip], addresses: { literals: ["198.51.100.7"] } }),
            tunnel("198.51.100.7"),
          ),
          "permit",
          "grant",
        ),
      ),
    ];
  }),
  run("matcher/canonical-ascii-hosts-only", () => {
    const p = policy({ destinations: [dest("wild", "*.example.com", "permit")] });
    const rejected = [
      "API.example.com",
      "api.example.com.",
      "bücher.example.com",
      "xn--bcher-kva.example.com.",
      "[0:0:0:0:0:0:0:1]",
      "010.0.0.1",
      "a..example.com",
    ];
    return [
      ...rejected.map((h) =>
        c(
          `the request host ${h} is refused, never converted`,
          is(d(p, tunnel(h)), "deny", "host_not_allowed"),
        ),
      ),
      ...["*", "*.com", "Example.com", "*.*.example.com"].map((h) =>
        c(
          `the rule host ${h} is refused as policy data`,
          refusedWith(
            checkPolicy(policy({ destinations: [dest("x", h, "permit")] })),
            "policy_invalid",
          ),
        ),
      ),
    ];
  }),
  run("matcher/deny-over-ask-over-permit-in-any-order", () => {
    const rules = [
      dest("a-deny", "*.example.com", "deny", { from: { forbid: "forbid-1" } }),
      dest("b-ask", "api.example.com", "ask"),
      dest("c-permit", "api.example.com", "permit"),
    ];
    const all = permutations(rules).map((ds) =>
      d(policy({ destinations: ds }), tunnel("api.example.com")),
    );
    const noDeny = permutations(rules.slice(1)).map((ds) =>
      d(policy({ destinations: ds }), tunnel("api.example.com")),
    );
    return [
      c(
        "deny wins in every order, with the same rule",
        all.every((x) => is(x, "deny", "forbid") && x.rule === "a-deny"),
      ),
      c(
        "ask wins over permit in every order",
        noDeny.every((x) => is(x, "ask", "approval_required") && x.rule === "b-ask"),
      ),
      c(
        "a forbid binds a route to the same host too",
        is(
          d(
            fromPreset({ ...anthropic, destinations: [dest("z", "*.anthropic.com", "deny")] }),
            route("anthropic-messages", "POST", "/v1/messages"),
          ),
          "deny",
          "forbid",
        ),
      ),
    ];
  }),
  run("matcher/resolved-address-classes", () => {
    const p = policy();
    const classed = (addresses: string[], cls: string, own: string[] = []) => {
      const x = checkAddresses(p, addresses, own);
      DECISIONS.push(x);
      return is(x, "deny", "address_not_allowed") && x.address === cls;
    };
    return [
      c("loopback", classed(["198.51.100.7", "127.0.0.1"], "loopback")),
      c("link-local", classed(["169.254.10.1"], "link-local")),
      c("metadata", classed(["169.254.169.254"], "metadata")),
      c("private", classed(["192.168.1.10"], "private")),
      c("CGNAT", classed(["100.64.0.1"], "cgnat")),
      c("ULA", classed(["fd00::1"], "ula")),
      c("the host's own addresses", classed(["198.51.100.20"], "own", ["198.51.100.20"])),
      c("an IPv4-mapped IPv6 loopback is loopback", classed(["::ffff:127.0.0.1"], "loopback")),
      c("an unreadable address refuses", classed(["not-an-address"], "unreadable")),
      c(
        "a public address passes",
        is(checkAddresses(p, ["198.51.100.7", "2001:db8::7"]), "permit", "grant"),
      ),
      c(
        "a literal grant lifts its own address only",
        ((g) =>
          is(checkAddresses(g, ["127.0.0.1"]), "permit", "grant") &&
          checkAddresses(g, ["127.0.0.2"]).address === "loopback")(
          policy({ addresses: { literals: ["127.0.0.1"] } }),
        ),
      ),
      c(
        "no address is upstream_unreachable",
        is(checkAddresses(p, []), "deny", "upstream_unreachable"),
      ),
    ];
  }),
  run("matcher/http-rules-are-route-and-inspect-data", () => {
    const http = [{ methods: ["GET" as const], paths: { exact: ["/"] }, query: "none" as const }];
    const onTunnel = dest("t", "api.example.com", "permit", { http });
    return [
      c(
        "HTTP rules on a tunnel rule are refused as policy data",
        refusedWith(checkPolicy(policy({ destinations: [onTunnel] })), "policy_invalid"),
      ),
      c(
        "a credential on a tunnel rule is refused as policy data",
        refusedWith(
          checkPolicy(
            policy({
              destinations: [
                dest("t", "api.example.com", "permit", { credential: { slot: "authorization" } }),
              ],
            }),
          ),
          "policy_invalid",
        ),
      ),
      c(
        "such a rule never permits a tunnel",
        is(
          d(policy({ destinations: [onTunnel] }), tunnel("api.example.com")),
          "deny",
          "default_deny",
        ),
      ),
      c(
        "a rule path with an escape or a dot segment is refused as policy data",
        ["/v1/%41", "/v1/../models", "/v1//models"].every((x) =>
          refusedWith(
            checkPolicy(
              policy({
                routes: [
                  {
                    ...(anthropic.routes[0] as EgressRouteRule),
                    http: [{ methods: ["GET"], paths: { exact: [x] }, query: "none" }],
                  },
                ],
              }),
            ),
            "policy_invalid",
          ),
        ),
      ),
      c(
        "HTTP rules on an inspect rule are policy data",
        checkPolicy(
          policy({
            destinations: [dest("i", "api.example.com", "permit", { mode: "inspect", http })],
          }),
        ).ok,
      ),
      c(
        "a tunnel's server name is pinned to its CONNECT host",
        is(
          d(
            policy({ destinations: [dest("api", "api.example.com", "permit")] }),
            tunnel("api.example.com", 443, "other.example.com"),
          ),
          "deny",
          "misdirected",
        ),
      ),
      c(
        "a tunnel with no server name is misdirected",
        is(
          d(
            policy({ destinations: [dest("api", "api.example.com", "permit")] }),
            tunnel("api.example.com", 443, null),
          ),
          "deny",
          "misdirected",
        ),
      ),
    ];
  }),
  // AC2 — deny by default (REQ-SEC-415).
  run("deny/absent-policy-rule-or-field", () => {
    const r = anthropic.routes[0] as EgressRouteRule;
    const { verdict: _v, ...noVerdict } = r;
    const { http: _h, ...noHttp } = r;
    const field = (patch: object) =>
      d(
        policy({ routes: [{ ...r, ...patch } as EgressRouteRule] }),
        route(r.id, "POST", "/v1/messages", ["beta"]),
      );
    return [
      c(
        "an absent policy denies",
        is(d(undefined, tunnel("api.example.com")), "deny", "default_deny"),
      ),
      c(
        "an empty policy denies",
        is(d(policy(), tunnel("api.example.com")), "deny", "default_deny") &&
          is(d(policy(), route("any", "GET", "/")), "deny", "default_deny"),
      ),
      c(
        "a missing rule denies",
        is(
          d(fromPreset(anthropic), route("absent", "POST", "/v1/messages")),
          "deny",
          "default_deny",
        ),
      ),
      c(
        "a missing verdict denies",
        is(
          d(
            policy({
              routes: [noVerdict as EgressRouteRule],
              destinations: [
                { ...dest("x", "api.example.com", "permit"), verdict: undefined } as never,
              ],
            }),
            route(r.id, "POST", "/v1/messages"),
          ),
          "deny",
          "default_deny",
        ) &&
          is(
            d(
              policy({
                destinations: [
                  { ...dest("x", "api.example.com", "permit"), verdict: undefined } as never,
                ],
              }),
              tunnel("api.example.com"),
            ),
            "deny",
            "default_deny",
          ),
      ),
      c(
        "missing HTTP rules admit no path",
        is(
          d(policy({ routes: [noHttp as EgressRouteRule] }), route(r.id, "POST", "/v1/messages")),
          "deny",
          "path_not_allowed",
        ),
      ),
      c(
        "missing methods admit no method",
        is(
          field({ http: [{ paths: { exact: ["/v1/messages"] }, query: { keys: ["beta"] } }] }),
          "deny",
          "method_not_allowed",
        ),
      ),
      c(
        "a missing query member admits no query key",
        is(
          field({ http: [{ methods: ["POST"], paths: { exact: ["/v1/messages"] } }] }),
          "deny",
          "query_not_allowed",
        ),
      ),
      c("a missing upstream denies", is(field({ upstream: undefined }), "deny", "default_deny")),
      c(
        "no egress grants is no network",
        networkMode(undefined) === "none" &&
          networkMode(policy()) === "none" &&
          networkMode(policy({ destinations: [dest("x", "*.example.com", "deny")] })) === "none",
      ),
      c("a grant needs the broker hop", networkMode(fromPreset(anthropic)) === "broker"),
    ];
  }),
  // AC3 and AC8 — the presets, layering and the Anthropic route (REQ-SEC-411, REQ-SEC-442; INJ-05k, HOST-05j).
  run("presets/versioned-with-digests", () => [
    c(
      "every served preset is version 1 under its exact id",
      Object.entries(EGRESS_PRESETS).every(
        ([id, p]) => p.id === id && p.version === 1 && /^sha256:[0-9a-f]{64}$/u.test(p.digest),
      ),
    ),
    c(
      "the four preset names",
      Object.values(EGRESS_PRESET_IDS).join(" ") ===
        "heniochos/egress-preset/none@1 heniochos/egress-preset/model-provider/anthropic-messages@1 heniochos/egress-preset/registry-readonly@1 heniochos/egress-preset/code-host-readonly@1",
    ),
    c(
      "none permits nothing",
      networkMode(fromPreset(EGRESS_PRESETS[EGRESS_PRESET_IDS.none] as EgressPreset)) === "none",
    ),
    c(
      "a recorded digest is checked",
      presetDocument(npm.id, npm.digest).ok &&
        refusedWith(presetDocument(npm.id, `sha256:${"f".repeat(64)}`), "digest_mismatch"),
    ),
    c(
      "an unknown preset is refused",
      refusedWith(presetDocument("heniochos/egress-preset/registry-readonly@2"), "preset_unknown"),
    ),
    c("presets are frozen", Object.isFrozen(npm) && Object.isFrozen(npm.routes[0]?.http)),
  ]),
  run("presets/narrowed-only-by-repository-and-definition-layers", () => {
    const narrow = {
      scope: "repository" as const,
      rules: {
        "npm-registry": {
          http: [
            { methods: ["GET" as const], paths: { exact: ["/yaml"] }, query: "none" as const },
          ],
        },
      },
    };
    const ask = {
      scope: "definition" as const,
      rules: { "npm-registry": { verdict: "ask" as const } },
    };
    const [ab, ba] = [narrowPreset(npm, [narrow, ask]), narrowPreset(npm, [ask, narrow])];
    const widen = (scope: "repository" | "definition", rules: object) =>
      refusedWith(narrowPreset(npm, [{ scope, rules } as never]), "widening_layer");
    const p = ab.ok ? fromPreset(ab.value) : undefined;
    return [
      c(
        "a narrowing layer is accepted, with a new digest naming the one it narrowed",
        ab.ok && ab.value.digest !== npm.digest && ab.value.narrowedFrom === npm.digest,
      ),
      c(
        "layers narrow by scope, never by order",
        ab.ok && ba.ok && ab.value.digest === ba.value.digest,
      ),
      c(
        "the narrowed route keeps only what the layers kept",
        is(d(p, route("npm-registry", "GET", "/yaml")), "ask", "approval_required") &&
          is(d(p, route("npm-registry", "HEAD", "/yaml")), "deny", "method_not_allowed") &&
          is(d(p, route("npm-registry", "GET", "/vitest")), "deny", "path_not_allowed"),
      ),
      c(
        "a definition layer adding a method widens",
        widen("definition", {
          "npm-registry": {
            http: [{ methods: ["POST"], paths: { templates: ["/{name}"] }, query: "none" }],
          },
        }),
      ),
      c(
        "a repository layer adding a path or a query key widens",
        widen("repository", {
          "npm-registry": { http: [{ methods: ["GET"], paths: { prefix: ["/"] }, query: "none" }] },
        }) &&
          widen("repository", {
            "npm-registry": {
              http: [
                { methods: ["GET"], paths: { templates: ["/{name}"] }, query: { keys: ["write"] } },
              ],
            },
          }),
      ),
      c(
        "a layer adding a rule widens",
        widen("repository", { "registry-mirror": { verdict: "ask" } }),
      ),
      c(
        "a layer raising a verdict widens",
        refusedWith(
          narrowPreset(ab.ok ? ab.value : npm, [
            { scope: "definition", rules: { "npm-registry": { verdict: "permit" } } } as never,
          ]),
          "widening_layer",
        ),
      ),
      c(
        "a layer adding a credential is not a narrowing",
        refusedWith(
          narrowPreset(npm, [
            {
              scope: "repository",
              rules: { "npm-registry": { credential: { slot: "authorization" } } },
            } as never,
          ]),
          "config_invalid",
        ),
      ),
      c(
        "operator and user layers grant through policy@1, not here",
        refusedWith(narrowPreset(npm, [{ scope: "user", rules: {} } as never]), "layer_unknown"),
      ),
      c(
        "a dropped rule is gone",
        narrowPreset(anthropic, [{ scope: "repository", rules: { "anthropic-messages": null } }])
          .ok &&
          networkMode(
            fromPreset(
              (
                narrowPreset(anthropic, [
                  { scope: "repository", rules: { "anthropic-messages": null } },
                ]) as { value: EgressPreset }
              ).value,
            ),
          ) === "none",
      ),
    ];
  }),
  run("presets/http-rules-on-a-tunnel-only-destination (HOST-05j)", () => {
    const refused = admitEgress(fromPreset(anthropic), report(), {
      "api.anthropic.com:443": ["tunnel"],
    });
    return [
      c(
        "the route reachable by route is admitted",
        admitEgress(fromPreset(anthropic), report()).ok,
      ),
      c(
        "a route preset needing HTTP rules is refused for a tunnel-only destination",
        !refused.ok &&
          refused.error.refusal.code === "enforcement_unavailable" &&
          refused.error.issues.some(
            (i) => i.code === "unenforceable_bound" && i.rule === "anthropic-messages",
          ),
      ),
    ];
  }),
  run("presets/anthropic-route (INJ-05k)", () => {
    const p = fromPreset(anthropic);
    const r = (method: string, path: string, query?: string[]) =>
      d(p, route("anthropic-messages", method, path, query));
    return [
      c(
        "the route's origin and credential slot",
        anthropic.routes[0]?.upstream.origin === "https://api.anthropic.com" &&
          anthropic.routes[0]?.credential?.slot === "x-api-key",
      ),
      c(
        "POST /v1/messages and /v1/messages/count_tokens with beta, and GET /v1/models, are permitted",
        [
          r("POST", "/v1/messages", ["beta"]),
          r("POST", "/v1/messages/count_tokens"),
          r("GET", "/v1/models"),
        ].every((x) => is(x, "permit", "grant")),
      ),
      c(
        "another method on a route path is refused with its basis",
        is(r("GET", "/v1/messages"), "deny", "method_not_allowed") &&
          is(r("DELETE", "/v1/models"), "deny", "method_not_allowed") &&
          is(r("post", "/v1/messages"), "deny", "method_not_allowed"),
      ),
      c(
        "another path is refused with its basis",
        is(r("POST", "/v1/complete"), "deny", "path_not_allowed") &&
          is(r("POST", "/v1/messages/batches"), "deny", "path_not_allowed"),
      ),
      c(
        "another query key is refused with its basis",
        is(r("GET", "/v1/models", ["limit"]), "deny", "query_not_allowed"),
      ),
      c(
        "an unusual spelling is refused, never normalized",
        [
          "/v1/messages/../models",
          "/v1//messages",
          "/v1/messages%2F",
          "/v1/%6dessages",
          "\\v1\\messages",
        ].every((x) => is(r("POST", x), "deny", "path_refused")),
      ),
    ];
  }),
  // AC4 and AC8 — Amendment 1's read-only presets (REQ-SEC-442, REQ-SEC-443; INJ-05i).
  run("presets/registry-readonly (INJ-05i)", () => {
    const p = fromPreset(npm);
    const r = (method: string, path: string, query?: string[]) =>
      d(p, route("npm-registry", method, path, query));
    return [
      c(
        "the npm registry only, with no credential on the route",
        npm.routes.length === 1 &&
          npm.destinations.length === 0 &&
          npm.routes[0]?.upstream.origin === "https://registry.npmjs.org" &&
          npm.routes[0]?.credential === undefined,
      ),
      c(
        "HEAD and GET of the package read forms are permitted read-only",
        [
          r("HEAD", "/yaml"),
          r("GET", "/yaml"),
          r("GET", "/yaml/-/yaml-2.9.1.tgz"),
          r("GET", "/@scope%2Fname"),
          r("GET", "/@scope%2Fname/1.0.0"),
          r("HEAD", "/@scope/name/-/name-1.0.0.tgz"),
        ].every((x) => is(x, "permit", "grant")),
      ),
      c(
        "every other method to a package path is refused",
        ["POST", "PUT", "PATCH", "DELETE", "OPTIONS", "TRACE", "CONNECT"].every((m) =>
          is(r(m, "/yaml"), "deny", "method_not_allowed"),
        ),
      ),
      c(
        "a GET outside the read forms is refused: the registry's own endpoints, credential-minting ones among them",
        [
          r("GET", "/-/v1/search"),
          r("GET", "/-/test-only-mint/token"),
          r("GET", "/yaml/extra/segment/path"),
          r("GET", "/-/user/test-only"),
        ].every((x) => is(x, "deny", "path_not_allowed")),
      ),
      c(
        "a query or an encoded spelling is refused",
        is(r("GET", "/yaml", ["write"]), "deny", "query_not_allowed") &&
          is(r("GET", "/@scope%2F..%2Fx"), "deny", "path_refused") &&
          is(r("GET", "/%2E%2E/-/v1"), "deny", "path_refused"),
      ),
      c(
        "the route places no credential",
        checkEnforceability(p, report({ route: { injection: false } })).length === 0,
      ),
    ];
  }),
  run("presets/code-host-readonly-refuses-at-c0", () => {
    const r = presetDocument(EGRESS_PRESET_IDS.codeHostReadonly);
    return [
      c(
        "a typed refusal",
        refusedWith(r, "feature_unavailable") && !r.ok && r.error.reason.includes("round-1 exit"),
      ),
      c(
        "permanent, and no document is served",
        !r.ok &&
          refusalClass(r.error) === "permanent" &&
          !Object.hasOwn(EGRESS_PRESETS, EGRESS_PRESET_IDS.codeHostReadonly),
      ),
    ];
  }),
  // AC5 — model endpoints as destinations (REQ-SEC-441).
  run("endpoints/every-base-url-is-a-destination", () => {
    const provider = compileEndpoint({
      id: "anthropic",
      class: "provider",
      baseUrl: "https://api.anthropic.com",
      dialect: "anthropic-messages",
    });
    const gateway = compileEndpoint({
      id: "gw",
      class: "gateway",
      baseUrl: "https://gateway.example.com/anthropic/",
      dialect: "anthropic-messages",
    });
    const local = {
      id: "local-1",
      class: "local" as const,
      baseUrl: "http://127.0.0.1:11434",
      dialect: "anthropic-messages",
    };
    const [ungranted, granted] = [compileEndpoint(local), compileEndpoint(local, "grant-local-1")];
    const reach = (e: typeof granted) =>
      e.ok
        ? checkAddresses(
            policy({ routes: [e.value.route], addresses: { literals: [...e.value.literals] } }),
            ["127.0.0.1"],
          )
        : undefined;
    const via = (e: typeof provider, path: string) =>
      e.ok
        ? d(
            policy({ routes: [e.value.route], addresses: { literals: [...e.value.literals] } }),
            route(e.value.route.id, "POST", path),
          )
        : undefined;
    return [
      c(
        "a provider compiles to a verified route with the dialect's slot",
        provider.ok &&
          provider.value.route.upstream.tls === "verify" &&
          provider.value.route.credential?.slot === "x-api-key" &&
          is(via(provider, "/v1/messages")!, "permit", "grant"),
      ),
      c(
        "a gateway compiles to its own origin, its base path prefixing the dialect's paths",
        gateway.ok &&
          gateway.value.route.upstream.origin === "https://gateway.example.com" &&
          is(via(gateway, "/anthropic/v1/messages")!, "permit", "grant") &&
          is(via(gateway, "/v1/messages")!, "deny", "path_not_allowed"),
      ),
      c(
        "a local runtime compiles to a plain loopback route",
        granted.ok &&
          granted.value.route.upstream.tls === "loopback-plain" &&
          checkPolicy(
            policy({
              routes: [granted.value.route],
              addresses: { literals: [...granted.value.literals] },
            }),
          ).ok,
      ),
      c(
        "without its explicit loopback grant it is unreachable",
        ungranted.ok &&
          ungranted.value.literals.length === 0 &&
          reach(ungranted)?.basis === "address_not_allowed" &&
          reach(ungranted)?.address === "loopback",
      ),
      c("with it, its own address is reachable", is(reach(granted)!, "permit", "grant")),
      c(
        "a local endpoint off loopback, a plaintext provider and an unbuilt dialect are refused",
        refusedWith(
          compileEndpoint({ ...local, baseUrl: "http://198.51.100.7:11434" }, "g"),
          "config_invalid",
        ) &&
          refusedWith(
            compileEndpoint({
              id: "p",
              class: "provider",
              baseUrl: "http://api.example.com",
              dialect: "anthropic-messages",
            }),
            "config_invalid",
          ) &&
          refusedWith(
            compileEndpoint({
              id: "o",
              class: "provider",
              baseUrl: "https://api.example.com",
              dialect: "openai-responses",
            }),
            "feature_unavailable",
          ),
      ),
    ];
  }),
  // AC6 — the egress half of the enforceability check (REQ-SEC-416).
  run("enforce/typed-issues-never-a-silent-no-op", () => {
    const p = fromPreset(anthropic);
    const tunnelPolicy = policy({ destinations: [dest("docs", "docs.example.com", "ask")] });
    const codes = (pol: EgressPolicy, r: EgressEnforcementReport) =>
      checkEnforceability(pol, r)
        .map((i) => i.code)
        .join(",");
    const refused = admitEgress(p, report({ setter: "absent" }));
    return [
      c(
        "a full enforcer admits, recording both digests",
        ((a) =>
          a.ok &&
          a.value.policyDigest.startsWith("sha256:") &&
          a.value.reportDigest.startsWith("sha256:"))(admitEgress(p, report())),
      ),
      c(
        "an enforcer that cannot hold HTTP rules",
        codes(p, report({ route: { methods: false } })) === "unenforceable_bound" &&
          codes(p, report({ route: { query: false } })) === "unenforceable_bound",
      ),
      c(
        "an enforcer that cannot inject the credential binding",
        codes(p, report({ route: { injection: false } })) === "unenforceable_bound",
      ),
      c(
        "an enforcer with no mode for the destination",
        codes(p, report({ route: { available: false } })) === "backend_dimension_missing" &&
          codes(
            policy({ destinations: [dest("i", "api.example.com", "permit", { mode: "inspect" })] }),
            report(),
          ) === "backend_dimension_missing",
      ),
      c(
        "a tunnel whose server name cannot be pinned",
        codes(tunnelPolicy, report({ tunnel: { serverNamePinned: false } })) ===
          "unenforceable_bound",
      ),
      c(
        "an absent platform setter",
        codes(p, report({ setter: "absent" })) === "backend_dimension_missing" &&
          !refused.ok &&
          refused.error.refusal.code === "enforcement_unavailable",
      ),
      c(
        "an all-or-nothing platform setter",
        codes(tunnelPolicy, report({ setter: "all-or-nothing" })) === "unenforceable_bound",
      ),
      c(
        "raw TCP at C0",
        codes(
          policy({
            destinations: [
              dest("db", "db.example.com", "permit", {
                match: { host: "db.example.com", port: 5432, protocol: "tcp" },
              }),
            ],
          }),
          report(),
        ) === "unenforceable_bound",
      ),
      c(
        "a policy with no grants needs no enforcer",
        admitEgress(
          policy({ destinations: [dest("x", "*.example.com", "deny")] }),
          report({ setter: "absent" }),
        ).ok,
      ),
      c(
        "policy data is refused before enforceability",
        ((a) => !a.ok && a.error.refusal.code === "policy_invalid" && a.error.issues.length === 0)(
          admitEgress(policy({ destinations: [dest("x", "*", "permit")] }), report()),
        ),
      ),
      c(
        "the refusal is permanent",
        !refused.ok && refusalClass(refused.error.refusal) === "permanent",
      ),
    ];
  }),
];
