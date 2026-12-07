// T94n's resume fixtures (ADR-335): a composed run stopped `evicted` once its scripted turns are answered,
// then taken over by a fresh composition over the same world, SQLite store and fixture backend, as a real
// sandbox outlives the process. Fake credentials only; every root is under the test's temporary root.
import { type EventEnvelope, type RecordRef, type RunRef, ok } from "@heniochos/contracts";
import type { ComputeFence } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import type { LedgerWriter } from "@heniochos/ledger";
import type { UnparkRequest } from "@heniochos/kernel";
import {
  type ComposedRun,
  type ComposedRunDeps,
  type ComposedRunRequest,
  referenceCodingDefinition,
  resumeComposedRun,
  startComposedRun,
} from "@heniochos/sdk";
import type { StartedRun } from "../src/defaults/composed-run.js";
import { resumeRun } from "../src/defaults/composed-resume.js";
import { type RunSandboxRequest, fenceRecorder } from "../src/defaults/run-sandbox.js";
import {
  type Backend,
  type Block,
  type Composed,
  type HostOptions,
  MODEL,
  ROUTE_PATH,
  backend,
  composed,
  depsOf,
  eventsOf,
  exchange,
  install,
  requestOf,
  seamsFor,
} from "./composed-support.js";

/** The drain's deadline, after every fixture clock's instant. */
const LATER = new Date(Date.UTC(2026, 0, 2)).toISOString();
const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
/** A run stopped before its resume: its world, backend, the commands it saw, and its request and deps. */
export interface Stopped {
  readonly label: string;
  readonly k: Composed;
  readonly b: Backend;
  readonly seen: unknown[];
  readonly request: ComposedRunRequest;
  readonly deps: ComposedRunDeps;
  readonly exit: unknown;
}
export interface StopOptions {
  readonly backend?: Parameters<typeof backend>[0];
  readonly host?: HostOptions;
  /** The request and deps as started, edited (a store wrap among them). */
  readonly edit?: (
    request: ComposedRunRequest,
    deps: ComposedRunDeps,
    k: Composed,
  ) => readonly [ComposedRunRequest, ComposedRunDeps];
  /** Called with the started run, before its exit; default: stopped `evicted` at the model request after `turns`. */
  readonly started?: (run: ComposedRun) => void;
  /** Waited for instead of the run's exit: a crashed host's run never exits. */
  readonly until?: Promise<unknown>;
  /** A crash leaves the run's lease to lapse, unreleased, so the next takeover reads it expired (T94n.1). */
  readonly lapse?: boolean;
  /** The starting composition's further imported secrets (T94n.3). */
  readonly env?: Readonly<Record<string, string>>;
}
/** Starts run `n`, its model answering `turns`, and stops it `evicted` as the next model request is sent. */
export async function evictedAfter(
  label: string,
  n: number,
  turns: readonly (readonly Block[])[],
  o: StopOptions = {},
): Promise<Stopped> {
  const k = await composed(label, o.env ? { env: o.env } : {});
  install(k.w, KINDS);
  k.script([...turns.map((t) => exchange(ROUTE_PATH, t)), exchange(ROUTE_PATH)]);
  const seen: unknown[] = [];
  const b = backend({ ...o.backend, seen });
  const base = requestOf(k.w, n, referenceCodingDefinition({ model: MODEL }));
  const host = depsOf(k, seamsFor({ history: [] }), b, o.host);
  const [request, deps] = o.edit ? o.edit(base, host, k) : [base, host];
  const started = await startComposedRun(request, deps);
  if (!started.ok) {
    throw new Error(JSON.stringify(started.error));
  }
  const run = started.value;
  let sent = 0;
  k.before = async () => {
    sent += 1;
    if (sent === turns.length + 1 && !o.started) {
      run.handle.stop("evicted");
    }
  };
  o.started?.(run);
  return { label, k, b, seen, request, deps, exit: await (o.until ?? run.handle.exit) };
}

