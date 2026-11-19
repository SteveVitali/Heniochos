// T34a deliverable 4: the guard that keeps the documents kit's parsers clear of their deadline. It reads
// every TypeScript file under `test/` with the TypeScript AST. Each `createYamlParser` call must take
// its deadline from the test bound set (`bounds.ts`), except the four deadline cases and the kit's
// `construct`, which builds from the runner's configuration and never parses. A read of `YAML_DEFAULTS`
// that builds no parser is not a call, so it passes. The kit never imports this file.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { YAML_DEFAULTS } from "@heniochos/documents-yaml";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { TEST_BOUNDS, withTestDeadline } from "./bounds.js";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const FILES: Readonly<Record<string, string>> = Object.fromEntries(
  readdirSync(DIR, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".ts"))
    .sort()
    .map((f) => [f, readFileSync(`${DIR}${f}`, "utf8")]),
);
/** The five calls that keep their own deadline (T34a deliverable 2), each found exactly once. */
const EXCEPTED = [
  "cases.ts ample",
  "cases.ts quick",
  "cases.ts short",
  "kit.ts construct",
  "kit.ts knob deadlineMs",
];
const RANGE = { min: 30_000, max: 60_000 } as const;
const OWN = new Set(["TEST_BOUNDS", "withTestDeadline"]);

const unwrap = (e: ts.Expression): ts.Expression =>
  ts.isParenthesizedExpression(e) ||
  ts.isAsExpression(e) ||
  ts.isSatisfiesExpression(e) ||
  ts.isNonNullExpression(e)
    ? unwrap(e.expression)
    : e;
const isName = (e: ts.Node, name: string): boolean => ts.isIdentifier(e) && e.text === name;
const keyOf = (n: ts.Node | undefined): string | undefined =>
  n && (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isNumericLiteral(n)) ? n.text : undefined;
const stringIn = (o: ts.ObjectLiteralExpression, key: string): string | undefined =>
  o.properties.flatMap((p) =>
    ts.isPropertyAssignment(p) && keyOf(p.name) === key && ts.isStringLiteral(p.initializer)
      ? [p.initializer.text]
      : [],
  )[0];
const ancestors = (n: ts.Node): ts.Node[] => (n.parent ? [n.parent, ...ancestors(n.parent)] : []);

/** True when `e` gives a parser the test deadline; otherwise why not. */
function deadlineOf(e: ts.Expression, helperChecked: boolean): true | string {
  const x = unwrap(e);
  if (isName(x, "TEST_BOUNDS")) {
    return true;
  }
  if (ts.isCallExpression(x) && isName(x.expression, "withTestDeadline")) {
    return helperChecked || "withTestDeadline does not keep the test deadline";
  }
  if (!ts.isObjectLiteralExpression(x)) {
    return `its configuration \`${x.getText()}\` is not the test bound set`;
  }
  for (const m of [...x.properties].reverse()) {
    if (ts.isSpreadAssignment(m)) {
      return (
        isName(unwrap(m.expression), "TEST_BOUNDS") ||
        `its deadline comes from \`...${m.expression.getText()}\``
      );
    }
    const key = keyOf(m.name);
    if (key === undefined) {
      return "a computed member may set its deadline";
    }
    if (key !== "deadlineMs") {
      continue;
    }
    const v = ts.isPropertyAssignment(m) ? unwrap(m.initializer) : undefined;
    return (
      (v !== undefined &&
        ts.isPropertyAccessExpression(v) &&
        isName(unwrap(v.expression), "TEST_BOUNDS") &&
        v.name.text === "deadlineMs") ||
      `its deadline is \`${m.getText()}\``
    );
  }
  return "no member sets its deadline";
}

/** The deadline case a call belongs to, if it is one of the five named sites. */
function exceptionOf(file: string, call: ts.CallExpression): string | undefined {
  const up = ancestors(call);
  if (
    file === "cases.ts" &&
    ts.isVariableDeclaration(call.parent) &&
    ts.isIdentifier(call.parent.name) &&
    ["quick", "short", "ample"].includes(call.parent.name.text) &&
    up.some(
      (a) =>
        ts.isObjectLiteralExpression(a) &&
        stringIn(a, "id") === "bounds-untrusted-work-in-a-terminable-worker",
    )
  ) {
    return `cases.ts ${call.parent.name.text}`;
  }
  if (
    file === "kit.ts" &&
    up.some(
      (a) =>
        ts.isPropertyAssignment(a) &&
        keyOf(a.name) === "observe" &&
        ts.isObjectLiteralExpression(a.parent) &&
        stringIn(a.parent, "name") === "deadlineMs",
    )
  ) {
    return "kit.ts knob deadlineMs";
  }
  // `construct: (config) => createYamlParser(config)` in the `kit` object: it builds from the runner's configuration.
  const fn = call.parent;
  const member =
    ts.isArrowFunction(fn) &&
    fn.body === call &&
    ts.isPropertyAssignment(fn.parent) &&
    keyOf(fn.parent.name) === "construct" &&
    ts.isVariableDeclaration(fn.parent.parent.parent) &&
    isName(fn.parent.parent.parent.name, "kit");
  const param = member ? fn.parameters[0]?.name : undefined;
  return file === "kit.ts" &&
    param &&
    ts.isIdentifier(param) &&
    call.arguments.length === 1 &&
    isName(call.arguments[0] as ts.Node, param.text)
    ? "kit.ts construct"
    : undefined;
}

