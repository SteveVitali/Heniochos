#!/usr/bin/env node
// The admission entry point (SD-011; REQ-PLAT-208, REQ-PLAT-219; ADR-079, ADR-081). Dependency-free:
// its import closure is `node:` built-ins and tooling files only, so `gate` runs from a bare
// checkout before any dependency executes and before a release.
// - `gate`: the independent frozen-lock evaluation. It resolves the closure of the lock as committed,
//   takes the latest committed evidence bundle for exactly that closure, and evaluates it under the
//   committed distribution policy, whose digest must equal TRUSTED_POLICY_DIGEST. It exits 0 only on
//   admit; no matching evidence fails closed, whatever the package manager would install.
// - `resolve [--write]`: the closure's digest, and with --write its audit record.
// - `collect [--write]`: live bounded registry reads (LV-11 on the operator's runner only), with T15's
//   supply readings, then the bundle and its admission (and any newly fixed provenance expectations),
//   written to the audit store with --write.
// - `release`: T15's release gate (REQ-PLAT-220) over the latest committed bundle at the clock's instant;
//   exit 0 only on `release-admitted`.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { REPO_ROOT, finding, formatFinding, readJson } from "../lib/common.mjs";
import { jsonDigest } from "../lib/canonical.mjs";
import { readAuditStore, writeAudit } from "./audit.mjs";
import { LOCKFILE, buildClosure, checkClosure, expectedArtifacts, readInputs } from "./closure.mjs";
import { bundleOf, collectReadings, collectSupply } from "./collectors.mjs";
import { admitDistribution, releaseGate } from "./evaluate.mjs";
import { IDS } from "./schemas.mjs";

export const POLICY_FILE = "tooling/admission/policy/distribution.json";
/** The trusted distribution policy digest, pinned here apart from the policy file (L3 §5.2: a package cannot select its own policy). */
export const TRUSTED_POLICY_DIGEST =
  "sha256:5aaacde1e4be66ebc18a30306a7fdedc7179e5a4a4e4b8fd83bc5837ee2f7985";
const COLLECTOR_CODES = new Set(["registry-unavailable", "collector-over-bound"]);

/** An admission's non-pass artifacts and any refusal, as location-only findings at their lock entries. */
export function admissionFindings(inputs, result) {
  if (!result.ok) {
    return [
      finding(
        "REQ-PLAT-218",
        result.error.code.replace("supply-chain/", "admission."),
        POLICY_FILE,
      ),
    ];
  }
  const where = expectedArtifacts(inputs);
  const out = result.value.admission.artifacts
    .filter((r) => r.result !== "pass")
    .map((r) =>
      finding(
        COLLECTOR_CODES.has(r.code) ? "REQ-PLAT-219" : "REQ-PLAT-207",
        `release-age.${r.code}`,
        ...(where.get(r.artifact) ?? [LOCKFILE, null]),
      ),
    );
  if (result.value.admission.decision !== "admit" && !out.length) {
    out.push(finding("REQ-PLAT-208", `admission.${result.value.admission.decision}`, LOCKFILE));
  }
  return out;
}

const REVIEW_IDS = [IDS.floorReview, IDS.provenanceAbsence, IDS.reconsent, IDS.vulnerabilityReview];
/** The provenance expectations in force: the store's expectations record that no other supersedes (null before the first). */
export const expectationsInForce = (records) => {
  const all = records.filter((r) => r.schema === IDS.expectations);
  return (
    all
      .filter((e) => !all.some((x) => x.supersedes === jsonDigest(e)))
      .sort((x, y) => (jsonDigest(x) < jsonDigest(y) ? -1 : 1))
      .at(-1) ?? null
  );
};

/** The committed evidence for the frozen lock: the latest bundle for exactly its closure (or null), and the reviews and expectations it may cite. */
export function committedEvidence(root) {
  const inputs = readInputs(root);
  const closure = buildClosure(inputs);
  const store = readAuditStore(root);
  const records = store.records.map((r) => r.record);
  const closureDigest = jsonDigest(closure);
  const bundle =
    records
      .filter((r) => r.schema === IDS.bundle && jsonDigest(r.closure) === closureDigest)
      .sort((x, y) => Date.parse(x.evaluatedAt) - Date.parse(y.evaluatedAt))
      .at(-1) ?? null;
  const opts = {
    trustedPolicyDigest: TRUSTED_POLICY_DIGEST,
    reviews: records.filter((r) => REVIEW_IDS.includes(r.schema)),
    expectations:
      records.find(
        (r) => r.schema === IDS.expectations && jsonDigest(r) === bundle?.expectationsDigest,
      ) ?? null,
  };
  return {
    inputs,
    closure,
    bundle,
    opts,
    policy: readJson(join(root, POLICY_FILE)),
    findings: [...checkClosure(inputs, closure), ...store.findings],
  };
}

