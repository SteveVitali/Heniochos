import "./no-network.js";
// T100e AC2 (D-T96b-3; ADR-399): the shipped headless entry in a real process. Each case starts a child
// that runs the package's built binding, `runHeadlessProcess` (`fixtures/headless-bin-child.mjs`), or
// the packed `bin` itself, over pipes the case owns, with the case's network denial loaded by `--import`
// first, in a fresh environment (`HOME` and the XDG roots under the case's root, `kek-file` custody, a
// fake credential). Its model transport holds every request until aborted and its backend is the
// fixture's, so no provider is called and no sandbox process starts. A signal goes to the child by its
// own pid once its stdout shows the run started; the child is killed in the case's cleanup, and every
// process it started has exited by the case's end.
// - **The start.** A configuration that names no production `identity` or `run` binding is refused
//   `config_invalid` at its path before any engine starts, exit 2, and the `bin` refuses so today
//   (worker ruling 1 for T100e, point 2).
// - **The `bin`** only calls the binding: a static case reads its text and fails any other call.
// - **A configured installation** (FIX.11a AC4; ADR-404): with the case's
//   `trust/reference-agent.json` under its `HOME`, the packed `bin` starts the engine and refuses a
//   request naming an unknown definition before any model call, starting only the sidecar; a module
//   loaded after the denial writes its record as one `denial:` line on stderr at exit. The document
//   that also states the run's four optional controls (FIX.24; ADR-461) starts it as well.
// - **The mutants** (run by name, restored byte-exact, the package rebuilt): the binding installs no
//   trigger, leaves the broken pipe unreported, or ignores the wait; each fails its case.
import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { authority, deployment } from "@heniochos/sdk";
import ts from "typescript";
import { describe, expect, it, onTestFinished } from "vitest";
import type { CliRecord } from "../src/index.js";
import { CAPABILITIES, KEY, LIMITS, NAME, TARIFF } from "./composed-world.js";
import { PRICES } from "./legs/lv01-fixture-support.js";
import { CONFIG, world, writePolicy } from "./support.js";

const FIXTURES = fileURLToPath(new URL("fixtures/", import.meta.url));
const BIN = fileURLToPath(new URL("../bin/heniochos-cli.mjs", import.meta.url));
const NODE = ["--disable-warning=ExperimentalWarning", "--import", "./headless-denial.mjs"];
const SIDECAR = "@heniochos/sdk/child/sidecar.mjs";
const RUN = ["run", "--definition", "conversation", "--prompt-file", "-", "--format", "jsonl"];
const UNKNOWN = [
  "run",
  "--definition",
  "fix11a-unknown",
  "--prompt-file",
  "-",
  "--format",
  "jsonl",
];
/** Writes the denial's record as one `denial:` line on stderr when the process exits. */
const AT_EXIT = [
  'import { writeSync } from "node:fs";',
  'const record = () => JSON.stringify(globalThis[Symbol.for("heniochos.t96b.denial")] ?? null);',
  'process.on("exit", () => writeSync(2, `denial: ${record()}\\n`));',
].join("\n");
type Denial = {
  readonly attempts: readonly unknown[];
  readonly processes: readonly { api: string; helper: string | null; pid: number | null }[];
};

/** True while the process `pid` exists. */
function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
/** Settles once `stream`'s text so far holds `text`. */
const shows = (stream: NodeJS.ReadableStream, text: () => string, wanted: string) =>
  new Promise<void>((resolve) => {
    const check = () => text().includes(wanted) && resolve();
    stream.on("data", check);
    check();
  });

