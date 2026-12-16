import "./no-network.js";
// T95 AC1 and AC7's import scan (SD-166; SD-200; REQ-DX-300): every import of the reference agent's
// source is `sdk`'s public entry point, which carries the Engine schema's client, or a relative module
// inside the source. No source imports a file system or any other built-in, and none reads or parses a
// policy file: the policy files are read by `sdk`'s `readPolicyFiles` only.
// - **The mutants.** A part's own entry point, a part's internal path, a relative import that leaves the
//   package, a `node:` built-in, a dynamic import and a re-export each fail the scan; so does a second
//   policy reader, whether it reads a file or parses its text.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../src", import.meta.url));
const SDK = "@heniochos/sdk";
/** Calls and names that read or parse a policy file outside `sdk`'s reader. */
const READERS =
  /\b(?:readFile|readFileSync|openSync|createReadStream|parsePolicy|parse)\s*\(|\bJSON\.parse\b/u;

/** Every module specifier `text` imports or re-exports, statically or dynamically. */
function specifiers(file: string, text: string): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const visit = (node: ts.Node) => {
    const isModule = ts.isImportDeclaration(node) || ts.isExportDeclaration(node);
    if (isModule && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      out.push(node.moduleSpecifier.text);
    }
    const isDynamic =
      ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword;
    const [first] = isDynamic ? node.arguments : [];
    if (first && ts.isStringLiteral(first)) {
      out.push(first.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}
/** The scan's findings over `sources` (path under `src/`, text), as `<code> <path> <detail>`. */
function scan(sources: readonly (readonly [string, string])[]): string[] {
  const findings: string[] = [];
  for (const [path, text] of sources) {
    for (const s of specifiers(path, text)) {
      const local = resolve(SRC, path, "..", s);
      const inside = s.startsWith(".") && !relative(SRC, local).startsWith("..");
      if (s !== SDK && !inside) {
        findings.push(`non-public-import ${path} ${s}`);
      }
    }
    if (READERS.test(text)) {
      findings.push(`second-policy-reader ${path}`);
    }
  }
  return findings;
}
const SOURCES = () =>
  readdirSync(SRC)
    .filter((f) => f.endsWith(".ts"))
    .map((f) => [f, readFileSync(join(SRC, f), "utf8")] as const);

describe("the import scan of the reference agent's source (AC1, AC7)", () => {
  it("finds only sdk's public entry point and relative modules inside the source, and no second policy reader", () => {
    const sources = SOURCES();
    expect(sources.map(([f]) => f).sort()).toEqual([
      "call-map.ts",
      "commands.ts",
      "conversation-view.ts",
      "diff-view.ts",
      "engine.ts",
      "flows.ts",
      "headless-approvals.ts",
      "headless-dispatch.ts",
      "headless-entry.ts",
      "headless-exit.ts",
      "headless-gate.ts",
      "headless-output.ts",
      "headless-request.ts",
      "headless.ts",
      "index.ts",
      "install-summary.ts",
      "installation.ts",
      "onboarding.ts",
      "preflight.ts",
      "presentation.ts",
      "production.ts",
      "target-manifest.ts",
    ]);
    expect(scan(sources)).toEqual([]);
    const imported = new Set(sources.flatMap(([f, t]) => specifiers(f, t)));
    expect([...imported].sort()).toEqual([
      "./call-map.js",
      "./commands.js",
      "./conversation-view.js",
      "./diff-view.js",
      "./engine.js",
      "./flows.js",
      "./headless-approvals.js",
      "./headless-dispatch.js",
      "./headless-entry.js",
      "./headless-exit.js",
      "./headless-gate.js",
      "./headless-output.js",
      "./headless-request.js",
      "./headless.js",
      "./install-summary.js",
      "./installation.js",
      "./onboarding.js",
      "./preflight.js",
      "./presentation.js",
      "./production.js",
      "./target-manifest.js",
      SDK,
    ]);
    const engine = sources.find(([f]) => f === "engine.ts")?.[1] ?? "";
    expect(engine).toMatch(/\breadPolicyFiles\(\s*roots\.policyFiles,/u);
  });

  it.each([
    ["a part's own entry point", 'import { createAuthority } from "@heniochos/authority";\n'],
    ["a part's internal path", 'import { x } from "@heniochos/sdk/dist/defaults/live.js";\n'],
    ["a relative import that leaves the package", 'import { x } from "../../sdk/src/index.js";\n'],
    ["a node built-in", 'import { existsSync } from "node:fs";\n'],
    ["a dynamic import", 'export const load = () => import("@heniochos/kernel");\n'],
    ["a re-export", 'export { createEngine } from "@heniochos/contracts/engine";\n'],
  ])("fails a mutant with %s", (_name, text) => {
    const findings = scan([...SOURCES(), ["mutant.ts", text]]);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatch(/^non-public-import mutant\.ts /u);
  });

  it.each([
    ["reads a policy file itself", "export const read = (fs, p) => fs.readFileSync(p, 'utf8');\n"],
    ["parses a policy file's JSON", "export const doc = (text) => JSON.parse(text);\n"],
    ["parses its YAML through the seam", "export const doc = (yaml, t) => yaml.parse(t);\n"],
  ])("fails a second policy reader that %s", (_name, text) => {
    expect(scan([...SOURCES(), ["mutant.ts", text]])).toEqual(["second-policy-reader mutant.ts"]);
  });
});
