// Rule R9, the example index (REQ-DX-150; SD-045; ADR-049). `examples/index.csv` has one row per
// non-composition part with a package at the build tier (U1's adoption-index format, plus the path):
//   part,example,packages,tier,status
// `packages` lists the graph packages the example imports. Until a part's example lands, `example` is
// empty and the row states the planned packages. R9 fails when a part lacks a row, when a row names an
// unknown part, a composition part or an unknown package, when an example imports a composition or no
// package of its own part, when a named example file is missing or its imports differ from `packages`,
// and when an example run fails. Each landed example runs through `runExample`, by default T18's
// runner: compiled, then run against the bare loop over the seam fakes (ADR-100). A part with no
// landed or no run example is not-run, never a pass, so the check passes only when every required
// part's example ran and passed.
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { SCOPE, finding, isInside, parseCsvRecords } from "../lib/common.mjs";
import { GRAPH_FILE } from "../scan/rules.mjs";
import { packageOf, scanSource } from "../scan/imports.mjs";
import { runExampleOnBareLoop } from "./example-run.mjs";
import { BUILD_TIER, isComposition, loadGraph, tierIndex, unscope } from "./graph.mjs";

export const EXAMPLE_INDEX = "examples/index.csv";
const R = "REQ-DX-150";

/** The first-party packages (unscoped) an example imports, following its relative imports inside its own directory. */
export function exampleImports(file) {
  const dir = dirname(file);
  const seen = new Set();
  const out = new Set();
  const stack = [file];
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f) || !existsSync(f) || !statSync(f).isFile()) {
      continue;
    }
    seen.add(f);
    for (const { specifier: s } of scanSource(readFileSync(f, "utf8"), f).imports) {
      if (s?.startsWith(".")) {
        const t = resolve(dirname(f), s);
        if (isInside(dir, t)) {
          stack.push(t, t.replace(/\.js$/, ".ts"));
        }
      } else if (s && packageOf(s)?.startsWith(`${SCOPE}/`)) {
        out.add(unscope(packageOf(s)));
      }
    }
  }
  return out;
}

/** R9 over the tree at `root`: { findings, parts: { part → { status, reason? } } }. */
export function checkExampleIndex(
  root,
  { graph = loadGraph(root), runExample = runExampleOnBareLoop } = {},
) {
  const findings = [];
  const F = (code, line = null, path = EXAMPLE_INDEX) =>
    findings.push(finding(R, code, path, line));
  const byPart = Map.groupBy(graph.rows, (r) => r.part);
  const required = [...byPart]
    .filter(
      ([, rows]) =>
        !rows.every(isComposition) && rows.some((r) => tierIndex(r.tier) <= tierIndex(BUILD_TIER)),
    )
    .map(([part, rows]) => ({ part, line: rows[0].line }));
  const path = join(root, EXAMPLE_INDEX);
  if (!existsSync(path)) {
    F("r9.index-missing");
    return {
      findings,
      parts: Object.fromEntries(
        required.map((p) => [p.part, { status: "not-run", reason: "index-missing" }]),
      ),
    };
  }
  const rows = new Map();
  for (const { line, row } of parseCsvRecords(readFileSync(path, "utf8"))) {
    const own = byPart.get(row.part);
    if (!own) {
      F("r9.unknown-part", line);
      continue;
    }
    if (own.every(isComposition)) {
      F("r9.composition-row", line);
      continue;
    }
    if (rows.has(row.part)) {
      F("r9.duplicate-part", line);
    }
    rows.set(row.part, { line, row });
    const declared = new Set(
      (row.packages ?? "")
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean),
    );
    let imported = declared;
    if (row.example) {
      const file = join(root, row.example);
      if (!isInside(root, file) || !existsSync(file)) {
        F("r9.example-missing", line);
        continue;
      }
      imported = exampleImports(file);
      if ([...imported].sort().join(";") !== [...declared].sort().join(";")) {
        F("r9.index-drift", line);
      }
    }
    const rowsOf = [...imported].map((p) => graph.row(p));
    if (rowsOf.some((r) => !r)) {
      F("r9.unknown-package", line);
    }
    if (rowsOf.some((r) => r && isComposition(r))) {
      F("r9.example-imports-composition", line);
    }
    if (!rowsOf.some((r) => r?.part === row.part)) {
      F("r9.example-imports-no-own-package", line);
    }
  }
  const parts = {};
  for (const { part, line } of required) {
    const entry = rows.get(part);
    if (!entry) {
      F("r9.part-without-example", line, GRAPH_FILE);
      parts[part] = { status: "not-run", reason: "no-index-row" };
      continue;
    }
    if (!entry.row.example) {
      parts[part] = { status: "not-run", reason: "example-not-landed" };
      continue;
    }
    const result = runExample({ root, part, file: entry.row.example });
    parts[part] = result;
    if (result.status === "fail") {
      F("r9.example-run-failed", entry.line);
    }
  }
  return { findings, parts };
}

export const exampleIndexCheck = {
  run({ root, runExample }) {
    const { findings, parts } = checkExampleIndex(root, runExample ? { runExample } : {});
    const counts = Object.values(parts).reduce(
      (c, s) => ({ ...c, [s.status]: (c[s.status] ?? 0) + 1 }),
      {},
    );
    const details = { parts, counts };
    if (findings.length) {
      return { findings, details };
    }
    return Object.values(parts).every((s) => s.status === "pass")
      ? { findings, details }
      : { notRun: "example-not-run", details };
  },
};
