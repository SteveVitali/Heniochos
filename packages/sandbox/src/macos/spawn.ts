/**
 * The backend's one process-starting module (REQ-POS-613, REQ-SEC-100, -102; ADR-215). It starts two
 * programs, each by its fixed absolute path and never through a shell or a `PATH` lookup:
 * - `/usr/bin/sandbox-exec`, for every command a placement runs and for the probe's no-op. The
 *   command's own argv follows `--`, under the generated profile, with exactly the built environment,
 *   in a new process group whose id the fence registry records before the command is reported started.
 * - `/bin/ps`, for the fence's read of the process table (pid, parent, group and start time); it runs
 *   no agent command and takes no argument from one.
 * When the leader exits, the rest of its group is killed and the output pipes close within
 * `DRAIN_MS`, so neither a group member nor an escaped descendant holds a command open. A static check (`test/macos/static.test.ts`) holds that no other module imports `node:child_process` and that
 * no other program is started.
 * A one-shot command (`runSandboxed`) and a long-lived one (`startSandboxed`, T82a; ADR-272) start at
 * the same call site, `launch`; only a long-lived command's standard input is a pipe, and its output
 * streams to its reader as it is written, never more than `INTERACTIVE_BUFFER` bytes ahead of it.
 */
import { execFile, spawn } from "node:child_process";
import type { Readable } from "node:stream";

export const SANDBOX_EXEC = "/usr/bin/sandbox-exec";
export const PROCESS_TABLE = "/bin/ps";
/** The most output kept per stream; the rest is dropped and the stream marked truncated by its length. */
export const OUTPUT_LIMIT = 8 * 1024 * 1024;
/** How long the output pipes may stay open after the command's leader exits. */
export const DRAIN_MS = 1_000;
/** The most output a long-lived command's stream holds ahead of its reader; past it the pipe pauses, so the command blocks on its own write. */
export const INTERACTIVE_BUFFER = 1024 * 1024;

export interface SandboxedRun {
  readonly profile: string;
  readonly argv: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  readonly cwd: string;
  readonly timeoutMs: number;
  readonly signal?: AbortSignal | undefined;
  /** Called once the process group exists, with its id; the command is not reported started before it returns. */
  readonly started: (pgid: number) => void;
}
export type SandboxedExit =
  | { readonly kind: "code"; readonly code: number }
  | { readonly kind: "signal"; readonly signal: string }
  | { readonly kind: "killed"; readonly by: "stop" | "timeout" };
export type SandboxedOutcome =
  | {
      readonly kind: "ran";
      readonly exit: SandboxedExit;
      readonly stdout: Uint8Array;
      readonly stderr: Uint8Array;
      readonly ms: number;
    }
  | { readonly kind: "failed"; readonly reason: string };

/** Signals a process group the backend started; a group already gone is not an error. */
export function signalGroup(pgid: number, signal: NodeJS.Signals | 0): boolean {
  try {
    process.kill(-pgid, signal);
    return true;
  } catch {
    return false;
  }
}

/** How a supervised command ended: its exit and running time, or the start's failure. */
export type SandboxedEnd =
  | { readonly kind: "ended"; readonly exit: SandboxedExit; readonly ms: number }
  | { readonly kind: "failed"; readonly reason: string };

/** The one start site: `sandbox-exec` by its fixed path, the argv after `--`, no shell, in a new process group. */
function launch(run: SandboxedRun, input: "ignore" | "pipe") {
  return spawn(SANDBOX_EXEC, ["-p", run.profile, "--", ...run.argv], {
    cwd: run.cwd,
    env: { ...run.env },
    detached: true,
    shell: false,
    stdio: [input, "pipe", "pipe"],
  });
}

/**
 * Supervises a started command: its group is recorded once it exists, killed at the time bound or an
 * abort, and killed again when the leader exits, after which the pipes close within `DRAIN_MS`.
 */
function supervise(child: ReturnType<typeof launch>, run: SandboxedRun) {
  const t0 = performance.now();
  let by: "stop" | "timeout" | null = null;
  let pgid = 0;
  const kill = (why: "stop" | "timeout") => {
    by ??= why;
    if (pgid) {
      signalGroup(pgid, "SIGKILL");
    }
  };
  const timer = setTimeout(() => kill("timeout"), run.timeoutMs);
  const onAbort = () => kill("stop");
  const spawned = new Promise<void>((resolve) =>
    child.once("spawn", () => {
      pgid = child.pid ?? 0;
      run.started(pgid);
      if (run.signal?.aborted) {
        kill("stop");
      } else {
        run.signal?.addEventListener("abort", onAbort, { once: true });
      }
      resolve();
    }),
  );
  const ended = new Promise<SandboxedEnd>((resolve) => {
    child.once("error", (e) => {
      clearTimeout(timer);
      resolve({ kind: "failed", reason: (e as NodeJS.ErrnoException).code ?? "spawn_failed" });
    });
    // A descendant outside the group may hold the output pipes open: once the leader has exited and its
    // group is killed, the pipes are drained for at most DRAIN_MS, then closed.
    let drain: ReturnType<typeof setTimeout> | undefined;
    child.once("exit", () => {
      if (pgid) {
        signalGroup(pgid, "SIGKILL");
      }
      child.stdin?.destroy();
      drain = setTimeout(() => (child.stdout?.destroy(), child.stderr?.destroy()), DRAIN_MS);
    });
    child.once("close", (code, signal) => {
      clearTimeout(timer);
      clearTimeout(drain);
      run.signal?.removeEventListener("abort", onAbort);
      const exit: SandboxedExit = by
        ? { kind: "killed", by }
        : code !== null
          ? { kind: "code", code }
          : { kind: "signal", signal: signal ?? "unknown" };
      resolve({ kind: "ended", exit, ms: Math.round(performance.now() - t0) });
    });
  });
  return { spawned, ended, kill };
}

