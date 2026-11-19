// The LV-11 checks of T15 (ADR-084 to ADR-088), registered in T1's registry (SD-002):
// - `plat-211.provenance` and `plat-212.signatures-feeds`: the supply layer of the admission. With
//   ADMISSION_LIVE=1 (the operator's runner only) it collects live through the bounded collectors;
//   otherwise it evaluates the committed bundle for this exact closure, and is not-run when there is
//   none, or when that bundle carries no supply readings. A build context never reaches the network;
// - `plat-220.release-outcome`: the release gate over the same evidence at the bundle's own instant,
//   which passes only on `release-admitted` (a committed bundle reproduces its decision; freshness
//   against the clock is the `admit.mjs release` command's, at the release);
// - `plat-213.install-execution`: SD-013 over the installed closure and the composed build's packed
//   artifacts: every package that needs a build or native step is refused with `trust/install_script`;
// - `plat-213.install-hooks`: no Heniochos manifest or packed artifact declares an install hook;
// - `plat-214.pm-isolation`: the package-manager configuration is isolated (hooks, configuration
//   dependencies, build caches).
// Each fails closed on a policy whose digest is not the trusted one.
import { join } from "node:path";
import { finding, readJson } from "../lib/common.mjs";
import { jsonDigest } from "../lib/canonical.mjs";
import {
  POLICY_FILE,
  TRUSTED_POLICY_DIGEST,
  collectAndAdmit,
  committedEvidence,
} from "./admit.mjs";
import { LOCKFILE, expectedArtifacts } from "./closure.mjs";
import { admitDistribution, releaseGate } from "./evaluate.mjs";
import {
  admitExtensionInstall,
  checkInstallHooks,
  checkPmIsolation,
  installSteps,
  installedPackages,
  decideInstallStep,
} from "./install.mjs";
import { IDS } from "./schemas.mjs";

/** The trusted policy's rules, or a finding when the committed policy is not the pinned one. */
export function trusted(root) {
  const policy = readJson(join(root, POLICY_FILE));
  return jsonDigest(policy) === TRUSTED_POLICY_DIGEST
    ? { policy }
    : { findings: [finding("REQ-PLAT-218", "admission.policy-untrusted", POLICY_FILE)] };
}

const live = new Map();
/** The supply-layer admission: live once per root and process with ADMISSION_LIVE=1, else over the committed bundle; null when nothing was collected. */
async function supplied(root) {
  let g;
  if (process.env.ADMISSION_LIVE === "1") {
    if (!live.has(root)) {
      live.set(root, collectAndAdmit(root));
    }
    g = { evidence: "live", ...(await live.get(root)) };
    if (!g.bundle) {
      return { evidence: "live", collectorFindings: g.findings };
    }
  } else {
    g = { evidence: "committed", ...committedEvidence(root) };
    if (!g.bundle || !g.bundle.evidence.some((r) => r.schema !== IDS.reading)) {
      return null;
    }
    g.result = admitDistribution(g.bundle, g.policy, { ...g.opts, supply: true });
  }
  return { ...g, gate: releaseGate(g.bundle, g.policy, { ...g.opts, at: g.bundle.evaluatedAt }) };
}

/** The supply layer's non-pass results of the given kinds, as location-only findings at their lock entries. */
const supplyCheck = (rule, kinds) => ({
  async run({ root }) {
    const t = trusted(root);
    if (t.findings) {
      return { findings: t.findings };
    }
    const s = await supplied(root);
    if (!s) {
      return { notRun: "evidence-not-collected" };
    }
    if (s.collectorFindings) {
      return { findings: s.collectorFindings, details: { evidence: s.evidence } };
    }
    if (!s.result.ok) {
      return {
        findings: [
          finding(rule, s.result.error.code.replace("supply-chain/", "admission."), POLICY_FILE),
        ],
        details: { evidence: s.evidence },
      };
    }
    const where = expectedArtifacts(s.inputs);
    const results = s.result.value.supply.results.filter((r) => kinds.includes(r.kind));
    return {
      findings: results
        .filter((r) => r.result !== "pass")
        .map((r) =>
          finding(rule, `${r.kind}.${r.code}`, ...(where.get(r.artifact) ?? [LOCKFILE, null])),
        ),
      details: {
        evidence: s.evidence,
        bundleDigest: jsonDigest(s.bundle),
        checked: results.length,
        decision: s.result.value.admission.decision,
      },
    };
  },
});

export const provenanceCheck = supplyCheck("REQ-PLAT-211", ["provenance"]);
export const signaturesFeedsCheck = supplyCheck("REQ-PLAT-212", [
  "signature",
  "malware",
  "vulnerability",
]);

export const releaseOutcomeCheck = {
  async run({ root }) {
    const t = trusted(root);
    if (t.findings) {
      return { findings: t.findings };
    }
    const s = await supplied(root);
    if (!s) {
      return { notRun: "evidence-not-collected" };
    }
    if (s.collectorFindings) {
      return { findings: s.collectorFindings, details: { evidence: s.evidence } };
    }
    const { outcome, cause } = s.gate;
    return {
      findings:
        outcome === "release-admitted"
          ? []
          : [finding("REQ-PLAT-220", `release.${cause}`, LOCKFILE)],
      details: { evidence: s.evidence, outcome, cause },
    };
  },
};

export const installExecutionCheck = {
  run({ root, artifacts = [] }) {
    const t = trusted(root);
    if (t.findings) {
      return { findings: t.findings };
    }
    const rules = t.policy.rules.install;
    const installed = installedPackages(root);
    if (!installed) {
      return { notRun: "closure-not-installed" };
    }
    // Every install step in the installed closure is refused with trust/install_script; none is run.
    const refused = installed.flatMap((p) =>
      installSteps(p.manifest, p.files, rules.installHooks).map((s) => ({
        path: p.path,
        refusal: decideInstallStep({ ...s, package: p.id }).error,
      })),
    );
    // The composed build's own packages, installed as an extension closure, are admitted: none needs a step.
    const file = new Map(artifacts.map((a) => [`npm:${a.name}@${a.version}`, a.file]));
    const own = admitExtensionInstall(
      {
        installer: {
          name: "pnpm",
          version: readJson(join(root, "package.json")).packageManager?.split("@")[1],
        },
        packages: artifacts.map((a) => ({
          id: `npm:${a.name}@${a.version}`,
          manifest: a.manifest,
          files: a.entries.map((e) => e.replace(/^package\//, "")),
        })),
      },
      rules,
    );
    return {
      findings: [
        ...refused.map((r) => finding("REQ-SEC-308", "install-step-refused", r.path)),
        ...(own.ok
          ? []
          : own.refusals
            ? own.refusals.map((r) =>
                finding("REQ-SEC-308", "packed-install-step", file.get(r.package)),
              )
            : [finding("REQ-SEC-308", "installer-not-conformant", "package.json")]),
      ],
      details: {
        installed: installed.length,
        refused: refused.map((r) => ({
          package: r.refusal.package,
          hook: r.refusal.hook,
          code: r.refusal.code,
          reason: r.refusal.reason,
        })),
        packed: artifacts.length,
      },
    };
  },
};

export const installHooksCheck = {
  run({ root, artifacts = [] }) {
    const t = trusted(root);
    return t.findings
      ? { findings: t.findings }
      : {
          findings: checkInstallHooks(root, artifacts, t.policy.rules.install),
          details: { packed: artifacts.length },
        };
  },
};

export const pmIsolationCheck = {
  run({ root }) {
    const t = trusted(root);
    return t.findings
      ? { findings: t.findings }
      : { findings: checkPmIsolation(root, t.policy.rules.install) };
  },
};