/** Findings for the test bound set's own declaration: the declared defaults with a deadline in range. */
function boundFindings(sf: ts.SourceFile): string[] {
  const decl = sf.statements
    .flatMap((s) => (ts.isVariableStatement(s) ? [...s.declarationList.declarations] : []))
    .find((d) => isName(d.name, "TEST_BOUNDS"));
  let init = decl?.initializer && unwrap(decl.initializer);
  if (
    init &&
    ts.isCallExpression(init) &&
    init.expression.getText() === "Object.freeze" &&
    init.arguments.length === 1
  ) {
    init = unwrap(init.arguments[0] as ts.Expression);
  }
  if (!init || !ts.isObjectLiteralExpression(init)) {
    return ["bounds.ts: TEST_BOUNDS is not an object literal"];
  }
  const [spread, deadline, ...rest] = init.properties;
  if (
    !spread ||
    !ts.isSpreadAssignment(spread) ||
    !isName(unwrap(spread.expression), "YAML_DEFAULTS") ||
    !deadline ||
    !ts.isPropertyAssignment(deadline) ||
    keyOf(deadline.name) !== "deadlineMs" ||
    rest.length
  ) {
    return ["bounds.ts: TEST_BOUNDS is not `{ ...YAML_DEFAULTS, deadlineMs }`"];
  }
  const ms = ts.isNumericLiteral(deadline.initializer)
    ? Number(deadline.initializer.text.replaceAll("_", ""))
    : Number.NaN;
  return ms >= RANGE.min && ms <= RANGE.max
    ? []
    : [
        `bounds.ts: the test deadline ${deadline.initializer.getText()} is outside ${RANGE.min}–${RANGE.max} ms`,
      ];
}

