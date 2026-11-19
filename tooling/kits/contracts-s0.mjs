// `contracts` S0, static dependency isolation (REQ-KRN-221's first stage), run from the testkit and CI
// side (REQ-ARCH-913; spec §2.4 invariants 1 and 5; ADR-045). `testkit` depends on `contracts`, so
// `contracts` can take no dependency or devDependency on `testkit`, and CI runs this stage over it:
// - manifest: TypeBox is the one runtime dependency (no optional, peer or bundled dependency);
// - imports: product source imports its own modules, TypeBox and the pure built-in list of
//   REQ-ARCH-113's check (one source), never an I/O built-in, another package or a computed specifier;
// - import side effects, read from source: no top-level expression statement, control flow or
//   `await`, and no assignment, update or `delete` evaluated at import (deferred bodies excluded);
// - import side effects, probed: the built modules are imported in a child process under T2's
//   ambient-denial preload. A denied access, an added global, process listener or active handle, a
//   changed built-in prototype, or a failed import is attributed to the first module, in dependency
//   order, whose own import shows it.
// The direction check keeps the edge one-way: `testkit` names no first-party package outside its
// graph `deps` and no third-party runtime dependency, and no package in its graph-dependency closure
// names `testkit` in any dependency field.
import { existsSync, readFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { SCOPE, finding, isInside, rel, run, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { ALLOWED } from "../scan/contracts-boundary.mjs";
import { CODE_FILE, scanSource } from "../scan/imports.mjs";
import { readGraph } from "../scan/rules.mjs";

const R = "REQ-ARCH-913";
const TESTKIT = `${SCOPE}/testkit`;
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;
const DEP_FIELDS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
const RUNTIME_FIELDS = [
  "optionalDependencies",
  "peerDependencies",
  "bundleDependencies",
  "bundledDependencies",
];
/** T2's ambient-denial preload, one source (as the release gates use T2's code-generation trap). */
export const AMBIENT_TRAP = fileURLToPath(
  new URL("../../packages/contracts/test/fixtures/deny-ambient.mjs", import.meta.url),
);

/** 1-based line of `"key"` after the first `"field"` of a manifest's text (the field's own line when key is null). */
function keyLine(text, field, key = null) {
  const at = text.indexOf(`"${field}"`);
  const i = key == null || at < 0 ? at : text.indexOf(`"${key}"`, at);
  return i < 0 ? null : text.slice(0, i).split("\n").length;
}

function manifestFindings(root, dir) {
  const path = join(dir, "package.json");
  const text = readFileSync(path, "utf8");
  const m = JSON.parse(text);
  const out = [];
  const F = (field, key) =>
    out.push(
      finding(R, "runtime-dependency-beyond-typebox", rel(root, path), keyLine(text, field, key)),
    );
  for (const name of Object.keys(m.dependencies ?? {})) {
    if (name !== "typebox") {
      F("dependencies", name);
    }
  }
  for (const field of RUNTIME_FIELDS) {
    const v = m[field];
    if (v === true) {
      F(field);
    } else {
      for (const name of Array.isArray(v) ? v : Object.keys(v ?? {})) {
        F(field, name);
      }
    }
  }
  return out;
}

/** The finding code for one import specifier of `file`, or null when the import is allowed. */
function importCode(dir, file, s) {
  if (s == null) {
    return "non-literal-import";
  }
  if (s.startsWith(".")) {
    return isInside(dir, resolve(dirname(file), s)) ? null : "relative-import-leaves-package";
  }
  if (ALLOWED.test(s)) {
    return null;
  }
  return isBuiltin(s) ? "io-import" : "dependency-import";
}

function importFindings(root, dir, file, text) {
  const out = [];
  for (const imp of scanSource(text, file).imports) {
    const code = importCode(dir, file, imp.specifier);
    if (code) {
      out.push(finding(R, code, rel(root, file), imp.line, imp.column));
    }
  }
  return out;
}

const isAssignment = (k) => k >= ts.SyntaxKind.FirstAssignment && k <= ts.SyntaxKind.LastAssignment;
const isUpdate = (n) =>
  (ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) &&
  (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken);
const isStatic = (m) => m.modifiers?.some((k) => k.kind === ts.SyntaxKind.StaticKeyword) === true;
/** The written target of an assignment, update or `delete`. */
const targetOf = (n) =>
  ts.isBinaryExpression(n) ? n.left : ts.isDeleteExpression(n) ? n.expression : n.operand;
/** True for `this.a.b` and `this[k]`: in code evaluated at import, `this` is the class being defined. */
const onThis = (n) => {
  while (
    ts.isPropertyAccessExpression(n) ||
    ts.isElementAccessExpression(n) ||
    ts.isParenthesizedExpression(n) ||
    ts.isNonNullExpression(n)
  ) {
    n = n.expression;
  }
  return n.kind === ts.SyntaxKind.ThisKeyword;
};

/**
 * Statements and expressions that run when a module is imported and change state outside it: a
 * top-level statement that runs only for its effect (an expression statement, control flow), and an
 * assignment, update, `delete` or `await` evaluated at import. Calls in initializers and in class
 * static blocks are left to the probe; writes to the class being defined (`this`) are its own.
 */
export function sideEffectFindings(root, file, text) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const F = (node) => {
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    out.push(finding(R, "import-side-effect", rel(root, file), line + 1, character + 1));
  };
  const classParts = (node) => {
    for (const h of node.heritageClauses ?? []) {
      h.types.forEach((t) => expr(t.expression));
    }
    for (const m of node.members) {
      if (m.name && ts.isComputedPropertyName(m.name)) {
        expr(m.name.expression);
      }
      if (ts.isPropertyDeclaration(m) && isStatic(m) && m.initializer) {
        expr(m.initializer);
      }
      if (ts.isClassStaticBlockDeclaration(m)) {
        ts.forEachChild(m.body, expr);
      }
    }
  };
  // Evaluated at import: a function's body (and its parameters' defaults) is deferred until a call.
  function expr(node) {
    if (ts.isFunctionLike(node)) {
      return;
    }
    if (ts.isClassLike(node)) {
      return classParts(node);
    }
    const writes =
      (ts.isBinaryExpression(node) && isAssignment(node.operatorToken.kind)) ||
      isUpdate(node) ||
      ts.isDeleteExpression(node);
    if (ts.isAwaitExpression(node) || (writes && !onThis(targetOf(node)))) {
      return F(node);
    }
    ts.forEachChild(node, expr);
  }
  function statements(list) {
    let prologue = true;
    for (const st of list) {
      if (prologue && ts.isExpressionStatement(st) && ts.isStringLiteral(st.expression)) {
        continue;
      }
      prologue = false;
      if (
        ts.isImportDeclaration(st) ||
        ts.isImportEqualsDeclaration(st) ||
        ts.isExportDeclaration(st) ||
        ts.isInterfaceDeclaration(st) ||
        ts.isTypeAliasDeclaration(st) ||
        ts.isFunctionDeclaration(st) ||
        ts.isEmptyStatement(st)
      ) {
        continue;
      }
      if (ts.isVariableStatement(st)) {
        expr(st.declarationList);
      } else if (ts.isClassDeclaration(st)) {
        classParts(st);
      } else if (ts.isEnumDeclaration(st)) {
        expr(st);
      } else if (ts.isExportAssignment(st)) {
        expr(st.expression);
      } else if (ts.isModuleDeclaration(st)) {
        let body = st.body;
        while (body && ts.isModuleDeclaration(body)) {
          body = body.body;
        }
        if (body) {
          statements(body.statements);
        }
      } else {
        F(st);
      }
    }
  }
  statements(sf.statements);
  return out;
}

/** The built modules (`dist/**\/*.js`), each after the in-package modules it imports. */
export function builtModules(dir) {
  const files = walk(join(dir, "dist"))
    .filter((f) => /\.m?js$/.test(f))
    .sort();
  const known = new Set(files);
  const order = [];
  const deps = new Map();
  const visit = (f) => {
    if (deps.has(f)) {
      return;
    }
    deps.set(f, []);
    for (const imp of scanSource(readFileSync(f, "utf8"), f).imports) {
      const target = imp.specifier?.startsWith(".") ? resolve(dirname(f), imp.specifier) : null;
      if (target && known.has(target)) {
        deps.get(f).push(target);
        visit(target);
      }
    }
    order.push(f);
  };
  files.forEach(visit);
  return { order, deps };
}

// The probe: denied accesses, added globals and listeners from the preload's report, plus the active
// handles and built-in prototype properties the import left behind. It exits on its own (a handle a
// module left open would otherwise keep it alive).
const PROTOS =
  "[Object, Array, Function, String, Number, Boolean, Symbol, Promise, Map, Set, WeakMap, RegExp, Error, Date].map((c) => c.prototype).concat([Math, JSON, Reflect])";
const probeScript = (urls) => `
const protos = ${PROTOS};
const props = () => protos.map((p) => new Map(Reflect.ownKeys(p).map((k) => [k, Object.getOwnPropertyDescriptor(p, k)])));
const same = (a, b) => a && b && a.value === b.value && a.get === b.get && a.set === b.set;
const handles = process.getActiveResourcesInfo();
const before = props();
let failed = false;
for (const url of ${JSON.stringify(urls)}) { try { await import(url); } catch { failed = true; } }
const after = props();
const prototypes = after.flatMap((m, i) => [...m].filter(([k, d]) => !same(d, before[i].get(k))).map(([k]) => String(k)));
const left = process.getActiveResourcesInfo();
for (const h of handles) { const i = left.indexOf(h); if (i >= 0) left.splice(i, 1); }
const report = { failed, ...globalThis.__ambient.restore(), handles: left, prototypes };
process.stdout.write(JSON.stringify(report), () => process.exit(0));
`;

/**
 * What importing `files` (in order, in one fresh process under the preload) did, as effect labels. A
 * probe that ends without its report (a module exited, crashed or hung at import) is `probe-error`,
 * itself an effect; a missing preload is an error, never a pass.
 */
export function probeImports(dir, files, { trap = AMBIENT_TRAP } = {}) {
  if (!existsSync(trap)) {
    throw new Error("the ambient-denial preload is missing");
  }
  const r = run(
    process.execPath,
    [
      "--import",
      pathToFileURL(trap).href,
      "--input-type=module",
      "-e",
      probeScript(files.map((f) => pathToFileURL(f).href)),
    ],
    { cwd: dir, timeout: 30_000 },
  );
  let report;
  try {
    report = JSON.parse(r.stdout);
  } catch {
    return ["probe-error"];
  }
  return [
    ...(report.failed ? ["import-failed"] : []),
    ...report.touched,
    ...report.added.map((g) => `global:${g}`),
    ...report.listeners.map((l) => `listener:${l}`),
    ...report.handles.map((h) => `handle:${h}`),
    ...report.prototypes.map((p) => `prototype:${p}`),
  ];
}

/** Probe findings: one probe of every module; only when it shows an effect, one probe per module to attribute it (`rule` names the requirement; T8's gate reuses it). */
export function probeFindings(root, dir, rule = R) {
  const { order, deps } = builtModules(dir);
  if (!order.length || !probeImports(dir, order).length) {
    return { findings: [], modules: order.length };
  }
  const effects = new Map(order.map((f) => [f, probeImports(dir, [f])]));
  const findings = [];
  for (const f of order) {
    const own = effects.get(f);
    if (!own.length || deps.get(f).some((d) => effects.get(d).length)) {
      continue;
    }
    const src = f
      .replace(`${join(dir, "dist")}/`, `${join(dir, "src")}/`)
      .replace(/\.(m?)js$/, ".$1ts");
    const code = own.every((e) => e === "import-failed") ? "import-failed" : "import-side-effect";
    findings.push(finding(rule, code, rel(root, existsSync(src) ? src : f)));
  }
  return { findings, modules: order.length };
}

/** The S0 findings for the `contracts` package at `dir`, and the number of built modules probed. */
export function runContractsS0(root, dir = join(root, "packages", "contracts")) {
  const findings = manifestFindings(root, dir);
  for (const file of walk(join(dir, "src")).filter(
    (f) => CODE_FILE.test(f) && !f.endsWith(".d.ts") && !TEST_FILE.test(f),
  )) {
    const text = readFileSync(file, "utf8");
    findings.push(
      ...importFindings(root, dir, file, text),
      ...sideEffectFindings(root, file, text),
    );
  }
  const probe = probeFindings(root, dir);
  return { findings: [...findings, ...probe.findings], modules: probe.modules };
}

/** The package names a graph row's `deps` lists (tier qualifiers such as `@C1` dropped). */
const graphDeps = (row) =>
  (row?.deps ?? "")
    .split(";")
    .map((d) => d.trim().split("@")[0])
    .filter(Boolean);

/** The testkit edge is one-way: testkit's own edges are its graph deps, and nothing it depends on depends on it. */
export function checkTestkitDirection(root) {
  const rows = new Map(readGraph(root).map((r) => [r.package, r]));
  const members = new Map(listMembers(root).map((m) => [m.name, m]));
  const testkit = members.get(TESTKIT);
  if (!testkit) {
    return [finding(R, "testkit-missing", "packages/testkit/package.json")];
  }
  const out = [];
  const manifestText = (m) => readFileSync(join(m.dir, "package.json"), "utf8");
  const declared = new Set(graphDeps(rows.get("testkit")).map((p) => `${SCOPE}/${p}`));
  const text = manifestText(testkit);
  for (const field of DEP_FIELDS) {
    for (const name of Object.keys(testkit.manifest[field] ?? {})) {
      const code = name.startsWith(`${SCOPE}/`)
        ? declared.has(name)
          ? null
          : "testkit-undeclared-edge"
        : field === "devDependencies"
          ? null
          : "testkit-third-party-runtime";
      if (code) {
        out.push(finding(R, code, `${testkit.rel}/package.json`, keyLine(text, field, name)));
      }
    }
  }
  const closure = new Set();
  const stack = graphDeps(rows.get("testkit"));
  while (stack.length) {
    const p = stack.pop();
    if (!closure.has(p)) {
      closure.add(p);
      stack.push(...graphDeps(rows.get(p)));
    }
  }
  for (const p of [...closure].sort()) {
    const m = members.get(`${SCOPE}/${p}`);
    for (const field of m ? DEP_FIELDS : []) {
      if (m.manifest[field]?.[TESTKIT] !== undefined) {
        out.push(
          finding(
            R,
            "testkit-dependency-cycle",
            `${m.rel}/package.json`,
            keyLine(manifestText(m), field, TESTKIT),
          ),
        );
      }
    }
  }
  return out;
}

export const contractsS0Check = {
  run({ root }) {
    const dir = join(root, "packages", "contracts");
    if (!existsSync(join(dir, "dist", "index.js"))) {
      throw new Error("contracts is not built");
    }
    const { findings, modules } = runContractsS0(root, dir);
    return { findings, details: { stage: "S0", part: "contracts", modules } };
  },
};
export const testkitDirectionCheck = {
  run: ({ root }) => ({ findings: checkTestkitDirection(root) }),
};
