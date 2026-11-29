import "./no-network.js";
// T94a AC6 (deliverable 6): nothing this ticket adds reaches for the real home or the environment. A
// source scan of its new `src` and `child` files, in `sdk` and `keystore`, finds no `homedir` or
// `userInfo` identifier, no `process.env` reference and no string or template literal that starts with
// `~`. With a `homedir()` call put into the policy-file reader, the scan fails. This file is not a target.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const TARGETS = [
  "src/defaults/sidecar.ts",
  "src/defaults/placement.ts",
  "src/defaults/policy-files.ts",
  "child/sidecar.mjs",
  "test/fixtures/mutant-sidecar.child.mjs",
  "../keystore/src/sidecar.ts",
];
const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const named = (node: ts.Node | undefined, text: string) =>
  node !== undefined && ts.isIdentifier(node) && node.text === text;

/** Each way `text` reaches for the real home: a home lookup, the environment or a `~` path (T85a's scan). */
function homeReaches(file: string, text: string): string[] {
  const out: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isIdentifier(node) && (node.text === "homedir" || node.text === "userInfo")) {
      out.push(`identifier ${node.text}`);
    }
    const isEnvMember =
      (ts.isPropertyAccessExpression(node) && node.name.text === "env") ||
      (ts.isElementAccessExpression(node) &&
        ts.isStringLiteral(node.argumentExpression) &&
        node.argumentExpression.text === "env");
    const isDestructured =
      ts.isVariableDeclaration(node) &&
      ts.isObjectBindingPattern(node.name) &&
      named(node.initializer, "process") &&
      node.name.elements.some((e) => (e.propertyName ?? e.name).getText() === "env");
    if ((isEnvMember && named(node.expression, "process")) || isDestructured) {
      out.push("process.env");
    }
    if ((ts.isStringLiteralLike(node) || ts.isTemplateHead(node)) && node.text.startsWith("~")) {
      out.push(`literal ${node.text}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return out.map((f) => `${file}: ${f}`);
}

describe("the host-safety scan of this ticket's new files (T94a AC6)", () => {
  it("finds no home lookup, no environment read and no ~ path", () => {
    expect(TARGETS.flatMap((t) => homeReaches(t, read(t)))).toEqual([]);
  });

  it("fails with a homedir() call put into the policy-file reader", () => {
    const reader = "src/defaults/policy-files.ts";
    const mutant = `${read(reader)}\nimport { homedir } from "node:os";\nexport const home = () => homedir();\n`;
    expect(homeReaches(reader, mutant)).toContain(`${reader}: identifier homedir`);
  });
});
