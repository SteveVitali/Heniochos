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
import { boundedVector } from "./accounting.js";
import { ID_PATTERN, contentDigest, digest, eventSeq, id, literals, object, ordinal, safeUInt } from "./identity.js";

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

// ---- The broker's C0 records (T59; SD-100; REQ-SEC-423; S4 §4.5, §4.7) ----

/** `egress.basis@1`, closed at @1 (S4:750–763); egress's `EGRESS_BASES` is held equal to it and to the registered domain. */
const EGRESS_BASIS = [
  "grant", "host_not_allowed", "method_not_allowed", "path_not_allowed", "path_refused", "query_not_allowed", "placeholder_misplaced", "credential_slot_mismatch",
  "approval_required", "default_deny", "forbid", "floor", "proxy_auth_required", "address_not_allowed", "misdirected", "tls_verification_failed",
  "plaintext_injection_refused", "body_too_large", "budget_exhausted", "budget_unavailable", "decider_unavailable", "upstream_unreachable",
] as const;
const placement = () => Type.Union([id("placement"), Type.Literal("base")]);
const version = () => Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER });
/**
 * `egress.request.decided` (REQ-SEC-423; S4 §4.7): one request or tunnel the broker handled, numbered
 * by the broker's own counter. A matched rule's host is structural and its rule id suffices; an
 * unmatched target is attacker-chosen content and appears only as a keyed digest (`targetDigest`).
 * No header value, body, secret value, placeholder or route token. A metered call names the lease it
 * drew on and the amount it reserved, so the overshoot past a delayed renewal is recorded (REQ-SEC-413);
 * the third same-reason refusal in a turn carries its count and the turn's interruption.
 */
export const EgressRequestDecidedBodySchema = object(
  {
    seq: eventSeq(),
    placement: Type.Optional(placement()),
    origin: Type.Optional(ordinal()),
    mode: literals(["route", "tunnel"] as const),
    rule: Type.Optional(ruleId()),
    verdict: literals(["permit", "ask", "deny"] as const),
    basis: literals(EGRESS_BASIS),
    method: Type.Optional(literals(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "CONNECT"] as const)),
    status: Type.Integer({ minimum: 100, maximum: 599 }),
    bytes: object({ request: safeUInt(), response: safeUInt() }),
    durationMs: safeUInt(),
    binding: Type.Optional(id("binding")),
    scrubbed: safeUInt(),
    policyVersion: Type.Optional(version()),
    approval: Type.Optional(id("approval")),
    targetDigest: Type.Optional(contentDigest()),
    lease: Type.Optional(object({ id: id("lease"), amount: boundedVector() })),
    refusals: Type.Optional(Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER })),
    turnInterrupted: Type.Optional(Type.Literal(true)),
  },
  "heniochos/egress-request-decided@1",
);
/**
 * `egress.policy.loaded` (S4 §4.7): a placement's policy version the broker now holds; an extension
 * names the effect it was authorized for, and a placement loaded without the lease gate on its model
 * routes (a standalone adopter with no budget part) says so.
 */
export const EgressPolicyLoadedBodySchema = object(
  {
    placement: placement(),
    version: version(),
    grantSet: digest(),
    policy: digest(),
    presets: Type.Array(object({ id: presetId(), digest: digest() }), { maxItems: 64 }),
    enforcement: digest(),
    extension: Type.Optional(ordinal()),
    unmeteredModelRoutes: Type.Optional(Type.Literal(true)),
  },
  "heniochos/egress-policy-loaded@1",
);
/** `egress.broker.lifecycle` (S4 §4.7, §4.10): the broker started, ready, restarted, stopped or crashed. */
export const EgressBrokerLifecycleBodySchema = object(
  {
    state: literals(["started", "ready", "restarted", "stopped", "crashed"] as const),
    version: Type.String({ pattern: "^[0-9]{1,9}\\.[0-9]{1,9}\\.[0-9]{1,9}$" }),
    implementation: digest(),
    restarts: safeUInt(),
  },
  "heniochos/egress-broker-lifecycle@1",
);
/** `egress.journal.gap` (S4 §4.5, §4.7): the range of the broker's counter whose records were never appended. */
export const EgressJournalGapBodySchema = object({ fromSeq: eventSeq(), toSeq: eventSeq(), brokerCounter: eventSeq() }, "heniochos/egress-journal-gap@1");

export const egressBodySources = {
  EgressRequestDecidedBody: EgressRequestDecidedBodySchema,
  EgressPolicyLoadedBody: EgressPolicyLoadedBodySchema,
  EgressBrokerLifecycleBody: EgressBrokerLifecycleBodySchema,
  EgressJournalGapBody: EgressJournalGapBodySchema,
} as const;

export const egressSources = {
  EgressHttpRules: EgressHttpRulesSchema,
  EgressDestinationRule: EgressDestinationRuleSchema,
  EgressRouteRule: EgressRouteRuleSchema,
  EgressPolicy: EgressPolicySchema,
  EgressPreset: EgressPresetSchema,
  EgressEnforcementReport: EgressEnforcementReportSchema,
} as const;
