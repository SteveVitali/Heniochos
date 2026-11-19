// T34 AC8 (REQ-OBS-303's placement; SD-065; ADR-146; spec §2.4 invariant 1, read with the
// `package-graph.csv` contracts row): the canonical accounting functions sit in `contracts`, and a
// static check finds no I/O and no runtime import but the package's own modules (TypeBox is the only
// third-party one allowed) in them. Their built entry points also import with every ambient access
// stubbed to throw and touch none. `budget`'s unchanged re-export is checked in `packages/budget`.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { DIST, PACKAGE_DIR, fixture, runNode } from "./support/node.js";

const MODULES = [
  "src/arithmetic.ts",
  "src/values.ts",
  "src/timing.ts",
  "src/model/usage.ts",
  "src/model/requests.ts",
];
/** Globals through which a module could reach a file, the network, a process, a clock, randomness, a timer or stdio. */
const AMBIENT = new Set([
  "process",
  "fetch",
  "require",
  "module",
  "globalThis",
  "global",
  "window",
  "self",
  "Date",
  "performance",
  "setTimeout",
  "setInterval",
  "setImmediate",
  "queueMicrotask",
  "console",
  "crypto",
  "Deno",
  "Bun",
  "XMLHttpRequest",
  "WebSocket",
  "Worker",
  "eval",
  "Function",
]);

function scan(file: string): { imports: string[]; ambient: string[]; dynamic: number } {
  const sf = ts.createSourceFile(
    file,
    readFileSync(`${PACKAGE_DIR}${file}`, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const out = { imports: [] as string[], ambient: [] as string[], dynamic: 0 };
  const visit = (n: ts.Node): void => {
    if (
      (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) &&
      n.moduleSpecifier &&
      ts.isStringLiteral(n.moduleSpecifier)
    ) {
      out.imports.push(n.moduleSpecifier.text);
    }
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
      out.dynamic += 1;
    }
    if (
      ts.isIdentifier(n) &&
      AMBIENT.has(n.text) &&
      !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) &&
      !(ts.isPropertyAssignment(n.parent) && n.parent.name === n)
    ) {
      out.ambient.push(n.text);
    }
    if (ts.isPropertyAccessExpression(n) && n.getText(sf) === "Math.random") {
      out.ambient.push("Math.random");
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

describe("the accounting functions are pure contract functions in contracts (AC8)", () => {
  for (const file of MODULES) {
    it(`${file}: imports only contracts' own modules, and names no I/O, clock, randomness or timer`, () => {
      const { imports, ambient, dynamic } = scan(file);
      expect(imports.length).toBeGreaterThan(0);
      for (const spec of imports) {
        expect(spec === "typebox" || spec.startsWith("./") || spec.startsWith("../"), spec).toBe(
          true,
        );
        if (spec !== "typebox") {
          expect(
            resolve(dirname(`${PACKAGE_DIR}${file}`), spec).startsWith(`${PACKAGE_DIR}src/`),
            spec,
          ).toBe(true);
        }
      }
      expect(ambient).toEqual([]);
      expect(dynamic).toBe(0);
    });
  }

  it("the check is live: it flags an ambient global, a built-in and a computed import", () => {
    const probe = (text: string) => {
      const sf = ts.createSourceFile("probe.ts", text, ts.ScriptTarget.Latest, true);
      const found: string[] = [];
      const visit = (n: ts.Node): void => {
        if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
          found.push(n.moduleSpecifier.text);
        }
        if (ts.isIdentifier(n) && AMBIENT.has(n.text)) {
          found.push(n.text);
        }
        if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
          found.push("import()");
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
      return found;
    };
    expect(
      probe('import { readFileSync } from "node:fs"; const t = Date.now(); await import(x);'),
    ).toEqual(["node:fs", "Date", "import()"]);
  });

  it("every refusal and violation code the modules emit is in ACCOUNTING_REFUSAL_CODES, and every listed code is emitted", async () => {
    const { ACCOUNTING_REFUSAL_CODES } = await import("../src/index.js");
    const text = MODULES.map((f) => readFileSync(`${PACKAGE_DIR}${f}`, "utf8")).join("\n");
    const emitted = new Set(
      [
        ...text.matchAll(/refusal\(\s*"([a-z_]+)"/gu),
        ...text.matchAll(/"contracts\/([a-z_]+)"/gu),
        ...text.matchAll(/`contracts\/\$\{r\.code\}`/gu),
      ]
        .map((m) => m[1])
        .filter((c): c is string => c !== undefined),
    );
    expect(
      [...emitted].filter((c) => !(ACCOUNTING_REFUSAL_CODES as readonly string[]).includes(c)),
    ).toEqual([]);
    expect(ACCOUNTING_REFUSAL_CODES.filter((c) => !emitted.has(c))).toEqual([]);
  });

  it("the built root and model entry points import under ambient denial and touch nothing", () => {
    const model = new URL("model/index.js", DIST).href;
    const body = `let error = null; try { await import(${JSON.stringify(DIST)}); await import(${JSON.stringify(model)}); } catch (e) { error = e.message; } console.log(JSON.stringify({ error, ...globalThis.__ambient.restore() }));`;
    const r = runNode(body, { preload: fixture("deny-ambient.mjs") });
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({ error: null, touched: [], added: [], listeners: [] });
  }, 30_000);
});
