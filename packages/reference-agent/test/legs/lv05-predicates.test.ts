import "../no-network.js";
// T104f's predicate table (ADR-449): the table's derivation (AC2).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { howToVerify } from "./lv01-predicates.js";
import { LV05_CHECKS, LV05_EXIT, LV05_LATER, LV05_TABLE } from "./lv05-predicates.js";
import { lv05Rows } from "./lv05-rows.js";

const SPEC = readFileSync(
  fileURLToPath(new URL("../../../../docs/2_canonical_spec.md", import.meta.url)),
  "utf8",
).split("\n");
const ROWS = lv05Rows().map((r) => r.row);

describe("the table (AC2)", () => {
  it("holds one entry per row less the exit row and the GATE-LIVE-1-bound row, each at its statement line, each check a kind-V row's", () => {
    expect([LV05_EXIT, [...LV05_LATER]]).toEqual([
      ["REQ-KRN-213"],
      [
        [
          "REQ-SEC-620",
          "Appendix A names GATE-LIVE-0, its binding GATE-LIVE-1 only, on LV-04's INJ-04t (docs/2_canonical_spec_artifacts/leg-amendments-r1.csv:109); no LV-05 cell",
        ],
      ],
    ]);
    expect([...LV05_TABLE.keys()]).toEqual(
      ROWS.filter((r) => !["REQ-KRN-213", "REQ-SEC-620"].includes(r)),
    );
    const misplaced = [...LV05_TABLE.values()].filter((p) => {
      const line = Number(p.statement.split(":")[1]);
      return !(SPEC[line - 1] ?? "").includes(`</a>${p.row} |`);
    });
    expect([LV05_TABLE.size, misplaced]).toEqual([42, []]);
    // Each check is a kind-V row with a how-to-verify; each clause is one of a test, a reason, a hold.
    const how = howToVerify();
    const clauses = LV05_CHECKS.flatMap((k) => k.clauses);
    expect([
      LV05_CHECKS.filter((k) => !how.get(k.deferral)?.length).map((k) => k.deferral),
      clauses.filter((c) => [c.test, c.unelicited, c.held].filter(Boolean).length !== 1),
      clauses.flatMap((c) => c.rows).filter((r) => !ROWS.includes(r)),
    ]).toEqual([[], [], []]);
    // The checks so far: each row they bear on names them.
    const named = LV05_CHECKS.flatMap((k) =>
      k.clauses.flatMap((c) =>
        c.rows.filter((r) => LV05_TABLE.get(r)?.source.deferrals.includes(k.deferral) !== true),
      ),
    );
    expect(named).toEqual(["REQ-KRN-213"]);
  });
});
