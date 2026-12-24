// T103f's row list (deliverable 1; ADR-439): the rows LV-02 observes at GATE-LIVE-0, derived by T101b's
// `lv01Rows` given LV-02 and its jobs' cases (T102e's leg parameter), never hand-copied. A row is a C0 row
// whose Appendix A hook names LV-02 at GATE-LIVE-0; its entry is the LV-02 conditions T100's catalogue
// enters that serve it, the cases' seeded rows, or its `leg-amendments-r1.csv` binding. The four rows
// hooked LV-02 at GATE-LIVE-1 only, each on a new cell T121 runs, are left out (`LEFT_OUT`).
// `lv02-rows.json` is this list's output.
import { type Lv01Row, lv01Rows } from "./lv01-rows.js";
import { LV02_JOBS } from "./lv02.js";

/** LV-02's gate cases: its jobs' cases, in their order (`mid` and `b3` on ts-07, `b4` and `appr` on ts-01). */
export const LV02_CASES: readonly string[] = [...new Set(LV02_JOBS.map((j) => j.case))];
/** The rows hooked LV-02 at GATE-LIVE-1 only, on a new cell (the drafter's notes § 5): never claimed here. */
export const LEFT_OUT = Object.freeze({
  "REQ-RUN-307": "hooked LV-02 at GATE-LIVE-1 only, on the new cell CELL-02a (T121)",
  "REQ-RUN-336": "hooked LV-02 at GATE-LIVE-1 only, on the new cell CELL-02a (T121)",
  "REQ-PLAT-526": "hooked LV-02 at GATE-LIVE-1 only, on the new cell CELL-02b (T121)",
  "REQ-RUN-334": "hooked LV-02 at GATE-LIVE-1 only, on the new cell CELL-02d (T121)",
});

/** LV-02's GATE-LIVE-0 rows, in Appendix A's order, from the committed sources by default. */
export const lv02Rows = (...sources: Parameters<typeof lv01Rows>): readonly Lv01Row[] =>
  lv01Rows(sources[0], sources[1], sources[2], { leg: "LV-02", cases: LV02_CASES });
