// T49 AC1's ledger half (REQ-ARCH-1008, REQ-RUN-202; S3:684; ADR-186): `authority.grants.bound` takes
// its place in a run's header group after the plan binding and before the strategy binding, once; out
// of that place, or in a later group, it is `header_order`. T55 states its kind-table fields over the
// bounded v4 body (ADR-204), so this suite runs on the generated table, with no fixture entry: a real
// store admits the header group that carries it.
import { type StoreScope, kindTable } from "@heniochos/contracts";
import type { RunHeader } from "@heniochos/contracts/run";
import { HEADER_KINDS, createLedger, createMemoryStore, headerGroup, headerOrderBreak, loadKindRegistry } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";

const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 } as StoreScope;
const SCHEMA = { id: "heniochos/approval-continuation/grants-bound-body-v4@1", digest: `sha256:${"a".repeat(64)}` };
const HEADER = { conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b", principal: "p-1", participantClass: "native", start: "started", grantsBound: { schema: SCHEMA, payload: { version: 1 } } } as unknown as RunHeader;
const registry = () => loadKindRegistry({ table: kindTable as never });
const [C, P, G, S, R] = ["ledger.run.created", "compose.plan.bound", "authority.grants.bound", "kernel.strategy.bound", "ledger.run.started"];

describe("authority.grants.bound in the header group (T49 AC1; REQ-ARCH-1008)", () => {
  it("is stated in the generated table, so a real store loads it without a fixture entry (T55)", () => {
    const spec = kindTable.find((k) => k.kind === G);
    expect([spec?.retention, spec?.tier, typeof spec?.maxBodyBytes, registry().admit(G).ok]).toEqual(["audit", "C0", "number", true]);
  });

  it("is a header kind, placed after the plan binding and before the strategy binding", () => {
    expect(HEADER_KINDS).toContain(G);
    for (const ok of [[C, G, R], [C, P, G, R], [C, P, G, S, R], [C, G, S, R], [C, P, S, R]]) expect(headerOrderBreak(ok, true), ok.join()).toBe(-1);
    expect(headerOrderBreak([C, G, P, R], true)).toBe(2);
    expect(headerOrderBreak([C, S, G, R], true)).toBe(2);
    expect(headerOrderBreak([C, G, G, R], true)).toBe(2);
    expect(headerOrderBreak(["_x.note.recorded", G], false)).toBe(1);
  });

  it("is emitted from RunHeader.grantsBound and committed in the run's first group under the authority producer", async () => {
    const group = headerGroup({ ...HEADER, strategy: { schema: { id: "heniochos/kernel/strategy-bound@1", digest: `sha256:${"b".repeat(64)}` }, payload: {} } } as RunHeader, { scope: SCOPE, run: "run-1" } as never);
    expect(group.map((d) => d.kind)).toEqual([C, G, S, R]);
    expect(group[1]).toMatchObject({ schema: SCHEMA, payload: { version: 1 } });
    const ledger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }), registry: registry() });
    const w = await ledger.createRun(HEADER, [{ part: "authority" }]);
    if (!w.ok) throw new Error(JSON.stringify(w.error));
    const events = [];
    for await (const e of ledger.reader.events(w.value.run)) events.push(e);
    expect(events.map((e) => [e.seq, e.kind])).toEqual([[1, C], [2, G], [3, R]]);
    expect(events[1]?.producer.part).toBe("authority");
    await w.value.lease.release();
  });

  it("is refused under a producer that is not authority's", async () => {
    const ledger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }), registry: registry() });
    const w = await ledger.createRun(HEADER, [{ part: "kernel" }]);
    expect(w.ok ? "committed" : w.error.code === "refused" && w.error.reason).toBe("owner_mismatch");
  });
});
