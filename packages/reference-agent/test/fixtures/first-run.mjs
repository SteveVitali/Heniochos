// T95c AC2's first run (REQ-DX-328; ADR-373): the packed reference agent's start, run by a plain Node
// process from the box, with the test's denial (`denial.mjs`) loaded by `--import`. It starts no run.
// 1. **The self-check.** One deliberate attempt through a named import, `connect` from `node:net`, at
//    a socket path inside the box, which the denial must block and record. Without the denial, or
//    without its `syncBuiltinESMExports()`, the attempt goes unrecorded and the test fails.
// 2. **The start.** The packed preflight over the real host, read through `sdk`'s host port, then
//    `createReferenceEngine` with a C0 local profile (custody `kek-file`), a refusing transport, the
//    trusted local identity and no run binding that runs. On a start, the composition is drained.
// It prints one JSON line: the self-check, the preflight, the start's answer, the drain, each network
// attempt after the self-check, and each process started, with whether it had exited by then.
import { connect } from "node:net";
import { createReferenceEngine, preflight } from "@heniochos/reference-agent";
import { authority, createCompositionHost } from "@heniochos/sdk";

const denial = globalThis[Symbol.for("heniochos.t95c.denial")];
let selfCheck = "not blocked";
try {
  const socket = connect({ path: new URL("./self-check.sock", import.meta.url).pathname });
  socket.on("error", () => undefined);
  socket.destroy();
} catch (e) {
  selfCheck = e.code;
}
const recorded = denial ? denial.attempts.splice(0) : null;

const SCOPE = { deployment: "dep-t95c", tenant: "ten-t95c", store: "store-t95c", storeEpoch: 0 };
const PROFILE = {
  schema: "heniochos/deployment@1",
  topology: "local",
  target: { platform: "darwin" },
  roles: { custody: { kind: "kek-file" }, store: { kind: "sqlite" }, engine: { kind: "embedded" } },
  limits: { activeRuns: 4, gcBatch: 256 },
  listen: "none",
};
const CONFIG = {
  deployment: "local-t95c",
  scope: SCOPE,
  profile: PROFILE,
  model: { endpoint: "fixture-endpoint", model: "fixture-model" },
};
const ids = [
  "dep-c",
  "ten-c",
  "principal-1",
  "dev-c",
  ...Array.from({ length: 64 }, (_, n) => `s-${n}`),
];
const identity = authority.bootstrapLocalIdentity(
  {
    channel: "in-process",
    installation: `sha256:${"1".repeat(64)}`,
    operator: "op-c",
    ids: () => ids.shift() ?? "none",
  },
  {
    stores: [{ store: SCOPE.store, storeEpoch: SCOPE.storeEpoch }],
    reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
  },
);
if (!identity.ok) {
  throw new Error(identity.error.code);
}

const host = createCompositionHost();
const checked = preflight({ node: process.versions.node, host, profile: PROFILE });
const r = await createReferenceEngine(CONFIG, {
  host,
  fetch: () => Promise.reject(new Error("no transport in the first run")),
  identity: identity.value,
  run: () => {
    throw new Error("the first run starts no run");
  },
});
const health = r.ok ? r.value.health().state : null;
const drained = r.ok ? await r.value.close(new Date(Date.now() + 60_000).toISOString()) : null;
const processes = (denial?.processes ?? []).map(({ api, helper, child }) => ({
  api,
  helper,
  pid: child?.pid ?? null,
  exited: child ? child.exitCode !== null || child.signalCode !== null : null,
}));
const out = {
  selfCheck: { thrown: selfCheck, recorded },
  preflight: checked.ok ? checked.value : checked.error,
  start: r.ok ? { ok: true, health } : { ok: false, code: r.error.code, path: r.error.path },
  drained: drained && { kind: drained.kind, completed: drained.completed },
  attempts: denial ? denial.attempts : null,
  processes,
};
process.stdout.write(`${JSON.stringify(out)}\n`, () => process.exit(0));
