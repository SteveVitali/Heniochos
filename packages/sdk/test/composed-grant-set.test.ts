import "./no-network.js";
// T94f deliverable 1 (ADR-306): the reference agent's bound grant set, measured as encoded, is recorded
// inline in revision 2 of `authority.grants.bound` on the composed run's header, in one SQLite store
// record under authority's C0 cap. Before the revision the header carries digests only, so nothing on
// the ledger rebuilds the set (REQ-RUN-400). This measuring test lands first, red, in its own commit.
import { canonicalize } from "@heniochos/contracts";
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import { referenceCodingDefinition, startComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type Composed,
  MODEL,
  ROUTE_PATH,
  backend,
  composed,
  depsOf,
  requestOf,
  seamsFor,
} from "./composed-support.js";

/** One store record (`ledger`'s `maxRecordBytes`, memory.ts:63 and sqlite.ts:95). */
const RECORD_BYTES = 65_536;
/** Authority's C0 cap on the encoded body: three quarters of one record, the rest the envelope's headroom. */
const CAP = 49_152;
const bytes = (v: unknown) => {
  const c = canonicalize(v as never);
  return c.ok ? new TextEncoder().encode(c.value).length : Number.POSITIVE_INFINITY;
};

async function events(k: Composed, run: RunRef): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.events(run)) {
      out.push(e);
    }
  }
  return out;
}

describe("the reference agent's grant set on the record (deliverable 1's measurement)", () => {
  it("records the set inline in authority.grants.bound@2, accepted by the SQLite store, under the cap with the record's headroom", async () => {
    const k = await composed("grant-set");
    k.replay([ROUTE_PATH, ROUTE_PATH]);
    const request = requestOf(k.w, 1, referenceCodingDefinition({ model: MODEL }));
    const started = await startComposedRun(
      request,
      depsOf(k, seamsFor({ history: [] }), backend()),
    );
    expect(started.ok).toBe(true);
    const exit = (await (started.ok ? started.value.handle.exit : undefined)) as {
      outcome?: unknown;
    };
    expect(exit.outcome).toMatchObject({ kind: "completed" });
    const bound = (await events(k, request.run)).find((e) => e.kind === "authority.grants.bound");
    expect(bound?.schema.id).toBe("heniochos/approval-continuation/grants-bound-body-v4@2");
    const set = (bound?.payload as { set?: Record<string, unknown> } | undefined)?.set;
    const measured = {
      grants: (set?.grants as unknown[] | undefined)?.length,
      forbids: Array.isArray(set?.forbids),
      protected: (set?.floor as { protected?: unknown[] } | undefined)?.protected?.length,
      operator: set?.operator !== undefined,
    };
    // The probe's measurement at T94f's base: 21 grants, 3 protected entries and the operator layer. The
    // forbids are the policy layers' own; the floor's six rules are read back from `floor.rules`.
    expect(measured).toEqual({ grants: 21, forbids: true, protected: 3, operator: true });
    const body = bytes(bound?.payload);
    expect(body).toBeLessThanOrEqual(CAP);
    expect(RECORD_BYTES - body).toBeGreaterThanOrEqual(RECORD_BYTES - CAP);
  });
});
