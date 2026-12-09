// `checkIsolation(builtManifest, entryGraphs, resolvedInstall, context)` (L7 §5.1; SD-045; ADR-047):
// one package's static isolation report, which the AdoptionGraph gate (gate.mjs) runs for every
// product package and T19's S0 stage can run for one part. It is pure: the gate collects its inputs.
// - builtManifest: { manifest, path, line(field, key) → line | null, has(packagePath) → boolean };
// - entryGraphs: [{ entry, scope: "runtime" | "dev", experimental, imports: [{ specifier, path, line,
//   column, leaves }] }], one per public entry point (built JS and declarations) and per source tree;
// - resolvedInstall: the package's lockfile importer ({ dependencies, optionalDependencies,
//   devDependencies, path, line }) or null;
// - context: { graph (graph.mjs), members: Map(name → manifest), helpers: Set(native helper names) }.
// It returns { package, findings, edges }, each finding a rule, a code (R0–R9 codes carry their rule
// number) and a location, and `edges` the graph edges the manifest realizes (the gate checks cycles).
import { isBuiltin } from "node:module";
import { SCOPE, finding } from "../lib/common.mjs";
import { POLICY } from "../matrix/node-lines.mjs";
import { packageOf } from "../scan/imports.mjs";
import {
  BUILD_TIER,
  COMPONENT_ONLY_PARTS,
  CORE_THIRD_PARTY,
  LEASE_CONSUMERS,
  LEDGER_PACKAGES,
  isComposition,
  isCorePart,
  isHarness,
  mayCarryThirdParty,
  tierIndex,
  unscope,
} from "./graph.mjs";

export const RUNTIME_FIELDS = ["dependencies", "peerDependencies", "optionalDependencies"];
export const DEP_FIELDS = [...RUNTIME_FIELDS, "devDependencies"];
const INSTALL_SCRIPTS = ["preinstall", "install", "postinstall"];
const AMBIENT_MODULE = /^(node:)?(async_hooks|diagnostics_channel)(\/.*)?$/;
/**
 * A module that opens a SQLite database: a durable store, which no Harness-plane package keeps
 * (REQ-ARCH-101).
 */
const SQLITE_MODULE = /^(node:)?sqlite$/;
/** SD-080 (ADR-048): the effects and budget suites may use ledger stores as devDependencies; those are not graph edges. */
export const STORE_SUITES = new Set(["effects", "budget"]);
export const LEDGER_STORES = new Set(["ledger", "ledger-postgres"]);
/** REQ-DX-120: `engines.node` names the floor line's oldest supported release. */
export const ENGINES_NODE = `>=${POLICY.find((p) => p.role === "floor").minimum}`;

/** The subpath keys of an export map (`.` alone for a string or a conditions-only map). */
export function exportKeys(manifest) {
  const map = manifest?.exports;
  if (map == null) {
    return new Set(manifest?.main ? ["."] : []);
  }
  return new Set(
    typeof map === "string" ||
      Array.isArray(map) ||
      !Object.keys(map).some((k) => k.startsWith("."))
      ? ["."]
      : Object.keys(map),
  );
}

/** The string targets of an export-map value, each with the conditions on its path. */
export function exportTargets(value, conditions = []) {
  if (typeof value === "string") {
    return [{ target: value, conditions }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((v) => exportTargets(v, conditions));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => exportTargets(v, [...conditions, k]));
  }
  return [];
}

/**
 * The rules one realized edge `from → to` meets ([[rule, code]]), and whether it counts as a graph
 * edge (the cycle check's input). Beyond the graph's own edges, four are allowed. `contracts` is an
 * edge of every package (REQ-DX-102's first clause; REQ-DX-108's peer), so a row that leaves it
 * implicit, as the reference agent's does, does not forbid it (ADR-369); it counts as a graph edge.
 * Three are not graph edges: `testkit` as a devDependency of every part but `contracts` (graph notes;
 * ADR-045), SD-080's ledger stores for the effects and budget suites, and an optional dependency on a
 * native helper of the same part (REQ-DX-109).
 */
