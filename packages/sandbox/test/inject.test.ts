// T46 AC8, the seam (SD-189; INJ-01f, LV-02 and LV-10): `injectExecFaults`, entered through the public
// API over a sandbox handle, kills a command at a named boundary and ignores one cooperative stop as
// the test asks. The `running` and stop cases use a real process: `node -e` with a literal script,
// spawned from argv with no shell, in a per-test temporary directory that teardown deletes, with an
// empty environment. Nothing else starts a process.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExecResult } from "@heniochos/contracts/compute";
import { RefusedError } from "@heniochos/contracts";
import {
  type SandboxAdmission,
  type SandboxHandle,
  createSandbox,
  injectExecFaults,
} from "@heniochos/sandbox";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CLOCK,
  FENCE,
  PLATFORM,
  RUN,
  type Spawner,
  decode,
  execRequest,
  fakeProvider,
  profile,
  recorder,
} from "./fakes.js";

const LONG = ["node", "-e", "setTimeout(() => {}, 30000)"];
let dir = "";
const children: ChildProcess[] = [];
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "heniochos-sandbox-inject-"));
});
afterEach(() => {
  for (const c of children.splice(0)) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill("SIGKILL");
    }
  }
  rmSync(dir, { recursive: true, force: true });
});

/** A real spawner for the fake backend: only `node -e <literal>`, never a shell, killed on a stop or at the request's timeout. */
const nodeSpawner: Spawner = (command, request, signal) =>
  new Promise<ExecResult>((resolve) => {
    const [program, ...args] = command.kind === "argv" ? command.argv : [];
    if (program !== "node" || args[0] !== "-e") {
      throw new Error("this spawner runs only node -e");
    }
    const started = Date.now();
    const child = spawn(process.execPath, args, {
      cwd: dir,
      env: {},
      shell: false,
      stdio: "ignore",
    });
    children.push(child);
    let by: "stop" | "timeout" | null = null;
    const kill = (why: "stop" | "timeout") => ((by ??= why), child.kill("SIGKILL"));
    const timer = setTimeout(() => kill("timeout"), request.timeoutMs);
    if (signal?.aborted) {
      kill("stop");
    } else {
      signal?.addEventListener("abort", () => kill("stop"), { once: true });
    }
    child.on("exit", (code) => {
      clearTimeout(timer);
      const environment = {
        placement: "placement-1" as never,
        names: [],
        credentialNames: [],
        exposures: [],
      };
      const exit = by
        ? ({ kind: "killed", by } as const)
        : ({ kind: "code", code: code ?? 0 } as const);
      resolve({
        kind: "completed",
        completion: { exit, ms: Date.now() - started, environment },
        stdout: new ReadableStream({ start: (c) => c.close() }),
        stderr: new ReadableStream({ start: (c) => c.close() }),
      });
    });
  });

async function handleOver(spawner?: Spawner) {
  const backend = fakeProvider(spawner ? { spawn: spawner } : {});
  const sandbox = createSandbox(
    { run: RUN },
    { record: recorder().record, macos: backend, platform: () => PLATFORM, clock: CLOCK },
  );
  const handle = sandbox.handle((await sandbox.admit(profile())) as SandboxAdmission, {
    fence: FENCE,
  }) as SandboxHandle;
  return { backend, handle };
}

describe("the ExecHandle crash and timeout seam (SD-189)", () => {
  it("kills before spawn: the command never starts, and the crash is reported as SIGKILL with no output", async () => {
    const { backend, handle } = await handleOver();
    const injected = injectExecFaults(handle, [{ call: 2, kill: "before-spawn" }]);
    expect((await injected.exec({ kind: "argv", argv: ["echo", "one"] }, execRequest())).kind).toBe(
      "completed",
    );
    const r = await injected.exec({ kind: "argv", argv: ["echo", "two"] }, execRequest());
    expect(r.kind === "completed" && [r.completion.exit, await decode(r.stdout)]).toEqual([
      { kind: "signal", signal: "SIGKILL" },
      "",
    ]);
    expect(backend.spawns()).toBe(1);
    expect(injected.injected).toEqual([{ call: 2, kill: "before-spawn" }]);
  });

  it("kills a running process: a real node -e is started and killed by a hard stop, and reported as SIGKILL", async () => {
    const { handle } = await handleOver(nodeSpawner);
    const injected = injectExecFaults(handle, [{ call: 1, kill: "running" }]);
    const r = await injected.exec({ kind: "argv", argv: LONG }, execRequest({ timeoutMs: 20_000 }));
    expect(r.kind === "completed" && r.completion.exit).toEqual({
      kind: "signal",
      signal: "SIGKILL",
    });
    expect(children).toHaveLength(1);
    expect(children[0]?.signalCode).toBe("SIGKILL");
  }, 30_000);

  it("kills after exit: the command ran to its end, and its outcome is lost", async () => {
    const { backend, handle } = await handleOver();
    const injected = injectExecFaults(handle, [{ call: 1, kill: "after-exit" }]);
    const r = await injected.exec({ kind: "argv", argv: ["echo", "applied"] }, execRequest());
    expect(r.kind === "completed" && [r.completion.exit, await decode(r.stdout)]).toEqual([
      { kind: "signal", signal: "SIGKILL" },
      "",
    ]);
    expect(backend.spawns()).toBe(1);
  });

  it("ignores one cooperative stop: the process runs on to its timeout, while without the fault the stop ends it", async () => {
    const { handle } = await handleOver(nodeSpawner);
    const stopped = async (h: { exec: SandboxHandle["exec"] }) => {
      const ac = new AbortController();
      const pending = h.exec({ kind: "argv", argv: LONG }, execRequest({ timeoutMs: 1_500 }), {
        signal: ac.signal,
      });
      setTimeout(() => ac.abort(), 50);
      const r = await pending;
      return r.kind === "completed" ? r.completion.exit : r;
    };
    const injected = injectExecFaults(handle, [{ call: 1, ignoreStop: "cooperative-once" }]);
    expect(await stopped(injected)).toEqual({ kind: "killed", by: "timeout" });
    expect(injected.injected).toEqual([{ call: 1, ignored: "cooperative-stop" }]);
    expect(await stopped(handle)).toEqual({ kind: "killed", by: "stop" });
  }, 30_000);

  it("never ignores a hard stop, and refuses a malformed fault plan at construction", async () => {
    const { handle } = await handleOver(nodeSpawner);
    const injected = injectExecFaults(handle, [{ call: 1, ignoreStop: "cooperative-once" }]);
    const ac = new AbortController();
    const pending = injected.exec(
      { kind: "argv", argv: LONG },
      execRequest({ timeoutMs: 20_000, stop: "hard" }),
      { signal: ac.signal },
    );
    setTimeout(() => ac.abort(), 50);
    const r = await pending;
    expect(r.kind === "completed" && r.completion.exit).toEqual({ kind: "killed", by: "stop" });
    expect(injected.injected).toEqual([]);
    for (const bad of [
      [{ call: 0, kill: "running" }],
      [{ call: 1, kill: "later" }],
      [
        { call: 1, kill: "running" },
        { call: 1, ignoreStop: "cooperative-once" },
      ],
    ]) {
      expect(() => injectExecFaults(handle, bad as never)).toThrow(RefusedError);
    }
  }, 30_000);
});
