// The static import and API scanner over core packages (SD-003): it reads package-graph.csv and
// applies two rules here, the core-import rule (REQ-PLAT-101) and the spikes exclusion
// (REQ-SCOPE-106, REQ-PLAT-232). T8 adds the package-graph rules on the same scanner.
import { existsSync, readFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, join, resolve } from "node:path";
import {
  SCOPE,
  finding,
  isInside,
  lineOf,
  parseCsv,
  readJson,
  rel,
  run,
  walk,
} from "../lib/common.mjs";
import { WORKSPACE_FILE, listMembers, readWorkspace } from "../lib/workspace.mjs";
import { CODE_FILE, packageOf, scanSource } from "./imports.mjs";

export const GRAPH_FILE = "docs/2_canonical_spec_artifacts/package-graph.csv";
const NPM_NAME = /^(@?[a-z0-9][\w.~-]*(?:\/[a-z0-9][\w.~-]*)?)(?:\s+\(.*\))?$/;
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;

export function readGraph(root) {
  return parseCsv(readFileSync(join(root, GRAPH_FILE), "utf8"));
}

/** The npm packages a graph row curates as third-party runtime dependencies. */
export function curatedPackages(row) {
  return new Set(
    row.third_party_runtime
      .split(";")
      .map((e) => NPM_NAME.exec(e.trim())?.[1])
      .filter(Boolean),
  );
}

/** Product source of a package: src/, without its tests. */
const productFiles = (dir) =>
  (existsSync(join(dir, "src")) ? walk(join(dir, "src")) : []).filter(
    (f) => CODE_FILE.test(f) && !f.endsWith(".d.ts") && !TEST_FILE.test(f),
  );

/** The REQ-PLAT-101 code an import of `file` in a core part earns, or null. */
function importCode(s, { dir, file, row, rows, curated }) {
  if (s == null) {
    return "non-literal-specifier";
  }
  if (s.startsWith(".")) {
    return isInside(dir, resolve(dirname(file), s)) ? null : "relative-import-leaves-package";
  }
  if (s.startsWith("node:")) {
    return isBuiltin(s) ? null : "unknown-builtin";
  }
  if (isBuiltin(s)) {
    return "non-node-builtin";
  }
  const pkg = packageOf(s);
  if (pkg == null) {
    return "non-package-specifier";
  }
  if (pkg.startsWith(`${SCOPE}/`)) {
    return rows.has(pkg) ? null : "unknown-first-party";
  }
  return row.adoption_class !== "composition" && !curated.has(pkg) ? "uncurated-package" : null;
}

/**
 * REQ-PLAT-101 over every workspace package that is a core row of the graph: only `node:`
 * built-ins, web-standard globals and curated packages; no Bun or Deno API. Compositions may carry
 * curated third-party dependencies under the dependency policy (spec §2.4 invariant 4), so the
 * curated-package clause applies to core parts that are not compositions.
 */
export function checkCoreImports(root) {
  const rows = new Map(readGraph(root).map((r) => [`${SCOPE}/${r.package}`, r]));
  const out = [];
  for (const member of listMembers(root)) {
    const row = rows.get(member.name);
    if (!row || row.kind !== "core") {
      continue;
    }
    const curated = curatedPackages(row);
    for (const file of productFiles(member.dir)) {
      const path = rel(root, file);
      const F = (code, p) => out.push(finding("REQ-PLAT-101", code, path, p.line, p.column));
      const { imports, runtimeApis } = scanSource(readFileSync(file, "utf8"), file);
      for (const p of runtimeApis) {
        F("runtime-specific-api", p);
      }
      for (const imp of imports) {
        const code = importCode(imp.specifier, { dir: member.dir, file, row, rows, curated });
        if (code) {
          F(code, imp);
        }
      }
    }
  }
  return out;
}

/** Names that identify spike code: every package.json name under spikes/, and the @spike scope. */
function spikeNames(root) {
  const dir = join(root, "spikes");
  const names = new Set();
  if (existsSync(dir)) {
    for (const f of walk(dir, new Set(["node_modules", ".venv", "out", ".git"]))) {
      if (f.endsWith("/package.json")) {
        try {
          names.add(readJson(f).name);
        } catch {
          /* not a manifest */
        }
      }
    }
  }
  return names;
}

