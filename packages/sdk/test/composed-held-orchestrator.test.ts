import "./loopback.js";
// T94n.9a deliverable 4 (REQ-OBS-319's event-loop clause on the composed build; ADR-328 decision 12):
// T43's held-orchestrator form (`budget/test/lease.test.ts`) with the real sidecar child as the
// independent settler. A fresh lease-world run's one model call crosses the child's broker to a stub
// served from a worker thread (`fixtures/held-stub.worker.mjs`). When the request reaches the stub, the
// test's thread releases the worker and blocks in `Atomics.wait`; the worker answers with
// `connection: close` and wakes it on the child's FIN, sent once the child has read the response's end.
// So the child reads the upstream completion while the orchestrator's thread is blocked, and its loop
// never turns meanwhile; the lease's attempt is settled under its lease after the block, at an instant
// the case does not observe (reading (7)). No stop, no kill, no takeover and no test command.
// Fake credentials only; the worker listens on `127.0.0.1` only and dials nothing.
import { once } from "node:events";
import { Worker } from "node:worker_threads";
import { describe, expect, it } from "vitest";
import { ROUTE_PATH, eventsOf, exchange } from "./composed-support.js";
import {
  accountOf,
  estimateOf,
  leaseWorld,
  leasesOf,
  reservationOf,
  startLeased,
} from "./lease-support.js";

describe("the held orchestrator (T94n.9a AC5)", () => {
  it("lets the sidecar child read the model call's upstream completion while the test's thread is blocked: the loop never turns, the run completes, and its lease is reserved and then released", async () => {
    const w = await leaseWorld("held-orchestrator");
    const { response } = exchange(ROUTE_PATH);
    // flag[0]: the child's FIN, which wakes the test's thread; flag[1]: the worker's release.
    const flag = new Int32Array(new SharedArrayBuffer(8));
    const body = response.chunks.join("");
    const worker = new Worker(new URL("./fixtures/held-stub.worker.mjs", import.meta.url), {
      workerData: { flag, response: { status: response.status, headers: response.headers, body } },
    });
    try {
      const [{ port }] = (await once(worker, "message")) as [{ port: number }];
      const arrived = once(worker, "message");
      const r = await startLeased(w, 26, { port });
      const [{ arrived: sent }] = (await arrived) as [{ arrived: Uint8Array }];
      const later: unknown[] = [];
      worker.on("message", (m) => later.push(m));
      let turned = false;
      setImmediate(() => void (turned = true));
      Atomics.store(flag, 1, 1);
      Atomics.notify(flag, 1);
      // The test's thread blocks: no timer, message or promise of its loop runs until the worker wakes it.
      const waited = Atomics.wait(flag, 0, 0, 10_000);
      expect(["ok", "not-equal"]).toContain(waited);
      expect([Atomics.load(flag, 0), turned]).toEqual([1, false]);
      expect(await r.exit()).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
      // Its one decided record names its lease with the body's estimate.
      const leases = leasesOf(await eventsOf(w.k, r.run));
      expect(leases.map((l) => l.amount)).toEqual([estimateOf(sent)]);
      const { steps, open } = await accountOf(w.k, r.run);
      const reservation = reservationOf(leases[0]?.id ?? "", r.run);
      expect(steps.filter((x) => x.reservation === reservation).map((x) => x.kind)).toEqual([
        "reserve",
        "release",
      ]);
      // None left open, and no further request reached the stub.
      expect([open.filter((x) => x.reservation.startsWith("lease-")), later]).toEqual([[], []]);
    } finally {
      await worker.terminate();
    }
  });
});
