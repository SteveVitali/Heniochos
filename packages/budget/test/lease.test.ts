// T43 AC4 (REQ-OBS-319; INJ-05m's branch at the fixture layer, AC10): a held settlement completes while
// the orchestrator's event loop is blocked. The orchestrator grants a lease through the meter and
// reserves two attempts, hands the lease log to an independent broker in a worker thread, and blocks its
// own thread in `Atomics.wait`; the broker settles one attempt partially and holds the other, then wakes
// it. The orchestrator's event loop never turned meanwhile, and its rebuilt broker reads both
// settlements from the log. The other lease and disclosure properties are the kit's guard cases.
import { once } from "node:events";
import { Worker } from "node:worker_threads";
import { createLeaseBroker, createMemoryLeaseLog } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import { ACCOUNT, RUN, op, rig } from "./fixtures/guard.fixture.js";

describe("broker leases", () => {
  it("settles a held attempt while the orchestrator's event loop is blocked", async () => {
    const r = await rig();
    const log = createMemoryLeaseLog();
    const broker = createLeaseBroker({ generation: 1 }, { log, clock: r.clock });
    const granted = await broker.grant(
      r.meter,
      {
        lease: "lease-1",
        account: ACCOUNT,
        run: RUN,
        route: "route-1",
        vector: { input_tokens: "1000" },
        expiresAt: 60_000,
        maxInFlight: 4,
        expectedRevision: 0,
      },
      op("lease"),
    );
    expect(granted.ok).toBe(true);
    expect([
      broker.reserve("lease-1", "att-1", { input_tokens: "400" }).ok,
      broker.reserve("lease-1", "att-2", { input_tokens: "200" }).ok,
    ]).toEqual([true, true]);
    const flag = new Int32Array(new SharedArrayBuffer(4));
    const worker = new Worker(new URL("./fixtures/broker.worker.mjs", import.meta.url), {
      workerData: { entries: log.entries(), flag, pause: 25 },
    });
    try {
      expect((await once(worker, "message"))[0]).toBe("ready");
      const reply = once(worker, "message");
      let turned = false;
      setImmediate(() => void (turned = true));
      worker.postMessage("settle");
      // The orchestrator blocks its own thread: no timer, message or promise of its event loop runs until the broker wakes it.
      const waited = Atomics.wait(flag, 0, 0, 10_000);
      expect(["ok", "not-equal"]).toContain(waited);
      expect([Atomics.load(flag, 0), turned]).toEqual([1, false]);
      const rebuilt = createLeaseBroker(
        { generation: 1 },
        { log: createMemoryLeaseLog(((await reply)[0] as { entries: never }).entries) },
      );
      const view = rebuilt.view("lease-1");
      expect([
        view?.attempts["att-1"]?.state,
        view?.attempts["att-1"]?.consumed,
        view?.attempts["att-2"]?.state,
        view?.available,
      ]).toEqual(["settled", { input_tokens: "120" }, "held", { input_tokens: "680" }]);
    } finally {
      await worker.terminate();
    }
  }, 30_000);
});
