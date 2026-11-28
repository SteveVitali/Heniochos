// T92a deliverable 4 (T92 AC4's docs clause, moved; REQ-ARCH-1501, REQ-EVAL-501; ADR-292): the evals docs
// page. It names the part's surface, each an export in the API report, and the identity record as the
// identity closure. Its adoption section shows `test/adopter.ts` as it is, which runs here on testkit's
// bare loop against the kit's fixtures, and names both example files of the indexed row. Each claim
// names one of BM-STATUS-01's layer words and none above `fixture-verified`; the page names the owed
// legs and holds none of the refused phrases. With the adoption section or the claims removed, or a
// claim's layer raised, the page's problems are not empty.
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
const EXAMPLES = ["examples/evals/score.ts", "examples/evals/local-task.ts"];
/** The surface the page names, each in a code span and each exported. */
const SURFACE = [
  "checkDeclaration",
  "declarationDigest",
  "declares",
  "checkValue",
  "passes",
  "checkValidatorDeclaration",
  "scoreRecord",
  "checkScoreRecord",
  "instrumentError",
  "INSTRUMENT_ERRORS",
  "qualify",
  "createMeasurement",
  "scoreRecordedBody",
  "MEASUREMENT_SCHEMAS",
  "appendOwned",
  "aggregate",
  "ScorerAggregate",
  "DEFAULT_TRIAL_POLICY",
  "checkTrialPolicy",
  "retryAllowed",
  "checkTrial",
  "sealDataset",
  "DatasetVersion",
  "caseRecord",
  "createDatasetStore",
  "BENCHMARK_FIXTURE_SCHEMA_ID",
  "checkBenchmarkFixture",
  "fixtureDataset",
  "createRewardFileVerifier",
  "REWARD_FILE_KIND",
  "instrumentDigest",
  "CLEAR_PROGRAM",
  "readRewards",
  "rewardValue",
  "VERIFIER_LIMITS",
  "createScoringRuns",
  "OpenScoringRun",
  "SCORING_PRODUCERS",
  "MAX_SCORING_ATTEMPTS",
  "createLocalTaskRunner",
  "LOCAL_TASK_RUNNER",
  "RUNNER_LIMITS",
  "trialId",
  "LocalTaskReport",
  "identityClosure",
  "IDENTITY_CLOSURE_SCHEMA_ID",
  "checkIdentityClosure",
];
const LEGS = ["LV-01", "T101", "T121", "HOST-01s", "G0-01t", "byte scan", "LV-09", "T118"];
const MORE_LEGS = ["LV-11", "CI-11a", "T106"];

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
  const adoption = section(page, "Adopting `evals` by hand");
  if (!adoption.includes(`\`\`\`ts\n${ADOPTER}\`\`\`\n`)) {
    out.push("the adoption section does not show the adopter as it is");
  }
  for (const file of EXAMPLES) {
    if (!adoption.includes(`\`${file}\``)) {
      out.push(`the adoption section does not name ${file}`);
    }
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
  if (!page.includes("## The local-task runner, the identity closure and dataset custody")) {
    out.push("the identity record is not named the identity closure");
  }
  if (REFUSED.test(page)) {
    out.push("a refused phrase");
  }
  return out;
}

describe("the evals docs page (T92a deliverable 4)", () => {
  it("names its surface, each an export in the API report, and uses only the neutral phrase", () => {
    for (const name of SURFACE) {
      expect(PAGE, name).toContain(`\`${name}\``);
      expect(EXPORTS.has(name), name).toBe(true);
    }
    expect(PAGE).toContain("This package contains no third-party proprietary material.");
    expect(problems(PAGE)).toEqual([]);
  });

  it("shows the adopter as it is, which completes the bare loop over the kit's fixtures, and names the indexed row's files", async () => {
    const f = createLoopFixture();
    const loop = createBareLoop(f.config, { ...f.seams, ...f.deps, ...(await adopt(f.seams)) });
    expect((await loop.run(f.task, { maxSteps: 4 })).outcome).toBe("completed");
    const row = read("../../examples/index.csv")
      .split("\n")
      .find((l) => l.startsWith("evals,"));
    expect(row?.split(",").slice(0, 4)).toEqual(["evals", EXAMPLES[0], "contracts;evals", "C0"]);
    for (const file of EXAMPLES) {
      expect(read(`../../${file}`).length, file).toBeGreaterThan(0);
    }
  });

  it("fails without its adoption section or its claims, or with a layer above fixture-verified", () => {
    const without = (title: string) => PAGE.replace(section(PAGE, title), "\n");
    expect(problems(without("Adopting `evals` by hand"))).toEqual(
      expect.arrayContaining([
        "the adoption section does not show the adopter as it is",
        ...EXAMPLES.map((f) => `the adoption section does not name ${f}`),
      ]),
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
