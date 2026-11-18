/**
 * The egress policy records (SD-099; ADR-181; spec §7.2, REQ-SEC-411, -415, -416, -417, -442, -443;
 * S4 §4.3, §4.6). `heniochos/egress-policy@1` is one placement's compiled, deny-by-default rule
 * table: `default` has the one value `deny`, a host is an exact name, an explicit `*.domain` of two
 * or more labels or an IP literal, and no member admits a global wildcard or an allow-all value. HTTP
 * rules are a closed method set (TRACE, TRACK and CONNECT are not spellable), paths as spelled and
 * query keys. A preset is a versioned rule document with its digest, and the enforcement report is
 * what an egress enforcer states it can hold in each mode. Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { ID_PATTERN, digest, id, literals, object } from "./identity.js";

const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const IPV4_OCTET = "(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])";
const IPV4 = `${IPV4_OCTET}(?:\\.${IPV4_OCTET}){3}`;
const IPV6 = "\\[[0-9a-f:.]{2,45}\\]";
/** An exact canonical name, an explicit `*.domain` of two or more labels, or an IP literal; never `*` alone. */
const HOST = `^(?:\\*\\.${LABEL}(?:\\.${LABEL})+|${LABEL}(?:\\.${LABEL})*|${IPV4}|${IPV6})$`;
const ruleId = () => Type.String({ pattern: ID_PATTERN });
const port = () => Type.Integer({ minimum: 1, maximum: 65535 });
const presetId = () => Type.String({ pattern: "^heniochos/egress-preset/[a-z][a-z0-9-]{0,63}(?:/[a-z][a-z0-9-]{0,63})?@[1-9][0-9]{0,8}$" });
const path = (pattern: string) => Type.Array(Type.String({ pattern, maxLength: 2048 }), { maxItems: 256, uniqueItems: true });

/** One set of HTTP rules: the methods, the paths as spelled (exact, prefix or a one-segment-per-placeholder template), and the query keys. */
export const EgressHttpRulesSchema = object(
  {
    methods: Type.Array(literals(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const), { minItems: 1, maxItems: 7, uniqueItems: true }),
    paths: object({
      exact: Type.Optional(path("^/[^\\\\\\s?#{}]*$")),
      prefix: Type.Optional(path("^/[^\\\\\\s?#{}]*$")),
      templates: Type.Optional(path("^(?:/(?:[A-Za-z0-9._~@-]|%2F|\\{[a-z]{1,16}\\})+)+$")),
    }),
    query: Type.Union([Type.Literal("none"), object({ keys: Type.Array(Type.String({ pattern: "^[A-Za-z0-9._~-]{1,64}$" }), { maxItems: 64, uniqueItems: true }) })]),
    bodyBytes: Type.Optional(Type.Integer({ minimum: 0, maximum: 1_073_741_824 })),
  },
  "heniochos/egress-http-rules@1",
);
const httpRules = () => Type.Array(EgressHttpRulesSchema, { maxItems: 64 });
/** The header slot a credential binding may fill on this rule, and the binding once compiled. */
const credential = () => object({ slot: Type.String({ pattern: "^[a-z0-9-]{1,64}$" }), binding: Type.Optional(id("binding")) });

/** A forward-proxy rule: CONNECT (`tunnel`, host and server name only) or `inspect` (C1, HTTP rules visible). */
export const EgressDestinationRuleSchema = object(
  {
    id: ruleId(),
    from: object({ grant: Type.Optional(ruleId()), forbid: Type.Optional(ruleId()), preset: Type.Optional(presetId()) }),
    match: object({ host: Type.String({ pattern: HOST, maxLength: 253 }), port: port(), protocol: literals(["https", "http", "tcp"] as const) }),
    verdict: literals(["permit", "ask", "deny"] as const),
    mode: literals(["tunnel", "inspect"] as const),
    http: Type.Optional(httpRules()),
    credential: Type.Optional(credential()),
  },
  "heniochos/egress-destination-rule@1",
);

/** A reverse-proxy route: the client uses the broker's base URL, and the broker sees the whole request. */
export const EgressRouteRuleSchema = object(
  {
    id: ruleId(),
    from: object({ grant: Type.Optional(ruleId()), preset: Type.Optional(presetId()) }),
    upstream: object({
      origin: Type.String({ pattern: `^https?://(?:${LABEL}(?:\\.${LABEL})*|${IPV4}|${IPV6})(?::[1-9][0-9]{0,4})?$`, maxLength: 270 }),
      tls: literals(["verify", "loopback-plain"] as const),
    }),
    verdict: literals(["permit", "ask"] as const),
    http: httpRules(),
    credential: Type.Optional(credential()),
  },
  "heniochos/egress-route-rule@1",
);

/** One placement's compiled egress policy for one grant-set version (S3 §3.7 `CompiledAuthority.egressPolicy`). */
export const EgressPolicySchema = object(
  {
    schema: Type.Literal("heniochos/egress-policy@1"),
    placement: Type.Union([id("placement"), Type.Literal("base")]),
    grantSet: digest(),
    version: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    default: Type.Literal("deny"),
    destinations: Type.Array(EgressDestinationRuleSchema, { maxItems: 4096 }),
    routes: Type.Array(EgressRouteRuleSchema, { maxItems: 1024 }),
    addresses: object({ literals: Type.Array(Type.String({ pattern: `^(?:${IPV4}|${IPV6})$` }), { maxItems: 256, uniqueItems: true }) }),
    presets: Type.Array(object({ id: presetId(), digest: digest() }), { maxItems: 64 }),
  },
  "heniochos/egress-policy@1",
);

/** A versioned preset document and its digest; `narrowedFrom` names the document a repository or definition layer narrowed. */
export const EgressPresetSchema = object(
  {
    id: presetId(),
    version: Type.Integer({ minimum: 1, maximum: 999_999_999 }),
    digest: digest(),
    destinations: Type.Array(EgressDestinationRuleSchema, { maxItems: 256 }),
    routes: Type.Array(EgressRouteRuleSchema, { maxItems: 64 }),
    narrowedFrom: Type.Optional(digest()),
  },
  "heniochos/egress-preset@1",
);

const mode = () => object({ available: Type.Boolean(), methods: Type.Boolean(), paths: Type.Boolean(), query: Type.Boolean(), injection: Type.Boolean(), serverNamePinned: Type.Boolean() });
/**
 * What an egress enforcer states it holds, per mode. `setter` is how it is installed: the broker hop
 * the kernel admits, or a platform outbound setter that is absent or all-or-nothing, neither of which
 * can hold a per-destination rule.
 */
export const EgressEnforcementReportSchema = object(
  {
    enforcer: Type.String({ minLength: 1, maxLength: 128 }),
    setter: literals(["broker-hop", "absent", "all-or-nothing"] as const),
    modes: object({ route: mode(), tunnel: mode(), inspect: mode() }),
  },
  "heniochos/egress-enforcement-report@1",
);

export const egressSources = {
  EgressHttpRules: EgressHttpRulesSchema,
  EgressDestinationRule: EgressDestinationRuleSchema,
  EgressRouteRule: EgressRouteRuleSchema,
  EgressPolicy: EgressPolicySchema,
  EgressPreset: EgressPresetSchema,
  EgressEnforcementReport: EgressEnforcementReportSchema,
} as const;
