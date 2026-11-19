/**
 * `heniochos/egress-policy@1` and its matcher (SD-099; ADR-181; REQ-SEC-415, REQ-SEC-417; S4 §4.3,
 * §4.5). The policy is deny by default: an absent policy, rule or field is its deny value, so no
 * route, no methods, no paths or no query member admit nothing, and no member spells an allow-all.
 * `decide` combines every matching rule as deny over ask over permit, whatever their order, checks a
 * route's HTTP rules on the request as spelled, and pins a tunnel's TLS server name to its CONNECT
 * host. `checkAddresses` applies REQ-SEC-417's resolved-address classes for the broker (T59), which
 * resolves names itself. Every decision carries its registered `egress.basis@1` value.
 */
import type { Refusal, Result } from "@heniochos/contracts";
import { err, ok } from "@heniochos/contracts";
import type {
  EgressHttpRules,
  EgressPolicy,
  EgressRouteRule,
} from "@heniochos/contracts/authority";
import {
  type AddressClass,
  addressClass,
  canonicalHost,
  hostWithin,
  ruleHost,
  sameAddress,
} from "./hosts.js";
import { deepFreeze, refuse } from "./refusals.js";

export const EGRESS_POLICY_SCHEMA = "heniochos/egress-policy@1";
/** `egress.basis@1`, closed at @1 (S4:750–763); a test holds it equal to the registered domain. */
export const EGRESS_BASES = [
  "grant",
  "host_not_allowed",
  "method_not_allowed",
  "path_not_allowed",
  "path_refused",
  "query_not_allowed",
  "placeholder_misplaced",
  "credential_slot_mismatch",
  "approval_required",
  "default_deny",
  "forbid",
  "floor",
  "proxy_auth_required",
  "address_not_allowed",
  "misdirected",
  "tls_verification_failed",
  "plaintext_injection_refused",
  "body_too_large",
  "budget_exhausted",
  "budget_unavailable",
  "decider_unavailable",
  "upstream_unreachable",
] as const;
export type EgressBasis = (typeof EGRESS_BASES)[number];

/** One request as the broker observes it: a route request by route id, or a CONNECT tunnel with its TLS server name. */
export type EgressRequest =
  | {
      readonly mode: "route";
      readonly route: string;
      readonly method: string;
      readonly path: string;
      readonly query?: readonly string[];
    }
  | {
      readonly mode: "tunnel";
      readonly host: string;
      readonly port: number;
      readonly serverName?: string;
    };
export interface EgressDecision {
  readonly verdict: "permit" | "ask" | "deny";
  readonly basis: EgressBasis;
  readonly rule?: string;
  readonly address?: AddressClass | "unreadable";
}

/** A tunnel's TLS server name pins to its CONNECT host (S4 §4.3); the broker re-applies it to the ClientHello it reads. */
export const serverNamePinned = (r: {
  readonly host: string;
  readonly serverName?: string | undefined;
}): boolean => r.serverName === r.host;
const decision = (
  verdict: EgressDecision["verdict"],
  basis: EgressBasis,
  rule?: string,
): EgressDecision => Object.freeze({ verdict, basis, ...(rule ? { rule } : {}) });

/** The upstream `{ host, port, protocol }` of a route origin (`https://host[:port]` or `http://host:port`), or null. */
export function originOf(
  origin: unknown,
): { readonly host: string; readonly port: number; readonly protocol: "https" | "http" } | null {
  const m =
    typeof origin === "string"
      ? /^(https?):\/\/([^/:[\]]+|\[[0-9a-f:.]+\])(?::([1-9][0-9]{0,4}))?$/u.exec(origin)
      : null;
  const protocol = m?.[1] as "https" | "http" | undefined;
  const host = m?.[2];
  const port = m?.[3] ? Number(m[3]) : protocol === "https" ? 443 : 80;
  return host !== undefined && protocol && canonicalHost(host) && port <= 65535
    ? { host, port, protocol }
    : null;
}

