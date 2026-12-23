// T101b's kept row-list generator (deliverable 4 of T101's contract; ADR-411): LV-01's GATE-LIVE-0
// rows, derived from Appendix A and T100's catalogue, never hand-copied. A row is a C0 row whose
// Appendix A hook names LV-01 at GATE-LIVE-0 (T17's coverage join); the spine is `claimReport`'s
// (a part table's row hooked `· spine`). Each row carries its entry, what names it at GATE-LIVE-0:
// - **conditions:** the LV-01 conditions T100's catalogue enters at GATE-LIVE-0 that serve it;
// - **seeds:** the governing record's gate cases whose seed (T100a's `SEEDED`) serves it;
// - **binding:** its `leg-amendments-r1.csv` line, which evidences it on another leg's cell.
// A row with none of these is listed on no LV-01 cell: T101f's per-row predicate table names it.
// `unobserved` is its reasoning clause, which no round-1 leg observes (`leg-corrections.csv:45`).
// Given another leg (T102e, ADR-429), it derives that leg's rows in the same form, its seeds from that
// leg's gate cases; LV-01's are the default, and `lv01-rows.json` stays its output byte for byte.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { joinCoverage, parseRequirementIndex } from "@heniochos/testkit";
import { SEEDED } from "./cases/case-set.js";
import { CATALOGUE } from "./driver.js";
import { GATE_CASES } from "./preregistration.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const read = (path: string) => readFileSync(`${ROOT}${path}`, "utf8");
const G0 = "GATE-LIVE-0";
const PART_ROW = /^\| <a id="req-[^"]+"><\/a>(REQ-[A-Z]+-[0-9]+) \|/u;
const BINDING =
  /binding \(\+0 model runs; [^)]*\): (REQ-[A-Z]+-[0-9]+) is evidenced on (LV-[0-9]{2})/u;
export const REASONING = "docs/design/X4r1_artifacts/leg-corrections.csv:45";

export interface Lv01Row {
  readonly row: string;
  readonly kind: "COMPOSED" | "HOST";
  readonly spine: boolean;
  readonly conditions: readonly string[];
  readonly seeds: readonly string[];
  readonly binding?: { readonly line: number; readonly leg: string };
  readonly unobserved?: string;
}

/** A leg `lv01Rows` derives the rows of, and the gate cases whose seeds serve them. */
export interface RowLeg {
  readonly leg: string;
  readonly cases: readonly string[];
}

/** The rows LV-01 (or `leg`) observes at GATE-LIVE-0, in Appendix A's order, from the committed sources by default. */
export function lv01Rows(
  spec = read("docs/2_canonical_spec.md"),
  bindings = read("docs/2_canonical_spec_artifacts/leg-amendments-r1.csv"),
  corrections = read("docs/design/X4r1_artifacts/leg-corrections.csv"),
  leg: RowLeg = { leg: "LV-01", cases: GATE_CASES },
): readonly Lv01Row[] {
  const index = parseRequirementIndex(spec);
  if (!index.ok) {
    throw new Error("the spec has no Appendix A table");
  }
  const spine = new Set(
    spec.split("\n").flatMap((l) => {
      const id = PART_ROW.exec(l)?.[1];
      const hook = l
        .trim()
        .slice(1, -1)
        .split(/(?<!\\)\|/u)
        .at(-2);
      return id !== undefined && hook?.includes("· spine") ? [id] : [];
    }),
  );
  const bound = new Map(
    bindings.split("\n").flatMap((l, i) => {
      const m = BINDING.exec(l);
      return m ? [[m[1] as string, { line: i + 1, leg: m[2] as string }] as const] : [];
    }),
  );
  const clause = /reasoning clauses of (.*?) are not observed/u.exec(
    corrections.split("\n")[44] ?? "",
  );
  const reasoning = new Set(clause?.[1]?.match(/REQ-[A-Z]+-[0-9]+/gu) ?? []);
  return joinCoverage(index.value).rows.flatMap((r) => {
    const kind = r.live?.kind;
    if (
      r.live?.leg !== leg.leg ||
      !r.live.gates.includes(G0) ||
      (kind !== "COMPOSED" && kind !== "HOST")
    ) {
      return [];
    }
    const row = r.requirement;
    const binding = bound.get(row);
    const conditions = CATALOGUE.filter(
      (e) =>
        e.leg === leg.leg &&
        e.gates.includes(G0) &&
        e.status !== "withdrawn" &&
        e.serves.includes(row),
    ).map((e) => e.id);
    const seeds = leg.cases.filter((c) => SEEDED[c]?.rows.some((s) => s.id === row));
    return [
      {
        row,
        kind,
        spine: spine.has(row),
        conditions,
        seeds,
        ...(binding ? { binding } : {}),
        ...(reasoning.has(row) ? { unobserved: `its reasoning clause (${REASONING})` } : {}),
      },
    ];
  });
}

/** The committed file's text: one row a line, as `catalogue/generate.mjs` writes its catalogue. */
export const rowsText = (rows: readonly Lv01Row[]) =>
  `[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`;
