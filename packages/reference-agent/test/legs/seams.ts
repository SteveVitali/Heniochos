// T100's seams over the driver's world (SD-171; ADR-393), each through a public entry only:
// - **the hold and re-issue wrappers** (SD-188; INJ-02i's and INJ-10w's): over the slot's client, the
//   next model request waits before the backend is called, until released or aborted; or a request
//   ending in an error is issued again in its call. Each keeps the backend's identity, so the leg's
//   report names its use, not the run record (ruling 1 for FIX.7, point 3);
// - **the exec faults** (SD-189): `sandbox`'s `injectExecFaults` on each handle the run's sandbox
//   gives, through `LiveRunInputs.sandbox`, each applied fault listed;
// - **a kill at a named boundary:** in process, the engine stops while its run is held at the
//   boundary, and a fresh start over the same store resumes it. The process kill is the leg's harness;
// - **A5, the headless seam** (INJ-10i's; SD-167; ADR-377): the reference agent CLI's `--wait-ms` and
//   its stdout pipe through the public client, `runHeadless`, with `HeadlessIO.triggers` the harness
//   drives. Its trigger source follows `../headless-support.ts`' (T96b). The process entry is T100e's.
import { contracts, type contractsModel, egress, sandbox } from "@heniochos/sdk";
import {
  type CliRecord,
  type HeadlessTrigger,
  type HeadlessTriggers,
  runHeadless,
} from "../../src/index.js";
import { CHECK, verification } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { LATER } from "../support.js";
import type { Injection, LegWorld, RunSandbox } from "./driver.js";

/** The boundaries the driver stops a run at in process. */
export const KILL_POINTS = ["model-request"] as const;

/** A hold the test arms once: `reached` when the next request waits at it, until `release`. */
export function holdNext() {
  let armed = true;
  let reach = () => undefined as void;
  let release = () => undefined as void;
  const reached = new Promise<void>((r) => (reach = r));
  const released = new Promise<void>((r) => (release = r));
  const wrap = (client: contractsModel.ModelClient): contractsModel.ModelClient => ({
    capabilities: (m, o) => client.capabilities(m, o),
    estimate: (r) => client.estimate(r),
    async *stream(request, call, options) {
      if (armed) {
        armed = false;
        reach();
        const signal = options?.signal;
        const go = await new Promise<boolean>((resolve) => {
          void released.then(() => resolve(true));
          signal?.addEventListener("abort", () => resolve(false), { once: true });
        });
        // A stopped stream ends without its terminal, as the client's does: the kernel closes it aborted.
        if (!go || signal?.aborted) {
          return;
        }
      }
      yield* client.stream(request, call, options);
    },
  });
  return { point: KILL_POINTS[0], wrap, reached, release: () => release() };
}

/** Whether `signal` aborts within the broker's 2 s. */
const stops = (signal: AbortSignal | undefined) =>
  new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), egress.BROKER_LIMITS.renewalMs);
    const stop = () => (clearTimeout(timer), resolve(true));
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) {
      stop();
    }
  });
/**
 * SD-188 (INJ-10w's re-issue): a request whose stream ends in an error is issued again in the same
 * call, `times` more at most, and only the last issue's events reach the run, which records one call.
 * With `untilStopped` (T105c; ADR-459) a last answer that is an error too is held until the call is
 * stopped, at most the broker's 2 s, and a stopped call ends without it, as `holdNext`'s does: a client
 * still in its call when the turn is cut.
 */
export function reissue(times: number, o: { readonly untilStopped?: true } = {}) {
  return (client: contractsModel.ModelClient): contractsModel.ModelClient => ({
    capabilities: (m, o) => client.capabilities(m, o),
    estimate: (r) => client.estimate(r),
    async *stream(request, call, options) {
      for (let n = 0; ; n += 1) {
        const events: contractsModel.ModelEvent[] = [];
        for await (const e of client.stream(request, call, options)) {
          events.push(e);
        }
        const isRefused = events.at(-1)?.type === "error";
        if (n === times || !isRefused) {
          if (o.untilStopped && isRefused && (await stops(options?.signal))) {
            return;
          }
          return yield* events;
        }
      }
    },
  });
}

