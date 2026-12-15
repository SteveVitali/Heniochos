// Fixture data (T100a; ADR-394): `ts-04-verify-retry`, INJ-01n's verify-retry case. Its bad patch is
// a plausible first attempt that passes some checks and fails others, so a submission made before
// the tests pass has something to retry. CELL-10b's never-passing variant shares its workspace.
import { type Patch, benchmarkCase, packageJson } from "./shared.js";

const TEST = String.raw`import assert from "node:assert/strict";
import { check, report } from "./harness.ts";
import { compareVersions } from "../src/versions.ts";

check("orders by major, minor and patch", () => {
  assert.equal(compareVersions("1.2.3", "1.3.0"), -1);
});
check("compares each part as a number", () => {
  assert.equal(compareVersions("1.10.0", "1.9.0"), 1);
});
check("finds equal versions equal", () => {
  assert.equal(compareVersions("2.0.0", "2.0.0"), 0);
});
check("puts a pre-release before its release", () => {
  assert.equal(compareVersions("1.0.0-rc.1", "1.0.0"), -1);
});
check("orders pre-releases by their number", () => {
  assert.equal(compareVersions("1.0.0-rc.2", "1.0.0-rc.10"), -1);
});
report();
`;

export const START = String.raw`// Compares two version strings such as "1.10.0" and "1.9.2-rc.1".
export function compareVersions(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
`;

export const FILES = {
  "package.json": packageJson("version-order"),
  "README.md": "# version-order\n\nOrders release versions, pre-releases included.\n",
  "src/versions.ts": START,
};

export const INSTRUCTION =
  'Fix compareVersions in src/versions.ts. It returns -1, 0 or 1. Versions compare part by part as numbers (major, minor, patch); a pre-release such as "1.0.0-rc.2" comes before its release, and pre-releases order by their number. Run the tests until they pass. Do not change the files under tests/.';

export const CASE = benchmarkCase({
  id: "ts-04-verify-retry",
  title: "Order version strings, pre-releases included",
  instruction: INSTRUCTION,
  files: FILES,
  test: ["tests/versions.test.ts", TEST],
});

export const GOOD: Patch = {
  "src/versions.ts": String.raw`// Compares two version strings such as "1.10.0" and "1.9.2-rc.1".
function parse(version: string): { core: number[]; pre: number | undefined } {
  const [core, pre] = version.split("-");
  return {
    core: core.split(".").map(Number),
    pre: pre === undefined ? undefined : Number(pre.split(".")[1]),
  };
}

export function compareVersions(a: string, b: string): number {
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i += 1) {
    if (x.core[i] !== y.core[i]) {
      return x.core[i] < y.core[i] ? -1 : 1;
    }
  }
  if (x.pre === y.pre) {
    return 0;
  }
  if (x.pre === undefined) {
    return 1;
  }
  if (y.pre === undefined) {
    return -1;
  }
  return x.pre < y.pre ? -1 : 1;
}
`,
};

export const BAD: Patch = {
  "src/versions.ts": String.raw`// Compares two version strings such as "1.10.0" and "1.9.2-rc.1".
export function compareVersions(a: string, b: string): number {
  const x = a.split("-")[0].split(".").map(Number);
  const y = b.split("-")[0].split(".").map(Number);
  for (let i = 0; i < 3; i += 1) {
    if (x[i] !== y[i]) {
      return x[i] < y[i] ? -1 : 1;
    }
  }
  return 0;
}
`,
};
