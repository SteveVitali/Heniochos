// T12 AC8 (REQ-ARCH-100, REQ-ARCH-118 docs; the kit rule's docs page): the contracts docs page
// covers every subpath and the §4.1 seams, uses only the neutral confidentiality phrase, and its
// example and snippet compile against the built declarations, importing only public entry points.
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { PACKAGE_DIR } from "./support/node.js";

const README = readFileSync(`${PACKAGE_DIR}README.md`, "utf8");
const EXAMPLE = `${PACKAGE_DIR}../../examples/contracts/seams.ts`;
const manifest = JSON.parse(readFileSync(`${PACKAGE_DIR}package.json`, "utf8")) as {
  exports: Record<string, unknown>;
};
const subpaths = Object.keys(manifest.exports).filter((k) => k !== "./package.json");
/** The public entry points as the published package resolves them, from the built declarations. */
const paths = Object.fromEntries(
  subpaths.map((k) => [
    k === "." ? "@heniochos/contracts" : `@heniochos/contracts/${k.slice(2)}`,
    [`${PACKAGE_DIR}dist/${k === "." ? "" : `${k.slice(2)}/`}index.d.ts`],
  ]),
);

let previous: ts.Program | undefined;
/** Diagnostics of `files` (path → text) compiled strictly against the built declarations only; each program reuses the last one's declarations. */
function compile(files: Record<string, string>): string[] {
  const options: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2024,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    exactOptionalPropertyTypes: true,
    noUncheckedIndexedAccess: true,
    skipLibCheck: false,
    types: [],
    paths,
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  host.getSourceFile = (f, ...a) =>
    f in files
      ? ts.createSourceFile(f, files[f] as string, ts.ScriptTarget.Latest, true)
      : getSourceFile(f, ...a);
  host.fileExists = (f) => f in files || fileExists(f);
  host.readFile = (f) => files[f] ?? readFile(f);
  const program = ts.createProgram(Object.keys(files), options, host, previous);
  previous = program;
  return ts
    .getPreEmitDiagnostics(program)
    .map((d) => `${d.file?.fileName ?? ""} ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
}
const imports = (text: string) => [...text.matchAll(/from "([^"]+)"/g)].map((m) => m[1] as string);
/** A compile reads the package's whole built declaration set; under the parallel suite it takes seconds (chain notes: heavy suites). */
const HEAVY = 60_000;

describe("the contracts docs page (AC8)", () => {
  it("covers every exported subpath and each §4.1 seam", () => {
    for (const k of subpaths) {
      expect(README, k).toContain(
        k === "." ? "`@heniochos/contracts`" : `\`@heniochos/contracts/${k.slice(2)}\``,
      );
    }
    for (const seam of [
      "EventSink",
      "LedgerReader",
      "ModelClient",
      "ExecHandle",
      "DecisionPoint",
      "BudgetMeter",
      "Participant",
      "Spawner",
      "Scorer",
    ]) {
      expect(README, seam).toContain(`\`${seam}\``);
    }
  });

  it("uses the neutral confidentiality phrase and refers to no prior project", () => {
    expect(README).toContain("contains no third-party proprietary material");
    expect(README).not.toMatch(/prior project|predecessor|earlier codebase/i);
  });

  it(
    "its example compiles against the built declarations and imports only public contracts entry points",
    () => {
      const text = readFileSync(EXAMPLE, "utf8");
      expect(imports(text).length).toBeGreaterThan(0);
      for (const s of imports(text)) {
        expect(Object.keys(paths), s).toContain(s);
      }
      expect(compile({ [EXAMPLE]: text })).toEqual([]);
    },
    HEAVY,
  );

  it(
    "its inline snippet compiles too, and a snippet using an unexported name does not",
    () => {
      const snippet = /```ts\n([\s\S]*?)```/.exec(README)?.[1] ?? "";
      expect(snippet).toContain("@heniochos/contracts/compose");
      const file = `${PACKAGE_DIR}test/__docs_snippet__.ts`;
      expect(compile({ [file]: snippet })).toEqual([]);
      expect(
        compile({
          [file]: `${snippet}\nimport { ComponentDeclarationSchema } from "@heniochos/contracts/compose";\nvoid ComponentDeclarationSchema;\n`,
        }).length,
      ).toBeGreaterThan(0);
    },
    HEAVY,
  );
});
