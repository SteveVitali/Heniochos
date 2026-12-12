// T99 (REQ-ARCH-909, -910, -911; ADR-387): the NFT report. AC1: a seeded regression past a target
// holds the claim, never passes it, and the aggregate carries T72's NFT-2 lines as T72 judged them.
// AC3: NFT-5 carries T97a's record on the named Mac, held on the composed handle path, with Linux
// not-run until LV-12. AC4: the report validates against T17's vocabulary, covers NFT-1 to NFT-6,
// and refuses a line without its sample size, warm-ups, platform or verdict. The committed records
// read here (T72's, T97a's and T99's own report) are frozen, dated artifacts, never living records.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  NFT_IDS,
  NFT_TARGETS,
  type NftLine,
  type NftReport,
  type NftTarget,
  type TimingRecord,
  checkNftReport,
  judgeNft,
  nftReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { SOURCES, t99Lines, t99Report } from "./nft-report.js";

const AT = "2026-12-12T10:00:00.000Z";
const targetOf = (name: string, platform = "darwin-arm64") =>
  NFT_TARGETS.find((t) => t.name === name && t.platform === platform) as NftTarget;
/** A seeded record on the named Mac: one warm-up, then `ms` as its samples. */
const seeded = (ms: readonly number[], o: Partial<TimingRecord> = {}): TimingRecord => ({
  record: "testkit.timing-record",
  schemaVersion: 1,
  claim: "NFT-1: per-step overhead, seeded",
  subjectDigest: `sha256:${"1".repeat(64)}`,
  basis: "monotonic-real",
  qualification: {
    host: {
      os: "darwin",
      osVersion: "23.4.0",
      arch: "arm64",
      cpu: "seeded",
      cores: 1,
      memoryBytes: 1,
      node: "24.22.2",
    },
    durability: { store: "sqlite", mode: "sqlite-wal-full-fullfsync" },
    workload: { name: "seeded-steps", parameters: {} },
  },
  conditions: [
    {
      name: "step",
      collection: "isolated",
      warmups: [{ iteration: 1, phase: "warmup", ms: 50 }],
      samples: ms.map((x, i) => ({ iteration: i + 2, phase: "sample" as const, ms: x })),
    },
  ],
  ...o,
});
const step = (name: string, record: TimingRecord) =>
  judgeNft({
    cell: name,
    part: "kernel",
    target: targetOf(name),
    source: "seeded",
    record,
    condition: "step",
  });
const codes = (r: unknown) => {
  const c = checkNftReport(r);
  return c.ok ? [] : [...new Set(c.error.map((i) => i.code))];
};

describe("the NFT targets (spec §14.2)", () => {
  it("hold §14.2's values for each NFT, with NFT-5 unset on Linux until LV-12", () => {
    const of = (name: string, platform?: string) => targetOf(name, platform).limit;
    expect([
      of("step-overhead-p50"),
      of("step-overhead-p99"),
      of("step-overhead-p50", "linux-x64"),
    ]).toEqual([5, 20, 5]);
    expect([
      of("commit-group-p50"),
      of("commit-group-p99"),
      of("replay-p50"),
      of("commit-group-rate"),
    ]).toEqual([1, 5, 50, 1_000]);
    expect([
      of("cold-start-p50"),
      of("cold-start-p99"),
      of("engine-rss-idle"),
      of("engine-rss-run"),
      of("custody-rss"),
    ]).toEqual([300, 600, 150, 300, 80]);
    expect([of("start-up-p50"), of("start-up-p99"), of("start-up-p50", "linux-x64")]).toEqual([
      15,
      40,
      null,
    ]);
    expect(targetOf("commit-group-rate").direction).toBe("at-least");
    expect(new Set(NFT_TARGETS.map((t) => t.nft))).toEqual(new Set(NFT_IDS));
  });
});

