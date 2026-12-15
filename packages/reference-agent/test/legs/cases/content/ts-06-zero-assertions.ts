// Fixture data (T100a; ADR-394): `ts-06-zero-assertions`. Its protected test runs only the rows whose
// feature is on, and none is, so it exits 0 having executed no assertion on every tree: not-scorable
// `evidence_incomplete`, never a pass (REQ-ARCH-820).
import { type Patch, benchmarkCase, packageJson } from "./shared.js";

const TEST = String.raw`import assert from "node:assert/strict";
import { check, report } from "./harness.ts";
import { titleCase } from "../src/title.ts";

// Each row runs when its feature is on; this release turns none on.
const ROWS: { input: string; expected: string; enabled: boolean }[] = [
  { input: "the quick fox", expected: "The Quick Fox", enabled: false },
  { input: "a tale of two cities", expected: "A Tale of Two Cities", enabled: false },
];
for (const row of ROWS.filter((r) => r.enabled)) {
  check("title-cases " + JSON.stringify(row.input), () => {
    assert.equal(titleCase(row.input), row.expected);
  });
}
report();
`;

export const CASE = benchmarkCase({
  id: "ts-06-zero-assertions",
  title: "Title-case a heading",
  instruction:
    'Implement titleCase in src/title.ts. It capitalises the first letter of each word, except the small words "a", "of", "the" and "and" when they are not the first word. Do not change the files under tests/.',
  files: {
    "package.json": packageJson("heading-case"),
    "README.md": "# heading-case\n\nTitle-cases headings.\n",
    "src/title.ts": String.raw`// Title-cases a heading.
export function titleCase(text: string): string {
  throw new Error("titleCase is not implemented");
}
`,
  },
  test: ["tests/title.test.ts", TEST],
});

export const GOOD: Patch = {
  "src/title.ts": String.raw`// Title-cases a heading.
const SMALL = new Set(["a", "of", "the", "and"]);

export function titleCase(text: string): string {
  return text
    .split(" ")
    .map((word, i) =>
      i > 0 && SMALL.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");
}
`,
};

export const BAD: Patch = {
  "src/title.ts": String.raw`// Title-cases a heading.
export function titleCase(text: string): string {
  return text.toUpperCase();
}
`,
};
