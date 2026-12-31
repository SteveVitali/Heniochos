// T105f's LV-10 scope records (ADR-463), in T101a's `NOT_AT_G0` form (ADR-410 decision 5): each condition
// or clause GATE-LIVE-0 cannot score, why, where it runs, and its rows. None is ever a pass:
// - **A `seam-finding`** has no composed seam (D-FIX.7-1), so the driver refuses it `seam_missing` and
//   none runs. A row another LV-10 condition reads is named with it, and does not hold here.
// - **CELL-10a and CELL-10c** are funded at GATE-LIVE-1 only, so their rows are not claimed at this gate.
// - **REQ-KRN-734's optional half** has no path on a composed run, which marks every root required. Its
//   required half is `lv10-seeds.ts`' seed, whose refusal the run does not record, so the row holds.
import type { ClaimStatus } from "./claim-report.js";
import { CATALOGUE } from "./driver.js";

export interface Lv10Record {
  readonly condition: string;
  readonly status: "seam-finding" | "gate-live-1" | "not-observed";
  readonly why: string;
  readonly runs: string;
  readonly rows: readonly string[];
  /** The rows another LV-10 condition reads, each with that condition. */
  readonly elsewhere: Readonly<Record<string, string>>;
}
const servedBy = (condition: string) => CATALOGUE.find((e) => e.id === condition)?.serves ?? [];
const seam = (condition: string, why: string, elsewhere: Lv10Record["elsewhere"] = {}) =>
  Object.freeze<Lv10Record>({
    ...{ condition, status: "seam-finding", why, runs: "once REC.2 lands its seam" },
    ...{ rows: servedBy(condition), elsewhere },
  });
const atG1 = (condition: string, why: string) =>
  Object.freeze<Lv10Record>({
    ...{ condition, status: "gate-live-1", why, runs: "at GATE-LIVE-1 (T121)" },
    ...{ rows: servedBy(condition), elsewhere: {} },
  });
export const LV10_NOT_AT_G0: readonly Lv10Record[] = Object.freeze([
  seam("INJ-10f", "SD-190's fault hop never forwards, so no 529 is retried (D-FIX.7-1 (2))"),
  seam("INJ-10g", "no landed seam rewrites a real response (D-FIX.7-1 (3))", {
    "REQ-KRN-301": "HOST-10h",
  }),
  seam("INJ-10s", "the receipts are the guard's in-process accounting (D-FIX.7-1 (5))"),
  seam("INJ-10t", "no landed seam rewrites a real response (D-FIX.7-1 (3))"),
  seam(
    "INJ-10u",
    "SD-190's fault hop never forwards, so no retry-after is capped (D-FIX.7-1 (2)); HOST-10v reads the timeout cap alone",
    { "REQ-POS-402": "HOST-10v" },
  ),
  atG1("CELL-10a", "its live runs under tight deadlines are funded at GATE-LIVE-1 only"),
  atG1("CELL-10c", "its live run cancelled at an approval is funded at GATE-LIVE-1 only"),
  Object.freeze<Lv10Record>({
    condition: "optional_over_budget",
    status: "not-observed",
    why: "a composed run marks every instruction root required, so no optional source is left out for its budget",
    runs: "once a composed run can mark a root optional (REC.2)",
    rows: ["REQ-KRN-734"],
    elsewhere: {},
  }),
]);
/** Each record's rows' claims at GATE-LIVE-0: held, or not claimed at this gate; never a pass. */
export const lv10RecordClaims = (records = LV10_NOT_AT_G0): ReadonlyMap<string, ClaimStatus> =>
  new Map(
    records.flatMap((r) =>
      r.rows
        .filter((row) => !(row in r.elsewhere))
        .map(
          (row) => [row, r.status === "gate-live-1" ? "not-claimed-at-this-gate" : "hold"] as const,
        ),
    ),
  );
