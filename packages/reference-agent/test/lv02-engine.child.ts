// T103's engine child (ADR-432), started by `legs/lv02-kill.ts`' prelude in T73's crash-child form. It
// builds the reference engine over the job world's HOME (`jobWorld`, its environment this process's own),
// in LV-01's run path (T101) at fixture: T44's recorded exchanges, a fixture backend, egress denied. Each
// model request asks the job process first through the IPC request gate. Its modes:
// - **start:** a plain coding run through `runs/start` with the given operation (replicate 1), its aim
//   armed: `mid` holds inside a replayed stream after its first event (SD-188's `holdNext` form), `b3`
//   holds after the inner `exec` of a scripted `shell` call (SD-189's handle wrapper);
// - **resume:** before the run is built, the run is mapped to its replicate from its recorded operation
//   (`ledger.run.created`'s `submission`, ADR-357), so the start-up sweep's resume is paced and gated as
//   its start was; it arms no aim;
// - **dial:** a fetch to a non-loopback literal, its signal already aborted, so nothing is ever sent;
// - **load:** the module graph alone (P2).
// Each aim and end is one IPC message, then the child holds; it exits when its channel closes (the
// sidecar's lifeline form). It writes nothing but under the job world's root, and prints no value.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  type LiveRunLaunch,
  contracts,
  deployment,
  effects,
  ledgerSqlite,
  model,
  sandboxMacos,
} from "@heniochos/sdk";
import { sessionOf, verification } from "./composed-world.js";
import { jobWorld } from "./job-support.js";
import { SCOPE } from "./support.js";
import type { Injection, RunSandbox } from "./legs/driver.js";
import { RUN_ENDS } from "./legs/dry-run.js";
import {
  type Lv01Hooks,
  type Lv01Job,
  eventsOf,
  lv01Engine,
  lv01Pacer,
  lv01Run,
} from "./legs/lv01.js";
import { fixtureDeps, usd } from "./legs/lv01-fixture-support.js";
import { type GateTally, gatedClient } from "./legs/lv02-gate.js";
import type { EngineInput } from "./legs/lv02-kill.js";
import { evalRoot } from "./legs/manifest.js";

/** `runs/start`'s answer: its class, the run on its receipt, or its refusal. */
interface Started {
  readonly class?: string;
  readonly receipt?: { readonly result?: { readonly run?: contracts.RunRef } };
  readonly refusal?: { readonly code?: string };
}
const JOB: Lv01Job = { case: "ts-07-large-output", runs: 1, kind: "full", leg: "LV-02" };
/** A scripted answer's usage, one token in and out (T101's slot): a zero or partial one reads unpriced. */
const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
const send = (m: object) => void process.send?.(m);
/** The aim's message, then the hold the kill lands in; a death-check case's child exits 0 there instead. */
function at(input: EngineInput, tally: GateTally): Promise<never> {
  if (input.exitAtAim) {
    process.exit(0);
  }
  send({ t: "aim", aim: input.aim, sent: tally.sent });
  return new Promise<never>(() => undefined);
}
/**
 * `mid`: the client's stream holds after its first event; `b3`: a scripted `shell` call's `exec` holds after
 * it ran; `b4`: a scripted `write`'s `writeFile` holds after it wrote. Each sandbox aim wraps the run's
 * sandbox (the fixture backend, or the composition's own on the real backend), at its first use.
 */
function aimed(
  input: EngineInput,
  cwd: string,
  tally: GateTally,
  home: string,
): Pick<Injection, "script" | "wrap" | "sandbox"> {
  if (input.aim === "mid") {
    return {
      wrap: (client) => ({
        capabilities: (m, o) => client.capabilities(m, o),
        estimate: (q) => client.estimate(q),
        async *stream(request, call, options) {
          for await (const event of client.stream(request, call, options)) {
            yield event;
            await at(input, tally);
          }
        },
      }),
    };
  }
  const b4 = input.aim === "b4";
  const args = b4
    ? { path: "subjects/lv02/b4.txt", content: "lv02 b4\n" }
    : { argv: input.argv, cwd };
  const response = model.scriptedToolCall({
    call: "toolu_lv02_1",
    name: b4 ? "write" : "shell",
    argumentsJson: JSON.stringify(args),
    model: "scripted",
    usage: USAGE,
  });
  let armed = true;
  const sandbox =
    (fixture: RunSandbox): RunSandbox =>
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
        const exec: typeof h.exec = async (...call) => {
          if (!armed || b4) {
            return h.exec(...call);
          }
          armed = false;
          // The aim is the command started: on the real backend `exec` settles at its exit, so the hold
          // waits for its group's `started` row in this world's fence registry; the fixture's runs nothing.
          const running = h.exec(...call);
          void running.catch(() => undefined);
          await (input.real ? groupStarted(home, r.run) : running);
          return at(input, tally);
        };
        const writeFile: typeof h.writeFile = async (...call) => {
          const done = await h.writeFile(...call);
          return armed && b4 ? ((armed = false), at(input, tally)) : done;
        };
        return { ...h, exec, writeFile };
      };
      return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
    };
  return { script: [{ call: 1, response }], sandbox };
}
/** Waits, bounded, for a live group among `run`'s fence rows under `home` (read only, never signalled). */
async function groupStarted(home: string, run: contracts.RunRef) {
  const fence = new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence"));
  const started = () => (fence.read(run) ?? []).some((x) => x.pgid !== undefined && !x.exited);
  for (let n = 0; n < 1_500 && !started(); n += 1) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}
