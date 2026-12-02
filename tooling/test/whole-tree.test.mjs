// T60a deliverable 3 (ADR-214, amending ADR-197): the guard that holds every tooling case and hook to the
// closed list of whole-tree checks (./whole-tree.mjs). It reads each module under tooling/test with the
// TypeScript parser and never runs one. Bounds resolve as vitest 5.1.0's runner does: a case takes its
// numeric third argument or a `{ timeout }` second argument, else the option of its nearest describe that
// sets one (a describe inherits its parents'), else TEST_TIMEOUT_MS; a hook takes its own second argument
// only, else the config's hookTimeout, so a describe option never reaches a hook. Calls are matched by
// their `vitest` import, never by name.
import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { TEST_TIMEOUT_MS } from "../bin/turbo.mjs";
import { REPO_ROOT, walk } from "../lib/common.mjs";
import {
  BOUNDS,
  COMPOSITION_CENSUS_TIMEOUT_MS,
  KRN_221_TIMEOUT_MS,
  REASONS,
  WHOLE_TREE,
  WHOLE_TREE_TIMEOUT_MS,
} from "./whole-tree.mjs";

const DIR = join(REPO_ROOT, "tooling", "test");
const LIST = join(DIR, "whole-tree.mjs");
/** Every module under tooling/test: the test files and the support modules whose hooks they register. */
const FILES = Object.fromEntries(
  walk(DIR)
    .filter((p) => p.endsWith(".mjs"))
    .sort()
    .map((p) => [relative(DIR, p), readFileSync(p, "utf8")]),
);
const READ = new Set(["it", "describe"]); // read, with their `.each(table)(…)` forms
const UNREAD = new Set(["test", "suite"]);
const HOOKS = new Set([
  "beforeAll",
  "afterAll",
  "beforeEach",
  "afterEach",
  "aroundAll",
  "aroundEach",
  "onTestFailed",
  "onTestFinished",
]);
/** The config's hookTimeout, which test-bound.test.mjs holds equal to TEST_TIMEOUT_MS. */
const HOOK_DEFAULT = TEST_TIMEOUT_MS;

const unwrap = (e) => (ts.isParenthesizedExpression(e) ? unwrap(e.expression) : e);
const titleOf = (n) =>
  n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n))
    ? n.text
    : (n?.getText() ?? "");
const isFn = (n) => ts.isArrowFunction(n) || ts.isFunctionExpression(n);

