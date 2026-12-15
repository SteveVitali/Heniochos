// T100b's NFT-report reader (A4; ADR-395), which T100d's claim report uses: for one NFT line (its
// evidence cell), the latest dated report, by its `observedAt`, that `testkit`'s `checkNftReport`
// accepts and whose line is measured (met or held). A not-run line is skipped, and a file the check
// refuses, such as FIX.6's dated timing record, is never read as a report. T99's lines are not-run
// `blocked`; T99a's and T99b's reports carry the measured lines, and NFT-1's stay T99a's, carried
// unchanged into T99b's report, until T106's LV-11 run rebuilds them.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { type NftLine, checkNftReport } from "@heniochos/testkit";

/** The committed reports' directory. */
export const REPORTS = fileURLToPath(new URL("../../../../docs/build/reports/", import.meta.url));
/** A measured line, with the report that carries it. */
export interface Measured {
  readonly file: string;
  readonly observedAt: string;
  readonly line: NftLine;
}

/** Every JSON file of `dir`, reports and records alike. */
export const reportFiles = (dir = REPORTS): string[] =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => join(dir, f));

/** The latest dated report among `files` whose line `cell` is measured, or undefined. */
export function latestMeasured(
  cell: string,
  files: readonly string[] = reportFiles(),
): Measured | undefined {
  let latest: Measured | undefined;
  for (const file of files) {
    const checked = checkNftReport(JSON.parse(readFileSync(file, "utf8")));
    const line = checked.ok ? checked.value.lines.find((l) => l.cell === cell) : undefined;
    if (!checked.ok || line === undefined || line.verdict === "not-run") {
      continue;
    }
    const { observedAt } = checked.value;
    if (latest === undefined || Date.parse(observedAt) > Date.parse(latest.observedAt)) {
      latest = { file, observedAt, line };
    }
  }
  return latest;
}
