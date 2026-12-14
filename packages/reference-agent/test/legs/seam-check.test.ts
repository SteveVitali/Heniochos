import "../no-network.js";
// T100's G0 seam check (direction 4; ADR-393): each GATE-LIVE-0 condition's composed seam against the
// slots FIX.7's close confirms (ADR-392), INJ-01a's first. A condition with no composed seam is a
// `seam-finding` the driver refuses, its basis naming its evidence: D-FIX.7-1's item, or ADR-393 for
// INJ-02h and INJ-04r. No runnable condition names a seam round 1 does not compose.
import { describe, expect, it } from "vitest";
import { CATALOGUE, admit } from "./driver.js";

/** Seams round 1 does not compose (ruling 1 for FIX.7, points 4 and 5), as a condition names them. */
const ABSENT =
  /SD-187|SD-190|fault hop|resolver stub|injected SQLite dependency|SqliteStoreDeps|lease transport/u;
/** The conditions FIX.7's rulings leave without a slot: F1, F3 to F5, and D-FIX.7-1 (7). */
const RULED = ["INJ-01a", "INJ-05a", "INJ-02g", "INJ-10f", "INJ-10u", "INJ-01u", "INJ-10g"];
RULED.push("INJ-10t", "INJ-02p", "INJ-10s", "INJ-06b", "INJ-09e");

/** Each G0 condition's check, INJ-01a's first: the seam kinds it enters, or the driver's finding. */
function seamCheck() {
  const g0 = CATALOGUE.filter((e) => e.gates.includes("GATE-LIVE-0"));
  const first = g0.filter((e) => e.id === "INJ-01a");
  return [...first, ...g0.filter((e) => e.id !== "INJ-01a")].map((e) => {
    const a = admit(e.id);
    return [e.id, a.ok ? e.enters.join("+") : `${a.error.code}: ${e.basis ?? ""}`] as const;
  });
}

describe("the G0 seam check (T100, direction 4)", () => {
  it("checks INJ-01a first and finds each G0 condition FIX.7 leaves without a slot, with its evidence", () => {
    const checked = seamCheck();
    expect(checked[0]).toEqual([
      "INJ-01a",
      expect.stringMatching(/^seam_missing: D-FIX\.7-1 \(6\)/u),
    ]);
    const found = checked.filter(([, s]) => s.startsWith("seam_missing")).map(([id]) => id);
    const g0 = new Set(checked.map(([id]) => id));
    expect(found.sort()).toEqual(RULED.filter((id) => g0.has(id)).sort());
    expect(checked.filter(([, s]) => s === "")).toEqual([]);
  });

  it("names no uncomposed seam on a runnable condition, and gives every seam-finding its evidence", () => {
    const runnable = CATALOGUE.filter((e) => e.status === "runnable");
    expect(runnable.filter((e) => ABSENT.test(e.seam ?? "")).map((e) => e.id)).toEqual([]);
    const findings = CATALOGUE.filter((e) => e.status === "seam-finding");
    expect(RULED.filter((id) => !findings.some((e) => e.id === id))).toEqual([]);
    const own = findings.filter((e) => !RULED.includes(e.id));
    expect(own.map((e) => [e.id, e.basis?.startsWith("ADR-393, as D-FIX.7-1 (4)")])).toEqual([
      ["INJ-02h", true],
      ["INJ-04r", true],
    ]);
    const cited = /^D-FIX\.7-1 \(\d\); ruling 1 for FIX\.7, point [45]: /u;
    expect(findings.filter((e) => !own.includes(e) && !cited.test(e.basis ?? ""))).toEqual([]);
  });
});
