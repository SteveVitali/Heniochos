// The release-group dependency rules, engineered (REQ-PLAT-215, REQ-PLAT-216; ADR-089), under the
// trusted policy's `rules.updates`: the weekly proposal cadence, the immediate re-review triggers,
// and rollback only to a retained, unrevoked artifact that passes the current policy from the same
// source. Pure policy decisions. They are reported `release-gate` and close at the first
// operator-approved release gate (REQ-ARCH-1502 (3)), never at round-1 exit.
const DAY = 86_400_000;
const same = (x = [], y = []) => JSON.stringify([...x].sort()) === JSON.stringify([...y].sort());
const major = (v) => Number(String(v).split(".")[0]);

/** REQ-PLAT-215: when the next update proposal is due, from the last one. */
export const nextProposalDue = (lastProposedAt, rules) =>
  new Date(Date.parse(lastProposedAt) + rules.proposalCadenceDays * DAY).toISOString();

/** Each trigger, as a predicate over the admitted version's facts and the proposed version's. */
export const TRIGGERS = {
  security: (f, t) =>
    [...(f.advisories ?? []), ...(t.advisories ?? [])].some((x) => !x.startsWith("MAL-")),
  malware: (f, t) =>
    [...(f.advisories ?? []), ...(t.advisories ?? [])].some((x) => x.startsWith("MAL-")),
  ownership: (f, t) => f.publisher !== t.publisher || !same(f.maintainers, t.maintainers),
  licence: (f, t) => f.licence !== t.licence,
  "native-payload": (f, t) =>
    (!f.native && !!t.native) ||
    (t.installSteps ?? []).some((s) => !(f.installSteps ?? []).includes(s)),
  "protocol-api": (f, t) =>
    major(f.version) !== major(t.version) || !same(f.protocols, t.protocols),
};

/**
 * REQ-PLAT-215: an update proposal from `from` to `to` ({ id, version, publisher, maintainers, licence,
 * native, installSteps, protocols, advisories }). A trigger makes re-review immediate; otherwise the
 * proposal waits for the weekly cadence. Automation proposes only: it never merges or grants an exception.
 */
export function planUpdate(from, to, rules) {
  const triggers = rules.reReviewTriggers.filter((k) => TRIGGERS[k]?.(from, to));
  return {
    from: from.id,
    to: to.id,
    triggers,
    review: triggers.length ? "immediate" : "weekly",
    merge: rules.automation.mayMerge === true ? "automatic" : "human",
    exceptions: rules.automation.mayGrantExceptions === true ? "automatic" : "none",
  };
}

/**
 * REQ-PLAT-216: the reasons a rollback to `target` ({ id, integrity, source }) is refused (empty when it
 * is permitted). The target must be retained with its evidence, unrevoked, from the current source, and
 * admitted (`admission`, a `dependency-admission@1`) under the current trusted policy, so an older or
 * weaker policy, a lowered floor among them, never admits it.
 */
export function checkRollback(
  { target, current, retained, revoked, admission },
  { trustedPolicyDigest },
) {
  const out = [];
  if (!retained.some((r) => r.id === target.id && r.integrity === target.integrity)) {
    out.push("rollback-not-retained");
  }
  if (revoked.includes(target.integrity)) {
    out.push("rollback-revoked");
  }
  if (target.source !== current.source) {
    out.push("rollback-source-changed");
  }
  if (admission?.policyDigest !== trustedPolicyDigest) {
    out.push("rollback-policy-not-current");
  } else if (
    admission.decision !== "admit" ||
    !admission.artifacts.some((r) => r.artifact === target.id && r.result === "pass")
  ) {
    out.push("rollback-policy-fail");
  }
  return out;
}