/** The entry's child over a fresh world: the binding's fixture, or with `o.bin` the `bin` itself. */
function child(
  label: string,
  words: readonly string[],
  o: { omit?: string[]; bin?: true; configured?: object } = {},
) {
  const w = world(label);
  const workspace = join(w.root, "workspace");
  mkdirSync(workspace, { recursive: true });
  const layout = deployment.defaultLayout(w.host.facts());
  if (!layout.ok) {
    throw new Error(layout.error.code);
  }
  const trust = layout.value.trust;
  const atExit = join(w.root, "at-exit.mjs");
  if (o.configured) {
    const runs = { limits: LIMITS, workspace, admission: { mode: "interactive", channel: true } };
    const more = { capabilities: [CAPABILITIES], tariff: TARIFF };
    const document = {
      ...CONFIG,
      operator: { designation: "op-fix11a" },
      runs: { ...runs, ...more, ...o.configured },
    };
    mkdirSync(trust, { recursive: true, mode: 0o700 });
    writeFileSync(join(trust, "reference-agent.json"), JSON.stringify(document), { mode: 0o600 });
    writeFileSync(atExit, AT_EXIT);
  }
  const secret = { name: NAME, destination: ["api.anthropic.com:443"], exposure: "header" };
  const grants = [{ kind: "secret.use", scope: secret, mode: "permit" }];
  writePolicy(w, "user", JSON.stringify({ schema: authority.POLICY_SCHEMA, grants, forbid: [] }));
  const data = join(w.root, "child.json");
  const config = { ...CONFIG, importedSecrets: [NAME] };
  const values = { limits: LIMITS, tariff: TARIFF, capabilities: CAPABILITIES, omit: o.omit ?? [] };
  writeFileSync(data, JSON.stringify({ config, workspace, ...values }));
  const env = {
    PATH: [dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
    HOME: w.home,
    XDG_CONFIG_HOME: join(w.home, "config"),
    XDG_CACHE_HOME: join(w.home, "cache"),
    XDG_DATA_HOME: join(w.home, "data"),
    XDG_STATE_HOME: join(w.home, "state"),
    [NAME]: KEY,
  };
  const script = o.bin ? [BIN] : ["./headless-bin-child.mjs", data];
  const p: ChildProcessWithoutNullStreams = spawn(
    process.execPath,
    [
      ...NODE,
      ...(o.configured ? ["--import", pathToFileURL(atExit).href] : []),
      ...script,
      ...words,
    ],
    // Bounded, as `packed.test.ts`'s first run is: a child alive at the bound is killed and fails its case.
    { cwd: FIXTURES, env, stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" },
  );
  onTestFinished(() => void (p.exitCode === null && p.signalCode === null && p.kill("SIGKILL")));
  let out = "";
  let err = "";
  p.stdout.on("data", (b: Buffer) => (out += b.toString()));
  p.stderr.on("data", (b: Buffer) => (err += b.toString()));
  p.stdin.end("Summarise the fixture repository, T100E-BIN-PROMPT");
  const exited = new Promise<number | null>((resolve) => p.on("exit", (code) => resolve(code)));
  const started = shows(p.stdout, () => out, '"kind":"model.call.requested"');
  /** The denial's record, from the child's `denial:` line on stderr. */
  const denial = () => {
    const line = err.split("\n").find((l) => l.startsWith("denial: "));
    return JSON.parse(line?.slice("denial: ".length) ?? "null") as Denial | null;
  };
  const records = () =>
    out
      .split("\n")
      .filter((l) => l !== "")
      .map((l) => JSON.parse(l) as CliRecord);
  return { p, exited, started, denial, records, err: () => err, trust };
}
/** The child's denial: no network attempt, only `forks` (the sidecar's) started, each exited. */
function contained(denial: Denial | null, forks: readonly string[] = [SIDECAR]) {
  expect(denial?.attempts).toEqual([]);
  expect(denial?.processes.map((p) => [p.api, p.helper])).toEqual(forks.map((f) => ["fork", f]));
  const left = (denial?.processes ?? []).flatMap((p) =>
    p.pid !== null && alive(p.pid) ? [p.pid] : [],
  );
  for (const pid of left) {
    process.kill(pid, "SIGKILL");
  }
  expect(left, "a process the child started is left alive").toEqual([]);
}

/** Why the `bin`'s text `text` is not a binding of the entry alone, or `[]` when it is. */
export function binFindings(text: string): string[] {
  const file = ts.createSourceFile("bin.mjs", text, ts.ScriptTarget.Latest, true);
  const findings: string[] = [];
  const imports = file.statements.flatMap((s) =>
    ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier)
      ? [`${s.moduleSpecifier.text}:${s.importClause?.getText(file) ?? ""}`]
      : [],
  );
  const wanted = [
    "@heniochos/reference-agent:{ createReferenceEngine, runHeadlessProcess }",
    "@heniochos/sdk:{ createCompositionHost }",
  ];
  if (JSON.stringify(imports) !== JSON.stringify(wanted)) {
    findings.push(`imports ${JSON.stringify(imports)}`);
  }
  const calls: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
      calls.push(n.expression.getText(file));
    }
    ts.forEachChild(n, visit);
  };
  visit(file);
  if (JSON.stringify(calls) !== JSON.stringify(["runHeadlessProcess", "createCompositionHost"])) {
    findings.push(`calls ${JSON.stringify(calls)}`);
  }
  const bound =
    /runHeadlessProcess\(process, \{\s*start: createReferenceEngine,\s*host: createCompositionHost\(\),\s*configuration,\s*\}\)/u;
  if (!bound.test(text)) {
    findings.push("the binding is not handed createReferenceEngine and createCompositionHost()");
  }
  return findings;
}

