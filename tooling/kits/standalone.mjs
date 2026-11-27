// CI-11a, the CI side of every part's conformance kit (SD-048; ADR-101), over the built testkit's
// `runStandalone`. A part's kit is `test/kit.ts` in one of its packages, exporting `kit` (a
// `StandaloneKit`). It runs in a fresh process against the workspace's built packages, with the stages
// that need a parser, the package graph or a process supplied from here:
// - S0, static isolation: T8's per-package AdoptionGraph rules and T1's core-import rule over the part's
//   packages (REQ-ARCH-112, REQ-PLAT-101);
// - S1, public API only: each import of the kit and of the part's example resolves to an exported entry
//   point and names only what that entry's API report exports; no relative import leaves the kit's or
//   the example's directory, and no import is computed;
// - S2's module-load probe: the child records every module it loads; a kernel, an undeclared `compose`,
//   a composition or any other undeclared first-party module, or ambient async context, fails S2.
// `contracts` has no kit module (ADR-045): its report records `arch-913.contracts-s0` as its S0.
// `krn-221.conformance-kits` passes only when every landed part's report passed, and gives each kit's part
// its digest-bound conformance plan (REQ-PLAT-406) when its example is kernel-free; `arch-901.standalone-set`
// checks each landed standalone-required C0 part for its kit and its smallest adopter (its example, run
// against the bare loop over the built packages), and that the adopter loads no kernel, composer or server.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import {
  SCOPE,
  finding,
  isInside,
  parseCsvRecords,
  readJson,
  rel,
  sha256,
  walk,
} from "../lib/common.mjs";
import { reportFile } from "../api/report.mjs";
import { chooseBound } from "../bin/turbo.mjs";
import {
  causeText,
  entryUrls,
  mergedEntries,
  runExampleOnBareLoop,
  KIT_CHILD_TIMEOUT_MS,
  startChild,
  transpileInto,
} from "../graph/example-run.mjs";
import { EXAMPLE_INDEX, exampleImports } from "../graph/examples.mjs";
import { gateInputs, packageFindings } from "../graph/gate.mjs";
import { isComposition, unscope } from "../graph/graph.mjs";
import { exportKeys } from "../graph/isolation.mjs";
import { packageOf } from "../scan/imports.mjs";
import { checkCoreImports } from "../scan/rules.mjs";
import { contractsS0Check } from "./contracts-s0.mjs";
import { loadTestkit } from "./evidence.mjs";

export const KIT = "test/kit.ts";
const TESTKIT = `${SCOPE}/testkit`;
const failed = (name, reason) => ({ name, outcome: "failed", reason });
const at = (f) => `${f.path ?? "-"}${f.line ? `:${f.line}` : ""}`;
const assertions = (findings, stage) =>
  findings.length
    ? findings.map((f) => failed(`${stage} ${at(f)}`, f.code))
    : [
        {
          name: `${stage}.${stage === "s0" ? "static-isolation" : "public-api"}`,
          outcome: "passed",
        },
      ];

/** The workspace's non-composition parts and their members: part → [member]. */
export function partsOf(inputs) {
  const parts = new Map();
  for (const m of inputs.members) {
    const row = inputs.graph.row(unscope(m.name) ?? "");
    if (row && !isComposition(row)) {
      parts.set(row.part, [...(parts.get(row.part) ?? []), { ...m, row }]);
    }
  }
  return parts;
}

/** S0 for one part: its packages' AdoptionGraph findings and their core-import findings. */
export function staticStage(root, members, inputs = gateInputs(root)) {
  const dirs = members.map((m) => `${m.rel}/`);
  const findings = [
    ...members.flatMap((m) => packageFindings(root, m, m.row, inputs).findings),
    ...checkCoreImports(root).filter((f) => dirs.some((d) => f.path?.startsWith(d))),
  ];
  return assertions(findings, "s0");
}

