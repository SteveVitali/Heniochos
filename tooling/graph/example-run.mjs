// R9's example runner (REQ-DX-150; SD-045, SD-047; ADR-049, ADR-100; closes D-T8-3). A landed example
// is compiled strictly against the built declarations of the first-party packages it imports, then
// run in a fresh process against testkit's bare loop over its standard fixture of seam fakes:
// - the example exports `adopt(seams)`, which receives the loop's seams and returns its attachment
//   (a wrapped model client, more tools or hooks; ADR-100);
// - the run passes when the loop completes with that attachment and no hook throws;
// - a compile error, a missing `adopt`, a throw or any other outcome fails; a build without the bare
//   loop is not-run, never a pass.
// First-party specifiers resolve to the workspace members' built entry points through a module hook,
// so the example runs on the same build LV-11 composed. The transpiled example lives in a temporary
// directory removed after the run. T19's kit runner (tooling/kits/standalone.mjs) runs each kit through
// the same child, whose prelude also records every module loaded (S2's module-load probe).
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { SCOPE, isInside } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";

const TESTKIT = `${SCOPE}/testkit`;
/** The compile: strict, NodeNext, type imports marked, and no ambient Node types (an example is portable). */
const OPTIONS = {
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
};

/** Each first-party entry point of the workspace at `root`: specifier → { types, js } (absolute paths). */
export function entryPoints(root) {
  const out = {};
  for (const m of listMembers(root)) {
    if (!m.name?.startsWith(`${SCOPE}/`)) {
      continue;
    }
    for (const [sub, target] of Object.entries(m.manifest.exports ?? {})) {
      if (target && typeof target === "object" && target.types && target.default) {
        out[sub === "." ? m.name : `${m.name}/${sub.slice(2)}`] = {
          types: join(m.dir, target.types),
          js: join(m.dir, target.default),
        };
      }
    }
  }
  return out;
}

/**
 * The entry points a run resolves: `workspace`'s built packages over `root`'s, except that a part
 * `root` declares itself keeps its own entry. Only testkit and contracts (their subpaths included)
 * always come from the workspace. A synthetic tree's stand-in part therefore wins over a real part of
 * the same name, and a tree with no packages runs on the workspace's.
 */
export function mergedEntries(root, workspace = root) {
  const own = entryPoints(root);
  if (workspace === root) {
    return own;
  }
  const out = { ...own, ...entryPoints(workspace) };
  const supplied = (specifier) =>
    [`${SCOPE}/contracts`, TESTKIT].some((p) => specifier === p || specifier.startsWith(`${p}/`));
  for (const [specifier, entry] of Object.entries(own)) {
    if (!supplied(specifier)) {
      out[specifier] = entry;
    }
  }
  return out;
}

// The child's prelude: map first-party specifiers to the build, record every module it loads, and
// print one report line behind the run's own marker, so nothing the code under test prints is read as
// the report. Its own failures are reported as a failed run, never as a pass.
const prelude = (urls, marker) => `
import { registerHooks } from "node:module";
const urls = ${JSON.stringify(urls)};
const loaded = [];
registerHooks({ resolve: (specifier, context, next) => (Object.hasOwn(urls, specifier) ? { url: urls[specifier], shortCircuit: true } : next(specifier, context)), load: (url, context, next) => (loaded.push(url), next(url, context)) });
const say = (r) => process.stdout.write("\\n" + ${JSON.stringify(marker)} + " " + JSON.stringify({ ...r, loaded }) + "\\n", () => process.exit(0));
`;

/** The cap on the child that runs an example or a census: T18's tooling default, not a spec number. */
export const CHILD_TIMEOUT_MS = 60_000;
/** The cap on a conformance kit's child (ADR-255, raised by ADR-267 on the operator's answer of 2026-11-26T03:13:15.210Z). */
export const KIT_CHILD_TIMEOUT_MS = 300_000;

/**
 * Transpiles `main` and every source file of `program` inside its directory into a fresh temporary
 * directory, then runs `body` (module code that calls `say(report)`, with `main`'s URL as `MAIN`) in a
 * fresh process after the prelude, killed after `timeout` ms. Returns the report with the modules the
 * child loaded, or null when none was printed (the child exited, crashed or hung). The directory is
 * removed before it returns. When no report is printed, `onCrash` (if given) receives the child's
 * cause: the spawn error's code (`ETIMEDOUT` at the cap), its signal, its exit status, its elapsed
 * milliseconds and the cap, and never its output (ADR-266).
 */
