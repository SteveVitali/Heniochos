// T42's rig: ledgers over one memory store as processes of one host, on fixture time (no test waits
// on a clock), with a probe that reports the pids a test marks dead. The approval request is T30's
// stated body; content references are synthetic unless a test captures through the test-only port.
// Synthetic values only.
import type { ContentRef, RunRef, StoreScope } from "@heniochos/contracts";
import type { EventDraft, RunHeader, WaitCounters } from "@heniochos/contracts/run";
import {
  type FixtureTime,
  type LeaseHost,
  type LedgerWriter,
  type RunLedger,
  HEADER_SCHEMAS,
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  fixtureTime,
} from "@heniochos/ledger";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t42",
  storeEpoch: 0,
} as StoreScope;
export const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "unknown",
  participantClass: "native",
  start: "started",
} as RunHeader;
export const PRODUCERS = [{ part: "ledger" }, { part: "authority" }, { part: "_t42" }] as const;
export const COUNTERS: WaitCounters = {
  activeMs: 61_000,
  steps: 3,
  modelCalls: 2,
  effects: 1,
  consumed: { model_calls: "2", "money:USD": "15" },
} as unknown as WaitCounters;
const hex = (c: string) => c.repeat(64);
export const cref = (c: string): ContentRef =>
  ({
    origin: SCOPE,
    erasureScope: "conversation:c-1",
    epoch: 0,
    digest: `hmac-sha256:${hex(c)}`,
    digestDomain: "keyed-content@1",
    byteLength: 16,
  }) as unknown as ContentRef;

/** `authority.approval.requested` for `effect`, deadline `deadline` (T30's stated body). */
export const approvalDraft = (
  run: RunRef,
  effect: number,
  deadline: string,
  preview: ContentRef = cref("f"),
): EventDraft =>
  ({
    kind: "authority.approval.requested",
    schema: {
      id: "heniochos/authority/approval-requested@1",
      digest: "sha256:0e0975e2056214ccef2fc6b4a3052db1aef48c8516bdb08bb9f52ee309fcb297",
    },
    scope: { effect },
    payload: {
      approval: `ap-${effect}`,
      effect: { run, ordinal: effect },
      approvalClass: "routine",
      deadline,
      preview,
      requirements: cref("9"),
      requirementDigest: `sha256:${hex("c")}`,
      argsDigest: `hmac-sha256:${hex("a")}`,
      offeredScopes: ["once"],
    },
  }) as unknown as EventDraft;
export const parkedDraft = (): EventDraft =>
  ({
    kind: "ledger.run.parked",
    schema: {
      id: "heniochos/ledger/run-parked@1",
      digest: "sha256:6ba1b0ffcf97724d647a6babb33feb00b04d87d6f58b1d02408bca766bca5dc5",
    },
    payload: { resumesWithoutProgress: 5, maxResumesWithoutProgress: 5 },
  }) as unknown as EventDraft;
export const cancelledDraft = (): EventDraft =>
  ({
    kind: "ledger.run.cancelled",
    schema: HEADER_SCHEMAS.terminal,
    payload: { kind: "cancelled", by: "principal", reason: cref("7"), cause: "operator" },
  }) as unknown as EventDraft;

export interface Rig {
  readonly time: FixtureTime;
  readonly store: StoreAdapter;
  /** The pids this host's probe reports gone. */
  readonly dead: Set<number>;
  /** A ledger over the one store, as process `pid` of this host. */
  process(pid: number): RunLedger;
  /** A run created by process `pid`, optionally a child of `parent`. */
  run(pid: number, parent?: RunRef): Promise<LedgerWriter>;
  head(run: RunRef): Promise<number>;
}
export function rig(): Rig {
  const time = fixtureTime(Date.parse("2026-11-01T00:00:00.000Z"));
  const store = createMemoryStore({ scope: SCOPE }, { clock: time.clock });
  const dead = new Set<number>();
  const host = (pid: number): LeaseHost => ({
    process: { host: "host-1", pid, processStart: "2026-01-01T00:00:00.000Z" },
    probe: (h) => (dead.has(h.pid) ? { kind: "gone" } : { kind: "running" }),
  });
  const process = (pid: number) =>
    createLedger(
      { leaseMs: 30_000 },
      { store, host: host(pid), clock: time.clock, timers: time.timers },
    );
  return {
    time,
    store,
    dead,
    process,
    async run(pid, parent) {
      const r = await process(pid).createRun(
        { ...HEADER, ...(parent ? { parent: { run: parent.run } } : {}) } as RunHeader,
        PRODUCERS,
      );
      if (!r.ok) {
        throw new Error(`header refused: ${r.error.code}`);
      }
      return r.value;
    },
    head: async (run) => (await store.state({ kind: "run", ref: run })).head.seq,
  };
}