/** One file's cases and hooks, each with its bound ({ ms, whole } or null when unresolved), and its findings. */
function scan(file, text) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const api = new Map(); // local name → vitest export
  const spaces = new Set();
  const whole = new Map(); // local name → the named bound it imports (BOUNDS)
  const consts = new Map();
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier)) {
      const from = st.moduleSpecifier.text;
      const b = st.importClause?.namedBindings;
      if (b && ts.isNamespaceImport(b) && from === "vitest") {
        spaces.add(b.name.text);
      }
      for (const el of b && ts.isNamedImports(b) ? b.elements : []) {
        if (from === "vitest") {
          api.set(el.name.text, (el.propertyName ?? el.name).text);
        } else if (
          Object.hasOwn(BOUNDS, (el.propertyName ?? el.name).text) &&
          resolve(DIR, dirname(file), from) === LIST
        ) {
          whole.set(el.name.text, (el.propertyName ?? el.name).text);
        }
      }
    } else if (ts.isVariableStatement(st) && st.declarationList.flags & ts.NodeFlags.Const) {
      for (const d of st.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.initializer) {
          consts.set(d.name.text, d.initializer);
        }
      }
    }
  }
  const bound = (e, seen = new Set()) => {
    const x = unwrap(e);
    if (ts.isNumericLiteral(x)) {
      return { ms: Number(x.text.replaceAll("_", "")), whole: false };
    }
    if (!ts.isIdentifier(x) || seen.has(x.text)) {
      return null;
    }
    if (whole.has(x.text)) {
      const name = whole.get(x.text);
      return { ms: BOUNDS[name], whole: true, name };
    }
    return consts.has(x.text) ? bound(consts.get(x.text), seen.add(x.text)) : null;
  };
  const apiOf = (e) =>
    ts.isIdentifier(e)
      ? api.get(e.text)
      : ts.isPropertyAccessExpression(e) &&
          ts.isIdentifier(e.expression) &&
          spaces.has(e.expression.text)
        ? e.name.text
        : undefined;
  const rootOf = (e) =>
    ts.isCallExpression(e) || (ts.isPropertyAccessExpression(e) && !apiOf(e))
      ? rootOf(e.expression)
      : e;
  const isCallee = (n) => ts.isCallExpression(n.parent) && n.parent.expression === n;
  const records = [];
  const findings = [];
  const line = (n) => `${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`;
  // A test or suite call's own option: a numeric third argument, or `{ timeout }` in an options second argument.
  // An argument that is neither a function nor one of those is unresolved, since the guard cannot tell what vitest reads.
  const own = (args, at) => {
    const [, second, third] = args.map(unwrap);
    if (third && ts.isObjectLiteralExpression(third)) {
      return (findings.push(`options-third ${at}`), null);
    }
    if (third && !isFn(third)) {
      return bound(third) ?? (findings.push(`bound-unresolved ${at}`), null);
    }
    if (!second || isFn(second)) {
      return undefined;
    }
    if (!ts.isObjectLiteralExpression(second)) {
      return (findings.push(`bound-unresolved ${at}`), null);
    }
    for (const p of second.properties) {
      const key =
        ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))
          ? p.name.text
          : null;
      if (key === null) {
        return (findings.push(`bound-unresolved ${at}`), null);
      }
      if (key === "timeout") {
        return bound(p.initializer) ?? (findings.push(`bound-unresolved ${at}`), null);
      }
    }
    return undefined;
  };
  const visit = (n, path, option) => {
    if (ts.isCallExpression(n)) {
      const each =
        ts.isCallExpression(n.expression) &&
        ts.isPropertyAccessExpression(n.expression.expression) &&
        n.expression.expression.name.text === "each"
          ? n.expression.expression.expression
          : undefined;
      const name = each ? [apiOf(each)].find((x) => READ.has(x)) : apiOf(n.expression);
      if (READ.has(name) || HOOKS.has(name)) {
        const hook = HOOKS.has(name) ? name : undefined;
        const title = hook ? undefined : titleOf(n.arguments[0]);
        const at = `${file} › ${[...path, hook ?? title].join(" › ")}`;
        if (hook) {
          const b = n.arguments[1]
            ? (bound(n.arguments[1]) ?? (findings.push(`bound-unresolved ${at}`), null))
            : { ms: HOOK_DEFAULT, whole: false };
          records.push({ file, path, hook, at, bound: b });
        } else {
          const mine = own(n.arguments, at);
          if (name === "it") {
            records.push({
              file,
              path,
              title,
              at,
              bound:
                mine === null ? null : (mine ?? option ?? { ms: TEST_TIMEOUT_MS, whole: false }),
            });
          }
          if (name === "describe") {
            return n.arguments.forEach((a) => visit(a, [...path, title], mine ?? option));
          }
        }
        if (each) {
          n.expression.arguments.forEach((a) => visit(a, path, option));
        }
        return n.arguments.forEach((a) => visit(a, path, option));
      }
      const root = apiOf(rootOf(n.expression));
      if ((READ.has(root) || UNREAD.has(root)) && !isCallee(n)) {
        findings.push(`other-call ${line(n)}`);
      }
    } else if (
      ts.isIdentifier(n) &&
      [READ, UNREAD, HOOKS].some((s) => s.has(api.get(n.text))) &&
      n.parent.name !== n &&
      n.parent.propertyName !== n
    ) {
      let p = n;
      while (
        (ts.isPropertyAccessExpression(p.parent) || ts.isCallExpression(p.parent)) &&
        p.parent.expression === p
      ) {
        p = p.parent;
      }
      if (p === n || !ts.isCallExpression(p)) {
        findings.push(`other-call ${line(n)}`);
      }
    }
    ts.forEachChild(n, (c) => visit(c, path, option));
  };
  visit(sf, [], undefined);
  return { records, findings };
}