/** The frozen-lock gate over `root`: { closure, bundle, result, findings }, with `bundle` null when no evidence matches the closure. */
export function frozenLockGate(root) {
  const { inputs, closure, bundle, opts, policy, findings } = committedEvidence(root);
  if (!bundle) {
    return { inputs, closure, bundle, result: null, findings };
  }
  const result = admitDistribution(bundle, policy, opts);
  return {
    inputs,
    closure,
    bundle,
    result,
    findings: [...findings, ...admissionFindings(inputs, result)],
  };
}

/** T15's release gate over the committed evidence at instant `at` (REQ-PLAT-220): null without a bundle for this closure. */
export function committedRelease(root, at) {
  const { closure, bundle, opts, policy } = committedEvidence(root);
  return bundle ? { closure, bundle, gate: releaseGate(bundle, policy, { ...opts, at }) } : null;
}

/** Live: bounded reads for the closure (T14's and T15's), then the bundle at the collection's end instant and its admission with the supply layer. */
export async function collectAndAdmit(
  root,
  { fetchImpl = globalThis.fetch, now = () => new Date() } = {},
) {
  const inputs = readInputs(root);
  const closure = buildClosure(inputs);
  const policy = readJson(join(root, POLICY_FILE));
  const documents = new Map();
  const readings = await collectReadings(closure, {
    fetchImpl,
    now,
    toolchain: inputs.toolchain,
    onDocument: (name, doc) => documents.set(name, doc),
  });
  if (!readings.ok) {
    return {
      inputs,
      closure,
      bundle: null,
      result: readings,
      findings: [
        finding(
          "REQ-PLAT-219",
          readings.error.code.replace("supply-chain/", "collector."),
          LOCKFILE,
        ),
      ],
    };
  }
  const supply = await collectSupply(closure, policy, { documents, fetchImpl, now });
  const records = readAuditStore(root).records.map((r) => r.record);
  const expectations = expectationsInForce(records);
  const reviews = records.filter((r) => REVIEW_IDS.includes(r.schema));
  const bundle = bundleOf({
    closure,
    readings: [...readings.value, ...supply],
    policyDigest: TRUSTED_POLICY_DIGEST,
    evaluatedAt: now().toISOString(),
    expectationsDigest: expectations ? jsonDigest(expectations) : null,
    reviews: reviews.map(jsonDigest),
  });
  const opts = { trustedPolicyDigest: TRUSTED_POLICY_DIGEST, reviews, expectations, supply: true };
  const result = admitDistribution(bundle, policy, opts);
  return {
    inputs,
    closure,
    bundle,
    policy,
    opts,
    result,
    findings: [...checkClosure(inputs, closure), ...admissionFindings(inputs, result)],
  };
}

async function main([command, ...flags]) {
  const write = flags.includes("--write");
  const rootFlag = flags.indexOf("--root");
  const root = rootFlag >= 0 ? flags[rootFlag + 1] : REPO_ROOT;
  const record = (r) => {
    const w = writeAudit(root, r);
    console.log(
      w.ok ? `${w.value.written ? "wrote" : "kept"} ${w.value.path}` : `refused ${w.error.code}`,
    );
    return w.ok;
  };
  if (command === "resolve") {
    const closure = buildClosure(readInputs(root));
    console.log(`closure ${jsonDigest(closure)} (${closure.artifacts.length} artifacts)`);
    return !write || record(closure) ? 0 : 1;
  }
  if (command === "gate" || command === "collect") {
    const g = command === "gate" ? frozenLockGate(root) : await collectAndAdmit(root);
    for (const f of g.findings) {
      console.log(formatFinding(f));
    }
    if (!g.bundle) {
      console.log(`${command}: refused (no evidence bundle for this closure; collect it first)`);
      return 1;
    }
    const decision = g.result.ok ? g.result.value.admission.decision : "refused";
    // Newly fixed provenance expectations are persisted only with an admission that admits them.
    const fixed = decision === "admit" ? g.result.value.supply?.expectations : null;
    if (
      write &&
      command === "collect" &&
      g.result.ok &&
      !(
        record(g.closure) &&
        record(g.bundle) &&
        record(g.result.value.admission) &&
        (!fixed || record(fixed))
      )
    ) {
      return 1;
    }
    console.log(
      `${command}: ${decision}; closure ${jsonDigest(g.closure)}; bundle ${jsonDigest(g.bundle)}${g.result.ok ? `; ${g.result.value.admission.newerInFloor.length} newer in-floor version(s) reported` : ""}`,
    );
    return decision === "admit" && !g.findings.length ? 0 : 1;
  }
  if (command === "release") {
    const r = committedRelease(root, new Date().toISOString());
    if (!r) {
      console.log(
        "release: release-blocked (no evidence bundle for this closure; collect it first)",
      );
      return 1;
    }
    console.log(
      `release: ${r.gate.outcome}${r.gate.cause ? ` (${r.gate.cause}${r.gate.code ? ` ${r.gate.code}` : ""})` : ""}; bundle ${jsonDigest(r.bundle)}`,
    );
    return r.gate.outcome === "release-admitted" ? 0 : 1;
  }
  console.log(
    "usage: admit.mjs gate | release | resolve [--write] | collect [--write] [--root <dir>]",
  );
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
