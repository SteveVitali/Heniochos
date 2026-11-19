#!/usr/bin/env node
// The glossary lint (REQ-ARCH-109, REQ-POS-521; SD-030; ADR-038, ADR-039). Over its target set,
// the product docs and public identifiers of every product package (ADR-039), it fails on the
// banned forms of A3 §7.2 and §7.4 that a pattern can decide (each rule names the generated
// glossary forms it decides, and a test keeps the two in step), and on normative text that
// presents a model-facing (prompt) mode as a permission mode, with the modes from `contracts`. A hit that an entry of the committed baseline
// (`o4r1-lint-baseline.csv`: locator, rule, reason) covers passes. Findings are location-only.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import ts from "typescript";
import {
  REPO_ROOT,
  SCOPE,
  escapeRegExp,
  finding,
  formatFinding,
  lineOf,
  parseCsv,
  rel,
  runCli,
  walk,
} from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { readGraph } from "../scan/rules.mjs";

export const BASELINE = "docs/2_canonical_spec_artifacts/o4r1-lint-baseline.csv";
const R = "REQ-ARCH-109";

// One rule per mechanized form. `forms` names the generated glossary forms it decides; `label` is
// the rule name the O4 lint and its baseline use; `allow` matches the qualified spellings (the
// form's "use instead") inside which a hit passes.
export const RULES = [
  {
    code: "arm",
    label: "arm",
    forms: ["arm", "configuration (κ) / arm"],
    pattern: /\b[Aa]rms?\b/g,
  },
  {
    code: "artefact",
    label: "artefact",
    forms: ["artefact spelling in identifiers"],
    pattern: /\bartefacts?\b/gi,
  },
  {
    code: "meta-harness",
    label: "meta-harness",
    forms: ["meta-harness"],
    pattern: /\bmeta[- ]harness(?:es)?\b/gi,
  },
  {
    code: "trace-store",
    label: "trace store",
    forms: ["trace store for Heniochos's own design"],
    pattern: /\btrace stores?\b/gi,
  },
  {
    code: "control-execution-plane",
    label: "control/execution plane",
    forms: ["control plane / execution plane (bare)"],
    pattern: /\b(?:control|execution) planes?\b/gi,
  },
  { code: "thread", label: "thread", forms: ["thread"], pattern: /\bthreads?\b/gi },
  {
    code: "harness-ir",
    label: "HIR / comparison plane / object-instrument level",
    forms: ["Harness IR (HIR), compiler, lowering/lifting"],
    pattern: /\b(?:HIR|Harness IR)\b/g,
  },
  {
    code: "comparison-plane-or-level",
    label: "HIR / comparison plane / object-instrument level",
    forms: ['object level / instrument level; "Lab"; comparison plane'],
    pattern: /\b(?:comparison planes?|object level|instrument level|Lab)\b/g,
  },
  {
    code: "rejected-notation",
    label: "notation",
    forms: [
      "θ, β, Δ, κ, Ψ notation; policy stack; harness step operators",
      "configuration (κ) / arm",
    ],
    pattern: /[θβΔκΨ]|\bpolicy stacks?\b|\bharness step operators?\b/gi,
  },
  {
    code: "boundary-not-adopted",
    label: "model/environment boundary",
    forms: ["model boundary / environment boundary"],
    pattern: /\b(?:model|environment) boundar(?:y|ies)\b/gi,
  },
  {
    code: "eval-harness",
    label: "eval harness",
    forms: ["harness meaning an eval harness"],
    pattern: /\b(?:eval|evaluation|benchmark) harness(?:es)?\b/gi,
  },
  {
    code: "planning-ledger",
    label: "planning ledger",
    forms: ["ledger for the planning ledger"],
    pattern: /\bplanning ledgers?\b/gi,
  },
  {
    code: "unqualified-id",
    label: "T/H ids",
    forms: ["T1–T10, H1–H8 without a noun"],
    pattern: /\b(?:T(?:10|[1-9])|H[1-8])\b/g,
    allow: /\b(?:thesis|unit|landscape|hypothesis) (?:T(?:10|[1-9])|H[1-8])\b/gi,
  },
  {
    code: "bare-agent",
    label: "agent",
    forms: ["agent (bare)"],
    pattern: /\bagents?\b/gi,
    allow: /\bagent definitions?\b|\b(?:reference|coding) agents?\b|\bAGENTS\.md\b/gi,
  },
  {
    code: "bare-session",
    label: "session",
    forms: ["session (bare)"],
    pattern: /\bsessions?\b/gi,
    allow: /\b(?:auth|ACP|sandbox|Claude) sessions?\b/gi,
  },
  {
    code: "bare-runtime",
    label: "runtime",
    forms: ["runtime (bare)"],
    pattern: /\bruntimes?\b/gi,
    allow: /\b(?:JS|JavaScript) runtimes?\b|\bCloudflare's runtime\b/gi,
  },
  {
    code: "bare-envelope",
    label: "envelope",
    forms: ["envelope (bare)"],
    pattern: /\benvelopes?\b/gi,
    allow: /\b(?:execution|event) envelopes?\b/gi,
  },
  {
    code: "bare-manifest",
    label: "manifest",
    forms: ["manifest (bare)"],
    pattern: /\bmanifests?\b/gi,
    allow: /\b(?:workspace|package) manifests?\b|\brequest(?:-body)?[- ]manifests?\b/gi,
  },
];

