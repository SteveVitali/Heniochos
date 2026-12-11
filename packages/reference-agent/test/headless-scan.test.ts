import "./no-network.js";
// T96c AC2 (REQ-DX-315; ADR-378): the headless client persists nothing. After a run of each kind, its
// client ended, the byte scan (`byte-scan.ts`) finds no canary of the task's text, the model's answer
// or the approval's preview on the case's paths or in the store's files:
// - **In process,** over T95a.1's composed world: a completed run; a run under the `ask` option, whose
//   approval's preview is captured, read to its own outcome past the client's deny; and a run through
//   the presentation gate, whose answer reaches stdout and nothing else.
// - **In a child,** T96b's form (`headless-child.mjs`, its denial by `--import`), with its working
//   directory the case's root and `TMPDIR`, `TMP` and `TEMP` a temporary root under it: a run signalled
//   once its model request is held, and a run whose stdout reader is closed before the first record.
//   Signals go to the child by its own pid; every process it started has exited by the case's end.
import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it, onTestFinished } from "vitest";
import { authority, type contracts } from "@heniochos/sdk";
import { type CliRecord, runHeadless } from "../src/index.js";
import { CLEAN, controlled, scanCase } from "./byte-scan.js";
import {
  ASKED,
  CAPABILITIES,
  CHECK,
  KEY,
  LIMITS,
  NAME,
  TARIFF,
  answer,
  composedWorld,
  recordsOf,
  sessionOf,
  verification,
} from "./composed-world.js";
import { instrumented, ioOf, stdin, writer } from "./headless-support.js";
import { PRESENTING, presented } from "./presenting.js";
import { CONFIG, steppedClock, world, writePolicy } from "./support.js";

/** The canaries: fixture strings only, none holding a character JSON escapes. */
const TASK = "T96C-SCAN-TASK-3f81";
const ANSWER = "T96C-SCAN-ANSWER-a26d";
const PREVIEW = "T96C-SCAN-PREVIEW-0c5e";
const PROMPT = `Summarise the fixture repository, ${TASK}`;
const REPLY = `${ANSWER}, the fixture holds one file`;
const conversation = (...more: string[]) => [
  "run",
  "--definition",
  "conversation",
  "--prompt-file",
  "-",
  "--format",
  "jsonl",
  ...more,
];

describe("no client persistence, in process (AC2)", () => {
  it("leaves no canary after a completed run", async () => {
    const clock = steppedClock();
    const cw = composedWorld("scan-completed", [answer(REPLY)], { clock });
    const e = await cw.start();
    const w = writer();
    const result = await runHeadless(e.engine, conversation(), stdin(PROMPT), ioOf(w, clock));
    expect([result.observed, result.exitCode]).toEqual(["completed", 0]);

    controlled([cw.workspace]);
    const report = scanCase(cw.world, [TASK, ANSWER], [cw.workspace]);
    expect(report).toMatchObject(CLEAN);
  });

  it("leaves no canary after a run whose approval's preview is captured, read past the deny to its outcome", async () => {
    const clock = steppedClock();
    const shell = { tool: "shell", id: "toolu_1", input: { argv: [ASKED, PREVIEW] } };
    const script = [answer("Calling the asked program", [shell]), answer(REPLY)];
    const cw = composedWorld("scan-ask", script, { check: true, ask: true, clock });
    const e = await cw.start();
    const h = instrumented(e.engine);
    const w = writer();
    const { config, task } = verification(cw.workspace);
    const { argv: _argv, ...command } = config;
    const io = ioOf(w, clock, { command, fields: task } as never);
    const argv = [
      "run",
      "--definition",
      "coding",
      "--test-arg",
      CHECK,
      "--prompt-file",
      "task.txt",
    ];
    const input = { open: () => stdin(PROMPT).stdin, stdin: stdin("").stdin };
    const result = await runHeadless(h.engine, [...argv, "--format", "jsonl"], input, io);
    expect([result.observed, result.exitCode]).toEqual(["completed", 0]);
    // The client denied the approval, and its preview, captured, holds the canary.
    const denied = h.calls.filter((c) => c.method === "approvals/answer");
    expect(denied.map((c) => (c.params as { answer: string }).answer)).toEqual(["deny"]);
    const run = { scope: e.engine.scope, run: result.runId } as unknown as contracts.RunRef;
    const asked = (await recordsOf(e, run)).find((r) => r.kind === "authority.approval.requested");
    const ref = (asked?.payload as { preview?: unknown } | undefined)?.preview;
    const read = await sessionOf(e).content.read({ ref, present: true } as never);
    const data = read.kind === "result" ? (read.value as { data?: string }).data : undefined;
    expect(Buffer.from(data ?? "", "base64").toString()).toContain(PREVIEW);

    controlled([cw.workspace]);
    const report = scanCase(cw.world, [TASK, ANSWER, PREVIEW], [cw.workspace]);
    expect(report).toMatchObject(CLEAN);
  });

  it("leaves no canary after a run through the presentation gate, its answer on stdout only", async () => {
    const clock = steppedClock();
    const reply = presented(REPLY);
    const cw = composedWorld("scan-gated", [reply.reply], { clock, output: PRESENTING });
    const e = await cw.start();
    const w = writer();
    const argv = conversation("--content", "plaintext");
    const result = await runHeadless(e.engine, argv, stdin(PROMPT), ioOf(w, clock));
    expect([result.observed, result.outputComplete, result.exitCode]).toEqual([
      "completed",
      true,
      0,
    ]);
    const shown = w.records().flatMap((r) => (r.kind === "content" ? [r.chunk] : []));
    expect(shown.join("")).toBe(reply.stored);

    controlled([cw.workspace]);
    const report = scanCase(cw.world, [TASK, ANSWER], [cw.workspace]);
    expect(report).toMatchObject(CLEAN);
  });
});

