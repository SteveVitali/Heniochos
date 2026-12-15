import "../no-network.js";
// T100's static public-import check (direction 3; ADR-393), standing in for AC3's census clause; the
// composition census at run time is compose's, unchanged. It follows `../scan.test.ts`' AST form
// (T95) under REQ-PLAT-411's public-only rule, over every module of `test/legs/`: each import is a
// literal specifier, and is `sdk`'s or `testkit`'s public entry, vitest or typescript, a `node:`
// built-in, a module of `test/legs/`, a named support module of this package's tests, or the
// package's own entry, `src/index.ts`. No part's internal path, no deep entry, no other module.
// - **The mutant:** a private import by relative path, by deep entry or of the package's internal
//   module, and a computed dynamic import, each fail the check.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const LEGS = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC = ["@heniochos/sdk", "@heniochos/testkit", "vitest", "typescript"];
/** The test support the driver composes over; each imports public entries only, as its header says. */
const SUPPORT = ["no-network", "support", "composed-world", "flow-support"].map((m) =>
  resolve(LEGS, `../${m}.js`),
);
const ENTRY = resolve(LEGS, "../../src/index.js");

/** Every module specifier `text` imports or re-exports; a computed dynamic import is `<computed>`. */
function specifiers(file: string, text: string): string[] {
  const out: string[] = [];
  const visit = (node: ts.Node) => {
    const isModule = ts.isImportDeclaration(node) || ts.isExportDeclaration(node);
    if (isModule && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      out.push(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [first] = node.arguments;
      out.push(first && ts.isStringLiteral(first) ? first.text : "<computed>");
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return out;
}
/** The check's findings over `sources` (path under `test/legs/`, text). */
function check(sources: readonly (readonly [string, string])[]): string[] {
  const findings: string[] = [];
  for (const [path, text] of sources) {
    for (const s of specifiers(path, text)) {
      const local = resolve(LEGS, dirname(path), s);
      const inside = s.startsWith(".") && !relative(LEGS, local).startsWith("..");
      const named = s.startsWith(".") && [...SUPPORT, ENTRY].includes(local);
      if (!PUBLIC.includes(s) && !s.startsWith("node:") && !inside && !named) {
        findings.push(`non-public-import ${path} ${s}`);
      }
    }
  }
  return findings;
}
const SOURCES = () =>
  readdirSync(LEGS, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.(?:ts|mjs)$/u.test(f))
    .map((f) => [f, readFileSync(join(LEGS, f), "utf8")] as const);

describe("the static public-import check over test/legs (T100, direction 3)", () => {
  it("finds every import of the harness public, and a mutant private import fails it", () => {
    const sources = SOURCES();
    // The walk reaches the harness and `cases/`; later inserts add modules (ADR-394).
    expect(sources.map(([f]) => f).sort()).toEqual(
      expect.arrayContaining([
        "cases/case-set.test.ts",
        "cases/case-set.ts",
        "catalogue.test.ts",
        "catalogue/generate.mjs",
        "driver.test.ts",
        "driver.ts",
        "public-import.test.ts",
        "seam-check.test.ts",
        "seams.ts",
      ]),
    );
    expect(check(sources)).toEqual([]);
    const mutant = (text: string) => check([...sources, ["mutant.ts", text]]);
    expect(mutant('import { x } from "../../../sdk/src/defaults/live.js";')).toEqual([
      "non-public-import mutant.ts ../../../sdk/src/defaults/live.js",
    ]);
    expect(mutant('export { x } from "@heniochos/sdk/dist/defaults/live.js";')).toHaveLength(1);
    expect(mutant('import { x } from "../../src/engine.js";')).toHaveLength(1);
    expect(mutant('import { x } from "../headless-support.js";')).toHaveLength(1);
    expect(mutant("const m = await import(name);")).toEqual([
      "non-public-import mutant.ts <computed>",
    ]);
  });
});
