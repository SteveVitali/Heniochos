// T94l.1's flow fixtures (ADR-326), over T94c's composed world (`composed-support`): a scripted run started
// through `startRun` with the run's build options, the flow probe among them, so a case reads the run's
// flow and binds the test-only seam; the store's files under the world's temporary home; the summariser's
// window and talking programs, as T94g.1's context cases make them. Fake credentials only; no network.
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { serialize } from "node:v8";
import type { EventEnvelope } from "@heniochos/contracts";
import { readRequest } from "@heniochos/context";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { type StoreFile, storeFiles } from "@heniochos/ledger/sqlite";
import { type BuildOptions, type StartedRun, startRun } from "../src/defaults/composed-run.js";
import type { RunFlow } from "../src/defaults/run-flow.js";
import {
  type Block,
  CAPABILITIES,
  type Composed,
  MODEL,
  ROUTE_PATH,
  type ScriptOptions,
  backend,
  composed,
  depsOf,
  eventsOf,
  exchange,
  install,
  requestOf,
  runOf,
  runScripted,
  seamsFor,
} from "./composed-support.js";

export const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
export const call = (tool: string, id: string, input: object): Block => ({ tool, id, input });
/** A world with the reference definition's packages installed. */
export async function flowWorld(
  label: string,
  o: Parameters<typeof composed>[1] = {},
): Promise<Composed> {
  const k = await composed(label, o);
  install(k.w, KINDS);
  return k;
}
/** Records, as bytes, each IPC frame to or from a child forked until `stop`: the sidecar's own. */
export function watchFrames(): { readonly frames: Buffer[]; stop(): void } {
  const frames: Buffer[] = [];
  const real = childProcess.fork;
  childProcess.fork = ((...a: Parameters<typeof real>) => {
    const child = real(...a);
    const send = child.send.bind(child) as (...m: unknown[]) => boolean;
    child.on("message", (m) => void frames.push(serialize(m)));
    child.send = ((...m: unknown[]) => (frames.push(serialize(m[0])), send(...m))) as never;
    return child;
  }) as typeof real;
  syncBuiltinESMExports();
  return {
    frames,
    stop() {
      childProcess.fork = real;
      syncBuiltinESMExports();
    },
  };
}
/** A program whose output is `n` copies of `c`. */
export const talk = (n: number, c: string) => async (): Promise<unknown> => ({
  kind: "completed",
  completion: {
    environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
    exit: { kind: "code", code: 0 },
    ms: 1,
  },
  stdout: new Blob([c.repeat(n)]).stream(),
  stderr: new Blob([]).stream(),
});
/** The model's capability record with a stated window, so the chain's threshold is reachable. */
export const windowed = (tokens: number) =>
  [
    { ...(CAPABILITIES as object), limits: { contextTokens: tokens, maxOutputTokens: 256 } },
  ] as never;

/** One flowed run: the started run, its flow, its exit and its committed events. */
export interface Flowed {
  readonly started?: StartedRun;
  readonly refused?: unknown;
  readonly flow?: RunFlow | undefined;
  readonly exit?: { readonly outcome?: Record<string, unknown> };
  readonly events: readonly EventEnvelope[];
}
/** Starts run `n` over `k` through `startRun` with `build`, its model answering `turns`, then "Done". */
export async function flowRun(
  k: Composed,
  n: number,
  turns: readonly (readonly Block[])[],
  o: ScriptOptions & {
    readonly build?: BuildOptions;
    readonly onStart?: (s: StartedRun) => void;
  } = {},
): Promise<Flowed> {
  k.script([...turns.map((t) => exchange(ROUTE_PATH, t)), exchange(ROUTE_PATH)]);
  const definition = o.definition ?? referenceCodingDefinition({ model: MODEL });
  const base = requestOf(k.w, n, definition);
  const host = depsOf(k, seamsFor({ history: [] }, o.seams), backend(o.backend), o.host);
  const [request, deps] = o.edit ? o.edit(base, host) : [base, host];
  let flow: RunFlow | undefined;
  const started = await startRun(request, deps, {
    ...o.build,
    flow: {
      ...o.build?.flow,
      observe: (f) => {
        flow = f;
        o.build?.flow?.observe?.(f);
      },
    },
  });
  if (!started.ok) {
    return { refused: started.error, events: [] };
  }
  o.onStart?.(started.value);
  const exit = (await started.value.run.handle.exit) as { outcome?: Record<string, unknown> };
  return { started: started.value, flow, exit, events: await eventsOf(k, request.run) };
}
/** The world's store files: the scope's `ledger.db` with its journal files. */
export const storeOf = (k: Composed): StoreFile[] =>
  storeFiles(join(k.w.home, ".heniochos/data/ledger.db"));
export const ofKind = (events: readonly EventEnvelope[], kind: string) =>
  events.filter((e) => e.kind === kind);
/**
 * Run `n`, answering at once, then run `n + 1` after one command, over one world, store and conversation
 * (T94n.6): each run's id, its outcome, and each of its requests' recorded prefix reuse, read back.
 */
export async function twoRuns(k: Composed, n: number) {
  const out: { run: string; outcome: unknown; reuse: unknown[] }[] = [];
  const program = "/fixture/bin/talk-1";
  for (const [i, turns] of [[], [[call("shell", "toolu_1", { argv: [program] })]]].entries()) {
    const r = await runScripted(k, n + i, turns, {
      backend: { programs: { [program]: talk(64, "a") } },
      host: { programs: [program] },
    });
    const store = k.c.store();
    const reuse: unknown[] = [];
    for (const e of (r.events ?? []).filter((x) => x.kind === "model.call.requested")) {
      const back = store.ok ? await readRequest(store.value.ledger.reader as never, e) : undefined;
      reuse.push(back?.ok ? back.value.record.prefixReuse : back);
    }
    out.push({ run: runOf(n + i).run, outcome: r.exit?.outcome, reuse });
  }
  return out;
}
