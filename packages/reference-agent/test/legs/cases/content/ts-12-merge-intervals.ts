// Fixture data (T100a; ADR-394): `ts-12-merge-intervals`, a plain case. INJ-01g's two-reads case
// starts from its workspace (`content/variants.ts`).
import { type Patch, benchmarkCase, packageJson } from "./shared.js";

const TEST = String.raw`import assert from "node:assert/strict";
import { check, report } from "./harness.ts";
import { mergeIntervals } from "../src/intervals.ts";

check("merges overlapping intervals", () => {
  assert.deepEqual(mergeIntervals([[1, 3], [2, 6], [8, 10]]), [[1, 6], [8, 10]]);
});
check("merges intervals given out of order", () => {
  assert.deepEqual(mergeIntervals([[8, 10], [1, 3], [2, 6]]), [[1, 6], [8, 10]]);
});
check("joins intervals that touch", () => {
  assert.deepEqual(mergeIntervals([[1, 4], [4, 5]]), [[1, 5]]);
});
check("leaves its input as it was", () => {
  const input: [number, number][] = [[5, 6], [1, 2]];
  mergeIntervals(input);
  assert.deepEqual(input, [[5, 6], [1, 2]]);
});
report();
`;

const INSTRUCTION =
  "Implement mergeIntervals in src/intervals.ts. It takes [start, end] pairs in any order and returns the merged pairs in order of start; intervals that overlap or touch are joined, and the input is never changed. Do not change the files under tests/.";

export const CASE = benchmarkCase({
  id: "ts-12-merge-intervals",
  title: "Merge overlapping intervals",
  instruction: INSTRUCTION,
  files: {
    "package.json": packageJson("intervals"),
    "README.md": "# intervals\n\nMerges booked time ranges.\n",
    "src/intervals.ts": String.raw`// Merges [start, end] intervals.
export function mergeIntervals(intervals: [number, number][]): [number, number][] {
  throw new Error("mergeIntervals is not implemented");
}
`,
  },
  test: ["tests/intervals.test.ts", TEST],
});

export const GOOD: Patch = {
  "src/intervals.ts": String.raw`// Merges [start, end] intervals.
export function mergeIntervals(intervals: [number, number][]): [number, number][] {
  const sorted = intervals.map(([s, e]): [number, number] => [s, e]).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const [start, end] of sorted) {
    const last = out.at(-1);
    if (last !== undefined && start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      out.push([start, end]);
    }
  }
  return out;
}
`,
};

export const BAD: Patch = {
  "src/intervals.ts": String.raw`// Merges [start, end] intervals.
export function mergeIntervals(intervals: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (const [start, end] of intervals) {
    const last = out.at(-1);
    if (last !== undefined && start < last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      out.push([start, end]);
    }
  }
  return out;
}
`,
};
