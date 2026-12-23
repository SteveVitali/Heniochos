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
import {
  type LiveRunLaunch,
  contracts,
  deployment,
  effects,
  ledgerSqlite,
  model,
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
/** The aim's message, then the hold the kill lands in (or the exit a death-check case asks for). */
function at(input: EngineInput, tally: GateTally): Promise<never> {
  send({ t: "aim", aim: input.aim, sent: tally.sent });
  if (input.exitAtAim) {
    process.exit(0);
  }
  return new Promise<never>(() => undefined);
}
/** `mid`: the client's stream holds after its first event; `b3`: the first `exec` holds after it ran. */
function aimed(
  input: EngineInput,
  cwd: string,
  tally: GateTally,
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
  const argumentsJson = JSON.stringify({ argv: input.argv, cwd });
  const response = model.scriptedToolCall({
    call: "toolu_lv02_1",
    name: "shell",
    argumentsJson,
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
          const done = await h.exec(...call);
          return armed ? ((armed = false), at(input, tally)) : done;
        };
        return { ...h, exec };
      };
      return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
    };
  return { script: [{ call: 1, response }], sandbox };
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
  const deps = { ...f.deps, world: w, key: input.key, transport };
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
  // A plain run's test command and task (the eval gives its subjects theirs): the fixture backend answers
  // `/usr/bin/env`'s receipt, under the host's `/usr/bin/env` grant over `<eval root>/subjects/`.
  const { config, task } = verification(cwd);
  const receipt = { executed: "assertions_executed", failed: "assertions_failed" };
  const checked = { config: { ...config, argv: ["/usr/bin/env", "true"], receipt }, task };
  const hooks: Lv01Hooks = {
    injection: () => (input.aim ? aimed(input, cwd, tally) : undefined),
    request: () => ({ verification: checked as never }),
  };
  const snapshots = model.bindSnapshots(deps.prices, deps.capabilities);
  if (!snapshots.ok) {
    throw new Error(snapshots.error.code);
  }
  const before = input.key in process.env;
  const run = lv01Run(deps, JOB, pacer, snapshots.value, hooks);
  const e = await lv01Engine(deps, run, snapshots.value, usd("30", 2));
  send({ t: "ready", names, recorded, key: { before, after: input.key in process.env } });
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
