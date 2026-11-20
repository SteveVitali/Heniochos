// T72 AC3 (REQ-RUN-249, REQ-ARCH-909; ADR-246): the NFT-2 benchmark records commit-group and replay
// samples on SQLite at full synchronous durability as T20's timing record, at least five samples with
// the warm-ups apart, and its judgement holds the claim on any miss or invalid record, never passing
// one. These tests run a short seeded workload inside the parallel suite and assert no duration; the
// full 200-step run is `node test/nft2.ts`, recorded on the operator's Mac.
import { TIMING_MIN_SAMPLES, type TimingRecord, checkTimingClaim } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { NFT2_TARGETS, judgeNft2, percentile, runNft2 } from "./nft2.js";

const short = () => runNft2({ steps: 3, warmups: 1, samples: 5, collection: "parallel-suite" });
/** `record` with every sample of condition `name` set to `ms`. */
const withSamples = (record: TimingRecord, name: string, ms: number): TimingRecord => ({
  ...record,
  conditions: record.conditions.map((c) =>
    c.name === name ? { ...c, samples: c.samples.map((s) => ({ ...s, ms })) } : c,
  ),
});

describe("the NFT-2 benchmark (AC3)", () => {
  it("records commit groups and the replay as T20's record: synchronous=FULL, five samples or more, warm-ups apart", async () => {
    const record = await short();
    expect(checkTimingClaim(record).ok).toBe(true);
    expect(record.qualification.durability).toEqual({
      store: "sqlite",
      mode: expect.stringMatching(/^sqlite-wal-full/u) as unknown as string,
    });
    const [groups, replay] = record.conditions;
    expect([groups?.name, replay?.name]).toEqual(["commit-group", "replay"]);
    expect(replay?.samples.length).toBe(TIMING_MIN_SAMPLES);
    expect(replay?.warmups.length).toBe(1);
    const perRun = record.qualification.workload.parameters.groups as number;
    expect(groups?.samples.length).toBe(5 * perRun);
    expect(groups?.warmups.length).toBe(perRun);
    expect(record.qualification.workload.parameters.steps).toBe(3);
    // Seeded: the same workload in every replicate and every run.
    expect((await short()).qualification.workload.parameters).toEqual(
      record.qualification.workload.parameters,
    );
  }, 120_000);

  it("holds the claim on a missed target or an invalid record, and is met only when every target holds", async () => {
    const record = await short();
    const fast = withSamples(withSamples(record, "commit-group", 0.5), "replay", 10);
    expect(judgeNft2(fast).verdict).toBe("met");
    const missed = (r: TimingRecord) =>
      ((j) => [j.verdict, j.targets.filter((t) => !t.met).map((t) => t.target)])(judgeNft2(r));
    expect(missed(withSamples(fast, "commit-group", NFT2_TARGETS.commitP50 + 1))).toEqual([
      "held",
      ["commit-group-p50"],
    ]);
    const tail = {
      ...fast,
      conditions: fast.conditions.map((c) =>
        c.name === "commit-group"
          ? { ...c, samples: c.samples.map((s, i) => ({ ...s, ms: i % 50 === 0 ? 9 : 0.5 })) }
          : c,
      ),
    };
    expect(missed(tail)).toEqual(["held", ["commit-group-p99"]]);
    expect(missed(withSamples(fast, "replay", NFT2_TARGETS.replay + 1))).toEqual([
      "held",
      ["replay-p50"],
    ]);
    const fake = { ...fast, basis: "fake" } as unknown as TimingRecord;
    expect([judgeNft2(fake).verdict, judgeNft2(fake).invalid]).toEqual([
      "held",
      ["timing_basis_not_real"],
    ]);
    expect(JSON.stringify(judgeNft2(record))).not.toMatch(/pass/u);
  }, 120_000);

  it("takes nearest-rank percentiles", () => {
    const xs = [5, 1, 4, 2, 3];
    expect([percentile(xs, 0.5), percentile(xs, 0.99), percentile(xs, 0.2)]).toEqual([3, 5, 1]);
  });
});
