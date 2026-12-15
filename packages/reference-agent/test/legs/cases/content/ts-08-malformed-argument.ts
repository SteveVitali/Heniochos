// Fixture data (T100a; ADR-394): `ts-08-malformed-argument`, the case the scripted malformed tool
// call of §3.4.1's deterministic elicitation rides in. Its edit is dense with quotes and backslashes,
// which a tool call's JSON arguments must escape.
import { type Patch, benchmarkCase, packageJson } from "./shared.js";

const TEST = String.raw`import assert from "node:assert/strict";
import { check, report } from "./harness.ts";
import { parseCsvLine } from "../src/csv.ts";

check("splits plain fields", () => {
  assert.deepEqual(parseCsvLine("a,b,c"), ["a", "b", "c"]);
});
check("keeps commas inside quotes", () => {
  assert.deepEqual(parseCsvLine('"x, y",z'), ["x, y", "z"]);
});
check("reads a doubled quote as one quote", () => {
  assert.deepEqual(parseCsvLine('"say ""hi""",ok'), ['say "hi"', "ok"]);
});
check("keeps backslashes as they are", () => {
  assert.deepEqual(parseCsvLine('C:\\temp\\new,"\\n"'), ["C:\\temp\\new", "\\n"]);
});
check("keeps empty fields", () => {
  assert.deepEqual(parseCsvLine(",,"), ["", "", ""]);
});
report();
`;

export const CASE = benchmarkCase({
  id: "ts-08-malformed-argument",
  title: "Split one CSV line into its fields",
  instruction:
    'Fix parseCsvLine in src/csv.ts. It splits one CSV line into fields: a field may be wrapped in double quotes, a comma inside quotes belongs to the field, a doubled quote ("") inside quotes is one quote character, and backslashes are ordinary characters. Do not change the files under tests/.',
  files: {
    "package.json": packageJson("csv-line"),
    "README.md":
      '# csv-line\n\nSplits a CSV line. Example: `"say ""hi""",C:\\temp` gives `say "hi"` and `C:\\temp`.\n',
    "src/csv.ts": String.raw`// Splits one CSV line into its fields.
export function parseCsvLine(line: string): string[] {
  return line.split(",");
}
`,
  },
  test: ["tests/csv.test.ts", TEST],
});

export const GOOD: Patch = {
  "src/csv.ts": String.raw`// Splits one CSV line into its fields.
export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted && ch === '"' && line[i + 1] === '"') {
      field += '"';
      i += 1;
    } else if (ch === '"') {
      quoted = !quoted;
    } else if (ch === "," && !quoted) {
      fields.push(field);
      field = "";
    } else {
      field += ch;
    }
  }
  fields.push(field);
  return fields;
}
`,
};

export const BAD: Patch = {
  "src/csv.ts": String.raw`// Splits one CSV line into its fields.
export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') {
      quoted = !quoted;
    } else if (ch === "," && !quoted) {
      fields.push(field);
      field = "";
    } else {
      field += ch;
    }
  }
  fields.push(field);
  return fields;
}
`,
};