export function edgeRules(context, from, toPkg, { dev = false, optional = false } = {}) {
  const { graph, helpers } = context;
  const to = graph.row(toPkg);
  if (!to) {
    return { codes: [["REQ-DX-102", "r0.unknown-package"]], counted: false };
  }
  const declared = graph.edge(from.package, toPkg);
  const contracts = to.package === "contracts" && from.package !== "contracts";
  const testkit =
    dev && to.package === "testkit" && from.package !== "contracts" && from.package !== "testkit";
  const store = dev && STORE_SUITES.has(from.package) && LEDGER_STORES.has(to.package);
  const helper = optional && helpers.has(`${SCOPE}/${toPkg}`) && to.part === from.part;
  const codes = [];
  if (!declared && !contracts && !testkit && !store && !helper) {
    codes.push(["REQ-DX-102", "r0.edge-not-in-graph"]);
  }
  if (from.package === "contracts") {
    codes.push(["REQ-DX-101", "r2.contracts-depends-on-heniochos"]);
  }
  if (isComposition(to) && !isComposition(from)) {
    codes.push(["REQ-ARCH-112", "r3.part-depends-on-composition"]);
  }
  if (isCorePart(from) && to.kind === "satellite" && !helper) {
    codes.push(["REQ-ARCH-916", "satellite-imported-by-core"]);
  }
  if (COMPONENT_ONLY_PARTS.includes(from.part) && to.package === "compose") {
    codes.push(["REQ-KRN-204", "component-part-depends-on-compose"]);
  }
  // Only SD-080's store suites may load a ledger store, as a devDependency; a runtime path takes the seams.
  if (LEASE_CONSUMERS.includes(from.part) && LEDGER_PACKAGES.includes(to.package) && !store) {
    codes.push(["REQ-ARCH-904", "lease-outside-seam"]);
  }
  // A Harness-plane package keeps no durable store at run time; a test's devDependency is R0's.
  if (isHarness(from) && LEDGER_PACKAGES.includes(to.package) && !dev) {
    codes.push(["REQ-ARCH-101", "harness-store.edge"]);
  }
  const introduced = declared?.tier ?? from.tier;
  if (tierIndex(to.tier) > tierIndex(introduced)) {
    codes.push(["REQ-DX-105", "r5.edge-to-higher-tier"]);
  }
  // A package at or below the build tier realizes no edge introduced above it (`compose` → `documents@C1` in round 1):
  // with every package above the build tier removed, that set still builds.
  else if (
    tierIndex(from.tier) <= tierIndex(BUILD_TIER) &&
    tierIndex(introduced) > tierIndex(BUILD_TIER)
  ) {
    codes.push(["REQ-DX-105", "r5.edge-before-its-tier"]);
  }
  return { codes, counted: !store };
}

const thirdParty = (names) => names.filter((n) => !n.startsWith(`${SCOPE}/`));

