#!/usr/bin/env node
// API reports (REQ-DX-167, REQ-DX-113, REQ-POS-325, REQ-DX-129; SD-155; ADR-040). Every public
// entry point of every product package (a workspace member that is a `package-graph.csv` row) has a
// committed report, `api/<entry>.api.json`, built with the TypeScript checker from the entry's
// built declarations: each export's kind, its declaration text (comments removed), a digest of its
// documentation, its deprecation fields, whether a call returns a promise, and any reference into
// TypeBox, zod, Effect or another effect system, or Node streams and emitters. Unexported
// declarations an export reaches are listed under `internal`, since a change there changes the
// export. Beside them, `api/package.api.json` reports the package's version, graph row, Node range,
// runtimes, schema ids, closed vocabularies, event kinds with their payload versions, and the
// policy inputs of `api/policy.json` (safety defaults, upcasters, migrations, document
// `apiVersion`s with their computed retirement dates, recorded release dates and the promise-
// returning exports it declares); `api/deprecations.json` is the deprecation registry (SD-156).
// The gate fails when a report is missing, differs from a regeneration, or has no entry point.
// `--write` regenerates; `--root <dir>` runs over another tree. Packages are built first.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import ts from "typescript";
import {
  REPO_ROOT,
  SCOPE,
  finding,
  isInside,
  lineOf,
  readJson,
  rel,
  sha256,
  walk,
} from "../lib/common.mjs";
import { readTar } from "../lib/tar.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { readGraph } from "../scan/rules.mjs";
import { collectDeprecations, parseDeprecation, renderRegistry } from "./deprecations.mjs";
import { apiVersionRetirement } from "./versioning.mjs";

export const API_DIR = "api";
export const PACKAGE_REPORT = "api/package.api.json";
export const POLICY = "api/policy.json";
export const REGISTRY = "api/deprecations.json";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const strings = (v) => Array.isArray(v) && v.every((x) => typeof x === "string");
const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
/** The keys `api/policy.json` may hold, each with the shape its value must have. */
const POLICY_SHAPES = {
  asyncExports: strings,
  runtimes: strings,
  safetyDefaults: (v) =>
    record(v) &&
    Object.values(v).every(
      (d) => typeof d?.value === "string" && strings(d.ladder) && d.ladder.includes(d.value),
    ),
  upcasters: (v) =>
    Array.isArray(v) &&
    v.every(
      (u) =>
        typeof u?.kind === "string" &&
        Number.isInteger(u.from) &&
        Number.isInteger(u.to) &&
        u.to > u.from,
    ),
  migrations: (v) => Array.isArray(v) && v.every(record),
  apiVersions: (v) =>
    Array.isArray(v) &&
    v.every(
      (r) =>
        typeof r?.apiVersion === "string" &&
        DATE.test(r.deprecated ?? "") &&
        typeof r.supersededBy === "string",
    ),
  releases: (v) => record(v) && Object.values(v).every((d) => DATE.test(d)),
};
const FORBIDDEN_MODULE =
  /^(typebox|@sinclair\/typebox|zod|effect|@effect\/.*|fp-ts|rxjs|node:stream|stream|node:stream\/promises|stream\/promises|node:events|events)(\/.*)?$/;
const FORBIDDEN_FILE =
  /\/node_modules\/(typebox|@sinclair\/typebox|zod|effect|@effect\/[^/]+|fp-ts|rxjs)\/|\/@types\/node\/(stream|stream\/promises|events)\.d\.ts$/;
const OPTIONS = {
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  target: ts.ScriptTarget.ES2024,
  types: ["node"],
  strict: true,
  noEmit: true,
  skipLibCheck: true,
};
const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const sorted = (o) =>
  Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** `api/<entry>.api.json`: `index` for the root entry, the subpath with `/` as `-` otherwise. */
export const reportFile = (entry) =>
  `${API_DIR}/${entry === "." ? "index" : entry.slice(2).replaceAll("/", "-")}.api.json`;

/** Workspace members that are package-graph rows, each with its row. */
export function productMembers(root) {
  const rows = new Map(readGraph(root).map((r) => [`${SCOPE}/${r.package}`, r]));
  return listMembers(root)
    .filter((m) => rows.has(m.name))
    .map((m) => ({ ...m, row: rows.get(m.name) }));
}

