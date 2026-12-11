/**
 * The headless client's dispatcher (SD-167; REQ-DX-320; U2 §5.2's signals, drain and broken pipe;
 * ADR-377). One per invocation, over the triggers its embedder binds on `HeadlessIO`, so the client
 * itself touches no `process` member and installs no handler:
 * - **The triggers** are the process's SIGINT and SIGTERM and its stdout's broken pipe, each reported
 *   through `fire`, and the expired `--wait-ms`, read on `io.clock` with the source's timer. The first
 *   one stops the observation wherever it waits; a signal after it exits at once, with no result.
 * - **The alarm** sleeps on the source's `Timer` and settles only once `io.clock` reads the deadline,
 *   so a timer that settles early is re-armed; with no source bound it is the host's timer.
 */
import { type contracts, kernel } from "@heniochos/sdk";

/** A trigger the embedder reports: its process's SIGINT or SIGTERM, or its stdout's broken pipe. */
export type HeadlessTrigger = "SIGINT" | "SIGTERM" | "pipe";
/** The embedder's trigger source, bound once per invocation. */
export interface HeadlessTriggers {
  /** Reports each trigger through `fire`, from the call until the returned function is called. */
  bind(fire: (trigger: HeadlessTrigger) => void): () => void;
  /** The alarm the expired wait and the drain bound sleep on, each read against `io.clock`. */
  readonly timer: kernel.Timer;
}
/** Why the observation stopped: a caught signal, the broken pipe, or the expired wait. */
export type HeadlessStop = HeadlessTrigger | "wait";
export type Signal = "SIGINT" | "SIGTERM";

/** One invocation's dispatcher. */
export interface Dispatch {
  /** Settles with the first stop. */
  readonly stopped: Promise<HeadlessStop>;
  /** Settles with a signal caught after the first stop: the invocation exits at once. */
  readonly again: Promise<Signal>;
  /** The first stop, once there is one. */
  readonly stop: HeadlessStop | undefined;
  /** True once a second signal came: nothing more is written. */
  readonly exited: boolean;
  /** Arms the expired wait: `ms` on `io.clock` from now. */
  expire(ms: number | undefined): void;
  /** Settles once `io.clock` reads `ms` past now, or when the dispatcher closes. */
  after(ms: number): Promise<void>;
  /** Unbinds the triggers and ends every alarm. */
  close(): void;
}

const isSignal = (t: HeadlessStop): t is Signal => t === "SIGINT" || t === "SIGTERM";

/** The dispatcher of one invocation over `io`'s clock and trigger source. */
export function dispatcher(io: {
  readonly clock: contracts.Clock;
  readonly triggers?: HeadlessTriggers;
}): Dispatch {
  const timer = io.triggers?.timer ?? kernel.hostTimer;
  const ended = new AbortController();
  let first: HeadlessStop | undefined;
  let exited = false;
  let stopWith = (_: HeadlessStop) => undefined as void;
  let againWith = (_: Signal) => undefined as void;
  const stopped = new Promise<HeadlessStop>((r) => (stopWith = r));
  const again = new Promise<Signal>((r) => (againWith = r));
  const fire = (t: HeadlessStop) => {
    if (first === undefined) {
      first = t;
      stopWith(t);
    } else if (isSignal(t)) {
      exited = true;
      againWith(t);
    }
  };
  async function after(ms: number) {
    const deadline = io.clock.now() + ms;
    for (let left = ms; left > 0 && !ended.signal.aborted; left = deadline - io.clock.now()) {
      await timer.sleep(left, ended.signal);
    }
  }
  const unbind = io.triggers?.bind(fire) ?? (() => undefined);
  return {
    stopped,
    again,
    get stop() {
      return first;
    },
    get exited() {
      return exited;
    },
    expire(ms) {
      if (ms !== undefined) {
        void after(ms).then(() => ended.signal.aborted || fire("wait"));
      }
    },
    after,
    close() {
      ended.abort();
      unbind();
    },
  };
}
