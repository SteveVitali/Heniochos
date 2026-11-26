import "./no-network.js";
// T81a AC2, AC4 and AC5 (REQ-KRN-700, -706, -736): the instructions docs page. It names the part's
// surface; its adoption section shows `test/adopter.ts` as it is, and each adoption runs here alone
// against the kit's fixtures; its ports section names public exports; its matrix equals
// `matrixTable()` at the recorded revision, and every case a row names is in the kit's S3 lists; each
// claim names a layer no higher than its evidence reached; and its residual matrix has REQ-KRN-736's
// six classes. With a section or a row's case removed, the checks fail.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest } from "@heniochos/contracts";
import { SKILLS_PIN } from "@heniochos/instructions";
import { describe, expect, it } from "vitest";
import { adoptInstructions, adoptSkill } from "./adopter.js";
import { kit } from "./kit.js";
import { MATRIX, NATIVE_LAYER, REFERENCE_LAYER, REVISIONS, matrixTable } from "./matrix.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const PAGE = read("README.md");
const ADOPTER = read("test/adopter.ts");
const EXPORTS = new Set(
  Object.keys((JSON.parse(read("api/index.api.json")) as { exports: object }).exports),
);
const CASE_IDS = (kit.scenarios ?? []).map((c) => c.id);
/** BM-STATUS-01's six layer words; a C0 claim reaches no further than the first two. */
const LAYERS = [
  "engineered",
  "fixture-verified",
  "staging-verified",
  "live-executed",
  "public",
  "human-completed",
];
const REACHED = LAYERS.slice(0, 2);
/** REQ-KRN-736's claim classes, in its order. */
const CLASSES = [
  "conformance",
  "erasure",
  "hook coverage",
  "token savings",
  "recall quality",
  "latency",
];
/** The surface the page names, each in a code span and each exported. */
const SURFACE = [
  "compileInstructions",
  "sourceConfiguration",
  "forAction",
  "revealInstruction",
  "observeChanges",
  "suppressInstruction",
  "resumeInstructions",
  "selectWithinBudget",
  "checkStaticAssets",
  "checkStaticPrefix",
  "nodeFiles",
  "identify",
  "treeDigest",
  "verifyLoad",
  "installSteps",
  "offersInstall",
  "selectLoadable",
  "admit",
  "commitAdmission",
  "foldAdmissions",
  "admissionReader",
  "reconcileAdmissions",
  "declaredClaims",
  "checkUpdate",
  "createSkills",
  "readSkillFile",
  "SKILLS_PIN",
  "SKILLS_PROFILE",
  "SKILL_REFUSALS",
  "catalogueChannel",
  "SKILL_LIMITS",
  "ScriptRun",
];

/** The text under the `## <title>` heading, up to the next one, or "" when the page has none. */
function section(page: string, title: string): string {
  const at = page.indexOf(`\n## ${title}\n`);
  if (at < 0) {
    return "";
  }
  const next = page.indexOf("\n## ", at + 1);
  return page.slice(at, next < 0 ? undefined : next);
}
/** A table's body rows under the header row that starts `| <first> |`, as trimmed cells. */
function rows(text: string, first: string): string[][] {
  const lines = text.split("\n");
  const head = lines.findIndex((l) => l.startsWith(`| ${first} |`));
  if (head < 0) {
    return [];
  }
  const body = [];
  for (const line of lines.slice(head + 2)) {
    if (!line.startsWith("|")) {
      break;
    }
    body.push(
      line
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim()),
    );
  }
  return body;
}
const spans = (cell: string) => [...cell.matchAll(/`([^`]+)`/gu)].map((m) => m[1] as string);

/** What the page gets wrong, against the case ids the kit's S3 runs: [] for a page that passes. */
function problems(page: string, caseIds: readonly string[]): string[] {
  const out: string[] = [];
  for (const name of SURFACE) {
    if (!page.includes(`\`${name}`) || !EXPORTS.has(name)) {
      out.push(`surface ${name}`);
    }
  }
  const snippet = /```ts\n([\s\S]*?)```/u.exec(section(page, "Adopting `instructions` by hand"));
  if (snippet?.[1] !== ADOPTER) {
    out.push("adoption snippet");
  }
  const ports = rows(section(page, "Standalone ports"), "part");
  for (const seam of kit.required?.seams ?? []) {
    if (!ports.some((r) => r[1] === `\`SkillsDeps.${seam}\``)) {
      out.push(`port SkillsDeps.${seam}`);
    }
  }
  for (const r of ports) {
    const named = [...spans(r[1] ?? "").map((s) => s.split(".")[0]), ...spans(r[2] ?? "")];
    out.push(...named.filter((n) => !EXPORTS.has(n ?? "")).map((n) => `port ${n}`));
  }
  const matrix = section(page, "The skills conformance matrix");
  if (!matrix.includes(matrixTable()) || !matrix.includes(`revision ${MATRIX.revision},`)) {
    out.push("matrix");
  }
  for (const r of MATRIX.rows) {
    out.push(...r.native.cases.filter((id) => !caseIds.includes(id)).map((id) => `case ${id}`));
  }
  const claims = rows(section(page, "Claims and their evidence layers"), "claim");
  if (claims.length === 0 || claims.some((r) => !REACHED.includes(r[1] ?? ""))) {
    out.push("claim layers");
  }
  const residual = rows(section(page, "Residual matrix"), "claim class");
  if (residual.map((r) => r[0]).join() !== CLASSES.join()) {
    out.push("residual matrix");
  }
  if (/prior project|predecessor|earlier codebase/iu.test(page)) {
    out.push("refused phrase");
  }
  return out;
}

