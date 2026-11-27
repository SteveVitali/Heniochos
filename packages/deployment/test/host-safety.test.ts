// T85a AC6 (deliverable 7): nothing this ticket adds reads or resolves the real home directory. A
// source scan of the kit's closure, the adopter, the example, the packed loop's script and this
// ticket's tests finds no `homedir` or `userInfo` identifier, no `process.env` reference and no string
// or template literal that starts with `~`. The packed test names `HOME` and `XDG_*` only as keys of
// the fresh environment it builds, and gives that environment to every child it starts. A census of
// the file system over the adopter's run, rooted at `/`, records no path outside the injected home.
// With a `homedir()` call put into the adopter, the scan fails. This file is not a target of the scan.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createBareLoop, createLoopFixture } from "@heniochos/testkit";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { HOME, adopt } from "./adopter.js";
import { fsCensus } from "./fakes.js";

const TARGETS = [
  "test/kit.ts",
  "test/adopter.ts",
  "test/fakes.ts",
  "test/fixtures/profiles.fixture.ts",
  "test/fixtures/packed-loop.mjs",
  "test/kit.test.ts",
  "test/packed.test.ts",
  "test/docs.test.ts",
  "../../examples/platform/local.ts",
];
const CHILD_CALLS = new Set(["execFileSync", "execFile", "execSync", "exec", "spawn", "spawnSync"]);
const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const parse = (file: string, text: string) =>
  ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
const named = (node: ts.Node | undefined, text: string) =>
  node !== undefined && ts.isIdentifier(node) && node.text === text;

/** Each way `text` reaches for the real home: a home lookup, the environment or a `~` path. */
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
  visit(parse(file, text));
  return out.map((f) => `${file}: ${f}`);
}

/** `HOME` or `XDG_*` named outside the fresh environment's keys, and each child started without it. */
function envProblems(text: string): string[] {
  const out: string[] = [];
  let children = 0;
  const isFreshKey = (node: ts.Node) =>
    ts.isPropertyAssignment(node.parent) &&
    node.parent.name === node &&
    ts.isVariableDeclaration(node.parent.parent.parent) &&
    named(node.parent.parent.parent.name, "ENV");
  const isFresh = (value: ts.Expression) =>
    named(value, "ENV") ||
    (ts.isObjectLiteralExpression(value) &&
      value.properties.some((p) => ts.isSpreadAssignment(p) && named(p.expression, "ENV")) &&
      value.properties.every(
        (p) => ts.isSpreadAssignment(p) || p.name?.getText() === "COPYFILE_DISABLE",
      ));
  const visit = (node: ts.Node): void => {
    const isEnvName =
      (ts.isIdentifier(node) || ts.isStringLiteral(node)) && /^(?:HOME|XDG_\w+)$/u.test(node.text);
    if (isEnvName && !isFreshKey(node)) {
      out.push(`names ${node.text}`);
    }
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      CHILD_CALLS.has(node.expression.text)
    ) {
      children += 1;
      const options = node.arguments.find(ts.isObjectLiteralExpression);
      const env = options?.properties.find((p) => p.name?.getText() === "env");
      if (!env || !ts.isPropertyAssignment(env) || !isFresh(env.initializer)) {
        out.push(`a ${node.expression.text} child without the fresh environment`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(parse("packed.test.ts", text));
  return children >= 3 ? out : [...out, `${children} children`];
}

describe("host safety: nothing reads the real home (T85a AC6)", () => {
  it("finds no home lookup, environment read or ~ path in any target", () => {
    expect(TARGETS.flatMap((file) => homeReaches(file, read(file)))).toEqual([]);
  });

  it("names HOME and XDG_* only as the fresh environment's keys, and gives it to every child", () => {
    expect(envProblems(read("test/packed.test.ts"))).toEqual([]);
    const packed = read("test/packed.test.ts");
    const leaked = packed.replace("env: ENV,", "env: { ...process.env },");
    expect(leaked).not.toBe(packed);
    expect(envProblems(leaked)).toEqual(["a execFileSync child without the fresh environment"]);
  });

  it("records no path outside the injected home over the adopter's run on the bare loop", async () => {
    const census = fsCensus("/");
    const run = async () => {
      const fixture = createLoopFixture();
      const adoption = await adopt();
      const loop = createBareLoop(fixture.config, {
        ...fixture.seams,
        ...fixture.deps,
        ...adoption,
      });
      return (await loop.run(fixture.task, { maxSteps: 4 })).outcome;
    };
    const outcome = await run().finally(() => census.restore());
    expect(outcome).toBe("completed");
    const paths = census.opened().map((entry) => entry.slice(entry.indexOf(" ") + 1));
    expect(paths.filter((p) => p !== HOME && !p.startsWith(`${HOME}/`))).toEqual([]);
  });

  it("fails the scan with a homedir() call, an environment read or a ~ path in the adopter", () => {
    const adopter = read("test/adopter.ts");
    const mutants = [
      [
        'import { homedir } from "node:os";\nexport const home = homedir();\n',
        "identifier homedir",
      ],
      ["export const home = process.env.HOME;\n", "process.env"],
      ['export const home = "~/.heniochos";\n', "literal ~/.heniochos"],
    ];
    for (const [mutant, finding] of mutants) {
      expect(homeReaches("test/adopter.ts", adopter + mutant)).toContain(
        `test/adopter.ts: ${finding}`,
      );
    }
  });
});
