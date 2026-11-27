// T85a AC4 and AC5 (REQ-PLAT-325, REQ-PLAT-324): the deployment docs page and the topology-transcript
// template. The page names the part's surface, each an export in the API report. Its adoption section
// shows `test/adopter.ts` as it is, which runs here on testkit's bare loop against the kit's fixtures,
// and names the indexed example, which imports only the packages its index row lists. Its ports are
// public exports, each claim names a layer no higher than `fixture-verified`, and it names the owed
// legs and links the template. The template holds its five sections in order, each with a cell per
// promised platform and none filled, an unverified-cells list that lists every cell, and its
// `release-gate` statement. With a section, the claims or the list removed, the checks fail.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { C0_PLATFORMS } from "@heniochos/deployment";
import { createBareLoop, createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { adopt } from "./adopter.js";
import { kit } from "./kit.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const PAGE = read("README.md");
const TEMPLATE = read("topology-transcript.md");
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
const REACHED = LAYERS.slice(0, 2);
const REFUSED = /prior project|predecessor|earlier codebase/iu;
/** The surface the page names, each in a code span and each exported. */
const SURFACE = [
  "createDeploymentSupervisor",
  "defaultLayout",
  "DEPLOYMENT_SCHEMA",
  "PROFILE_SCHEMA",
  "C0_PLATFORMS",
  "DEPLOYMENT_ROLES",
  "DEPLOYMENT_LIMITS",
  "TOPOLOGIES",
  "CUSTODY_MODES",
  "DeploymentReport",
  "DeploymentRefusal",
  "DeploymentGate",
  "DeploymentHealth",
  "DrainReport",
  "HostPort",
];
const LEGS = ["LV-01", "T101", "LV-05", "T104", "LV-11's CI-11a", "T121", "release gate"];
const SECTIONS = ["Installation", "Fault", "Recovery", "Erasure", "Restore"];
const PLATFORM_NAMES: Readonly<Record<string, string>> = { darwin: "macOS", linux: "Linux" };

/** The text under the `## <title>` heading, up to the next one, or "" when there is none. */
function section(text: string, title: string): string {
  const at = text.indexOf(`\n## ${title}\n`);
  if (at < 0) {
    return "";
  }
  const next = text.indexOf("\n## ", at + 1);
  return text.slice(at, next < 0 ? undefined : next);
}
/** A table's body rows under the header row that starts `| <first> |`, as trimmed cells. */
function rows(text: string, first: string): string[][] {
  const lines = text.split("\n");
  const head = lines.findIndex((l) => l.startsWith(`| ${first} |`));
  const body: string[][] = [];
  for (const line of head < 0 ? [] : lines.slice(head + 2)) {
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

/** What the page gets wrong: [] for a page that passes. */
function pageProblems(page: string): string[] {
  const out = SURFACE.filter((n) => !page.includes(`\`${n}`) || !EXPORTS.has(n)).map(
    (n) => `surface ${n}`,
  );
  const adoption = section(page, "Adopting `deployment` by hand");
  if (/```ts\n([\s\S]*?)```/u.exec(adoption)?.[1] !== ADOPTER) {
    out.push("adoption snippet");
  }
  if (!adoption.includes("`examples/platform/local.ts`")) {
    out.push("indexed example");
  }
  const ports = rows(section(page, "Standalone ports"), "port");
  for (const seam of kit.required?.seams ?? []) {
    if (!ports.some((r) => r[0]?.startsWith(`\`DeploymentDeps.${seam}\``))) {
      out.push(`port ${seam}`);
    }
  }
  const named = ports.flatMap((r) => [
    ...spans(r[0] ?? "").map((s) => s.split(".")[0] ?? ""),
    ...spans(r[1] ?? ""),
  ]);
  out.push(...named.filter((n) => !EXPORTS.has(n)).map((n) => `port ${n}`));
  const claims = rows(section(page, "Claims and their evidence layers"), "claim");
  if (claims.length === 0 || claims.some((r) => !REACHED.includes(r[1] ?? ""))) {
    out.push("claim layers");
  }
  const scope = section(page, "Scope and the owed legs");
  out.push(...LEGS.filter((leg) => !scope.includes(leg)).map((leg) => `leg ${leg}`));
  if (!page.includes("](topology-transcript.md)")) {
    out.push("template link");
  }
  return REFUSED.test(page) ? [...out, "refused phrase"] : out;
}

/** What the template gets wrong: [] for a template that passes. */
function templateProblems(text: string): string[] {
  const out: string[] = [];
  const titles = [...text.matchAll(/^## (.+)$/gmu)].map((m) => m[1]);
  if (titles.join() !== [...SECTIONS, "Unverified cells"].join()) {
    out.push("sections");
  }
  const listed = rows(section(text, "Unverified cells"), "section").map((r) => `${r[0]} ${r[1]}`);
  const platforms = C0_PLATFORMS.map((p) => PLATFORM_NAMES[p] ?? p);
  for (const title of SECTIONS) {
    const cells = rows(section(text, title), "platform");
    if (cells.map((r) => r[0]).join() !== platforms.join()) {
      out.push(`platforms ${title}`);
    }
    if (cells.some((r) => r.length !== 6 || r.slice(1).some((c) => c !== "unfilled"))) {
      out.push(`filled ${title}`);
    }
    out.push(
      ...platforms
        .filter((p) => !listed.includes(`${title} ${p}`))
        .map((p) => `unlisted ${title} ${p}`),
    );
  }
  if (!/reported `release-gate`[\s\S]*never filled or closed at round-1 exit/u.test(text)) {
    out.push("release-gate");
  }
  return REFUSED.test(text) ? [...out, "refused phrase"] : out;
}

describe("the deployment docs page (T85a AC4)", () => {
  it("names the surface, shows the adopter as it is, names public ports, the claims and the owed legs", () => {
    expect(pageProblems(PAGE)).toEqual([]);
  });

  it("fails with the adoption section or the claims removed, or a claim above fixture-verified", () => {
    for (const title of ["Adopting `deployment` by hand", "Claims and their evidence layers"]) {
      expect(pageProblems(PAGE.replace(section(PAGE, title), "")), title).not.toEqual([]);
    }
    const raised = PAGE.replace(
      "| fixture-verified | `test/supervisor.test.ts` |",
      "| live-executed | `test/supervisor.test.ts` |",
    );
    expect(raised).not.toBe(PAGE);
    expect(pageProblems(raised)).toEqual(["claim layers"]);
  });

  it("runs the adoption on the bare loop, and names an example that imports only its row's packages", async () => {
    const fixture = createLoopFixture();
    const adoption = await adopt();
    const loop = createBareLoop(fixture.config, { ...fixture.seams, ...fixture.deps, ...adoption });
    expect((await loop.run(fixture.task, { maxSteps: 4 })).outcome).toBe("completed");
    const file = fileURLToPath(new URL("../../../examples/platform/local.ts", import.meta.url));
    expect(existsSync(file)).toBe(true);
    const row = read("../../examples/index.csv")
      .split("\n")
      .find((l) => l.startsWith("platform,examples/platform/local.ts,"));
    const packages = (row?.split(",")[2] ?? "").split(";").map((p) => `@heniochos/${p}`);
    const imported = [...readFileSync(file, "utf8").matchAll(/ from "([^"]+)";/gu)].map(
      (m) => m[1],
    );
    expect(new Set(imported)).toEqual(new Set(packages));
  });
});

describe("the topology-transcript template (T85a AC5)", () => {
  it("holds its five sections in order, a cell per platform with none filled, every cell listed, and release-gate", () => {
    expect(templateProblems(TEMPLATE)).toEqual([]);
  });

  it("fails with a section or the list removed, or a cell filled", () => {
    for (const title of [...SECTIONS, "Unverified cells"]) {
      expect(templateProblems(TEMPLATE.replace(section(TEMPLATE, title), "")), title).not.toEqual(
        [],
      );
    }
    const filled = TEMPLATE.replace("| macOS | unfilled |", "| macOS | a transcript |");
    expect(templateProblems(filled)).toEqual(["filled Installation"]);
  });
});