/** The public entry points of a manifest: [{ entry, types }], `./package.json` excluded. */
export function entryPoints(manifest) {
  const map = manifest.exports;
  const subpaths =
    typeof map === "string" || !map || !Object.keys(map).some((k) => k.startsWith("."))
      ? { ".": map ?? manifest.main }
      : map;
  return Object.entries(subpaths)
    .filter(([k, v]) => k !== "./package.json" && v != null)
    .map(([entry, v]) => {
      const js = typeof v === "string" ? v : (v.import ?? v.node ?? v.default);
      return {
        entry,
        types:
          (typeof v === "object" && v.types) ||
          (typeof js === "string" ? js.replace(/\.(m|c)?js$/, ".d.$1ts") : null),
      };
    })
    .sort((a, b) => (a.entry < b.entry ? -1 : 1));
}

const KINDS = [
  [ts.isFunctionDeclaration, "function"],
  [ts.isClassDeclaration, "class"],
  [ts.isInterfaceDeclaration, "interface"],
  [ts.isTypeAliasDeclaration, "type"],
  [ts.isEnumDeclaration, "enum"],
  [ts.isModuleDeclaration, "namespace"],
];
const kindOf = (d) =>
  ts.isVariableDeclaration(d)
    ? d.parent.flags & ts.NodeFlags.Const
      ? "const"
      : "let"
    : (KINDS.find(([is]) => is(d))?.[1] ?? "other");
const thenable = (t) =>
  t.isUnion() ? t.types.some(thenable) : t.getProperty("then") !== undefined;

/** The report of one entry point from its declaration file; `pkgDir` bounds the package's own files. */
export function entryReport(dtsPath, pkgDir, { name, entry }) {
  const program = ts.createProgram([dtsPath], OPTIONS);
  const checker = program.getTypeChecker();
  const sf = program.getSourceFile(dtsPath);
  if (!sf) {
    throw new Error("entry declarations are missing");
  }
  const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
  const resolveAlias = (s) => (s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s);
  const own = (f) => isInside(pkgDir, f) && !f.includes("/node_modules/");
  const print = (d) =>
    printer
      .printNode(
        ts.EmitHint.Unspecified,
        ts.isVariableDeclaration(d) ? d.parent.parent : d,
        d.getSourceFile(),
      )
      .replace(/^(export\s+)?(default\s+)?(declare\s+)?/, "")
      .split("\n");
  const doc = (d) =>
    sha256(
      ts
        .getJSDocCommentsAndTags(d)
        .map((j) => j.getText())
        .join("\n")
        .replace(/\s+/g, " "),
    ).slice(0, 16);
  const moduleSymbol = checker.getSymbolAtLocation(sf);
  const exported = (moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []).sort((a, b) =>
    a.name < b.name ? -1 : 1,
  );
  const exportedDecls = new Set(exported.flatMap((s) => resolveAlias(s).declarations ?? []));
  const internal = new Map();
  /** A declaration a public signature names: a third-party one is a leak, and an own unexported one is internal and walked. */
  const follow = (d, leaks, queue) => {
    const file = d.getSourceFile().fileName;
    if (FORBIDDEN_FILE.test(file)) {
      leaks.add(
        file
          .slice(file.lastIndexOf("node_modules/") + 13)
          .split("/")
          .slice(0, file.includes("/@types/") ? 3 : 1)
          .join("/"),
      );
    } else if (own(file) && !exportedDecls.has(d) && !ts.isTypeParameterDeclaration(d)) {
      if (!internal.has(d)) {
        internal.set(d, {
          name: ts.getNameOfDeclaration(d)?.getText() ?? "(anonymous)",
          file: rel(pkgDir, file),
          signature: print(d),
        });
      }
      queue.push(d);
    }
  };
  const exports = {};
  for (const sym of exported) {
    // A namespace re-export (`export * as x from "<entry>"`, the `sdk` composition's form; T94) is
    // reported as itself, naming the entry point it resolves to, whose own report lists its exports.
    const reexport = sym.declarations?.find((d) => ts.isNamespaceExport(d));
    if (reexport && ts.isStringLiteral(reexport.parent.moduleSpecifier)) {
      exports[sym.name] = {
        kind: "namespace",
        signature: print(reexport.parent),
        doc: sha256(doc(reexport.parent)).slice(0, 16),
        from: reexport.parent.moduleSpecifier.text,
      };
      continue;
    }
    const target = resolveAlias(sym);
    const decls = target.declarations ?? [];
    const leaks = new Set();
    const queue = [...decls];
    const seen = new Set();
    while (queue.length > 0) {
      const node = queue.pop();
      if (seen.has(node)) {
        continue;
      }
      seen.add(node);
      if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument) &&
        ts.isStringLiteral(node.argument.literal) &&
        FORBIDDEN_MODULE.test(node.argument.literal.text)
      ) {
        leaks.add(node.argument.literal.text);
      }
      if (
        ts.isTypeReferenceNode(node) ||
        ts.isExpressionWithTypeArguments(node) ||
        ts.isTypeQueryNode(node)
      ) {
        const at = ts.isTypeReferenceNode(node)
          ? node.typeName
          : ts.isExpressionWithTypeArguments(node)
            ? node.expression
            : node.exprName;
        const ref = checker.getSymbolAtLocation(at);
        const alias = ref?.declarations?.find(
          (d) => ts.isImportSpecifier(d) || ts.isImportClause(d) || ts.isNamespaceImport(d),
        );
        const spec = alias && ts.findAncestor(alias, ts.isImportDeclaration)?.moduleSpecifier;
        if (spec && ts.isStringLiteral(spec) && FORBIDDEN_MODULE.test(spec.text)) {
          leaks.add(spec.text);
        }
        for (const d of ref ? (resolveAlias(ref).declarations ?? []) : []) {
          follow(d, leaks, queue);
        }
      }
      ts.forEachChild(node, (child) => void queue.push(child));
    }
    const type =
      target.flags & ts.SymbolFlags.TypeAlias
        ? checker.getDeclaredTypeOfSymbol(target)
        : checker.getTypeOfSymbol(target);
    const deprecated = decls
      .map((d) => ts.getJSDocTags(d).find((t) => t.tagName.text === "deprecated"))
      .find(Boolean);
    exports[sym.name] = {
      kind: decls[0] ? kindOf(decls[0]) : "other",
      signature: decls.flatMap(print),
      doc: sha256(decls.map(doc).join("")).slice(0, 16),
      ...(type.getCallSignatures().some((s) => thenable(s.getReturnType())) ? { async: true } : {}),
      ...(deprecated
        ? { deprecated: parseDeprecation(ts.getTextOfJSDocComment(deprecated.comment)) }
        : {}),
      ...(leaks.size ? { leaks: [...leaks].sort() } : {}),
    };
  }
  // An internal declaration is keyed by its name, qualified by its file only where two share a name.
  const named = [...internal.values()];
  const key = (v) =>
    named.filter((x) => x.name === v.name).length > 1 ? `${v.name} (${v.file})` : v.name;
  return {
    report: "heniochos/api-report@1",
    package: name,
    entry,
    exports,
    internal: sorted(Object.fromEntries(named.map((v) => [key(v), v.signature]))),
  };
}

