/**
 * Placement by trust (SD-051; ADR-108; REQ-KRN-216, REQ-SEC-301, REQ-SEC-329, REQ-KRN-217; K7 §4.4,
 * S6 §3.4 rule 2). A placement is checked against current trust facts at resolve time and again on
 * resume, and it is refused, never moved:
 * - first-party code (its digest listed by an installed release) and the host's own code may run in
 *   process;
 * - every other placement of a third-party or promoted package needs an active admission whose
 *   installed digest equals the code's and whose store scope is the run's, and `in-process` further
 *   needs the admission's `tcb` statement; on resume a superseded admission still serves;
 * - a model-authored component is never placed in process and never takes effect in the run that
 *   authored it;
 * - C0 has no component host and no hosted participant, so a placement needing one is refused.
 * There is no compartment or other language-level placement class: `contracts`' four classes are
 * the only ones, and no `vm` realm, proxy or compartment counts as a sandbox.
 */
import type { Digest, Issue, RunRef } from "@heniochos/contracts";
import type { AdmittedSubject } from "@heniochos/contracts/authority";
import type { ComponentPlacement } from "@heniochos/contracts/compose";
import { type ComposeIssueCode, type Path, issue } from "./issues.js";
import type { ComponentOrigin, ResolveContext } from "./source.js";

/** The placements C0 carries out: in the run's process, and a sandboxed command per call (K7 §4.12). */
export const C0_PLACEMENTS = [
  "in-process",
  "sandboxed-exec",
] as const satisfies readonly ComponentPlacement[];

type Scope = RunRef["scope"];
const sameScope = (a: Scope, b: Scope): boolean =>
  a.deployment === b.deployment &&
  a.tenant === b.tenant &&
  a.store === b.store &&
  a.storeEpoch === b.storeEpoch;
const sameRun = (a: RunRef, b: RunRef): boolean => sameScope(a.scope, b.scope) && a.run === b.run;

/** One placement to check: the component's kind, code digest, placement, origin and where it is in the plan. */
export interface PlacementCheck {
  readonly kind: string;
  readonly implDigest?: Digest;
  readonly placement: ComponentPlacement;
  readonly origin?: ComponentOrigin;
  readonly path: Path;
}

type Verdict =
  | { readonly admission: AdmittedSubject["admission"] }
  | { readonly code: ComposeIssueCode; readonly at: string; readonly message: string };
const refuse = (code: ComposeIssueCode, at: string, message: string): Verdict => ({
  code,
  at,
  message,
});

/** The admission check of a third-party or promoted package (REQ-SEC-301), in S6's order. */
function admit(a: AdmittedSubject | undefined, c: PlacementCheck, ctx: ResolveContext): Verdict {
  if (a === undefined) {
    return refuse(
      "trust/not_admitted",
      "placement",
      "a third-party or promoted package is placed only under an active admission",
    );
  }
  if (a.state === "revoked" || a.state === "quarantined") {
    return refuse("trust/revoked", "placement", "the admission is revoked or quarantined");
  }
  if (!(a.state === "admitted" || (a.state === "superseded" && ctx.resume === true))) {
    return refuse(
      "trust/not_admitted",
      "placement",
      "the admission is not active; a superseded one serves only a resume",
    );
  }
  if (a.subject.kind !== "executable") {
    return refuse("trust/not_admitted", "placement", "a remote-service admission admits no code");
  }
  if (c.implDigest === undefined || a.subject.installedTree !== c.implDigest) {
    return refuse(
      "trust/digest_mismatch",
      "implDigest",
      "the installed digest differs from the admitted one",
    );
  }
  if (!sameScope(a.scope, ctx.run.scope)) {
    return refuse("trust/scope", "placement", "the admission's scope does not cover the run");
  }
  if (c.placement === "in-process" && a.tcb === undefined) {
    return refuse(
      "trust/not_admitted",
      "placement",
      "an in-process placement needs an admission carrying the tcb statement",
    );
  }
  return { admission: a.admission };
}

/** The issues refusing one placement in `ctx`, and the admission it relied on when it needed one. */
export function checkPlacement(
  c: PlacementCheck,
  ctx: ResolveContext,
): { readonly issues: Issue[]; readonly admission?: AdmittedSubject["admission"] } {
  const issues: Issue[] = [];
  if (c.origin?.kind === "model-authored") {
    if (c.placement === "in-process") {
      issues.push(
        issue(
          "model_authored_in_process",
          [...c.path, "placement"],
          "a model-authored component is never placed in process",
        ),
      );
    }
    if (sameRun(c.origin.run, ctx.run)) {
      issues.push(
        issue(
          "model_authored_same_run",
          [...c.path, "origin"],
          "a model-authored component never takes effect in the run that authored it",
        ),
      );
    }
  }
  if (!(C0_PLACEMENTS as readonly string[]).includes(c.placement)) {
    issues.push(
      issue(
        "placement_unavailable",
        [...c.path, "placement"],
        "C0 has no component host or hosted participant; the placement is refused, never moved",
      ),
    );
  }
  const firstParty = c.implDigest !== undefined && (ctx.firstParty ?? []).includes(c.implDigest);
  if (firstParty || c.origin?.kind === "application") {
    return { issues };
  }
  const admissions = ctx.admissions ?? {};
  const v = admit(
    Object.hasOwn(admissions, c.kind) ? admissions[c.kind as keyof typeof admissions] : undefined,
    c,
    ctx,
  );
  if ("code" in v) {
    return { issues: [...issues, issue(v.code, [...c.path, v.at], v.message)] };
  }
  return { issues, admission: v.admission };
}
