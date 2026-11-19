// T59's broker child for the sidecar test: it loads the egress no-network guard first, as every child
// an egress test forks does, then serves the broker module on its IPC channel with the host's own
// network (the guard lets only loopback through), as the custody+broker child hosts it. Its parent
// forks it with an empty environment, no argument and `serialization: 'advanced'`. On a probe frame it
// reports whether a non-loopback connect and a name lookup throw; it exits once its channel goes.
import { NETWORK_BLOCKED } from "../no-network.ts";
import dns from "node:dns";
import net from "node:net";
import { serveBroker } from "@heniochos/egress";

const server = serveBroker(process);
const throws = (f) => {
  try {
    f();
    return false;
  } catch (e) {
    return e.message === NETWORK_BLOCKED;
  }
};
process.on("message", (m) => {
  if (m?.probe === "network") {
    process.send({
      probe: "network",
      connect: throws(() => net.connect(443, "198.51.100.7")),
      lookup: throws(() => dns.lookup("api.example.com", () => undefined)),
      argv: process.argv.length,
      execArgv: process.execArgv.length,
    });
  }
});
await server.closed;
process.exit(0);
