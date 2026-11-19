// REQ-DX-132 (SD-153; ADR-020) over product source: every literal identifier a part declares
// follows its kind's grammar, with the grammars and validators taken from the built `contracts`
// (one source). Error codes are the first argument of `new HeniochosError(...)` and
// `new ContractViolation(...)`; schema ids are `$id` property values; deprecation codes are string
// literals starting `HENIOCHOS_DEP_`. First-party identifiers never take the reserved `_` prefix.
// Runtime checks back this: a malformed error or deprecation code throws ContractViolation.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { SCOPE, finding, rel, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { CODE_FILE } from "./imports.mjs";
import { readGraph } from "./rules.mjs";

const ERROR_CLASSES = new Set(["HeniochosError", "ContractViolation"]);

/** [{ kind, value, line, column }] for each literal identifier in one source file. */
export function literalIdentifiers(text, fileName) {
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const add = (kind, node) => {
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    out.push({ kind, value: node.text, line: line + 1, column: character + 1 });
  };
  const visit = (node) => {
    if (
      ts.isNewExpression(node) &&
      ts.isIdentifier(node.expression) &&
      ERROR_CLASSES.has(node.expression.text) &&
      node.arguments?.[0] &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      add("errorCode", node.arguments[0]);
    } else if (
      ts.isPropertyAssignment(node) &&
      (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) &&
      node.name.text === "$id" &&
      ts.isStringLiteralLike(node.initializer)
    ) {
      add("schemaId", node.initializer);
    } else if (ts.isStringLiteralLike(node) && node.text.startsWith("HENIOCHOS_DEP_")) {
      add("deprecationCode", node);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** Findings over the src/ of every workspace package that is a graph row; `validate` is contracts' `validateIdentifier`. */
export function checkIdentifiers(root, validate) {
  const rows = new Set(readGraph(root).map((r) => `${SCOPE}/${r.package}`));
  const out = [];
  for (const m of listMembers(root).filter((m) => rows.has(m.name))) {
    for (const file of walk(join(m.dir, "src")).filter(
      (f) => CODE_FILE.test(f) && !f.endsWith(".d.ts"),
    )) {
      for (const id of literalIdentifiers(readFileSync(file, "utf8"), file)) {
        const r = validate(id.kind, id.value, "first-party");
        if (!r.ok) {
          out.push(
            finding(
              "REQ-DX-132",
              `${id.kind}-${r.error[0].code.replaceAll("_", "-")}`,
              rel(root, file),
              id.line,
              id.column,
            ),
          );
        }
      }
    }
  }
  return out;
}

export const identifiersCheck = {
  async run({ root }) {
    const entry = join(root, "packages", "contracts", "dist", "index.js");
    if (!existsSync(entry)) {
      throw new Error("contracts is not built");
    }
    const { validateIdentifier } = await import(pathToFileURL(entry).href);
    return { findings: checkIdentifiers(root, validateIdentifier) };
  },
};
