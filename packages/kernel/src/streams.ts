/**
 * The engine's subscriptions and their frames (spec §9.6 REQ-DX-208, REQ-DX-210, REQ-POS-309; U4 §3.3,
 * §5.3–§5.4): `runs/subscribe`, `runs/watch` and `approvals/watch` open a subscription, and the
 * in-process host pulls its frames (`frames`) and delivers them to its client as notifications.
 * - **Committed only.** An `event` frame is read from the run's committed record (its reader, re-read
 *   at each commit hint), never from a volatile path, so no observer sees a fact before its commit.
 *   Its envelope carries content by reference only, as the ledger stores it.
 * - **The closed set.** `delta` frames are the host's ephemeral metadata, and the approvals pushed to
 *   an `approvals/watch` client with its `eligible` flags, each tagged with the run's last committed
 *   cursor it follows; `replay_complete` once a run's replay caught up; `resync` for a cursor past the
 *   run's head; `heartbeat` on the host's beat; `end` after a run's terminal event.
 * - **Bounded.** Each subscription holds at most `queue` undelivered frames. Past `slowAt` it is sent
 *   `slow`; on overflow its undelivered frames are dropped, and it is sent `evicted` with the cursor
 *   of the last event it was delivered, from which a new subscription replays the rest (INJ-01r).
 */
import {
  type CallOptions,
  type EventSeq,
  type RunRef,
  RUN_OUTCOMES,
  canonicalize,
  refusal,
} from "@heniochos/contracts";
import type {
  EngineCall,
  EngineFrame,
  EngineHandled,
  EngineHandler,
  EnginePrincipal,
} from "@heniochos/contracts/engine";
import type { ApprovalMethods } from "./approvals.js";
import { type RecordWatch, refused, runKey, value } from "./methods.js";

const TERMINAL: ReadonlySet<string> = new Set(RUN_OUTCOMES.map((o) => `ledger.run.${o}`));
/** A subscription's default bound: 256 undelivered frames, with `slow` sent past half of it. */
export const STREAM_QUEUE = 256;

export interface StreamConfig {
  readonly queue?: number;
  readonly slowAt?: number;
}
export interface StreamDeps extends RecordWatch {
  /** The runs `runs/watch` and `approvals/watch` cover for the principal (T94 binds the listing). */
  runs(principal: EnginePrincipal, options?: CallOptions): Promise<readonly RunRef[]>;
  /** The approvals pushed to an `approvals/watch` client (`approvalMethods`' `views`). */
  readonly approvals?: Pick<ApprovalMethods, "views">;
}
export interface Streams {
  readonly methods: Readonly<
    Record<"runs/subscribe" | "runs/watch" | "approvals/watch", EngineHandler>
  >;
  /** The subscription's frames in order, until it ends or is closed or evicted. */
  frames(subscription: string): AsyncIterable<EngineFrame>;
  /** An ephemeral delta for every subscriber of `run`, never stored; content by reference only. */
  delta(run: RunRef, body: Readonly<Record<string, unknown>>): void;
  /** The host's heartbeat, to every open subscription. */
  heartbeat(): void;
  /** Ends a subscription whose client detached; its undelivered frames are dropped. */
  close(subscription: string): void;
}

type Cursor = { readonly run: RunRef; readonly seq: number };
/** A frame of the closed set before its subscription is named. */
type Unnamed<F> = F extends unknown ? Omit<F, "subscription"> : never;
type FrameBody = Unnamed<EngineFrame>;
interface Subscription {
  readonly id: string;
  readonly queue: EngineFrame[];
  /** Each run's last committed cursor read, and its last one delivered. */
  readonly read: Map<string, Cursor>;
  readonly delivered: Map<string, Cursor>;
  runs: number;
  isSlow: boolean;
  isDone: boolean;
  wakeReader: (() => void) | undefined;
  readonly stopped: AbortController;
  /** Settles once the subscription ends: every wait races it, so none outlives the subscription. */
  readonly over: Promise<void>;
}