export interface ResumeOptions {
  readonly host?: HostOptions;
  readonly deps?: (d: ComposedRunDeps) => ComposedRunDeps;
  /** The composition drained before this one (default: the start's). */
  readonly after?: Composed;
  /** Crashes this takeover's host before the first group it picks (`writersWith`). */
  readonly crash?: (group: readonly EventDraft[]) => boolean;
  readonly unpark?: UnparkRequest;
  /** The resuming composition's store clock: past a lapsed lease's expiry, its takeover reads `lease_expired`. */
  readonly clock?: NonNullable<Parameters<typeof composed>[1]>["clock"];
  /** The resuming composition's further imported secrets, as its start's (T94n.2b). */
  readonly env?: Readonly<Record<string, string>>;
  /** Given, the resume is `resumeRun`'s, the same build, and the resumed run with its approvals is handed here (T94n.2b). */
  readonly started?: (r: StartedRun) => void;
}
/** A resume of `s`'s run by a fresh composition over its world and backend: its exit and its events. */
export async function resumedBy(
  s: Stopped,
  turns: readonly (readonly Block[])[],
  o: ResumeOptions = {},
): Promise<{ readonly k: Composed; readonly exit: unknown; readonly events: EventEnvelope[] }> {
  await (o.after ?? s.k).c.drain(LATER);
  const k = await composed(s.label, {
    w: s.k.w,
    ...(o.clock ? { clock: o.clock } : {}),
    ...(o.env ? { env: o.env } : {}),
  });
  k.script([
    ...turns.map((t) => exchange(ROUTE_PATH, t)),
    exchange(ROUTE_PATH),
    exchange(ROUTE_PATH),
  ]);
  const fresh = depsOf(k, seamsFor({ history: [] }), s.b, o.host);
  const given = o.deps ? o.deps(fresh) : fresh;
  const crash = crashing(o.crash);
  const d = crash ? writersWith(given, crash.before, crash.crashed) : given;
  const unpark = o.unpark ? { unpark: o.unpark } : {};
  const resumed = o.started
    ? await resumeRun(s.request, d, unpark).then((r) =>
        r.ok ? (o.started?.(r.value), ok(r.value.run)) : r,
      )
    : await resumeComposedRun(s.request, d, unpark);
  if (!resumed.ok) {
    throw new Error(JSON.stringify(resumed.error));
  }
  // A run that exits before its crash point answers its exit, never a wait that cannot end.
  const exit = await (crash
    ? Promise.race([crash.until, resumed.value.handle.exit])
    : resumed.value.handle.exit);
  return { k, exit, events: await eventsOf(k, s.request.run as RunRef) };
}
/** A resume of `s`'s run by a fresh composition over its world and backend, answered as it is. */
export async function resumeOf(s: Stopped): Promise<{
  readonly k: Composed;
  readonly result: Awaited<ReturnType<typeof resumeComposedRun>>;
}> {
  await s.k.c.drain(LATER);
  const k = await composed(s.label, { w: s.k.w });
  const result = await resumeComposedRun(s.request, depsOf(k, seamsFor({ history: [] }), s.b));
  return { k, result };
}
/** A crash at the first group `at` picks, and the promise its host's crash settles. */
function crashing(at: ((group: readonly EventDraft[]) => boolean) | undefined) {
  if (!at) {
    return undefined;
  }
  let crashed = () => undefined as void;
  const until = new Promise<void>((r) => (crashed = r));
  let done = false;
  const before: BeforeAppend = (g) => (done || !at(g) ? "append" : ((done = true), "crash"));
  return { before, crashed, until };
}
/** Starts run `n` as `evictedAfter` does, and crashes its host before the first group `at` picks. */
export function crashedAt(
  label: string,
  n: number,
  turns: readonly (readonly Block[])[],
  at: (group: readonly EventDraft[]) => boolean,
  o: StopOptions = {},
): Promise<Stopped> {
  const crash = crashing(at) as NonNullable<ReturnType<typeof crashing>>;
  return evictedAfter(label, n, turns, {
    ...o,
    edit: (q, d, k) => {
      const [request, deps] = o.edit ? o.edit(q, d, k) : [q, d];
      return [request, writersWith(deps, crash.before, crash.crashed, o.lapse)];
    },
    started: o.started ?? (() => undefined),
    until: crash.until,
  });
}
/** Picks the settle of the first effect of `tool`: a crash there leaves it in doubt after its step ran. */
export function settleOf(tool: string) {
  let n: number | undefined;
  return (g: readonly EventDraft[]) => {
    n ??= intentOf(g, tool);
    return holds(g, "effects.effect.settled", n);
  };
}
/** Picks the marker of the first effect of `tool`: a crash there leaves it permitted and never dispatched. */
export function markerOf(tool: string) {
  let n: number | undefined;
  return (g: readonly EventDraft[]) => {
    n ??= intentOf(g, tool);
    return holds(g, "effects.effect.dispatched", n);
  };
}
/** Picks the first group holding a `kind` record: the consumption's (`budget.usage.consumed`), or a model call's `model.call.completed` (T94n.1). */
export const holding = (kind: string) => (g: readonly EventDraft[]) =>
  g.some((d) => d.kind === kind);

