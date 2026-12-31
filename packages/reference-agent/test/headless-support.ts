// The headless client's test support (T96a; ADR-376). It imports `sdk`'s public entry point, the
// package's own entry and vitest, and no case gives the entry a real stream: each writer is the case's.
// - **A writer** collects stdout's lines and stderr's diagnostics; the case may hold stdout, so the
//   client meets its bound, released at the latest when the case ends, or make it reject from a
//   given write on.
// - **An instrumented engine** is a started reference engine whose connections record every method
//   asked and every frame delivered, and whose `close` records its deadline and drains only when asked.
// - **A fixture run** is an engine stub serving one run's events as they become visible, and the
//   frames its script gives, for the cases the composed engine has no producer for.
import { onTestFinished } from "vitest";
import { type contracts, contractsEngine } from "@heniochos/sdk";
import type {
  CliRecord,
  HeadlessIO,
  HeadlessTrigger,
  HeadlessTriggers,
  ReferenceEngine,
} from "../src/index.js";
import { SCOPE, steppedClock } from "./support.js";

/** A stdout and stderr pair the case owns; `hold` stops stdout until `open`, `failFrom` rejects. */
export function writer(o: { readonly failFrom?: number } = {}) {
  const lines: string[] = [];
  const diagnostics: string[] = [];
  let held: Promise<void> | undefined;
  let open = () => undefined as void;
  const io = {
    async stdout(text: string) {
      if (o.failFrom !== undefined && lines.length + 1 >= o.failFrom) {
        throw new Error("the pipe is closed");
      }
      await held;
      lines.push(text);
    },
    stderr: (text: string) => void diagnostics.push(text),
  };
  return {
    io,
    lines,
    diagnostics,
    /** Every stdout line, decoded. */
    records: () => lines.map((l) => JSON.parse(l) as CliRecord),
    /** Holds stdout until `open`, or until the case ends. */
    hold() {
      held = new Promise<void>((r) => (open = r));
      onTestFinished(() => open());
    },
    open: () => open(),
  };
}
/** The embedder's side over `w`, with `clock` and an optional verified task. */
export const ioOf = (
  w: ReturnType<typeof writer>,
  clock: contracts.Clock = steppedClock(),
  task?: HeadlessIO["task"],
): HeadlessIO => ({ ...w.io, clock, ...(task ? { task } : {}) });
/** Stdin holding `text`. */
export const stdin = (text: string) => ({
  stdin: (async function* () {
    yield new TextEncoder().encode(text);
  })(),
});

/**
 * A trigger source the case drives (T96b): `fire` reports a trigger to the bound client, and the
 * alarm's sleeps settle only at `ring`, each then read against the client's clock.
 */
export function triggers() {
  let bound: ((t: HeadlessTrigger) => void) | undefined;
  const sleeping = new Set<() => void>();
  const source: HeadlessTriggers = {
    bind(fire) {
      bound = fire;
      return () => (bound = undefined);
    },
    timer: {
      sleep: (_ms, signal) =>
        new Promise<void>((resolve) => {
          const done = () => {
            sleeping.delete(done);
            resolve();
          };
          sleeping.add(done);
          signal?.addEventListener("abort", done, { once: true });
        }),
    },
  };
  return {
    source,
    fire: (t: HeadlessTrigger) => bound?.(t),
    ring: () => [...sleeping].forEach((done) => done()),
    /** True while a client is bound. */
    isBound: () => bound !== undefined,
  };
}