/** Closed vocabularies of a JSON Schema: `enum` lists and `anyOf`/`oneOf` of string `const`s, by JSON pointer. */
export function schemaVocabularies(id, schema) {
  const out = {};
  const visit = (node, pointer) => {
    if (!node || typeof node !== "object") {
      return;
    }
    if (Array.isArray(node.enum) && node.enum.every((v) => typeof v === "string")) {
      out[`${id}#${pointer}`] = [...node.enum].sort();
    }
    for (const k of ["anyOf", "oneOf"]) {
      if (
        Array.isArray(node[k]) &&
        node[k].length &&
        node[k].every((s) => typeof s?.const === "string")
      ) {
        out[`${id}#${pointer}`] = node[k].map((s) => s.const).sort();
      }
    }
    for (const [k, v] of Object.entries(node)) {
      visit(v, `${pointer}/${k.replaceAll("~", "~0").replaceAll("/", "~1")}`);
    }
  };
  visit(schema, "");
  return out;
}

/** A package's policy inputs, with a finding (and the key dropped) for each unknown key or malformed value. */
export function readPolicy(root, dir) {
  const path = join(dir, POLICY);
  if (!existsSync(path)) {
    return { policy: {}, findings: [] };
  }
  const text = readFileSync(path, "utf8");
  const policy = {};
  const findings = [];
  for (const [k, v] of Object.entries(readJson(path))) {
    const code = !Object.hasOwn(POLICY_SHAPES, k)
      ? "policy-key-unknown"
      : !POLICY_SHAPES[k](v)
        ? "policy-value-invalid"
        : null;
    if (code) {
      findings.push(finding("REQ-DX-167", code, rel(root, path), lineOf(text, `"${k}"`)));
    } else {
      policy[k] = v;
    }
  }
  return { policy, findings };
}

