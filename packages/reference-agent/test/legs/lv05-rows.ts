// T104f's row list (deliverable 1; ADR-449): the rows LV-05 observes at GATE-LIVE-0, derived by T101b's
// `lv01Rows` given LV-05 and its jobs' cases (T102e's leg parameter, T103f's form), never hand-copied. A
// row is a C0 row whose Appendix A hook names LV-05 at GATE-LIVE-0; its entry is the LV-05 conditions
// T100's catalogue enters that serve it, the cases' seeded rows, or its `leg-amendments-r1.csv` binding.
// `lv05-rows.json` is this list's output.
import { type Lv01Row, lv01Rows } from "./lv01-rows.js";
import { LV05_JOBS } from "./lv05.js";

/** LV-05's gate cases: its jobs' cases, in their order (j1 and j4 on ts-07, j2 on ts-01, j3 on ts-09). */
export const LV05_CASES: readonly string[] = [...new Set(LV05_JOBS.map((j) => j.case))];

/** LV-05's GATE-LIVE-0 rows, in Appendix A's order, from the committed sources by default. */
export const lv05Rows = (...sources: Parameters<typeof lv01Rows>): readonly Lv01Row[] =>
  lv01Rows(sources[0], sources[1], sources[2], { leg: "LV-05", cases: LV05_CASES });
