// A ledger over the memory store for T28's durable-count, takeover and intent cases (SD-080: a store
// suite takes ledger stores as devDependencies). `effects.effect.intended` and `effects.effect.dispatched`
// are registered, but their bodies and fields are T37's (SD-068); until T37 states them these cases
// state fixture fields, as T23 did for `kernel.strategy.bound` (D-T23-5), and the bodies are fixtures:
// the intent carries T28's `EffectDelivery` slice and the marker `{ attempt, fence }`. Synthetic values only.
import { type EventEnvelope, type KindSpec, type RunRef, type StoreScope, kindTable } from "@heniochos/contracts";
import type { EffectDelivery, EventDraft, RunHeader } from "@heniochos/contracts/run";
import { type LeaseHost, type LedgerWriter, type RunLedger, createLedger, createMemoryStore, loadKindRegistry } from "@heniochos/ledger";

export const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t28", storeEpoch: 0 } as StoreScope;
export const HEADER = { conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b", principal: "unknown", participantClass: "native", start: "started" } as RunHeader;
/** A hand-rolled loop's producer for the header kinds, and the `effects` part's for its own. */
export const PRODUCERS = [{ part: "_t28" }, { part: "effects" }] as const;
export const INTENDED = "effects.effect.intended";
export const DISPATCHED = "effects.effect.dispatched";
const H = (c: string) => `sha256:${c.repeat(64)}`;
export { ARGS } from "./specs.fixture.js";

/** The generated table, with T37's two kinds given fixture fields while they are unstated. */
export const fixtureTable = (): KindSpec[] =>
  kindTable.map((k) => (k.kind === DISPATCHED || k.kind === INTENDED) && k.maxBodyBytes === "unknown" ? ({ ...k, versions: [1], retention: "audit", contentSlots: [], maxBodyBytes: 4096, tier: "C0", intent: k.kind === INTENDED } as KindSpec) : k);

export const marker = (effect: number, attempt: number, fence: number): EventDraft => ({ kind: DISPATCHED, schema: { id: "heniochos/effects/dispatched@1", digest: H("d") }, scope: { effect }, payload: { attempt, fence } }) as unknown as EventDraft;
/** An intent whose body carries T28's delivery slice; the intent kind is unique per run and correlation id, the ordinal's text form. */
export const intended = (effect: number, delivery: EffectDelivery): EventDraft =>
  ({ kind: INTENDED, schema: { id: "heniochos/effects/intended@1", digest: H("e") }, scope: { effect }, payload: { correlationId: `e${effect}`, delivery } }) as unknown as EventDraft;

/** This host, pid `pid`, whose probe reports every other pid of the host dead: a takeover is `holder_dead` at once. */
export const host = (pid: number): LeaseHost => ({ process: { host: "host-1", pid, processStart: "2026-01-01T00:00:00.000Z" }, probe: (h) => (h.pid === pid ? { kind: "running" } : { kind: "gone" }) });

export interface Rig {
  readonly store: ReturnType<typeof createMemoryStore>;
  /** A ledger over the one store, as process `pid` of this host. */
  process(pid: number): RunLedger;
  run(): Promise<LedgerWriter>;
  /** Process `pid` takes the run over from a dead holder; the writer at the raised fence. */
  takeOver(run: RunRef, pid: number): Promise<LedgerWriter>;
  events(run: RunRef, kinds: readonly string[]): Promise<readonly EventEnvelope[]>;
}
export function rig(): Rig {
  const store = createMemoryStore({ scope: SCOPE });
  const process = (pid: number) => createLedger({}, { store, registry: loadKindRegistry({ table: fixtureTable() }), host: host(pid) });
  const first = process(1);
  return {
    store,
    process,
    async run() {
      const r = await first.createRun(HEADER, PRODUCERS);
      if (!r.ok) throw new Error(`createRun refused: ${r.error.code}`);
      return r.value;
    },
    async takeOver(run, pid) {
      const r = await process(pid).acquire(run, PRODUCERS);
      if (!r.ok) throw new Error(`takeover refused: ${r.error.code}`);
      return r.value.writer as LedgerWriter;
    },
    async events(run, kinds) {
      const out: EventEnvelope[] = [];
      for await (const e of first.reader.events(run, { kinds })) out.push(e);
      return out;
    },
  };
}

/** Appends `group` or throws with the refusal's code. */
export async function append(w: LedgerWriter, group: readonly EventDraft[]): Promise<void> {
  const r = await w.tryAppend(group);
  if (!r.ok) throw new Error(`append refused: ${r.error.code}${"reason" in r.error ? ` ${String(r.error.reason)}` : ""}`);
}
