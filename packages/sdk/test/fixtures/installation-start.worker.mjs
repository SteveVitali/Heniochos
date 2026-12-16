// FIX.11 AC4's concurrent pair: one first start of the installation record in its own thread, over the
// test's per-test home. The two threads meet at the shared gate (`gate[0]`, the starts arrived): the
// first waits there until the second arrives and wakes it, so both calls begin together, with no timer.
// The host port's result is posted back.
import { parentPort, workerData } from "node:worker_threads";
import { createCompositionHost } from "@heniochos/sdk";

const { gate, home, layout } = workerData;
const host = createCompositionHost({ platform: () => "darwin", home: () => home });
const flag = new Int32Array(gate);
if (Atomics.add(flag, 0, 1) === 0) {
  Atomics.wait(flag, 0, 1);
} else {
  Atomics.notify(flag, 0);
}
parentPort.postMessage(host.installation(layout));