// Forms a pattern cannot decide, because the rule turns on a word's sense or on what it names; they
// stay with review (O4 recorded the same set as not mechanized).
export const NOT_MECHANIZED = {
  "turn meaning a model call": "sense",
  "step meaning a durable unit": "sense",
  "capability in a non-authority sense": "sense",
  "workflow outside W2's sense": "sense",
  "orchestration / orchestrator": "the plane it names",
  "task meaning an eval item, tracker item or MCP Task": "sense",
  "profile for non-harness profiles": "what it names",
  'control "decision point" set {plan, act, …}': "sense",
};

// REQ-POS-521: a model-facing mode presented as an authority construct in one clause, not negated.
const AUTHORITY_VERB =
  /\b(?:grant(?:s|ed|ing)?|permit(?:s|ted|ting)?|den(?:y|ies|ied|ying)|allow(?:s|ed|ing)?|forbid(?:s|den|ding)?|block(?:s|ed|ing)?|restrict(?:s|ed|ing)?|enforc(?:e|es|ed|ing)|gat(?:e|es|ed|ing)|authori[sz](?:e|es|ed|ing)|confer(?:s|red|ring)?)\b/gi;
const NEGATION = /\b(?:never|not|no|cannot|can't|nothing|neither|nor|without|unlike|instead)\b/i;

/** Hits of the mode rule in one line: [{ index }]. */
export function modeHits(text, modes) {
  const facing = new RegExp(
    `\\b(?:${modes.modelFacing.forms.map(escapeRegExp).join("|")})s?\\b`,
    "gi",
  );
  const authority = new RegExp(
    `\\b(?:${modes.authority.forms.map(escapeRegExp).join("|")})s?\\b`,
    "gi",
  );
  const out = [];
  let start = 0;
  for (const clause of text.split(/(?<=[.;:!?])(?:\s|$)/)) {
    for (const m of clause.matchAll(facing)) {
      const after = (re) => [...clause.matchAll(re)].find((a) => a.index > m.index);
      const a = [after(authority), after(AUTHORITY_VERB)]
        .filter(Boolean)
        .sort((x, y) => x.index - y.index)[0];
      if (!a) {
        continue;
      }
      const window = clause
        .slice(0, a.index + a[0].length)
        .concat(" ", (/^\s*\S+/.exec(clause.slice(a.index + a[0].length)) ?? [""])[0]);
      if (!NEGATION.test(window)) {
        out.push({ index: start + m.index });
        break;
      }
    }
    start += clause.length + 1;
  }
  return out;
}

/** Markdown reduced to its prose, line for line: code blocks, code spans, link targets, URLs and comments blanked. */
export function proseLines(markdown) {
  let fenced = false;
  return markdown.split("\n").map((l) => {
    if (/^\s*(```|~~~)/.test(l)) {
      fenced = !fenced;
      return "";
    }
    if (fenced) {
      return "";
    }
    const blank = (s) => " ".repeat(s.length);
    return l
      .replace(/`[^`]*`/g, blank)
      .replace(/\]\([^)]*\)/g, blank)
      .replace(/<!--.*?-->/g, blank)
      .replace(/https?:\/\/\S+/g, blank);
  });
}

/** An identifier as words (`AuthSession` → `Auth Session`, `heniochos/run-ref@1` → `heniochos run ref 1`). */
export const identifierWords = (s) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim();

/** The names a TypeScript entry module exports by name: [{ text, line }]. */
export function exportedNames(text, file) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const add = (n) =>
    out.push({ text: n.text, line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 });
  for (const st of sf.statements) {
    if (ts.isExportDeclaration(st) && st.exportClause && ts.isNamedExports(st.exportClause)) {
      st.exportClause.elements.forEach((e) => add(e.name));
    } else if (st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      if (ts.isVariableStatement(st)) {
        st.declarationList.declarations.forEach((d) => ts.isIdentifier(d.name) && add(d.name));
      } else if (st.name) {
        add(st.name);
      }
    }
  }
  return out;
}

