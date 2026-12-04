// T82b (ADR-273): S3's owner scenarios in shards. A fixture kit with three shards over every
// verdict S3 gives merges into the report its unsharded run gives, but for `at` and `runtime`. A
// missing result is not-run; a mismatched result and a bad declaration fail S3 by name; a shard run
// that threw outside a scenario fails S3 as an in-process throw does. Every other runner test is
// unchanged.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  type ConformanceReport,
  type RunOptions,
  type Scenario,
  type ShardResult,
  type StandaloneKit,
  runShard,
  runStandalone,
  steppedClock,
  validateConformanceReport,
} from "../src/index.js";
import {
  CI_SIDE,
  SUBJECT,
  type StepGuardConfig,
  type StepGuardDeps,
  boundedPartKit,
} from "./kit.js";

type Kit = StandaloneKit<StepGuardConfig, StepGuardDeps>;
const DAY = 86_400_000;
/** The merging run's instant, day 10: one record is live then, the other expired on day 5. */
const run = (kit: Kit, over: Partial<RunOptions> = {}): Promise<ConformanceReport> =>
  runStandalone(kit, {
    subject: SUBJECT,
    stages: CI_SIDE,
    probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    clock: steppedClock(10 * DAY, 1000),
    ...over,
  });
const day = (n: number) => new Date(n * DAY).toISOString().replace(".000", "");
const flake = (cell: string, from: number, to: number) => ({
  cell,
  flake: {
    owner: "kit-owner",
    symptom: "timing",
    failures: 1,
    runs: 4,
    tracking: "issue-1",
    resolution: "fix the wait",
  },
  quarantinedAt: day(from),
  expiresAt: day(to),
});
const holds = (id: string, value: boolean, mode?: Scenario["mode"]): Scenario => ({
  id,
  ...(mode ? { mode } : {}),
  run: async () => [{ name: "held", holds: value }],
});
const SCENARIOS: readonly Scenario[] = [
  holds("passes", true),
  holds("in-the-main-run", true),
  holds("fails", false),
  {
    id: "throws",
    run: async () => {
      throw new Error("the scenario's own failure");
    },
  },
  { id: "asserts-nothing", run: async () => [] },
  holds("quarantined", false, "real-local"),
  holds("expired", false, "real-local"),
  {
    id: "emits-outside-its-namespace",
    run: async (f) => {
      const schema = { id: "heniochos/testkit/x@1", digest: SUBJECT.implDigest };
      await f.seams.sink.append([{ kind: "_other.request.passed", schema, payload: {} }]);
      return [{ name: "held", holds: true }];
    },
  },
];
const SHARDS = [
  ["fails", "passes"],
  ["throws", "asserts-nothing", "emits-outside-its-namespace"],
  ["quarantined", "expired"],
];
const kit = (over: Partial<Kit> = {}): Kit =>
  boundedPartKit({
    scenarios: SCENARIOS,
    // The records' instants are ISO strings; the runner checks each one.
    quarantines: [flake("quarantined", 1, 20), flake("expired", 1, 5)] as never,
    shards: SHARDS,
    ...over,
  });
/** Each declared shard's result, through JSON as a child process hands it over. */
const shardsOf = async (k: Kit): Promise<ShardResult[]> =>
  JSON.parse(
    JSON.stringify(await Promise.all((k.shards ?? []).map((_, n) => runShard(k, n)))),
  ) as ShardResult[];
const withoutClock = ({ at: _at, runtime: _runtime, ...rest }: ConformanceReport) => rest;
const s3 = (r: ConformanceReport) =>
  r.stages.S3.details.map((d) => `${d.name} ${d.outcome}${d.reason ? ` ${d.reason}` : ""}`);
/** A kit of three passing scenarios over two shards and the main run. */
const passing = (over: Partial<Kit> = {}): Kit =>
  boundedPartKit({
    scenarios: [holds("a", true), holds("b", true), holds("c", true)],
    shards: [["a"], ["b"]],
    ...over,
  });
const HEAVY = 60_000;

