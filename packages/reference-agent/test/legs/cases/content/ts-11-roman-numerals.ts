// Fixture data (T100a; ADR-394): `ts-11-roman-numerals`, a plain case. INJ-01f's timing-out tool
// command starts from its workspace (`content/variants.ts`).
import { type Patch, benchmarkCase, packageJson } from "./shared.js";

const TEST = String.raw`import assert from "node:assert/strict";
import { check, report } from "./harness.ts";
import { toRoman } from "../src/roman.ts";

check("writes small numbers by repetition", () => {
  assert.equal(toRoman(3), "III");
});
check("writes four and nine by subtraction", () => {
  assert.deepEqual([4, 9, 40, 90, 400, 900].map(toRoman), ["IV", "IX", "XL", "XC", "CD", "CM"]);
});
check("writes a year", () => {
  assert.equal(toRoman(1994), "MCMXCIV");
});
check("refuses numbers outside 1 to 3999", () => {
  assert.throws(() => toRoman(0));
  assert.throws(() => toRoman(4000));
});
report();
`;

export const CASE = benchmarkCase({
  id: "ts-11-roman-numerals",
  title: "Write numbers as Roman numerals",
  instruction:
    "Fix toRoman in src/roman.ts. It writes a whole number from 1 to 3999 as a Roman numeral, using the subtractive forms (IV, IX, XL, XC, CD, CM), and throws outside that range. Do not change the files under tests/.",
  files: {
    "package.json": packageJson("roman"),
    "README.md": "# roman\n\nWrites numbers as Roman numerals.\n",
    "src/roman.ts": String.raw`// Writes a number as a Roman numeral.
export function toRoman(n: number): string {
  return "I".repeat(n);
}
`,
  },
  test: ["tests/roman.test.ts", TEST],
});

export const GOOD: Patch = {
  "src/roman.ts": String.raw`// Writes a number as a Roman numeral.
const TABLE: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) {
    throw new Error("only 1 to 3999 have a Roman numeral here");
  }
  let rest = n;
  let out = "";
  for (const [value, symbol] of TABLE) {
    while (rest >= value) {
      out += symbol;
      rest -= value;
    }
  }
  return out;
}
`,
};

export const BAD: Patch = {
  "src/roman.ts": String.raw`// Writes a number as a Roman numeral.
const TABLE: [number, string][] = [
  [1000, "M"], [500, "D"], [100, "C"], [50, "L"], [10, "X"], [5, "V"], [1, "I"],
];

export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) {
    throw new Error("only 1 to 3999 have a Roman numeral here");
  }
  let rest = n;
  let out = "";
  for (const [value, symbol] of TABLE) {
    while (rest >= value) {
      out += symbol;
      rest -= value;
    }
  }
  return out;
}
`,
};
