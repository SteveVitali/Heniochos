// REQ-SCOPE-312 (ADR-023): each closed sum has one canonical spelling. A closed sum is a JSON Schema
// `enum` of strings, an `anyOf`/`oneOf` whose branches are all string `const`s, the string `const`s
// one property takes across the branches of a discriminated union, or a TypeScript union of string
// literal types. Two members that differ only in case or in `-`, `_`, `.` and space separators are
// two spellings of one member (`budget_exhausted` and `budget-exhausted`, say), and fail the lint.
// It runs over every generated schema file and every product source file of the workspace.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { finding, rel, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { CODE_FILE } from "../scan/imports.mjs";

const R = "REQ-SCOPE-312";
const fold = (s) => s.toLowerCase().replace(/[-_. ]/g, "");

/** True when two distinct members of `members` fold to one spelling. */
export function twoSpellings(members) {
  const byFold = new Map();
  for (const m of new Set(members)) {
    const f = fold(m);
    if (byFold.has(f)) {
      return true;
    }
    byFold.set(f, m);
  }
  return false;
}

const stringConst = (s) =>
  s && typeof s === "object" && typeof s.const === "string" ? s.const : undefined;

/** The closed sums of one JSON Schema document: arrays of string members. */
export function schemaSums(schema) {
  const sums = [];
  const visit = (s) => {
    if (Array.isArray(s)) {
      return s.forEach(visit);
    }
    if (!s || typeof s !== "object") {
      return;
    }
    if (Array.isArray(s.enum) && s.enum.every((m) => typeof m === "string")) {
      sums.push(s.enum);
    }
    for (const key of ["anyOf", "oneOf"]) {
      const branches = s[key];
      if (!Array.isArray(branches) || branches.length < 2) {
        continue;
      }
      const consts = branches.map(stringConst);
      if (consts.every((c) => c !== undefined)) {
        sums.push(consts);
      }
      const props = branches.map((b) => b?.properties ?? {});
      for (const p of Object.keys(props[0])) {
        const tags = props.map((x) => stringConst(x[p]));
        if (tags.every((t) => t !== undefined)) {
          sums.push(tags);
        }
      }
    }
    Object.values(s).forEach(visit);
  };
  visit(schema);
  return sums;
}

/** The string-literal unions of one TypeScript source file: [{ members, line, column }]. */
export function sourceSums(text, file) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const visit = (n) => {
    if (
      ts.isUnionTypeNode(n) &&
      n.types.every((t) => ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal))
    ) {
      const { line, character } = sf.getLineAndCharacterOfPosition(n.getStart(sf));
      out.push({
        members: n.types.map((t) => t.literal.text),
        line: line + 1,
        column: character + 1,
      });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

export function checkClosedSums(root) {
  const out = [];
  for (const m of listMembers(root)) {
    if (existsSync(join(m.dir, "schemas"))) {
      for (const file of walk(join(m.dir, "schemas")).filter((f) => f.endsWith(".json"))) {
        let schema;
        try {
          schema = JSON.parse(readFileSync(file, "utf8"));
        } catch {
          out.push(finding(R, "schema-file-unparseable", rel(root, file)));
          continue;
        }
        if (schemaSums(schema).some(twoSpellings)) {
          out.push(finding(R, "closed-sum-two-spellings", rel(root, file)));
        }
      }
    }
    for (const file of walk(join(m.dir, "src")).filter((f) => CODE_FILE.test(f))) {
      for (const sum of sourceSums(readFileSync(file, "utf8"), file)) {
        if (twoSpellings(sum.members)) {
          out.push(finding(R, "closed-sum-two-spellings", rel(root, file), sum.line, sum.column));
        }
      }
    }
  }
  return out;
}

export const closedSumsCheck = { run: ({ root }) => ({ findings: checkClosedSums(root) }) };
