// The composition-census gate (SD-046; ADR-123; REQ-KRN-224, REQ-ARCH-917, REQ-PLAT-408, REQ-SCOPE-301;
// spec §2.4 invariant 8, X3 §5.3). Every published composition (a workspace package whose
// package-graph.csv row is a composition) carries a census at `test/census.ts` exporting `census`:
// its `composition`, its `registered` part, tool, hook and surface entries ({ entry, class, module,
// export }), and `run()`, which returns compose's `runCensus` result over one fixture run and its
// missing-binder mutants. `run` is given the built compose module (T90; ADR-287): a composition whose
// graph row has no compose edge, as the kernel's has none, types the surface it uses and imports none
// of it. The gate runs it in a fresh process against the built packages (T19's child
// runner), requires the census to pass and every mutant to fail, and checks statically that every
// registered entry has a production call site: a reference to the named export, imported from its
// module, in a source file reachable from the composition's `src/index.ts`. Until a composition lands,
// the gate is not-run; it is never a pass. A composition that is not yet published (`private`) may land
// before its census (the kernel's is T90's; ADR-193): it is listed, never run or passed, and with no
// census to run the gate is not-run `census-not-landed`. A published composition without one fails.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import ts from "typescript";
import { SCOPE, finding, isInside, rel } from "../lib/common.mjs";
import {
  CENSUS_CHILD_TIMEOUT_MS,
  entryUrls,
  mergedEntries,
  runInChild,
} from "../graph/example-run.mjs";
import { gateInputs } from "../graph/gate.mjs";
import { isComposition, unscope } from "../graph/graph.mjs";

export const CENSUS = "test/census.ts";
const COMPOSE = `${SCOPE}/compose`;

/** The workspace's composition packages: [{ name, dir, rel }]. */
export const compositionsOf = (inputs) =>
  inputs.members.filter((m) => isComposition(inputs.graph.row(unscope(m.name) ?? "") ?? {}));

/** Source files reachable from `<dir>/src/index.ts` through relative imports. */
function reachable(dir) {
  const start = join(dir, "src", "index.ts");
  const seen = new Set();
  const stack = existsSync(start) ? [start] : [];
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file) || !existsSync(file) || !isInside(join(dir, "src"), file)) {
      continue;
    }
    seen.add(file);
    const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    for (const st of sf.statements) {
      const spec =
        (ts.isImportDeclaration(st) || ts.isExportDeclaration(st)) &&
        st.moduleSpecifier &&
        ts.isStringLiteral(st.moduleSpecifier)
          ? st.moduleSpecifier.text
          : null;
      if (spec?.startsWith(".")) {
        stack.push(resolve(dirname(file), spec.replace(/\.js$/, ".ts")));
      }
    }
  }
  return [...seen];
}