/** The package report: version, graph row, Node range and runtimes, schemas, vocabularies, kinds and policy. */
export async function packageReport(m, policy, entries) {
  const schemas = {};
  const vocabularies = {};
  for (const file of walk(join(m.dir, "schemas"))
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    const text = readFileSync(file, "utf8");
    const schema = JSON.parse(text);
    schemas[schema.$id] = sha256(text).slice(0, 16);
    Object.assign(vocabularies, schemaVocabularies(schema.$id, schema));
  }
  const kinds = {};
  const generated = join(m.dir, "dist", "generated", "registry.js");
  if (existsSync(generated)) {
    const registry = await import(pathToFileURL(generated).href);
    for (const k of registry.kindTable ?? []) {
      kinds[k.kind] = k.versions;
    }
    for (const v of registry.valueEntries ?? []) {
      (vocabularies[`registry:${v.domain}`] ??= []).push(v.value);
    }
    for (const key of Object.keys(vocabularies)) {
      if (key.startsWith("registry:")) {
        vocabularies[key] = [...new Set(vocabularies[key])].sort();
      }
    }
  }
  const apiVersions = Object.fromEntries(
    (policy.apiVersions ?? []).map((r) => [
      r.apiVersion,
      { ...r, retires: apiVersionRetirement(r) },
    ]),
  );
  return {
    report: "heniochos/package-report@1",
    package: m.name,
    version: m.version,
    graph: { part: m.row.part, kind: m.row.kind, tier: m.row.tier },
    engines: m.manifest.engines?.node ?? null,
    runtimes: [...(policy.runtimes ?? ["node"])].sort(),
    entries,
    asyncExports: [...(policy.asyncExports ?? [])].sort(),
    schemas: sorted(schemas),
    vocabularies: sorted(vocabularies),
    kinds: sorted(kinds),
    safetyDefaults: sorted(policy.safetyDefaults ?? {}),
    upcasters: [...(policy.upcasters ?? [])],
    migrations: [...(policy.migrations ?? [])],
    apiVersions: sorted(apiVersions),
    releases: sorted(policy.releases ?? {}),
  };
}

/** Every generated API file ({ path → text }), each package's reports, and policy findings. */
export async function generateApi(root = REPO_ROOT) {
  const files = new Map();
  const surfaces = new Map();
  const findings = [];
  const subpathReports = new Set();
  for (const m of productMembers(root)) {
    const { policy, findings: pf } = readPolicy(root, m.dir);
    findings.push(...pf);
    const entries = {};
    for (const { entry, types } of entryPoints(m.manifest)) {
      const dts = types ? resolve(m.dir, types) : null;
      if (!dts || !existsSync(dts)) {
        throw new Error(`${m.rel} is not built`);
      }
      entries[entry] = entryReport(dts, m.dir, { name: m.name, entry });
      files.set(rel(root, join(m.dir, reportFile(entry))), json(entries[entry]));
      if (m.name === `${SCOPE}/contracts` && entry !== ".") {
        subpathReports.add(rel(root, join(m.dir, reportFile(entry))));
      }
    }
    const pkg = await packageReport(m, policy, Object.keys(entries));
    files.set(rel(root, join(m.dir, PACKAGE_REPORT)), json(pkg));
    const deprecations = collectDeprecations(root, m.dir);
    files.set(rel(root, join(m.dir, REGISTRY)), renderRegistry(m.name, deprecations));
    surfaces.set(m.name, { dir: rel(root, m.dir), pkg, entries, policy, deprecations });
  }
  return { files, surfaces, findings, subpathReports };
}

/** Committed generated API files: the reports and the registry (never the hand-written policy). */
function committed(root) {
  return productMembers(root).flatMap((m) =>
    (existsSync(join(m.dir, API_DIR)) ? readdirSync(join(m.dir, API_DIR)) : [])
      .filter((f) => f.endsWith(".api.json") || f === "deprecations.json")
      .map((f) => rel(root, join(m.dir, API_DIR, f))),
  );
}

