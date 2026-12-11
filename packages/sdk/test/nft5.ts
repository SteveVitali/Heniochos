// NFT-5's start-up record on macOS (REQ-SEC-113 as a part; T97a deliverable 2; ADR-380; gap MAP-F R-5). It
// times `/usr/bin/true` through the composition's own per-run sandbox handle on the real
// `/usr/bin/sandbox-exec`, built as the real-backend file's `realSandbox` builds it
// (`composition.sandbox`, admitted and handled), against a plain `execFile("/usr/bin/true")`. Each
// condition is sampled through T20's `sampleTiming` on the monotonic clock, its warm-ups apart, the two
// one after the other, and recorded as T20's timing record. The sandboxed condition also carries the
// handle's checks and its fence-registry appends (each fsynced), so its difference is not S1's bare
// `sandbox-exec -p … /bin/sh -c true` against `/bin/sh -c true`, which S1 timed round-robin. It holds no
// verdict: T99 judges NFT-5. `node packages/sdk/test/nft5.ts --out <file>` runs N = 20 after 3 warm-ups
// and writes the report: the record, the host's load and swap around it, the medians and S1's reference.
import { execFile, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { bootstrapLocalIdentity } from "@heniochos/authority";
import { type RecordRef, type RunRef, type StoreScope, digest, unwrap } from "@heniochos/contracts";
import { CREDENTIAL_LISTS, type SandboxProfile } from "@heniochos/contracts/authority";
import type { ExecRequest, HolderGeneration } from "@heniochos/contracts/compute";
import type { AppendReceipt } from "@heniochos/contracts/run";
import type { DeploymentProfile } from "@heniochos/deployment";
import { checkHelper, macosFacts } from "@heniochos/sandbox/macos";
import { createCompositionHost, createLiveCoreComposition } from "@heniochos/sdk";
import {
  type TimingCollection,
  type TimingRecord,
  monotonicClock,
  sampleTiming,
  timingHost,
  timingRecord,
} from "@heniochos/testkit";

const SCOPE = {
  deployment: "dep-nft5",
  tenant: "ten-nft5",
  store: "store-nft5",
  storeEpoch: 0,
} as StoreScope;
const RUN = { scope: SCOPE, run: "run-nft5" } as RunRef;
const FENCE = { holder: "holder-nft5", generation: 1 } as HolderGeneration;
const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const REF = { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("e") } as RecordRef;
const PROFILE: DeploymentProfile = {
  schema: "heniochos/deployment@1",
  topology: "local",
  target: { platform: "darwin" },
  roles: { custody: { kind: "kek-file" }, store: { kind: "sqlite" }, engine: { kind: "embedded" } },
  limits: { activeRuns: 4, gcBatch: 256 },
  listen: "none",
};
const TRUE = "/usr/bin/true";
/** The stand-in part sink: it answers each group with a committed receipt. */
const sink = {
  append: async () =>
    ({
      head: { seq: 1, hash: H("f"), kind: "committed" },
      commit: "c-1",
      first: 1,
      last: 1,
    }) as unknown as AppendReceipt,
};

/** A started composition on a fresh root, its sandbox handle over the workspace, and its teardown. */
async function composed(root: string) {
  const ws = join(root, "ws");
  mkdirSync(ws, { recursive: true });
  const host = createCompositionHost({
    platform: () => "darwin",
    home: () => join(root, "home"),
    environment: () => ({ PATH: "/usr/bin:/bin" }),
    macosFacts: () => macosFacts(),
    checkHelper: () => checkHelper(),
    packageDir: (name) => join(root, "release", name),
  });
  const identity = bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: H("1"),
      operator: "op-nft5",
      ids: (
        (n) => () =>
          `id-${(n += 1)}`
      )(0),
    },
    {
      stores: [{ store: SCOPE.store, storeEpoch: SCOPE.storeEpoch }],
      reader: () => ({ run: async () => undefined, receipt: async () => undefined }) as never,
    },
  );
  const composition = createLiveCoreComposition(
    { deployment: "local-nft5", scope: SCOPE },
    {
      host,
      fetch: () => Promise.reject(new Error("no model call in this benchmark")),
      runs: {
        identity: unwrap(identity, "nft5"),
        authority: { roots: [] },
        definitions: {},
        run: () => {
          throw new Error("this benchmark drives no run");
        },
      },
    },
  );
  const drain = () => composition.drain(new Date(Date.now() + 30_000).toISOString());
  try {
    const started = await composition.start(PROFILE);
    if (started.kind !== "started") {
      throw new Error(`the composition did not start: ${JSON.stringify(started)}`);
    }
    const built = unwrap(composition.sandbox({ run: RUN, sink, record: async () => REF }), "nft5");
    const profile = {
      placement: "p-nft5",
      grantSet: H("a"),
      fs: {
        read: { allow: [{ path: ws, match: "subtree" }], deny: [], unmatched: "ask" },
        write: { allow: [{ path: ws, match: "subtree" }], deny: [] },
        forbid: [...CREDENTIAL_LISTS],
      },
    } as unknown as SandboxProfile;
    const admission = await built.sandbox.admit(profile);
    const handle =
      "code" in admission ? admission : built.sandbox.handle(admission, { fence: FENCE });
    if ("code" in handle) {
      throw new Error(`the sandbox handle was refused: ${handle.code}`);
    }
    return { handle, drain };
  } catch (e) {
    await drain();
    throw e;
  }
}
const REQUEST = {
  environment: { allowlist: {}, exposures: [] },
  timeoutMs: 20_000,
  stop: "cooperative",
  fence: FENCE,
  writeSet: "none",
  authorization: { expiresAt: "2999-01-01T00:00:00.000Z", decision: REF },
} as unknown as ExecRequest;