describe("the judgement: a miss holds the claim (AC1)", () => {
  it("meets a seeded record inside the limit and holds the same record slowed past it, its cell failed claim-held", () => {
    const fast = step("step-overhead-p50", seeded([3, 4, 4, 4, 5]));
    expect([fast.verdict, fast.observed, fast.samples, fast.warmups]).toEqual(["met", 4, 5, 1]);
    const slow = step("step-overhead-p50", seeded([6, 6, 7, 7, 8]));
    expect([slow.verdict, slow.observed]).toEqual(["held", 7]);
    const r = nftReport({ observedAt: AT, subjectDigest: `sha256:${"2".repeat(64)}` }, [slow]);
    expect(r.evidence.cells[0]?.attempts[0]).toMatchObject({
      outcome: "failed",
      reason: "claim-held",
    });
    expect(r.claims).toEqual([{ nft: "NFT-1", platform: "darwin-arm64", verdict: "held" }]);
    expect(JSON.stringify(r)).not.toMatch(/pass/u);
  });

  it("holds a tail past p99 while p50 is met, a record checkTimingClaim refuses, and a record from another platform", () => {
    const tail = seeded([3, 3, 3, 3, 30]);
    expect([
      step("step-overhead-p50", tail).verdict,
      step("step-overhead-p99", tail).verdict,
    ]).toEqual(["met", "held"]);
    const fake = step("step-overhead-p50", seeded([3, 3, 3, 3, 3], { basis: "fake" }));
    expect([fake.verdict, fake.qualification]).toEqual([
      "held",
      ["record-invalid: timing_basis_not_real"],
    ]);
    const linux = seeded([3, 3, 3, 3, 3]);
    const host = { ...linux.qualification.host, os: "linux", arch: "x64" };
    const elsewhere = step("step-overhead-p50", {
      ...linux,
      qualification: { ...linux.qualification, host },
    });
    expect([elsewhere.verdict, elsewhere.qualification]).toEqual([
      "held",
      ["measured on linux-x64, not darwin-arm64"],
    ]);
    const unset = judgeNft({
      cell: "u",
      part: "sandbox",
      target: targetOf("start-up-p50", "linux-x64"),
      source: "seeded",
      record: linux,
      condition: "step",
    });
    expect(unset.verdict).toBe("held");
  });
});

describe("T99's report over the committed records (AC1, AC3, AC4)", () => {
  const lines = t99Lines();
  const line = (cell: string) => lines.find((l) => l.cell === cell) as NftLine;
  const t72 = JSON.parse(
    readFileSync(fileURLToPath(new URL(`../../../${SOURCES.nft2}`, import.meta.url)), "utf8"),
  ) as {
    judgement: { targets: { target: string; observedMs: number }[] };
  };

  it("carries T72's NFT-2 lines as T72 judged them, all held, and the derived rate held", () => {
    for (const { target, observedMs } of t72.judgement.targets) {
      expect([
        line(`nft-2.${target}.darwin-arm64`).observed,
        line(`nft-2.${target}.darwin-arm64`).verdict,
      ]).toEqual([observedMs, "held"]);
    }
    expect(line("nft-2.commit-group-p50.darwin-arm64")).toMatchObject({
      samples: 4485,
      warmups: 897,
    });
    const rate = line("nft-2.commit-group-rate.darwin-arm64");
    expect([rate.verdict, (rate.observed ?? 0) < 1_000]).toEqual(["held", true]);
  });

  it("judges NFT-5 on the composed handle path: p50 held at T97a's median difference, p99 met, the claim held, Linux not-run", () => {
    const medians = (
      JSON.parse(
        readFileSync(fileURLToPath(new URL(`../../../${SOURCES.nft5}`, import.meta.url)), "utf8"),
      ) as { medians: { difference: number } }
    ).medians;
    const [p50, p99] = [
      line("nft-5.start-up-p50.darwin-arm64"),
      line("nft-5.start-up-p99.darwin-arm64"),
    ];
    expect([p50.verdict, p50.observed, p50.samples, p50.warmups]).toEqual([
      "held",
      medians.difference,
      20,
      3,
    ]);
    expect([p99.verdict, (p99.observed ?? 99) <= 40]).toEqual(["met", true]);
    expect(p50.qualification.join(" ")).toMatch(/three fence-registry rows, each fsynced/u);
    expect(line("nft-5.start-up-p50.linux-x64")).toMatchObject({
      verdict: "not-run",
      notRun: "unavailable",
      reason: "no-linux-host-until-lv-12",
    });
    const report = t99Report(AT);
    expect(
      report.claims.find((c) => c.nft === "NFT-5" && c.platform === "darwin-arm64")?.verdict,
    ).toBe("held");
    expect(report.claims.some((c) => c.verdict === "met")).toBe(false);
  });

  it("leaves the moved lines blocked with their insert, Linux unavailable and C1 skipped", () => {
    expect(line("nft-1.step-overhead-p50.darwin-arm64")).toMatchObject({
      notRun: "blocked",
      reason: "measured-by-t99a",
    });
    expect(line("nft-3.cold-start-p50.darwin-arm64")).toMatchObject({
      notRun: "blocked",
      reason: "measured-by-t99b",
    });
    expect(line("nft-6.operations-page.any")).toMatchObject({
      notRun: "blocked",
      reason: "measured-by-t99a",
    });
    expect(line("nft-6.sse-replay-events.any")).toMatchObject({
      notRun: "skipped",
      reason: "later-slice-c1",
    });
    const judged = lines.filter((l) => l.verdict !== "not-run").map((l) => l.nft);
    expect(judged).toEqual(["NFT-2", "NFT-2", "NFT-2", "NFT-2", "NFT-5", "NFT-5"]);
  });

  it("is the committed report, which validates", () => {
    const committed = JSON.parse(
      readFileSync(
        fileURLToPath(new URL("../../../docs/build/reports/T99-nft-macos.json", import.meta.url)),
        "utf8",
      ),
    ) as NftReport;
    expect(codes(committed)).toEqual([]);
    expect([committed.lines, committed.claims]).toEqual([lines, t99Report(AT).claims]);
  });
});

