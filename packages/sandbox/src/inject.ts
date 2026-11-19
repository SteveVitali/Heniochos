/**
 * The public `ExecHandle` crash and timeout seam (SD-189; ADR-180; INJ-01f and the LV-02 and LV-10
 * conditions, for T100's injection harness). `injectExecFaults` wraps any `ExecHandle`, so a leg
 * enters a fault through the public API only, and names each fault by the exec call it hits:
 * - **kill at a boundary.** `before-spawn`: the command never starts. `running`: the command starts
 *   and is killed with a hard stop at the next timer turn after the call is issued. `after-exit`: the
 *   command runs to its end and its outcome is lost. Each reports the crash as the `SIGKILL` exit, with
 *   no output.
 * - **ignore a cooperative stop once.** The caller's first cooperative stop never reaches the command,
 *   which then runs until its own timeout or end; a hard stop is never ignored.
 * Every applied fault is listed in `injected`, so the run can name its injection (REQ-ARCH-1301).
 */
import { type CallOptions, RefusedError, refusal } from "@heniochos/contracts";
import type { ExecHandle, ExecRequest, ExecResult } from "@heniochos/contracts/compute";

export const KILL_BOUNDARIES = ["before-spawn", "running", "after-exit"] as const;
export type ExecFault =
  | { readonly call: number; readonly kill: (typeof KILL_BOUNDARIES)[number] }
  | { readonly call: number; readonly ignoreStop: "cooperative-once" };
export type InjectedFault =
  | { readonly call: number; readonly kill: (typeof KILL_BOUNDARIES)[number] }
  | { readonly call: number; readonly ignored: "cooperative-stop" };
export interface InjectedExecHandle extends ExecHandle {
  readonly injected: readonly InjectedFault[];
}

const empty = () => new ReadableStream<Uint8Array>({ start: (c) => c.close() });

export function injectExecFaults(
  handle: ExecHandle,
  faults: readonly ExecFault[],
): InjectedExecHandle {
  const calls = new Set<number>();
  faults.forEach((f, i) => {
    const valid =
      typeof f === "object" &&
      f !== null &&
      Number.isSafeInteger(f.call) &&
      f.call > 0 &&
      !calls.has(f.call) &&
      ("kill" in f
        ? KILL_BOUNDARIES.includes(f.kill) && !("ignoreStop" in f)
        : f.ignoreStop === "cooperative-once");
    if (!valid) {
      throw new RefusedError(
        "sandbox",
        refusal(
          "config_invalid",
          "each fault names a distinct exec call (from 1) and one kill boundary or the once-ignored cooperative stop",
          ["faults", i],
        ),
      );
    }
    calls.add(f.call);
  });
  const injected: InjectedFault[] = [];
  let n = 0;
  const crashed = (request: ExecRequest, ms: number): ExecResult => ({
    kind: "completed",
    completion: {
      exit: { kind: "signal", signal: "SIGKILL" },
      ms,
      environment: {
        placement: handle.placement,
        names: Object.keys(request.environment.allowlist).sort(),
        credentialNames: Object.keys(request.environment.credentials?.env ?? {}).sort(),
        exposures: request.environment.exposures,
      },
    },
    stdout: empty(),
    stderr: empty(),
  });
  const lost = (request: ExecRequest, r: ExecResult): ExecResult => {
    if (r.kind !== "completed") {
      return r;
    }
    void r.stdout.cancel().catch(() => undefined);
    void r.stderr.cancel().catch(() => undefined);
    return crashed(request, r.completion.ms);
  };
  /** Runs the call under a signal of our own, forwarding the caller's stop unless `ignore` swallows it. */
  const under = async (
    run: (signal: AbortSignal) => Promise<ExecResult>,
    options: CallOptions | undefined,
    ignore: (() => boolean) | null,
    killAfterIssue: boolean,
  ): Promise<ExecResult> => {
    const ac = new AbortController();
    const outer = options?.signal;
    const forward = () => (ignore?.() ? undefined : ac.abort(outer?.reason));
    if (outer?.aborted) {
      forward();
    } else {
      outer?.addEventListener("abort", forward, { once: true });
    }
    const timer = killAfterIssue ? setTimeout(() => ac.abort(), 0) : null;
    try {
      return await run(ac.signal);
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
      outer?.removeEventListener("abort", forward);
    }
  };
  return {
    placement: handle.placement,
    capabilities: handle.capabilities,
    injected,
    async exec(command, request, options) {
      n += 1;
      const call = n;
      const fault = faults.find((f) => f.call === call);
      if (!fault) {
        return handle.exec(command, request, options);
      }
      if ("kill" in fault) {
        injected.push({ call, kill: fault.kill });
        if (fault.kill === "before-spawn") {
          return crashed(request, 0);
        }
        if (fault.kill === "after-exit") {
          return lost(request, await handle.exec(command, request, options));
        }
        return lost(
          request,
          await under(
            (signal) => handle.exec(command, { ...request, stop: "hard" }, { ...options, signal }),
            options,
            null,
            true,
          ),
        );
      }
      if (request.stop !== "cooperative") {
        return handle.exec(command, request, options);
      }
      let ignored = false;
      const ignoreOnce = () =>
        ignored
          ? false
          : ((ignored = true), injected.push({ call, ignored: "cooperative-stop" }), true);
      return under(
        (signal) => handle.exec(command, request, { ...options, signal }),
        options,
        ignoreOnce,
        false,
      );
    },
    readFile: (path, options) => handle.readFile(path, options),
    writeFile: (path, bytes, options) => handle.writeFile(path, bytes, options),
    list: (path, options) => handle.list(path, options),
    close: () => handle.close(),
  };
}
