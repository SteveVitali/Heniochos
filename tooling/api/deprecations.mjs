// Deprecations (REQ-DX-163; SD-156; ADR-042). A deprecation is a `@deprecated` tag in product
// source with four fields, `since <version> removal <YYYY-MM-DD> use <replacement> code
// HENIOCHOS_DEP_<nnnn>` (U1 V4). From the tags this builds each package's registry
// (`api/deprecations.json`, written with the API reports) and lints them:
// - a missing or malformed field; a code used twice;
// - a removal date earlier than six months after the deprecating release (the release date the
//   package's `api/policy.json` records for `since`, or today while that release has not happened);
// - a symbol still present after its removal date;
// - a deprecated function, method or class that does not call T2's `emitDeprecation` with its code,
//   which warns once per process (ADR-019).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { finding, rel, walk } from "../lib/common.mjs";
import { CODE_FILE } from "../scan/imports.mjs";

const R = "REQ-DX-163";
export const FIELDS = ["since", "removal", "use", "code"];
const VALID = {
  since: (v) => /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(v),
  removal: (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)),
  use: (v) => v.length > 0,
  code: (v, pattern) => pattern.test(v),
};
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;

/** The four fields of a `@deprecated` tag's text; a field the text lacks is absent. */
export function parseDeprecation(text) {
  const out = {};
  let key = null;
  for (const word of String(text ?? "")
    .split(/\s+/)
    .filter(Boolean)) {
    if (FIELDS.includes(word) && !(word in out)) {
      key = word;
      out[key] = "";
    } else if (key) {
      out[key] = out[key] ? `${out[key]} ${word}` : word;
    }
  }
  return out;
}

/** `date` (YYYY-MM-DD) plus `months` calendar months, the day clamped to the month's end. */
export function addMonths(date, months) {
  const [y, m, d] = date.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last)))
    .toISOString()
    .slice(0, 10);
}

const isCallable = (n) =>
  ts.isFunctionDeclaration(n) ||
  ts.isMethodDeclaration(n) ||
  ts.isClassDeclaration(n) ||
  (ts.isVariableDeclaration(n) &&
    n.initializer &&
    (ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer)));

/** True when `node`'s body calls `emitDeprecation("<code>", …)`. */
function emits(node, code) {
  let found = false;
  const visit = (n) => {
    if (found) {
      return;
    }
    if (
      ts.isCallExpression(n) &&
      /(^|\.)emitDeprecation$/.test(n.expression.getText()) &&
      n.arguments[0] &&
      ts.isStringLiteralLike(n.arguments[0]) &&
      n.arguments[0].text === code
    ) {
      found = true;
    } else {
      ts.forEachChild(n, visit);
    }
  };
  visit(node);
  return found;
}

/** Every `@deprecated` declaration in a package's product source: { symbol, path, line, fields, callable, emits }. */
export function collectDeprecations(root, dir) {
  const out = [];
  for (const file of walk(join(dir, "src")).filter(
    (f) => CODE_FILE.test(f) && !f.endsWith(".d.ts") && !TEST_FILE.test(f),
  )) {
    const text = readFileSync(file, "utf8");
    if (!text.includes("@deprecated")) {
      continue;
    }
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const visit = (n) => {
      const tag = n.name && ts.getJSDocTags(n).find((t) => t.tagName.text === "deprecated");
      if (tag) {
        const fields = parseDeprecation(ts.getTextOfJSDocComment(tag.comment));
        const owner =
          (ts.isClassDeclaration(n.parent) || ts.isInterfaceDeclaration(n.parent)) && n.parent.name
            ? `${n.parent.name.text}.`
            : "";
        out.push({
          symbol: `${owner}${n.name.getText(sf)}`,
          path: rel(root, file),
          line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1,
          fields,
          callable: Boolean(isCallable(n)),
          emits: isCallable(n) ? emits(n, fields.code) : null,
        });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return out;
}

/** The generated registry of one package, as committed text. */
export function renderRegistry(name, records) {
  const deprecations = records
    .map((r) => ({
      code: r.fields.code ?? null,
      symbol: r.symbol,
      since: r.fields.since ?? null,
      removal: r.fields.removal ?? null,
      use: r.fields.use ?? null,
    }))
    .sort(
      (a, b) => String(a.code).localeCompare(String(b.code)) || a.symbol.localeCompare(b.symbol),
    );
  return `${JSON.stringify({ registry: "heniochos/deprecation-registry@1", package: name, deprecations }, null, 2)}\n`;
}

/**
 * Lint findings over every package's records ([{ records, releases }]); `now` is the clock and
 * `codePattern` T2's deprecation-code grammar (ADR-020).
 */
export function lintDeprecations(packages, { now = new Date(), codePattern }) {
  const today = now.toISOString().slice(0, 10);
  const out = [];
  const codes = new Map();
  for (const { records, releases = {} } of packages) {
    for (const r of records) {
      const F = (code) => out.push(finding(R, code, r.path, r.line));
      for (const f of FIELDS) {
        if (!(f in r.fields) || r.fields[f] === "") {
          F(`deprecation-${f}-missing`);
        } else if (!VALID[f](r.fields[f], codePattern)) {
          F(`deprecation-${f}-invalid`);
        }
      }
      const { since, removal, code } = r.fields;
      if (VALID.removal(removal ?? "")) {
        const released = VALID.removal(releases[since] ?? "") ? releases[since] : today;
        if (removal < addMonths(released, 6)) {
          F("deprecation-window-short");
        }
        if (today > removal) {
          F("deprecation-past-due");
        }
      }
      if (code) {
        if (codes.has(code)) {
          F("deprecation-code-duplicate");
        }
        codes.set(code, r);
      }
      if (r.callable && code && !r.emits) {
        F("deprecation-not-emitted");
      }
    }
  }
  return out;
}
