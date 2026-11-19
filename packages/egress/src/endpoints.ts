/**
 * Model endpoints as egress destinations (SD-099; ADR-181; REQ-SEC-441; S4 §3.8). Every endpoint's
 * base URL compiles to a route: a provider or a gateway to a TLS-verified origin under its dialect's
 * route preset, a base path prefixing each preset path; a local runtime to a plain loopback route.
 * A loopback address is a refused class, so a local route is reachable only when the endpoint's own
 * explicit loopback route grant compiles into the literal grant for its address.
 */
import { type Refusal, type Result, err, ok } from "@heniochos/contracts";
import type { EgressHttpRules, EgressRouteRule } from "@heniochos/contracts/authority";
import { addressClass, canonicalHost } from "./hosts.js";
import { originOf } from "./policy.js";
import { EGRESS_PRESETS, EGRESS_PRESET_IDS } from "./presets.js";
import { deepFreeze, refuse } from "./refusals.js";

/** The fields of an endpoint configuration egress compiles (K4's `EndpointConfig` with its dialect). */
export interface EgressEndpoint {
  readonly id: string;
  readonly class: "provider" | "gateway" | "local";
  readonly baseUrl: string;
  readonly dialect: string;
}
/** A compiled endpoint: its route and the literal grants it adds (a local runtime's address, only with its explicit grant). */
export interface CompiledEndpoint {
  readonly route: EgressRouteRule;
  readonly literals: readonly string[];
}

const ROUTE_PRESETS: Readonly<Record<string, string>> = {
  "anthropic-messages": EGRESS_PRESET_IDS.anthropicMessages,
};

/** Compiles one endpoint; `grant` is the explicit route grant, which a local runtime needs to be reachable. */
export function compileEndpoint(
  endpoint: EgressEndpoint,
  grant?: string,
): Result<CompiledEndpoint, Refusal> {
  const m = /^(https?:\/\/[^/]+)(\/[^?#]*)?$/u.exec(
    typeof endpoint?.baseUrl === "string" ? endpoint.baseUrl : "",
  );
  const originText = m?.[1];
  const origin = originText === undefined ? null : originOf(originText);
  const base = (m?.[2] ?? "").replace(/\/$/u, "");
  if (!origin || originText === undefined || /\/\.\.?(?:\/|$)|\/\/|%/u.test(base)) {
    return err(
      refuse(
        "config_invalid",
        "an endpoint's base URL is scheme://host[:port] with a canonical host and a plain base path",
        ["endpoint", "baseUrl"],
      ),
    );
  }
  const presetId = ROUTE_PRESETS[endpoint.dialect];
  const preset = presetId ? EGRESS_PRESETS[presetId]?.routes[0] : undefined;
  if (!presetId || !preset) {
    return err(
      refuse(
        "feature_unavailable",
        "only the anthropic-messages dialect has a route preset at C0",
        ["endpoint", "dialect"],
      ),
    );
  }
  const host = canonicalHost(origin.host);
  const loopback =
    host?.kind === "ip" && addressClass(host.host.replace(/^\[|\]$/gu, "")) === "loopback";
  if (endpoint.class === "local" ? !loopback : origin.protocol !== "https") {
    return err(
      refuse(
        "config_invalid",
        endpoint.class === "local"
          ? "a local runtime's base URL names a loopback IP literal"
          : "a provider or gateway is reached over verified TLS",
        ["endpoint", "baseUrl"],
      ),
    );
  }
  const prefixed = (h: EgressHttpRules): EgressHttpRules => ({
    ...h,
    paths: Object.fromEntries(
      Object.entries(h.paths).map(([k, v]) => [k, (v as string[]).map((p) => `${base}${p}`)]),
    ),
  });
  const local = endpoint.class === "local";
  const route: EgressRouteRule = {
    id: `model:${endpoint.id}`,
    from: { ...(grant ? { grant } : {}), preset: presetId },
    upstream: {
      origin: originText,
      tls: origin.protocol === "https" ? "verify" : "loopback-plain",
    },
    verdict: "permit",
    http: preset.http.map(prefixed),
    ...(local || !preset.credential ? {} : { credential: preset.credential }),
  };
  // A local endpoint passed the loopback check above, so its host is an IP literal.
  return ok(deepFreeze({ route, literals: local && grant && host ? [host.host] : [] }));
}
