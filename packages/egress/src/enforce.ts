/**
 * The egress half of the enforceability check (SD-099; ADR-181; REQ-SEC-416, REQ-SEC-442; S4 §4.2,
 * §4.4; S3 §4.8's issue codes). Admission reads the bound enforcer's report and the modes by which
 * the placement can reach each destination, and every permit or ask rule the enforcer cannot hold
 * there is a typed issue: `backend_dimension_missing` where a mode or the setter is missing, and
 * `unenforceable_bound` where a rule's own bound (HTTP rules, a credential, the server-name pin, raw
 * TCP, an all-or-nothing setter) cannot be held. Any issue refuses the admission; nothing degrades to a
 * rule the enforcer silently ignores. A policy with no grants needs no enforcer: it has no network.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
  unwrap,
} from "@heniochos/contracts";
import type { EgressHttpRules, EgressPolicy } from "@heniochos/contracts/authority";
import type { EgressEnforcementReport } from "@heniochos/contracts/compute";
import { checkPolicy, originOf } from "./policy.js";
import { refuse } from "./refusals.js";

export type EgressMode = "route" | "tunnel" | "inspect";
export interface EgressIssue {
  readonly code: "unenforceable_bound" | "backend_dimension_missing";
  readonly rule: string;
  readonly mode?: EgressMode;
  readonly reason: string;
}
/** How the placement can reach each destination, by `host:port`; a destination not listed is reached by its rule's own mode. */
export type ReachableModes = Readonly<Record<string, readonly EgressMode[]>>;

const needs = (http: readonly EgressHttpRules[] | undefined) => ({
  methods: (http ?? []).length > 0,
  paths: (http ?? []).some((h) => Object.values(h.paths).some((v) => (v ?? []).length > 0)),
  query: (http ?? []).some((h) => h.query !== "none" && (h.query?.keys ?? []).length > 0),
});

/** Every issue the enforcer's report raises against the policy's permit and ask rules. */
export function checkEnforceability(
  policy: EgressPolicy,
  report: EgressEnforcementReport,
  reach: ReachableModes = {},
): readonly EgressIssue[] {
  const issues: EgressIssue[] = [];
  const at = (code: EgressIssue["code"], rule: string, reason: string, mode?: EgressMode) =>
    issues.push(Object.freeze({ code, rule, ...(mode ? { mode } : {}), reason }));
  const rules = [
    ...policy.routes.map((r) => ({
      r,
      mode: "route" as const,
      target: originOf(r.upstream.origin),
    })),
    ...policy.destinations.map((d) => ({ r: d, mode: d.mode, target: d.match })),
  ].filter(({ r }) => r.verdict === "permit" || r.verdict === "ask");
  for (const { r, mode, target } of rules) {
    if (report.setter !== "broker-hop") {
      at(
        report.setter === "absent" ? "backend_dimension_missing" : "unenforceable_bound",
        r.id,
        report.setter === "absent"
          ? "no egress setter is present, so no rule can be held"
          : "an all-or-nothing outbound switch cannot hold a per-destination rule",
      );
      continue;
    }
    const reachable = (target && reach[`${target.host}:${target.port}`]) ?? [mode];
    const m = report.modes[mode];
    const need = needs(r.http);
    if ("match" in r && r.match.protocol === "tcp") {
      at("unenforceable_bound", r.id, "raw TCP egress is refused at C0", mode);
    } else if (!reachable.includes(mode)) {
      at(
        "unenforceable_bound",
        r.id,
        `the placement reaches this destination only by ${reachable.join(" or ") || "no mode"}, not by the rule's ${mode} mode, so its bound cannot be held`,
        mode,
      );
    } else if (!m?.available) {
      at("backend_dimension_missing", r.id, `the enforcer has no ${mode} mode`, mode);
    } else {
      if (mode === "tunnel" && !m.serverNamePinned) {
        at(
          "unenforceable_bound",
          r.id,
          "the enforcer cannot pin a tunnel's TLS server name to its CONNECT host",
          mode,
        );
      }
      if ((need.methods && !m.methods) || (need.paths && !m.paths) || (need.query && !m.query)) {
        at(
          "unenforceable_bound",
          r.id,
          `the enforcer cannot hold this rule's HTTP rules in ${mode} mode`,
          mode,
        );
      }
      if (r.credential && !m.injection) {
        at(
          "unenforceable_bound",
          r.id,
          `the enforcer cannot inject a credential in ${mode} mode`,
          mode,
        );
      }
    }
  }
  return Object.freeze(issues);
}

/** An admitted policy with the digests admission records; a refusal carries every issue. */
export interface EgressAdmission {
  readonly policy: EgressPolicy;
  readonly policyDigest: Digest;
  readonly reportDigest: Digest;
}
export interface EgressAdmissionRefusal {
  readonly refusal: Refusal;
  readonly issues: readonly EgressIssue[];
}

/** Admits a policy against the bound enforcer: the policy data rules first, then every enforceability issue, each refusing. */
export function admitEgress(
  policy: EgressPolicy,
  report: EgressEnforcementReport,
  reach: ReachableModes = {},
): Result<EgressAdmission, EgressAdmissionRefusal> {
  const checked = checkPolicy(policy);
  if (!checked.ok) {
    return err({ refusal: checked.error, issues: [] });
  }
  const issues = checkEnforceability(checked.value, report, reach);
  if (issues.length > 0) {
    return err({
      refusal: refuse(
        "enforcement_unavailable",
        `the bound egress enforcer cannot hold ${issues.length} rule(s); see the issues`,
        ["egress"],
      ),
      issues,
    });
  }
  return ok(
    Object.freeze({
      policy: checked.value,
      policyDigest: unwrap(digest(checked.value), "egress"),
      reportDigest: unwrap(digest(report), "egress"),
    }),
  );
}
