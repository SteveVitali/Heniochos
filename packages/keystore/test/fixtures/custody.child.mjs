// T32's custody child: the keystore's custody module on this process's IPC channel, as the custody and
// broker child process hosts it. Its parent forks it with an empty environment, no argument and
// `serialization: 'advanced'`; the keystore's roots arrive as the client's first frame. On a probe
// frame it reports its own argv (never its environment); it exits once its channel disconnects.
import { serveCustody } from "@heniochos/keystore";

const server = serveCustody(process);
process.on("message", (m) => {
  if (m?.probe === "argv") {
    process.send({ probe: "argv", argv: process.argv, execArgv: process.execArgv });
  }
});
await server.closed;