/** The report gate: a missing report (a `contracts` subpath's under REQ-DX-113), drift, or an orphan. */
export async function checkApi(root = REPO_ROOT) {
  const { files, findings, subpathReports } = await generateApi(root);
  for (const [path, text] of files) {
    if (!existsSync(join(root, path))) {
      findings.push(
        finding(subpathReports.has(path) ? "REQ-DX-113" : "REQ-DX-167", "api-report-missing", path),
      );
    } else if (readFileSync(join(root, path), "utf8") !== text) {
      findings.push(finding("REQ-DX-167", "api-report-drift", path));
    }
  }
  for (const path of committed(root)) {
    if (!files.has(path)) {
      findings.push(finding("REQ-DX-167", "api-report-orphaned", path));
    }
  }
  return findings;
}

export async function writeApi(root = REPO_ROOT) {
  const { files, findings } = await generateApi(root);
  for (const path of committed(root)) {
    if (!files.has(path)) {
      rmSync(join(root, path));
    }
  }
  for (const [path, text] of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return { written: [...files.keys()], findings };
}

/**
 * Over the composed build: each product package's packed artifact carries its committed API files
 * byte for byte, and its packed declarations equal the ones the reports were generated from, so the
 * committed reports are the reports of what was packed (REQ-POS-325: published with each release).
 */
export function checkPacked(root, artifacts) {
  const out = [];
  const byName = new Map(artifacts.map((a) => [a.name, a]));
  for (const m of productMembers(root)) {
    const a = byName.get(m.name);
    if (!a) {
      continue;
    }
    const entries = new Map(readTar(a.path).map((e) => [e.name.replace(/^package\//, ""), e.body]));
    for (const path of committed(root).filter((p) => p.startsWith(`${m.rel}/`))) {
      const inPackage = path.slice(m.rel.length + 1);
      if (!entries.has(inPackage)) {
        out.push(finding("REQ-POS-325", "report-not-packed", path));
      } else if (!entries.get(inPackage).equals(readFileSync(join(root, path)))) {
        out.push(finding("REQ-POS-325", "packed-report-differs", path));
      }
    }
    for (const [name, body] of entries) {
      if (!/^dist\/.*\.d\.(m|c)?ts$/.test(name)) {
        continue;
      }
      const local = join(m.dir, name);
      if (!existsSync(local) || !body.equals(readFileSync(local))) {
        out.push(finding("REQ-POS-325", "packed-declarations-differ", `${m.rel}/${name}`));
      }
    }
  }
  return out;
}

/**
 * REQ-DX-129 over the reports: no public signature references an effect system, TypeBox, zod,
 * Effect or a Node stream, and only the exports a package's policy declares return promises (each
 * waits on the caller's work), so decisions and folds stay synchronous.
 */
export function checkPublicSignatures(surfaces) {
  const out = [];
  for (const s of surfaces.values()) {
    const declared = new Set(s.policy.asyncExports ?? []);
    const seen = new Set();
    for (const [entry, r] of Object.entries(s.entries)) {
      const path = `${s.dir}/${reportFile(entry)}`;
      const text = json(r);
      for (const [name, e] of Object.entries(r.exports)) {
        const at = lineOf(text, `"${name}": {`);
        if (e.leaks) {
          out.push(finding("REQ-DX-129", "public-signature-leak", path, at));
        }
        if (e.async) {
          seen.add(name);
        }
        if (e.async && !declared.has(name)) {
          out.push(finding("REQ-DX-129", "async-export-undeclared", path, at));
        }
      }
    }
    for (const name of declared) {
      if (!seen.has(name)) {
        out.push(finding("REQ-DX-129", "async-export-stale", `${s.dir}/${POLICY}`));
      }
    }
  }
  return out;
}

export const apiReportsCheck = {
  async run({ root, artifacts = [] }) {
    const findings = [...(await checkApi(root)), ...checkPacked(root, artifacts)];
    return {
      findings,
      details: { packages: productMembers(root).length, artifacts: artifacts.length },
    };
  },
};
export const publicSignaturesCheck = {
  run: async ({ root }) => ({
    findings: checkPublicSignatures((await generateApi(root)).surfaces),
  }),
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({
    options: { root: { type: "string" }, write: { type: "boolean" } },
  });
  const root = values.root ? resolve(values.root) : REPO_ROOT;
  const { findings, written } = values.write
    ? await writeApi(root)
    : { findings: await checkApi(root), written: null };
  for (const f of findings) {
    console.log(`  ${f.rule} ${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`);
  }
  console.log(
    written
      ? `api: wrote ${written.length} file(s)`
      : `api: ${findings.length ? `${findings.length} finding(s)` : "no drift"}`,
  );
  process.exit(findings.length ? 1 : 0);
}
