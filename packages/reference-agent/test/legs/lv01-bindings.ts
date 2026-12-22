// T101d's LV-01 bindings at GATE-LIVE-0 (T101's deliverable 3, moved here by ruling 2 for T101, point 6;
// ADR-413), read from `leg-amendments-r1.csv`, never hand-copied: each LV-01 binding line, and the line
// whose row LV-01 evidences inside another leg's runs (REQ-SEC-238, an LV-03 row). Line 116 is LV-10's
// REQ-KRN-119 and is not read. Each binding names its evidencing leg, the catalogued cell its line names
// (none where that leg's cell id cannot be named before it lands: the contract's stop clause records the
// condition its line names instead), its gates and its reading at GATE-LIVE-0. A bound row passes only on
// its evidencing leg's cell at its gate: no LV-01 cell lists it, so until T102 to T105 land the claim
// report reads it `not-run` ("no cell at this gate"), and a GATE-LIVE-1-only binding
// `not-claimed-at-this-gate`.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { ClaimReport, ClaimStatus } from "./claim-report.js";
import { CATALOGUE } from "./driver.js";

const FILE = "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv";
const LINE =
  /^(LV-[0-9]{2}),binding,.*?binding \(\+0 model runs; ([^)]*)\): (REQ-[A-Z]+-[0-9]+) is evidenced on (LV-[0-9]{2}) by (.*?)"?,"OQ-02/u;
const CELL = /\b(?:INJ|HOST|CELL|CI)-[0-9]{2}[a-z]\b/gu;
const GATES = ["GATE-LIVE-0", "GATE-LIVE-1"] as const;

export interface Lv01Binding {
  readonly row: string;
  /** Its line in `leg-amendments-r1.csv`. */
  readonly line: number;
  /** The leg whose cell evidences it: the named cell's leg, else the leg its line names. */
  readonly leg: string;
  /** The catalogued cell its line names, if any. */
  readonly cell?: string;
  /** The condition its line names, as written. */
  readonly condition: string;
  readonly gates: readonly string[];
  /** Its reading at GATE-LIVE-0 while no evidencing cell has landed. */
  readonly g0: Extract<ClaimStatus, "not-run" | "not-claimed-at-this-gate">;
}

/** The LV-01 bindings in `text`, the committed leg amendments by default. */
export function lv01Bindings(
  text = readFileSync(fileURLToPath(new URL(`../../../../${FILE}`, import.meta.url)), "utf8"),
): readonly Lv01Binding[] {
  return text.split("\n").flatMap((l, i) => {
    const m = LINE.exec(l);
    if (!m || (m[1] !== "LV-01" && m[4] !== "LV-01")) {
      return [];
    }
    const [, , when = "", row = "", on = "", condition = ""] = m;
    const cell = [...condition.matchAll(CELL)]
      .map((c) => c[0])
      .find((id) => CATALOGUE.some((e) => e.id === id));
    const leg = CATALOGUE.find((e) => e.id === cell)?.leg ?? on;
    const gates = GATES.filter((g) => when.includes(g));
    const g0 = gates.includes("GATE-LIVE-0") ? "not-run" : "not-claimed-at-this-gate";
    return [{ row, line: i + 1, leg, ...(cell ? { cell } : {}), condition, gates, g0 }];
  });
}
export const LV01_BINDINGS: readonly Lv01Binding[] = Object.freeze(lv01Bindings());

/** How `claims` reads each binding: its status, and each LV-01 cell listing it (none may). */
export function boundClaims(claims: ClaimReport, bindings = LV01_BINDINGS) {
  return bindings.map((b) => {
    const row = claims.rows.find((r) => r.row === b.row);
    const listed = (row?.cells ?? []).filter((c) => c.leg === "LV-01").map((c) => c.cell);
    return { row: b.row, expected: b.g0, status: row?.status, listed };
  });
}
