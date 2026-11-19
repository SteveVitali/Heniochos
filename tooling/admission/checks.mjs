// The LV-11 checks of dependency admission (T14; ADR-079 to ADR-083):
// - `plat-206.candidate-closure`: the closure of the committed lock is complete, exactly pinned and
//   digest-bound, and its resolver is the verified pnpm with an explicit 10080-minute floor;
// - `plat-207.release-age`: the frozen-lock gate. With ADMISSION_LIVE=1 (the operator's runner only)
//   it collects through the bounded collectors and admits that live bundle; otherwise it evaluates
//   the committed bundle for this exact closure, and is not-run when there is none. A build context
//   never sets ADMISSION_LIVE, so its LV-11 run never reaches the network;
// - `plat-233.audit-store`: every audit file is content-addressed, canonical, unrewritten, of a
//   registered type with no confidential attachment, and valid against its schema by T2's engine;
// - `plat-218.evaluator-placement`: the admission tooling stays outside the product graph and the
//   census (OQ-06 A; ADR-002), and no product package imports build tooling.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { SCOPE, finding, isInside, rel, walk } from "../lib/common.mjs";
import { jsonDigest } from "../lib/canonical.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { CODE_FILE, scanSource } from "../scan/imports.mjs";
import { readGraph } from "../scan/rules.mjs";
import { collectAndAdmit, frozenLockGate } from "./admit.mjs";
import { AUDIT_DIR, readAuditStore } from "./audit.mjs";
import { buildClosure, checkClosure, readInputs } from "./closure.mjs";
import { CATEGORIES, SCHEMAS } from "./schemas.mjs";

const summary = (g) =>
  g.result?.ok
    ? {
        closureDigest: jsonDigest(g.closure),
        bundleDigest: jsonDigest(g.bundle),
        decision: g.result.value.admission.decision,
        admissionDigest: jsonDigest(g.result.value.admission),
        newerInFloor: g.result.value.admission.newerInFloor,
      }
    : { closureDigest: jsonDigest(g.closure), refused: g.result?.error?.code ?? null };

export const closureCheck = {
  run({ root }) {
    const inputs = readInputs(root);
    const closure = buildClosure(inputs);
    const categories = Object.fromEntries(
      CATEGORIES.map((c) => [c, closure.artifacts.filter((a) => a.categories.includes(c)).length]),
    );
    return {
      findings: checkClosure(inputs, closure),
      details: {
        closureDigest: jsonDigest(closure),
        lockDigest: closure.lockDigest,
        artifacts: closure.artifacts.length,
        categories,
        resolver: closure.resolver,
      },
    };
  },
};

export const releaseAgeCheck = {
  async run({ root }) {
    if (process.env.ADMISSION_LIVE === "1") {
      const g = await collectAndAdmit(root);
      return { findings: g.findings, details: { evidence: "live", ...summary(g) } };
    }
    const g = frozenLockGate(root);
    return g.bundle
      ? { findings: g.findings, details: { evidence: "committed", ...summary(g) } }
      : { notRun: "evidence-not-collected", details: { closureDigest: jsonDigest(g.closure) } };
  },
};

export const auditStoreCheck = {
  async run({ root }) {
    const { records, findings } = readAuditStore(root);
    if (!records.length && !findings.length) {
      return { notRun: "no-audit-records" };
    }
    const { validator } = await import(
      pathToFileURL(join(root, "packages", "contracts", "dist", "index.js")).href
    );
    const validators = new Map(Object.entries(SCHEMAS).map(([id, s]) => [id, validator(s)]));
    for (const r of records) {
      if (!validators.get(r.record.schema)(r.record).ok) {
        findings.push(finding("REQ-PLAT-233", "audit-record-invalid", r.path));
      }
    }
    return { findings, details: { records: records.length, store: AUDIT_DIR } };
  },
};

/** OQ-06 A: the admission tooling is no package or workspace member (so no graph or census row), and no product file imports build tooling. */
export function checkPlacement(root) {
  const tooling = join(root, "tooling");
  const rows = new Set(readGraph(root).map((r) => `${SCOPE}/${r.package}`));
  const out = [];
  for (const m of listMembers(root)) {
    if (isInside(join(tooling, "admission"), m.dir)) {
      out.push(
        finding(
          "REQ-PLAT-218",
          "evaluator-is-workspace-member",
          rel(root, join(m.dir, "package.json")),
        ),
      );
    }
    if (!rows.has(m.name)) {
      continue;
    }
    for (const file of walk(m.dir).filter((f) => CODE_FILE.test(f))) {
      for (const imp of scanSource(readFileSync(file, "utf8"), file).imports) {
        const s = imp.specifier ?? "";
        const target = s.startsWith("file:")
          ? new URL(s).pathname
          : /^(\.|\/)/.test(s)
            ? resolve(dirname(file), s)
            : null;
        if (
          (target && isInside(tooling, target)) ||
          s === "heniochos-workspace" ||
          s.startsWith("heniochos-workspace/")
        ) {
          out.push(
            finding(
              "REQ-PLAT-218",
              "product-imports-build-tooling",
              rel(root, file),
              imp.line,
              imp.column,
            ),
          );
        }
      }
    }
  }
  // A package manifest would make it a workspace member, packed and censused: it stays plain modules.
  if (existsSync(join(tooling, "admission", "package.json"))) {
    out.push(finding("REQ-PLAT-218", "evaluator-is-package", "tooling/admission/package.json"));
  }
  return out;
}

export const placementCheck = { run: ({ root }) => ({ findings: checkPlacement(root) }) };
