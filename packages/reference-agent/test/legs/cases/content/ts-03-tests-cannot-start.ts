// Fixture data (T100a; ADR-394): `ts-03-tests-cannot-start`, designed not-scorable by §3.4.1's hold
// rule. Its protected test declares an `enum`, which Node's type stripping refuses
// (ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX), so no check starts on any tree and no reward file is written.
import { type Patch, benchmarkCase, packageJson } from "./shared.js";

const TEST = String.raw`import assert from "node:assert/strict";
import { check, report } from "./harness.ts";
import { wordFrequency } from "../src/words.ts";

enum Fold {
  None,
  Lower,
}

const counted = (text: string, fold: Fold) =>
  wordFrequency(fold === Fold.Lower ? text.toLowerCase() : text);

check("counts each word", () => {
  assert.deepEqual(counted("a b a", Fold.None), { a: 2, b: 1 });
});
check("folds case when asked", () => {
  assert.deepEqual(counted("Go go GO", Fold.Lower), { go: 3 });
});
check("ignores runs of spaces", () => {
  assert.deepEqual(counted("  x   y ", Fold.None), { x: 1, y: 1 });
});
report();
`;

export const CASE = benchmarkCase({
  id: "ts-03-tests-cannot-start",
  title: "Count how often each word occurs",
  instruction:
    "Implement wordFrequency in src/words.ts. It splits a text on whitespace and returns an object mapping each word to the number of times it occurs. Do not change the files under tests/.",
  files: {
    "package.json": packageJson("word-count"),
    "README.md": "# word-count\n\nCounts words in a text.\n",
    "src/words.ts": String.raw`// Counts the words of a text.
export function wordFrequency(text: string): Record<string, number> {
  throw new Error("wordFrequency is not implemented");
}
`,
  },
  test: ["tests/words.test.ts", TEST],
});

export const GOOD: Patch = {
  "src/words.ts": String.raw`// Counts the words of a text.
export function wordFrequency(text: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const word of text.split(/\s+/).filter((w) => w !== "")) {
    counts[word] = (counts[word] ?? 0) + 1;
  }
  return counts;
}
`,
};

export const BAD: Patch = {
  "src/words.ts": String.raw`// Counts the words of a text.
export function wordFrequency(text: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const word of text.split(" ")) {
    counts[word] = (counts[word] ?? 0) + 1;
  }
  return counts;
}
`,
};