/** The names an import or re-export takes from its module (`default` for a default import; none for a namespace or `export *`). */
function namesOf(node) {
  const c = ts.isImportDeclaration(node) ? node.importClause : null;
  const b = ts.isImportDeclaration(node) ? c?.namedBindings : node.exportClause;
  return [
    ...(c?.name ? ["default"] : []),
    ...(b && (ts.isNamedImports(b) || ts.isNamedExports(b))
      ? b.elements.map((e) => (e.propertyName ?? e.name).text)
      : []),
  ];
}

/** S1's findings over the import closure of `start` inside `dir`: public entry points and API-report names only. */
export function publicApiFindings(root, start, dir, members) {
  const out = [];
  const seen = new Set();
  const stack = [start];
  const byName = new Map(members.map((m) => [m.name, m]));
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file) || !existsSync(file)) {
      continue;
    }
    seen.add(file);
    const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const F = (node, code) => {
      const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
      out.push(finding("REQ-KRN-221", code, rel(root, file), line + 1, character + 1));
    };
    const visit = (n) => {
      const declared =
        (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier;
      const dynamic = ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword;
      if (!declared && !dynamic) {
        return ts.forEachChild(n, visit);
      }
      const literal = declared ? n.moduleSpecifier : n.arguments[0];
      if (!literal || !ts.isStringLiteral(literal)) {
        return F(n, "s1.non-literal-import");
      }
      const s = literal.text;
      if (s.startsWith(".")) {
        const target = resolve(dirname(file), s);
        if (!isInside(dir, target)) {
          return F(n, "s1.relative-import-leaves-kit");
        }
        return void stack.push(target, target.replace(/\.js$/, ".ts"));
      }
      const pkg = packageOf(s);
      if (!pkg?.startsWith(`${SCOPE}/`)) {
        return;
      }
      const m = byName.get(pkg);
      const sub = `.${s.slice(pkg.length)}`;
      if (!m || !exportKeys(m.manifest).has(sub)) {
        return F(n, "s1.deep-import");
      }
      const names = dynamic ? [] : namesOf(n);
      if (!names.length) {
        return;
      }
      const report = join(m.dir, reportFile(sub));
      if (!existsSync(report)) {
        return F(n, "s1.api-report-missing");
      }
      const exported = readJson(report).exports ?? {};
      if (names.some((name) => !Object.hasOwn(exported, name))) {
        F(n, "s1.not-exported");
      }
    };
    visit(sf);
  }
  return out;
}

/** The part's example from the example index, or null. */
function exampleOf(root, part) {
  const path = join(root, EXAMPLE_INDEX);
  if (!existsSync(path)) {
    return null;
  }
  const hit = parseCsvRecords(readFileSync(path, "utf8")).find((r) => r.row.part === part);
  return hit ? { line: hit.line, file: hit.row.example || null } : null;
}

/**
 * The store packages a part's own standalone adoption loads beside it (ADR-247): `effects` is adopted
 * as `ledger` plus `effects` (REQ-RUN-306; R3 §3.5), and its suites take the ledger's stores as
 * devDependencies, not graph edges (SD-080). The probe admits one only for a member that declares it
 * as a devDependency. No other part's probe admits a store.
 */
const ADOPTION_STORES = new Map([["effects", ["ledger"]]]);
const storesOf = (m) =>
  (ADOPTION_STORES.get(m.row.part) ?? []).filter((p) =>
    Object.hasOwn(m.manifest.devDependencies ?? {}, `${SCOPE}/${p}`),
  );

/** The first-party packages a part may load: its own, its admitted adoption stores, their graph-dependency closure, `contracts` and `testkit`. */
function allowedPackages(inputs, members) {
  const allowed = new Set([
    "contracts",
    "testkit",
    ...members.map((m) => m.row.package),
    ...members.flatMap(storesOf),
  ]);
  const stack = [...allowed];
  while (stack.length) {
    for (const e of inputs.graph.edges.filter((x) => x.from === stack.pop())) {
      if (!allowed.has(e.to)) {
        allowed.add(e.to);
        stack.push(e.to);
      }
    }
  }
  return allowed;
}

