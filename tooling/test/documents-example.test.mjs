// T60a deliverable 4 (ADR-214): the documents example declares its parse deadline. Read with the TypeScript
// parser, never run: `examples/documents/frontmatter.ts` builds its one parser with an explicit
// `deadlineMs` inside the knob's range and off its declared default, and its parses, each held to that
// deadline, leave at least MARGIN_MS under the cap `runInChild` puts on the child that runs the example.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const EXAMPLE = "examples/documents/frontmatter.ts";
/** What the child needs beside the parses: its start, its module loads, each worker's start and the bare loop (ADR-214). */
const MARGIN_MS = 20_000;
const read = (path) => readFileSync(join(REPO_ROOT, path), "utf8");
const nodes = (path, text, keep) => {
  const out = [];
  const visit = (n) => (keep(n) && out.push(n), ts.forEachChild(n, visit));
  visit(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true));
  return out;
};
const ms = (n) => (n && ts.isNumericLiteral(n) ? Number(n.text.replaceAll("_", "")) : undefined);
const named = (n, name) => ts.isIdentifier(n) && n.text === name;
/** The knob's declared maximum and default: `knob("deadlineMs", maximum, default)` in documents-yaml's source. */
const [KNOB] = nodes(
  "index.ts",
  read("packages/documents-yaml/src/index.ts"),
  (n) =>
    ts.isCallExpression(n) && named(n.expression, "knob") && n.arguments[0]?.text === "deadlineMs",
);
const [MAXIMUM, DEFAULT] = [ms(KNOB?.arguments[1]), ms(KNOB?.arguments[2])];
/** runInChild's cap: the `timeout` of the one spawn in tooling/graph/example-run.mjs's `runInChild`. */
const [CAP] = nodes(
  "example-run.mjs",
  read("tooling/graph/example-run.mjs"),
  (n) =>
    ts.isPropertyAssignment(n) &&
    named(n.name, "timeout") &&
    n.parent.parent.getText().startsWith("spawnSync(") &&
    ts.findAncestor(n, (a) => ts.isFunctionDeclaration(a) && a.name?.text === "runInChild"),
).map((n) => ms(n.initializer));

/** Why the example's deadline is wrong, or nothing. */
function check(text) {
  const [make, ...more] = nodes(
    EXAMPLE,
    text,
    (n) => ts.isCallExpression(n) && named(n.expression, "createYamlParser"),
  );
  if (
    !make ||
    more.length ||
    !ts.isVariableDeclaration(make.parent) ||
    !ts.isObjectLiteralExpression(make.arguments[0])
  ) {
    return ["the example builds no single parser from an object literal"];
  }
  const members = [...make.arguments[0].properties].reverse();
  const last = members.find((m) => ts.isSpreadAssignment(m) || named(m.name, "deadlineMs"));
  const deadline =
    last && !ts.isSpreadAssignment(last) && ts.isPropertyAssignment(last)
      ? ms(last.initializer)
      : undefined;
  if (deadline === undefined) {
    return ["the parser states no literal deadlineMs of its own"];
  }
  if (deadline === DEFAULT) {
    return ["the parser's deadlineMs is the declared default"];
  }
  if (!(deadline >= 1 && deadline <= MAXIMUM)) {
    return ["the parser's deadlineMs is outside the knob's range"];
  }
  const parser = make.parent.name.getText();
  const parses = nodes(
    EXAMPLE,
    text,
    (n) =>
      ts.isCallExpression(n) &&
      ts.isPropertyAccessExpression(n.expression) &&
      named(n.expression.expression, parser) &&
      ["parse", "check"].includes(n.expression.name.text),
  ).length;
  const spare = CAP - parses * deadline;
  return spare >= MARGIN_MS
    ? []
    : [
        `${parses} parses at ${deadline} ms leave ${spare} ms under the ${CAP} ms cap, below ${MARGIN_MS}`,
      ];
}

describe("the documents example's declared deadline (ADR-214)", () => {
  it("reads the knob's range and default and the runner's cap, and the example's two parses leave the stated margin", () => {
    expect({ MAXIMUM, DEFAULT, CAP }, "each is read from its source").toEqual({
      MAXIMUM: expect.any(Number),
      DEFAULT: expect.any(Number),
      CAP: expect.any(Number),
    });
    expect(check(read(EXAMPLE))).toEqual([]);
  });

  it("fails a dropped deadline, the declared default, and a deadline that leaves less than the margin", () => {
    const text = read(EXAMPLE);
    const [declared] = /deadlineMs: [\d_]+/.exec(text) ?? [""];
    expect(declared, "the example states its deadline").not.toBe("");
    expect(check(text.replace(new RegExp(`,\\s*${declared}`), ""))).toEqual([
      "the parser states no literal deadlineMs of its own",
    ]);
    expect(check(text.replace(declared, `deadlineMs: ${DEFAULT}`))).toEqual([
      "the parser's deadlineMs is the declared default",
    ]);
    expect(check(text.replace(declared, "deadlineMs: 25_000"))).toEqual([
      `2 parses at 25000 ms leave ${CAP - 50_000} ms under the ${CAP} ms cap, below ${MARGIN_MS}`,
    ]);
    expect(check(text.replace(declared, "deadlineMs: 60_001"))).toEqual([
      "the parser's deadlineMs is outside the knob's range",
    ]);
  });
});
