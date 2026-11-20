// A ledger over the memory store (or a store the caller opens, T73) for T28's durable-count, takeover
// and intent cases (SD-080: a store suite takes ledger stores as devDependencies). `effects.effect.intended` and `effects.effect.dispatched`
// run on the fields and bodies T37 states (D-T28-1): the intent carries T28's `EffectDelivery` and the
// marker `{ attempt, fence }`, each built by the gate's own drafts. Synthetic values only.
import type { ContentRef, EventEnvelope, RunRef, StoreScope } from "@heniochos/contracts";
import type {
  EffectDelivery,
  EffectProposal,
  EventDraft,
  RunHeader,
} from "@heniochos/contracts/run";
import { intendedDraft, markerDraft } from "@heniochos/effects";
import {
  type LeaseHost,
  type LedgerWriter,
  type RunLedger,
  type StoreAdapter,
  createLedger,
  createMemoryStore,
} from "@heniochos/ledger";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t28",
  storeEpoch: 0,
} as StoreScope;
export const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "unknown",
  participantClass: "native",
  start: "started",
} as RunHeader;
/** A hand-rolled loop's producer for the header kinds, and the `effects` part's for its own. */
export const PRODUCERS = [{ part: "_t28" }, { part: "effects" }] as const;
export const INTENDED = "effects.effect.intended";
export const DISPATCHED = "effects.effect.dispatched";
export { ARGS } from "./specs.fixture.js";

const args = {
  origin: { deployment: "dep-1", tenant: "ten-1", store: "store-t28", storeEpoch: 0 },
  erasureScope: "conversation:c-1",
  epoch: 0,
  digestDomain: "keyed-content@1",
  byteLength: 8,
};
export const marker = (effect: number, attempt: number, fence: number): EventDraft =>
  markerDraft(effect, { attempt, fence, deadline: "2026-01-01T00:01:00.000Z" });
/** An intent whose body carries T28's delivery record; the intent kind is unique per run and correlation id, the ordinal's text form. */
export const intended = (effect: number, delivery: EffectDelivery): EventDraft =>
  intendedDraft(
    effect,
    {
      tool: { id: "acme-tool", version: "1.0.0" },
      args: { ...args, digest: delivery.argsDigest } as unknown as ContentRef,
      timeoutMs: 60_000,
    } as EffectProposal,
    delivery,
  );

/** This host, pid `pid`, whose probe reports every other pid of the host dead: a takeover is `holder_dead` at once. */
export const host = (pid: number): LeaseHost => ({
  process: { host: "host-1", pid, processStart: "2026-01-01T00:00:00.000Z" },
  probe: (h) => (h.pid === pid ? { kind: "running" } : { kind: "gone" }),
});

export interface Rig {
  readonly store: StoreAdapter;
  /** A ledger over the one store, as process `pid` of this host. */
  process(pid: number): RunLedger;
  run(): Promise<LedgerWriter>;
  /** Process `pid` takes the run over from a dead holder; the writer at the raised fence. */
  takeOver(run: RunRef, pid: number): Promise<LedgerWriter>;
  events(run: RunRef, kinds: readonly string[]): Promise<readonly EventEnvelope[]>;
}
/** The rig over `store` (default: a fresh memory store; T73's kit also runs it over SQLite, D-T28-3). */
export function rig(store: StoreAdapter = createMemoryStore({ scope: SCOPE })): Rig {
  const process = (pid: number) => createLedger({}, { store, host: host(pid) });
  const first = process(1);
  return {
    store,
    process,
    async run() {
      const r = await first.createRun(HEADER, PRODUCERS);
      if (!r.ok) {
        throw new Error(`createRun refused: ${r.error.code}`);
      }
      return r.value;
    },
    async takeOver(run, pid) {
      const r = await process(pid).acquire(run, PRODUCERS);
      if (!r.ok) {
        throw new Error(`takeover refused: ${r.error.code}`);
      }
      return r.value.writer as LedgerWriter;
    },
    async events(run, kinds) {
      const out: EventEnvelope[] = [];
      for await (const e of first.reader.events(run, { kinds })) {
        out.push(e);
      }
      return out;
    },
  };
}

/** Appends `group` or throws with the refusal's code. */
export async function append(w: LedgerWriter, group: readonly EventDraft[]): Promise<void> {
  const r = await w.tryAppend(group);
  if (!r.ok) {
    throw new Error(
      `append refused: ${r.error.code}${"reason" in r.error ? ` ${String(r.error.reason)}` : ""}`,
    );
  }
}
