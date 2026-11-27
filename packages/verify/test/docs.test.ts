// T89a deliverable 7 (T89 AC7's docs half, moved; REQ-KRN-628, -632): the verify docs page. It names the
// part's surface, each an export in the API report. Its adoption section shows `test/adopter.ts` as it
// is, which runs here on testkit's bare loop against the kit's fixtures, and says the indexed example is
// planned, naming no example file. Each claim names one of BM-STATUS-01's layer words and none above
// `fixture-verified`; the page names the owed legs and holds none of the refused phrases. With the
// adoption section or the claims removed, the page's problems are not empty.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createBareLoop, createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { adopt } from "./adopter.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const PAGE = read("README.md");
const ADOPTER = read("test/adopter.ts");
const EXPORTS = new Set(
  Object.keys((JSON.parse(read("api/index.api.json")) as { exports: object }).exports),
);
/** BM-STATUS-01's six layer words; a C0 claim reaches no further than the first two. */
const LAYERS = [
  "engineered",
  "fixture-verified",
  "staging-verified",
  "live-executed",
  "public",
  "human-completed",
];
const REFUSED = /prior project|predecessor|earlier codebase/iu;
/** The surface the page names, each in a code span and each exported. */
const SURFACE = [
  "bindTaskContract",
  "C0_TASK_LIMITS",
  "shareRecord",
  "checkValidator",
  "verdictOf",
  "handlingOf",
  "createTestCommand",
  "TEST_COMMAND_PLACEMENT",
  "TEST_COMMAND_LIMITS",
  "createCompletionGate",
  "VERDICT_KINDS",
  "requirementVerdictDraft",
  "taskVerdictDraft",
  "foldAttempts",
  "VERIFICATION_LIMITS",
  "isHeld",
  "TestCommandDeps",
  "OracleFiles",
  "ProtectionView",
  "PlacementView",
  "ProtectionRefusal",
  "ORACLE_CONTROLS",
  "checkControl",
  "controlVerdicts",
];
const LEGS = ["LV-01", "T101", "T121", "G0-01t", "byte scan", "HOST-01b", "LV-02", "T103"];
const MORE_LEGS = ["LV-10", "T105", "LV-04", "T115", "CI-11a"];

/** The text under the `## <title>` heading, up to the next one, or "" when there is none. */
function section(text: string, title: string): string {
  const at = text.indexOf(`\n## ${title}\n`);
  if (at < 0) {
    return "";
  }
  const next = text.indexOf("\n## ", at + 1);
  return text.slice(at, next < 0 ? undefined : next);
}
/** What the page fails of its rules, by name: none for a page that holds them all. */
function problems(page: string): string[] {
  const out: string[] = [];
  const adoption = section(page, "Adopting `verify` by hand");
  if (!adoption.includes(`\`\`\`ts\n${ADOPTER}\`\`\`\n`)) {
    out.push("the adoption section does not show the adopter as it is");
  }
  if (!adoption.includes("planned") || !adoption.includes("`sandbox-local`")) {
    out.push("the adoption section does not say the indexed example is planned");
  }
  const claims = section(page, "Claims and their evidence layers");
  const rows = claims.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| claim"));
  if (rows.length < 5) {
    out.push("the claims table is missing");
  }
  for (const r of rows) {
    const layer = r.split("|")[2]?.trim() ?? "";
    if (!LAYERS.slice(0, 2).includes(layer)) {
      out.push(`a claim names a layer above fixture-verified: ${layer}`);
    }
  }
  for (const leg of [...LEGS, ...MORE_LEGS]) {
    if (!claims.includes(leg)) {
      out.push(`the claims do not name ${leg}`);
    }
  }
  if (REFUSED.test(page)) {
    out.push("a refused phrase");
  }
  return out;
}

describe("the verify docs page (T89a deliverable 7)", () => {
  it("names its surface, each an export in the API report, and uses only the neutral phrase", () => {
    for (const name of SURFACE) {
      expect(PAGE, name).toContain(`\`${name}\``);
      expect(EXPORTS.has(name), name).toBe(true);
    }
    expect(PAGE).toContain("This package contains no third-party proprietary material.");
    expect(problems(PAGE)).toEqual([]);
  });

  it("shows the adopter as it is, which completes the bare loop over the kit's fixtures, and names no example file", async () => {
    const f = createLoopFixture();
    const loop = createBareLoop(f.config, { ...f.seams, ...f.deps, ...adopt(f.seams) });
    expect((await loop.run(f.task, { maxSteps: 4 })).outcome).toBe("completed");
    const row = read("../../examples/index.csv")
      .split("\n")
      .find((l) => l.startsWith("verify,"));
    expect(row?.split(",")).toEqual([
      "verify",
      "",
      "verify;sandbox-local",
      "C0",
      "planned (U1 §7.3)",
    ]);
    expect(PAGE).not.toMatch(/examples\/verify\//u);
  });

  it("fails without its adoption section or its claims, or with a layer above fixture-verified", () => {
    const without = (title: string) => PAGE.replace(section(PAGE, title), "\n");
    expect(problems(without("Adopting `verify` by hand"))).toContain(
      "the adoption section does not show the adopter as it is",
    );
    expect(problems(without("Claims and their evidence layers"))).toContain(
      "the claims table is missing",
    );
    const raised = PAGE.replace("| fixture-verified |", "| live-executed |");
    expect(problems(raised)).toContain(
      "a claim names a layer above fixture-verified: live-executed",
    );
  });
});
