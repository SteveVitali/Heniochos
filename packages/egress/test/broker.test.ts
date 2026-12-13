import "./no-network.js";
// T59 AC2–AC7 and AC9 at the fixture layer: every case the broker hands T97's egress kit holds by name
// (broker-cases.ts), each over a broker served in this process with a fresh listener, CA and hop, all
// closed and removed at teardown. The child-process placement, AC1 and AC8, is sidecar.test.ts's.
import { readFileSync } from "node:fs";
import { resolverStub, upstreamFaultHop } from "@heniochos/egress";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BROKER_CASES } from "./broker-cases.js";
import {
  httpRoute,
  inProcess,
  manualWaits,
  onTeardown,
  policy,
  route,
  teardown,
} from "./support.js";

afterEach(teardown);

// Moved unchanged from `broker/fault-hop-529-retry-after-and-cut` (T97, ruling 1 point 3): it reads
// another package's source, which the kit's transpiled copy of the cases cannot.
describe("the fault hop's other half (SD-190)", () => {
  it("model's SD-188 seam refuses a 529 with retry-after as this hop's", () => {
    const scripted = readFileSync(new URL("../../model/src/scripted.ts", import.meta.url), "utf8");
    expect(scripted.includes("fault_hop_not_scripted") && scripted.includes("SD-190")).toBe(true);
  });
});

describe("the egress kit's T59 broker cases", () => {
  it("names each case once", () => {
    expect(new Set(BROKER_CASES.map((c) => c.id)).size).toBe(BROKER_CASES.length);
  });
  for (const c of BROKER_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});

// T99a (REQ-ARCH-911, NFT-6; ADR-389): the broker's batch of 32, five times past it by a different amount,
// under fake timers for `setTimeout` and `clearTimeout` only, so its 100 ms timer never fires in the case.
// The loss path is S3's `broker/journal-gap-recorded`.
describe("the broker's batch past its bound (T99a)", () => {
  it("sends 33 to 37 observations as one group of 32 at the bound and one of the rest at the flush, contiguous with no gap, and 32 as one", async () => {
    for (const n of [33, 34, 35, 36, 37, 32]) {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      try {
        const hop = await upstreamFaultHop({});
        onTeardown(() => hop.close());
        const network = { resolve: resolverStub({}), connect: hop.connect };
        const b = await inProcess({ network, wait: manualWaits().wait });
        const id = "pl-batch";
        const routes = [httpRoute("svc", `http://127.0.0.1:${String(hop.endpoint.port)}`)];
        const local = { addresses: { literals: ["127.0.0.1"] } };
        expect(
          (await b.handle.load({ id, origin: 1 }, policy({ placement: id, routes, ...local }))).ok,
        ).toBe(true);
        const base = (b.handle.routeBase(id, "svc") as { value: string }).value;
        for (let k = 1; k <= n; k += 1) {
          await route(base, `/v1/${String(k)}`);
        }
        const atBound = b.groups.length;
        await b.handle.flush();
        const decided = b.groups.filter((g) => g.some((d) => d.kind === "egress.request.decided"));
        const gap = b.drafts().some((d) => d.kind === "egress.journal.gap");
        expect([n, decided.map((g) => g.length), b.decided().map((d) => d.seq), gap]).toEqual([
          n,
          n > 32 ? [32, n - 32] : [32],
          Array.from({ length: n }, (_e, i) => i + 1),
          false,
        ]);
        // The group of 32 was sent at the bound, before the flush; the rest only at the flush.
        expect([n, b.groups.length - atBound]).toEqual([n, n > 32 ? 1 : 0]);
      } finally {
        vi.useRealTimers();
      }
    }
  });
});
