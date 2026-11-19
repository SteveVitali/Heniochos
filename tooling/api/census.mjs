// The declaration census and the `contracts` entry rule (REQ-DX-123, REQ-DX-113; SD-158; ADR-041).
// - Census: every contract type has one declaration site. A name that a `contracts` entry point
//   exports as a type (interface, type alias, class or enum) and that any other workspace package
//   declares again, of any kind, in its product source fails.
// - Entry rule: a type enters `contracts` only when two packages with no dependency between them,
//   direct or transitive in `package-graph.csv`, use it in a seam, a ledger payload, a document or
//   a process-boundary message (U1 §3.5). `packages/contracts/api/admissions.json` records, for each
//   such export, its users and that use. Its `baseline` lists the types `contracts` already held
//   when this rule landed (admitted through the spec's own contents list, ADR-041); it is closed,
//   pinned by digest here, and only additions after it need a record.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SCOPE, finding, lineOf, readJson, rel, sha256, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { declarations } from "../scan/contracts-boundary.mjs";
import { CODE_FILE } from "../scan/imports.mjs";
import { readGraph } from "../scan/rules.mjs";
import { generateApi, reportFile } from "./report.mjs";

export const ADMISSIONS = "packages/contracts/api/admissions.json";
export const USES = ["seam", "ledger-payload", "document", "process-boundary"];
const CONTRACTS = `${SCOPE}/contracts`;
const TYPE_KINDS = new Set(["interface", "type", "class", "enum"]);
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;
/** The digest of the sorted baseline names, one per line (ADR-041). */
export const BASELINE_SHA256 = "e9f84435dae4fa4f38e61e8a68164bfe155869cd78c4c6f4a7307887bb4fcf63";
const json = (v) => `${JSON.stringify(v, null, 2)}\n`;

/** The names `contracts` exports as types, with where each is reported: name → { path, line }. */
export function contractsTypeNames(surface) {
  const out = new Map();
  for (const [entry, r] of Object.entries(surface?.entries ?? {})) {
    const path = `${surface.dir}/${reportFile(entry)}`;
    const text = json(r);
    for (const [name, e] of Object.entries(r.exports)) {
      if (TYPE_KINDS.has(e.kind) && !out.has(name)) {
        out.set(name, { path, line: lineOf(text, `"${name}": {`) });
      }
    }
  }
  return out;
}

/** Census findings: a contracts type name declared again in another workspace package's product source. */
export function checkCensus(root, names) {
  const out = [];
  for (const m of listMembers(root).filter((x) => x.name !== CONTRACTS)) {
    for (const file of walk(join(m.dir, "src")).filter(
      (f) => CODE_FILE.test(f) && !f.endsWith(".d.ts") && !TEST_FILE.test(f),
    )) {
      for (const d of declarations(readFileSync(file, "utf8"), file)) {
        if (names.has(d.name)) {
          out.push(
            finding("REQ-DX-123", "contracts-name-redeclared", rel(root, file), d.line, d.column),
          );
        }
      }
    }
  }
  return out;
}

/** Each graph package → every package it depends on, directly or transitively (tier qualifiers dropped). */
export function dependencyClosure(rows) {
  const deps = new Map(
    rows.map((r) => [
      r.package,
      r.deps
        .split(";")
        .map((d) => d.trim().replace(/@C\d+$/, ""))
        .filter(Boolean),
    ]),
  );
  const closure = new Map();
  const reach = (p, seen = new Set()) => {
    for (const d of deps.get(p) ?? []) {
      if (!seen.has(d)) {
        seen.add(d);
        reach(d, seen);
      }
    }
    return seen;
  };
  for (const p of deps.keys()) {
    closure.set(p, reach(p));
  }
  return closure;
}

/** Entry-rule findings for the contracts type names against the admission record and the graph. */
export function checkEntryRule({
  names,
  admissions,
  rows,
  path = ADMISSIONS,
  text = "",
  baselineSha256 = BASELINE_SHA256,
}) {
  const out = [];
  const closure = dependencyClosure(rows);
  const baseline = new Set(admissions.baseline ?? []);
  if (sha256([...baseline].sort().join("\n")) !== baselineSha256) {
    out.push(finding("REQ-DX-113", "admission-baseline-changed", path, lineOf(text, '"baseline"')));
  }
  const records = new Map();
  for (const a of admissions.admitted ?? []) {
    const at = lineOf(text, `"name": ${JSON.stringify(a.name)}`);
    const F = (code) => out.push(finding("REQ-DX-113", code, path, at));
    if (records.has(a.name) || baseline.has(a.name)) {
      F("admission-duplicate");
    }
    records.set(a.name, a);
    if (!names.has(a.name)) {
      F("admission-stale");
    }
    if (!USES.includes(a.use)) {
      F("admission-use-invalid");
    }
    const users = [...new Set(a.users ?? [])].filter((u) => u !== "contracts");
    if (users.some((u) => !closure.has(u))) {
      F("admission-user-unknown");
    }
    const known = users.filter((u) => closure.has(u));
    const independent = known.some((x, i) =>
      known.slice(i + 1).some((y) => !closure.get(x).has(y) && !closure.get(y).has(x)),
    );
    if (known.length < 2) {
      F("admission-one-user");
    } else if (!independent) {
      F("admission-users-dependent");
    }
  }
  for (const [name, where] of names) {
    if (!baseline.has(name) && !records.has(name)) {
      out.push(finding("REQ-DX-113", "admission-missing", where.path, where.line));
    }
  }
  return out;
}

const contractsSurface = async (root) => (await generateApi(root)).surfaces.get(CONTRACTS);

export const declarationCensusCheck = {
  async run({ root }) {
    const names = contractsTypeNames(await contractsSurface(root));
    return { findings: checkCensus(root, names), details: { contractsTypes: names.size } };
  },
};
export const contractsEntryCheck = {
  async run({ root }) {
    const names = contractsTypeNames(await contractsSurface(root));
    const path = join(root, ADMISSIONS);
    if (!existsSync(path)) {
      return { findings: [finding("REQ-DX-113", "admissions-missing", ADMISSIONS)] };
    }
    return {
      findings: checkEntryRule({
        names,
        admissions: readJson(path),
        rows: readGraph(root),
        text: readFileSync(path, "utf8"),
      }),
    };
  },
};
