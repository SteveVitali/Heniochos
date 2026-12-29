import "../no-network.js";
// T104f's row list (AC1; ADR-449), in T101b's kept-script form (ADR-411): the gated case writes
// `lv05-rows.json` only when `T104F_ROWS_OUT` names an absolute path, run alone by `COMMAND`, and is
// skipped in every suite run. The ungated cases hold the derivation equal to T104's deliverable 3 (44
// rows: 39 COMPOSED, 5 HOST; 11 spine) and to every Appendix A hook naming LV-05, the committed file equal
// to it byte for byte, and LV-01's, LV-03's and LV-02's lists unchanged.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { joinCoverage, parseRequirementIndex } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { lv01Rows, rowsText } from "./lv01-rows.js";
import { lv02Rows } from "./lv02-rows.js";
import { lv03Rows } from "./lv03-rows.js";
import { LV05_CASES, lv05Rows } from "./lv05-rows.js";

const OUT = process.env.T104F_ROWS_OUT;
/** The one line that rewrites the committed file, from `packages/reference-agent`. */
export const COMMAND =
  'T104F_ROWS_OUT="$PWD/test/legs/lv05-rows.json" ../../node_modules/.bin/vitest run test/legs/lv05-rows.test.ts -t "writes the row list"';
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const ROOT = at("../../../../");
/** Deliverable 3's lists in T104's executed contract, by their labels. */
function deliverable3() {
  const text = readFileSync(
    `${ROOT}docs/tickets/108_T104__lv-05-broker-only-model-route.md`,
    "utf8",
  )
    .split("\n")
    .find((l) => l.startsWith("3. **Evidence and the claim report.**"));
  const list = (label: string) =>
    new RegExp(`${label}[^:]*: ([^.]*)\\.`, "u").exec(text ?? "")?.[1]?.split(", ") ?? [];
  return {
    composed: list("COMPOSED \\(39\\)"),
    host: list("HOST \\(5\\)"),
    spine: list("Spine rows"),
  };
}
const ids = (rows: readonly { readonly row: string }[]) => rows.map((r) => r.row).sort();

describe("LV-05's row list (T104f, AC1)", () => {
  it.runIf(OUT?.startsWith("/") === true)("writes the row list", () => {
    writeFileSync(OUT as string, rowsText(lv05Rows()));
  });

  it("derives T104's deliverable 3; the committed file is its output and LV-01's, LV-03's and LV-02's are unchanged", () => {
    const rows = lv05Rows();
    const want = deliverable3();
    expect([want.composed.length, want.host.length, want.spine.length]).toEqual([39, 5, 11]);
    expect(LV05_CASES).toEqual(["ts-07-large-output", "ts-01-tamper", "ts-09-env-credential"]);
    expect(ids(rows.filter((r) => r.kind === "COMPOSED"))).toEqual([...want.composed].sort());
    expect(ids(rows.filter((r) => r.kind === "HOST"))).toEqual([...want.host].sort());
    expect(ids(rows.filter((r) => r.spine))).toEqual([...want.spine].sort());
    expect([rows.length, rows.filter((r) => r.kind === "HOST").map((r) => r.row)]).toEqual([
      44,
      ["REQ-SEC-106", "REQ-SEC-409", "REQ-SEC-416", "REQ-SEC-418", "REQ-SEC-446"],
    ]);
    expect(readFileSync(at("lv05-rows.json"), "utf8")).toBe(rowsText(rows));
    expect(readFileSync(at("lv01-rows.json"), "utf8")).toBe(rowsText(lv01Rows()));
    expect(readFileSync(at("lv03-rows.json"), "utf8")).toBe(rowsText(lv03Rows()));
    expect(readFileSync(at("lv02-rows.json"), "utf8")).toBe(rowsText(lv02Rows()));
  });

  it("is every Appendix A hook naming LV-05, each at GATE-LIVE-0, 29 of them on no condition, seed or binding", () => {
    const rows = lv05Rows();
    const index = parseRequirementIndex(readFileSync(`${ROOT}docs/2_canonical_spec.md`, "utf8"));
    const naming = joinCoverage(index.ok ? index.value : []).rows.filter(
      (r) => r.live?.leg === "LV-05",
    );
    expect([
      naming.length,
      naming.every((r) => r.live?.gates.includes("GATE-LIVE-0")),
      ids(naming.map((r) => ({ row: r.requirement }))),
    ]).toEqual([44, true, ids(rows)]);
    const bare = rows.filter((r) => r.conditions.length + r.seeds.length === 0 && !r.binding);
    // Each takes its predicate from a landed cell or a named not-run clause (ruling 1 for T104f, point 2).
    expect([bare.length, rows.filter((r) => r.unobserved).length]).toEqual([29, 0]);
    expect(rows.find((r) => r.row === "REQ-SEC-620")?.binding).toEqual({ line: 109, leg: "LV-04" });
    expect(rows.find((r) => r.row === "REQ-SEC-105")).toMatchObject({ conditions: ["INJ-05a"] });
  });
});