/** Runs one argv under `sandbox-exec` with the rendered profile. When the leader exits, the rest of its group is killed, so no command outlives itself. */
export async function runSandboxed(run: SandboxedRun): Promise<SandboxedOutcome> {
  const child = launch(run, "ignore");
  const chunks: [Buffer[], Buffer[]] = [[], []];
  const sizes: [number, number] = [0, 0];
  const keep = (i: 0 | 1) => (b: Buffer) => {
    if (sizes[i] < OUTPUT_LIMIT) {
      chunks[i].push(b.subarray(0, OUTPUT_LIMIT - sizes[i]));
    }
    sizes[i] += b.length;
  };
  child.stdout?.on("data", keep(0));
  child.stderr?.on("data", keep(1));
  const end = await supervise(child, run).ended;
  return end.kind === "failed"
    ? end
    : {
        kind: "ran",
        exit: end.exit,
        stdout: Buffer.concat(chunks[0]),
        stderr: Buffer.concat(chunks[1]),
        ms: end.ms,
      };
}

/** A long-lived command under `sandbox-exec`: its standard input, its output as it arrives, its one end and its stop. */
export interface SandboxedSession {
  readonly kind: "started";
  /** Writes to standard input, in order; `false` once the command has exited or its input is closed. */
  write(bytes: Uint8Array): Promise<boolean>;
  readonly stdout: ReadableStream<Uint8Array>;
  readonly stderr: ReadableStream<Uint8Array>;
  readonly ended: Promise<SandboxedEnd>;
  /** Kills the whole group; `ended` then settles `killed` by `stop`. */
  kill(): void;
}

/** A pipe as a byte stream that holds at most `INTERACTIVE_BUFFER` bytes ahead of its reader (pull back-pressure). Once the pipe closes, what is queued stays readable. */
function pulled(source: Readable): ReadableStream<Uint8Array> {
  let done = false;
  return new ReadableStream<Uint8Array>(
    {
      start(controller) {
        const finish = () => {
          if (!done) {
            done = true;
            controller.close();
          }
        };
        source.on("data", (b: Buffer) => {
          if (!done) {
            controller.enqueue(new Uint8Array(b));
            if ((controller.desiredSize ?? 0) <= 0) {
              source.pause();
            }
          }
        });
        source.once("end", finish);
        source.once("close", finish);
        source.on("error", finish);
      },
      pull: () => void source.resume(),
      cancel: () => void source.destroy(),
    },
    new ByteLengthQueuingStrategy({ highWaterMark: INTERACTIVE_BUFFER }),
  );
}

/**
 * Starts one long-lived argv under `sandbox-exec` with the rendered profile and a standard-input pipe.
 * It answers once the process group exists and `started` has recorded it, or with the start's failure.
 * Its whole life is bounded by `timeoutMs`, and an abort, `kill` or the leader's exit kills its group.
 */
export async function startSandboxed(
  run: SandboxedRun,
): Promise<SandboxedSession | { readonly kind: "failed"; readonly reason: string }> {
  const child = launch(run, "pipe");
  const stdin = child.stdin;
  const stdout = child.stdout;
  const stderr = child.stderr;
  if (!stdin || !stdout || !stderr) {
    child.kill("SIGKILL");
    return { kind: "failed", reason: "pipes_unavailable" };
  }
  // A write after the exit is answered by `write`, never as an unhandled EPIPE.
  stdin.on("error", () => undefined);
  const streams = { stdout: pulled(stdout), stderr: pulled(stderr) };
  const s = supervise(child, run);
  const first = await Promise.race([s.spawned.then(() => null), s.ended]);
  if (first?.kind === "failed") {
    return first;
  }
  let open = true;
  void s.ended.then(() => (open = false));
  child.once("exit", () => (open = false));
  return {
    kind: "started",
    write: (bytes) =>
      new Promise((resolve) =>
        open && stdin.writable ? stdin.write(bytes, (e) => resolve(!e)) : resolve(false),
      ),
    ...streams,
    ended: s.ended,
    kill: () => s.kill("stop"),
  };
}

/** One row of the process table: process, parent and group ids, and the start time in epoch milliseconds (second precision). */
export interface ProcessRow {
  readonly pid: number;
  readonly ppid: number;
  readonly pgid: number;
  readonly started: number;
}
const ROW = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.+?)\s*$/u;

/** The host's process table, or null when it cannot be read. */
export function processTable(): Promise<readonly ProcessRow[] | null> {
  return new Promise((resolve) => {
    execFile(
      PROCESS_TABLE,
      ["-axo", "pid=,ppid=,pgid=,lstart="],
      { env: { LC_ALL: "C" }, maxBuffer: 16 * 1024 * 1024, timeout: 30_000 },
      (error, stdout) => {
        if (error) {
          return resolve(null);
        }
        const rows: ProcessRow[] = [];
        for (const line of stdout.split("\n")) {
          const m = ROW.exec(line);
          if (m) {
            rows.push({
              pid: Number(m[1]),
              ppid: Number(m[2]),
              pgid: Number(m[3]),
              started: Date.parse(m[4] as string),
            });
          }
        }
        resolve(rows);
      },
    );
  });
}