/** String values of a config object that resolve into `spikesDir` (the `exclude` key excluded). */
function configPathsInto(obj, base, spikesDir, key = "") {
  if (key === "exclude") {
    return 0;
  }
  if (typeof obj === "string") {
    return /[./]/.test(obj) &&
      isInside(spikesDir, resolve(base, obj.replace(/^(file|link|portal):/, "")))
      ? 1
      : 0;
  }
  if (obj && typeof obj === "object") {
    return Object.entries(obj).reduce((n, [k, v]) => n + configPathsInto(v, base, spikesDir, k), 0);
  }
  return 0;
}

/**
 * REQ-SCOPE-106 and REQ-PLAT-232: spikes/ is never a workspace member, an import target, a build
 * dependency or a packed file, and its measurement evidence stays as committed.
 */
export function checkSpikes(root, artifacts = []) {
  const spikesDir = join(root, "spikes");
  const out = [];
  const { text, config } = readWorkspace(root);
  const members = listMembers(root);
  for (const p of config?.packages ?? []) {
    if (/^(\.\/)?(spikes(\/|$)|\*\*)/.test(p)) {
      out.push(
        finding("REQ-SCOPE-106", "workspace-glob-reaches-spikes", WORKSPACE_FILE, lineOf(text, p)),
      );
    }
  }
  for (const m of members) {
    if (isInside(spikesDir, m.dir)) {
      out.push(
        finding(
          "REQ-SCOPE-106",
          "spike-is-workspace-member",
          rel(root, join(m.dir, "package.json")),
        ),
      );
    }
  }
  const names = spikeNames(root);
  const graphFiles = [
    ...members.flatMap((m) => walk(m.dir)),
    ...walk(join(root, "tooling")),
    join(root, "package.json"),
    join(root, "tsconfig.base.json"),
    join(root, "turbo.json"),
  ].filter((f, i, all) => existsSync(f) && all.indexOf(f) === i && !isInside(spikesDir, f));
  for (const file of graphFiles) {
    const path = rel(root, file);
    if (CODE_FILE.test(file)) {
      for (const imp of scanSource(readFileSync(file, "utf8"), file).imports) {
        const s = imp.specifier ?? "";
        const intoSpikes = /^(\.|\/)/.test(s) && isInside(spikesDir, resolve(dirname(file), s));
        if (intoSpikes || names.has(packageOf(s)) || packageOf(s)?.startsWith("@spike/")) {
          out.push(finding("REQ-SCOPE-106", "imports-spikes", path, imp.line, imp.column));
        }
      }
    } else if (/(^|\/)(package|tsconfig[\w.-]*|turbo)\.json$/.test(file)) {
      let json;
      try {
        json = JSON.parse(readFileSync(file, "utf8"));
      } catch {
        out.push(finding("REQ-PLAT-232", "unparseable-build-config", path));
        continue;
      }
      const deps = [
        "dependencies",
        "devDependencies",
        "optionalDependencies",
        "peerDependencies",
      ].flatMap((k) => Object.keys(json[k] ?? {}));
      if (
        configPathsInto(json, dirname(file), spikesDir) > 0 ||
        deps.some((d) => names.has(d) || d.startsWith("@spike/"))
      ) {
        out.push(finding("REQ-PLAT-232", "build-graph-reaches-spikes", path));
      }
    }
  }
  for (const a of artifacts) {
    if (a.entries.some((e) => e.split("/").includes("spikes"))) {
      out.push(finding("REQ-PLAT-232", "packed-spikes-path", a.file));
    }
  }
  const status = run("git", ["status", "--porcelain", "--", "spikes"], { cwd: root });
  if (status.status === 0 && status.stdout.trim()) {
    out.push(finding("REQ-PLAT-232", "spike-evidence-modified", "spikes"));
  }
  return out;
}

export const coreImportsCheck = { run: ({ root }) => ({ findings: checkCoreImports(root) }) };
export const spikesCheck = {
  run: ({ root, artifacts }) => ({ findings: checkSpikes(root, artifacts) }),
};