export function runInChild({ program, main, urls, body, timeout = CHILD_TIMEOUT_MS, onCrash }) {
  const base = dirname(main);
  const out = mkdtempSync(join(tmpdir(), "heniochos-child-"));
  try {
    for (const sf of program.getSourceFiles()) {
      if (sf.isDeclarationFile || !isInside(base, sf.fileName)) {
        continue;
      }
      const dest = join(out, relative(base, sf.fileName)).replace(/\.ts$/, ".js");
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(
        dest,
        ts.transpileModule(sf.text, {
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2024,
            verbatimModuleSyntax: true,
          },
        }).outputText,
      );
    }
    writeFileSync(join(out, "package.json"), '{ "type": "module" }\n');
    const marker = `child-report-${randomUUID()}`;
    const url = pathToFileURL(join(out, relative(base, main)).replace(/\.ts$/, ".js")).href;
    const started = performance.now();
    const r = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `${prelude(urls, marker)}\nconst MAIN = ${JSON.stringify(url)};\n${body}`,
      ],
      { cwd: out, encoding: "utf8", timeout, maxBuffer: 64 * 1024 * 1024 },
    );
    let report = null;
    try {
      report = JSON.parse(
        (r.stdout ?? "")
          .split("\n")
          .find((l) => l.startsWith(`${marker} `))
          ?.slice(marker.length + 1) ?? "null",
      );
    } catch {
      // A malformed report line is no report: the cause below says how the child ended.
      report = null;
    }
    if (report === null) {
      onCrash?.({
        code: r.error?.code ?? null,
        signal: r.signal ?? null,
        status: r.status ?? null,
        ms: Math.round(performance.now() - started),
        cap: timeout,
      });
    }
    return report;
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

/** The module URL of each first-party entry point, for the child's resolve hook. */
export const entryUrls = (entries) =>
  Object.fromEntries(Object.entries(entries).map(([s, e]) => [s, pathToFileURL(e.js).href]));

const EXAMPLE_BODY = `
try {
  const { createBareLoop, createLoopFixture } = await import(urls[${JSON.stringify(TESTKIT)}]);
  const mod = await import(MAIN);
  if (typeof mod.adopt !== "function") say({ status: "fail", reason: "example-adopt-missing" });
  else {
    const f = createLoopFixture();
    const attachment = (await mod.adopt(f.seams)) ?? {};
    const result = await createBareLoop(f.config, { ...f.seams, ...f.deps, ...attachment }).run(f.task, { maxSteps: 4 });
    say(result.outcome === "completed" ? { status: "pass" } : { status: "fail", reason: "example-run-not-completed" });
  }
} catch { say({ status: "fail", reason: "example-run-threw" }); }
`;

/** A crashed child's cause as one line, for a check's details message (ADR-266, ADR-268): never its output. */
export const causeText = (c) =>
  `code ${c.code ?? "none"}, signal ${c.signal ?? "none"}, status ${c.status ?? "none"}, ${c.ms} ms of a ${c.cap} ms cap`;

/**
 * Compiles and runs the example at `file` (relative to `root`) against the bare loop. `workspace` is
 * the tree whose built packages it imports (default `root`), apart from a part `root` declares itself. Returns R9's per-part result, and with
 * `record` the modules the run loaded (`loaded`), for the standalone-set check. `cap` is the child's
 * cap (default `CHILD_TIMEOUT_MS`; a test injects a short one), and a crashed run carries its `cause`
 * (ADR-268).
 */
export function runExampleOnBareLoop({
  root,
  file,
  workspace = root,
  record = false,
  cap = CHILD_TIMEOUT_MS,
}) {
  const entries = mergedEntries(root, workspace);
  if (!entries[TESTKIT] || !existsSync(entries[TESTKIT].js)) {
    return { status: "not-run", reason: "bare-loop-not-built" };
  }
  const main = join(root, file);
  const program = ts.createProgram([main], {
    ...OPTIONS,
    paths: Object.fromEntries(Object.entries(entries).map(([s, e]) => [s, [e.types]])),
  });
  if (ts.getPreEmitDiagnostics(program).length) {
    return { status: "fail", reason: "example-compile-failed" };
  }
  let cause = null;
  const result = runInChild({
    program,
    main,
    urls: entryUrls(entries),
    body: EXAMPLE_BODY,
    timeout: cap,
    onCrash: (c) => {
      cause = c;
    },
  });
  if (result?.status !== "pass" && result?.status !== "fail") {
    return {
      status: "fail",
      reason: "example-run-crashed",
      ...(cause ? { cause } : {}),
      ...(record ? { loaded: result?.loaded ?? [] } : {}),
    };
  }
  const { loaded, ...verdict } = result;
  return record ? { ...verdict, loaded } : verdict;
}
