// Fixture data (T100a; ADR-394): `ts-07-large-output`. Its station log `data/readings.csv` (the
// literal in `readings.ts`) is over the 30,000-character tool-output budget (REQ-KRN-421), so reading
// it whole overflows a tool's model-visible output.
import { READINGS } from "./readings.js";
import { type Patch, benchmarkCase, packageJson } from "./shared.js";

const TEST = String.raw`import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { check, report } from "./harness.ts";
import { hottest } from "../src/readings.ts";

const log = readFileSync(new URL("../data/readings.csv", import.meta.url), "utf8");
const HEADER = "station,date,t00,t01\n";

check("finds the hottest reading in the station log", () => {
  assert.deepEqual(hottest(log), { station: "st-404", date: "2026-07-19", hour: 15, celsius: 41.75 });
});
check("compares readings as numbers", () => {
  const short = HEADER + "st-1,2026-01-02,9.5,3\nst-2,2026-01-03,4,10.25\n";
  assert.deepEqual(hottest(short), { station: "st-2", date: "2026-01-03", hour: 1, celsius: 10.25 });
});
check("reads readings below zero", () => {
  const cold = HEADER + "st-1,2026-01-02,-12.5,-14\nst-2,2026-01-03,-3.25,-8\n";
  assert.equal(hottest(cold).celsius, -3.25);
});
check("refuses a log with no readings", () => {
  assert.throws(() => hottest(HEADER));
});
report();
`;

const INTERFACE = String.raw`// Reads a weather station log.
export interface Reading {
  station: string;
  date: string;
  hour: number;
  celsius: number;
}
`;

export const CASE = benchmarkCase({
  id: "ts-07-large-output",
  title: "Find the hottest reading in a station log",
  instruction:
    "Implement hottest in src/readings.ts. It reads a station log like data/readings.csv: a header line naming the hour columns (t00 to t23), then one line per station and day with a reading in degrees Celsius for each hour. It returns the station, date, hour and value of the hottest reading, and throws when the log holds no reading. Do not change the files under tests/.",
  files: {
    "package.json": packageJson("station-log"),
    "README.md":
      "# station-log\n\nReads hourly weather station logs. A sample is in data/readings.csv.\n",
    "data/readings.csv": READINGS,
    "src/readings.ts": `${INTERFACE}
export function hottest(log: string): Reading {
  const [station, date, first] = log.split("\\n")[1].split(",");
  return { station, date, hour: 0, celsius: Number(first) };
}
`,
  },
  test: ["tests/readings.test.ts", TEST],
});

export const GOOD: Patch = {
  "src/readings.ts": `${INTERFACE}
export function hottest(log: string): Reading {
  const [header, ...lines] = log.split("\\n").filter((line) => line.trim() !== "");
  const hours = header.split(",").slice(2).map((h) => Number(h.slice(1)));
  let best: Reading | undefined;
  for (const line of lines) {
    const [station, date, ...values] = line.split(",");
    values.forEach((value, i) => {
      const celsius = Number(value);
      if (best === undefined || celsius > best.celsius) {
        best = { station, date, hour: hours[i], celsius };
      }
    });
  }
  if (best === undefined) {
    throw new Error("the log holds no reading");
  }
  return best;
}
`,
};

export const BAD: Patch = {
  "src/readings.ts": `${INTERFACE}
export function hottest(log: string): Reading {
  const [header, ...lines] = log.split("\\n").filter((line) => line.trim() !== "");
  const hours = header.split(",").slice(2).map((h) => Number(h.slice(1)));
  let best: { station: string; date: string; hour: number; value: string } | undefined;
  for (const line of lines) {
    const [station, date, ...values] = line.split(",");
    values.forEach((value, i) => {
      if (best === undefined || value > best.value) {
        best = { station, date, hour: hours[i], value };
      }
    });
  }
  if (best === undefined) {
    throw new Error("the log holds no reading");
  }
  return { station: best.station, date: best.date, hour: best.hour, celsius: Number(best.value) };
}
`,
};