const FIXTURES = fileURLToPath(new URL("fixtures/", import.meta.url));
const SIDECAR = "@heniochos/sdk/child/sidecar.mjs";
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

/**
 * T96b's headless child over a fresh world of its own, given `PROMPT` on stdin: its working directory
 * the world's root, and its temporary root `tmp` under it.
 */
function child(label: string) {
  const w = world(label);
  const workspace = join(w.root, "workspace");
  const tmp = join(w.root, "tmp");
  mkdirSync(workspace, { recursive: true });
  mkdirSync(tmp, { recursive: true });
  const secret = { name: NAME, destination: ["api.anthropic.com:443"], exposure: "header" };
  const grants = [{ kind: "secret.use", scope: secret, mode: "permit" }];
  writePolicy(w, "user", JSON.stringify({ schema: authority.POLICY_SCHEMA, grants, forbid: [] }));
  const data = join(w.root, "child.json");
  const config = { ...CONFIG, importedSecrets: [NAME] };
  const values = { limits: LIMITS, tariff: TARIFF, capabilities: CAPABILITIES };
  writeFileSync(data, JSON.stringify({ config, workspace, ...values }));
  const env = {
    PATH: [dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
    HOME: w.home,
    XDG_CONFIG_HOME: join(w.home, "config"),
    XDG_CACHE_HOME: join(w.home, "cache"),
    XDG_DATA_HOME: join(w.home, "data"),
    XDG_STATE_HOME: join(w.home, "state"),
    TMPDIR: tmp,
    TMP: tmp,
    TEMP: tmp,
    [NAME]: KEY,
  };
  const denial = pathToFileURL(join(FIXTURES, "headless-denial.mjs")).href;
  const node = ["--disable-warning=ExperimentalWarning", "--import", denial];
  const p: ChildProcessWithoutNullStreams = spawn(
    process.execPath,
    [...node, join(FIXTURES, "headless-child.mjs"), data],
    { cwd: w.root, env, stdio: "pipe" },
  );
  onTestFinished(() => void (p.exitCode === null && p.signalCode === null && p.kill("SIGKILL")));
  let out = "";
  let err = "";
  p.stdout.on("data", (b: Buffer) => (out += b.toString()));
  p.stderr.on("data", (b: Buffer) => (err += b.toString()));
  p.stdin.end(PROMPT);
  const exited = new Promise<number | null>((resolve) => p.on("exit", (code) => resolve(code)));
  // The run started and is held at its model request.
  const started = new Promise<void>((resolve) => {
    const check = () => out.includes('"kind":"model.call.requested"') && resolve();
    p.stdout.on("data", check);
  });
  /** The denial's record, from the child's last stderr line. */
  const denied = () => {
    const line = err.split("\n").find((l) => l.startsWith("denial: "));
    return JSON.parse(line?.slice("denial: ".length) ?? "null") as Denial | null;
  };
  const records = () =>
    out
      .split("\n")
      .filter((l) => l !== "")
      .map((l) => JSON.parse(l) as CliRecord);
  return { w, workspace, tmp, p, exited, started, denied, records, err: () => err };
}
/** The child's denial: no network attempt, only the sidecar's fork started, and it has exited. */
function contained(denial: Denial | null) {
  expect(denial?.attempts).toEqual([]);
  expect(denial?.processes.map((p) => [p.api, p.helper])).toEqual([["fork", SIDECAR]]);
  const left = (denial?.processes ?? []).flatMap((p) =>
    p.pid !== null && alive(p.pid) ? [p.pid] : [],
  );
  for (const pid of left) {
    process.kill(pid, "SIGKILL");
  }
  expect(left, "a process the child started is left alive").toEqual([]);
}

describe("no client persistence, in a child (AC2)", () => {
  it("leaves no canary after a signalled run, on its working and temporary paths", async () => {
    const c = child("scan-signal");
    await c.started;
    process.kill(c.p.pid as number, "SIGTERM");
    expect(await c.exited).toBe(143);
    expect(c.records().at(-1)).toMatchObject({ kind: "result", exitCode: 143 });
    contained(c.denied());

    controlled([c.workspace, c.tmp]);
    const report = scanCase(c.w, [TASK], [c.workspace, c.tmp]);
    expect(report).toMatchObject(CLEAN);
  }, 120_000);

  it("leaves no canary after a run whose stdout reader closed, on its working and temporary paths", async () => {
    const c = child("scan-pipe");
    c.p.stdout.destroy();
    expect(await c.exited).toBe(141);
    expect(c.err()).toContain("heniochos-cli: stdout/detached\n");
    contained(c.denied());

    controlled([c.workspace, c.tmp]);
    const report = scanCase(c.w, [TASK], [c.workspace, c.tmp]);
    expect(report).toMatchObject(CLEAN);
  }, 120_000);
});