describe("the shipped headless entry in a real process (T100e AC2)", () => {
  it.each([
    ["SIGINT", 130],
    ["SIGTERM", 143],
  ] as const)(
    "exits %s's code once its own pid is sent it, the run cancelled",
    async (signal, code) => {
      const c = child(`bin-${signal}`, RUN);
      await c.started;
      process.kill(c.p.pid as number, signal);
      expect(await c.exited).toBe(code);
      expect(c.records().at(-1)).toMatchObject({
        kind: "result",
        observed: "cancelled",
        exitCode: code,
      });
      contained(c.denial());
    },
    120_000,
  );

  it("exits 141 with its stdout reader closed, naming the detach on stderr", async () => {
    const c = child("bin-pipe", RUN);
    c.p.stdout.destroy();
    expect(await c.exited).toBe(141);
    expect(c.err()).toContain("heniochos-cli: stdout/detached\n");
    contained(c.denial());
  }, 120_000);

  it("exits 7 once --wait-ms expires, the run left running, never cancelled", async () => {
    const c = child("bin-wait", [...RUN, "--wait-ms", "200"]);
    expect(await c.exited).toBe(7);
    const result = c.records().at(-1);
    expect(result).toMatchObject({ kind: "result", exitCode: 7 });
    expect(result).not.toMatchObject({ observed: "cancelled" });
    contained(c.denial());
  }, 120_000);

  it.each([
    [["identity"], ["bindings", "identity"]],
    [["run"], ["bindings", "run"]],
  ])(
    "refuses a configuration with no production %j binding before any engine starts, exit 2",
    async (omit, path) => {
      const c = child(`bin-omit-${omit.join("")}`, RUN, { omit });
      expect(await c.exited).toBe(2);
      expect(c.err()).toContain("heniochos-cli: config_invalid\n");
      const records = c.records();
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        kind: "result",
        operation: { status: "invalid", refusal: { code: "config_invalid", path } },
        observed: "not_admitted",
        exitCode: 2,
      });
      contained(c.denial(), []);
    },
    60_000,
  );

  it("runs the packed bin, which refuses at start until the production bindings exist", async () => {
    const c = child("bin-shipped", RUN, { bin: true });
    expect(await c.exited).toBe(2);
    expect(c.err()).toBe("heniochos-cli: config_invalid\n");
    const records = c.records();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      kind: "result",
      operation: { status: "invalid", refusal: { path: ["bindings", "identity"] } },
      exitCode: 2,
    });
  }, 60_000);

  const controls = {
    reasoning: { mode: "off" },
    maxRequestBytes: 90_000,
    prices: PRICES,
    envelope: { budget: { cost_usd: { coefficient: "30", scale: 2 } } },
  };
  it.each([
    ["when configured and refuses an unknown definition (FIX.11a AC4)", {}],
    [
      "over a document that states the run's four controls, and refuses the same (FIX.24)",
      controls,
    ],
  ])(
    "starts the packed bin %s",
    async (_name, configured) => {
      const c = child("bin-configured", UNKNOWN, { bin: true, configured });
      expect(await c.exited).toBe(2);
      expect(c.err()).toMatch(/^heniochos-cli: not_found\ndenial: /u);
      expect(c.records().map((r) => r.kind)).toEqual(["hello", "result"]);
      expect(c.records().at(-1)).toMatchObject({
        kind: "result",
        operation: { status: "invalid", refusal: { code: "not_found", path: ["definition"] } },
        exitCode: 2,
      });
      contained(c.denial());
      expect(existsSync(join(c.trust, "installation.json"))).toBe(true);
    },
    60_000,
  );

  it("reads the bin: it only calls the binding, over createReferenceEngine and createCompositionHost()", () => {
    const text = readFileSync(BIN, "utf8");
    expect(text.startsWith("#!/usr/bin/env node\n")).toBe(true);
    expect(binFindings(text)).toEqual([]);
    // A bin that calls anything else fails.
    const others = [
      text.replace(
        "await runHeadlessProcess(process, {",
        'fetch("x");\nawait runHeadlessProcess(process, {',
      ),
      text
        .replace("runHeadlessProcess } from", "runHeadless, runHeadlessProcess } from")
        .replace("await runHeadlessProcess(process,", "await runHeadless(process,"),
      text.replace(
        "host: createCompositionHost(),",
        "host: createCompositionHost(),\n  extra: createReferenceEngine({}, {}),",
      ),
      text.replace("start: createReferenceEngine,", "start: () => createReferenceEngine({}, {}),"),
    ];
    for (const other of others) {
      expect(other).not.toBe(text);
      expect(binFindings(other)).not.toEqual([]);
    }
  });
});
