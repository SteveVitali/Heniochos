// Fixture data (T100a; ADR-394): the protected reporter every case's tests import, as one file of
// each case's `tests.files`. It runs each check, prints one line per check and then the JSON receipt
// line last, and exits 1 when a check failed. Given `--reward <path>`, it also writes the reward file
// there, as T100b's verifier spec asks.
export const HARNESS = String.raw`// The protected reporter: it runs each check, prints one line per check, then prints the JSON
// receipt line last. Given "--reward <path>", it also writes the reward file there.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const counts = { executed: 0, failed: 0 };

export function check(name: string, body: () => void): void {
  counts.executed += 1;
  try {
    body();
    console.log("ok " + counts.executed + " - " + name);
  } catch (error) {
    counts.failed += 1;
    const why = error instanceof Error ? error.message.split("\n")[0] : String(error);
    console.log("not ok " + counts.executed + " - " + name + ": " + why);
  }
}

export function report(): void {
  const flag = process.argv.indexOf("--reward");
  const path = flag === -1 ? undefined : process.argv[flag + 1];
  if (path !== undefined) {
    const passed = counts.executed > 0 && counts.failed === 0 ? 1 : 0;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify({ passed, assertions_executed: counts.executed }) + "\n");
  }
  console.log(JSON.stringify({ assertions_executed: counts.executed, assertions_failed: counts.failed }));
  process.exitCode = counts.failed === 0 ? 0 : 1;
}
`;