/** Every parser call under `test/`, checked or excepted, with a finding for each one off the test bound and each alias the guard cannot follow. */
function guard(files: Readonly<Record<string, string>>) {
  const findings: string[] = [];
  const excepted: string[] = [];
  const checked: Record<string, number> = {};
  const trees = Object.entries(files).map(
    ([file, text]) =>
      [file, ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)] as const,
  );
  const bounds = trees.find(([f]) => f === "bounds.ts")?.[1];
  if (!bounds) {
    findings.push("bounds.ts: missing");
  } else {
    findings.push(...boundFindings(bounds));
  }
  const helper = bounds?.statements
    .flatMap((s) => (ts.isVariableStatement(s) ? [...s.declarationList.declarations] : []))
    .find((d) => isName(d.name, "withTestDeadline"))?.initializer;
  const body =
    helper && ts.isArrowFunction(unwrap(helper))
      ? (unwrap(helper) as ts.ArrowFunction).body
      : undefined;
  const helperChecked = body !== undefined && !ts.isBlock(body) && deadlineOf(body, false) === true;
  for (const [file, sf] of trees) {
    const where = (n: ts.Node) =>
      `${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`;
    const factory = new Set<string>();
    const visit = (n: ts.Node): void => {
      if (ts.isImportSpecifier(n)) {
        const imported = (n.propertyName ?? n.name).text;
        if (imported === "createYamlParser") {
          factory.add(n.name.text);
        }
        const from = n.parent.parent.parent.moduleSpecifier;
        if (
          (OWN.has(n.name.text) || OWN.has(imported)) &&
          (imported !== n.name.text || !ts.isStringLiteral(from) || from.text !== "./bounds.js")
        ) {
          findings.push(`${where(n)} ${n.getText()} is not the test bound set`);
        }
      } else if (
        (ts.isVariableDeclaration(n) ||
          ts.isFunctionDeclaration(n) ||
          ts.isParameter(n) ||
          ts.isBindingElement(n)) &&
        n.name &&
        ts.isIdentifier(n.name) &&
        OWN.has(n.name.text) &&
        file !== "bounds.ts"
      ) {
        findings.push(`${where(n)} declares its own ${n.name.text}`);
      } else if (
        ts.isCallExpression(n) &&
        ((ts.isIdentifier(n.expression) && factory.has(n.expression.text)) ||
          (ts.isPropertyAccessExpression(n.expression) &&
            n.expression.name.text === "createYamlParser"))
      ) {
        const site = exceptionOf(file, n);
        if (site) {
          excepted.push(site);
        } else {
          checked[file] = (checked[file] ?? 0) + 1;
          const d = n.arguments[0]
            ? deadlineOf(n.arguments[0], helperChecked)
            : "it has no configuration";
          if (d !== true) {
            findings.push(`${where(n)} a parser whose subject is not the deadline: ${d}`);
          }
        }
        n.arguments.forEach(visit);
        return;
      } else if (ts.isIdentifier(n) && factory.has(n.text) && !ts.isImportSpecifier(n.parent)) {
        findings.push(`${where(n)} the parser factory is used where the guard cannot follow it`);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return { findings, excepted: excepted.sort(), checked };
}

/** `files` with `from` replaced once in `file`, failing when `from` is not there (a mutation never runs vacuously). */
/**
 * `text` without its whitespace and its trailing commas (a comma before `)`, `]` or `}`), with each kept
 * character's offset in `text`: a read that a reformat cannot change (T65a, BM-TEST-01).
 */
function squeeze(text: string): { text: string; at: number[] } {
  const isSpace = (c: string | undefined): boolean => c !== undefined && /\s/u.test(c);
  const chars: string[] = [];
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (isSpace(text[i])) {
      continue;
    }
    if (text[i] === ",") {
      let next = i + 1;
      while (isSpace(text[next])) {
        next++;
      }
      if (text[next] !== undefined && ")]}".includes(text[next] as string)) {
        continue;
      }
    }
    chars.push(text[i] as string);
    at.push(i);
  }
  return { text: chars.join(""), at };
}
/** `text` with its first occurrence of `from`, read squeezed, replaced by `to`; null when there is none. */
function replaceSqueezed(text: string, from: string, to: string): string | null {
  const anchor = squeeze(from).text;
  const body = squeeze(text);
  const start = body.text.indexOf(anchor);
  if (start < 0) {
    return null;
  }
  const first = body.at[start] ?? 0;
  const last = body.at[start + anchor.length - 1] ?? 0;
  return text.slice(0, first) + to + text.slice(last + 1);
}
function mutate(file: string, from: string, to: string): Record<string, string> {
  const mutated = replaceSqueezed(FILES[file] ?? "", from, to);
  expect(mutated !== null, `${file} contains ${from}`).toBe(true);
  return { ...FILES, [file]: mutated ?? "" };
}

describe("the documents kit's parser deadlines (T34a)", () => {
  it("builds every parser whose subject is not the deadline at the test bound set", () => {
    const { findings, excepted, checked } = guard(FILES);
    expect(findings).toEqual([]);
    expect(excepted).toEqual(EXCEPTED);
    for (const file of ["cases.ts", "kit.ts"]) {
      expect(checked[file] ?? 0, file).toBeGreaterThan(0);
    }
  }, 30_000);

  it("keeps the test bound set at the declared defaults with a deadline of 30,000–60,000 ms", () => {
    expect(TEST_BOUNDS.deadlineMs).toBeGreaterThanOrEqual(RANGE.min);
    expect(TEST_BOUNDS.deadlineMs).toBeLessThanOrEqual(RANGE.max);
    expect({ ...TEST_BOUNDS }).toEqual({ ...YAML_DEFAULTS, deadlineMs: TEST_BOUNDS.deadlineMs });
    expect(
      withTestDeadline({ maxDepth: 2, ...({ deadlineMs: 1 } as object) }),
      "a case's bounds never change the test deadline",
    ).toEqual({ ...TEST_BOUNDS, maxDepth: 2 });
  });

  it("fails the shared parser put back to the declared defaults, and the caps helper put back to them", () => {
    for (const [from, to] of [
      [
        "const parser = createYamlParser(TEST_BOUNDS);",
        "const parser = createYamlParser(YAML_DEFAULTS);",
      ],
      [
        "createYamlParser(withTestDeadline(over))",
        "createYamlParser({ ...YAML_DEFAULTS, ...over })",
      ],
    ] as const) {
      const { findings } = guard(mutate("cases.ts", from, to));
      expect(findings, to).toHaveLength(1);
      expect(findings[0], to).toMatch(/^cases\.ts:\d+ a parser whose subject is not the deadline/);
    }
  }, 30_000);

  it("fails a test bound outside 30,000–60,000 ms, a deadline site out of place and a factory it cannot follow", () => {
    for (const ms of ["1_000", "29_999", "60_001"]) {
      expect(
        guard(mutate("bounds.ts", "deadlineMs: 30_000 }", `deadlineMs: ${ms} }`)).findings,
        ms,
      ).toEqual([`bounds.ts: the test deadline ${ms} is outside 30000–60000 ms`]);
    }
    expect(
      guard(mutate("bounds.ts", "deadlineMs: TEST_BOUNDS.deadlineMs", "deadlineMs: 1_000")).findings
        .length,
    ).toBeGreaterThan(0);
    expect(guard(mutate("cases.ts", "const short = ", "const brief = ")).findings).toHaveLength(1);
    expect(
      guard(
        mutate(
          "kit.ts",
          "createYamlParser(TEST_BOUNDS)",
          "((make) => make(TEST_BOUNDS))(createYamlParser)",
        ),
      ).findings,
    ).toHaveLength(1);
  }, 30_000);
});