/** The run's start operation, read from its header in the store before any engine opens it. */
async function recordedOperation(db: string, run: contracts.RunRef) {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  try {
    for await (const e of store.read({ kind: "run", ref: run } as never)) {
      if (e.kind === "ledger.run.created") {
        return (e.payload as { submission?: { operation?: { id?: string } } }).submission?.operation
          ?.id;
      }
    }
    return undefined;
  } finally {
    store.close();
  }
}

export async function main(input: EngineInput): Promise<void> {
  process.once("disconnect", () => process.exit(0));
  const names = Object.keys(process.env).sort();
  if (input.mode === "load") {
    return send({ t: "loaded", names });
  }
  if (input.mode === "dial") {
    const signal = AbortSignal.abort();
    const error = await fetch("http://192.0.2.1:9/", { signal }).then(
      () => "",
      (e: unknown) => String((e as Error).message),
    );
    return send({ t: "dial", error });
  }
  const f = fixtureDeps(JOB);
  const w = jobWorld(input.root);
  const layout = deployment.defaultLayout(w.host.facts());
  const root = layout.ok ? evalRoot(layout.value) : w.root;
  const bodies: number[] = [];
  const transport: typeof fetch = (u, init) => {
    const b: unknown = u instanceof Request ? undefined : init?.body;
    bodies.push(
      typeof b === "string" ? Buffer.byteLength(b) : b instanceof Uint8Array ? b.byteLength : -1,
    );
    return f.deps.transport(u, init);
  };
  // The real backend: the composition's own sandbox, so the aims wrap it (T102g's `own`).
  const live: { e?: Awaited<ReturnType<typeof lv01Engine>> } = {};
  const own: RunSandbox = (r) =>
    live.e?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition yet"));
  const sandbox = input.real ? own : f.deps.sandbox;
  const deps = { ...f.deps, world: w, key: input.key, transport, sandbox };
  const local = lv01Pacer([input.op]);
  const tally: GateTally = { sent: 0, refused: [] };
  const pacer = {
    ...local,
    counted: (r: number | undefined, c: Parameters<typeof gatedClient>[1]) =>
      gatedClient(r, c, tally),
  };
  const recorded =
    input.mode === "resume" && input.run && layout.ok
      ? await recordedOperation(layout.value.ledger, input.run)
      : undefined;
  if (recorded !== undefined && input.run) {
    local.replicate({ run: input.run, operation: { id: recorded } } as LiveRunLaunch);
  }
  const cwd = `${root}/subjects/lv02`;
  mkdirSync(cwd, { recursive: true });
  // A plain run's test command and task (the eval gives its subjects theirs): `/usr/bin/env echo` of the
  // receipt, under the host's `/usr/bin/env` grant over `<eval root>/subjects/` (the fixture echoes it too).
  const { config, task } = verification(cwd);
  const receipt = { executed: "assertions_executed", failed: "assertions_failed" };
  const argv = ["/usr/bin/env", "echo", '{"assertions_executed":1,"assertions_failed":0}'];
  const checked = { config: { ...config, argv, receipt }, task };
  const hooks: Lv01Hooks = {
    injection: () => (input.aim ? aimed(input, cwd, tally, w.home) : undefined),
    request: () => ({ verification: checked as never }),
  };
  const snapshots = model.bindSnapshots(deps.prices, deps.capabilities);
  if (!snapshots.ok) {
    throw new Error(snapshots.error.code);
  }
  const before = input.key in process.env;
  const run = lv01Run(deps, JOB, pacer, snapshots.value, hooks);
  const e = (live.e = await lv01Engine(deps, run, snapshots.value, usd("30", 2)));
  const store = e.composition.store();
  // P4's approval aim reads the store's commit notifications: whether the seam is there.
  const commits = store.ok && typeof store.value.ledger.onCommit === "function";
  const key = { before, after: input.key in process.env };
  send({ t: "ready", names, recorded, key, commits });
  let ref = input.run;
  if (input.mode === "start") {
    const s = await sessionOf(e).runs.start({
      operationId: input.op,
      definition: { tag: "coding" },
    } as never);
    const answer = s.kind === "result" ? (s.value as Started) : undefined;
    ref = answer?.receipt?.result?.run;
    send({ t: "started", run: ref, answer: answer?.class, refusal: answer?.refusal?.code });
  }
  if (ref === undefined) {
    return;
  }
  let events = await eventsOf(e, ref);
  while (!events.some((x) => RUN_ENDS.includes(x.kind))) {
    await new Promise((r) => setTimeout(r, 50));
    events = await eventsOf(e, ref);
  }
  const table: effects.EffectTable = new Map();
  events.forEach((x) => effects.foldEvent(table, x as never));
  const last = events.at(-1);
  send({
    t: "end",
    run: ref,
    kind: last?.kind,
    reason: (last?.payload as { reason?: unknown } | undefined)?.reason,
    kinds: events.map((x) => x.kind),
    effects: [...table].map(([ordinal, r]) => ({ ordinal, state: effects.stateOf(r, false) })),
    sent: tally.sent,
    refused: tally.refused.map((x) => [x.code, ...(x.path ?? [])]),
    bodies,
    commands: f.names,
  });
}
