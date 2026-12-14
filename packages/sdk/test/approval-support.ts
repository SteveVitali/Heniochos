// T94j's approval-flow fixtures (deliverables 5 to 9; ADR-316, ADR-317), over T94c's composed world
// (`composed-support`): the host's user layer asks for one program in the workspace, the run starts
// through `startRun` with an approval route (`channel`) unless a case removes it, and the run's clock and
// timer are injected together, the clock at the host's time plus an offset the case moves, the timer's
// sleeps settling only when the case fires them. Waits follow the store's commit notifications; no case
// sleeps on the wall clock. Fake credentials only; no network; every root is temporary.
import type { Clock, EventEnvelope, Refusal, Result, RunRef } from "@heniochos/contracts";
import type { ApprovalView, AuthenticatedSubmission } from "@heniochos/contracts/authority";
import type { LocalIdentity } from "@heniochos/authority";
import type { Timer } from "@heniochos/kernel";
import {
  type ComposedRunDeps,
  type ComposedRunRequest,
  type PublishedDefinition,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import { type BuildOptions, type StartedRun, startRun } from "../src/defaults/composed-run.js";
import { resumeRun } from "../src/defaults/composed-resume.js";
import {
  type Backend,
  type Block,
  type Composed,
  type HostOptions,
  MODEL,
  ROUTE_PATH,
  backend,
  command,
  depsOf,
  eventsOf,
  exchange,
  install,
  composed,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import { SCOPE } from "./live-support.js";

/** The program the host's user layer asks for: its call's decision is an `ask`. */
export const ASKED = "/fixture/bin/asked";
/** The reference coding definition's component kinds, installed so the host reads their digests. */
export const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);

/** Each world's clock and timer: the store's records and the run share the clock. */
const times = new WeakMap<Composed, ControlledTime>();
/** A composed world with the reference definition's packages installed, its store on the runs' clock, and `env`'s further imported secrets (T94n.2b). */
export async function approvalWorld(
  label: string,
  o: { readonly env?: Readonly<Record<string, string>> } = {},
): Promise<Composed> {
  const time = controlledTime();
  const k = await composed(label, { clock: time.clock, ...(o.env ? { env: o.env } : {}) });
  install(k.w, KINDS);
  times.set(k, time);
  return k;
}
/** `o`, its user layer also asking for `ASKED` in the workspace. */
export const asking = (k: Pick<Composed, "w">, o: HostOptions = {}): HostOptions => ({
  ...o,
  grants: [...(o.grants ?? []), { ...command(k, ASKED), mode: "ask" }],
});

/** The run's clock and timer, injected together: the clock moves only by `advance`, a sleep settles only on `fire`. */
export interface ControlledTime {
  readonly clock: Clock;
  readonly timer: Timer;
  advance(ms: number): void;
  fire(): void;
}
export function controlledTime(): ControlledTime {
  let offset = 0;
  const sleeping = new Set<() => void>();
  return {
    clock: { now: () => Date.now() + offset },
    timer: {
      sleep: (_ms, signal) =>
        new Promise<void>((resolve) => {
          if (signal?.aborted) {
            resolve();
            return;
          }
          const done = () => {
            sleeping.delete(done);
            signal?.removeEventListener("abort", done);
            resolve();
          };
          sleeping.add(done);
          signal?.addEventListener("abort", done, { once: true });
        }),
    },
    advance: (ms) => void (offset += ms),
    fire: () => {
      for (const done of [...sleeping]) {
        done();
      }
    },
  };
}

/** One started run of the approval cases, with what a case answers it through. */
export interface ApprovalRun {
  readonly k: Composed;
  readonly run: RunRef;
  readonly started: StartedRun;
  readonly identity: LocalIdentity;
  readonly b: Backend;
  readonly time: ControlledTime;
  /** The start's request and deps, which a resume takes again. */
  readonly request: ComposedRunRequest;
  readonly deps: ComposedRunDeps;
  exit(): Promise<{ readonly outcome?: Record<string, unknown>; readonly kind?: string }>;
}
/** How one approval run differs: its route, its host, its backend, its definition, and its request. */
export interface ApprovalOptions {
  readonly channel?: boolean;
  readonly host?: HostOptions;
  readonly backend?: Parameters<typeof backend>[0];
  /** The backend as the run takes it: the MCP cases give its handles their interactive stand-in (T94n.5b). */
  readonly wrap?: (b: Backend) => Backend;
  readonly definition?: PublishedDefinition;
  readonly time?: ControlledTime;
  readonly edit?: (
    request: ComposedRunRequest,
    deps: ComposedRunDeps,
  ) => readonly [ComposedRunRequest, ComposedRunDeps];
  /** The run's further build options, the flow probe among them (T94l.1). */
  readonly build?: BuildOptions;
}
/** Starts run `n` over `k`, its model answering `turns` in order and then "Done", with an approval route unless `channel` is false. */
export async function startAsking(
  k: Composed,
  n: number,
  turns: readonly (readonly Block[])[],
  o: ApprovalOptions = {},
): Promise<ApprovalRun> {
  k.script([
    ...turns.map((t) => exchange(ROUTE_PATH, t)),
    exchange(ROUTE_PATH),
    exchange(ROUTE_PATH),
  ]);
  const time = o.time ?? times.get(k) ?? controlledTime();
  const b = (o.wrap ?? ((x: Backend) => x))(backend(o.backend));
  const definition = o.definition ?? referenceCodingDefinition({ model: MODEL });
  const base = requestOf(k.w, n, definition);
  const host = depsOf(k, seamsFor({ history: [] }), b, asking(k, o.host));
  const deps0 = { ...host, clock: time.clock, timer: time.timer };
  const [request, deps] = o.edit ? o.edit(base, deps0) : [base, deps0];
  const started = await startRun(request, deps, {
    ...o.build,
    channel: () => o.channel !== false,
  });
  if (!started.ok) {
    throw new Error(`not started: ${JSON.stringify(started.error)}`);
  }
  const s = started.value;
  return {
    k,
    run: request.run,
    started: s,
    identity: deps.identity as LocalIdentity,
    b,
    time,
    request,
    deps,
    exit: async () =>
      (await s.run.handle.exit) as {
        readonly outcome?: Record<string, unknown>;
        readonly kind?: string;
      },
  };
}
/** Resumes `r`'s run by a fresh build over the same store (`resumeRun`) with `build`, its model answering `turns`, then "Done". */
export async function resumeAsking(
  r: ApprovalRun,
  turns: readonly (readonly Block[])[],
  o: { readonly channel?: boolean; readonly build?: BuildOptions } = {},
): Promise<ApprovalRun> {
  r.k.script([
    ...turns.map((t) => exchange(ROUTE_PATH, t)),
    exchange(ROUTE_PATH),
    exchange(ROUTE_PATH),
  ]);
  const resumed = await resumeRun(r.request, r.deps, {
    ...o.build,
    channel: () => o.channel !== false,
  });
  if (!resumed.ok) {
    throw new Error(`not resumed: ${JSON.stringify(resumed.error)}`);
  }
  const s = resumed.value;
  return {
    ...r,
    started: s,
    exit: async () =>
      (await s.run.handle.exit) as {
        readonly outcome?: Record<string, unknown>;
        readonly kind?: string;
      },
  };
}

/** The run's committed events once `done` holds of them, read again at each of the store's commit notifications, or once the run has exited. */
export async function until(
  r: Pick<ApprovalRun, "k" | "run" | "exit">,
  done: (events: readonly EventEnvelope[]) => boolean,
): Promise<readonly EventEnvelope[]> {
  const store = r.k.c.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  let exited = false;
  const ended = r.exit().then(
    () => void (exited = true),
    () => void (exited = true),
  );
  for (;;) {
    let off = () => undefined as void;
    const next = new Promise<void>((resolve) => {
      off = store.value.ledger.onCommit(() => resolve());
    });
    const events = await eventsOf(r.k, r.run);
    if (done(events) || exited) {
      off();
      return events;
    }
    await Promise.race([next, ended]);
    off();
  }
}
/** Whether the run has suspended, its turn closed `awaiting_decision`. */
export const suspended = (events: readonly EventEnvelope[]) =>
  events.some((e) => e.kind === "ledger.run.suspended");

/** The owner's auth session, its credential for the run's approval methods. */
export function sessionOf(r: Pick<ApprovalRun, "identity">): unknown {
  const s = r.identity.openAuthSession();
  if (!s.ok) {
    throw new Error(s.error.code);
  }
  return s.value;
}
/** The run's approvals as its mediator lists them to `credential`. */
export async function listed(
  r: Pick<ApprovalRun, "started">,
  credential: unknown,
): Promise<Result<readonly ApprovalView[], Refusal>> {
  const a = r.started.approvals();
  if (!a) {
    throw new Error("the run's approvals are not built");
  }
  return a.mediator.list(credential);
}
/** A submission answering `view`, its binding the view's unless `binding` is given. */
export const submissionOf = (
  view: Pick<ApprovalView, "approval" | "binding">,
  o: { readonly approve?: boolean; readonly scope?: string; readonly binding?: string } = {},
): AuthenticatedSubmission =>
  ({
    approval: { scope: SCOPE, id: view.approval },
    binding: o.binding ?? view.binding,
    request: {
      domain: "scoped-request@1",
      scope: SCOPE,
      epoch: 1,
      digest: `hmac-sha256:${"2".repeat(64)}`,
    },
    choice: { approve: o.approve ?? true, scope: o.scope ?? "once" },
  }) as unknown as AuthenticatedSubmission;
/** Answers the run's one pending approval through its mediator, under the owner's session. */
export async function answerPending(
  r: Pick<ApprovalRun, "started" | "identity">,
  o: Parameters<typeof submissionOf>[1] & { readonly operation?: string } = {},
): Promise<{ readonly view: ApprovalView; readonly answer: unknown }> {
  const session = sessionOf(r);
  const views = await listed(r, session);
  const view = views.ok ? views.value.find((v) => v.state === "pending") : undefined;
  if (!view) {
    throw new Error("no approval is pending");
  }
  const a = r.started.approvals();
  return {
    view,
    answer: await a?.mediator.answer(session, o.operation ?? "op-1", submissionOf(view, o)),
  };
}
/** The committed events of `kind`. */
export const kindsOf = (events: readonly EventEnvelope[], kind: string) =>
  events.filter((e) => e.kind === kind);
/** The commit group `e` belongs to, by its envelope's `commit`. */
export const groupOf = (events: readonly EventEnvelope[], e: EventEnvelope | undefined) =>
  events.filter((x) => x.commit === e?.commit).map((x) => x.kind);