/** The S2 probe's code for a loaded package the part may not load, by its row's package. */
const LOADED_CODES = new Map([
  ["kernel", "kernel-module-loaded"],
  ["compose", "composer-module-loaded"],
]);
/** The adopter probe's code for a loaded package an adopter may not load, by its row's package. */
const ADOPTER_CODES = new Map([
  ["kernel", "adopter-loads-kernel"],
  ["compose", "adopter-loads-composer"],
  ["server", "adopter-loads-server"],
]);

/** What S2's probe refuses: each workspace package the part may not load, by URL prefix and reason code. */
export function forbiddenModules(inputs, members) {
  const allowed = allowedPackages(inputs, members);
  return inputs.members.flatMap((m) => {
    const row = inputs.graph.row(unscope(m.name) ?? "");
    if (!row || allowed.has(row.package)) {
      return [];
    }
    const code =
      LOADED_CODES.get(row.package) ??
      (isComposition(row) ? "composition-module-loaded" : "undeclared-part-loaded");
    return [{ prefix: `${pathToFileURL(m.dir).href}/`, code }];
  });
}

/** The part version under test: the core (or first) member's version, and a digest over every member's built files. */
export function subjectOf(members) {
  const h = createHash("sha256");
  for (const m of [...members].sort((a, b) => a.name.localeCompare(b.name))) {
    const dist = join(m.dir, "dist");
    for (const f of existsSync(dist) ? walk(dist, new Set(["node_modules"])).sort() : []) {
      h.update(`${m.name}/${rel(m.dir, f)}\0${sha256(readFileSync(f))}\n`);
    }
  }
  return {
    version: (members.find((m) => m.row.kind === "core") ?? members[0]).manifest.version ?? "0.0.0",
    implDigest: `sha256:${h.digest("hex")}`,
  };
}

// The S2 probe's codes over the modules this child loaded (`loaded`, the prelude's).
const PROBE_CODES = `
const codes = () => {
  const hits = new Set();
  for (const u of loaded) {
    for (const f of input.forbidden) if (u.startsWith(f.prefix)) hits.add(f.code);
    if (/^node:(async_hooks|diagnostics_channel)$/.test(u)) hits.add("ambient-context-loaded");
  }
  return [...hits];
};
`;
// The main child: the kit's run, with the shard children's results and probe codes when it has any.
const KIT_BODY = (input) => `
const input = ${JSON.stringify(input)};
${PROBE_CODES}
const probe = () => {
  const hits = new Set([...codes(), ...(input.shardCodes ?? [])]);
  return hits.size ? [...hits].map((reason) => ({ name: "s2.module-load", outcome: "failed", reason })) : [{ name: "s2.module-load", outcome: "passed" }];
};
try {
  const { runStandalone } = await import(urls[${JSON.stringify(TESTKIT)}]);
  const mod = await import(MAIN);
  if (!mod.kit || typeof mod.kit !== "object") say({ status: "fail", reason: "kit-export-missing" });
  else say({ status: "ran", report: await runStandalone(mod.kit, { subject: input.subject, stages: input.stages, probe, ...(input.shards ? { shards: input.shards } : {}) }) });
} catch { say({ status: "fail", reason: "kit-run-threw" }); }
`;
// A shard child: one declared shard's run (ADR-273), and its probe codes, never its module list.
const SHARD_BODY = (input) => `
const input = ${JSON.stringify(input)};
${PROBE_CODES}
try {
  const { runShard } = await import(urls[${JSON.stringify(TESTKIT)}]);
  const mod = await import(MAIN);
  if (!mod.kit || typeof mod.kit !== "object") say({ status: "fail", reason: "kit-export-missing" });
  else say({ status: "ran", result: await runShard(mod.kit, input.shard), codes: codes() });
} catch { say({ status: "fail", reason: "kit-run-threw" }); }
`;

/** The most children one kit's run starts at once (ADR-273; T82b ruling 0, point 2). */
export const MAX_KIT_CHILDREN = 3;

