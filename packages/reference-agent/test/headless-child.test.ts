import "./no-network.js";
// T96b AC3 (REQ-DX-320; ADR-377): the headless entry in a real process. Each case starts a child that
// runs the package's built entry (`fixtures/headless-child.mjs`) over pipes the case owns, with the
// case's network denial loaded by `--import` first, in a fresh environment: `HOME` and the XDG roots
// under the case's own root, `kek-file` custody, a fake credential. Its model transport holds every
// request until aborted, and its backend is the fixture's, so no provider is called and no sandbox
// process starts. Signals go to the child by its own pid once its stdout shows the run started; the
// child is killed in the case's cleanup, and every process it started has exited by the case's end.
import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, onTestFinished } from "vitest";
import { authority } from "@heniochos/sdk";
import type { CliRecord } from "../src/index.js";
import { CAPABILITIES, KEY, LIMITS, NAME, TARIFF } from "./composed-world.js";
import { CONFIG, world, writePolicy } from "./support.js";

const FIXTURES = fileURLToPath(new URL("fixtures/", import.meta.url));
const NODE = ["--disable-warning=ExperimentalWarning", "--import", "./headless-denial.mjs"];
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
/** Settles once `stream`'s text so far holds `text`. */
const shows = (stream: NodeJS.ReadableStream, text: () => string, wanted: string) =>
  new Promise<void>((resolve) => {
    const check = () => text().includes(wanted) && resolve();
    stream.on("data", check);
    check();
  });

/** The headless child over a fresh world of its own, given `PROMPT` on stdin. */
function child(label: string) {
  const w = world(label);
  const workspace = join(w.root, "workspace");
  mkdirSync(workspace, { recursive: true });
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
    [NAME]: KEY,
  };
  const p: ChildProcessWithoutNullStreams = spawn(
    process.execPath,
    [...NODE, "./headless-child.mjs", data],
    { cwd: FIXTURES, env, stdio: "pipe" },
  );
  onTestFinished(() => void (p.exitCode === null && p.signalCode === null && p.kill("SIGKILL")));
  let out = "";
  let err = "";
  p.stdout.on("data", (b: Buffer) => (out += b.toString()));
  p.stderr.on("data", (b: Buffer) => (err += b.toString()));
  p.stdin.end("Summarise the fixture repository, T96B-CHILD-PROMPT");
  const exited = new Promise<number | null>((resolve) => p.on("exit", (code) => resolve(code)));
  // The run started and is held at its model request.
  const started = shows(p.stdout, () => out, '"kind":"model.call.requested"');
  /** The denial's record, from the child's last stderr line. */
  const denial = () => {
    const line = err.split("\n").find((l) => l.startsWith("denial: "));
    return JSON.parse(line?.slice("denial: ".length) ?? "null") as Denial | null;
  };
  const records = () =>
    out
      .split("\n")
      .filter((l) => l !== "")
      .map((l) => JSON.parse(l) as CliRecord);
  return { p, exited, started, denial, records, err: () => err };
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

describe("the headless entry in a real process (AC3)", () => {
  it.each([
    ["SIGINT", 130],
    ["SIGTERM", 143],
  ] as const)(
    "exits %s's code once its own pid is sent it, the run cancelled",
    async (signal, code) => {
      const c = child(`child-${signal}`);
      await c.started;
      process.kill(c.p.pid as number, signal);
      expect(await c.exited).toBe(code);

      const result = c.records().at(-1);
      expect(result).toMatchObject({ kind: "result", observed: "cancelled", exitCode: code });
      contained(c.denial());
    },
    120_000,
  );

  it("exits 141 with its stdout reader closed, naming the detach on stderr", async () => {
    const c = child("child-pipe");
    c.p.stdout.destroy();
    expect(await c.exited).toBe(141);

    expect(c.err()).toContain("heniochos-cli: stdout/detached\n");
    contained(c.denial());
  }, 120_000);
});
