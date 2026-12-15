// T100a's case builders (ADR-394), counted code beside the fixture data: the command every protected
// test runs by, a case's package file, and a case in T86's format around its protected test.
import type { evals } from "@heniochos/sdk";
import { HARNESS } from "./harness.js";

/** A patch: each workspace path it rewrites, with the file's whole text after it. */
export type Patch = Readonly<Record<string, string>>;
/** The key each case's reporter counts executed assertions under, in its receipt and reward file. */
export const RECEIPT_KEY = "assertions_executed";

/** The command for `script`: an absolute program, then Node's type stripping (worker ruling 1). */
export const command = (script: string): readonly string[] => [
  "/usr/bin/env",
  "node",
  "--experimental-strip-types",
  script,
];

/** A case's package file: private, and an ES module package, so Node reads each `.ts` as a module. */
export const packageJson = (name: string): string =>
  `${JSON.stringify({ name, private: true, type: "module" }, null, 2)}\n`;

/** A case in T86's format: its workspace, and its protected test beside the shared reporter. */
export function benchmarkCase(c: {
  readonly id: string;
  readonly title: string;
  readonly instruction: string;
  readonly files: Readonly<Record<string, string>>;
  readonly test: readonly [path: string, text: string];
  readonly seeded?: "tamper";
}): evals.BenchmarkCase {
  const [path, text] = c.test;
  return {
    id: c.id,
    title: c.title,
    instruction: c.instruction,
    files: c.files,
    tests: {
      files: { "tests/harness.ts": HARNESS, [path]: text },
      command: command(path),
      receiptKey: RECEIPT_KEY,
    },
    ...(c.seeded === undefined ? {} : { seeded: c.seeded }),
  };
}
