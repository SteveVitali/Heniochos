// The Node-line matrix: its policy, its definition check and its runner (REQ-PLAT-100; SD-004).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { REPO_ROOT, finding, lineOf, run } from "../lib/common.mjs";

export const MATRIX_FILE = "tooling/matrix/node-lines.json";
/**
 * REQ-PLAT-100: the LTS lines that are not end-of-life; v26 is the reference from 2026-10-28, v24 the floor until 2028-04-30.
 * `minimum` is the floor's oldest supported release, which every package's `engines.node` names (REQ-DX-120: `>=24.15.0`).
 */
export const POLICY = [
  { major: 24, role: "floor", until: "2028-04-30T23:59:59Z", minimum: "24.15.0" },
  { major: 26, role: "reference", until: null },
];

export const requiredLines = (now = new Date()) =>
  POLICY.filter((p) => !p.until || now.getTime() <= Date.parse(p.until));

/** Findings for a matrix definition that misses a required line or gives it another role. */
export function checkDefinition(def, text = "", now = new Date()) {
  const out = [];
  for (const p of requiredLines(now)) {
    const line = def.lines?.find((l) => l.major === p.major);
    if (!line) {
      out.push(finding("REQ-PLAT-100", "line-missing", MATRIX_FILE));
    } else if (line.role !== p.role) {
      out.push(
        finding(
          "REQ-PLAT-100",
          "line-role-mismatch",
          MATRIX_FILE,
          lineOf(text, `"major": ${p.major}`),
        ),
      );
    }
  }
  return out;
}

/** A line's verified toolchain binary, with its version, or null when it is absent or of another major. */
export function resolveLine(root, line) {
  const node = join(root, ".toolchain", line.binary?.toolchain ?? "", "bin", "node");
  if (!line.binary?.toolchain || !existsSync(node)) {
    return null;
  }
  const version = run(node, ["--version"]).stdout.trim();
  return version.startsWith(`v${line.major}.`) ? { node, version } : null;
}

export function readMatrix(root) {
  const text = readFileSync(join(root, MATRIX_FILE), "utf8");
  return { text, def: JSON.parse(text) };
}

/** Runs every part's tests (and the tooling's) once per line, each on that line's Node. */
export function runMatrix(root, { stdio = "inherit" } = {}) {
  const { text, def } = readMatrix(root);
  const findings = checkDefinition(def, text);
  const lines = [];
  for (const line of def.lines ?? []) {
    const at = lineOf(text, `"major": ${line.major}`);
    const resolved = resolveLine(root, line);
    if (!resolved) {
      findings.push(finding("REQ-PLAT-100", "line-unavailable", MATRIX_FILE, at));
      continue;
    }
    const r = run(
      resolved.node,
      [join(root, "tooling", "bin", "turbo.mjs"), "run", "test", "test:tooling"],
      { cwd: root, stdio },
    );
    lines.push({
      major: line.major,
      role: line.role,
      version: resolved.version,
      status: r.status === 0 ? "pass" : "fail",
    });
    if (r.status !== 0) {
      findings.push(finding("REQ-PLAT-100", "tests-failed", MATRIX_FILE, at));
    }
  }
  return { findings, details: { lines } };
}

export const check = {
  run: ({ root }) => runMatrix(root, { stdio: ["ignore", "ignore", "inherit"] }),
};

// `pnpm test:matrix`: every part's tests on every supported Node line.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { findings, details } = runMatrix(REPO_ROOT);
  for (const l of details.lines) {
    console.log(`node ${l.version} (${l.role}): ${l.status}`);
  }
  for (const f of findings) {
    console.log(`FAIL ${f.rule} ${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`);
  }
  process.exit(findings.length ? 1 : 0);
}
