// The LV-11 checks of T16 (ADR-090 to ADR-092), registered in T1's registry (SD-002). Each runs
// over the composed build's packed artifacts, extracted by `tar`, and fails closed on a policy whose
// digest is not the trusted one:
// - `arch-1110.licence-admission`: every packed artifact, and every installed artifact of the closure,
//   classified from its own licence files. A packed or runtime artifact that is not allowed, or any
//   denied artifact, fails. A build-only artifact held for a scoped human review that no committed
//   `licence-review@1` answers leaves the check not-run (`licence-review-pending`), listed by id;
// - `plat-203.notices`: each packed artifact carries its bound notices, verified after extraction;
// - `plat-204.copied-source`: the copied-source ledger is complete and current, and every product or
//   packed file with a third-party mark is one of its destinations;
// - `pos-100.incumbent-code`: no product or packed path, and no ledger upstream, in a non-OSI
//   incumbent location;
// - `pos-101.one-licence`: one licence per package manifest, none scoped to a directory;
// - `plat-600.project-licence`: the Apache-2.0 LICENSE, the NOTICE, each package's licence and copies,
//   and the published text surfaces.
import { dirname, join } from "node:path";
import { finding } from "../lib/common.mjs";
import { jsonDigest } from "../lib/canonical.mjs";
import { TRUSTED_POLICY_DIGEST } from "./admit.mjs";
import { readAuditStore } from "./audit.mjs";
import { buildClosure, readInputs } from "./closure.mjs";
import { installedPackages } from "./install.mjs";
import { classifyLicence, licenceSubject } from "./licence.mjs";
import {
  bindNotices,
  checkLedger,
  extractArtifact,
  readFiles,
  readLedger,
  untrackedCopies,
  verifyBinding,
} from "./notices.mjs";
import { checkIncumbentCode, checkOneLicence, checkProjectLicence } from "./project-licence.mjs";
import { IDS } from "./schemas.mjs";
import { trusted } from "./supply-checks.mjs";

const cache = new Map();
/** Each packed artifact with its extracted files, once per tarball and digest in a process. */
const extracted = (artifacts) =>
  artifacts.map((a) => {
    const key = `${a.path}\0${a.sha256}`;
    if (!cache.has(key)) {
      cache.set(key, { artifact: a, files: extractArtifact(a.path) });
    }
    return cache.get(key);
  });

/** The check body over the trusted rules, the extracted artifacts and the ledger. */
const licenceCheck = (body) => ({
  run(ctx) {
    const t = trusted(ctx.root);
    return t.findings
      ? { findings: t.findings }
      : body({
          ...ctx,
          rules: t.policy.rules.licence,
          packed: extracted(ctx.artifacts ?? []),
          ledger: readLedger(ctx.root),
        });
  },
});

const summary = (d) => ({
  verdict: d.verdict,
  code: d.code,
  expression: d.expression,
  reasons: d.reasons.map((r) => r.code),
});

export const licenceAdmissionCheck = licenceCheck(({ root, rules, packed }) => {
  const reviews = readAuditStore(root)
    .records.map((r) => r.record)
    .filter((r) => r.schema === IDS.licenceReview);
  const decide = (subject) =>
    classifyLicence(subject, rules, { policyDigest: TRUSTED_POLICY_DIGEST, reviews });
  const findings = [];
  const pending = [];
  const counts = { allow: 0, review: 0, deny: 0 };
  for (const { artifact: a, files } of packed) {
    const d = decide(
      licenceSubject(
        {
          identity: { name: a.name, version: a.version, digest: `sha256:${a.sha256}` },
          scope: "runtime",
          files,
          declaredExpression: a.manifest.license,
        },
        rules,
      ),
    );
    counts[d.verdict]++;
    if (d.verdict !== "allow") {
      findings.push(
        finding("REQ-ARCH-1110", `licence.${d.verdict}.${d.reasons[0]?.code ?? "none"}`, a.file),
      );
    }
  }
  const installed = installedPackages(root) ?? [];
  const closure = new Map(buildClosure(readInputs(root)).artifacts.map((x) => [x.id, x]));
  let classified = 0;
  for (const p of installed.filter((x) => closure.has(x.id))) {
    const c = closure.get(p.id);
    const scope = c.categories.includes("runtime") ? "runtime" : "build-only";
    const d = decide(
      licenceSubject(
        {
          identity: { name: p.manifest.name, version: p.manifest.version, digest: c.integrity },
          scope,
          files: readFiles(join(root, dirname(p.path))),
          declaredExpression: p.manifest.license ?? null,
        },
        rules,
      ),
    );
    classified++;
    counts[d.verdict]++;
    if (d.verdict === "deny" || (d.verdict === "review" && scope === "runtime")) {
      findings.push(
        finding(
          d.verdict === "deny" ? "REQ-PLAT-201" : "REQ-ARCH-1110",
          `licence.${d.verdict}.${d.reasons[0]?.code ?? "none"}`,
          p.path,
        ),
      );
    } else if (d.verdict === "review") {
      pending.push({ artifact: p.id, scope, ...summary(d) });
    }
  }
  const details = {
    packed: packed.length,
    closure: closure.size,
    classified,
    notInstalled: closure.size - classified,
    counts,
    pending,
  };
  return findings.length || !pending.length
    ? { findings, details }
    : { notRun: "licence-review-pending", details };
});

export const noticesCheck = licenceCheck(({ root, rules, packed, ledger }) => {
  const bindings = packed.map(({ artifact: a, files }) => ({
    a,
    files,
    binding: bindNotices(root, a, ledger, rules),
  }));
  return {
    findings: bindings.flatMap(({ a, files, binding }) =>
      verifyBinding(binding, files, a.file, ledger, rules),
    ),
    details: {
      bindings: bindings.map(({ a, binding }) => ({
        artifact: a.file,
        materials: binding.materials.length,
        digest: jsonDigest(binding),
      })),
    },
  };
});

export const copiedSourceCheck = licenceCheck(({ root, rules, packed, ledger }) => {
  const reviews = new Set(
    readAuditStore(root)
      .records.filter((r) => r.record.schema === IDS.licenceReview)
      .map((r) => r.digest),
  );
  return {
    findings: [
      ...checkLedger(root, ledger, rules, reviews),
      ...untrackedCopies(root, packed, ledger, rules),
    ],
    details: { entries: ledger?.entries?.length ?? 0 },
  };
});

export const incumbentCodeCheck = licenceCheck(({ root, rules, packed, ledger }) => ({
  findings: checkIncumbentCode(root, packed, ledger, rules),
}));
export const oneLicenceCheck = licenceCheck(({ root, packed, ledger }) => ({
  findings: checkOneLicence(root, packed, ledger),
}));
export const projectLicenceCheck = licenceCheck(({ root, rules, packed }) => ({
  findings: checkProjectLicence(root, packed, rules),
}));
