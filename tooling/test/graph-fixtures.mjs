// Fixture workspaces for the AdoptionGraph gate tests (T8): fixture packages over the real
// package-graph.csv, never product code. Each package gets a valid manifest and a built entry unless a
// test changes them, and the lockfile records exactly what the manifests declare.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import { REPO_ROOT } from "../lib/common.mjs";
import { fieldLine, checkAdoptionGraph } from "../graph/gate.mjs";
import { readPartMap } from "../graph/graph.mjs";
import { fixtureWorkspace } from "./helpers.mjs";

/** The §2.2 part map of the real spec (R8's coverage input). */
export const PARTS = readPartMap(REPO_ROOT);
export const S = (pkg) => `@heniochos/${pkg}`;

/** A product package manifest: ESM, one typed entry over dist/, the floor's engines, contracts as a peer with a dev link. */
export const manifest = (pkg, extra = {}) => ({
  name: S(pkg),
  version: "0.0.0",
  type: "module",
  exports: {
    ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
    "./package.json": "./package.json",
  },
  engines: { node: ">=24.15.0" },
  ...(pkg === "contracts"
    ? { dependencies: { typebox: "1.4.4" } }
    : {
        peerDependencies: { [S("contracts")]: "^0" },
        devDependencies: { [S("contracts")]: "workspace:*" },
      }),
  ...extra,
});
const BUILT = {
  "dist/index.js": "export {};\n",
  "dist/index.d.ts": "export {};\n",
  "src/index.ts": "export {};\n",
};

/** The importer pnpm records for a manifest: workspace links for first-party packages, the version otherwise. */
const importer = (m) =>
  Object.fromEntries(
    ["dependencies", "optionalDependencies", "devDependencies"]
      .filter((f) => Object.keys(m[f] ?? {}).length)
      .map((f) => [
        f,
        Object.fromEntries(
          Object.entries(m[f]).map(([n, v]) => [
            n,
            { specifier: v, version: n.startsWith("@heniochos/") ? `link:../${n.slice(11)}` : v },
          ]),
        ),
      ]),
  );

/**
 * `packages` maps a directory under packages/ to { manifest, files } (files over the built defaults; a
 * null value removes one). `lock` edits the lockfile importers (false writes none); `files` adds root files.
 */
export function workspace(packages, { lock = (x) => x, files = {} } = {}) {
  const tree = {};
  const importers = {};
  for (const [dir, p] of Object.entries(packages)) {
    const m = p.manifest ?? manifest(dir);
    tree[`packages/${dir}/package.json`] = m;
    for (const [f, text] of Object.entries({ ...BUILT, ...p.files })) {
      if (text != null) {
        tree[`packages/${dir}/${f}`] = text;
      }
    }
    importers[`packages/${dir}`] = importer(m);
  }
  if (lock) {
    tree["pnpm-lock.yaml"] = YAML.stringify({ lockfileVersion: "9.0", importers: lock(importers) });
  }
  return fixtureWorkspace({ ...tree, ...files });
}

/** contracts and ledger, both valid: the base most fixtures change one thing in. */
export const base = (packages = {}, opts) =>
  workspace({ contracts: {}, ledger: {}, ...packages }, opts);
export const gate = (root, opts = {}) => checkAdoptionGraph(root, { parts: PARTS, ...opts });
/** Findings as `code path:line` (line omitted when null). */
export const codes = (root, opts) =>
  gate(root, opts).findings.map((f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`);
/** The location of `"key"` in `"field"` of a fixture package's manifest, as `path:line`. */
export const at = (root, dir, field, key = null) =>
  `packages/${dir}/package.json:${fieldLine(readFileSync(join(root, "packages", dir, "package.json"), "utf8"), field, key)}`;
