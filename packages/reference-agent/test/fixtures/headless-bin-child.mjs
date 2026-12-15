// T100e AC2's child (D-T96b-3; ADR-399), in `headless-child.mjs`'s form: the package's shipped
// binding, `runHeadlessProcess`, run by a plain Node process with `headless-denial.mjs` loaded by
// `--import`. It hands the binding what the `bin` hands it, `createReferenceEngine` and
// `createCompositionHost()`, with the case's configuration in place of the operator's:
// - **The engine.** The case's C0 local profile (custody `kek-file`) and its fake credential, the
//   trusted local identity, a transport that holds every model request until it is aborted, and the
//   fixture backend over `testkit`'s fakes, so no sandbox process starts.
// - **The process.** Its own argv (the case's command line after the data file), pipes and signals; its
//   exit first writes the denial's record as one `denial:` line on stderr.
// - **A binding left out** (`data.omit`) is never supplied, so the start refuses it.
// The case's data is the JSON file `argv[2]`; the client reads the words after it.
import { readFileSync } from "node:fs";
import { createReferenceEngine, runHeadlessProcess } from "@heniochos/reference-agent";
import {
  authority,
  contracts,
  contractsCompute,
  createCompositionHost,
  sandbox,
  sandboxMacos,
} from "@heniochos/sdk";
import { createFakeExec, createFakeProbe, steppedClock } from "@heniochos/testkit";

const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { config, workspace } = data;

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
    stores: [{ store: config.scope.store, storeEpoch: config.scope.storeEpoch }],
    reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
  },
);
/** The fixture backend over `testkit`'s fakes: a full probe, an exec that runs nothing. */
const probe = createFakeProbe({ level: "full" });
const custody = Object.fromEntries(contractsCompute.CUSTODY_TARGETS.map((t) => [t, "unreachable"]));
const provider = {
  capabilities: probe.capabilities,
  access: "execution-capable",
  probe: async (p) => ({ ...(await probe.probe(p)), custody }),
  create: async (r) => ({ backend: probe.capabilities.backend.id, provider: "fixture", ...r }),
  setup: async (placement) => ({ ...createFakeExec(placement), capabilities: probe.capabilities }),
  async *list() {
    // The fixture backend lists no placement.
  },
  fence: { stop: async () => ({ kind: "unproven", reason: "the fixture fences nothing" }) },
};
const backend = (r) =>
  contracts.ok({
    sandbox: sandbox.createSandbox(
      { run: r.run },
      {
        record: r.record,
        macos: provider,
        platform: () => ({ os: "darwin", arch: "arm64", version: "14.4" }),
        guard: sandboxMacos.spawnGuard(() => r.fingerprints),
        ...(r.authorizations ? { authorizations: r.authorizations } : {}),
        clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
      },
    ),
    provider,
  });
const run = (launch) => ({
  request: {
    limits: data.limits,
    placement: { id: "exec-t100e", workspace: [workspace] },
    admission: {
      facts: {
        mode: "interactive",
        channel: true,
        principal: launch.principal,
        writableRoots: [workspace],
      },
    },
  },
  seams: {
    decisions: {},
    tariff: () => data.tariff,
    model: { endpoint: config.model.endpoint, capabilities: [data.capabilities] },
  },
  sandbox: backend,
});
/** Every model request waits until its signal aborts it. */
const held = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal.reason), { once: true });
  });

const supplied = { identity: identity.value, run, fetch: held };
const bindings = Object.fromEntries(
  Object.entries(supplied).filter(([k]) => !(data.omit ?? []).includes(k)),
);
const proc = {
  argv: [process.argv[0], process.argv[1], ...process.argv.slice(3)],
  stdin: process.stdin,
  stdout: process.stdout,
  stderr: process.stderr,
  on: (signal, listener) => process.on(signal, listener),
  off: (signal, listener) => process.off(signal, listener),
  exit(code) {
    const denial = globalThis[Symbol.for("heniochos.t96b.denial")] ?? null;
    process.stderr.write(`denial: ${JSON.stringify(denial)}\n`, () => process.exit(code));
  },
};
await runHeadlessProcess(proc, {
  start: createReferenceEngine,
  host: createCompositionHost(),
  configuration: { config, bindings },
});
