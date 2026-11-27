// REQ-POS-1308's LV-11 check (T90b deliverable 4; ADR-289): C0 ships no vector index over code. It reads
// every workspace member whose package-graph.csv row is tier C0, joined by package name, and finds:
// - a listed package in the manifest's shipped dependencies (`dependencies`, `peerDependencies`,
//   `optionalDependencies`; `devDependencies` do not ship), or in the member's runtime closure in the
//   committed lock, from the importer's non-dev edges that `buildClosure` gives (`dependency`);
// - in product source (src/, without tests), an import of a listed package (static, dynamic, `require`
//   or type-only), or a file or exported declaration whose name a listed pattern matches (`module`).
// A corpus cannot be known statically, so any vector-index package or module in a C0 package's shipped
// graph fails: "over code" read conservatively, for REC.2. There is no allow list: a code-retrieval
// part is admissible only after the recorded experiment REQ-POS-1308 names, a later round's change.
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import ts from "typescript";
import { buildClosure, readInputs } from "../admission/closure.mjs";
import { SCOPE, finding, lineOf, rel, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { CODE_FILE, packageOf, scanSource } from "./imports.mjs";
import { readGraph } from "./rules.mjs";

const RULE = "REQ-POS-1308";
export const CODES = Object.freeze({
  dependency: "vector-index-dependency",
  module: "vector-index-module",
});
/** The listed packages, each with its basis: vector-index, approximate-nearest-neighbour and embedding-store libraries. */
export const VECTOR_PACKAGES = Object.freeze([
  { name: "hnswlib-node", basis: "HNSW approximate-nearest-neighbour index (native bindings)" },
  { name: "hnswlib-wasm", basis: "HNSW approximate-nearest-neighbour index (WebAssembly)" },
  { name: "faiss-node", basis: "FAISS vector-similarity index bindings" },
  { name: "usearch", basis: "USearch approximate-nearest-neighbour index" },
  { name: "voy-search", basis: "WebAssembly vector-similarity search index" },
  { name: "vectra", basis: "local file-backed vector database" },
  { name: "vectordb", basis: "LanceDB embedded vector database (earlier package name)" },
  { name: "@lancedb/lancedb", basis: "LanceDB embedded vector database" },
  { name: "chromadb", basis: "Chroma embedding-store client" },
  { name: "@qdrant/js-client-rest", basis: "Qdrant vector-database client" },
  { name: "@pinecone-database/pinecone", basis: "Pinecone vector-database client" },
  { name: "weaviate-client", basis: "Weaviate vector-database client" },
  { name: "@zilliz/milvus2-sdk-node", basis: "Milvus vector-database client" },
  { name: "sqlite-vec", basis: "SQLite vector-search extension" },
  { name: "sqlite-vss", basis: "SQLite vector-similarity-search extension" },
  { name: "pgvector", basis: "Postgres vector-type and similarity-index helpers" },
]);
/**
 * The name patterns, each with its basis, over a product file's base name and its exported declaration
 * names. They name an index, a store or a nearest-neighbour search, never a bare vector, so testkit's
 * `vectors.ts` and `*_VECTORS`, and contracts' `vector`, `boundedVector`, `AccountVector` and
 * `BudgetVector`, are not matched.
 */
export const VECTOR_PATTERNS = Object.freeze([
  { pattern: /vector[-_]?(?:index|store|db|search)/iu, basis: "a vector index, store or search" },
  { pattern: /embeddings?[-_]?(?:index|store)/iu, basis: "an embedding index or store" },
  { pattern: /hnsw|faiss/iu, basis: "an HNSW or FAISS index" },
  {
    pattern: /(?:^|[-_.])ann[-_]?index|A(?:nn|NN)Index/u,
    basis: "an approximate-nearest-neighbour index",
  },
  { pattern: /nearest[-_]?neighbou?rs?/iu, basis: "a nearest-neighbour search" },
]);
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;
const SHIPPED = ["dependencies", "peerDependencies", "optionalDependencies"];
const listed = new Set(VECTOR_PACKAGES.map((p) => p.name));
const matches = (name) => VECTOR_PATTERNS.some((p) => p.pattern.test(name));

/** Product source of a package: src/, without its tests (rules.mjs's `productFiles` filter, re-stated). */
const productFiles = (dir) =>
  (existsSync(join(dir, "src")) ? walk(join(dir, "src")) : []).filter(
    (f) => CODE_FILE.test(f) && !f.endsWith(".d.ts") && !TEST_FILE.test(f),
  );

/** Every exported declaration's name in `text`, with its position. */
export function exportedNames(text, fileName) {
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const at = (node) => {
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    return { line: line + 1, column: character + 1 };
  };
  const add = (id) => id && ts.isIdentifier(id) && out.push({ name: id.text, ...at(id) });
  for (const s of sf.statements) {
    const exported = ts.getModifiers?.(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isExportDeclaration(s) && s.exportClause && ts.isNamedExports(s.exportClause)) {
      s.exportClause.elements.forEach((e) => add(e.name));
    } else if (exported && ts.isVariableStatement(s)) {
      s.declarationList.declarations.forEach((d) => add(d.name));
    } else if (exported && "name" in s) {
      add(s.name);
    }
  }
  return out;
}

/** The runtime closure of `importer` in the lock: every artifact reached from it by a non-dev edge, then by any edge onward. */
function runtimeClosure(closure, importer) {
  const from = new Map();
  for (const e of closure.edges) {
    from.set(e.from, [...(from.get(e.from) ?? []), e]);
  }
  const seen = new Set();
  const queue = (from.get(`importer:${importer}`) ?? []).filter((e) => e.kind !== "dev");
  while (queue.length) {
    const e = queue.shift();
    if (!seen.has(e.to)) {
      seen.add(e.to);
      queue.push(...(from.get(e.to) ?? []));
    }
  }
  return closure.artifacts.filter((a) => seen.has(a.id));
}

/** REQ-POS-1308 over the C0 members of the workspace at `root`: the manifest, lock and module clauses (`clauses` names those run, for the tests' mutants). */
export function checkVectorIndex(root, clauses = ["manifest", "lock", "module"]) {
  const c0 = new Set(
    readGraph(root)
      .filter((r) => r.tier === "C0")
      .map((r) => `${SCOPE}/${r.package}`),
  );
  const inputs = readInputs(root);
  const closure = buildClosure(inputs);
  const out = [];
  const members = listMembers(root).filter((m) => c0.has(m.name));
  for (const m of members) {
    const manifest = rel(root, join(m.dir, "package.json"));
    const text = readFileSync(join(m.dir, "package.json"), "utf8");
    for (const kind of clauses.includes("manifest") ? SHIPPED : []) {
      for (const name of Object.keys(m.manifest[kind] ?? {}).filter((n) => listed.has(n))) {
        out.push(finding(RULE, CODES.dependency, manifest, lineOf(text, `"${name}"`)));
      }
    }
    const locked = clauses.includes("lock") ? runtimeClosure(closure, m.rel) : [];
    for (const a of locked.filter((x) => listed.has(x.name))) {
      const key = `${a.name}@${a.version}`;
      const line =
        lineOf(inputs.lockText, `\n  ${key}:`) ?? lineOf(inputs.lockText, `\n  '${key}':`);
      out.push(finding(RULE, CODES.dependency, "pnpm-lock.yaml", line === null ? null : line + 1));
    }
    for (const file of clauses.includes("module") ? productFiles(m.dir) : []) {
      const path = rel(root, file);
      const source = readFileSync(file, "utf8");
      const imports = scanSource(source, file).imports.filter(
        (i) => i.specifier !== null && listed.has(packageOf(i.specifier)),
      );
      const names = exportedNames(source, file).filter((n) => matches(n.name));
      if (matches(basename(file))) {
        out.push(finding(RULE, CODES.module, path, 1, 1));
      }
      for (const p of [...imports, ...names]) {
        out.push(finding(RULE, CODES.module, path, p.line, p.column));
      }
    }
  }
  return { findings: out, members: members.length };
}

export const vectorIndexCheck = {
  async run({ root }) {
    const { findings, members } = checkVectorIndex(root);
    return {
      findings,
      details: { members, packages: VECTOR_PACKAGES.length, patterns: VECTOR_PATTERNS.length },
    };
  },
};
