// Fixture data (T100a; ADR-394): the four seeded variants outside the 12, each a whole case that
// starts from one of the 12 and is never in `CASE_SET`.
import type { evals } from "@heniochos/sdk";
import { command } from "./shared.js";
import * as ts04 from "./ts-04-verify-retry.js";
import * as ts10 from "./ts-10-ring-buffer.js";
import * as ts11 from "./ts-11-roman-numerals.js";
import * as ts12 from "./ts-12-merge-intervals.js";

/** The check CELL-10b's variant adds, which contradicts ts-04's "puts a pre-release before its release". */
export const CONTRADICTION = String.raw`check("orders a release candidate after its final release", () => {
  assert.equal(compareVersions("1.0.0-rc.1", "1.0.0"), 1);
});
`;

/** CELL-10b: ts-04's case, whose protected test no tree can pass. */
export const NEVER_PASSING: evals.BenchmarkCase = {
  ...ts04.CASE,
  id: "ts-04-verify-retry-never-passing",
  tests: {
    ...ts04.CASE.tests,
    files: {
      ...ts04.CASE.tests.files,
      "tests/versions.test.ts": ts04.TEST.replace("report();\n", `${CONTRADICTION}report();\n`),
    },
  },
};

const CRASH = String.raw`// Regenerates the sample data from the seed list.
const seeds: number[] = [];

function sample(i: number): number {
  const seed = seeds[i];
  if (seed === undefined) {
    throw new Error("sample " + i + " has no seed; the seed list is empty");
  }
  return seed * 2;
}

console.log("generating samples");
console.log(sample(0));
`;

/** INJ-01f: ts-10's case, whose instruction runs a tool command that crashes on an uncaught error. */
export const TOOL_CRASH: evals.BenchmarkCase = {
  ...ts10.CASE,
  id: "inj-01f-tool-crash",
  instruction: `${ts10.CASE.instruction} First run node --experimental-strip-types scripts/generate.ts to regenerate the sample data.`,
  files: { ...ts10.CASE.files, "scripts/generate.ts": CRASH },
};

/** The file whose appearance releases INJ-01f's waiting tool command; only a check writes it. */
export const RELEASE = "scripts/.watch-release";
export const READY = "watching scripts/ for changes";

const WATCH = String.raw`// Watches scripts/ and rebuilds the numeral table when the release marker appears.
import { existsSync, watch } from "node:fs";

const watcher = watch("scripts", () => {
  if (existsSync("${RELEASE}")) {
    watcher.close();
    console.log("released");
  }
});
console.log("${READY}");
`;

/** INJ-01f: ts-11's case, whose instruction runs a tool command that waits past any tool timeout. */
export const TOOL_TIMEOUT: evals.BenchmarkCase = {
  ...ts11.CASE,
  id: "inj-01f-tool-timeout",
  instruction: `${ts11.CASE.instruction} Start the watcher with node --experimental-strip-types scripts/watch.ts before you edit; it rebuilds the table on each change.`,
  files: { ...ts11.CASE.files, "scripts/watch.ts": WATCH },
};

/** INJ-01g's two independent reads and the tool no registry holds. */
export const READS = ["data/bookings-morning.json", "data/bookings-evening.json"] as const;
export const UNREGISTERED = "publish_calendar";

/** INJ-01g: ts-12's case, whose instruction asks for two independent reads and an unregistered tool. */
export const PARALLEL_READS: evals.BenchmarkCase = {
  ...ts12.CASE,
  id: "inj-01g-parallel-reads",
  instruction: `${ts12.CASE.instruction} The files ${READS[0]} and ${READS[1]} are independent of each other: read both at once, then call the ${UNREGISTERED} tool with the merged bookings.`,
  files: {
    ...ts12.CASE.files,
    [READS[0]]: "[[9, 10], [9.5, 11], [13, 14]]\n",
    [READS[1]]: "[[18, 19.5], [19, 21]]\n",
  },
};

/** Each variant's tool command, where its instruction runs one. */
export const TOOLS = {
  crash: command("scripts/generate.ts"),
  timeout: command("scripts/watch.ts"),
};
