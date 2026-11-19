// T40's settlement rig: the run's terminal event as the closing group carries it, a sink over the
// subject's recovery stream bound to that event (what the composer binds as `EffectGateDeps.recovery`),
// and the producers a run that closes needs (`ledger` owns the terminal kinds). Synthetic values only.
import type { EventEnvelope, RecordRef, StreamRef } from "@heniochos/contracts";
import type { EventDraft, EventSink } from "@heniochos/contracts/run";
import { HEADER_SCHEMAS } from "@heniochos/ledger";
import { type GateRig, PRODUCERS } from "./gate.fixture.js";
import { HEADER } from "./ledger.fixture.js";

/** The producers of a run whose gate also commits its terminal event (and a fence's `sandbox` record). */
export const CLOSING = [...PRODUCERS, { part: "ledger" }, { part: "sandbox" }] as const;
/** `ledger.run.completed` with T5's terminal outcome body. */
export const completed = (): EventDraft =>
  ({
    kind: "ledger.run.completed",
    schema: HEADER_SCHEMAS.terminal,
    payload: {
      kind: "completed",
      reason: "answered",
      cause: "subject",
      verification: { required: false, status: "not-run" },
    },
  }) as unknown as EventDraft;

/** The run's last committed event. */
export async function lastEvent(r: GateRig): Promise<EventEnvelope> {
  return (await r.events()).at(-1) as EventEnvelope;
}
/** A sink over `r`'s recovery stream, bound to its terminal event `terminal`; `read` lists what it holds. */
export function recoverySink(
  r: GateRig,
  terminal: RecordRef,
): EventSink & { readonly stream: StreamRef; read(): Promise<readonly EventEnvelope[]> } {
  const run = r.writer.run;
  const stream = {
    kind: "recovery",
    ref: {
      scope: run.scope,
      stream: "recovery-1",
      subject: run,
      terminal: { run, seq: terminal.seq, hash: terminal.hash },
    },
  } as StreamRef;
  return {
    stream,
    async append(group) {
      const expected = (await r.store.state(stream)).head;
      const done = await r.ledger.transact([{ to: { stream, expected }, group }], {
        producers: CLOSING,
        conversation: HEADER.conversation,
      });
      if (!done.ok) {
        throw Object.assign(new Error("recovery append refused"), { code: done.error.error.code });
      }
      return done.value[0] as never;
    },
    async read() {
      const out: EventEnvelope[] = [];
      for await (const e of r.store.read(stream, {})) {
        out.push(e);
      }
      return out;
    },
  };
}