type Reply = contractsEngine.EngineReply<{ readonly events: readonly unknown[] }>;
/** `engine`, its connections recording each method and frame, its `close` drained only with `drain`. */
export function instrumented(engine: ReferenceEngine, drain = false) {
  const calls: { readonly method: string; readonly params: unknown }[] = [];
  const frames: contractsEngine.EngineFrame[] = [];
  const closed: string[] = [];
  /** The events each `runs/events` page answered, in order. */
  const pages: number[] = [];
  const recorded = (ns: string, methods: object) =>
    Object.fromEntries(
      Object.entries(methods).map(([name, f]) => [
        name,
        (params: unknown, options?: unknown) => {
          calls.push({ method: `${ns}/${name}`, params });
          const reply = (f as (p: unknown, o?: unknown) => Promise<Reply>)(params, options);
          if (`${ns}/${name}` === "runs/events") {
            void reply.then((r) => r.kind === "result" && pages.push(r.value.events.length));
          }
          return reply;
        },
      ]),
    );
  const wrapped: ReferenceEngine = {
    ...engine,
    open(credential?: unknown) {
      const opened = engine.open(credential);
      if (!opened.ok) {
        return opened;
      }
      const c = opened.value;
      const client = Object.fromEntries(
        Object.entries(c.client).map(([ns, methods]) => [ns, recorded(ns, methods as object)]),
      ) as unknown as contractsEngine.EngineClient;
      async function* delivered(subscription: string) {
        for await (const f of c.frames(subscription)) {
          frames.push(f);
          yield f;
        }
      }
      return { ok: true, value: { client, frames: delivered, close: () => c.close() } };
    },
    close(deadline: string) {
      closed.push(deadline);
      return drain
        ? engine.close(deadline)
        : Promise.resolve({ kind: "drained", completed: true } as never);
    },
  };
  const methods = () => calls.map((c) => c.method);
  return { engine: wrapped, calls, frames, closed, pages, methods };
}

const H = (n: number) => `sha256:${n.toString(16).padStart(64, "0")}`;
export const RUN = { scope: SCOPE, run: "run-fixture" } as unknown as contracts.RunRef;
/** The fixture run's event `seq` of `kind`, chained to the one before it. */
export const event = (seq: number, kind = "fixture.step", payload: object = {}) =>
  ({
    stream: { kind: "run", run: RUN.run },
    seq,
    hash: H(seq),
    previous: H(seq - 1),
    kind,
    payload,
  }) as unknown as contracts.EventEnvelope;
export const COMPLETED = {
  kind: "completed",
  reason: "submitted",
  cause: "subject",
  verification: { required: false, status: "not-run" },
};
/**
 * An engine stub serving `events` of `RUN`, the first `visible` of them at first, and the frames of
 * `script`, each event frame making the events up to its cursor visible as it is delivered; `more`
 * answers further methods by name (T96b), and every request is kept. Its start-up sweep has ended
 * unless the case gives that end as `swept` (FIX.25): its frames then stay open past `script`, and
 * `reveal` makes further events visible, with a frame that says so when `isFramed`.
 */
export function fixtureRun(
  events: readonly contracts.EventEnvelope[],
  visible: number,
  script: readonly object[] = [],
  more: Readonly<Record<string, object>> = {},
  swept?: Promise<void>,
) {
  const requests: { readonly method: string; readonly params: unknown }[] = [];
  const closed: string[] = [];
  let shown = visible;
  let reads = 0;
  const given: object[] = [];
  let wake = () => undefined as void;
  const reveal = (seq: number, isFramed = false) => {
    shown = seq;
    if (isFramed) {
      given.push({ type: "event", cursor: { run: RUN, seq } });
      wake();
    }
  };
  const binding: contractsEngine.EngineBinding = (request) => {
    reads += request.method === "runs/events" ? 1 : 0;
    requests.push({ method: request.method, params: request.params });
    const p = request.params as { readonly after?: number; readonly limit?: number };
    const results: Record<string, object> = {
      "runs/get": { run: RUN, head: { kind: "empty" } },
      "runs/subscribe": { subscription: "subscription-1" },
      "runs/events": {
        events: events
          .slice(0, shown)
          .filter((e) => e.seq > (p.after ?? 0))
          .slice(0, p.limit ?? 1024),
      },
      ...more,
    };
    const result = results[request.method] ?? {};
    return Promise.resolve({ jsonrpc: "2.0", id: request.id, result } as never);
  };
  async function* frames() {
    for (const f of script as contractsEngine.EngineFrame[]) {
      shown = f.type === "event" ? f.cursor.seq : shown;
      yield f;
    }
    while (swept !== undefined) {
      const f = given.shift() as contractsEngine.EngineFrame | undefined;
      if (f) {
        yield f;
      } else {
        await new Promise<void>((resolve) => (wake = resolve));
      }
    }
  }
  const engine = {
    scope: SCOPE,
    definitions: [],
    open: () => ({
      ok: true,
      value: { client: contractsEngine.engineClient(binding), frames, close: () => undefined },
    }),
    close: (deadline: string) => Promise.resolve(void closed.push(deadline)),
    swept: swept ?? Promise.resolve(),
  } as unknown as ReferenceEngine;
  return { engine, closed, reads: () => reads, requests, reveal };
}
