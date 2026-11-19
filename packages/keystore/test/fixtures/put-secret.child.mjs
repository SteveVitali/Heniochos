// T32 AC6's command-line fixture: it reads one secret from its stdin and stores it through a custody
// child it forks under an empty environment, so the value crosses only pipes and the IPC channel. Its
// own argv holds the keystore's roots and the secret's name, never the value. It prints the outcome
// and both process ids, then waits for the parent to kill it.
//   node put-secret.child.mjs <dir> <custodyDir> <name>
import { fork } from "node:child_process";
import { createKeystore } from "@heniochos/keystore";

const [dir, custodyDir, name] = process.argv.slice(2);
const child = fork(new URL("./custody.child.mjs", import.meta.url), [], {
  env: {},
  execArgv: [],
  serialization: "advanced",
  stdio: ["ignore", "ignore", "ignore", "ipc"],
});
const keystore = createKeystore({ dir, custodyDir, custody: "sidecar" }, { channel: child });
const put = await keystore.secrets.put(name, process.stdin);
const has = await keystore.secrets.has(name);
process.stdout.write(
  `${JSON.stringify({ put: put.kind, has: has.kind, pids: [process.pid, child.pid] })}\n`,
);
setInterval(() => undefined, 1 << 30);
