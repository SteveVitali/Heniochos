// T105g's row list (deliverable 1; ADR-465), in T104f's form (ADR-449): the rows LV-10 observes at
// GATE-LIVE-0, derived by T101b's `lv01Rows` given LV-10 and its jobs' cases, never hand-copied. A row is
// a C0 row whose Appendix A hook names LV-10 at GATE-LIVE-0; a hook that names GATE-LIVE-1 only is in
// `LV10_LATER`, not claimed at this gate for Appendix A's reason. `lv10-rows.json` is the list's output.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { joinCoverage, parseRequirementIndex } from "@heniochos/testkit";
import { type Lv01Row, lv01Rows } from "./lv01-rows.js";
import { LV10_JOBS } from "./lv10.js";

const SPEC = fileURLToPath(new URL("../../../../docs/2_canonical_spec.md", import.meta.url));
/** LV-10's gate cases: its jobs' cases, in their order (ts-07, ts-01 and CELL-10b's never-passing one). */
export const LV10_CASES: readonly string[] = [...new Set(LV10_JOBS.map((j) => j.case))];

/** LV-10's GATE-LIVE-0 rows, in Appendix A's order, from the committed sources by default. */
export const lv10Rows = (...sources: Parameters<typeof lv01Rows>): readonly Lv01Row[] =>
  lv01Rows(sources[0], sources[1], sources[2], { leg: "LV-10", cases: LV10_CASES });

/** Each row Appendix A gives LV-10 at `gate` or not, read from `spec`. */
export function lv10Hooks(spec = readFileSync(SPEC, "utf8")) {
  const index = parseRequirementIndex(spec);
  return joinCoverage(index.ok ? index.value : []).rows.flatMap((r) =>
    r.live?.leg === "LV-10"
      ? [{ row: r.requirement, atG0: r.live.gates.includes("GATE-LIVE-0") }]
      : [],
  );
}
/** The rows Appendix A gives LV-10 at GATE-LIVE-1 only, each with why it is not claimed at this gate. */
export const LV10_LATER: ReadonlyMap<string, string> = new Map(
  lv10Hooks()
    .filter((r) => !r.atG0)
    .map((r) => [r.row, "Appendix A names GATE-LIVE-1 only for it (docs/2_canonical_spec.md)"]),
);