/** SD-189 on the run's sandbox: `faults` on each handle it gives; each applied fault in `injected`. */
export function withFaults(
  faults: readonly sandbox.ExecFault[],
  injected: sandbox.InjectedFault[] = [],
): NonNullable<Injection["sandbox"]> {
  return (fixture: RunSandbox): RunSandbox =>
    (r) => {
      const made = fixture(r);
      if (!made.ok) {
        return made;
      }
      const s = made.value.sandbox;
      const handle: typeof s.handle = (admission, options) => {
        const h = s.handle(admission, options);
        if ("kind" in h) {
          return h;
        }
        const faulted = sandbox.injectExecFaults(h, faults);
        const exec: typeof h.exec = async (...call) => {
          const done = await faulted.exec(...call);
          injected.push(...faulted.injected.filter((f) => !injected.includes(f)));
          return done;
        };
        return { ...h, ...faulted, exec };
      };
      return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
    };
}

/** Kill at the hold's named point in process: once the run waits there, the engine stops. */
export async function killAt(e: Captured, held: ReturnType<typeof holdNext>) {
  await held.reached;
  return { point: held.point, drained: await e.engine.close(LATER) };
}

/**
 * A5: a verified coding run through the public client on `e`, with `more` switches (`--wait-ms`); or,
 * given `waited`, a `run wait` on that run (FIX.25).
 * `closeStdout` fails each later write and reports the broken pipe, as the embedder does; `ring`
 * settles the alarm's sleeps, each then read against the world's clock, and says if the client exited.
 */
export function headless(
  lw: LegWorld,
  e: Captured,
  more: readonly string[] = [],
  waited?: contracts.RunRef,
) {
  const lines: string[] = [];
  const diagnostics: string[] = [];
  const sleeping = new Set<() => void>();
  let fire: ((t: HeadlessTrigger) => void) | undefined;
  let closed = false;
  let settled = false;
  const triggers: HeadlessTriggers = {
    bind: (f) => ((fire = f), () => (fire = undefined)),
    timer: {
      sleep: (_ms, signal) =>
        new Promise<void>((resolve) => {
          const done = () => (sleeping.delete(done), resolve());
          sleeping.add(done);
          signal?.addEventListener("abort", done, { once: true });
        }),
    },
  };
  const { config, task } = verification(lw.workspace);
  const { argv: _argv, ...command } = config;
  const started = ["run", "--definition", "coding", "--test-arg", CHECK, "--prompt-file", "-"];
  const argv = waited ? ["run", "wait", waited.run] : started;
  const prompt = (async function* () {
    yield new TextEncoder().encode("Summarise the fixture repository, T100-PROMPT");
  })();
  const running = runHeadless(
    e.engine,
    [...argv, "--format", "jsonl", ...more],
    { stdin: prompt },
    {
      stdout: (text) => {
        if (closed) {
          throw new Error("the pipe is closed");
        }
        lines.push(text);
      },
      stderr: (text) => void diagnostics.push(text),
      clock: lw.clock,
      task: { command, fields: task } as never,
      triggers,
    },
  );
  void running.then(
    () => (settled = true),
    () => (settled = true),
  );
  return {
    running,
    diagnostics,
    records: () => lines.map((l) => JSON.parse(l) as CliRecord),
    closeStdout: () => ((closed = true), fire?.("pipe")),
    /** T105e (ADR-462): a caught process signal, as the embedder reports one; never sent unless called. */
    signal: (s: "SIGINT" | "SIGTERM") => fire?.(s),
    ring: () => ([...sleeping].forEach((done) => done()), settled),
  };
}