/** Samples both conditions, sandboxed first, on a fresh root removed after, and builds the record. */
export async function runNft5(
  options: {
    readonly warmups?: number;
    readonly samples?: number;
    readonly collection?: TimingCollection;
  } = {},
): Promise<TimingRecord> {
  const { warmups = 3, samples = 20, collection = "isolated" } = options;
  const root = realpathSync(mkdtempSync(join(tmpdir(), "heniochos-nft5-")));
  try {
    const { handle, drain } = await composed(root);
    try {
      const sandboxed = async () => {
        const r = await handle.exec({ kind: "argv", argv: [TRUE] }, REQUEST);
        if (r.kind === "refused") {
          throw new Error(`the sandboxed command was refused: ${r.code}`);
        }
        await Promise.all([new Response(r.stdout).text(), new Response(r.stderr).text()]);
        const { exit } = r.completion;
        if (exit.kind !== "code" || exit.code !== 0) {
          throw new Error(`the sandboxed command failed: ${JSON.stringify(exit)}`);
        }
      };
      const plain = () => promisify(execFile)(TRUE, [], { env: {} });
      const timing = { warmups, samples, collection, clock: monotonicClock };
      const conditions = [
        await sampleTiming("sandboxed", sandboxed, timing),
        await sampleTiming("plain", plain, timing),
      ];
      return timingRecord(
        {
          claim:
            "REQ-SEC-113 NFT-5: the start-up of /usr/bin/true through the composition's per-run macOS sandbox handle, against a plain execFile",
          subjectDigest: unwrap(digest({ part: "sandbox", benchmark: "nft5@1" }), "nft5"),
          qualification: {
            host: timingHost(),
            durability: { store: "fence-registry", mode: "fsync" },
            workload: {
              name: "true-start-up",
              parameters: {
                command: TRUE,
                order: "sequential",
                conditions: ["sandboxed", "plain"],
              },
            },
          },
        },
        conditions,
      );
    } finally {
      await drain();
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** The nearest-rank median of a condition's samples. */
const median = (record: TimingRecord, name: string) => {
  const ms = (record.conditions.find((c) => c.name === name)?.samples ?? []).map((s) => s.ms);
  return [...ms].sort((a, b) => a - b)[Math.max(0, Math.ceil(ms.length / 2) - 1)] ?? Number.NaN;
};
/** The host's swap, as `sysctl` reads it. */
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf("--out");
  const [startLoad, startSwap] = [loadavg(), swap()];
  const record = await runNft5();
  // The host's load and swap around the run, beside the record, which keeps only its declared fields.
  const [load, swapped] = [
    { start: startLoad, end: loadavg() },
    { start: startSwap, end: swap() },
  ];
  const [sandboxed, plain] = [median(record, "sandboxed"), median(record, "plain")];
  const out = {
    recordedAt: new Date().toISOString(),
    load,
    swap: swapped,
    record,
    reference: {
      finding:
        "S1 F22 (docs/research/S1_local_sandbox.md): median start-up of true rises about 9-10 ms under Seatbelt, +9.84 ms (batch 1) and +8.72 ms (batch 2) over sh, N = 20 each after 3 warm-ups",
      target: "docs/2_canonical_spec.md, NFT-5's row: macOS p50 <= 15 ms, p99 <= 40 ms",
      form: "S1 timed bare `sandbox-exec -p <profile> /bin/sh -c true` against `/bin/sh -c true`, round-robin within each repetition (docs/research/S1_artifacts/spike-os-enforcement.md §4, §6.4). This record times /usr/bin/true through the composition's sandbox handle, which also carries the handle's checks and its fence-registry appends, against a plain execFile, and samples the two conditions one after the other.",
    },
    medians: { sandboxed, plain, difference: sandboxed - plain },
  };
  if (at > 0 && process.argv[at + 1]) {
    writeFileSync(process.argv[at + 1] as string, `${JSON.stringify(out, null, 2)}\n`);
  }
  process.stdout.write(`${JSON.stringify(out.medians)}\n`);
}