/** The findings over `files` against the closed list: each entry matched once and using the bound, nothing else using it or above the default. */
function guard(files, list = WHOLE_TREE) {
  const scans = Object.entries(files).map(([file, text]) => scan(file, text));
  const records = scans.flatMap((s) => s.records);
  const findings = scans.flatMap((s) => s.findings);
  const key = (r) => JSON.stringify([r.file, r.path, r.title ?? null, r.hook ?? null]);
  const listed = new Set();
  for (const e of list) {
    const hits = records.filter((r) => key(r) === key(e));
    hits.forEach((r) => listed.add(r));
    const at = `${e.file} › ${[...e.path, e.hook ?? e.title].join(" › ")}`;
    if (hits.length !== 1) {
      findings.push(`entry-matches-${hits.length ? "many" : "none"} ${at}`);
    } else if (hits[0].bound && !hits[0].bound.whole) {
      findings.push(`listed-without-bound ${at}`);
    } else if (hits[0].bound && hits[0].bound.name !== (e.bound ?? "WHOLE_TREE_TIMEOUT_MS")) {
      findings.push(`listed-with-another-bound ${at}`);
    }
  }
  for (const r of records.filter((x) => !listed.has(x) && x.bound)) {
    if (r.bound.whole) {
      findings.push(`unlisted-with-bound ${r.at}`);
    } else if (r.bound.ms > TEST_TIMEOUT_MS) {
      findings.push(`unlisted-above-default ${r.at}`);
    }
  }
  return { findings, records };
}

/**
 * `text` without its whitespace and its trailing commas (a comma before `)`, `]` or `}`), with each kept
 * character's offset in `text`: a read that a reformat cannot change (T65a, BM-TEST-01).
 */
function squeeze(text) {
  const isSpace = (c) => c !== undefined && /\s/u.test(c);
  const chars = [];
  const at = [];
  for (let i = 0; i < text.length; i++) {
    if (isSpace(text[i])) {
      continue;
    }
    if (text[i] === ",") {
      let next = i + 1;
      while (isSpace(text[next])) {
        next++;
      }
      if (text[next] !== undefined && ")]}".includes(text[next])) {
        continue;
      }
    }
    chars.push(text[i]);
    at.push(i);
  }
  return { text: chars.join(""), at };
}
/**
 * `FILES` with each [from, to] replaced in `file`, each `from` found exactly once (a mutation never runs
 * vacuously). `from` is matched with whitespace and trailing commas ignored, so its layout does not matter.
 */
function mutate(file, ...edits) {
  let text = FILES[file] ?? "";
  for (const [from, to] of edits) {
    const anchor = squeeze(from).text;
    const body = squeeze(text);
    const starts = [];
    for (let i = body.text.indexOf(anchor); i >= 0; i = body.text.indexOf(anchor, i + 1)) {
      starts.push(i);
    }
    expect(starts.length, `${file} holds ${from} once`).toBe(1);
    const [start] = starts;
    text = text.slice(0, body.at[start]) + to + text.slice(body.at[start + anchor.length - 1] + 1);
  }
  return { ...FILES, [file]: text };
}
const entryAt = (file, title) =>
  WHOLE_TREE.find((e) => e.file === file && (e.title ?? e.hook) === title);
const at = (e, name = e.title ?? e.hook) => `${e.file} › ${[...e.path, name].join(" › ")}`;

