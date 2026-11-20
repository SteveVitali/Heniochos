// NFT-2's append and replay benchmark (REQ-RUN-249, REQ-ARCH-909; T72 deliverable 3; ADR-246). It writes
// R2's seeded 200-step workload (R2 spike sheet §5) through the real ledger into a fresh SQLite store per
// replicate, at the store's default durability (WAL, `synchronous=FULL`, `fullfsync` on macOS), timing
// every commit group from the encoding of its content to the commit's return, then replays the run
// (read, decode, fold). One replicate is a warm-up kept apart and at least five are samples, recorded
// as T20's timing record. `judgeNft2` sets the record against the row's targets: a miss holds the
// performance claim, and nothing here ever passes one. `node test/nft2.ts --out <file>` runs the full
// workload and writes the record and its judgement.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { type KindSpec, digest, unwrap } from "@heniochos/contracts";
import type { EventDraft, RunHeader } from "@heniochos/contracts/run";
import {
  createLedger,
  decodeEvent,
  fixtureTime,
  loadKindRegistry,
  testKeystore,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import {
  type TimingCollection,
  type TimingIteration,
  type TimingRecord,
  checkTimingClaim,
  monotonicClock,
  timingHost,
  timingRecord,
} from "@heniochos/testkit";

/** REQ-RUN-249's SQLite targets, in milliseconds. */
export const NFT2_TARGETS = { commitP50: 1, commitP99: 5, replay: 50 } as const;
/** R2's workload parameters (spike sheet §5): its seed and step count, and the size ranges in bytes. */
export const R2_WORKLOAD = {
  seed: 20_261_022,
  steps: 200,
  prompt: 28_000,
  text: [150, 1_500],
  args: [80, 2_500],
} as const;

const KINDS = [
  ["step.opened", []],
  ["budget.reserved", []],
  ["call.requested", ["request"]],
  ["call.completed", ["response"]],
  ["usage.consumed", []],
  ["step.closed", []],
  ["effect.intended", ["args"]],
  ["decision.recorded", []],
  ["effect.dispatched", []],
  ["exec.completed", ["output"]],
  ["effect.settled", []],
] as const;
const registry = loadKindRegistry({
  extensions: KINDS.map(
    ([k, slots]): KindSpec =>
      ({
        kind: `_nft2.${k}`,
        prefix: "_nft2",
        owner: "_nft2",
        category: "durable-event",
        durability: "durable",
        streams: ["run"],
        status: "adopter-registered",
        versions: [1],
        retention: "eval",
        contentSlots: [...slots],
        maxBodyBytes: 4_096,
        tier: "C0",
        intent: k === "effect.intended",
        sources: ["docs/design/R2_artifacts/spike-ledger-store-bench.md:52"],
      }) as KindSpec,
  ),
});
const SCHEMA = { id: "heniochos/nft2/workload@1", digest: unwrap(digest("nft2"), "nft2") };
const draft = (k: string, payload: object): EventDraft =>
  ({ kind: `_nft2.${k}`, schema: SCHEMA, payload }) as EventDraft;

/** Mulberry32 over R2's seed: the same workload in every replicate and on every host. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
/** One replicate's run: each commit group's latency, then the replay's. */
async function replicate(dir: string, n: number, steps: number) {
  const store = openSqliteStore({
    scope: { deployment: "bench", tenant: "bench", store: `nft2-${n}`, storeEpoch: 0 } as never,
    path: join(dir, `nft2-${n}.db`),
  });
  try {
    const ledger = createLedger(
      {},
      { store, registry, keystore: testKeystore(), timers: fixtureTime().timers },
    );
    const rand = random(R2_WORKLOAD.seed);
    const between = ([lo, hi]: readonly [number, number]) => lo + Math.floor(rand() * (hi - lo));
    const bytes = (size: number) => new Uint8Array(size).map(() => 32 + Math.floor(rand() * 95));
    const groups: number[] = [];
    const timed = async <T>(work: () => Promise<T>): Promise<T> => {
      const t0 = monotonicClock.now();
      const out = await work();
      groups.push(monotonicClock.now() - t0);
      return out;
    };
    const header = {
      conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
      principal: "unknown",
      participantClass: "native",
      start: "started",
    } as RunHeader;
    const opened = await timed(() => ledger.createRun(header, [{ part: "_nft2" }]));
    if (!opened.ok) {
      throw new Error(`createRun refused: ${opened.error.code}`);
    }
    const w = opened.value;
    const capture = async (size: number) => {
      const c = await w.content.capture({ bytes: bytes(size), mediaType: "text/plain" });
      if (!c.ok) {
        throw new Error(`capture refused: ${c.error.code}`);
      }
      return c.value.ref;
    };
    const prompt = bytes(R2_WORKLOAD.prompt);
    let calls = 0;
    for (let step = 1; step <= steps; step += 1) {
      const r = rand();
      // 0, 1, 2 or 3 tool calls with probabilities 0.05, 0.75, 0.15 and 0.05 (R2 sheet §5).
      const tools = [0.05, 0.8, 0.95].filter((p) => r >= p).length;
      const ids = { turn: 1, step, call: step };
      await timed(async () => {
        const request = await w.content.request([prompt, bytes(between(R2_WORKLOAD.text))]);
        if (!request.ok) {
          throw new Error("request refused");
        }
        return w.append([
          draft("step.opened", { ...ids, directive: "model" }),
          draft("budget.reserved", { ...ids, tokens: 8_192, usd: "0.0100" }),
          draft("call.requested", { ...ids, request: request.value.ref, model: "fixture-model" }),
        ]);
      });
      await timed(async () =>
        w.append([
          draft("call.completed", { ...ids, response: await capture(between(R2_WORKLOAD.text)) }),
          draft("usage.consumed", { ...ids, input: 9_000, output: 400, usd: "0.0040" }),
          draft("step.closed", { ...ids, tools }),
        ]),
      );
      for (let t = 0; t < tools; t += 1) {
        calls += 1;
        const effect = { ...ids, effect: calls, correlationId: `call-${calls}` };
        const o = rand();
        const output = o < 0.7 ? [200, 3_000] : o < 0.9 ? [3_000, 16_384] : [16_384, 65_536];
        await timed(async () =>
          w.append([
            draft("effect.intended", { ...effect, args: await capture(between(R2_WORKLOAD.args)) }),
            draft("decision.recorded", { ...effect, decision: "permit" }),
            draft("effect.dispatched", { ...effect, attempt: 1 }),
          ]),
        );
        await timed(async () =>
          w.append([
            draft("exec.completed", {
              ...effect,
              output: await capture(between(output as [number, number])),
            }),
            draft("effect.settled", { ...effect, outcome: "ok" }),
          ]),
        );
      }
    }
    const t0 = monotonicClock.now();
    const fold = new Map<string, number>();
    for await (const e of createLedger({}, { store, registry }).reader.events(w.run)) {
      if (decodeEvent(e, registry).ok) {
        fold.set(e.kind, (fold.get(e.kind) ?? 0) + 1);
      }
    }
    const replay = monotonicClock.now() - t0;
    const events = [...fold.values()].reduce((a, b) => a + b, 0);
    return { groups, replay, events, calls, mode: store.describe().capabilities.durability.mode };
  } finally {
    store.close();
  }
}

/** Runs the benchmark: `warmups` replicates kept apart, then `samples` replicates, each a fresh store in a fresh directory removed after. */
export async function runNft2(
  options: {
    readonly steps?: number;
    readonly warmups?: number;
    readonly samples?: number;
    readonly collection?: TimingCollection;
  } = {},
): Promise<TimingRecord> {
  const { steps = R2_WORKLOAD.steps, warmups = 1, samples = 5 } = options;
  const dir = mkdtempSync(join(tmpdir(), "heniochos-nft2-"));
  try {
    const reps = [];
    for (let n = 0; n < warmups + samples; n += 1) {
      reps.push(await replicate(dir, n, steps));
    }
    const iterations = (values: readonly number[][]) => {
      const out: { warmups: TimingIteration[]; samples: TimingIteration[] } = {
        warmups: [],
        samples: [],
      };
      values.forEach((ms, n) =>
        ms.forEach((x) =>
          (n < warmups ? out.warmups : out.samples).push({
            iteration: out.warmups.length + out.samples.length + 1,
            phase: n < warmups ? "warmup" : "sample",
            ms: x,
          }),
        ),
      );
      return out;
    };
    const collection = options.collection ?? "isolated";
    const first = reps[0] as Awaited<ReturnType<typeof replicate>>;
    return timingRecord(
      {
        claim: "REQ-RUN-249 NFT-2: SQLite commit-group latency and the replay of one run",
        subjectDigest: unwrap(digest({ part: "ledger", benchmark: "nft2@1" }), "nft2"),
        qualification: {
          host: timingHost(),
          durability: { store: "sqlite", mode: first.mode },
          workload: {
            name: "r2-seeded-run",
            parameters: {
              seed: R2_WORKLOAD.seed,
              steps,
              groups: first.groups.length,
              events: first.events,
              toolCalls: first.calls,
            },
          },
        },
      },
      [
        { name: "commit-group", values: reps.map((r) => r.groups) },
        { name: "replay", values: reps.map((r) => [r.replay]) },
      ].map(({ name, values }) => ({
        basis: monotonicClock.basis,
        condition: { name, collection, ...iterations(values) },
      })),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The nearest-rank percentile `q` of `values`. */
export const percentile = (values: readonly number[], q: number): number =>
  [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(q * values.length) - 1)] ?? Number.NaN;
export interface Nft2Judgement {
  /** `met` only when the record is a valid timing claim and every target holds; otherwise the claim is held. */
  readonly verdict: "met" | "held";
  readonly targets: readonly {
    readonly target: "commit-group-p50" | "commit-group-p99" | "replay-p50";
    readonly limitMs: number;
    readonly observedMs: number;
    readonly met: boolean;
  }[];
  readonly invalid: readonly string[];
}
/** Sets a record against REQ-RUN-249's SQLite targets; an invalid record or any miss holds the claim. */
export function judgeNft2(record: TimingRecord): Nft2Judgement {
  const valid = checkTimingClaim(record);
  const ms = (name: string) =>
    record.conditions.find((c) => c.name === name)?.samples.map((s) => s.ms) ?? [];
  const targets = (
    [
      ["commit-group-p50", NFT2_TARGETS.commitP50, percentile(ms("commit-group"), 0.5)],
      ["commit-group-p99", NFT2_TARGETS.commitP99, percentile(ms("commit-group"), 0.99)],
      ["replay-p50", NFT2_TARGETS.replay, percentile(ms("replay"), 0.5)],
    ] as const
  ).map(([target, limitMs, observedMs]) => ({
    target,
    limitMs,
    observedMs,
    met: observedMs <= limitMs,
  }));
  const invalid = valid.ok ? [] : valid.error.map((i) => i.code);
  return {
    verdict: invalid.length === 0 && targets.every((t) => t.met) ? "met" : "held",
    targets,
    invalid,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf("--out");
  const startLoad = loadavg();
  const record = await runNft2();
  // The host's load around the run, beside the record, which keeps only its declared fields.
  const load = { start: startLoad, end: loadavg() };
  const out = { recordedAt: new Date().toISOString(), load, record, judgement: judgeNft2(record) };
  if (at > 0 && process.argv[at + 1]) {
    writeFileSync(process.argv[at + 1] as string, `${JSON.stringify(out, null, 2)}\n`);
  }
  process.stdout.write(`${JSON.stringify(out.judgement)}\n`);
}
