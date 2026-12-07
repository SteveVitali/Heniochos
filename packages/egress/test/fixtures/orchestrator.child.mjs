// T60's orchestrator stand-in for AC1 (REQ-SEC-400, REQ-SEC-402): a lean process playing the
// orchestrator's part, the broker client and a composition's model client on a brokered handle, which
// never holds a secret. It loads the no-network guard first, forks the custody+broker child with an
// empty environment and no argument, compiles a binding, loads, binds, fingerprints, mints and calls
// through the broker, revokes and closes. It then writes a heap snapshot into the directory its parent
// names and reports what it received and recorded: every broker frame, draft and stored content, the
// call's answer, and its own argument count and variable names (never values).
import "../no-network.ts";
import { fork } from "node:child_process";
import http from "node:http";
import { join } from "node:path";
import { writeHeapSnapshot } from "node:v8";
import { brokeredHandle, compileBindings, connectBroker } from "@heniochos/egress";

const H = (c) => c.repeat(64);
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
const dir = await new Promise((resolve) => process.once("message", (m) => resolve(m.dir)));
const broker = fork(new URL("./secret-broker.child.mjs", import.meta.url), [], {
  env: {},
  execArgv: [],
  serialization: "advanced",
  stdio: ["ignore", "ignore", "ignore", "ipc"],
});
const frames = [];
broker.on("message", (m) => frames.push(m));
const port = await new Promise((resolve) =>
  broker.on("message", (m) => m?.fixture === "upstream" && resolve(m.port)),
);
const [drafts, contents] = [[], []];
const deps = {
  append: async (d) => void drafts.push(...d),
  keyed: async () => `hmac-sha256:${H("0")}`,
  content: async (v) => (
    contents.push(v),
    {
      origin: SCOPE,
      erasureScope: "conv-1",
      epoch: 1,
      digest: `hmac-sha256:${H("1")}`,
      digestDomain: "keyed-content@1",
      byteLength: 3,
    }
  ),
  // A stand-in decider: it permits a permitted route's credential consult with its binding (T94n.4).
  decider: {
    decide: async (facts) => ({
      verdict: "permit",
      ...(facts.credential ? { binding: facts.credential.binding } : {}),
    }),
  },
};
const handle = (await connectBroker(broker, {}, deps)).value;
const route = {
  id: "svc",
  from: { grant: "grant-svc" },
  upstream: { origin: `http://127.0.0.1:${port}`, tls: "loopback-plain" },
  verdict: "permit",
  http: [{ methods: ["POST"], paths: { exact: ["/v1/messages"] }, query: "none" }],
  credential: { slot: "x-api-key" },
};
const policy = {
  schema: "heniochos/egress-policy@1",
  placement: "pl-1",
  grantSet: `sha256:${H("0")}`,
  version: 1,
  default: "deny",
  destinations: [],
  routes: [route],
  addresses: { literals: ["127.0.0.1"] },
  presets: [],
};
const compiled = compileBindings(
  [
    {
      id: "grant-1",
      secret: { name: "PROVIDER_API_KEY", class: "provider-key" },
      destination: [`127.0.0.1:${port}`],
      exposure: "header",
    },
  ],
  policy,
).value;
const steps = [
  await handle.load({ id: "pl-1", origin: 1 }, compiled.policy),
  await handle.bind(compiled.bindings),
  await handle.fingerprints([{ name: "PROVIDER_API_KEY", class: "provider-key" }]),
];
const creds = (
  await handle.mint({
    id: "pl-1",
    run: { scope: SCOPE, run: "run-1" },
    origin: 1,
    expiresAt: "2030-01-01T00:00:00.000Z",
  })
).value;
const model = brokeredHandle(creds, "svc").value;
const answer = await new Promise((resolve) => {
  const req = http.request(
    `${model.baseUrl}/v1/messages`,
    { method: "POST", headers: { ...model.headers } },
    (res) => {
      let body = "";
      res
        .on("data", (d) => (body += d))
        .on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    },
  );
  req.end("{}");
});
steps.push(await handle.revoke("pl-1", "settled", 1));
await handle.flush();
await handle.close();
const snapshot = writeHeapSnapshot(join(dir, "orchestrator.heapsnapshot"));
process.send(
  {
    snapshot,
    steps: steps.map((s) => s.ok),
    frames,
    drafts,
    contents,
    answer,
    argv: process.argv.length,
    execArgv: process.execArgv.length,
    names: Object.keys(process.env),
  },
  () => process.exit(0),
);