export function checkIsolation(built, entryGraphs = [], resolvedInstall = null, context) {
  const m = built.manifest;
  const name = m.name;
  const row = context.graph.row(unscope(name) ?? "");
  const findings = [];
  const edges = [];
  const F = (rule, code, line = null) => findings.push(finding(rule, code, built.path, line));
  // R8: a product package is a graph row under the one scope (the gate reports workspace members itself).
  if (!row) {
    F(
      "REQ-DX-100",
      unscope(name) ? "r8.package-not-in-graph" : "r8.package-outside-scope",
      built.line("name"),
    );
    return { package: name, findings, edges };
  }
  const declares = (fields, dep) => fields.some((f) => m[f]?.[dep] !== undefined);

  // Edges the manifest declares, in every dependency field (devDependencies included; REQ-DX-104).
  for (const field of DEP_FIELDS) {
    for (const dep of Object.keys(m[field] ?? {})) {
      if (!dep.startsWith(`${SCOPE}/`)) {
        continue;
      }
      const r = edgeRules(context, row, unscope(dep), {
        dev: field === "devDependencies",
        optional: field === "optionalDependencies",
      });
      for (const [rule, code] of r.codes) {
        F(rule, code, built.line(field, dep));
      }
      if (r.counted && context.graph.row(unscope(dep))) {
        edges.push({
          to: context.graph.row(unscope(dep)).package,
          dev: field === "devDependencies",
          path: built.path,
          line: built.line(field, dep),
        });
      }
    }
  }
  // R7: every non-composition package names contracts directly; R4: a satellite names its core where the graph lists it.
  if (
    row.package !== "contracts" &&
    !isComposition(row) &&
    !declares(RUNTIME_FIELDS, `${SCOPE}/contracts`)
  ) {
    F("REQ-DX-102", "r7.contracts-not-direct", built.line("name"));
  }
  const core = context.graph.rows.find((r) => r.part === row.part && r.kind === "core");
  if (
    row.kind === "satellite" &&
    core &&
    context.graph.edge(row.package, core.package) &&
    !declares(RUNTIME_FIELDS, `${SCOPE}/${core.package}`)
  ) {
    F("REQ-DX-100", "r4.satellite-without-core", built.line("name"));
  }
  // R6: a core part's runtime dependencies are first-party, except TypeBox in contracts (REQ-DX-106).
  if (!mayCarryThirdParty(row)) {
    const allowed = CORE_THIRD_PARTY[row.package] ?? [];
    for (const field of RUNTIME_FIELDS) {
      for (const dep of thirdParty(Object.keys(m[field] ?? {}))) {
        if (!allowed.includes(dep)) {
          F("REQ-DX-106", "r6.third-party-runtime-dependency", built.line(field, dep));
        }
      }
    }
    for (const field of ["bundleDependencies", "bundledDependencies"]) {
      if (m[field] === true || (Array.isArray(m[field]) && m[field].length)) {
        F("REQ-DX-106", "r6.third-party-runtime-dependency", built.line(field));
      }
    }
  }
  // REQ-DX-100: a satellite exists only for a third-party runtime dependency, a native binary or a vendor SDK.
  if (row.kind === "satellite" && !isComposition(row)) {
    const reason =
      RUNTIME_FIELDS.some((f) => thirdParty(Object.keys(m[f] ?? {})).length) ||
      context.helpers.has(name) ||
      Object.keys(m.optionalDependencies ?? {}).some((d) => context.helpers.has(d));
    if (!reason) {
      F("REQ-DX-100", "satellite-without-reason", built.line("name"));
    }
  }
  // REQ-DX-109: no install script; a native helper is a per-platform optional dependency.
  for (const s of INSTALL_SCRIPTS) {
    if (m.scripts?.[s] !== undefined) {
      F("REQ-DX-109", "install-script", built.line("scripts", s));
    }
  }
  if (m.gypfile === true) {
    F("REQ-DX-109", "install-script", built.line("gypfile"));
  }
  if (built.has("binding.gyp")) {
    F("REQ-DX-109", "install-script", null);
  }
  if (
    context.helpers.has(name) &&
    !(Array.isArray(m.os) && m.os.length && Array.isArray(m.cpu) && m.cpu.length)
  ) {
    F("REQ-DX-109", "native-helper-not-per-platform", built.line("name"));
  }
  for (const field of ["dependencies", "peerDependencies"]) {
    for (const dep of Object.keys(m[field] ?? {})) {
      if (context.helpers.has(dep)) {
        F("REQ-DX-109", "native-helper-not-optional", built.line(field, dep));
      }
    }
  }
  // REQ-DX-120 and REQ-DX-162: ESM only; an explicit export map of named subpaths carrying `types`, over compiled output.
  if (m.type !== "module") {
    F("REQ-DX-120", "esm.not-module", built.line("type"));
  }
  if (typeof m.main === "string" && /\.cjs$/.test(m.main)) {
    F("REQ-DX-120", "esm.commonjs-entry", built.line("main"));
  }
  const map = m.exports;
  const subpaths =
    map &&
    typeof map === "object" &&
    !Array.isArray(map) &&
    Object.keys(map).length &&
    Object.keys(map).every((k) => k.startsWith("."))
      ? map
      : null;
  if (!subpaths) {
    F("REQ-DX-120", "exports.not-subpath-map", built.line("exports"));
  }
  for (const [key, value] of Object.entries(subpaths ?? {})) {
    if (key === "./package.json") {
      continue;
    }
    const L = built.line("exports", key);
    if (key.includes("*")) {
      F("REQ-DX-120", "exports.pattern-subpath", L);
    }
    if (/(^|\/)(internal(\/|$)|_)/.test(key.slice(2))) {
      F("REQ-DX-162", "internal.exported", L);
    }
    if (/experimental/.test(key) && !/^\.\/experimental(\/|$)/.test(key)) {
      F("REQ-DX-162", "experimental.outside-subpath", L);
    }
    const conditions =
      value && typeof value === "object" && !Array.isArray(value) ? Object.keys(value) : [];
    if (!conditions.includes("types")) {
      F("REQ-DX-120", "exports.subpath-without-types", L);
    } else if (conditions[0] !== "types") {
      F("REQ-DX-120", "exports.types-not-first", L);
    }
    for (const { target, conditions: path } of exportTargets(value)) {
      const isTypes = path.at(-1) === "types";
      if (path.includes("require") || /\.c[jt]s$/.test(target)) {
        F("REQ-DX-120", "esm.commonjs-entry", L);
      } else if (!(isTypes ? /\.d\.m?ts$/ : /\.m?js$/).test(target)) {
        F("REQ-DX-120", "exports.target-not-compiled", L);
      } else if (!built.has(target.replace(/^\.\//, ""))) {
        F("REQ-DX-120", "exports.target-missing", L);
      }
    }
  }
  const node = m.engines?.node;
  if (node == null) {
    F("REQ-DX-120", "engines.missing", built.line("engines"));
  } else if (String(node).trim() !== ENGINES_NODE) {
    F("REQ-DX-120", "engines.not-floor-minimum", built.line("engines", "node"));
  }

  // Per-entry import graphs and source trees (REQ-DX-104, -106, -121, -162; REQ-ARCH-916).
  for (const g of entryGraphs) {
    for (const imp of g.imports) {
      const A = (rule, code) => findings.push(finding(rule, code, imp.path, imp.line, imp.column));
      const s = imp.specifier;
      if (s == null) {
        A("REQ-DX-104", "non-literal-import");
        continue;
      }
      if (imp.leaves) {
        A("REQ-DX-104", "deep-import");
        continue;
      }
      if (/^(\.|\/|file:)/.test(s)) {
        continue;
      }
      if (SQLITE_MODULE.test(s) && isHarness(row) && g.scope === "runtime") {
        A("REQ-ARCH-101", "harness-store.sqlite");
      }
      if (AMBIENT_MODULE.test(s)) {
        if (isCorePart(row) && g.scope === "runtime") {
          A("REQ-DX-121", "ambient-context");
        }
        continue;
      }
      if (s.startsWith("node:") || isBuiltin(s)) {
        continue;
      }
      const p = packageOf(s);
      if (p == null) {
        continue;
      }
      if (!p.startsWith(`${SCOPE}/`)) {
        if (
          g.entry != null &&
          !mayCarryThirdParty(row) &&
          !(CORE_THIRD_PARTY[row.package] ?? []).includes(p)
        ) {
          A("REQ-DX-106", "r6.third-party-runtime-import");
        }
        continue;
      }
      const q = unscope(p);
      const sub = `.${s.slice(p.length)}`;
      if (!context.graph.row(q)) {
        A("REQ-DX-102", "r0.unknown-package");
        continue;
      }
      if (p !== name && !declares(g.scope === "dev" ? DEP_FIELDS : RUNTIME_FIELDS, p)) {
        A("REQ-DX-104", "undeclared-heniochos-import");
        for (const [rule, code] of edgeRules(context, row, q, { dev: g.scope === "dev" }).codes) {
          A(rule, code);
        }
      }
      const target = p === name ? m : context.members.get(p);
      if (target && !exportKeys(target).has(sub)) {
        A("REQ-DX-104", "deep-import");
      }
      if (
        sub.startsWith("./experimental") &&
        (row.package === "reference-agent" || (row.package === "sdk" && !g.experimental))
      ) {
        A("REQ-DX-162", "experimental.imported-by-default");
      }
    }
  }

  // The resolved install: the lockfile importer realizes exactly the declared dependencies.
  if (resolvedInstall) {
    for (const field of ["dependencies", "optionalDependencies", "devDependencies"]) {
      const resolved = Object.keys(resolvedInstall[field] ?? {});
      for (const dep of resolved) {
        if (m[field]?.[dep] !== undefined) {
          continue;
        }
        findings.push(
          finding(
            "REQ-PLAT-410",
            "resolved-install-drift",
            resolvedInstall.path,
            resolvedInstall.line(field, dep),
          ),
        );
        const isOwn = dep.startsWith(`${SCOPE}/`);
        const edge = isOwn
          ? edgeRules(context, row, unscope(dep), {
              dev: field === "devDependencies",
              optional: field === "optionalDependencies",
            }).codes
          : [];
        for (const [rule, code] of edge) {
          findings.push(
            finding(rule, code, resolvedInstall.path, resolvedInstall.line(field, dep)),
          );
        }
        if (
          !isOwn &&
          field !== "devDependencies" &&
          !mayCarryThirdParty(row) &&
          !(CORE_THIRD_PARTY[row.package] ?? []).includes(dep)
        ) {
          findings.push(
            finding(
              "REQ-DX-106",
              "r6.third-party-runtime-dependency",
              resolvedInstall.path,
              resolvedInstall.line(field, dep),
            ),
          );
        }
      }
      for (const dep of Object.keys(m[field] ?? {})) {
        if (!resolved.includes(dep)) {
          F("REQ-PLAT-410", "resolved-install-drift", built.line(field, dep));
        }
      }
    }
  }
  return { package: name, findings, edges };
}
