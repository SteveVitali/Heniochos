// T89's crash child (AC2; INJ-02t's branch at fixture layer): it asks verify's completion gate about a
// finish over the run's record file named on its argv, so its validator's effect commits its intent and
// marker there, then runs the protected command on a placement that never returns. It prints `running`
// once the command is in flight, and waits there until the test that started it kills it with SIGKILL.
// Synthetic values only; it reads no environment and touches no network.
import { CANDIDATE, fileRecord, placement, validatorWorld } from "../verify-world.mjs";

const [record] = process.argv.slice(2);
/** Keeps the process alive while the command is in flight; nothing waits on it. */
const alive = () => void process.stdout.writableLength;
const { exec } = placement(() => {
  setInterval(alive, 60_000);
  process.stdout.write("running\n");
  // The command never answers: the test kills this process while it runs.
  return new Promise(alive);
});
await validatorWorld(fileRecord(record), exec).gate.beforeFinish(CANDIDATE);