/** Creates the subscription methods and their frame queues over the runs' committed record. */
export function createStreams(config: StreamConfig, deps: StreamDeps): Streams {
  const limit = config.queue ?? STREAM_QUEUE;
  const slowAt = config.slowAt ?? Math.floor(limit / 2);
  const subs = new Map<string, Subscription>();
  let opened = 0;

  const notify = (s: Subscription) => {
    const w = s.wakeReader;
    s.wakeReader = undefined;
    w?.();
  };
  const finish = (s: Subscription) => {
    s.isDone = true;
    s.stopped.abort();
    notify(s);
  };
  /** Queues a frame of the closed set; an overflow evicts the subscription at its last delivered cursor. */
  function push(s: Subscription, frame: FrameBody, run?: RunRef) {
    if (s.isDone) {
      return;
    }
    if (s.queue.length >= limit) {
      if (!run) {
        // A heartbeat is droppable: a full queue already tells the client nothing is lost yet.
        return;
      }
      const at = s.delivered.get(runKey(run)) ?? { run, seq: 0 };
      // The undelivered frames are dropped, but not the client's `slow` warning before them.
      s.queue.splice(0, s.queue.length, ...s.queue.filter((f) => f.type === "slow"));
      s.queue.push({ type: "evicted", subscription: s.id, resumeFrom: at } as EngineFrame);
      finish(s);
      return;
    }
    s.queue.push({ ...frame, subscription: s.id } as EngineFrame);
    if (!s.isSlow && s.queue.length >= slowAt) {
      s.isSlow = true;
      s.queue.push({ type: "slow", subscription: s.id } as EngineFrame);
    }
    notify(s);
  }
  const hint = (s: Subscription, run: RunRef, after: number) =>
    Promise.race([
      Promise.resolve()
        .then(() => deps.wake(run, after, { signal: s.stopped.signal }))
        .catch(() => undefined),
      s.over,
    ]);

  /** Replays `run`'s committed events after `from`, then follows its commits until its terminal event. */
  async function follow(s: Subscription, run: RunRef, from: number) {
    const key = runKey(run);
    const head = await deps.reader.head(run);
    let at = from;
    if (from > head.seq) {
      // A cursor past the head is from another store, or a store restored to an earlier head.
      push(s, { type: "resync", reason: "store_changed", resumeFrom: { run, seq: head.seq } }, run);
      at = head.seq;
    }
    s.read.set(key, { run, seq: at });
    for (let isReplay = true; !s.isDone; isReplay = false) {
      const after = at > 0 ? { after: at as EventSeq } : {};
      for await (const e of deps.reader.events(run, { ...after, signal: s.stopped.signal })) {
        at = e.seq;
        s.read.set(key, { run, seq: at });
        push(s, { type: "event", cursor: { run, seq: at }, event: e }, run);
        if (TERMINAL.has(e.kind)) {
          push(s, { type: "end", reason: e.kind.slice("ledger.run.".length) }, run);
          return;
        }
      }
      if (isReplay) {
        push(s, { type: "replay_complete", cursor: { run, seq: at } }, run);
      }
      await hint(s, run, at);
    }
  }
  /** Pushes `run`'s approvals as `principal` sees them, each time the list changes after a commit. */
  async function approvalsOf(s: Subscription, principal: EnginePrincipal, run: RunRef) {
    let last: string | undefined;
    while (!s.isDone) {
      const at = (await deps.reader.head(run)).seq;
      const listed = await deps.approvals?.views(principal, run);
      const text = listed?.ok ? canonicalize(listed.value) : undefined;
      if (listed?.ok && text?.ok && text.value !== last) {
        last = text.value;
        const delta = { approvals: listed.value };
        push(s, { type: "delta", after: { run, seq: at }, delta }, run);
      }
      await hint(s, run, at);
    }
  }
  function open(runs: readonly RunRef[], start: (s: Subscription, run: RunRef) => Promise<void>) {
    opened += 1;
    const stopped = new AbortController();
    const over = new Promise<void>((done) => {
      stopped.signal.addEventListener("abort", () => done(), { once: true });
    });
    const s: Subscription = {
      id: `subscription-${opened}`,
      queue: [],
      read: new Map(),
      delivered: new Map(),
      runs: runs.length,
      isSlow: false,
      isDone: runs.length === 0,
      wakeReader: undefined,
      stopped,
      over,
    };
    subs.set(s.id, s);
    for (const run of runs) {
      const ran = start(s, run).catch(() => {
        // A read that fails ends the run's part of the subscription; the client resubscribes.
        push(s, { type: "resync", reason: "history_unavailable" }, run);
      });
      void ran.then(() => {
        s.runs -= 1;
        if (s.runs === 0 && !s.isDone) {
          finish(s);
        }
      });
    }
    return value({ subscription: s.id });
  }

  async function subscribe(call: EngineCall): Promise<EngineHandled> {
    const p = call.params as { runs: readonly RunRef[]; from?: readonly Cursor[] };
    for (const run of p.runs) {
      if ((await deps.reader.head(run)).kind === "empty") {
        return refused("not_found", "the store holds no committed event of a run", ["runs"]);
      }
    }
    const from = (run: RunRef) => p.from?.find((c) => runKey(c.run) === runKey(run))?.seq ?? 0;
    return open(p.runs, (s, run) => follow(s, run, from(run)));
  }

  return Object.freeze({
    methods: Object.freeze({
      "runs/subscribe": subscribe,
      async "runs/watch"(call: EngineCall, options?: CallOptions) {
        const runs = await deps.runs(call.principal as EnginePrincipal, options);
        const heads = await Promise.all(runs.map((r) => deps.reader.head(r, options)));
        // A watch follows each run from its head now: what changes, not its history.
        return open(runs, (s, run) => follow(s, run, heads[runs.indexOf(run)]?.seq ?? 0));
      },
      async "approvals/watch"(call: EngineCall, options?: CallOptions) {
        if (!deps.approvals) {
          return {
            kind: "unavailable",
            refusal: refusal("feature_unavailable", "no approvals are bound to this engine"),
          } as EngineHandled;
        }
        const principal = call.principal as EnginePrincipal;
        const runs = await deps.runs(principal, options);
        return open(runs, (s, run) => approvalsOf(s, principal, run));
      },
    }),
    async *frames(subscription: string) {
      const s = subs.get(subscription);
      while (s) {
        const frame = s.queue.shift();
        if (frame) {
          if (frame.type === "event") {
            s.delivered.set(runKey(frame.cursor.run as RunRef), frame.cursor as Cursor);
          }
          yield frame;
          continue;
        }
        if (s.isDone) {
          subs.delete(subscription);
          return;
        }
        await new Promise<void>((ready) => (s.wakeReader = ready));
      }
    },
    delta(run: RunRef, body: Readonly<Record<string, unknown>>) {
      for (const s of subs.values()) {
        const at = s.read.get(runKey(run));
        if (at) {
          push(s, { type: "delta", after: at, delta: body }, run);
        }
      }
    },
    heartbeat() {
      for (const s of subs.values()) {
        push(s, { type: "heartbeat" });
      }
    },
    close(subscription: string) {
      const s = subs.get(subscription);
      if (s) {
        s.queue.length = 0;
        finish(s);
        subs.delete(subscription);
      }
    },
  });
}
