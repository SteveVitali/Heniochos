// T96b AC3's child (REQ-DX-320; ADR-377): the package's built headless entry, `runHeadless`, run by a
// plain Node process with `headless-denial.mjs` loaded by `--import`, as an embedder binds it:
// - **The triggers.** The process's SIGINT and SIGTERM, and its stdout's broken pipe (`EPIPE`), each
//   reported to the client; the alarm is the host's timer. The client installs nothing itself.
// - **The engine.** `createReferenceEngine` over the host's own readers, with the case's C0 local
//   profile (custody `kek-file`) and its fake credential, a transport that holds every model request
//   until it is aborted, and the fixture backend over `testkit`'s fakes, so no sandbox process starts.
// - **The invocation** is `run` of the conversation definition, its prompt on stdin, in JSONL.
// At its end it writes the denial's record as one `denial:` line on stderr, then exits with the
// result's code. The case's data (its configuration and run values) is the JSON file `argv[2]`.
import { readFileSync } from "node:fs";
import { createReferenceEngine, runHeadless } from "@heniochos/reference-agent";
import {
  authority,
  contracts,
  contractsCompute,
  createCompositionHost,
  kernel,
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
    placement: { id: "exec-t96b", workspace: [workspace] },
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

const created = await createReferenceEngine(config, {
  host: createCompositionHost(),
  fetch: held,
  identity: identity.value,
  run,
});
if (!created.ok) {
  process.stderr.write(`start: ${created.error.code}\n`, () => process.exit(9));
} else {
  let fire = () => undefined;
  const broken = (e) => e?.code === "EPIPE" && fire("pipe");
  process.stdout.on("error", broken);
  const triggers = {
    bind(f) {
      fire = f;
      const on = { SIGINT: () => f("SIGINT"), SIGTERM: () => f("SIGTERM") };
      Object.entries(on).forEach(([s, h]) => process.on(s, h));
      return () => Object.entries(on).forEach(([s, h]) => process.off(s, h));
    },
    timer: kernel.hostTimer,
  };
  const io = {
    stdout: (text) =>
      new Promise((resolve, reject) =>
        process.stdout.write(text, (e) => (e ? (broken(e), reject(e)) : resolve())),
      ),
    stderr: (text) => new Promise((resolve) => process.stderr.write(text, () => resolve())),
    clock: { now: () => Date.now() },
    triggers,
  };
  const argv = ["run", "--definition", "conversation", "--prompt-file", "-", "--format", "jsonl"];
  const result = await runHeadless(created.value, argv, { stdin: process.stdin }, io);
  const denial = globalThis[Symbol.for("heniochos.t96b.denial")] ?? null;
  process.stderr.write(`denial: ${JSON.stringify(denial)}\n`, () => process.exit(result.exitCode));
}