/** The production call sites of `{ module, export }` in one file: each value use of its local binding, as `path:line`. */
function sitesIn(root, file, entry) {
  const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const locals = new Set();
  for (const st of sf.statements) {
    const named =
      ts.isImportDeclaration(st) &&
      ts.isStringLiteral(st.moduleSpecifier) &&
      st.moduleSpecifier.text === entry.module
        ? st.importClause?.namedBindings
        : undefined;
    if (named && ts.isNamedImports(named) && !st.importClause.isTypeOnly) {
      for (const el of named.elements) {
        if ((el.propertyName ?? el.name).text === entry.export && !el.isTypeOnly) {
          locals.add(el.name.text);
        }
      }
    }
  }
  const out = [];
  // A use is a value reference: not the import itself, a re-export, or a property name that merely shares the name.
  const isUse = (node) =>
    !ts.isImportSpecifier(node.parent) &&
    !ts.isExportSpecifier(node.parent) &&
    !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) &&
    !(ts.isPropertyAssignment(node.parent) && node.parent.name === node);
  const visit = (node) => {
    if (ts.isIdentifier(node) && locals.has(node.text) && isUse(node)) {
      out.push(
        `${rel(root, file)}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}`,
      );
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** Each registered entry with its production call sites. */
export const callSites = (root, dir, registered) => {
  const files = reachable(dir);
  return registered.map((e) => ({ ...e, callSites: files.flatMap((f) => sitesIn(root, f, e)) }));
};

const BODY = `
try {
  const mod = await import(MAIN);
  if (!mod.census || typeof mod.census.run !== "function") say({ status: "fail", reason: "census-export-missing" });
  else {
    const result = await mod.census.run(await import(COMPOSE));
    say({ status: "ran", composition: mod.census.composition, registered: mod.census.registered ?? [], result: { passed: result.passed, report: { passed: result.report.passed, rows: result.report.rows.map((r) => r.verdict), seams: result.report.seams.map((s) => s.verdict), invariants: result.report.invariants }, mutants: result.mutants.map((m) => m.failed) } });
  }
} catch { say({ status: "fail", reason: "census-run-threw" }); }
`;

/**
 * Runs one composition's census module in a fresh process over the built packages: { status: "ran", … }
 * or { status: "fail", reason }, and for a child that printed no report its `cause` (ADR-268). `cap` is
 * the child's cap (default `CENSUS_CHILD_TIMEOUT_MS`; a test injects a short one).
 */
export function runCompositionCensus({
  root,
  member,
  workspace = root,
  cap = CENSUS_CHILD_TIMEOUT_MS,
}) {
  const entries = mergedEntries(root, workspace);
  if (!entries[COMPOSE] || !existsSync(entries[COMPOSE].js)) {
    return { status: "fail", reason: "compose-not-built" };
  }
  const main = join(member.dir, CENSUS);
  const program = ts.createProgram([main], {
    noEmit: true,
    noLib: true,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2024,
    types: [],
  });
  let cause = null;
  const result = runInChild({
    program,
    main,
    urls: entryUrls(entries),
    body: `const COMPOSE = ${JSON.stringify(COMPOSE)};\n${BODY}`,
    timeout: cap,
    onCrash: (c) => {
      cause = c;
    },
  });
  return result ?? { status: "fail", reason: "census-run-crashed", ...(cause ? { cause } : {}) };
}

export const compositionCensusCheck = {
  async run({ root, workspace = root }) {
    const inputs = gateInputs(root);
    const compositions = compositionsOf(inputs);
    if (compositions.length === 0) {
      return { notRun: "composition-not-landed", details: { compositions: 0 } };
    }
    const findings = [];
    const details = {};
    const pending = compositions
      .filter((m) => m.private && !existsSync(join(m.dir, CENSUS)))
      .map((m) => m.name);
    if (pending.length === compositions.length) {
      return {
        notRun: "census-not-landed",
        details: { compositions: compositions.length, pending },
      };
    }
    if (pending.length) {
      details.pending = pending;
    }
    for (const m of compositions) {
      const path = `${m.rel}/${CENSUS}`;
      if (!existsSync(join(m.dir, CENSUS))) {
        if (!m.private) {
          findings.push(finding("REQ-ARCH-917", "census-missing", `${m.rel}/package.json`));
        }
        continue;
      }
      const r = runCompositionCensus({ root, member: m, workspace });
      if (r.status !== "ran") {
        findings.push(finding("REQ-KRN-224", r.reason, path));
        details[m.name] = {
          status: "fail",
          reason: r.reason,
          ...(r.cause ? { cause: r.cause } : {}),
        };
        continue;
      }
      if (!r.result.report.passed) {
        findings.push(finding("REQ-KRN-224", "census-failed", path));
      }
      if (r.result.mutants.length === 0 || !r.result.mutants.every(Boolean)) {
        findings.push(finding("REQ-ARCH-917", "mutant-survived", path));
      }
      const entries = callSites(root, m.dir, r.registered);
      for (const e of entries) {
        if (e.callSites.length === 0) {
          findings.push(finding("REQ-SCOPE-301", "entry-without-call-site", path));
        }
      }
      details[m.name] = {
        composition: r.composition,
        passed: r.result.passed,
        mutants: r.result.mutants.length,
        entries: entries.map((e) => ({
          entry: e.entry,
          class: e.class,
          callSites: e.callSites.length,
        })),
      };
    }
    return { findings, details };
  },
};