describe("the whole-tree bound and its closed list (ADR-214)", () => {
  it("holds every listed case and hook to the bound, and every other one at or below TEST_TIMEOUT_MS", () => {
    const { findings, records } = guard(FILES);
    expect(findings).toEqual([]);
    expect(records.filter((r) => r.bound?.whole)).toHaveLength(WHOLE_TREE.length);
    expect(records.filter((r) => r.hook).length, "the guard reads hooks").toBeGreaterThan(
      WHOLE_TREE.filter((e) => e.hook).length,
    );
    expect(WHOLE_TREE_TIMEOUT_MS).toBe(600_000);
    // ADR-267 and ADR-327: only krn-221 and the real-tree composition-census cases take a bound of their own.
    expect(KRN_221_TIMEOUT_MS).toBe(900_000);
    expect(COMPOSITION_CENSUS_TIMEOUT_MS).toBe(240_000);
    expect(WHOLE_TREE.filter((e) => e.bound).map((e) => [e.file, e.bound])).toEqual([
      ["standalone.test.mjs", "KRN_221_TIMEOUT_MS"],
      ...Array.from({ length: 4 }, () => [
        "composition-census.test.mjs",
        "COMPOSITION_CENSUS_TIMEOUT_MS",
      ]),
    ]);
  });

  it("names each entry by file, describe path, exact title or hook kind, whole-tree reason and measurement", () => {
    expect(
      new Set(WHOLE_TREE.map((e) => JSON.stringify([e.file, e.path, e.title, e.hook]))).size,
    ).toBe(WHOLE_TREE.length);
    for (const e of WHOLE_TREE) {
      expect(Object.keys(FILES), e.file).toContain(e.file);
      expect(
        Array.isArray(e.path) && e.path.length > 0 && e.path.every((p) => typeof p === "string"),
        at(e),
      ).toBe(true);
      expect(
        [typeof (e.title ?? e.hook), e.title === undefined || e.hook === undefined],
        at(e),
      ).toEqual(["string", true]);
      if (e.hook) {
        expect(HOOKS.has(e.hook), at(e)).toBe(true);
      }
      expect(
        REASONS.some((r) => e.reason.startsWith(`${r} `)),
        at(e),
      ).toBe(true);
      expect(e.measured, at(e)).toMatch(/\d ms\b.*\(.+\)/);
    }
  });

  it("fails each of the ten mutations with exactly the findings it targets", () => {
    const census = entryAt(
      "census.test.mjs",
      "passes over the real tree, whose baseline is the pinned one",
    );
    const api = entryAt(
      "api-report.test.mjs",
      "the real tree: every entry point is reported, packed, leak-free and synchronous outside the declared waits",
    );
    const hook = WHOLE_TREE.find((e) => e.file === "schema-pipeline.test.mjs" && e.hook);
    const SN = "schema-naming.test.mjs";
    const fixture = `${SN} › generated types name the registered sources they contain (ADR-056) › AC1(a): a fixture registry › prints the expected text: outermost names, roots kept, non-candidates and flattened unions inline`;
    const examples =
      "examples.test.mjs › the bare-loop example runner (D-T8-3; ADR-100) › compiles the landed contracts example and runs it against the bare loop: a pass";
    const krn = WHOLE_TREE.find((e) => e.bound === "KRN_221_TIMEOUT_MS");
    const cases = [
      [
        "give krn-221 the general bound in place of its own",
        mutate("standalone.test.mjs", [
          "    KRN_221_TIMEOUT_MS,\n  );",
          "    WHOLE_TREE_TIMEOUT_MS,\n  );",
        ]),
        [`listed-with-another-bound ${at(krn)}`],
      ],
      [
        "drop the bound from one listed case",
        mutate("api-report.test.mjs", ["}, WHOLE_TREE_TIMEOUT_MS);", "});"]),
        [`listed-without-bound ${at(api)}`],
      ],
      [
        "give an unlisted case the bound",
        mutate(SN, ["}, 120_000);", "}, WHOLE_TREE_TIMEOUT_MS);"]),
        [`unlisted-with-bound ${fixture}`],
      ],
      [
        "give an unlisted case a 300,000 ms literal",
        mutate(SN, ["}, 120_000);", "}, 300_000);"]),
        [`unlisted-above-default ${fixture}`],
      ],
      [
        "give an unlisted hook the bound",
        mutate(
          "helpers.mjs",
          [
            'import { afterAll } from "vitest";',
            'import { afterAll } from "vitest";\nimport { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";',
          ],
          ["afterAll(() => {", "afterAll(() => {}, WHOLE_TREE_TIMEOUT_MS);\nafterAll(() => {"],
        ),
        ["unlisted-with-bound helpers.mjs › afterAll"],
      ],
      [
        "rename a listed case's title",
        mutate("census.test.mjs", [
          'it("passes over the real tree, whose baseline',
          'it("passes over the renamed tree, whose baseline',
        ]),
        [
          `entry-matches-none ${at(census)}`,
          `unlisted-with-bound ${at(census, census.title.replace("real", "renamed"))}`,
        ],
      ],
      [
        "alias the constant on an unlisted case",
        mutate(
          SN,
          [
            'const C = "packages/contracts";',
            'const C = "packages/contracts";\nconst LONG = WHOLE_TREE_TIMEOUT_MS;',
          ],
          ["}, 120_000);", "}, LONG);"],
        ),
        [`unlisted-with-bound ${fixture}`],
      ],
      [
        "give a listed hook's describe the bound and drop the hook's own",
        mutate(
          "schema-pipeline.test.mjs",
          [
            'describe("on a built copy of contracts", () => {',
            'describe("on a built copy of contracts", { timeout: WHOLE_TREE_TIMEOUT_MS }, () => {',
          ],
          ["      build(root);\n    }, WHOLE_TREE_TIMEOUT_MS);", "      build(root);\n    });"],
        ),
        [`listed-without-bound ${at(hook)}`],
      ],
      [
        "duplicate a listed case's title",
        mutate("census.test.mjs", [
          'it("reads transitive dependencies from the graph"',
          `it(${JSON.stringify(census.title)}`,
        ]),
        [`entry-matches-many ${at(census)}`],
      ],
      [
        "give an unlisted case an unresolvable bound",
        mutate("examples.test.mjs", [
          '  }, HEAVY);\n\n  it("fails an example that does not compile',
          '  }, 2 * HEAVY);\n\n  it("fails an example that does not compile',
        ]),
        [`bound-unresolved ${examples}`],
      ],
    ];
    for (const [name, files, expected] of cases) {
      expect(guard(files).findings, name).toEqual(expected);
    }
  });

  it("reads each form vitest 5.1.0 runs, by its import: options, describe inheritance, `.each`, aliases and the forms it does not read", () => {
    const one = (body) =>
      guard(
        {
          "x.test.mjs": `import { afterEach, describe, it as check, test } from "vitest";\nimport * as v from "vitest";\nimport { WHOLE_TREE_TIMEOUT_MS as W } from "./whole-tree.mjs";\nconst A = W;\nconst SHORT = 1_000;\n${body}`,
        },
        [],
      ).findings;
    expect(
      one(
        'describe("d", { timeout: 200_000 }, () => { describe("e", () => { check("c", () => {}); }); });',
      ),
    ).toEqual(["unlisted-above-default x.test.mjs › d › e › c"]);
    expect(
      one(
        'describe("d", () => { afterEach(() => {}, A); check.each([1])("c %s", () => {}, { timeout: SHORT }); });',
      ),
    ).toEqual([
      "options-third x.test.mjs › d › c %s",
      "unlisted-with-bound x.test.mjs › d › afterEach",
    ]);
    expect(
      one(
        'describe("d", { timeout: W }, () => { afterEach(() => {}); check("c", { timeout: 2 }, () => {}); });',
      ),
    ).toEqual([]);
    expect(
      one(
        'test("t", () => {});\ncheck.skip("s", () => {});\nv.describe.only("o", () => {});\nconst alias = check;\nfunction suite() {}\nsuite("local");',
      ),
    ).toEqual([
      "other-call x.test.mjs:6",
      "other-call x.test.mjs:7",
      "other-call x.test.mjs:8",
      "other-call x.test.mjs:9",
    ]);
  });
});