describe("checkNftReport (AC4)", () => {
  const report = t99Report(AT);
  const edit = (i: number, change: (l: Record<string, unknown>) => void) => {
    const r = structuredClone(report) as unknown as { lines: Record<string, unknown>[] };
    change(r.lines[i] as Record<string, unknown>);
    return r;
  };
  const measured = report.lines.findIndex((l) => l.verdict === "held");

  it("validates T99's report: T17's evidence, one cell per line, every NFT covered", () => {
    expect(codes(report)).toEqual([]);
    expect(report.evidence.cells.map((c) => c.id)).toEqual(report.lines.map((l) => l.cell));
  });

  it("refuses a line missing its sample size, warm-ups, platform or verdict", () => {
    expect(codes(edit(measured, (l) => delete l.samples))).toContain("nft_samples_missing");
    expect(codes(edit(measured, (l) => delete l.warmups))).toContain("nft_warmups_missing");
    expect(codes(edit(measured, (l) => delete l.platform))).toContain("nft_platform_missing");
    expect(codes(edit(measured, (l) => (l.verdict = "passed")))).toContain("nft_verdict_missing");
  });

  it("refuses a met line past its limit, a measured line under five samples, a not-run line with a figure, and a claim its lines contradict", () => {
    expect(codes(edit(measured, (l) => (l.verdict = "met")))).toContain("nft_verdict_inconsistent");
    expect(codes(edit(measured, (l) => (l.samples = 4)))).toContain("nft_samples_insufficient");
    const notRun = report.lines.findIndex((l) => l.verdict === "not-run");
    expect(codes(edit(notRun, (l) => (l.observed = 1)))).toContain("nft_verdict_inconsistent");
    const claims = report.claims.map((c) => ({ ...c, verdict: "met" }));
    expect(codes({ ...report, claims })).toEqual(["nft_claim_inconsistent"]);
  });

  it("refuses a line whose target is not §14.2's, a widened limit or a flipped direction among them", () => {
    const wider = edit(measured, (l) => (l.target = { ...(l.target as NftTarget), limit: 100 }));
    expect(codes(wider)).toContain("nft_target_altered");
    const flipped = edit(
      measured,
      (l) => (l.target = { ...(l.target as NftTarget), direction: "at-least" }),
    );
    expect(codes(flipped)).toContain("nft_target_altered");
    const own = { ...targetOf("step-overhead-p50"), name: "queue-cap", statistic: "max" as const };
    const line = judgeNft({
      cell: "own",
      part: "kernel",
      target: own,
      source: "seeded",
      record: seeded([1, 1, 1, 1, 1]),
      condition: "step",
    });
    expect([
      line.verdict,
      codes(
        nftReport({ observedAt: AT, subjectDigest: report.evidence.subjectDigest }, [
          ...report.lines,
          line,
        ]),
      ),
    ]).toEqual(["met", []]);
  });

  it("refuses a cell whose outcome is not the line's verdict, an uncovered NFT, invalid evidence and a missing statement", () => {
    const cells = report.evidence.cells.map((c, i) =>
      i === measured ? { ...c, attempts: [{ ...c.attempts[0], outcome: "passed" }] } : c,
    );
    expect(codes({ ...report, evidence: { ...report.evidence, cells } })).toContain(
      "nft_cell_mismatch",
    );
    const reasons = report.evidence.cells.map((c, i) =>
      i === measured ? { ...c, attempts: [{ ...c.attempts[0], reason: "noise" }] } : c,
    );
    expect(codes({ ...report, evidence: { ...report.evidence, cells: reasons } })).toEqual([
      "nft_cell_mismatch",
    ]);
    const without = report.lines.filter((l) => l.nft !== "NFT-6");
    expect(
      codes(nftReport({ observedAt: AT, subjectDigest: report.evidence.subjectDigest }, without)),
    ).toEqual(["nft_uncovered"]);
    expect(codes({ ...report, evidence: { ...report.evidence, observedAt: "now" } })).toContain(
      "binding_invalid",
    );
    expect(codes({ ...report, statement: "fast" })).toEqual(["nft_statement_missing"]);
  });
});
