/**
 * The enforceability check (REQ-SEC-216, REQ-POS-518, REQ-SEC-240, REQ-SEC-438; SD-113; S3 §4.8, F5,
 * F17; ADR-187). It runs at admission and on every grant-set change, over the compiled version, the
 * bound backend's capability record and its probe reports, and the injected egress half. Its issues
 * are REQ-SEC-216's four codes, judged per dimension, and any issue refuses:
 * - `backend_dimension_missing`: no backend is bound (a removed `sandbox-exec`, a platform with no
 *   helper), or a placement's probe report is not for its backend, record and profile, or does not
 *   report a dimension the profile uses `enforced`; or a placement has egress rules and no egress
 *   enforcer is bound; or the egress enforcer lacks a mode a rule needs.
 * - `unenforceable_bound`: a grant's own bound its enforcement point cannot hold: `exec` with no
 *   network on a backend with no network isolation; a network grant with no broker hop; a path rule
 *   granted alongside `exec`, which reaches every path the sandbox lets it, on a backend that cannot
 *   confine to roots (REQ-POS-518); the compile's own and the egress enforcer's.
 * - `unenforceable_forbid`: a read or write deny `exec` could reach on a backend that cannot deny
 *   below a granted root or protect a path inside a writable one; a REQ-SEC-438 target the probe does
 *   not report unreachable; a profile missing a custody denial.
 * - `widening_layer`: the layer refused whole at admission (T30), and on a change a held grant that
 *   no admitted grant contains.
 * C0 builds neither fallback REQ-SEC-240 orders (a remote backend at C1, a local VM at C2), and the
 * per-call `human-interactive` weakening needs the presence verifier C0 does not have.
 */
import { digest } from "@heniochos/contracts";
import type {
  CapabilityKind,
  EgressPolicy,
  ProtectedRoot,
  SandboxProfile,
} from "@heniochos/contracts/authority";
import {
  PROBE_DIMENSIONS,
  type ProbeDimension,
  type ProbeReport,
  type SandboxCapabilities,
} from "@heniochos/contracts/compute";
import type { CompiledAuthority } from "./compile.js";
import { custodyDenials, unprovenTargets } from "./custody.js";
import type { Grant, GrantSetView } from "./grants.js";
import { contains } from "./scopes.js";

export const ENFORCEABILITY_CODES = [
  "unenforceable_forbid",
  "unenforceable_bound",
  "backend_dimension_missing",
  "widening_layer",
] as const;
export type EnforceabilityIssueCode = (typeof ENFORCEABILITY_CODES)[number];
/** One issue: its code, the rule or grant it names, the placement and dimension where it applies, and the competing grant that reaches the resource on another path. */
export interface EnforceabilityIssue {
  readonly code: EnforceabilityIssueCode;
  readonly rule: string;
  readonly placement?: string;
  readonly dimension?: string;
  readonly competing?: { readonly kind: CapabilityKind; readonly grant: string };
  readonly reason: string;
}
/** The issues the egress half raises for one placement's policy, as the egress enforcer states them. */
export interface EgressIssueInput {
  readonly code: "unenforceable_bound" | "backend_dimension_missing";
  readonly rule: string;
  readonly reason: string;
}
export type EgressCheck = (policy: EgressPolicy) => readonly EgressIssueInput[];
/** The sandbox backend admission binds: its capability record and its probe, run under each compiled profile. A `SandboxProvider` is one. */
export interface EnforcementBackend {
  readonly capabilities: SandboxCapabilities;
  probe(profile: SandboxProfile): Promise<ProbeReport>;
}
export interface Enforcement {
  readonly backend?: {
    readonly capabilities: SandboxCapabilities;
    readonly reports: Readonly<Record<string, ProbeReport>>;
  };
  readonly roots: readonly ProtectedRoot[];
  readonly approvedSockets: readonly string[];
  readonly egress?: EgressCheck;
  /** The grants admitted at admission; on a change, a held grant none of them contains widens. */
  readonly ceiling?: readonly Grant[];
}

const digestOf = (v: unknown): string | null => {
  const d = digest(v);
  return d.ok ? d.value : null;
};
const capOf = (g: Grant) => ({ kind: g.kind, scope: g.scope }) as Parameters<typeof contains>[0];
const reached = (g: Grant) => ({ kind: g.kind, grant: g.id.id });