/**
 * Called with each group before the run's writer appends it. `crash` stops the writer's host there, as a
 * process that died mid-commit: the group is never appended, the writer never answers again, and its
 * lease is released, so the next takeover reads `released`, as after an eviction; with `lapse`, its lease
 * is left to lapse unrenewed instead, as after a host that died. It may first record through the run, as
 * an operator's revocation before the crash (T94n's re-dispatch case).
 */
export type BeforeAppend = (
  group: readonly EventDraft[],
) => "append" | "crash" | Promise<"append" | "crash">;
/** `deps` whose store wraps every run writer it opens (the header's and a takeover's) with `before`; `crashed` follows a crash. */
export function writersWith(
  deps: ComposedRunDeps,
  before: BeforeAppend,
  crashed: () => void = () => undefined,
  lapse = false,
): ComposedRunDeps {
  const wrap = (w: LedgerWriter) =>
    new Proxy(w, {
      get: (t, key) =>
        key === "append"
          ? async (group: readonly EventDraft[], ...rest: unknown[]) => {
              if ((await before(group)) === "crash") {
                if (lapse) {
                  t.lease.stop();
                } else {
                  await t.lease.release();
                }
                crashed();
                return new Promise(() => undefined);
              }
              return (t.append as (...a: unknown[]) => unknown)(group, ...rest);
            }
          : bound(t, key),
    });
  const bound = (t: object, key: string | symbol) => {
    const v: unknown = Reflect.get(t, key, t);
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
  };
  return {
    ...deps,
    composition: {
      ...deps.composition,
      store: () => {
        const s = deps.composition.store();
        if (!s.ok) {
          return s;
        }
        const ledger = new Proxy(s.value.ledger, {
          get: (t, key) =>
            key === "createRun" || key === "acquire"
              ? async (...a: unknown[]) => {
                  const r = await (
                    t[key] as (...x: unknown[]) => Promise<{ ok: boolean; value?: object }>
                  )(...a);
                  if (!r.ok || !r.value) {
                    return r;
                  }
                  return key === "createRun"
                    ? ok(wrap(r.value as LedgerWriter))
                    : ok({
                        ...r.value,
                        writer: wrap((r.value as { writer: LedgerWriter }).writer),
                      });
                }
              : bound(t, key),
        });
        return ok({ ...s.value, ledger });
      },
    },
  };
}
/** The effect ordinal of the first intent of `tool` in `group`, if any. */
export const intentOf = (group: readonly EventDraft[], tool: string): number | undefined =>
  (
    group.find(
      (d) =>
        d.kind === "effects.effect.intended" &&
        (d.payload as { tool?: { id?: string } }).tool?.id === tool,
    )?.scope as { effect?: number } | undefined
  )?.effect;
/** Whether `group` holds a draft of `kind` for effect `n`. */
export const holds = (group: readonly EventDraft[], kind: string, n: number | undefined) =>
  n !== undefined &&
  group.some((d) => d.kind === kind && (d.scope as { effect?: number } | undefined)?.effect === n);

/** A stand-in fence answering `confirmed`, its proof the record `record` answers for its body (T94n.3). */
const standIn = (record: (body: object) => Promise<RecordRef>): ComputeFence => ({
  stop: async (previous, target) => {
    const placements = target.placements;
    const proof = await record({
      previous: { holder: previous.holder, generation: previous.generation },
      placements,
      method: "process-group",
      stopped: 0,
      unaccounted: 0,
      confirmed: true,
      ms: 0,
    });
    const evidence = {
      subject: { ...previous, placement: placements[0] },
      mechanism: "process-tree",
      observedAt: new Date(Date.UTC(2026, 0, 1)).toISOString(),
      proof: [proof],
      coveredDescendants: [],
      keyHolders: [],
      keyReleaseProof: [],
      residual: [],
      externalEffects: [],
    };
    return { kind: "confirmed", evidence } as never;
  },
});
/** The stand-in fence's recording form: a schema-valid `sandbox.fence.applied` appended through the request's part sink, as `fenceRecorder` appends it, and `confirmed` with that record as its proof. */
export const recordingFence = (r: RunSandboxRequest): ComputeFence =>
  standIn(fenceRecorder(r.run, r.sink) as never);
/** Its uncommitted form: `confirmed`, with a proof that was never appended. */
export const uncommittedFence = (r: RunSandboxRequest): ComputeFence =>
  standIn(
    async () =>
      ({
        stream: { kind: "run", ref: r.run },
        seq: 1_000_000,
        hash: `sha256:${"0".repeat(64)}`,
      }) as never,
  );