/** w, T37a's per-task vitest worker count: a positive `VITEST_MAX_WORKERS`, else ADR-155's. */
function vitestWorkers() {
  const given = process.env.VITEST_MAX_WORKERS ?? "";
  return /^\d+$/.test(given) && Number(given) >= 1 ? Number(given) : chooseBound().workers;
}

/**
 * The number of S3 shards the kit at `main` declares: the length of its `kit` export's `shards`
 * array literal, read with the TypeScript parser. It is 0 when the kit declares none or the literal
 * cannot be read, and the kit then runs in one child. A miscount cannot pass: a declared shard with
 * no result is not-run, and a result for an undeclared one fails S3 (ADR-273).
 */
export function declaredShards(main) {
  const sf = ts.createSourceFile(main, readFileSync(main, "utf8"), ts.ScriptTarget.Latest, true);
  const exported = (st) => st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  const decl = sf.statements
    .filter((st) => ts.isVariableStatement(st) && exported(st))
    .flatMap((st) => st.declarationList.declarations)
    .find((d) => ts.isIdentifier(d.name) && d.name.text === "kit");
  let value = decl?.initializer;
  while (value && (ts.isAsExpression(value) || ts.isSatisfiesExpression(value))) {
    value = value.expression;
  }
  const shards =
    value && ts.isObjectLiteralExpression(value)
      ? value.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText(sf) === "shards")
          ?.initializer
      : undefined;
  return shards && ts.isArrayLiteralExpression(shards) ? shards.elements.length : 0;
}

/**
 * Runs one kit's children over its transpiled directory under one deadline, `cap` ms from the
 * first child's start, each child under what is left (ADR-273): its `count` shard children, at most
 * `slots` at once, then the main child with their results and `mainInput()`, read meanwhile. The
 * first child that fails ends the run: the children still running are ended and not named, and no
 * further child starts. Its cause gains `child` when the kit declares shards (`named`), and so does
 * the result each child's time.
 */
async function runChildren({ dir, url, urls, forbidden, mainInput, count, slots, named, cap }) {
  let started = null;
  const left = () => Math.max(1, cap - Math.round(performance.now() - started));
  const since = () => Math.round(performance.now() - started);
  const live = new Set();
  const children = [];
  let failure = null;
  const one = async (child, body) => {
    // The deadline runs from the first child's start.
    started ??= performance.now();
    let cause = null;
    const from = since();
    const handle = startChild({
      dir,
      url,
      urls,
      body,
      timeout: left(),
      onCrash: (c) => {
        cause = named ? { ...c, child } : c;
      },
    });
    live.add(handle);
    const report = await handle.done;
    live.delete(handle);
    children.push({ child, from, to: since() });
    if (report?.status !== "ran" && !failure) {
      failure = { status: "fail", reason: report?.reason ?? "kit-run-crashed" };
      failure = cause ? { ...failure, cause } : failure;
      for (const h of live) {
        h.stop();
      }
    }
    return failure ? null : report;
  };
  try {
    const results = [];
    let next = 0;
    const lane = async () => {
      while (!failure && next < count) {
        const n = next++;
        results[n] = await one(`shard ${n + 1}`, SHARD_BODY({ forbidden, shard: n }));
      }
    };
    const lanes = Promise.all(Array.from({ length: Math.min(slots, count) }, lane));
    // S0, S1 and the subject are the main child's input alone, so they are read while shards run.
    const [, input] = await Promise.all([lanes, Promise.resolve().then(mainInput)]);
    if (failure) {
      return failure;
    }
    // The shards' probe codes go to the main child in declaration order, never their module lists.
    const taken = {
      shards: results.map((r) => r.result),
      shardCodes: results.flatMap((r) => r.codes ?? []),
    };
    const main = await one("main", KIT_BODY(count ? { ...input, ...taken } : input));
    return failure ?? { status: "ran", report: main.report, ...(named ? { children } : {}) };
  } finally {
    for (const h of live) {
      h.stop();
    }
    await Promise.all([...live].map((h) => h.done));
  }
}