/** Every issue of one compiled version against its backend, its egress enforcer and its admitted ceiling. */
export function checkEnforceability(
  compiled: CompiledAuthority,
  view: GrantSetView,
  e: Enforcement,
): readonly EnforceabilityIssue[] {
  const issues: EnforceabilityIssue[] = compiled.issues.map((i) => ({ ...i }));
  const at = (i: EnforceabilityIssue) => void issues.push(i);
  const grants = view.grants();
  const execs = grants.filter((g) => g.kind === "exec");
  const record = e.backend?.capabilities;
  for (const c of compiled.placements) {
    const report = e.backend?.reports[c.placement];
    const fitting =
      record !== undefined &&
      report?.backend === record.backend.id &&
      report.capabilities === digestOf(record) &&
      report.profile === digestOf(c.profile);
    for (const d of PROBE_DIMENSIONS) {
      const p = fitting ? report.dimensions[d] : undefined;
      if (
        fitting &&
        report.level !== "none" &&
        record.isolation !== "none" &&
        p?.state === "enforced"
      ) {
        continue;
      }
      let why: string;
      if (!record) {
        why = "no sandbox backend is bound, so no profile can be enforced";
      } else if (!fitting) {
        why = "the probe report is not for this backend, record and profile";
      } else if (record.isolation === "none") {
        why = "an unconfined executor is never a sandbox";
      } else {
        why = `the probe reports ${d} ${p?.state ?? "unknown"}${p && p.state !== "enforced" ? ` (${p.prerequisite})` : ""}`;
      }
      at({
        code: "backend_dimension_missing",
        rule: "backend",
        placement: c.placement,
        dimension: d,
        reason: why,
      });
    }
    for (const t of unprovenTargets(fitting ? report : undefined)) {
      at({
        code: "unenforceable_forbid",
        rule: `custody/${t}`,
        placement: c.placement,
        dimension: t,
        reason: "the probe does not assert this REQ-SEC-438 target unreachable",
      });
    }
    for (const r of custodyDenials(c.profile, e.roots, e.approvedSockets)) {
      at({
        code: "unenforceable_forbid",
        rule: `custody/${(r.path ?? []).join("/")}`,
        placement: c.placement,
        reason: r.reason,
      });
    }
    if (
      [...c.egress.destinations, ...c.egress.routes].some(
        (r) => r.verdict === "permit" || r.verdict === "ask",
      )
    ) {
      if (!e.egress) {
        at({
          code: "backend_dimension_missing",
          rule: "egress",
          placement: c.placement,
          dimension: "net" satisfies ProbeDimension,
          reason: "the placement has egress rules and no egress enforcer is bound",
        });
      } else {
        for (const i of e.egress(c.egress)) {
          at({
            code: i.code,
            rule: i.rule,
            placement: c.placement,
            dimension: "net",
            reason: i.reason,
          });
        }
      }
    }
  }
  if (record && compiled.placements.length > 0) {
    const en = record.enforcement;
    for (const g of execs) {
      if ((g.scope as { network?: string }).network === "none" && !en.net.denyAll) {
        at({
          code: "unenforceable_bound",
          rule: g.id.id,
          dimension: "net",
          reason: "a command without network needs a backend that denies all network",
        });
      }
    }
    for (const g of grants.filter((x) => x.kind === "net.fetch" || x.kind === "net.connect")) {
      if (en.net.brokerHop === "none") {
        at({
          code: "unenforceable_bound",
          rule: g.id.id,
          dimension: "net",
          reason:
            "a network grant needs a broker hop, and this backend's network is all-or-nothing",
        });
      }
    }
    const competing = execs[0];
    if (competing) {
      for (const g of grants.filter((x) => x.kind === "fs.read" || x.kind === "fs.write")) {
        const confined = g.kind === "fs.read" ? en.fsRead.roots : en.fsWrite.roots;
        if (!confined) {
          at({
            code: "unenforceable_bound",
            rule: g.id.id,
            dimension: g.kind === "fs.read" ? "fsRead" : "fsWrite",
            competing: reached(competing),
            reason:
              "a path rule granted beside a command the backend cannot confine to roots is not held on that path",
          });
        }
      }
      const deniesBelow = en.fsRead.denyBelowRoot;
      const reads = [
        ...view
          .forbids()
          .filter((f) => f.kind === "fs.read")
          .map((f) => f.id),
        ...e.roots.map((r) => `root/${r.purpose}`),
      ];
      if (!deniesBelow) {
        for (const id of reads) {
          at({
            code: "unenforceable_forbid",
            rule: id,
            dimension: "fsRead",
            competing: reached(competing),
            reason:
              "a command could read this path, and the backend cannot deny below a granted root",
          });
        }
      }
      const writes = [
        ...view
          .forbids()
          .filter((f) => f.kind === "fs.write" || f.id === "floor/protected-paths")
          .map((f) => f.id),
      ];
      if (!en.fsWrite.protectedPaths) {
        for (const id of writes) {
          at({
            code: "unenforceable_forbid",
            rule: id,
            dimension: "fsWrite",
            competing: reached(competing),
            reason:
              "a command could write this path, and the backend cannot protect a path inside a writable root",
          });
        }
      }
    }
  }
  if (e.ceiling) {
    for (const g of grants) {
      if (!e.ceiling.some((c) => contains(capOf(c), capOf(g)))) {
        at({
          code: "widening_layer",
          rule: g.id.id,
          reason: "the version holds a grant no admitted grant contains",
        });
      }
    }
  }
  return Object.freeze(issues.map((i) => Object.freeze(i)));
}

/** The K1 reason an issue refuses with (S3 §4.8's table): a policy that cannot be held is invalid; a backend that cannot hold it is unavailable. */
export const causeOf = (
  code: EnforceabilityIssueCode,
): "definition_invalid" | "enforcement_unavailable" =>
  code === "unenforceable_forbid" || code === "widening_layer"
    ? "definition_invalid"
    : "enforcement_unavailable";
