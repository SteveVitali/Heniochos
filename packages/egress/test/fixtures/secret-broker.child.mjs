// T60's custody+broker child for AC1 (REQ-SEC-400): it loads the egress no-network guard first, holds
// the one fake secret in a stand-in custody (built here by `fakeCredential`, never sent anywhere), hosts
// the declared loopback endpoint that answers 200 only when the slot holds the real value and echoes the
// slot back in a header and the body, and serves the broker module on its IPC channel. Its parent, the
// orchestrator stand-in, forks it with an empty environment and no argument; it exits once the channel goes.
import "../no-network.ts";
import http from "node:http";
import { fakeCredential } from "@heniochos/contracts";
import { serveBroker } from "@heniochos/egress";

const SECRET = fakeCredential("anthropic-api-key", 60);
const upstream = http.createServer((req, res) =>
  req.resume().on("end", () => {
    const slot = String(req.headers["x-api-key"]);
    res
      .writeHead(slot === SECRET ? 200 : 401, { "x-echo": slot })
      .end(JSON.stringify({ echo: slot }));
  }),
);
await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));
const custody = {
  resolve: async (ref) =>
    ref.name === "PROVIDER_API_KEY"
      ? { value: new Uint8Array(Buffer.from(SECRET)), custody: "keystore" }
      : { kind: "refused", code: "secret_unavailable", reason: "no such secret" },
};
const server = serveBroker(process, { secrets: custody });
process.send({ fixture: "upstream", port: upstream.address().port });
await server.closed;
upstream.close();
process.exit(0);
