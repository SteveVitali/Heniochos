// Assembly and binding fixtures for compose (T26; AC1–AC7): an in-memory run log that records each
// event under the producer of the sink it came through, an in-memory plan store, components that
// log their creates, calls and disposals and fail on request, and a synthetic composition for the
// census. Kinds, knobs and digests are illustrative; nothing here names a real package's code.
import {
  type Digest,
  type EventEnvelope,
  type JsonValue,
  type ProducerRef,
  type RunRef,
  digest,
  unwrap,
} from "@heniochos/contracts";
import {
  type Component,
  type ComponentDeclaration,
  type ComponentInstance,
  SLOT_KEYS,
} from "@heniochos/contracts/compose";
import type { RunEnv } from "@heniochos/contracts/harness";
import type { EventDraft, EventSink } from "@heniochos/contracts/run";
import {
  type AssemblySinks,
  type BoundPlan,
  type CensusSubject,
  type CodePlan,
  type PlanStore,
  componentProducer,
  createPlanBinder,
  toPlan,
} from "@heniochos/compose";
import { ASSEMBLE, OUTPUT, RUN, declare, plan, use } from "./plans.fixture.js";

export type Logged = Pick<EventEnvelope, "kind" | "seq" | "producer" | "payload">;
/** A run log: one stream, each event recorded under its sink's producer. `fail` makes the next compose append reject. */
export function runLog() {
  const events: Logged[] = [];
  const state = { failCompose: false };
  const sinkAs = (producer: ProducerRef): EventSink => ({
    async append(group: readonly EventDraft[]) {
      if (producer.part === "compose" && state.failCompose) {
        throw new Error("store unavailable");
      }
      const first = events.length + 1;
      for (const d of group) {
        events.push({
          kind: d.kind,
          seq: (events.length + 1) as Logged["seq"],
          producer,
          payload: d.payload,
        });
      }
      return {
        commit: `c-${first}`,
        first,
        last: events.length,
        head: { kind: "committed", seq: events.length, hash: `sha256:${"0".repeat(64)}` },
      } as unknown as Awaited<ReturnType<EventSink["append"]>>;
    },
  });
  const partOf = (i: ComponentInstance): string =>
    i.identity.kind.slice(i.identity.kind.indexOf("/") + 1, i.identity.kind.indexOf("#"));
  const sinks: AssemblySinks = {
    compose: sinkAs({ part: "compose" }),
    component: (i) => sinkAs(componentProducer(i, partOf(i))),
  };
  return {
    events,
    state,
    sinks,
    runSink: sinkAs({ part: "kernel" }),
    sinkAs,
    kinds: () => events.map((e) => e.kind),
  };
}

/** An in-memory plan store, keyed by plan digest; `tamper` rewrites a stored text. */
export function planStore(): PlanStore & { readonly texts: Map<string, string> } {
  const texts = new Map<string, string>();
  return {
    texts,
    async put(p) {
      texts.set(p.planDigest, p.canonical);
      // The plan's structural ref: `sha256:` over its canonical text, which is its JCS digest (ADR-402).
      const bytes = new TextEncoder().encode(p.canonical);
      const d = unwrap(digest(JSON.parse(p.canonical) as JsonValue), "compose");
      return { digest: d, digestDomain: "structural@1", byteLength: bytes.byteLength };
    },
    async get(d: Digest) {
      return texts.get(d);
    },
  };
}