/** The target set (ADR-039): [{ path, kind: "doc" | "identifier", lines: [{ text, line }] }]. */
export function targetSet(root) {
  const rows = new Set(readGraph(root).map((r) => `${SCOPE}/${r.package}`));
  const out = [];
  for (const m of listMembers(root).filter((m) => rows.has(m.name))) {
    const pj = join(m.dir, "package.json");
    const pjText = readFileSync(pj, "utf8");
    const exportMap =
      typeof m.manifest.exports === "object" && m.manifest.exports ? m.manifest.exports : {};
    out.push({
      path: rel(root, pj),
      kind: "doc",
      lines: [{ text: m.manifest.description ?? "", line: lineOf(pjText, '"description"') }],
    });
    out.push({
      path: rel(root, pj),
      kind: "identifier",
      lines: [m.name, ...Object.keys(exportMap)].map((t) => ({
        text: t,
        line: lineOf(pjText, JSON.stringify(t)),
      })),
    });
    for (const target of Object.values(exportMap)) {
      const js = typeof target === "string" ? target : target?.default;
      const src =
        typeof js === "string"
          ? join(m.dir, js.replace(/^\.\/dist\//, "src/").replace(/\.js$/, ".ts"))
          : null;
      if (src && existsSync(src)) {
        out.push({
          path: rel(root, src),
          kind: "identifier",
          lines: exportedNames(readFileSync(src, "utf8"), src),
        });
      }
    }
    for (const f of walk(join(m.dir, "schemas")).filter((f) => f.endsWith(".json"))) {
      const text = readFileSync(f, "utf8");
      out.push({
        path: rel(root, f),
        kind: "identifier",
        lines: [{ text: String(JSON.parse(text).$id ?? ""), line: lineOf(text, '"$id"') }],
      });
    }
    for (const f of walk(m.dir).filter(
      (f) => f.endsWith(".md") && !/(?:^|\/)(?:test|fixtures)\//.test(rel(m.dir, f)),
    )) {
      out.push({
        path: rel(root, f),
        kind: "doc",
        lines: proseLines(readFileSync(f, "utf8")).map((text, i) => ({ text, line: i + 1 })),
      });
    }
  }
  return out;
}

export const readBaseline = (root, path = BASELINE) =>
  parseCsv(readFileSync(join(root, path), "utf8"));
const covers = (entry, label, raw) =>
  entry.rule === label &&
  (entry.locator.startsWith("text:")
    ? raw.includes(entry.locator.slice(5))
    : new RegExp(`\\b${escapeRegExp(entry.locator)}\\b`).test(raw));

/**
 * Findings over `items` ([{ path, kind, lines: [{ text, line, raw? }] }]). `raw` is the line as
 * written (the baseline's locators match it); `text` is what the rules read.
 */
export function lintItems(items, { modes, baseline = [] }) {
  const out = [];
  for (const item of items) {
    for (const { text: given, line, raw = given } of item.lines) {
      const text = item.kind === "identifier" ? identifierWords(given) : given;
      for (const rule of RULES) {
        const allowed = rule.allow
          ? [...text.matchAll(rule.allow)].map((a) => [a.index, a.index + a[0].length])
          : [];
        for (const hit of text.matchAll(rule.pattern)) {
          if (allowed.some(([s, e]) => hit.index >= s && hit.index < e)) {
            continue;
          }
          if (baseline.some((b) => covers(b, rule.label, raw))) {
            continue;
          }
          out.push(
            finding(R, rule.code, item.path, line, item.kind === "doc" ? hit.index + 1 : null),
          );
        }
      }
      for (const hit of modeHits(text, modes)) {
        out.push(
          finding(
            "REQ-POS-521",
            "prompt-mode-as-permission-mode",
            item.path,
            line,
            item.kind === "doc" ? hit.index + 1 : null,
          ),
        );
      }
    }
  }
  return out;
}

async function glossaryOf(root) {
  const entry = join(root, "packages", "contracts", "dist", "index.js");
  if (!existsSync(entry)) {
    throw new Error("contracts is not built");
  }
  return (await import(pathToFileURL(entry).href)).glossary;
}

export async function checkGlossary(root = REPO_ROOT) {
  const { modes } = await glossaryOf(root);
  const items = targetSet(root);
  return {
    findings: lintItems(items, { modes, baseline: readBaseline(root) }),
    details: { items: items.length, lines: items.reduce((n, i) => n + i.lines.length, 0) },
  };
}

export const glossaryLintCheck = { run: ({ root }) => checkGlossary(root) };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli(async () => {
    const { values } = parseArgs({ options: { root: { type: "string" } } });
    const { findings, details } = await checkGlossary(values.root ?? REPO_ROOT);
    for (const f of findings) {
      console.log(`  ${formatFinding(f)}`);
    }
    console.log(
      `glossary: ${findings.length ? `${findings.length} finding(s)` : "clean"} over ${details.lines} line(s) in ${details.items} item(s)`,
    );
    return findings.length ? 1 : 0;
  });
}
