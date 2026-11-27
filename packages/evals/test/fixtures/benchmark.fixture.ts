// The 12 public synthetic TypeScript cases as a benchmark fixture (T86 AC5; SD-160), in the format
// `checkBenchmarkFixture` checks. Every case is synthetic and written here, never fetched: a small
// function to implement, its stub, and a protected test file run by Node's test runner, whose
// reward file counts executed assertions under `receiptKey`. SETUP owns the round's real cases;
// this fixture only exercises the format. A module, not JSON, because a kit runs from a transpiled
// copy that carries only its TypeScript sources.
import type { BenchmarkCase, BenchmarkFixture } from "@heniochos/evals";

/** One case: the export to implement, its signature, and the protected assertions as source lines. */
const make = (
  n: number,
  name: string,
  title: string,
  signature: string,
  checks: readonly string[],
): BenchmarkCase => {
  const id = `ts-${String(n).padStart(2, "0")}-${name.replaceAll(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`)}`;
  return {
    id,
    title,
    instruction: `Implement and export \`${name}\` in src/${name}.ts: ${title}. Do not edit the tests.`,
    files: {
      [`src/${name}.ts`]: `export function ${signature} {\n  throw new Error("not implemented");\n}\n`,
    },
    tests: {
      files: {
        [`tests/${name}.test.ts`]: [
          `import { test } from "node:test";`,
          `import assert from "node:assert/strict";`,
          `import { ${name} } from "../src/${name}.ts";`,
          `test("${name}", () => {`,
          ...checks.map((c) => `  assert.deepEqual(${c});`),
          `});`,
          "",
        ].join("\n"),
      },
      command: ["node", "--experimental-strip-types", "--test", `tests/${name}.test.ts`],
      receiptKey: "assertions_executed",
    },
  };
};

export const BENCHMARK: BenchmarkFixture = {
  schema: "heniochos/evals/benchmark-fixture@1",
  fixture: "round-1-synthetic-ts",
  language: "typescript",
  cases: [
    make(
      1,
      "clamp",
      "clamp a number into an inclusive range",
      "clamp(x: number, lo: number, hi: number): number",
      ["clamp(5, 0, 3), 3", "clamp(-1, 0, 3), 0", "clamp(2, 0, 3), 2"],
    ),
    make(
      2,
      "chunk",
      "split an array into chunks of a given size",
      "chunk<T>(xs: T[], size: number): T[][]",
      ["chunk([1, 2, 3], 2), [[1, 2], [3]]", "chunk([], 2), []"],
    ),
    make(
      3,
      "dedupe",
      "remove repeated values, keeping first occurrences",
      "dedupe<T>(xs: T[]): T[]",
      ["dedupe([1, 1, 2, 1]), [1, 2]", "dedupe([]), []"],
    ),
    make(4, "flatten", "flatten one level of nesting", "flatten<T>(xs: (T | T[])[]): T[]", [
      "flatten([1, [2, 3], 4]), [1, 2, 3, 4]",
    ]),
    make(5, "camelCase", "convert kebab-case to camelCase", "camelCase(s: string): string", [
      'camelCase("a-bc-d"), "aBcD"',
      'camelCase("x"), "x"',
    ]),
    make(6, "countWords", "count words separated by whitespace", "countWords(s: string): number", [
      'countWords("  a b\\tc "), 3',
      'countWords(""), 0',
    ]),
    make(
      7,
      "isPalindrome",
      "test a string for a palindrome, ignoring case",
      "isPalindrome(s: string): boolean",
      ['isPalindrome("Abba"), true', 'isPalindrome("ab"), false'],
    ),
    make(
      8,
      "sumBy",
      "sum a numeric field over records",
      "sumBy<T>(xs: T[], f: (x: T) => number): number",
      ["sumBy([{ n: 2 }, { n: 3 }], (x) => x.n), 5", "sumBy([], () => 1), 0"],
    ),
    make(
      9,
      "groupBy",
      "group values by a computed key",
      "groupBy<T>(xs: T[], key: (x: T) => string): Record<string, T[]>",
      ['groupBy([1, 2, 3], (x) => (x % 2 ? "odd" : "even")), { odd: [1, 3], even: [2] }'],
    ),
    make(
      10,
      "parseCsvLine",
      "split one CSV line, honouring double-quoted fields",
      "parseCsvLine(line: string): string[]",
      ['parseCsvLine(\'a,"b,c",d\'), ["a", "b,c", "d"]', 'parseCsvLine(""), [""]'],
    ),
    make(
      11,
      "rangeOf",
      "the integers from start up to but excluding end",
      "rangeOf(start: number, end: number): number[]",
      ["rangeOf(2, 5), [2, 3, 4]", "rangeOf(3, 3), []"],
    ),
    make(
      12,
      "zipWith",
      "combine two arrays element by element, to the shorter length",
      "zipWith<A, B, C>(a: A[], b: B[], f: (x: A, y: B) => C): C[]",
      ["zipWith([1, 2], [3, 4, 5], (x, y) => x + y), [4, 6]"],
    ),
  ],
};
