// FIX.7 AC6 (ADR-392; REQ-ARCH-1301 as a part), as ADR-461 amends it (FIX.24): no production path uses
// `model`'s script (`scriptModelClient`, `scriptedToolCall`, `ScriptModelOptions`), and one binds
// SD-188's composed slot, `ModelRouteRequest.wrapper`: `reference-agent`'s `productionRun`, once, to
// `controlledClient`, which its own file declares at the top level. The scan reads `packages/sdk/src/**`, `packages/sdk/child/**` and every `.ts`,
// `.mts`, `.js` and `.mjs` file of `packages/reference-agent` outside `test/`, `dist/` and
// `node_modules/` with the TypeScript syntax tree, so comments are not read. The one read it admits is
// `request.wrapper` in `model-route.ts`'s `buildModelRoute`. Its in-memory mutants each fail it:
// M5, `reference-agent`'s composition deps gaining `wrapper: createModelClient`; M6, `live.ts` calling
// `ns.scriptModelClient` through a namespace import, which a named-import check misses; and, in
// `production.ts`, a second binding, one outside `productionRun`, one to any other value, and a
// `controlledClient` declared anywhere but at the top level.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const SLOT = "wrapper";
const NAMES = new Set(["scriptModelClient", "scriptedToolCall", "ScriptModelOptions"]);
const CODE = /\.(?:ts|mts|js|mjs)$/u;
const ROUTE = "packages/sdk/src/defaults/model-route.ts";
const ENGINE = "packages/reference-agent/src/engine.ts";
const LIVE = "packages/sdk/src/defaults/live.ts";
/** The one admitted binding (ADR-461): its file, the function it is in, and the function it binds. */
const PRODUCTION = "packages/reference-agent/src/production.ts";
const BINDER = "productionRun";
const CLIENT = "controlledClient";
const read = (path) => readFileSync(join(REPO_ROOT, path), "utf8");

/** The code files under `dir`, by repository path, less `skip`; links, dot entries and `node_modules` are not entered. */
function walk(dir, skip = new Set()) {
  return readdirSync(join(REPO_ROOT, dir), { withFileTypes: true }).flatMap((d) => {
    const path = `${dir}/${d.name}`;
    if (
      d.isSymbolicLink() ||
      d.name.startsWith(".") ||
      d.name === "node_modules" ||
      skip.has(path)
    ) {
      return [];
    }
    if (d.isDirectory()) {
      return walk(path, skip);
    }
    return CODE.test(d.name) ? [path] : [];
  });
}
const TREE = () => [
  ...walk("packages/sdk/src"),
  ...walk("packages/sdk/child"),
  ...walk(
    "packages/reference-agent",
    new Set(["packages/reference-agent/test", "packages/reference-agent/dist"]),
  ),
];

/** A member or binding name's text: an identifier, a string literal, or a computed string literal. */
const nameOf = (n) => {
  if (n && (ts.isIdentifier(n) || ts.isStringLiteralLike(n))) {
    return n.text;
  }
  return n && ts.isComputedPropertyName(n) && ts.isStringLiteralLike(n.expression)
    ? n.expression.text
    : undefined;
};
const within = (node, fn) => {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isFunctionDeclaration(p) && p.name?.text === fn) {
      return true;
    }
  }
  return false;
};
const assigned = (node) =>
  ts.isBinaryExpression(node.parent) &&
  node.parent.left === node &&
  node.parent.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
  node.parent.operatorToken.kind <= ts.SyntaxKind.LastAssignment;

/** Whether `node` is `wrapper: controlledClient` or a call of it, inside `productionRun`. */
const bindsClient = (node) => {
  const value = ts.isPropertyAssignment(node) ? node.initializer : undefined;
  const named = value && ts.isCallExpression(value) ? value.expression : value;
  return named !== undefined && ts.isIdentifier(named) && named.text === CLIENT
    ? within(node, BINDER)
    : false;
};
/** Whether `node` declares `controlledClient` other than by a top-level `const` or function. */
const redeclares = (node) => {
  const declares =
    ts.isVariableDeclaration(node) ||
    ts.isFunctionDeclaration(node) ||
    ts.isParameter(node) ||
    ts.isBindingElement(node) ||
    ts.isImportSpecifier(node);
  if (!declares || nameOf(node.name) !== CLIENT) {
    return false;
  }
  const isConst =
    ts.isVariableDeclaration(node) &&
    (node.parent.flags & ts.NodeFlags.Const) !== 0 &&
    ts.isSourceFile(node.parent.parent.parent);
  return !isConst && !(ts.isFunctionDeclaration(node) && ts.isSourceFile(node.parent));
};

