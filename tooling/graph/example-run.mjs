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
import { spawn, spawnSync } from "node:child_process";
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

/** The cap on the child that runs an example: T18's tooling default, not a spec number. */
export const CHILD_TIMEOUT_MS = 60_000;
/** The cap on a composition census's child (ADR-327, on the operator's answer of 2026-12-02T20:20:28.301Z). */
export const CENSUS_CHILD_TIMEOUT_MS = 180_000;
/** The cap on a conformance kit's child (ADR-255, raised by ADR-267 on the operator's answer of 2026-11-26T03:13:15.210Z). */
export const KIT_CHILD_TIMEOUT_MS = 300_000;

/**
 * Transpiles `main` and every source file of `program` inside its directory into a fresh temporary
 * directory: `{ dir, url }`, with `url` the module URL of `main` there. The caller removes `dir`.
 */
export function transpileInto(program, main) {
  const base = dirname(main);
  const dir = mkdtempSync(join(tmpdir(), "heniochos-child-"));
  try {
    for (const sf of program.getSourceFiles()) {
      if (sf.isDeclarationFile || !isInside(base, sf.fileName)) {
        continue;
      }
      const dest = join(dir, relative(base, sf.fileName)).replace(/\.ts$/, ".js");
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
    writeFileSync(join(dir, "package.json"), '{ "type": "module" }\n');
  } catch (e) {
    rmSync(dir, { recursive: true, force: true });
    throw e;
  }
  return { dir, url: pathToFileURL(join(dir, relative(base, main)).replace(/\.ts$/, ".js")).href };
}

/** The child's arguments: the prelude, `MAIN` and `body`, behind a fresh report marker. */
function childArgs(urls, url, body) {
  const marker = `child-report-${randomUUID()}`;
  const code = `${prelude(urls, marker)}\nconst MAIN = ${JSON.stringify(url)};\n${body}`;
  return { marker, args: ["--input-type=module", "-e", code] };
}

/** The report line behind `marker` in `stdout`, or null: a malformed line is no report. */
function reportOf(stdout, marker) {
  try {
    return JSON.parse(
      (stdout ?? "")
        .split("\n")
        .find((l) => l.startsWith(`${marker} `))
        ?.slice(marker.length + 1) ?? "null",
    );
  } catch {
    // The cause the caller records says how the child ended.
    return null;
  }
}

/** The most a child may print before it is ended, as spawnSync's `maxBuffer` (64 MiB). */
const MAX_OUTPUT = 64 * 1024 * 1024;

/**
 * Transpiles `main` and every source file of `program` inside its directory into a fresh temporary
 * directory, then runs `body` (module code that calls `say(report)`, with `main`'s URL as `MAIN`) in a
 * fresh process after the prelude, killed after `timeout` ms. Returns the report with the modules the
 * child loaded, or null when none was printed (the child exited, crashed or hung). The directory is
 * removed before it returns. When no report is printed, `onCrash` (if given) receives the child's
 * cause: the spawn error's code (`ETIMEDOUT` at the cap), its signal, its exit status, its elapsed
 * milliseconds and the cap, and never its output (ADR-266). `env`, when given, is the child's whole
 * environment (ADR-385: a witness case builds it); with none, the child inherits Node's own.
 */
export function runInChild({
  program,
  main,
  urls,
  body,
  timeout = CHILD_TIMEOUT_MS,
  onCrash,
  env,
}) {
  const { dir, url } = transpileInto(program, main);
  try {
    const { marker, args } = childArgs(urls, url, body);
    const started = performance.now();
    const r = spawnSync(process.execPath, args, {
      cwd: dir,
      encoding: "utf8",
      timeout,
      maxBuffer: MAX_OUTPUT,
      ...(env ? { env } : {}),
    });
    const report = reportOf(r.stdout, marker);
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
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Starts `body` after the prelude in a fresh process over `dir`, a directory `transpileInto` made,
 * with `url` as `MAIN`, ended after `timeout` ms (ADR-273: a kit's concurrent children). Returns
 * `{ done, stop }`. `done` resolves to the report, or to null when none was printed, with `onCrash`
 * given the cause as `runInChild` gives it (`ETIMEDOUT` at the timeout, `ENOBUFS` past 64 MiB of
 * output). `stop()` ends the child; a child so ended is not reported as crashed.
 */
export function startChild({ dir, url, urls, body, timeout, onCrash }) {
  const { marker, args } = childArgs(urls, url, body);
  const started = performance.now();
  const child = spawn(process.execPath, args, { cwd: dir, stdio: ["ignore", "pipe", "ignore"] });
  let out = "";
  let code = null;
  let isStopped = false;
  const end = (why) => {
    code ??= why;
    child.kill("SIGTERM");
  };
  const timer = setTimeout(() => end("ETIMEDOUT"), timeout);
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    out += chunk;
    if (out.length > MAX_OUTPUT) {
      end("ENOBUFS");
    }
  });
  let isSettled = false;
  const done = new Promise((resolve) => {
    const finish = (status, signal) => {
      if (isSettled) {
        return;
      }
      isSettled = true;
      clearTimeout(timer);
      const report = reportOf(out, marker);
      if (report === null && !isStopped) {
        const ms = Math.round(performance.now() - started);
        onCrash?.({ code, signal: signal ?? null, status: status ?? null, ms, cap: timeout });
      }
      resolve(report);
    };
    child.on("error", (e) => {
      code ??= e.code ?? "ERR_CHILD";
      if (child.pid === undefined) {
        finish(null, null);
      }
    });
    child.on("close", finish);
  });
  return {
    done,
    stop: () => {
      isStopped = true;
      child.kill("SIGTERM");
    },
  };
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
