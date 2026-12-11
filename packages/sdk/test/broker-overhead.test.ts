import "./loopback.js";
// T97b deliverable 3 (REQ-SEC-446; ADR-381; ruling 2 for T97b): the broker's per-request overhead on the
// composed build, against S4 F11's macOS reference. Inside one composed run's dispatch, the probe client
// (`probe-support`) times route requests through the composed broker to one scripted loopback upstream,
// each decided by the run's decider (its secret-use consult, `authority.decision.recorded`) and recorded
// (`egress.request.decided`) in the run's SQLite store. It then times direct requests to the same upstream.
// Each condition goes through T20's `sampleTiming` on the monotonic clock, warm-ups apart, one after the
// other, into T20's timing record. The committed report comes from the one case that runs only when
// `T97B_OVERHEAD_OUT` names its absolute path, run alone (`COMMAND`). The two checks run in every suite
// run and never read a duration. No verdict: no spec row sets a per-request figure.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import { digest, unwrap } from "@heniochos/contracts";
import {
  type TimingCollection,
  type TimingRecord,
  checkTimingClaim,
  monotonicClock,
  sampleTiming,
  timingHost,
  timingRecord,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { kindsOf } from "./approval-support.js";
import { STUB_PATH, brokerWorld, stubPreset } from "./broker-support.js";
import { eventsOf } from "./composed-support.js";
import { type Answer, onRoute, placeholderOf, probing, send, upstream } from "./probe-support.js";

const REPORT = fileURLToPath(
  new URL("../../../docs/build/reports/T97b-broker-overhead-macos.json", import.meta.url),
);
const OUT = process.env.T97B_OVERHEAD_OUT;
/** The exact command that writes the committed report on the named Mac, from `packages/sdk`. */
const COMMAND =
  'T97B_OVERHEAD_OUT="$PWD/../../docs/build/reports/T97b-broker-overhead-macos.json" node_modules/.bin/vitest run test/broker-overhead.test.ts -t "writes the committed record" --testTimeout=120000 --hookTimeout=120000';
/** About F11's 110-byte bodies. */
const BODY = "o".repeat(110);

/** Each condition's name, collection, warm-ups and samples, each phase apart: the record's shape. */
const shapeOf = (record: TimingRecord) =>
  record.conditions.map((c) => [
    c.name,
    c.collection,
    c.warmups.length,
    c.samples.length,
    [...c.warmups, ...c.samples].map((i) => i.phase).join() ===
      [...c.warmups.map(() => "warmup"), ...c.samples.map(() => "sample")].join(),
  ]);

/**
 * Samples both conditions inside one composed run's dispatch, route first, and builds the record, its
 * durability the run's SQLite store and the sync mode it describes. Each timed route request must
 * answer 200, and the run must hold one permit and one decided record per route request.
 */
export async function runBrokerOverhead(
  options: {
    readonly warmups?: number;
    readonly samples?: number;
    readonly collection?: TimingCollection;
  } = {},
): Promise<{ readonly record: TimingRecord; readonly mode: string }> {
  const { warmups = 3, samples = 20, collection = "isolated" } = options;
  const w = await brokerWorld(`overhead-${collection}`);
  const u = await upstream();
  const timed: Awaited<ReturnType<typeof sampleTiming>>[] = [];
  const answered = (a: Answer) => {
    if (a.status !== 200) {
      throw new Error(`a timed request answered ${String(a.status)} ${a.refusal ?? ""}`);
    }
  };
  const r = await probing(
    w,
    86,
    {
      "/fixture/bin/probe-overhead": async (c) => {
        const slot = { "x-api-key": placeholderOf(c) };
        const timing = { warmups, samples, collection, clock: monotonicClock };
        timed.push(
          await sampleTiming(
            "route",
            async () => answered(await onRoute(c, STUB_PATH, { headers: slot, body: BODY })),
            timing,
          ),
          await sampleTiming(
            "direct",
            async () => answered(await send(u.port, STUB_PATH, { body: BODY })),
            timing,
          ),
        );
      },
    },
    { preset: stubPreset(u.port), port: u.port },
  );
  const exit = await r.exit();
  const events = await eventsOf(w.k, r.run);
  const n = warmups + samples;
  const permits = kindsOf(events, "authority.decision.recorded").filter((e) => {
    const d = e.payload as { origin?: string; verdict: string; kinds: string[] };
    return d.origin === "egress" && d.verdict === "permit" && d.kinds.includes("secret.use");
  });
  const decided = kindsOf(events, "egress.request.decided").filter(
    (e) => (e.payload as { status: number; basis: string }).basis === "grant",
  );
  if (
    exit.kind !== "ended" ||
    exit.outcome?.kind !== "completed" ||
    [permits, decided].some((x) => x.length !== n)
  ) {
    throw new Error(
      `the measured run did not hold one permit and one record per route request: ${JSON.stringify({ exit, permits: permits.length, decided: decided.length, n })}`,
    );
  }
  const store = w.k.c.store();
  if (!store.ok) {
    throw new Error(`the composed store is not open: ${store.error.code}`);
  }
  const mode = store.value.store.describe().capabilities.durability.mode;
  const record = timingRecord(
    {
      claim:
        "REQ-SEC-446: a route request through the composed build's egress broker, decided and recorded in the run's store, against a direct request to the same loopback upstream",
      subjectDigest: unwrap(digest({ part: "egress", benchmark: "broker-overhead@1" }), "sdk-test"),
      qualification: {
        host: timingHost(),
        durability: { store: "sqlite", mode },
        workload: {
          name: "route-request",
          parameters: {
            path: STUB_PATH,
            bodyBytes: BODY.length,
            order: "sequential",
            conditions: ["route", "direct"],
            command: COMMAND,
          },
        },
      },
    },
    timed,
  );
  return { record, mode };
}

/** The nearest-rank median of a condition's samples. */
const median = (record: TimingRecord, name: string) => {
  const ms = (record.conditions.find((c) => c.name === name)?.samples ?? []).map((s) => s.ms);
  return [...ms].sort((a, b) => a - b)[Math.max(0, Math.ceil(ms.length / 2) - 1)] ?? Number.NaN;
};
/** The host's swap, as `sysctl` reads it. */
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();

describe("the broker's per-request overhead on the composed build (T97b deliverable 3)", () => {
  // Run alone, by `COMMAND`, on the named Mac: skipped, and named as skipped, in every suite run.
  it.runIf(OUT !== undefined && OUT !== "")(
    "writes the committed record: N = 20 per condition after 3 warm-ups, isolated, with the load and swap around it",
    async () => {
      const [startLoad, startSwap] = [loadavg(), swap()];
      const { record } = await runBrokerOverhead();
      const [load, swapped] = [
        { start: startLoad, end: loadavg() },
        { start: startSwap, end: swap() },
      ];
      const [route, direct] = [median(record, "route"), median(record, "direct")];
      const report = {
        recordedAt: new Date().toISOString(),
        load,
        swap: swapped,
        record,
        reference: {
          finding:
            "S4 F11 (docs/design/S4_credentials_egress.md:169-170): a route request through the spike's child-process broker added +0.39 ms unpaced, and +0.55 and +3.62 ms in two paced batches, over a direct request, median, N = 30 per condition",
          form: "F11 timed a route request through the spike's child-process broker against a direct request to the same mock upstream, a fresh TCP connection per request, about 110-byte bodies, no TLS, 5 warm-ups per condition discarded, in one unpaced and two paced batches (docs/design/S4_artifacts/spike-egress-broker.md §6.4, §7). This record times route requests through the composed build's broker and sidecar inside one composed run's dispatch, each decided (the secret-use consult and its authority.decision.recorded) and recorded (egress.request.decided) in the run's SQLite store, against direct requests to the same loopback upstream: a fresh connection per request, 110-byte bodies, no TLS, 3 warm-ups apart, the conditions sampled one after the other.",
          command: COMMAND,
        },
        medians: { route, direct, difference: route - direct },
      };
      writeFileSync(OUT ?? "", `${JSON.stringify(report, null, 2)}\n`);
      expect(checkTimingClaim(record).ok).toBe(true);
    },
  );

  it("yields an admitted record of the committed shape from a short run (N = 5, parallel-suite)", async () => {
    const { record, mode } = await runBrokerOverhead({ samples: 5, collection: "parallel-suite" });
    expect(checkTimingClaim(record).ok).toBe(true);
    expect(shapeOf(record)).toEqual([
      ["route", "parallel-suite", 3, 5, true],
      ["direct", "parallel-suite", 3, 5, true],
    ]);
    expect(record.qualification.durability).toEqual({ store: "sqlite", mode });
  });

  // The committed report is a frozen, dated artifact of this ticket's run on the named Mac.
  it("holds the committed report's admitted record: two conditions of N >= 5 after 3 warm-ups, the route path's durability, the load, the swap, and the medians against S4 F11", () => {
    const report = JSON.parse(readFileSync(REPORT, "utf8")) as {
      readonly record: TimingRecord;
      readonly load: object;
      readonly swap: { readonly start: string; readonly end: string };
      readonly reference: { readonly finding: string; readonly form: string };
      readonly medians: Record<string, number>;
    };
    expect(Object.keys(report)).toEqual([
      "recordedAt",
      "load",
      "swap",
      "record",
      "reference",
      "medians",
    ]);
    expect(checkTimingClaim(report.record).ok).toBe(true);
    const n = report.record.conditions.map((c) => c.samples.length);
    expect(n.every((x) => x >= 5)).toBe(true);
    expect(shapeOf(report.record)).toEqual([
      ["route", "isolated", 3, n[0], true],
      ["direct", "isolated", 3, n[1], true],
    ]);
    const { durability } = report.record.qualification;
    expect([durability.store, /^\S+$/u.test(durability.mode)]).toEqual(["sqlite", true]);
    expect([Object.keys(report.load), Object.keys(report.swap)]).toEqual([
      ["start", "end"],
      ["start", "end"],
    ]);
    expect([report.swap.start, report.swap.end]).toEqual([
      expect.stringMatching(/^total = .+ used = .+ free = /u),
      expect.stringMatching(/^total = .+ used = .+ free = /u),
    ]);
    expect(Object.keys(report.medians)).toEqual(["route", "direct", "difference"]);
    expect(Object.values(report.medians).every(Number.isFinite)).toBe(true);
    expect([report.reference.finding, report.reference.form]).toEqual([
      expect.stringMatching(/^S4 F11 /u),
      expect.stringMatching(/110-byte/u),
    ]);
    expect(JSON.stringify(report)).not.toMatch(/verdict|judgement/u);
  });
});
