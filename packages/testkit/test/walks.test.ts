// T20 AC4 and AC8 (SD-049; REQ-ARCH-908, C0 walks only): the catalogue lists each C0 walk's adverse
// branches with their X3 §8 bindings, and a claim check fails for a feature whose walk branches have
// no run result. The catalogue is read against the ratified spec's §14.1, X3 §8 and X2's walk tables,
// all frozen at the pinned spec. The recall residual's branches (§3.4.2, OQ-02) are never passed.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type EvidenceCell, WALK_CATALOGUE, checkWalkClaim } from "../src/index.js";
import { attempt, cell, notRun } from "./support/cells.js";

const DOCS = new URL("../../../docs/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, DOCS), "utf8");
const SPEC = read("2_canonical_spec.md");
const S14_1 = SPEC.slice(SPEC.indexOf('<a id="s14-1"></a>'), SPEC.indexOf("### 14.2"));
const X2 = read("design/X2_scenario_walks.md");
const X3_8 = ((t) =>
  t.slice(t.indexOf("## 8. Final architecture disposition"), t.indexOf("## 9. ")))(
  read("design/X3_architecture_and_g2_readout.md"),
);
const walk = (id: string) => WALK_CATALOGUE.find((w) => w.walk === id);
const live = (id: string, over: Partial<EvidenceCell> = {}) =>
  cell(id, { requirements: ["REQ-ARCH-908"], layer: "live-executed", ...over });
const passedFor = (id: string) => (walk(id)?.branches ?? []).map((b) => live(b.id));
const codes = (r: ReturnType<typeof checkWalkClaim>) =>
  r.ok ? [] : r.error.map((i) => [i.code, i.path[1]]);

describe("the C0 walks' adverse-branch catalogue (AC4)", () => {
  it("lists exactly the walks §14.1 gives a C0 cell, each with its X3 §8 disposition", () => {
    const c0 = [...S14_1.matchAll(/^\| \[(S-[a-l])\][^|]*\|[^|]*\|([^|]*)\|/gmu)]
      .filter((m) => (m[2] as string).includes("C0 ·"))
      .map((m) => m[1]);
    expect(WALK_CATALOGUE.map((w) => w.walk)).toEqual(c0);
    for (const w of WALK_CATALOGUE) {
      const row =
        X3_8.split("\n").find((l) => l.includes(`id="walk-${w.walk.toLowerCase()}"`)) ?? "";
      expect(row, w.walk).toContain(w.disposition);
    }
  });

  it("covers every step of each walk's X2 table, and binds every branch to one of its walk's bindings", () => {
    for (const w of WALK_CATALOGUE) {
      const start = X2.search(new RegExp(`^## [0-9]+\\. ${w.walk} `, "mu"));
      const section = X2.slice(start, X2.indexOf("\n## ", start + 1));
      const steps = [...section.matchAll(/^\| ([a-z][0-9]+) /gmu)].map((m) => m[1]);
      expect(steps.length, w.walk).toBeGreaterThan(0);
      expect(
        [...new Set(w.branches.map((b) => /^S-[a-z]\.([a-z][0-9]+)[a-z]?$/u.exec(b.id)?.[1]))],
        w.walk,
      ).toEqual(steps);
      for (const b of w.branches) {
        expect(Object.keys(w.bindings), b.id).toContain(b.binding);
      }
      expect(
        w.branches.some((b) => b.slice === "C0"),
        w.walk,
      ).toBe(true);
    }
    const ids = WALK_CATALOGUE.flatMap((w) => w.branches.map((b) => b.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("marks the recall residual's LV-02 conditions (AC8): reconciliation after a subject is terminal, and the migration with live runs", () => {
    expect(
      WALK_CATALOGUE.flatMap((w) =>
        w.branches.filter((b) => b.residual === "OQ-02").map((b) => b.id),
      ),
    ).toEqual(["S-a.a10", "S-g.g1"]);
    expect(SPEC).toContain("REQ-ARCH-908 and REQ-SEC-714 (c: not definable without added runs)");
  });
});

describe("the walk claim check (AC4, AC8)", () => {
  it("fails a feature whose walk branches have no run result, and passes once every C0 branch passed live", () => {
    const due = (walk("S-a")?.branches ?? []).filter((b) => b.slice === "C0").map((b) => b.id);
    expect(codes(checkWalkClaim("S-a", []))).toEqual(due.map((id) => ["walk_branch_not_run", id]));
    expect(checkWalkClaim("S-a", passedFor("S-a"))).toEqual({
      ok: true,
      value: { walk: "S-a", branches: due },
    });
    expect(codes(checkWalkClaim("S-x", []))).toEqual([["walk_unknown", undefined]]);
  });

  it("fails a failed branch, a branch below the claim's layer, and a not-scorable branch, which is never passed", () => {
    const cells = passedFor("S-g");
    const swap = (id: string, c: EvidenceCell) => cells.map((x) => (x.id === id ? c : x));
    expect(
      codes(
        checkWalkClaim(
          "S-g",
          swap("S-g.g3", live("S-g.g3", { attempts: [attempt({ outcome: "failed" })] })),
        ),
      ),
    ).toEqual([["walk_branch_failed", "S-g.g3"]]);
    expect(
      codes(checkWalkClaim("S-g", swap("S-g.g2", live("S-g.g2", { layer: "fixture-verified" })))),
    ).toEqual([["walk_branch_below_layer", "S-g.g2"]]);
    expect(
      codes(
        checkWalkClaim(
          "S-g",
          swap(
            "S-g.g1",
            live("S-g.g1", { attempts: [notRun("unavailable", { reason: "not-scorable" })] }),
          ),
        ),
      ),
    ).toEqual([["walk_branch_not_run", "S-g.g1"]]);
    expect(
      checkWalkClaim("S-g", swap("S-g.g2", live("S-g.g2", { layer: "fixture-verified" })), {
        layer: "fixture-verified",
      }).ok,
    ).toBe(true);
  });

  it("requires a later slice's branches only at that slice's tier", () => {
    const c0 = (walk("S-e")?.branches ?? []).filter((b) => b.slice === "C0").map((b) => live(b.id));
    expect(checkWalkClaim("S-e", c0).ok).toBe(true);
    expect(codes(checkWalkClaim("S-e", c0, { tier: "C1" }))).toEqual([
      ["walk_branch_not_run", "S-e.e8"],
      ["walk_branch_not_run", "S-e.e9"],
    ]);
    expect(
      checkWalkClaim(
        "S-j",
        (walk("S-j")?.branches ?? []).filter((b) => b.slice === "C0").map((b) => live(b.id)),
      ).ok,
    ).toBe(true);
  });
});