/** A journal of what the fixture components did, in order: `create <name>`, `call <name>`, `dispose <name>`. */
export type Journal = string[];
export interface Behaviour {
  readonly onCreate?: "throw";
  readonly onDispose?: "throw" | "reject";
  /** What the filler does when called: return a value, throw, reject, or never settle. */
  readonly onCall?: "throw" | "reject" | "hang";
  /** The filler; the default is a function logging its call and returning `ok`, or for a chain, passing its input on with a mark. */
  readonly value?: (journal: Journal, deps: Partial<RunEnv>) => unknown;
  /** How long the disposer takes, in microtask turns, to show disposal is sequential. */
  readonly disposeTurns?: number;
}
const name = (d: ComponentDeclaration): string => d.kind.slice(d.kind.indexOf("#") + 1);
/** A fixture component over `declaration` that journals its lifecycle and behaves as `b` asks. */
export function component(
  declaration: ComponentDeclaration,
  journal: Journal,
  b: Behaviour = {},
): Component<unknown> {
  const n = name(declaration);
  const call = (...args: unknown[]): unknown => {
    journal.push(`call ${n}`);
    if (b.onCall === "throw") {
      throw new RangeError("fixture failure");
    }
    if (b.onCall === "reject") {
      return Promise.reject(new RangeError("fixture failure"));
    }
    if (b.onCall === "hang") {
      return new Promise(() => undefined);
    }
    return declaration.fills[0] === SLOT_KEYS.toolsArgs ||
      declaration.fills[0] === SLOT_KEYS.modelRequest
      ? `${String(args[0])}>${n}`
      : "ok";
  };
  return {
    declaration,
    create(_config, deps) {
      journal.push(`create ${n}`);
      if (b.onCreate === "throw") {
        throw new TypeError("fixture create failure");
      }
      return {
        value: b.value ? b.value(journal, deps) : call,
        dispose() {
          if (b.onDispose === "throw") {
            journal.push(`dispose ${n}`);
            throw new RangeError("fixture dispose failure");
          }
          return (async () => {
            for (let t = 0; t < (b.disposeTurns ?? 0); t++) {
              await Promise.resolve();
            }
            journal.push(`dispose ${n}`);
            if (b.onDispose === "reject") {
              throw new RangeError("fixture dispose failure");
            }
          })();
        },
      };
    },
  };
}

/** A plan resolved and bound for `run` over a fresh store. */
export async function bindFor(
  source: CodePlan,
  run: RunRef = RUN,
): Promise<{ readonly bound: BoundPlan; readonly store: ReturnType<typeof planStore> }> {
  const store = planStore();
  const resolved = toPlan(source);
  if (!resolved.ok) {
    throw new Error("the fixture plan resolves");
  }
  const bound = unwrap(
    await createPlanBinder({}, { plans: store }).bind(run, resolved.value),
    "compose",
  );
  return { bound, store };
}

/** Required slots plus a tool provider, an argument stage and an observer: a small native plan. */
export const TOOLS = declare("@heniochos/tools#codingTools", SLOT_KEYS.toolsProvider, {
  needs: ["sink"],
});
export const ARGS = declare("@heniochos/tools#repairArgs", SLOT_KEYS.toolsArgs);
export const WATCH = declare("@heniochos/trace#progress", SLOT_KEYS.observeOutcome);
export const SMALL: CodePlan = plan([
  use(ASSEMBLE),
  use(OUTPUT),
  use(TOOLS),
  use(ARGS),
  use(WATCH),
]);

/** Seams that record each call by name, for a census run. */
export function fixtureSeams(calls: string[]): Partial<RunEnv> {
  const seam = (n: string) =>
    new Proxy(
      {},
      {
        get: (_t, m) =>
          typeof m === "string" && m !== "then"
            ? (...args: unknown[]) => (calls.push(`${n}.${m}`), Promise.resolve(args[0] ?? null))
            : undefined,
      },
    );
  return {
    decide: seam("decide"),
    budget: seam("budget"),
    model: seam("model"),
    exec: seam("exec"),
  } as unknown as Partial<RunEnv>;
}

/**
 * A synthetic composition for the census: its loop reserves budget before each model call, decides and
 * checkpoints before its exec call, reads every slot it binds, and its components append under their
 * own sinks (or declare `silent`). `gap` injects one of the census gaps.
 */