describe("the instructions docs page (T81a)", () => {
  it("names the surface, shows the adopter as it is, names public ports, and carries the matrix, the claims and the residuals", () => {
    expect(problems(PAGE, CASE_IDS)).toEqual([]);
    for (const leg of ["LV-13", "T119", "LV-11's CI-11a", "T121", "LV-07", "T117"]) {
      expect(section(PAGE, "The example and the owed legs"), leg).toContain(leg);
    }
  });

  it("fails with the matrix, the residual matrix or the adoption section removed, or a row's case dropped from the kit", () => {
    for (const title of [
      "The skills conformance matrix",
      "Residual matrix",
      "Adopting `instructions` by hand",
    ]) {
      expect(problems(PAGE.replace(section(PAGE, title), ""), CASE_IDS), title).not.toEqual([]);
    }
    const held = MATRIX.rows[0]?.native.cases[0] ?? "";
    const dropped = problems(
      PAGE,
      CASE_IDS.filter((id) => id !== held),
    );
    expect(dropped.length).toBeGreaterThan(0);
    expect(new Set(dropped)).toEqual(new Set([`case ${held}`]));
  });

  it("keeps the matrix revisioned against the pin, with three separate columns and each layer", () => {
    const digests = Object.keys(REVISIONS).map(Number);
    expect(MATRIX.revision).toBe(Math.max(...digests));
    expect(digest(MATRIX.rows)).toEqual({ ok: true, value: REVISIONS[MATRIX.revision] });
    expect(MATRIX.pin.commit).toBe(SKILLS_PIN.commit);
    expect(MATRIX.rows.map((r) => r.k5)).toEqual(Array.from({ length: 15 }, (_, i) => 203 + i));
    expect([REFERENCE_LAYER, NATIVE_LAYER]).toEqual(LAYERS.slice(0, 2));
    for (const r of MATRIX.rows) {
      // A surface the pin does not specify cites the frontmatter table.
      expect(r.prose.specified || r.prose.lines.join() === SKILLS_PIN.lines.fields, r.surface).toBe(
        true,
      );
      expect(
        r.prose.lines.every((l) => /^L\d+(?:-L\d+)?$/u.test(l)),
        r.surface,
      ).toBe(true);
      expect(r.native.codes.length + r.native.cases.length > 0, r.surface).toBe(true);
    }
  });

  it("runs each adoption alone against the kit's fixtures, with only public entries and node built-ins", async () => {
    const guidance = await adoptInstructions();
    expect(guidance).toHaveLength(2);
    expect(guidance[0]).toContain("Run the tests before every commit.");
    expect(guidance[1]).toContain("Indent pkg with two spaces.");
    const skill = await adoptSkill();
    expect(skill.metadata).toContain("- fmt (local/fmt): Format the code.");
    expect(skill.metadata).not.toContain("Run the formatter");
    expect(skill.body).toContain("\nRun the formatter on every changed file.\n");
    expect(skill.body).toContain('trust="untrusted"');
    const from = [...ADOPTER.matchAll(/ from "([^"]+)";/gu)].map((m) => m[1] as string);
    expect(
      from.filter((f) => !/^(?:@heniochos\/[a-z-]+(?:\/[a-z]+)?|node:[a-z]+)$/u.test(f)),
    ).toEqual([]);
  });
});
