// The AdoptionGraph gate (SD-045; REQ-PLAT-410; ADR-047), on T1's scanner: U1's rules R0–R8 against
// `package-graph.csv`, over the graph file and over the real workspace. For every product package (a
// workspace member that is a graph row) it collects the inputs of `checkIsolation`: the workspace
// manifest, each public entry point's import graph through the built JavaScript and declarations, the
// source and test trees, and the lockfile importer (the resolved install). It then adds the source
// rules (import-time effects, ambient context, `sdk` re-exports only, exported `@internal` and
// `@experimental` symbols, an import probe of the built modules), runs the manifest rules again on
// each packed manifest of the composed build, and checks the realized edges for cycles and for a
// shared package other than `contracts`. Rule R9 is examples.mjs. Findings are location-only (SD-173).
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import YAML from "yaml";
import { SCOPE, finding, isInside, readJson, rel, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { probeFindings, sideEffectFindings } from "../kits/contracts-s0.mjs";
import { ADMISSIONS } from "../language/admission.mjs";
import { CODE_FILE, scanSource } from "../scan/imports.mjs";
import { fsWrites } from "./harness-store.mjs";
import {
  BUILD_TIER,
  TIERS,
  checkGraphFile,
  cycleMembers,
  isComposition,
  isCorePart,
  isHarness,
  loadGraph,
  readPartMap,
  sharedPackages,
  tierIndex,
  unscope,
} from "./graph.mjs";
import { RUNTIME_FIELDS, checkIsolation, exportTargets } from "./isolation.mjs";

export const LOCKFILE = "pnpm-lock.yaml";
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;
const DECLARATION = /\.d\.[cm]?ts$/;
const AMBIENT_NAMES = new Set(["AsyncLocalStorage", "AsyncResource", "AsyncContext"]);
/** Declarations only, for export symbols and their tags: no default library, no type checking. */
const OPTIONS = {
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  target: ts.ScriptTarget.ES2024,
  noEmit: true,
  noLib: true,
  skipLibCheck: true,
  types: [],
};

/** 1-based line of `"key"` after the first `"field"` of a manifest's text (the field's own line when key is null). */
export function fieldLine(text, field, key = null) {
  const at = field ? text.indexOf(`"${field}"`) : -1;
  const i = key == null || at < 0 ? at : text.indexOf(`"${key}"`, at);
  return i < 0 ? null : text.slice(0, i).split("\n").length;
}

const workspaceBuilt = (m) => {
  const text = readFileSync(join(m.dir, "package.json"), "utf8");
  return {
    manifest: m.manifest,
    path: `${m.rel}/package.json`,
    line: (f, k) => fieldLine(text, f, k),
    has: (p) => existsSync(join(m.dir, p)),
  };
};
/** A packed manifest of the composed build, located by its artifact (as dx-108 does). */
const packedBuilt = (a) => {
  const files = new Set(a.entries.map((e) => e.replace(/^package\//, "")));
  return { manifest: a.manifest, path: a.file, line: () => null, has: (p) => files.has(p) };
};

/** Imports of `starts`, following relative imports inside `dir` when `follow` (built JS to JS, declarations to declarations). */
function moduleImports(root, dir, starts, follow) {
  const seen = new Set();
  const out = [];
  const stack = [...starts];
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file) || !existsSync(file)) {
      continue;
    }
    seen.add(file);
    for (const imp of scanSource(readFileSync(file, "utf8"), file).imports) {
      const at = { ...imp, path: rel(root, file) };
      const s = imp.specifier;
      if (s == null || !/^(\.|\/|file:)/.test(s)) {
        out.push(at);
        continue;
      }
      const target = s.startsWith("file:") ? fileURLToPath(s) : resolve(dirname(file), s);
      if (!isInside(dir, target)) {
        out.push({ ...at, leaves: true });
      } else if (follow) {
        stack.push(DECLARATION.test(file) ? target.replace(/\.(m|c)?js$/, ".d.$1ts") : target);
      }
    }
  }
  return out;
}

/** The import graphs `checkIsolation` reads: one per public entry point, then the source tree and the test tree. */
export function entryGraphs(root, m) {
  const map = m.manifest.exports;
  const subpaths =
    map &&
    typeof map === "object" &&
    !Array.isArray(map) &&
    Object.keys(map).some((k) => k.startsWith("."))
      ? map
      : { ".": map ?? m.manifest.main };
  const graphs = [];
  for (const [entry, value] of Object.entries(subpaths)) {
    if (entry === "./package.json" || value == null) {
      continue;
    }
    const starts = exportTargets(value)
      .map((t) => resolve(m.dir, t.target))
      .filter((f) => /\.[cm]?js$|\.d\.[cm]?ts$/.test(f));
    graphs.push({
      entry,
      scope: "runtime",
      experimental: entry.startsWith("./experimental"),
      imports: moduleImports(root, m.dir, starts, true),
    });
  }
  const code = [...walk(join(m.dir, "src")), ...walk(join(m.dir, "test"))].filter((f) =>
    CODE_FILE.test(f),
  );
  const isTest = (f) => TEST_FILE.test(f) || rel(m.dir, f).startsWith("test/");
  const isExperimental = (f) => rel(m.dir, f).startsWith("src/experimental/");
  for (const [scope, experimental, files] of [
    ["runtime", false, code.filter((f) => !isTest(f) && !isExperimental(f))],
    ["runtime", true, code.filter((f) => !isTest(f) && isExperimental(f))],
    ["dev", false, code.filter(isTest)],
  ]) {
    if (files.length) {
      graphs.push({
        entry: null,
        scope,
        experimental,
        imports: moduleImports(root, m.dir, files, false),
      });
    }
  }
  return graphs;
}

function readLock(root) {
  const path = join(root, LOCKFILE);
  if (!existsSync(path)) {
    return null;
  }
  const text = readFileSync(path, "utf8");
  return { text, importers: YAML.parse(text)?.importers ?? {} };
}

/** 1-based line of a dependency (or of the field) in a lockfile importer block. */
function lockLine(text, importer, field, name) {
  const lines = text.split("\n");
  let i = lines.findIndex((l) => l === `  ${importer}:` || l === `  ${importer}: {}`);
  if (i < 0) {
    return null;
  }
  for (i += 1; i < lines.length && lines[i].startsWith("    "); i++) {
    if (lines[i] !== `    ${field}:`) {
      continue;
    }
    for (let j = i + 1; j < lines.length && lines[j].startsWith("      "); j++) {
      if ([name, `'${name}'`, `"${name}"`].some((k) => lines[j] === `      ${k}:`)) {
        return j + 1;
      }
    }
    return i + 1;
  }
  return null;
}

/** A member's resolved install: its lockfile importer, or null when the lockfile has none. */
function resolvedFor(lock, m) {
  const imp = lock.importers[m.rel];
  if (!imp) {
    return null;
  }
  const flat = (o) =>
    Object.fromEntries(
      Object.entries(o ?? {}).map(([k, v]) => [k, v && typeof v === "object" ? v.version : v]),
    );
  return {
    dependencies: flat(imp.dependencies),
    optionalDependencies: flat(imp.optionalDependencies),
    devDependencies: flat(imp.devDependencies),
    path: LOCKFILE,
    line: (f, n) => lockLine(lock.text, m.rel, f, n),
  };
}

/** Native helper packages: those T7's admission record lists (ADR-046). */
const readHelpers = (root) =>
  new Set(
    (existsSync(join(root, ADMISSIONS))
      ? (readJson(join(root, ADMISSIONS)).nativeHelpers ?? [])
      : []
    )
      .map((e) => e?.package)
      .filter((p) => typeof p === "string"),
  );

const exported = (st) =>
  ts.canHaveModifiers(st) &&
  (ts.getModifiers(st) ?? []).some((k) => k.kind === ts.SyntaxKind.ExportKeyword);
/** True when a top-level statement exports a local declaration rather than re-exporting an import. */
function localExport(st, imported) {
  if (ts.isExportDeclaration(st)) {
    return (
      !st.moduleSpecifier &&
      !!st.exportClause &&
      ts.isNamedExports(st.exportClause) &&
      st.exportClause.elements.some((e) => !imported.has((e.propertyName ?? e.name).text))
    );
  }
  if (ts.isExportAssignment(st)) {
    return !(ts.isIdentifier(st.expression) && imported.has(st.expression.text));
  }
  return !ts.isImportEqualsDeclaration(st) && exported(st);
}
const importedNames = (sf) =>
  new Set(
    sf.statements.filter(ts.isImportDeclaration).flatMap((st) => {
      const c = st.importClause;
      if (!c) {
        return [];
      }
      const b = c.namedBindings;
      return [
        ...(c.name ? [c.name.text] : []),
        ...(b && ts.isNamespaceImport(b)
          ? [b.name.text]
          : b
            ? b.elements.map((e) => e.name.text)
            : []),
      ];
    }),
  );

/** Source rules over a product package's `src/` (tests excluded). */
function sourceFindings(root, m, row) {
  const out = [];
  for (const file of walk(join(m.dir, "src")).filter(
    (f) => CODE_FILE.test(f) && !TEST_FILE.test(f) && !DECLARATION.test(f),
  )) {
    const text = readFileSync(file, "utf8");
    const lines = text.split("\n");
    // REQ-DX-120: no top-level await and no import-time effect (T7's static rule; the probe sees calls).
    for (const f of sideEffectFindings(root, file, text)) {
      const tla = (lines[f.line - 1] ?? "").slice(f.column - 1).startsWith("await");
      out.push(
        finding(
          "REQ-DX-120",
          tla ? "esm.top-level-await" : "esm.import-time-effect",
          f.path,
          f.line,
          f.column,
        ),
      );
    }
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const at = (node, rule, code) => {
      const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
      out.push(finding(rule, code, rel(root, file), line + 1, character + 1));
    };
    // REQ-ARCH-101 (T78a): a Harness-plane package keeps no durable store, so writes no file.
    if (isHarness(row)) {
      for (const node of fsWrites(sf)) {
        at(node, "REQ-ARCH-101", "harness-store.write");
      }
    }
    // REQ-DX-121: a core part does not rely on AsyncLocalStorage (or AsyncResource, AsyncContext) at all.
    if (isCorePart(row)) {
      const visit = (n) => {
        if (ts.isImportDeclaration(n)) {
          return;
        }
        if (ts.isIdentifier(n) && AMBIENT_NAMES.has(n.text)) {
          at(n, "REQ-DX-121", "ambient-context");
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
    }
    // REQ-ARCH-112: `sdk` adds no semantics beyond re-exports; default compositions live under src/defaults/ (REQ-DX-110, T94).
    if (row.package === "sdk" && !rel(m.dir, file).startsWith("src/defaults/")) {
      const imported = importedNames(sf);
      for (const st of sf.statements) {
        if (localExport(st, imported)) {
          at(st, "REQ-ARCH-112", "sdk-non-reexport");
        }
      }
    }
  }
  return out;
}

/** REQ-DX-162 over each entry point's exports, through the checker: nothing `@internal`, and `@experimental` only under `./experimental`. */
function taggedExports(root, m) {
  const out = [];
  for (const [entry, value] of Object.entries(
    m.manifest.exports && typeof m.manifest.exports === "object" ? m.manifest.exports : {},
  )) {
    for (const { target } of exportTargets(value).filter((t) => t.conditions.at(-1) === "types")) {
      const dts = resolve(m.dir, target);
      if (!existsSync(dts)) {
        continue;
      }
      const program = ts.createProgram([dts], OPTIONS);
      const checker = program.getTypeChecker();
      const sf = program.getSourceFile(dts);
      const moduleSymbol = sf && checker.getSymbolAtLocation(sf);
      const declarations = (moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []).flatMap(
        (s) =>
          (s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s).declarations ?? [],
      );
      for (const d of declarations) {
        const tags = ts.getJSDocTags(d).map((t) => t.tagName.text);
        const where = d.getSourceFile();
        const { line, character } = where.getLineAndCharacterOfPosition(d.getStart(where));
        const F = (code) => {
          const f = finding("REQ-DX-162", code, rel(root, where.fileName), line + 1, character + 1);
          if (!out.some((o) => o.code === f.code && o.path === f.path && o.line === f.line)) {
            out.push(f);
          }
        };
        if (tags.includes("internal")) {
          F("internal.exported");
        }
        if (tags.includes("experimental") && !entry.startsWith("./experimental")) {
          F("experimental.outside-subpath");
        }
      }
    }
  }
  return out;
}

/** REQ-DX-120 and REQ-ARCH-916, probed: importing the built modules (T7's probe under the ambient-denial preload) does nothing. */
const probe = (root, m) =>
  existsSync(join(m.dir, "dist"))
    ? probeFindings(root, m.dir, "REQ-DX-120").findings.map((f) => ({
        ...f,
        code: f.code === "import-failed" ? "esm.import-failed" : "esm.import-time-effect",
      }))
    : [];

/** REQ-SCOPE-302's property evidence: each package's third-party runtime dependencies, by kind, over the given manifests. */
export function dependencyReport(manifests, graph) {
  const out = {};
  for (const m of manifests) {
    const row = graph.row(unscope(m.name) ?? "");
    if (!row) {
      continue;
    }
    const deps = RUNTIME_FIELDS.flatMap((f) => Object.keys(m[f] ?? {})).filter(
      (d) => !d.startsWith(`${SCOPE}/`),
    );
    out[m.name] = {
      kind: row.kind,
      adoptionClass: row.adoption_class,
      thirdParty: [...new Set(deps)].sort(),
    };
  }
  return out;
}

/** The gate's inputs over the tree at `root`: the graph, the workspace members, `checkIsolation`'s context and the lockfile. */
export function gateInputs(root) {
  const graph = loadGraph(root);
  const members = listMembers(root);
  return {
    graph,
    members,
    context: {
      graph,
      members: new Map(members.map((m) => [m.name, m.manifest])),
      helpers: readHelpers(root),
    },
    lock: readLock(root),
  };
}

/** One product package's per-package findings: `checkIsolation` over its collected inputs, the source rules, tagged exports and the import probe (T19's S0 runs these for a part). */
export function packageFindings(root, m, row, { context, lock }) {
  const resolved = lock ? resolvedFor(lock, m) : null;
  const report = checkIsolation(workspaceBuilt(m), entryGraphs(root, m), resolved, context);
  const missing =
    lock && !resolved ? [finding("REQ-PLAT-410", "resolved-install-missing", LOCKFILE)] : [];
  return {
    findings: [
      ...missing,
      ...report.findings,
      ...sourceFindings(root, m, row),
      ...taggedExports(root, m),
      ...probe(root, m),
    ],
    edges: report.edges,
  };
}

/** The gate over the tree at `root`, with the composed build's packed `artifacts` when given. */
export function checkAdoptionGraph(root, { artifacts = [], parts = readPartMap(root) } = {}) {
  const inputs = gateInputs(root);
  const { graph, members, context, lock } = inputs;
  const findings = checkGraphFile(graph, parts);
  if (!lock) {
    findings.push(finding("REQ-PLAT-410", "resolved-install-missing", LOCKFILE));
  }
  const products = [];
  const edges = [];
  for (const m of members) {
    const pkg = unscope(m.name);
    const row = pkg && graph.row(pkg);
    if (!row) {
      // R8 over the workspace: a product package is a graph row, named under the one scope (REQ-DX-100).
      if (m.rel.startsWith("packages/")) {
        findings.push(
          finding(
            "REQ-DX-100",
            pkg ? "r8.package-not-in-graph" : "r8.package-outside-scope",
            `${m.rel}/package.json`,
            fieldLine(readFileSync(join(m.dir, "package.json"), "utf8"), "name"),
          ),
        );
      }
      continue;
    }
    products.push({ m, row });
    const report = packageFindings(root, m, row, inputs);
    findings.push(...report.findings);
    edges.push(...report.edges.map((e) => ({ ...e, from: row.package })));
  }
  for (const a of artifacts) {
    if (graph.row(unscope(a.name) ?? "")) {
      findings.push(...checkIsolation(packedBuilt(a), [], null, context).findings);
    }
  }
  // R1 over the realized edges (runtime and dev; SD-080's store edges excluded).
  const cyclic = cycleMembers(
    products.map((p) => p.row.package),
    edges,
  );
  for (const e of edges) {
    if (cyclic.has(e.from) && cyclic.has(e.to)) {
      findings.push(finding("REQ-DX-103", "r1.cycle", e.path, e.line));
    }
  }
  // REQ-DX-101 over the realized runtime edges.
  for (const r of sharedPackages(
    products
      .filter((p) => !isComposition(p.row))
      .map((p) => ({ part: p.row.part, from: p.row.package })),
    edges.filter((e) => !e.dev),
    graph,
  )) {
    const target = products.find((p) => p.row.package === r.package);
    findings.push(
      finding(
        "REQ-DX-101",
        "shared-package-not-contracts",
        target
          ? `${target.m.rel}/package.json`
          : "docs/2_canonical_spec_artifacts/package-graph.csv",
        target ? null : r.line,
      ),
    );
  }
  const tiers = Object.fromEntries(
    TIERS.map((t) => [
      t,
      products
        .filter((p) => p.row.tier === t)
        .map((p) => p.row.package)
        .sort(),
    ]),
  );
  return {
    findings,
    details: {
      packages: products.length,
      edges: edges.length,
      tiers,
      // REQ-DX-105: what removing every package above the build tier would remove (the C0 set's closure is the r5 rules).
      aboveBuildTier: products
        .filter((p) => tierIndex(p.row.tier) > tierIndex(BUILD_TIER))
        .map((p) => p.row.package)
        .sort(),
      dependencies: dependencyReport(
        artifacts.length ? artifacts.map((a) => a.manifest) : members.map((m) => m.manifest),
        graph,
      ),
    },
  };
}

export const adoptionGraphCheck = {
  run: ({ root, artifacts }) => checkAdoptionGraph(root, { artifacts }),
};