export function censusSubject(
  bound: BoundPlan,
  gap?:
    | "seam-unexercised"
    | "not-producing"
    | "no-call-site"
    | "budget"
    | "decision"
    | "checkpoint"
    | "unawaited-checkpoint"
    | "unstamped",
): CensusSubject {
  const journal: Journal = [];
  const append = (deps: Partial<RunEnv>, kind: string) =>
    (deps.sink as EventSink).append([
      {
        kind,
        schema: { id: "heniochos/fixture@1", digest: `sha256:${"f".repeat(64)}` },
        payload: {},
      } as EventDraft,
    ]);
  const producing =
    (kind: string): NonNullable<Behaviour["value"]> =>
    (_j, deps) =>
    async (input: unknown) => (
      gap === "not-producing" && kind === "tools.call.completed"
        ? undefined
        : await append(deps, kind),
      input ?? "ok"
    );
  const components = [
    component({ ...ASSEMBLE, needs: ["sink"] }, journal, {
      value: producing("context.assemble.completed"),
    }),
    component({ ...OUTPUT, silent: { reason: "it shapes output and records nothing" } }, journal),
    component(TOOLS, journal, { value: producing("tools.call.completed") }),
    component({ ...ARGS, needs: ["sink"] }, journal, { value: producing("tools.args.repaired") }),
    component({ ...WATCH, needs: [], silent: { reason: "an observer renders progress" } }, journal),
  ];
  return {
    composition: "fixture-composition",
    bound,
    components,
    fixture() {
      const log = runLog();
      const sinks: AssemblySinks =
        gap === "unstamped"
          ? { compose: log.sinks.compose, component: () => log.sinkAs({ part: "tools" }) }
          : log.sinks;
      return {
        seams: { ...fixtureSeams([]), sink: log.runSink },
        sinks,
        events: async () => log.events,
      };
    },
    async run(assembly, seams) {
      const s = seams as Required<Pick<RunEnv, "decide" | "budget" | "model" | "exec" | "sink">>;
      const ask = (seam: object, method: string) =>
        (seam as Record<string, (x: unknown) => Promise<unknown>>)[method]?.(null);
      const checkpoint = () =>
        s.sink.append([
          {
            kind: "kernel.step.checkpointed",
            schema: { id: "heniochos/fixture@1", digest: `sha256:${"f".repeat(64)}` },
            payload: {},
          } as EventDraft,
        ]);
      // Each invariant gap moves its call after the call it must precede, so only that invariant breaks.
      if (gap !== "budget") {
        await ask(s.budget, "reserve");
      }
      await ask(s.model, "call");
      if (gap === "budget") {
        await ask(s.budget, "reserve");
      }
      await (
        assembly.slot<() => Promise<unknown>>(SLOT_KEYS.contextAssemble) as () => Promise<unknown>
      )();
      await (assembly.slot<() => unknown>(SLOT_KEYS.toolsOutput) as () => unknown)();
      for (const t of assembly.slot<() => Promise<unknown>>(
        SLOT_KEYS.toolsProvider,
      ) as readonly (() => Promise<unknown>)[]) {
        await t();
      }
      await assembly.chain<string, string>(SLOT_KEYS.toolsArgs)("args");
      for (const w of assembly.slot<() => unknown>(
        SLOT_KEYS.observeOutcome,
      ) as readonly (() => unknown)[]) {
        w();
      }
      if (gap !== "decision") {
        await ask(s.decide, "decide");
      }
      // An append not yet durable is no checkpoint: its exec call starts before the append resolves.
      const pending = gap === "unawaited-checkpoint" ? checkpoint() : undefined;
      if (gap !== "checkpoint" && gap !== "unawaited-checkpoint") {
        await checkpoint();
      }
      if (gap !== "seam-unexercised") {
        await ask(s.exec, "run");
      }
      await pending;
      if (gap === "decision") {
        await ask(s.decide, "decide");
      }
      if (gap === "checkpoint") {
        await checkpoint();
      }
    },
    oracles: Object.fromEntries(components.map((c) => [c.declaration.kind, () => true])),
    entries: [
      { entry: "codingTools", class: "tool", callSites: ["src/compose.ts:12"] },
      {
        entry: "progress",
        class: "surface",
        callSites: gap === "no-call-site" ? [] : ["src/compose.ts:14"],
      },
    ],
  };
}
