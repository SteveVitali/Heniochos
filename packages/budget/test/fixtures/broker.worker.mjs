// The independent broker of the INJ-05m fixture (T43 AC4, AC10): a worker thread that rebuilds a broker
// from the lease log it is handed and settles the lease's attempts (one partially, one held) through
// budget's public lease API, while the orchestrator's thread is blocked in `Atomics.wait`. It touches
// only its own log and the shared flag; it calls nothing back on the orchestrator.
import { parentPort, workerData } from "node:worker_threads";
import { createLeaseBroker, createMemoryLeaseLog } from "@heniochos/budget";

const { entries, flag, pause } = workerData;
const log = createMemoryLeaseLog(entries);
const broker = createLeaseBroker({ generation: 1 }, { log, clock: { now: () => 0 } });
parentPort.on("message", (m) => {
  if (m !== "settle") {
    return;
  }
  // A short stall of this thread only, so the orchestrator is already blocked when settlement runs.
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, pause);
  const a = broker.settle("lease-1", "att-1", { input_tokens: "120" });
  const b = broker.hold("lease-1", "att-2");
  Atomics.store(flag, 0, a.ok && b.ok ? 1 : 2);
  Atomics.notify(flag, 0);
  parentPort.postMessage({ entries: log.entries() });
});
parentPort.postMessage("ready");