/** One file's findings, each `path:line: what`, and how often the admitted read and binding were seen. */
function scan(path, text) {
  const found = [];
  let admitted = 0;
  let bound = 0;
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const at = (node, what) =>
    found.push(
      `${path}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}: ${what}`,
    );
  const visit = (node) => {
    const member =
      ts.isPropertyAssignment(node) ||
      ts.isShorthandPropertyAssignment(node) ||
      ts.isMethodDeclaration(node) ||
      ts.isGetAccessorDeclaration(node) ||
      ts.isSetAccessorDeclaration(node);
    if (member && ts.isObjectLiteralExpression(node.parent) && nameOf(node.name) === SLOT) {
      if (path === PRODUCTION && bound === 0 && bindsClient(node)) {
        bound += 1;
      } else {
        at(node, "binds wrapper: an object-literal member");
      }
    }
    if (path === PRODUCTION && redeclares(node)) {
      at(node, `declares ${CLIENT} off the top level`);
    }
    if (
      ts.isBindingElement(node) &&
      [node.propertyName, node.name].some((n) => nameOf(n) === SLOT)
    ) {
      at(node, "binds wrapper: a destructured binding");
    }
    const access = ts.isPropertyAccessExpression(node)
      ? node.name.text
      : ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)
        ? node.argumentExpression.text
        : undefined;
    if (access === SLOT) {
      if (assigned(node)) {
        at(node, "binds wrapper: a property assignment");
      } else if (
        path === ROUTE &&
        within(node, "buildModelRoute") &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === "request"
      ) {
        admitted += 1;
      } else {
        at(node, "reads wrapper");
      }
    }
    // Identifiers (specifiers, `ns.scriptModelClient`, type references) and string literals (`ns["…"]`).
    if ((ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && NAMES.has(node.text)) {
      at(node, `names ${node.text}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return { found, admitted, bound };
}

describe("no production path uses the script, and one binds the slot (FIX.7 AC6; ADR-461)", () => {
  it("finds no use of the script in the read tree, and the one admitted read and the one admitted binding once each", () => {
    const files = TREE();
    for (const f of [ROUTE, LIVE, ENGINE, PRODUCTION, "packages/sdk/child/sidecar.mjs"]) {
      expect(files).toContain(f);
    }
    expect(files.filter((f) => /^packages\/reference-agent\/(?:test|dist)\//u.test(f))).toEqual([]);
    const scanned = files.map((f) => scan(f, read(f)));
    expect(scanned.flatMap((s) => s.found)).toEqual([]);
    expect(scanned.reduce((n, s) => n + s.admitted, 0)).toBe(1);
    expect(scanned.reduce((n, s) => n + s.bound, 0)).toBe(1);
  });

  it("finds each listed form, and reads no comment", () => {
    const text = [
      "const a = { wrapper: f };",
      "const b = { wrapper };",
      'const c = { "wrapper": f };',
      "x.wrapper = f;",
      'x["wrapper"] = f;',
      "const { wrapper: d } = x;",
      'import { scriptedToolCall } from "@heniochos/model";',
      'export { type ScriptModelOptions } from "@heniochos/model";',
      'ns["scriptModelClient"](c, d, []);',
      "// wrapper, scriptModelClient",
    ].join("\n");
    expect(scan("fixture.ts", text).found).toEqual([
      "fixture.ts:1: binds wrapper: an object-literal member",
      "fixture.ts:2: binds wrapper: an object-literal member",
      "fixture.ts:3: binds wrapper: an object-literal member",
      "fixture.ts:4: binds wrapper: a property assignment",
      "fixture.ts:5: binds wrapper: a property assignment",
      "fixture.ts:6: binds wrapper: a destructured binding",
      "fixture.ts:7: names scriptedToolCall",
      "fixture.ts:8: names ScriptModelOptions",
      "fixture.ts:9: names scriptModelClient",
    ]);
  });

  it("fails M5: reference-agent's composition deps gaining wrapper: createModelClient", () => {
    const text = read(ENGINE);
    const at = "fetch: bindings.fetch,";
    expect(text.split(at)).toHaveLength(2);
    const mutant = text.replace(at, `${at}\n        wrapper: createModelClient,`);
    expect(scan(ENGINE, mutant).found).toEqual([
      expect.stringMatching(
        /^packages\/reference-agent\/src\/engine\.ts:\d+: binds wrapper: an object-literal member$/u,
      ),
    ]);
  });

  const ONE = `wrapper: ${CLIENT}(controls)`;
  const BINDS = "binds wrapper: an object-literal member";
  it.each([
    ["a second binding in productionRun", ONE, `${ONE}, ...{ ${ONE} }`, BINDS],
    ["its value the default client", ONE, "wrapper: model.createModelClient", BINDS],
    ["its value a member of the configuration", ONE, "wrapper: runs.wrapper", "reads wrapper"],
    ["its value an inline function", ONE, `wrapper: (c, d) => ${CLIENT}(controls)(c, d)`, BINDS],
    ["its value chosen", ONE, `wrapper: runs ? ${CLIENT}(controls) : ${CLIENT}`, BINDS],
    ["a binding outside productionRun", undefined, `const x = { ${ONE} };`, BINDS],
    ["the name taken by a parameter", undefined, `const f = (${CLIENT}) => 1;`, "declares"],
    ["the name imported", undefined, `import { ${CLIENT} } from "./other.js";`, "declares"],
  ])("fails production.ts with %s", (_name, at, text, what) => {
    const source = read(PRODUCTION);
    expect(source.split(ONE)).toHaveLength(2);
    expect(scan(PRODUCTION, source)).toEqual({ found: [], admitted: 0, bound: 1 });
    const mutant = at === undefined ? `${source}\n${text}\n` : source.replace(at, text);
    expect(scan(PRODUCTION, mutant).found.join("\n")).toContain(what);
  });

  it("fails the same binding in any other file", () => {
    const mutant = `${read(ENGINE)}\nfunction ${BINDER}() {\n  return { ${ONE} };\n}\n`;
    expect(scan(ENGINE, mutant)).toMatchObject({
      found: [expect.stringContaining(BINDS)],
      bound: 0,
    });
  });

  it("fails M6: live.ts calling ns.scriptModelClient through a namespace import", () => {
    const mutant = `import * as ns from "@heniochos/model";\n${read(LIVE)}\nns.scriptModelClient(undefined as never, undefined as never, []);\n`;
    expect(scan(LIVE, mutant).found).toEqual([
      expect.stringMatching(
        /^packages\/sdk\/src\/defaults\/live\.ts:\d+: names scriptModelClient$/u,
      ),
    ]);
  });
});
