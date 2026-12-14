// T99b's start fixture (NFT-3 and NFT-4, REQ-ARCH-910; ADR-390): one cold start of the packed reference
// agent, run as a fresh Node process from the box with T95c's denial (`denial.mjs`) loaded by `--import`,
// in `first-run.mjs`' form: a C0 local profile (custody `kek-file`, store `sqlite`, engine `embedded`), a
// refusing transport, the trusted local identity and no run binding that runs. It starts no run.
// - **Warm state.** Before the start, whether the ledger's and custody's files under the installation
//   layout exist: absent at a state root's first start, present at every later one.
// - **Ready.** `createReferenceEngine`'s `createComposition` binding wraps `createLiveCoreComposition`
//   unchanged and keeps the composition. Its `status()` is read on each event-loop turn by `setImmediate`,
//   never a timer: each role's first `ready` in `status().roles`, then, after them on the same turn, the
//   engine's ready, when the supervisor reads ready, each as `performance.now()` (ms from the process's
//   time origin). The supervisor emits no event, and `health()` exists only once the start has answered.
// - **Its own memory,** in bytes: its RSS at the engine's ready, after `IDLE_TURNS` idle event-loop turns
//   (steady), and `resourceUsage().maxRSS` (KiB) at the hand-off as its peak.
// - **The custody child:** the sidecar's pid from the denial's fork entry, and the denial's record.
// It prints one JSON line, holds until a line arrives on its stdin, then drains and exits, 0 only when
// the drain completed. Nothing signals it.
import { existsSync } from "node:fs";
import { createReferenceEngine } from "@heniochos/reference-agent";
import {
  authority,
  createCompositionHost,
  createLiveCoreComposition,
  deployment,
} from "@heniochos/sdk";

/** The event-loop turns the started engine idles before its steady RSS is read. */
const IDLE_TURNS = 256;
const ROLES = ["custody", "store", "engine"];
const denial = globalThis[Symbol.for("heniochos.t95c.denial")];

const host = createCompositionHost();
const layout = deployment.defaultLayout(host.facts());
if (!layout.ok) {
  throw new Error(layout.error.code);
}
const existed = {
  ledger: existsSync(layout.value.ledger),
  custody: existsSync(layout.value.keysDb),
};

const SCOPE = { deployment: "dep-t99b", tenant: "ten-t99b", store: "store-t99b", storeEpoch: 0 };
const PROFILE = {
  schema: "heniochos/deployment@1",
  topology: "local",
  target: { platform: "darwin" },
  roles: { custody: { kind: "kek-file" }, store: { kind: "sqlite" }, engine: { kind: "embedded" } },
  limits: { activeRuns: 4, gcBatch: 256 },
  listen: "none",
};
const CONFIG = {
  deployment: "local-t99b",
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

let composition;
let answered = false;
const roles = {};
let ready = null;
let rssAtReady = null;
/** One turn's read of the kept composition: the roles first, then the engine's ready. */
const poll = () => {
  const s = composition?.status();
  for (const role of ROLES) {
    if (s?.roles[role] === "ready" && roles[role] === undefined) {
      roles[role] = performance.now();
    }
  }
  if (s?.state === "ready") {
    ready = performance.now();
    rssAtReady = process.memoryUsage().rss;
  } else if (!answered) {
    setImmediate(poll);
  }
};
setImmediate(poll);
const r = await createReferenceEngine(CONFIG, {
  host,
  fetch: () => Promise.reject(new Error("no transport in a cold start")),
  identity: identity.value,
  run: () => {
    throw new Error("a cold start starts no run");
  },
  createComposition: (config, deps) => (composition = createLiveCoreComposition(config, deps)),
});
answered = true;
// The turn the poll reads ready on comes first: it was queued before these.
for (let n = 0; n < IDLE_TURNS; n += 1) {
  await new Promise((resolve) => setImmediate(resolve));
}
const steady = process.memoryUsage().rss;
const store = composition?.store();
const fork = denial?.processes.find((p) => p.api === "fork");
const processes = (denial?.processes ?? []).map(({ api, helper, child }) => ({
  api,
  helper,
  pid: child?.pid ?? null,
  exited: child ? child.exitCode !== null || child.signalCode !== null : null,
}));
const out = {
  pid: process.pid,
  existed,
  start: r.ok
    ? { ok: true, health: r.value.health().state }
    : { ok: false, code: r.error.code, path: r.error.path },
  roles,
  ready,
  memory: {
    ready: rssAtReady,
    steady,
    peak: process.resourceUsage().maxRSS * 1024,
    turns: IDLE_TURNS,
  },
  durability: store?.ok ? store.value.store.describe().capabilities.durability.mode : null,
  custody: fork?.child?.pid ?? null,
  attempts: denial ? denial.attempts : null,
  processes,
};
process.stdout.write(`${JSON.stringify(out)}\n`);

// The hand-off: the test reads the custody child while this holds, then writes one line.
await new Promise((resolve) => {
  let got = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    got += chunk;
    if (got.includes("\n")) {
      resolve();
    }
  });
  process.stdin.on("end", resolve);
});
process.stdin.destroy();
const drained = r.ok ? await r.value.close(new Date(Date.now() + 60_000).toISOString()) : null;
process.exit(drained?.kind === "drained" && drained.completed ? 0 : 3);
