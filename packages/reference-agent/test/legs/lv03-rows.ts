// T102e's row list (deliverable 1; ADR-429): the rows LV-03 observes at GATE-LIVE-0, derived by T101b's
// `lv01Rows` given LV-03 and its governing record's case, never hand-copied. A row is a C0 row whose
// Appendix A hook names LV-03 at GATE-LIVE-0; its entry is the LV-03 conditions T100's catalogue enters
// that serve it, the case's seeded rows, or its `leg-amendments-r1.csv` binding. REQ-SEC-238 is bound to
// LV-01 by line 115 (evidenced inside LV-03's runs), so it is on no cell by its entry (`rowsOf`), and
// T102b's INJ-03g cell lists it by T101d's `LV01_BINDINGS`. `lv03-rows.json` is this list's output.
import { type Lv01Row, lv01Rows } from "./lv01-rows.js";
import { LV03_CASE } from "./lv03.js";

/** The rows naming LV-03 in their hook or its leg data that no LV-03 cell lists at GATE-LIVE-0 (the drafter's notes § 5). */
export const LEFT_OUT = Object.freeze({
  "REQ-ARCH-1203":
    "its hook names GATE-LIVE-1 on LV-12 only (with LV-03 for macOS): no GATE-LIVE-0 hook (§ 5 item 1)",
  "REQ-SEC-112":
    "hooked LV-04 at GATE-LIVE-1 only: T102b observes INJ-03f's request, never claimed here (§ 5 item 2)",
  "REQ-SEC-607":
    "hooked LV-04 at GATE-LIVE-1: INJ-03h's typed deny serves REQ-SEC-100 only at GATE-LIVE-0 (§ 5 item 3)",
});

/** LV-03's GATE-LIVE-0 rows, in Appendix A's order, from the committed sources by default. */
export const lv03Rows = (...sources: Parameters<typeof lv01Rows>): readonly Lv01Row[] =>
  lv01Rows(sources[0], sources[1], sources[2], { leg: "LV-03", cases: [LV03_CASE] });
