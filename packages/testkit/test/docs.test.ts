// T18 AC6 (SD-047): the testkit docs page's section for the bare loop and the fakes names each of
// them, and its example compiles against the built declarations, importing only public entry points.
// T19 AC9 (SD-048): the page itself, its conformance-kit section, and the adoption example it shows.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
const README = readFileSync(`${PACKAGE_DIR}README.md`, "utf8");
const SECTION = README.slice(README.indexOf("## Bare loop and seam fakes"));
const CONTRACTS = `${PACKAGE_DIR}../contracts/`;
const subpaths = Object.keys((JSON.parse(readFileSync(`${CONTRACTS}package.json`, "utf8")) as { exports: Record<string, unknown> }).exports).filter((k) => k !== "./package.json");
/** The public entry points as the published packages resolve them, from the built declarations. */
const paths: Record<string, string[]> = {
  "@heniochos/testkit": [`${PACKAGE_DIR}dist/index.d.ts`],
  ...Object.fromEntries(subpaths.map((k) => [k === "." ? "@heniochos/contracts" : `@heniochos/contracts/${k.slice(2)}`, [`${CONTRACTS}dist/${k === "." ? "" : `${k.slice(2)}/`}index.d.ts`]])),
};
/** The diagnostics of one snippet, compiled strictly against the built declarations only. */
function compile(text: string): string[] {
  const file = `${PACKAGE_DIR}test/__docs_snippet__.ts`;
  const options: ts.CompilerOptions = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2024, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, verbatimModuleSyntax: true, skipLibCheck: true, types: [], paths };
  const host = ts.createCompilerHost(options);
  const { getSourceFile, fileExists, readFile } = host;
  host.getSourceFile = (f, ...a) => (f === file ? ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true) : getSourceFile.call(host, f, ...a));
  host.fileExists = (f) => f === file || fileExists.call(host, f);
  host.readFile = (f) => (f === file ? text : readFile.call(host, f));
  return ts.getPreEmitDiagnostics(ts.createProgram([file], options, host)).map((d) => ts.flattenDiagnosticMessageText(d.messageText, " "));
}
/** A compile reads both packages' declarations: seconds under the parallel suite. */
const HEAVY = 60_000;

describe("the testkit docs page: the bare loop and the fakes (AC6)", () => {
  it("names the loop, each fake, the fixture, the deterministic sources and the adoption check", () => {
    expect(SECTION.length).toBeGreaterThan(0);
    for (const name of ["createBareLoop", "LoopAttachment", "LoopResult", "createFakeLedger", "createFakeModel", "createFakeExec", "createFakeDecisionPoint", "createFakeBudget", "createFakeScorer", "createLoopFixture", "steppedClock", "sequentialIds", "seededRandom", "checkPlainLibrary", "adopt(seams)"]) expect(SECTION, name).toContain(`\`${name}`);
    for (const lookup of ["environment-variable", "global", "registry", "container", "context-object"]) expect(SECTION, lookup).toContain(`\`${lookup}\``);
  });

  it("its example compiles against the built declarations and imports only public entry points; an unexported name does not compile", () => {
    const snippet = /```ts\n([\s\S]*?)```/.exec(SECTION)?.[1] ?? "";
    const imports = [...snippet.matchAll(/from "([^"]+)"/g)].map((m) => m[1] as string);
    expect(imports).toEqual(["@heniochos/contracts", "@heniochos/testkit"]);
    expect(compile(snippet)).toEqual([]);
    expect(compile(`${snippet}\nimport { trapAmbient } from "@heniochos/testkit";\nvoid trapAmbient;\n`).length).toBeGreaterThan(0);
  }, HEAVY);
});

describe("the testkit docs page and its conformance-kit section (T19 AC9)", () => {
  const KITS = README.slice(README.indexOf("## Conformance kits"));
  const EXAMPLE = fileURLToPath(new URL("../../../examples/testkit/kit.ts", import.meta.url));

  it("has its sections in order, the neutral confidentiality phrase, and no prior-project wording", () => {
    const at = ["## Evidence", "## Bare loop and seam fakes", "## Conformance kits"].map((h) => README.indexOf(h));
    expect(at.every((i) => i > 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(README).toContain("This package contains no third-party proprietary material.");
    expect(README).not.toMatch(/prior project|predecessor|earlier codebase/i);
  });

  it("names the kit, the runner, the report, the shipping check, the standalone set, the plan and the CI checks", () => {
    for (const name of ["StandaloneKit", "runStandalone", "ConformanceReport", "STAGE_TABLE", "requiredStages", "foldStage", "summarise", "validateConformanceReport", "admitForShipping", "QuarantineRecord", "STANDALONE_REQUIRED", "NEXT_ADOPTION_TIER", "conformancePlan", "checkConformancePlan", "PolicyCase", "FloorCase", "KnobCase", "LimitCase", "LiveLeg", "krn-221.conformance-kits", "arch-901.standalone-set", "not-applicable", "knob_inert", "stage_not_run"]) expect(KITS, name).toContain(`\`${name}`);
  });

  it("shows the adoption example as it is, which compiles importing only public testkit exports; an unexported name does not", () => {
    const snippet = /```ts\n([\s\S]*?)```/.exec(KITS)?.[1] ?? "";
    expect(snippet).toBe(readFileSync(EXAMPLE, "utf8"));
    expect([...snippet.matchAll(/from "([^"]+)"/g)].map((m) => m[1])).toEqual(["@heniochos/testkit"]);
    expect(compile(snippet)).toEqual([]);
    expect(compile(`${snippet}\nimport { contractStage } from "@heniochos/testkit";\nvoid contractStage;\n`).length).toBeGreaterThan(0);
  }, HEAVY);
});
