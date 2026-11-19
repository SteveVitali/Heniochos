// Compiles a TypeScript snippet strictly against the built declarations of testkit and contracts, as
// the published packages resolve them, and returns its diagnostics. Used by the docs-page tests and
// by the type-level tests (a value of the wrong kind must not compile where another is required).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const PACKAGE_DIR = fileURLToPath(new URL("../..", import.meta.url));
const CONTRACTS = `${PACKAGE_DIR}../contracts/`;
const subpaths = Object.keys(
  (
    JSON.parse(readFileSync(`${CONTRACTS}package.json`, "utf8")) as {
      exports: Record<string, unknown>;
    }
  ).exports,
).filter((k) => k !== "./package.json");
/** The public entry points as the published packages resolve them, from the built declarations. */
const paths: Record<string, string[]> = {
  "@heniochos/testkit": [`${PACKAGE_DIR}dist/index.d.ts`],
  ...Object.fromEntries(
    subpaths.map((k) => [
      k === "." ? "@heniochos/contracts" : `@heniochos/contracts/${k.slice(2)}`,
      [`${CONTRACTS}dist/${k === "." ? "" : `${k.slice(2)}/`}index.d.ts`],
    ]),
  ),
};

/** The diagnostics of one snippet, compiled strictly against the built declarations only. */
export function compile(text: string): string[] {
  const file = `${PACKAGE_DIR}test/__docs_snippet__.ts`;
  const options: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2024,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    exactOptionalPropertyTypes: true,
    noUncheckedIndexedAccess: true,
    verbatimModuleSyntax: true,
    skipLibCheck: true,
    types: [],
    paths,
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  host.getSourceFile = (f, ...a) =>
    f === file
      ? ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true)
      : getSourceFile(f, ...a);
  host.fileExists = (f) => f === file || fileExists(f);
  host.readFile = (f) => (f === file ? text : readFile(f));
  return ts
    .getPreEmitDiagnostics(ts.createProgram([file], options, host))
    .map((d) => ts.flattenDiagnosticMessageText(d.messageText, " "));
}
