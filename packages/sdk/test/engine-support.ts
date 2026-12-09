// Shared fixtures for T94h's composed-engine tests (ADR-311). The world is T94c's (composed-support.ts):
// a per-test temporary home and root, injected host readers, the scope's SQLite store, T94a's one
// sidecar child, and T94e's scripted exchanges as the composition's transport. The composition's engine
// run inputs are the host's local identity, each `authorize` it answers counted; T94c's user policy
// layer; the shipped coding definition, tagged `coding`; and each run's inputs from T94c's request over
// the fixture backend. A restart composes again over the same world, after the earlier composition's
// drain. Fake credentials only; no network; every root is temporary; each child is stopped by its drain.
import type { Clock, EventEnvelope, RunRef, StoreScope } from "@heniochos/contracts";
import type { EngineRequest, EngineResponse } from "@heniochos/contracts/engine";
import type { LocalIdentity } from "@heniochos/authority";
import {
  type ComposedRunSeams,
  type ExportDestination,
  type LiveClient,
  type LiveEngine,
  type LiveRunInputs,
  type LiveRuns,
  type PublishedDefinition,
  type RestoreSources,
  type createLiveCoreComposition,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import {
  type Backend,
  type Composed,
  HANG,
  type HostOptions,
  MODEL,
  ROUTE_PATH,
  authorityOf,
  backend,
  composed,
  depsOf,
  exchange,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import { type World, localIdentity } from "./live-support.js";

export const CODING = referenceCodingDefinition({ model: MODEL });
export const LATER = new Date(Date.UTC(2026, 0, 2)).toISOString();
/** The terminal kinds of a run. */
const TERMINAL = new Set(
  ["completed", "failed", "cancelled", "budget_exhausted", "refused"].map((o) => `ledger.run.${o}`),
);

/** One engine answer, loosely typed: a read's value, or a mutation's class and receipt, or the error. */
export type Answer = EngineResponse & {
  readonly result?: Record<string, unknown> & {
    readonly class?: string;
    readonly receipt?: { readonly result: Record<string, unknown> };
  };
  readonly error?: { readonly code: string; readonly data?: Record<string, unknown> };
};
export interface EngineWorld {
  readonly k: Composed;
  readonly identity: LocalIdentity;
  /** Each method the host's identity was asked to authorize, in order. */
  readonly asked: string[];
  /** How the next run differs: its backend, its host's policy and its seams. */
  backend: Backend;
  host: HostOptions;
  seams: Partial<ComposedRunSeams>;
  /** Further request members of the next run (T94k.2's skill selection). */
  request: Partial<LiveRunInputs["request"]>;
  /** The next run's sandbox field in place of the fixture backend's: T94n.8's real backend. */
  sandbox?: LiveRunInputs["sandbox"] | undefined;
  engine(): LiveEngine;
  /** The owner's client, connected at the world's start. */
  readonly owner: LiveClient;
  call(method: string, params: Record<string, unknown>, client?: LiveClient): Promise<Answer>;
}
/** A started composition whose engine drives composed runs; `w` composes over an earlier world again. */
export async function engineWorld(
  label: string,
  o: {
    readonly w?: World;
    readonly clock?: Clock;
    readonly before?: (init?: RequestInit) => Promise<void>;
    /** Wraps the host's local identity, as another principal's session needs (T94k.2). */
    readonly identity?: (base: LocalIdentity) => LocalIdentity;
    /** The export configuration (T94l). */
    readonly exports?: readonly ExportDestination[];
    /** The store's scope and restore sources, a restored store's (T94m.3). */
    readonly scope?: StoreScope;
    readonly restore?: RestoreSources;
    /** The composition's constructor, passed to `composed` (T94n.1b: a case keeps its start's gate). */
    readonly create?: typeof createLiveCoreComposition;
    /** The host's options and further definitions, as the world's runs are given them (T94n.5). */
    readonly host?: HostOptions;
    readonly definitions?: Readonly<Record<string, PublishedDefinition>>;
    /** The sidecar's further imported secrets, and the runs' backend and request members, from the start (T94n.5a). */
    readonly env?: Readonly<Record<string, string>>;
    readonly backend?: Backend;
    readonly request?: Partial<LiveRunInputs["request"]>;
  } = {},
): Promise<EngineWorld> {
  const asked: string[] = [];
  const base = o.identity ? o.identity(localIdentity()) : localIdentity();
  const identity: LocalIdentity = {
    ...base,
    authorize: (credential, call) => (asked.push(call.method), base.authorize(credential, call)),
  };
  const self = {
    backend: o.backend ?? backend(),
    host: o.host ?? ({} as HostOptions),
    seams: {} as Partial<ComposedRunSeams>,
    request: o.request ?? ({} as Partial<LiveRunInputs["request"]>),
    sandbox: undefined as LiveRunInputs["sandbox"] | undefined,
  };
  const runs = (w: World): LiveRuns => ({
    identity,
    authority: authorityOf({ w }, self.host),
    definitions: { coding: CODING, ...o.definitions },
    run(launch) {
      const at = k;
      const r = requestOf(at.w, 0, launch.definition);
      const seams = seamsFor({ history: [] }, self.seams);
      return {
        request: {
          limits: r.limits,
          placement: r.placement,
          admission: r.admission,
          ...(r.verification ? { verification: r.verification } : {}),
          ...self.request,
        },
        seams,
        sandbox: self.sandbox ?? depsOf(at, seams, self.backend, self.host).composition.sandbox,
      };
    },
  });
  const k: Composed = await composed(label, {
    ...(o.w ? { w: o.w } : {}),
    ...(o.clock ? { clock: o.clock } : {}),
    ...(o.before ? { before: o.before } : {}),
    ...(o.exports ? { exports: o.exports } : {}),
    ...(o.scope ? { scope: o.scope } : {}),
    ...(o.restore ? { restore: o.restore } : {}),
    ...(o.create ? { create: o.create } : {}),
    ...(o.env ? { env: o.env } : {}),
    runs,
  });
  const at = k;
  at.script(Array.from({ length: 8 }, () => exchange(ROUTE_PATH)));
  const engine = () => {
    const e = at.c.engine();
    if (!e.ok) {
      throw new Error(e.error.code);
    }
    return e.value;
  };
  const owner = engine().connect();
  if (!owner.ok) {
    throw new Error(owner.error.code);
  }
  let rpc = 0;
  return Object.assign(self, {
    k: at,
    identity,
    asked,
    engine,
    owner: owner.value,
    call: async (method: string, params: Record<string, unknown>, client = owner.value) =>
      (await client.call({
        jsonrpc: "2.0",
        id: (rpc += 1),
        method,
        params,
      } as EngineRequest)) as Answer,
  });
}

/** The run a `runs/start` answer names. */
export const runOf = (a: Answer): RunRef => (a.result?.receipt?.result as { run: RunRef }).run;
/** Every committed event of `run`. */
export async function recordsOf(k: Composed, run: RunRef): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.events(run)) {
      out.push(e);
    }
  }
  return out;
}
/** Every run stream of the store. */
export async function runsOf(k: Composed): Promise<string[]> {
  const store = k.c.store();
  return store.ok
    ? (await store.value.ledger.reader.streams()).flatMap((s) =>
        s.kind === "run" ? [(s.ref as RunRef).run as string] : [],
      )
    : [];
}
/** Waits, on the store's commit wake-ups and never a wall-clock sleep, until `holds` is true of the run's records. */
export async function until(
  k: Composed,
  run: RunRef,
  holds: (events: readonly EventEnvelope[]) => boolean,
): Promise<EventEnvelope[]> {
  const store = k.c.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  for (;;) {
    const next = new Promise<void>((resolve) => {
      const off = store.value.ledger.onCommit(() => (off(), resolve()));
    });
    const events = await recordsOf(k, run);
    if (holds(events)) {
      return events;
    }
    await next;
  }
}
/** The run's terminal record, once committed. */
export const terminalOf = async (k: Composed, run: RunRef) =>
  (await until(k, run, (es) => es.some((e) => TERMINAL.has(e.kind)))).find((e) =>
    TERMINAL.has(e.kind),
  ) as EventEnvelope;