/**
 * Runs one part's kit at `file` (relative to `root`): S0 and S1 here, then the kit in fresh
 * processes with the probe. A kit that declares S3 shards runs each in its own child, at most
 * `MAX_KIT_CHILDREN` and w at once, then the main child; one that declares none runs in one child
 * (ADR-273). `workspace` supplies the built testkit and contracts (default `root`), and `cap` the
 * kit's deadline over all its children (default `KIT_CHILD_TIMEOUT_MS`; a test injects a short
 * one). `unsharded` (test-only) runs a declaring kit in one child. Resolves to { status: "ran",
 * report } or { status: "fail", reason }, with a child that printed no report's `cause` (ADR-266),
 * and for a declaring kit each child's `from` and `to` milliseconds.
 */
export async function runKit({
  root,
  part,
  file,
  workspace = root,
  inputs = gateInputs(root),
  cap = KIT_CHILD_TIMEOUT_MS,
  unsharded = false,
}) {
  const members = partsOf(inputs).get(part) ?? [];
  const entries = mergedEntries(root, workspace);
  if (!entries[TESTKIT] || !existsSync(entries[TESTKIT].js)) {
    return { status: "fail", reason: "testkit-not-built" };
  }
  const main = join(root, file);
  const example = exampleOf(root, part)?.file;
  const forbidden = forbiddenModules(inputs, members);
  const mainInput = () => {
    const s1 = [
      ...publicApiFindings(root, main, join(root, dirname(file)), inputs.members),
      ...(example
        ? publicApiFindings(root, join(root, example), join(root, dirname(example)), inputs.members)
        : []),
    ];
    return {
      subject: subjectOf(members),
      stages: { S0: staticStage(root, members, inputs), S1: assertions(s1, "s1") },
      forbidden,
    };
  };
  const program = ts.createProgram([main], {
    noEmit: true,
    noLib: true,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2024,
    types: [],
  });
  const declared = declaredShards(main);
  const slots = Math.min(MAX_KIT_CHILDREN, vitestWorkers(), declared);
  const count = unsharded || slots < 2 ? 0 : declared;
  const { dir, url } = transpileInto(program, main);
  try {
    const urls = entryUrls(entries);
    const named = declared > 0;
    return await runChildren({ dir, url, urls, forbidden, mainInput, count, slots, named, cap });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** A kit run that failed, as the check's part details record it: its reason, and a crashed child's cause. */
export const failedEntry = (result) => ({
  status: "failed",
  reason: result.reason,
  ...(result.cause ? { cause: result.cause } : {}),
});
/** A crashed child's cause as one line (ADR-266), shared with R9 and the census (ADR-268). */
export { causeText };

/** The part version's digest-bound plan (REQ-PLAT-406) from its report and example: `{ digest }`, or the reason it has none. */
function planFor(T, root, part, report) {
  const example = exampleOf(root, part)?.file;
  if (!example) {
    return { reason: "plan-without-example" };
  }
  if (
    !report.stages.S2.details.some((d) => d.name === "s2.module-load" && d.outcome === "passed")
  ) {
    return { reason: "plan-not-kernel-free" };
  }
  const table = T.STAGE_TABLE[part];
  const plan = T.conformancePlan({
    part,
    version: report.version,
    implDigest: report.implDigest,
    tier: report.tier,
    adoption: {
      entries: [...exampleImports(join(root, example))].sort().map((p) => `${SCOPE}/${p}`),
      example,
      kernelFree: true,
    },
    backend: table?.backend ?? null,
    foreignConsumer: table?.foreign ? { stage: "S5", from: table.foreign } : null,
  });
  const checked = T.checkConformancePlan(plan);
  return checked.ok
    ? { digest: plan.digest }
    : { reason: checked.error[0].code.replaceAll("_", "-") };
}

/** The rule a failed stage breaks: S3 is REQ-KRN-222's cases, S4 REQ-PLAT-407's knobs and limits, every other stage REQ-KRN-221's. */
const STAGE_RULE = { S3: "REQ-KRN-222", S4: "REQ-PLAT-407" };
/** The most failed cases a part's details name, and the characters kept of each name and reason. */
export const FAILED_CASES = 32;
const CASE_TEXT = 200;
const cut = (v) => String(v ?? "").slice(0, CASE_TEXT);

/**
 * One part's kit report as the check reads it: a finding per failed stage, in the check's unchanged
 * shape, and the part's details entry, which names every failed case of a failed stage (its stage,
 * name and reason, as the report carries them, bounded), so a failure names its case (ADR-263).
 */
export function kitOutcome(T, report, where) {
  const findings = [];
  const failed = [];
  for (const s of T.STAGES) {
    const stage = report.stages[s];
    if (stage.outcome !== "failed") {
      continue;
    }
    findings.push(finding(STAGE_RULE[s] ?? "REQ-KRN-221", `kit.${s.toLowerCase()}-failed`, where));
    for (const d of stage.details ?? []) {
      if (d.outcome === "failed" && failed.length < FAILED_CASES) {
        failed.push({ stage: s, name: cut(d.name), reason: cut(d.reason) });
      }
    }
  }
  const entry = {
    status: report.summary.status,
    required: report.summary.required,
    stages: Object.fromEntries(T.STAGES.map((s) => [s, report.stages[s].outcome])),
    implDigest: report.implDigest,
    ...(failed.length ? { failed } : {}),
  };
  return { findings, entry };
}

/** A kit report's findings, its validity among them, and its details entry. */
function reportOutcome(T, report, where) {
  const invalid = T.validateConformanceReport(report).ok
    ? []
    : [finding("REQ-KRN-227", "kit-report-invalid", where)];
  const outcome = kitOutcome(T, report, where);
  return { findings: [...invalid, ...outcome.findings], entry: outcome.entry };
}

/** One member kit's run through `runKit`: its findings at its own path, its details entry and its report. */
async function memberKit(T, { root, part, file, inputs, workspace }) {
  const result = await runKit({ root, part, file, inputs, workspace });
  if (result.status !== "ran") {
    return { findings: [finding("REQ-KRN-221", result.reason, file)], entry: failedEntry(result) };
  }
  return { ...reportOutcome(T, result.report, file), report: result.report };
}

/** A part's status over its member kits: passed only when every one passed (T82c; ADR-274). */
const partStatus = (entries) =>
  entries.every((e) => e.status === "passed")
    ? "passed"
    : (entries.find((e) => e.status === "failed") ?? entries.find((e) => e.status !== "passed"))
        .status;

/**
 * Every member kit of one part (each member's `test/kit.ts`), each through `runKit` in its landed
 * form, one after another: the next starts only once the previous call has returned, so at most one
 * kit's children run at once (T82c; ADR-274). A one-kit part's details entry is as before. A part
 * with two kits or more gets `status`, passed only when every member kit passed, `kits` (each member
 * kit's entry by its path) and the core member's `plan`. `workspace` supplies the built testkit and
 * contracts (default `root`), as for `runKit`.
 */
export async function partKits(T, { root, part, members, inputs, workspace = root }) {
  const files = members.map((m) => `${m.rel}/${KIT}`).filter((f) => existsSync(join(root, f)));
  const runs = [];
  for (const file of files) {
    runs.push({ file, ...(await memberKit(T, { root, part, file, inputs, workspace })) });
  }
  const findings = runs.flatMap((r) => r.findings);
  // The plan stays the core member's report's, or the only kit's.
  const core = members.find((m) => m.row.kind === "core");
  const planned = runs.find((r) => r.file === `${core?.rel}/${KIT}`) ?? runs[0];
  const plan = planned.report ? { plan: planFor(T, root, part, planned.report) } : {};
  if (runs.length === 1) {
    return { findings, entry: { ...planned.entry, ...plan } };
  }
  const kits = Object.fromEntries(runs.map((r) => [r.file, r.entry]));
  return { findings, entry: { status: partStatus(runs.map((r) => r.entry)), kits, ...plan } };
}

export const conformanceKitsCheck = {
  async run({ root }) {
    const T = await loadTestkit(root);
    if (!T) {
      return {
        findings: [finding("REQ-KRN-221", "testkit-not-built", "packages/testkit/dist/index.js")],
      };
    }
    const inputs = gateInputs(root);
    const findings = [];
    const parts = {};
    for (const [part, members] of partsOf(inputs)) {
      if (part === "contracts") {
        const S0 = assertions((await contractsS0Check.run({ root })).findings, "s0");
        const report = await T.runStandalone(
          { part, tier: "C0" },
          { subject: subjectOf(members), stages: { S0 } },
        );
        const where = `${members[0].rel}/package.json`;
        const kit = reportOutcome(T, report, where);
        findings.push(...kit.findings);
        parts[part] = kit.entry;
        continue;
      }
      if (!members.some((m) => existsSync(join(root, m.rel, KIT)))) {
        parts[part] = { status: "not-run", reason: "kit-not-landed" };
        continue;
      }
      const kits = await partKits(T, { root, part, members, inputs });
      findings.push(...kits.findings);
      parts[part] = kits.entry;
    }
    const details = { parts };
    if (findings.length) {
      return { findings, details };
    }
    return Object.values(parts).every((p) => p.status === "passed")
      ? { findings, details }
      : { notRun: "kit-not-run", details };
  },
};

/** The kernel, composer, server and other composition modules an adopter must not load, by URL prefix. */
function adopterCodes(inputs, loaded) {
  const codes = new Set();
  for (const m of inputs.members) {
    const row = inputs.graph.row(unscope(m.name) ?? "");
    if (!row || !(isComposition(row) || row.package === "compose")) {
      continue;
    }
    const code = ADOPTER_CODES.get(row.package) ?? "adopter-loads-composition";
    if (loaded.some((u) => u.startsWith(`${pathToFileURL(m.dir).href}/`))) {
      codes.add(code);
    }
  }
  return [...codes];
}

export const standaloneSetCheck = {
  async run({ root, workspace = root }) {
    const T = await loadTestkit(workspace);
    if (!T) {
      return {
        findings: [finding("REQ-ARCH-901", "testkit-not-built", "packages/testkit/dist/index.js")],
      };
    }
    const inputs = gateInputs(root);
    const parts = partsOf(inputs);
    const findings = [];
    const status = {};
    for (const { part } of T.STANDALONE_REQUIRED.filter((p) => p.tier === "C0")) {
      const members = parts.get(part);
      if (!members) {
        status[part] = "not-landed";
        continue;
      }
      const before = findings.length;
      if (!members.some((m) => existsSync(join(m.dir, KIT)))) {
        findings.push(finding("REQ-ARCH-901", "kit-missing", `${members[0].rel}/package.json`));
      }
      const example = exampleOf(root, part);
      if (!example?.file) {
        findings.push(
          finding("REQ-ARCH-901", "adopter-missing", EXAMPLE_INDEX, example?.line ?? null),
        );
      } else {
        const run = runExampleOnBareLoop({ root, file: example.file, workspace, record: true });
        if (run.status !== "pass") {
          findings.push(finding("REQ-ARCH-901", "adopter-run-failed", example.file));
        }
        for (const code of adopterCodes(inputs, run.loaded ?? [])) {
          findings.push(finding("REQ-ARCH-901", code, example.file));
        }
      }
      status[part] = findings.length === before ? "pass" : "fail";
    }
    const details = { parts: status, nextTier: [...T.NEXT_ADOPTION_TIER] };
    if (findings.length) {
      return { findings, details };
    }
    return Object.values(status).every((s) => s === "pass")
      ? { findings, details }
      : { notRun: "standalone-part-not-landed", details };
  },
};
