// T88 AC5 (REQ-DX-111, REQ-KRN-110): the strategies docs page. It names the part's surface, each an
// export in the API report; its family table names each strategy's family and knobs as declared; its
// adoption section shows `test/adopter.ts` as it is, which runs here on testkit's bare loop against
// the kit's fixtures, and names the indexed example, which the example index lists; each claim names
// a layer no higher than `fixture-verified`, and the page names the owed legs.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { STRATEGIES } from "@heniochos/strategies";
import { createBareLoop, createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { adopt } from "./adopter.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const PAGE = read("README.md");
const EXPORTS = new Set(
  Object.keys((JSON.parse(read("api/index.api.json")) as { exports: object }).exports),
);
const SURFACE = [
  "toolLoop",
  "verifyRetry",
  "withVerification",
  "selectStrategy",
  "STRATEGIES",
  "TOOL_LOOP_ID",
  "VERIFY_RETRY_ID",
  "TASK_VALIDATORS",
  "readStrategyKnobs",
  "knobRegistration",
  "knobIssue",
];
const LAYERS = ["engineered", "fixture-verified", "staging-verified", "live-executed", "public"];
const LEGS = ["LV-01", "T101", "T121", "LV-11", "T106", "HOST-01h", "CI-11a"];

describe("the strategies docs page (T88 AC5)", () => {
  it("names its surface, each an export, and its family table as the strategies declare it", () => {
    for (const name of SURFACE) {
      expect(PAGE, name).toContain(`\`${name}\``);
      expect(EXPORTS.has(name), name).toBe(true);
    }
    for (const s of STRATEGIES) {
      const row = PAGE.split("\n").find((l) => l.includes(`| \`${s.family}\` |`)) ?? "";
      expect(
        s.knobs.every((k) => row.includes(`\`${k.name}\``)),
        s.id,
      ).toBe(true);
    }
  });

  it("shows the adopter as it is, which completes the bare loop over the kit's fixtures", async () => {
    expect(PAGE).toContain(`\`\`\`ts\n${read("test/adopter.ts")}\`\`\`\n`);
    const f = createLoopFixture();
    const adoption = adopt(f.seams);
    const loop = createBareLoop(f.config, { ...f.seams, ...f.deps, ...adoption });
    expect((await loop.run(f.task, { maxSteps: 4 })).outcome).toBe("completed");
    const row = read("../../examples/index.csv")
      .split("\n")
      .find((l) => l.startsWith("strategies,"));
    expect(row?.split(",").slice(1, 3)).toEqual([
      "examples/strategies/swap.ts",
      "contracts;strategies",
    ]);
    expect(PAGE).toContain("`examples/strategies/swap.ts`");
  });

  it("states every claim at most fixture-verified, and names the owed legs", () => {
    const claims = PAGE.slice(PAGE.indexOf("## Claims and their evidence layers"));
    const rows = claims.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| claim"));
    expect(rows.length).toBeGreaterThan(3);
    for (const r of rows) {
      const layer = r.split("|")[2]?.trim() ?? "";
      expect(LAYERS.slice(0, 2), r).toContain(layer);
    }
    for (const leg of LEGS) {
      expect(claims, leg).toContain(leg);
    }
  });
});