/** A path spelling the broker refuses rather than normalizes: `.` or `..` segments, `//`, `\`, controls, and any `%` but `%2F`, which only a template may admit. */
export const pathRefused = (p: string): boolean =>
  !p.startsWith("/") ||
  // eslint-disable-next-line no-control-regex -- a path's control characters are refused, so the pattern names them
  /\/\.\.?(?:\/|$)|\/\/|\\|[\u0000-\u0020\u007f?#]/u.test(p) ||
  /%(?!2F)/u.test(p);
const PLACEHOLDER = "[A-Za-z0-9][A-Za-z0-9._~-]{0,213}";
const template = (t: string) =>
  new RegExp(
    `^${t
      .split(/(\{[a-z]{1,16}\})/u)
      .map((s) =>
        /^\{[a-z]+\}$/u.test(s) ? PLACEHOLDER : s.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"),
      )
      .join("")}$`,
    "u",
  );
/** Whether a path set admits `path` as spelled: an exact path, a prefix at a segment boundary, or a template (only a template admits `%2F`). */
export function pathAdmitted(paths: EgressHttpRules["paths"] | undefined, path: string): boolean {
  const plain = !path.includes("%");
  return (
    (plain && (paths?.exact ?? []).includes(path)) ||
    (plain &&
      (paths?.prefix ?? []).some(
        (q) => path === q || path.startsWith(q.endsWith("/") ? q : `${q}/`),
      )) ||
    (paths?.templates ?? []).some((t) => template(t).test(path))
  );
}

/** The HTTP check of one request against a rule's HTTP rules: the first refusal by path, then method, then query key, or null. */
function httpRefusal(
  http: readonly EgressHttpRules[] | undefined,
  method: string,
  path: string,
  query: readonly string[],
): EgressBasis | null {
  if (pathRefused(path)) {
    return "path_refused";
  }
  const onPath = (http ?? []).filter((h) => pathAdmitted(h.paths, path));
  if (onPath.length === 0) {
    return path.includes("%") ? "path_refused" : "path_not_allowed";
  }
  const withMethod = onPath.filter((h) => (h.methods ?? []).includes(method as never));
  if (withMethod.length === 0) {
    return "method_not_allowed";
  }
  return withMethod.some((h) =>
    query.every(
      (k) => h.query !== undefined && h.query !== "none" && (h.query.keys ?? []).includes(k),
    ),
  )
    ? null
    : "query_not_allowed";
}

/**
 * Decides one request against a policy. An absent policy, an unknown route, a rule with no verdict
 * and a miss are `default_deny`. The matching rules are the addressed route and every destination
 * rule whose host holds the target (a deny binds in every mode; a permit or ask reaches a tunnel only
 * from a tunnel rule with no HTTP rules or credential); the result is the same in any rule order.
 */
export function decide(policy: EgressPolicy | undefined, request: EgressRequest): EgressDecision {
  const literals = policy?.addresses?.literals ?? [];
  let target: { readonly host: string; readonly port: number } | null;
  let route: EgressRouteRule | undefined;
  if (request.mode === "route") {
    route = (policy?.routes ?? []).find((r) => r.id === request.route);
    target =
      route?.verdict === "permit" || route?.verdict === "ask"
        ? originOf(route.upstream?.origin)
        : null;
    if (!route || !target) {
      return decision("deny", "default_deny");
    }
  } else {
    const host = canonicalHost(request.host);
    if (!host || (host.kind === "ip" && !literals.includes(host.host))) {
      return decision("deny", "host_not_allowed");
    }
    if (!serverNamePinned(request)) {
      return decision("deny", "misdirected");
    }
    target = request;
  }
  const rules: { readonly id: string; readonly verdict: string }[] = route ? [route] : [];
  for (const d of policy?.destinations ?? []) {
    if (!d?.match || !hostWithin(d.match, target, literals)) {
      continue;
    }
    const tunnel =
      d.mode === "tunnel" &&
      d.match.protocol === "https" &&
      d.http === undefined &&
      d.credential === undefined;
    if (
      d.verdict === "deny" ||
      ((d.verdict === "permit" || d.verdict === "ask") && (route !== undefined || tunnel))
    ) {
      rules.push(d);
    }
  }
  const first = (v: string) =>
    rules
      .filter((r) => r.verdict === v)
      .map((r) => r.id)
      .sort()[0];
  const deny = first("deny");
  if (deny) {
    return decision("deny", "forbid", deny);
  }
  const refused =
    route && request.mode === "route"
      ? httpRefusal(route.http, request.method, request.path, request.query ?? [])
      : null;
  if (route && refused) {
    return decision("deny", refused, route.id);
  }
  const ask = first("ask");
  if (ask) {
    return decision("ask", "approval_required", ask);
  }
  return route
    ? decision("permit", "grant", route.id)
    : rules.length
      ? decision("permit", "grant", first("permit"))
      : decision("deny", "default_deny");
}

/** REQ-SEC-417's address rule: a host is refused when any resolved address is in a refused class, unless a literal grant names that address. */
export function checkAddresses(
  policy: EgressPolicy | undefined,
  addresses: readonly string[],
  own: readonly string[] = [],
): EgressDecision {
  if (addresses.length === 0) {
    return decision("deny", "upstream_unreachable");
  }
  for (const a of addresses) {
    const c = addressClass(a, own);
    if (c && !(policy?.addresses?.literals ?? []).some((l) => sameAddress(l, a))) {
      return Object.freeze({ ...decision("deny", "address_not_allowed"), address: c });
    }
  }
  return decision("permit", "grant");
}

/** The network a placement's sandbox profile gets: `none` unless some rule permits or asks (REQ-SEC-415: no egress grants, no network). */
export const networkMode = (policy: EgressPolicy | undefined): "none" | "broker" =>
  [...(policy?.routes ?? []), ...(policy?.destinations ?? [])].some(
    (r) => r?.verdict === "permit" || r?.verdict === "ask",
  )
    ? "broker"
    : "none";

const unique = (ids: readonly string[]) => new Set(ids).size === ids.length;
/** The policy data rules beyond the schema's shapes, each refused `policy_invalid` with its path; the checked policy is frozen. */
export function checkPolicy(policy: EgressPolicy): Result<EgressPolicy, Refusal> {
  const no = (reason: string, ...path: (string | number)[]) =>
    err(refuse("policy_invalid", reason, path));
  if (policy?.schema !== EGRESS_POLICY_SCHEMA || policy.default !== "deny") {
    return no("an egress policy is heniochos/egress-policy@1 with the default deny", "schema");
  }
  if (![policy.destinations, policy.routes, policy.addresses?.literals].every(Array.isArray)) {
    return no("an egress policy states its destinations, routes and literal grants");
  }
  for (const [i, l] of (policy.addresses?.literals ?? []).entries()) {
    if (canonicalHost(l)?.kind !== "ip") {
      return no("a literal grant names one canonical IP literal", "addresses", "literals", i);
    }
  }
  if (!unique([...policy.destinations, ...policy.routes].map((r) => r.id))) {
    return no("rule ids are unique", "destinations");
  }
  for (const [i, d] of policy.destinations.entries()) {
    const h = ruleHost(d.match?.host);
    if (!h) {
      return no(
        "a destination host is canonical: an exact name, an explicit *.domain of two or more labels, or an IP literal",
        "destinations",
        i,
        "match",
        "host",
      );
    }
    if (h.kind === "ip" && !policy.addresses.literals.includes(h.host)) {
      return no(
        "an IP literal destination needs its literal grant",
        "destinations",
        i,
        "match",
        "host",
      );
    }
    if (d.mode === "tunnel" && (d.http !== undefined || d.credential !== undefined)) {
      return no(
        "HTTP rules and credentials apply only in route and inspect modes; a tunnel sees the host and server name only",
        "destinations",
        i,
        d.http ? "http" : "credential",
      );
    }
    const bad = (d.http ?? []).findIndex((x) =>
      [...(x.paths.exact ?? []), ...(x.paths.prefix ?? [])].some(pathRefused),
    );
    if (bad >= 0) {
      return no(
        "an HTTP rule's paths are spelled as the broker matches them",
        "destinations",
        i,
        "http",
        bad,
      );
    }
  }
  for (const [i, r] of policy.routes.entries()) {
    const o = originOf(r.upstream?.origin);
    if (!o) {
      return no(
        "a route origin is scheme://host[:port] with a canonical host",
        "routes",
        i,
        "upstream",
        "origin",
      );
    }
    const loopback =
      canonicalHost(o.host)?.kind === "ip" &&
      addressClass(o.host.replace(/^\[|\]$/gu, "")) === "loopback";
    if (
      (r.upstream.tls === "verify") !== (o.protocol === "https") ||
      (r.upstream.tls === "loopback-plain" && !loopback)
    ) {
      return no(
        "a route verifies TLS upstream, or is a plain loopback route to a loopback literal",
        "routes",
        i,
        "upstream",
        "tls",
      );
    }
    const bad = r.http.findIndex((x) =>
      [...(x.paths.exact ?? []), ...(x.paths.prefix ?? [])].some(pathRefused),
    );
    if (bad >= 0) {
      return no(
        "an HTTP rule's paths are spelled as the broker matches them",
        "routes",
        i,
        "http",
        bad,
      );
    }
  }
  return ok(deepFreeze(structuredClone(policy)));
}
