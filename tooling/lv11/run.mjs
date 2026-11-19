#!/usr/bin/env node
// The one LV-11 entry point (SD-002). It composes the build (or takes a composed build's packed
// artifacts with --artifacts), runs every registered check, and writes one check-result record
// bound to that build: its artifact digests and the store ids of the composed run (--store-id).
// `sourceSha` is reserved for LV-12 and stays null here. Findings are location-only (SD-173).
// A check whose subject has not landed returns `{ notRun: <reason code> }` and is recorded
// `not-run` with that reason: never a pass, and counted apart (REQ-PLAT-411; ADR-044). `--api-base`
// names the git ref the semver gate compares against (default HEAD). Exit 0 only when no check
// fails or errors; every not-run check is listed with its reason.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { REPO_ROOT, run, sha256 } from "../lib/common.mjs";
import { packAll, readArtifacts } from "../pack/harness.mjs";

const RULE = /^(REQ-[A-Z]+-\d+|SD-\d+)$/;
const CODE = /^[a-z0-9][a-z0-9.-]*$/;
const empty = (rule, code) => ({ rule, code, path: null, line: null, column: null });
/** An error by type and throw site only; its message may quote what a check matched (SD-173). */
const where = (e) =>
  `${e?.name ?? "Error"} at ${
    e?.stack
      ?.split("\n")
      .find((l) => l.includes("file://"))
      ?.trim() ?? "an unknown location"
  }`;

/** A finding reduced to its location: rule, code, path, line, column, and no other field. */
export function locationOnly(f) {
  if (
    !f ||
    !RULE.test(f.rule) ||
    !CODE.test(f.code) ||
    (f.path != null && typeof f.path !== "string")
  ) {
    return empty("SD-173", "malformed-finding");
  }
  const pos = (n) => (Number.isInteger(n) && n > 0 ? n : null);
  return {
    rule: f.rule,
    code: f.code,
    path: f.path ?? null,
    line: pos(f.line),
    column: pos(f.column),
  };
}

function compose(root) {
  const dir = join(root, "out", "lv11", "artifacts");
  rmSync(dir, { recursive: true, force: true });
  if (
    run(process.execPath, [join(root, "tooling", "bin", "turbo.mjs"), "run", "build"], {
      cwd: root,
      stdio: ["ignore", "ignore", "inherit"],
    }).status !== 0
  ) {
    throw new Error("build failed");
  }
  return packAll(root, dir);
}

export async function runLv11({
  root = REPO_ROOT,
  registry,
  artifactsDir,
  storeIds = [],
  now = new Date(),
  apiBase = "HEAD",
} = {}) {
  const startedAt = new Date().toISOString();
  const registryUrl = pathToFileURL(
    resolve(registry ?? join(root, "tooling", "lv11", "registry.mjs")),
  );
  const checks = [];
  let artifacts = [];
  try {
    artifacts = artifactsDir ? readArtifacts(artifactsDir) : compose(root);
  } catch (e) {
    console.error(`lv11.compose: ${where(e)}`);
    checks.push({
      id: "lv11.compose",
      requirements: [],
      status: "error",
      findings: [empty("SD-002", "compose-failed")],
    });
  }
  for (const entry of (await import(registryUrl.href)).default) {
    const result = { id: entry.id, requirements: entry.requirements ?? [] };
    try {
      const mod = await import(new URL(entry.module, registryUrl).href);
      const {
        findings = [],
        details,
        notRun,
      } = await mod[entry.export ?? "check"].run({ root, now, artifacts, storeIds, apiBase });
      if (notRun !== undefined && (!CODE.test(notRun) || findings.length)) {
        throw new Error("a not-run result needs a reason code and no findings");
      }
      if (notRun !== undefined) {
        Object.assign(
          result,
          { status: "not-run", reason: notRun, findings: [] },
          details ? { details } : {},
        );
      } else {
        Object.assign(
          result,
          { status: findings.length ? "fail" : "pass", findings: findings.map(locationOnly) },
          details ? { details } : {},
        );
      }
    } catch (e) {
      console.error(`${entry.id}: ${where(e)}`);
      Object.assign(result, { status: "error", findings: [empty("SD-002", "check-error")] });
    }
    checks.push(result);
  }
  const count = (s) => checks.filter((c) => c.status === s).length;
  return {
    record: "lv11.check-result",
    schemaVersion: 1,
    startedAt,
    finishedAt: new Date().toISOString(),
    build: {
      artifactsFrom: artifactsDir ? "supplied" : "composed",
      artifacts: artifacts.map(({ file, name, version, sha256: digest }) => ({
        file,
        name,
        version,
        sha256: digest,
      })),
      artifactSetSha256: sha256(artifacts.map((a) => `${a.sha256}  ${a.file}\n`).join("")),
      storeIds,
      sourceSha: null,
    },
    checks,
    summary: {
      total: checks.length,
      pass: count("pass"),
      fail: count("fail"),
      error: count("error"),
      notRun: count("not-run"),
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({
    options: {
      registry: { type: "string" },
      out: { type: "string" },
      artifacts: { type: "string" },
      root: { type: "string" },
      "store-id": { type: "string", multiple: true },
      "api-base": { type: "string" },
    },
  });
  const record = await runLv11({
    root: values.root ? resolve(values.root) : REPO_ROOT,
    registry: values.registry,
    artifactsDir: values.artifacts,
    storeIds: values["store-id"] ?? [],
    apiBase: values["api-base"] ?? "HEAD",
  });
  const out = resolve(values.out ?? join(REPO_ROOT, "out", "lv11", "check-result.json"));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(record, null, 2)}\n`);
  for (const c of record.checks) {
    console.log(
      `${c.status.toUpperCase().padEnd(5)} ${c.id}${c.findings.length ? ` (${c.findings.length} finding(s))` : ""}${c.reason ? ` (${c.reason})` : ""}`,
    );
  }
  for (const f of record.checks.flatMap((c) => c.findings)) {
    console.log(
      `  ${f.rule} ${f.code} ${f.path ?? "-"}${f.line ? `:${f.line}` : ""}${f.column ? `:${f.column}` : ""}`,
    );
  }
  console.log(
    `lv11: ${record.summary.pass}/${record.summary.total} pass${record.summary.notRun ? `, ${record.summary.notRun} not-run` : ""}; record ${out}`,
  );
  process.exit(record.summary.fail + record.summary.error === 0 ? 0 : 1);
}