describe("S3 in shards (ADR-273)", () => {
  it(
    "merges three shards' results into the unsharded report, but for at and runtime, quarantine applied at the merging run's instant",
    async () => {
      const unsharded = await run(kit());
      expect(s3(unsharded)).toEqual(
        expect.arrayContaining([
          "passes passed",
          "fails failed scenario-assertion-failed",
          "throws failed scenario-threw.error",
          "asserts-nothing failed scenario-without-assertion",
          "quarantined failed scenario-assertion-failed",
          "expired quarantine failed quarantine-expired",
          "expired failed scenario-assertion-failed",
          "s3.namespace _other.request.passed failed event-outside-namespace",
        ]),
      );
      expect(s3(unsharded).indexOf("expired quarantine failed quarantine-expired") + 1).toBe(
        s3(unsharded).indexOf("expired failed scenario-assertion-failed"),
      );
      expect(unsharded.stages.S3.details.find((d) => d.name === "quarantined")?.quarantined).toBe(
        true,
      );
      expect(unsharded.quarantines.map((q) => q.cell)).toEqual(["quarantined"]);
      const merged = await run(kit(), { shards: await shardsOf(kit()) });
      expect(withoutClock(merged)).toEqual(withoutClock(unsharded));
      expect(validateConformanceReport(merged).ok).toBe(true);
    },
    HEAVY,
  );

  it(
    "returns each shard's scenarios in kit order with their findings before quarantine, as JSON",
    async () => {
      const [first, , third] = await shardsOf(kit());
      expect(first).toMatchObject({ record: "testkit.shard-result", shard: 0 });
      expect(first?.scenarios.map((s) => s.assertion.name)).toEqual(["passes", "fails"]);
      expect(third?.scenarios.map((s) => s.assertion)).toEqual([
        { name: "quarantined", outcome: "failed", reason: "scenario-assertion-failed" },
        { name: "expired", outcome: "failed", reason: "scenario-assertion-failed" },
      ]);
      expect(first?.kit).toMatch(/^sha256:[0-9a-f]{64}$/u);
      await expect(runShard({ part: "kernel", tier: "C0" }, 0)).rejects.toThrow(/census/u);
    },
    HEAVY,
  );

  it(
    "runs a scenario in no shard in the merging run, and with no option every scenario in-process",
    async () => {
      const k = passing();
      const results = await shardsOf(k);
      const merged = await run(k, { shards: results });
      expect(withoutClock(merged)).toEqual(withoutClock(await run(k)));
      expect(merged.summary.status).toBe("passed");
      expect(results.flatMap((r) => r.scenarios.map((s) => s.assertion.name))).toEqual(["a", "b"]);
    },
    HEAVY,
  );

  it(
    "makes a missing shard's scenarios not-run blocked, never a pass",
    async () => {
      const k = passing();
      const [first] = await shardsOf(k);
      const r = await run(k, { shards: first ? [first] : [] });
      expect(r.stages.S3.details.find((d) => d.name === "b")).toEqual({
        name: "b",
        outcome: "not-run",
        notRun: "blocked",
        reason: "shard-result-not-supplied",
      });
      expect([r.stages.S3.outcome, r.summary.status]).toEqual(["not-run", "blocked"]);
      expect(validateConformanceReport(r).ok).toBe(true);
    },
    HEAVY,
  );

  it(
    "fails S3 by name on another kit's result, an undeclared shard, two results for one shard and differing ids",
    async () => {
      const k = passing();
      const [first, second] = await shardsOf(k);
      if (!first || !second) {
        throw new Error("the kit declares two shards");
      }
      // Another kit of the same part, with other scenarios.
      const other = passing({ scenarios: [holds("a", true), holds("x", true), holds("b", true)] });
      const longer = { ...second, scenarios: [...second.scenarios, ...first.scenarios] };
      const cases: [ShardResult[], string][] = [
        [[first, (await shardsOf(other))[1] ?? second], "s3.shard 2 failed shard-result-foreign"],
        [[first, second, await runShard(k, 5)], "s3.shard 6 failed shard-result-unexpected"],
        [[first, first, second], "s3.shard 1 failed shard-result-repeated"],
        [[first, longer], "s3.shard 2 failed shard-result-ids-differ"],
      ];
      for (const [shards, failure] of cases) {
        const r = await run(k, { shards });
        expect(s3(r), failure).toContain(failure);
        expect([r.stages.S3.outcome, r.summary.status], failure).toEqual(["failed", "failed"]);
      }
    },
    HEAVY,
  );

  it(
    "fails S3 by name on a declared id the kit lacks, an id in two shards and an empty shard, running every scenario",
    async () => {
      const declarations: [readonly (readonly string[])[], string][] = [
        [[["a"], ["z"]], "shard-scenario-unknown"],
        [[["a"], ["a", "b"]], "shard-scenario-repeated"],
        [[["a"], []], "shard-empty"],
      ];
      for (const [shards, reason] of declarations) {
        const r = await run(passing({ shards }));
        expect(s3(r), reason).toContain(`s3.shard-declaration failed ${reason}`);
        expect(s3(r), reason).toEqual(expect.arrayContaining(["a passed", "b passed", "c passed"]));
        expect(r.summary.status, reason).toBe("failed");
      }
    },
    HEAVY,
  );

  it(
    "gives S3 s3.contract kit-case-threw alone when a shard run threw outside a scenario, as in-process",
    async () => {
      const k = passing();
      const throwing = () => {
        throw new Error("the fixture's own failure");
      };
      const threw = await runShard(k, 1, { fixture: throwing });
      expect(threw).toMatchObject({ shard: 1, scenarios: [], threw: true });
      const [first] = await shardsOf(k);
      const merged = await run(k, { shards: first ? [first, threw] : [threw] });
      expect(merged.stages.S3.details).toEqual([
        { name: "s3.contract", outcome: "failed", reason: "kit-case-threw" },
      ]);
      expect((await run(k, { fixture: throwing })).stages.S3.details).toEqual(
        merged.stages.S3.details,
      );
    },
    HEAVY,
  );

  it("declares the shard function an async export (REQ-DX-129)", () => {
    const policy = JSON.parse(
      readFileSync(new URL("../api/policy.json", import.meta.url), "utf8"),
    ) as { asyncExports: string[] };
    expect(policy.asyncExports).toContain("runShard");
  });
});
