// T60's stdio stub for AC7 (INJ-07o): a stand-in for an MCP stdio server or CLI that honours a base-URL
// setting. It loads the egress no-network guard first, reads its key and API base URL from the two
// variables its configuration names (a placeholder and a broker route, never a value), makes one
// credentialed request, and reports the status, its argument count and its variables' names (never
// their values) over IPC. Its parent forks it with exactly those two variables and no argument.
import "../no-network.ts";
import http from "node:http";

const names = Object.keys(process.env);
const status = await new Promise((resolve) => {
  const req = http.request(
    `${process.env.STUB_API_URL}/v1/messages`,
    { method: "POST", headers: { "x-api-key": process.env.STUB_API_KEY } },
    (res) => (res.resume(), resolve(res.statusCode)),
  );
  req.on("error", () => resolve(0)).end("{}");
});
process.send({ status, argv: process.argv.length, names }, () => process.exit(0));
