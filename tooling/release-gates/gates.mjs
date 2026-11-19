// The release-gate framework (REQ-PLAT-411; gap MAP-F R-10; ADR-044). Five gate families, each a
// registered LV-11 check that arms as the packages it covers land. A gate with nothing landed to
// cover returns `notRun` with its reason, which the LV-11 entry point records as `not-run`, never
// as a pass. REQ-PLAT-411's C1 transport-extension slice (generated clients, transports) is out.
// - generated-drift: every registered generator's committed output equals a regeneration;
// - public-only-examples: an example imports Heniochos packages only through public entry points;
// - error-brands: one brand per error code, and no second error brand or family outside contracts;
// - abort-cleanup: each covered C0 part's abort scenarios end their stream and release on abort;
// - untrusted-schema: each covered package validates crafted untrusted schemas without reaching a
//   code generator (the Function constructor, eval, node:vm), under a trap in a child process.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { SCOPE, finding, isInside, rel, run, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { checkApi, entryPoints, productMembers } from "../api/report.mjs";
import { checkRegistryDrift } from "../registry/generate.mjs";
import { checkDrift } from "../schema/pipeline.mjs";
import { CODE_FILE, packageOf, scanSource } from "../scan/imports.mjs";

const R = "REQ-PLAT-411";
const CONTRACTS = `${SCOPE}/contracts`;
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;
const productFiles = (dir) =>
  walk(join(dir, "src")).filter(
    (f) => CODE_FILE.test(f) && !f.endsWith(".d.ts") && !TEST_FILE.test(f),
  );
export const ABORT_SCENARIOS = "test/release-gates/abort.mjs";
export const SCHEMA_SCENARIOS = "test/release-gates/untrusted-schema.mjs";
/** The code-generation trap the untrusted-schema gate preloads (T2's fixture, one source). */
export const CODEGEN_TRAP = fileURLToPath(
  new URL("../../packages/contracts/test/fixtures/deny-codegen.mjs", import.meta.url),
);

/** Generators whose committed output the drift gate compares with a regeneration; each arms when what it covers lands. */
export const GENERATORS = [
  {
    id: "schemas",
    arms: (root) => listMembers(root).some((m) => existsSync(join(m.dir, "src", "schemas.ts"))),
    check: (root) => checkDrift(root),
  },
  {
    id: "registry",
    arms: (root) => listMembers(root).some((m) => m.name === CONTRACTS),
    check: (root) => checkRegistryDrift(root),
  },
  {
    id: "api-reports",
    arms: (root) => productMembers(root).length > 0,
    check: (root) => checkApi(root),
  },
  { id: "docs", arms: () => false, reason: "no-docs-generator-landed" },
];

export async function checkGeneratedDrift(root, generators = GENERATORS) {
  const findings = [];
  const members = {};
  for (const g of generators) {
    if (!g.arms(root)) {
      members[g.id] = `not-run: ${g.reason ?? "nothing-it-covers-has-landed"}`;
      continue;
    }
    const found = await g.check(root);
    members[g.id] = found.length ? "fail" : "pass";
    findings.push(...found.map((f) => finding(R, f.code, f.path, f.line, f.column)));
  }
  return Object.values(members).some((s) => !s.startsWith("not-run"))
    ? { findings, details: { generators: members } }
    : { notRun: "no-generator-armed", details: { generators: members } };
}

/** Example files: under `examples/` at the root and in each product package. */
const exampleRoots = (root) =>
  [join(root, "examples"), ...productMembers(root).map((m) => join(m.dir, "examples"))].filter(
    (d) => existsSync(d),
  );

/** The finding an example's import earns, or null: unresolvable, relative outside the example, or an unknown or non-public workspace subpath. */
function exampleImportCode(members, dir, file, s) {
  if (s == null) {
    return "example-import-unresolvable";
  }
  if (s.startsWith(".") || s.startsWith("/") || s.startsWith("file:")) {
    const target = s.startsWith("file:") ? fileURLToPath(s) : resolve(dirname(file), s);
    return isInside(dir, target) ? null : "example-relative-import";
  }
  const pkg = packageOf(s);
  if (!pkg?.startsWith(`${SCOPE}/`)) {
    return null;
  }
  if (!members.has(pkg)) {
    return "example-package-unknown";
  }
  return members.get(pkg).has(`.${s.slice(pkg.length)}`) ? null : "example-non-public-import";
}

export function checkExamples(root) {
  const members = new Map(
    listMembers(root).map((m) => [m.name, new Set(entryPoints(m.manifest).map((e) => e.entry))]),
  );
  const findings = [];
  let files = 0;
  for (const dir of exampleRoots(root)) {
    for (const file of walk(dir).filter((f) => CODE_FILE.test(f) && !f.endsWith(".d.ts"))) {
      files += 1;
      for (const imp of scanSource(readFileSync(file, "utf8"), file).imports) {
        const code = exampleImportCode(members, dir, file, imp.specifier);
        if (code) {
          findings.push(finding(R, code, rel(root, file), imp.line, imp.column));
        }
      }
    }
  }
  return files
    ? { findings, details: { examples: files } }
    : { notRun: "no-example-landed", details: { examples: 0 } };
}