/**
 * Waits, by event-loop turns and never by a wall-clock sleep, until the engine drives no live handle of
 * an ended `run` (worker ruling 3 for T94n.9). The engine's host drops a run's handle at its exit, which
 * follows the close of the run's broker (ADR-305 decision 13), so a run started next on the same broker is
 * not refused. Until then the ended run's send is refused `after_terminal`, committing nothing; after it,
 * `run_not_driven`.
 */
export async function exitOf(e: EngineWorld, run: RunRef, turns = 200_000): Promise<void> {
  const input = { parts: [{ kind: "text", text: "exit" }] };
  for (let n = 0; n < turns; n += 1) {
    const a = await e.call("runs/send", {
      operationId: `op-exit-${n}`,
      run,
      input,
      whenBusy: "steer",
    });
    const code =
      (a.result as { refusal?: { code?: string } } | undefined)?.refusal?.code ??
      (a.error?.data as { code?: string } | undefined)?.code;
    if (code === "run_not_driven") {
      return;
    }
    if (code !== "after_terminal") {
      throw new Error(`an ended run's send answered ${code ?? "no refusal"}`);
    }
    await new Promise((resolve) => setImmediate(resolve));
  }
  throw new Error("the run's handle never exited");
}
/** Holds every model request at the transport until `release` is called; an aborted request rejects, as a fetch does. */
export function hold(k: Composed): {
  readonly release: () => void;
  readonly reached: Promise<void>;
} {
  let release = () => undefined as void;
  let reached = () => undefined as void;
  const held = new Promise<void>((r) => (release = r));
  const at = new Promise<void>((r) => (reached = r));
  k.before = (init) => {
    reached();
    const signal = init?.signal;
    const aborted = new Promise<void>((_, reject) =>
      signal?.addEventListener("abort", () => reject(signal.reason as Error), { once: true }),
    );
    return Promise.race([held, aborted]);
  };
  return { release: () => release(), reached: at };
}
/**
 * Scripts the next run's first step as a shell call of the hung command, which ends only when the
 * kernel's stop reaches its signal (T94d's form): the run is driven, between directives, in a tool call.
 */
export function hangingShell(e: EngineWorld): { readonly reached: Promise<void> } {
  let reached = () => undefined as void;
  const at = new Promise<void>((r) => (reached = r));
  const killed = {
    kind: "completed",
    completion: {
      environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
      exit: { kind: "killed", by: "stop" },
      ms: 1,
    },
    stdout: new Blob([]).stream(),
    stderr: new Blob([]).stream(),
  };
  e.backend = backend({
    programs: {
      [HANG]: (o) => (
        reached(),
        new Promise((resolve) =>
          o?.signal?.addEventListener("abort", () => resolve(killed), { once: true }),
        )
      ),
    },
  });
  e.k.script([
    exchange(ROUTE_PATH, [{ tool: "shell", id: "toolu_1", input: { argv: [HANG] } }]),
    ...Array.from({ length: 6 }, () => exchange(ROUTE_PATH)),
  ]);
  return { reached: at };
}
