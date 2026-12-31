// T103's IPC request gate (ADR-432): an engine child's model requests decided in the job process.
// - **The child's half** (`gatedClient`) asks over its IPC channel before each request, naming its
//   replicate, and waits for the answer: granted, it streams and then says it is done; refused, the
//   refusal reaches its slot typed. It counts what it sent.
// - **The job's half** (`serveGate`) runs each ask through the job process's `Lv01Pacer`'s counted
//   client (T101), so the pacer opens and paces the steps and T100c's `LegRun.request` decides it, as in
//   process: one model request at a time, a concurrent one refused and stopping the job, never queued. A
//   granted request stays open until its child says it is done or its channel closes, so a killed
//   child's request is ended and the job's count is back to zero before the next child asks.
//   A request its child has said is done is counted closed some turns later. One that arrives before then,
//   as both do in one tick of a busy job, waits for that close alone (T105h, ADR-466).
import { randomUUID } from "node:crypto";
import { contracts, type contractsModel } from "@heniochos/sdk";
import type { Lv01Pacer } from "./lv01.js";

const PART = "reference-agent";
/** One gate message: the child asks, the job grants or refuses, the child ends its request. */
export type GateMessage =
  | { readonly gate: "request"; readonly id: string; readonly replicate: number | null }
  | { readonly gate: "granted"; readonly id: string }
  | { readonly gate: "refused"; readonly id: string; readonly refusal: contracts.Refusal }
  | { readonly gate: "done"; readonly id: string };
/** An IPC endpoint: a child's `process`, or the job's `ChildProcess`. */
export interface GateChannel {
  readonly connected?: boolean;
  send(message: GateMessage): unknown;
  on(event: "message", listener: (message: GateMessage) => void): unknown;
  once(event: "disconnect", listener: () => void): unknown;
}

/** The job's half over `child`: each ask through `pacer`; `granted.n` counts the requests it let through. */
export function serveGate(child: GateChannel, pacer: Lv01Pacer, granted: { n: number }) {
  const lost = new Promise<void>((resolve) => child.once("disconnect", resolve));
  const ends = new Map<string, () => void>();
  const send = (m: GateMessage) => void (child.connected && child.send(m));
  /** Each request's close in the job's count; and those of the requests their child has said are done. */
  const closes = new Map<string, Promise<unknown>>();
  const closing = new Set<Promise<unknown>>();
  /** How often the child's requests were ended: a request that waited past one opens nothing. */
  let ended = 0;
  child.once("disconnect", () => (ended += 1));
  child.on("message", (m) => {
    if (m?.gate === "done") {
      const close = closes.get(m.id);
      if (close) {
        closing.add(close);
        void close.finally(() => closing.delete(close));
      }
      return ends.get(m.id)?.();
    }
    if (m?.gate !== "request") {
      return;
    }
    if (closing.size === 0) {
      return ask(m);
    }
    const at = ended;
    void Promise.allSettled(closing).then(() => {
      if (at === ended) {
        return ask(m);
      }
      const why = contracts.refusal("not_admitted", "the child's requests were ended", ["gate"]);
      send({ gate: "refused", id: m.id, refusal: why });
    });
  });
  const ask = (m: Extract<GateMessage, { gate: "request" }>) => {
    const done = new Promise<void>((resolve) => ends.set(m.id, resolve));
    const proxy: contractsModel.ModelClient = {
      capabilities: () => {
        throw new Error("the gate's proxy only streams");
      },
      estimate: () => {
        throw new Error("the gate's proxy only streams");
      },
      // Streams nothing: the request is the child's, and this stays open until it is done or gone.
      stream: () =>
        ({
          [Symbol.asyncIterator]: () => ({
            next: async () => {
              granted.n += 1;
              send({ gate: "granted", id: m.id });
              await Promise.race([done, lost]);
              return { done: true, value: undefined };
            },
          }),
        }) as unknown as ReturnType<contractsModel.ModelClient["stream"]>,
    };
    const it = pacer.counted(m.replicate ?? undefined, proxy).stream({} as never, {} as never);
    const close = it[Symbol.asyncIterator]()
      .next()
      .then(
        () => ends.delete(m.id),
        (e: unknown) => {
          ends.delete(m.id);
          const why = contracts.refusal("not_admitted", "the job's gate failed", ["gate"]);
          send({
            gate: "refused",
            id: m.id,
            refusal: (e as contracts.RefusedError).refusal ?? why,
          });
        },
      )
      .finally(() => closes.delete(m.id));
    closes.set(m.id, close);
  };
  /** T103b (ADR-435): ends each request `child` has open, as its channel's close would (a stopped child's). */
  return {
    end: () => {
      ended += 1;
      [...ends.values()].forEach((finish) => finish());
    },
  };
}

/** What a child's gated requests came to: how many it sent, and each refusal it was answered. */
export interface GateTally {
  sent: number;
  readonly refused: contracts.Refusal[];
}
/** The child's half: `client`, each request asked of the job over `channel` first, in `tally`. */
export function gatedClient(
  r: number | undefined,
  client: contractsModel.ModelClient,
  tally: GateTally,
  channel: GateChannel = process as unknown as GateChannel,
): contractsModel.ModelClient {
  const waiting = new Map<string, (m: GateMessage) => void>();
  channel.on("message", (m) => waiting.get(m?.id)?.(m));
  return {
    capabilities: (m, o) => client.capabilities(m, o),
    estimate: (q) => client.estimate(q),
    async *stream(request, call, options) {
      const id = randomUUID();
      const answer = await new Promise<GateMessage>((resolve) => {
        waiting.set(id, resolve);
        channel.send({ gate: "request", id, replicate: r ?? null });
      });
      waiting.delete(id);
      if (answer.gate === "refused") {
        tally.refused.push(answer.refusal);
        throw new contracts.RefusedError(PART, answer.refusal);
      }
      tally.sent += 1;
      try {
        yield* client.stream(request, call, options);
      } finally {
        channel.send({ gate: "done", id });
      }
    },
  };
}