const FAMILY = new Set(["HeniochosError", "RefusedError", "ContractViolation"]);
const BUILTIN_ERRORS = new Set([
  "Error",
  "TypeError",
  "RangeError",
  "SyntaxError",
  "ReferenceError",
  "EvalError",
  "URIError",
  "AggregateError",
  "DOMException",
]);
const literal = (n) => (n && ts.isStringLiteralLike(n) ? n.text : null);

/** One brand per error code, and no error brand or error family outside contracts' `HeniochosError`. */
export function checkErrorBrands(root) {
  const members = productMembers(root);
  const parsed = members.flatMap((m) =>
    productFiles(m.dir).map((file) => ({
      m,
      file,
      sf: ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true),
    })),
  );
  const family = new Set(FAMILY);
  const classes = [];
  for (const p of parsed) {
    const visit = (n) => {
      if (ts.isClassDeclaration(n) && n.name) {
        const base = n.heritageClauses
          ?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)
          ?.types[0]?.expression.getText(p.sf);
        if (base) {
          classes.push({ ...p, name: n.name.text, base, node: n });
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(p.sf);
  }
  for (let grew = true; grew;) {
    grew = false;
    for (const c of classes) {
      if (!family.has(c.name) && family.has(c.base)) {
        family.add(c.name);
        grew = true;
      }
    }
  }
  const findings = [];
  const at = (p, node, code) => {
    const { line, character } = p.sf.getLineAndCharacterOfPosition(node.getStart(p.sf));
    findings.push(finding(R, code, rel(root, p.file), line + 1, character + 1));
  };
  const isContractsErrors = (p) =>
    p.m.name === CONTRACTS && rel(p.m.dir, p.file) === "src/errors.ts";
  for (const c of classes) {
    if (BUILTIN_ERRORS.has(c.base) && !(isContractsErrors(c) && c.name === "HeniochosError")) {
      at(c, c.node, "error-class-outside-family");
    }
  }
  const codes = new Map();
  for (const p of parsed) {
    const visit = (n) => {
      if (
        ts.isCallExpression(n) &&
        n.expression.getText(p.sf) === "Symbol.for" &&
        /error/i.test(literal(n.arguments[0]) ?? "") &&
        !isContractsErrors(p)
      ) {
        at(p, n, "second-error-brand");
      }
      if (ts.isNewExpression(n) && ts.isIdentifier(n.expression) && family.has(n.expression.text)) {
        const [a0, a1] = n.arguments ?? [];
        const code =
          n.expression.text === "RefusedError"
            ? literal(a0) &&
              a1 &&
              ts.isCallExpression(a1) &&
              a1.expression.getText(p.sf) === "refusal" &&
              literal(a1.arguments[0])
              ? `${literal(a0)}/${literal(a1.arguments[0])}`
              : null
            : literal(a0);
        if (code) {
          const brands = codes.get(code) ?? codes.set(code, new Set()).get(code);
          brands.add(n.expression.text);
          if (brands.size > 1) {
            at(p, n, "duplicate-error-brand");
          }
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(p.sf);
  }
  return members.length
    ? { findings, details: { packages: members.length, codes: codes.size } }
    : { notRun: "no-product-package-landed", details: {} };
}

/** The packages the abort gate covers: C0 parts (core or satellite rows) other than contracts (AC-U1-B5). */
export const abortCovered = (root) =>
  productMembers(root).filter(
    (m) =>
      m.row.tier === "C0" &&
      (m.row.kind === "core" || m.row.kind === "satellite") &&
      m.name !== CONTRACTS,
  );

const within = (promise, ms) =>
  Promise.race([
    promise.then(
      (v) => ({ v }),
      (e) => ({ e }),
    ),
    new Promise((r) => setTimeout(() => r({ timeout: true }), ms).unref?.()),
  ]);

/** Drives one abort scenario: after a first pull, abort; the stream must end or reject within bounds, then report itself released. */
export async function runAbortScenario(scenario, { pullMs = 1000, maxPulls = 16 } = {}) {
  const ac = new AbortController();
  const opened = await scenario.open(ac.signal);
  const it = opened.stream[Symbol.asyncIterator]();
  await within(it.next(), pullMs);
  ac.abort();
  for (let i = 0; ; i++) {
    if (i >= maxPulls) {
      return "stream-open-after-abort";
    }
    const r = await within(it.next(), pullMs);
    if (r.timeout) {
      return "stream-open-after-abort";
    }
    if (r.e !== undefined || r.v.done) {
      break;
    }
  }
  return (await opened.released()) === true ? null : "resource-held-after-abort";
}

export async function checkAbortCleanup(root) {
  const covered = abortCovered(root);
  if (!covered.length) {
    return { notRun: "no-covered-package-landed", details: { covered: 0 } };
  }
  const findings = [];
  let scenarios = 0;
  for (const m of covered) {
    const path = join(m.dir, ABORT_SCENARIOS);
    const F = (code) => findings.push(finding(R, code, rel(root, path)));
    if (!existsSync(path)) {
      F("abort-scenario-missing");
      continue;
    }
    const mod = await import(pathToFileURL(path).href);
    const list = mod.abortScenarios ?? [];
    if (!list.length && typeof mod.noAbortScenario !== "string") {
      F("abort-scenarios-empty");
    }
    for (const s of list) {
      scenarios += 1;
      try {
        const code = await runAbortScenario(s);
        if (code) {
          F(code);
        }
      } catch {
        F("abort-scenario-error");
      }
    }
  }
  return { findings, details: { covered: covered.length, scenarios } };
}

// Crafted schemas of the kind an unadmitted server could send: names and values shaped as code,
// a self-referencing definition, and keywords a compiling validator would turn into source.
export const HOSTILE_SCHEMAS = [
  {
    $id: "urn:x:');globalThis.pwned=1;('",
    type: "object",
    properties: {
      "a'); globalThis.pwned = 1; //": { type: "string", pattern: "^[a-z]+$" },
      ["__proto__"]: { const: "constructor" },
    },
    required: ["a'); globalThis.pwned = 1; //"],
    patternProperties: { "^x-": { enum: ["`${globalThis.pwned = 1}`"] } },
    $defs: { node: { type: "array", prefixItems: [{ $ref: "#/$defs/node" }] } },
    additionalProperties: { $ref: "#/$defs/node" },
  },
  {
    type: "string",
    default: "constructor",
    $comment: "');globalThis.pwned=1;('",
    format: "');globalThis.pwned=1;('",
  },
  { $ref: "#/$defs/a", $defs: { a: { anyOf: [{ $ref: "#/$defs/a" }, { type: "null" }] } } },
];

/** The packages the untrusted-schema gate covers: contracts (the one validator engine, ADR-021) and any with a scenario module. */
export const schemaCovered = (root) =>
  productMembers(root).filter(
    (m) => m.name === CONTRACTS || existsSync(join(m.dir, SCHEMA_SCENARIOS)),
  );

/** Runs a scenario module's `untrustedSchemaScenarios` over the hostile schemas under the trap, in a child process. */
export function runSchemaScenarios(
  modulePath,
  { trap = CODEGEN_TRAP, schemas = HOSTILE_SCHEMAS } = {},
) {
  const script = `const mod = await import(${JSON.stringify(pathToFileURL(modulePath).href)});
    const list = mod.untrustedSchemaScenarios ?? [];
    for (const s of list) for (const schema of JSON.parse(${JSON.stringify(JSON.stringify(schemas))})) { try { await s.run(schema); } catch {} }
    console.log(JSON.stringify({ scenarios: list.length, reached: globalThis.__codegen ?? null, pwned: globalThis.pwned ?? null }));`;
  const r = run(
    process.execPath,
    ["--import", pathToFileURL(trap).href, "--input-type=module", "-e", script],
    { timeout: 60_000 },
  );
  try {
    return r.status === 0 ? JSON.parse(r.stdout.trim().split("\n").pop()) : null;
  } catch {
    return null;
  }
}

export function checkUntrustedSchemas(root) {
  const covered = schemaCovered(root);
  if (!covered.length) {
    return { notRun: "no-covered-package-landed", details: { covered: 0 } };
  }
  const findings = [];
  let scenarios = 0;
  for (const m of covered) {
    const path = join(m.dir, SCHEMA_SCENARIOS);
    const F = (code) => findings.push(finding(R, code, rel(root, path)));
    if (!existsSync(path)) {
      F("untrusted-schema-scenario-missing");
      continue;
    }
    const out = runSchemaScenarios(path);
    if (!out || !Array.isArray(out.reached)) {
      F("untrusted-schema-scenario-error");
    } else {
      scenarios += out.scenarios;
      if (!out.scenarios) {
        F("untrusted-schema-scenarios-empty");
      }
      if (out.reached.length || out.pwned !== null) {
        F("untrusted-schema-codegen");
      }
    }
  }
  return { findings, details: { covered: covered.length, scenarios } };
}

/** The five gates as LV-11 checks; `run` returns `{ findings }` or `{ notRun }` (registry.mjs). */
export const generatedDriftGate = { run: ({ root }) => checkGeneratedDrift(root) };
export const publicExamplesGate = { run: ({ root }) => checkExamples(root) };
export const errorBrandsGate = { run: ({ root }) => checkErrorBrands(root) };
export const abortCleanupGate = { run: ({ root }) => checkAbortCleanup(root) };
export const untrustedSchemaGate = { run: ({ root }) => checkUntrustedSchemas(root) };
