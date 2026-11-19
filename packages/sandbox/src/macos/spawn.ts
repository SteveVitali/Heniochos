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
 */
import { execFile, spawn } from "node:child_process";

export const SANDBOX_EXEC = "/usr/bin/sandbox-exec";
export const PROCESS_TABLE = "/bin/ps";
/** The most output kept per stream; the rest is dropped and the stream marked truncated by its length. */
export const OUTPUT_LIMIT = 8 * 1024 * 1024;
/** How long the output pipes may stay open after the command's leader exits. */
export const DRAIN_MS = 1_000;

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

/** Runs one argv under `sandbox-exec` with the rendered profile. When the leader exits, the rest of its group is killed, so no command outlives itself. */
export function runSandboxed(run: SandboxedRun): Promise<SandboxedOutcome> {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const child = spawn(SANDBOX_EXEC, ["-p", run.profile, "--", ...run.argv], {
      cwd: run.cwd,
      env: { ...run.env },
      detached: true,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });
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
    child.once("spawn", () => {
      pgid = child.pid ?? 0;
      run.started(pgid);
      if (run.signal?.aborted) {
        kill("stop");
      } else {
        run.signal?.addEventListener("abort", onAbort, { once: true });
      }
    });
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
      resolve({
        kind: "ran",
        exit,
        stdout: Buffer.concat(chunks[0]),
        stderr: Buffer.concat(chunks[1]),
        ms: Math.round(performance.now() - t0),
      });
    });
  });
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
