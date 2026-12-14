// T99a deliverable 3's checks (REQ-ARCH-909, REQ-ARCH-911; ADR-389): the NFT-6 table names landed cases,
// the report builder writes T99's lines as `judgeNft` and `nft6Verdict` judge them and refuses a record
// that is not 5 measured runs after one warm-up run, and the committed report holds what it was built from.
// No case asserts a figure; the committed report is a frozen, dated artifact.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest, unwrap } from "@heniochos/contracts";
import {
  type NftReport,
  type SampledCondition,
  type TimingCollection,
  type TimingRecord,
  NFT_TARGETS,
  checkNftReport,
  judgeNft,
  monotonicClock,
  sampleTiming,
  timingHost,
  timingRecord,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  CAPS,
  type Nft34Record,
  SOURCES,
  nft1Lines,
  nft4Line,
  nft6Line,
  t99aReport,
  t99bReport,
} from "./nft-lines.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string): unknown => JSON.parse(readFileSync(`${ROOT}${path}`, "utf8"));
const NFT1 = NFT_TARGETS.filter((t) => t.nft === "NFT-1" && t.platform === "darwin-arm64");
const PLATFORM = { os: "darwin", arch: "arm64", version: "23.4.0" } as const;

/** A record in the driver's layout: `runs` conditions, run 1's warm-ups the warm-up run's samples. */
function laidOut(
  sampled: readonly SampledCondition[],
  parameters: { readonly runs: number; readonly warmupRuns: number },
): TimingRecord {
  return timingRecord(
    {
      claim: "T99a's builder checks: a record in the NFT-1 driver's layout",
      subjectDigest: unwrap(digest({ part: "kernel", benchmark: "nft1-check" }), "t99a"),
      qualification: {
        host: timingHost(),
        durability: { store: "sqlite", mode: "sqlite-wal-full-fullfsync" },
        workload: { name: "nft1-coding-run", parameters: { steps: 6, ...parameters } },
      },
    },
    sampled,
  );
}
/** `runs` conditions of `samples` fixed figures each, run 1 with `warmups` warm-ups before them. */
function fixed(runs: number, ms: number, warmups = 5, samples = 5): SampledCondition[] {
  const at = (from: number, n: number, phase: "warmup" | "sample") =>
    Array.from({ length: n }, (_e, i) => ({ iteration: from + i + 1, phase, ms }));
  return Array.from({ length: runs }, (_e, i) => {
    const w = i === 0 ? warmups : 0;
    const collection: TimingCollection = "parallel-suite";
    const condition = {
      name: `nft1.run-${String(i + 1)}`,
      collection,
      warmups: at(0, w, "warmup"),
      samples: at(w, samples, "sample"),
    };
    return { basis: monotonicClock.basis, condition };
  });
}
/** The builder over T99's committed report and `record` in place of the committed NFT-1 record. */
const over = (record: TimingRecord) =>
  t99aReport("2026-12-12T00:00:00.000Z", (path) =>
    path === SOURCES.nft1 ? { record } : read(path),
  );

describe("T99a's NFT report builder (deliverable 3)", () => {
  it("cites, for each NFT-6 cap with a case, a title that occurs in its file", () => {
    const cited = CAPS.flatMap((c) => (c.file === undefined ? [] : [c]));
    expect(cited.length).toBeGreaterThan(0);
    for (const c of cited) {
      expect([
        c.name,
        readFileSync(`${ROOT}${c.file ?? ""}`, "utf8").includes(c.title ?? ""),
      ]).toEqual([c.name, true]);
    }
  });

  it("builds a report from a short-run record that checkNftReport accepts, one NFT-1 line per run and target and a line for each NFT-6 cap", async () => {
    const sampled: SampledCondition[] = [];
    for (let n = 1; n <= 5; n += 1) {
      const warmups = n === 1 ? 5 : 0;
      const options = { warmups, samples: 5, collection: "parallel-suite" as const };
      sampled.push(await sampleTiming(`nft1.run-${String(n)}`, () => Promise.resolve(), options));
    }
    const report = over(laidOut(sampled, { runs: 5, warmupRuns: 1 }));
    expect(checkNftReport(report).ok).toBe(true);
    const darwin = report.lines.filter((l) => l.nft === "NFT-1" && l.platform.os === "darwin");
    expect(darwin.map((l) => [l.cell, l.samples, l.warmups])).toEqual(
      NFT1.flatMap((t) =>
        [1, 2, 3, 4, 5].map((n) => [
          `nft-1.${t.name}.darwin-arm64.run-${String(n)}`,
          5,
          n === 1 ? 5 : 0,
        ]),
      ),
    );
    const six = report.lines.filter((l) => l.nft === "NFT-6" && l.target.tier === "C0");
    expect(six.map((l) => l.target.name)).toEqual(["operations-page", ...CAPS.map((c) => c.name)]);
    expect(six[0]).toMatchObject({ notRun: "skipped", reason: "no-c0-operations-list" });
    expect(report.lines.some((l) => l.reason === "measured-by-t99a")).toBe(false);
  });

  it("refuses a record of 4 measured runs, and one whose warm-up run is counted as measured", () => {
    const [target] = NFT1;
    if (target === undefined) {
      throw new Error("NFT-1 has a darwin-arm64 target");
    }
    const four = laidOut(fixed(4, 1), { runs: 4, warmupRuns: 1 });
    expect(() => nft1Lines(four, target)).toThrow(/^nft1_runs_insufficient/u);
    // The driver counting the warm-up run as measured: six runs, or run 1 with no warm-ups.
    const six = laidOut(fixed(6, 1), { runs: 5, warmupRuns: 1 });
    const bare = laidOut(fixed(5, 1, 0), { runs: 5, warmupRuns: 1 });
    expect(() => nft1Lines(six, target)).toThrow(/^nft1_warmup_counted/u);
    expect(() => nft1Lines(bare, target)).toThrow(/^nft1_warmup_counted/u);
  });

  it("writes every NFT-1 line held over a built record whose runs' samples pass NFT-1's limits, and the claim held", () => {
    const built = laidOut(fixed(5, 30), { runs: 5, warmupRuns: 1 });
    const lines = NFT1.flatMap((t) => nft1Lines(built, t));
    expect(lines.map((l) => l.verdict)).toEqual(Array.from({ length: 10 }, () => "held"));
    const report = over(built);
    expect(report.claims).toContainEqual({
      nft: "NFT-1",
      platform: "darwin-arm64",
      verdict: "held",
    });
  });

  it("writes an NFT-6 count past its cap held and one at its cap met", () => {
    const [cap] = CAPS;
    if (cap === undefined) {
      throw new Error("NFT-6 has a cap");
    }
    const at = (observed: number) => nft6Line({ ...cap, observed, overflows: 5 }, PLATFORM);
    expect([at(cap.limit + 1).verdict, at(cap.limit).verdict]).toEqual(["held", "met"]);
  });

  // The committed report and its record are frozen, dated artifacts of this ticket's run.
  it("holds the committed report: checked, built from the committed record, T99's other lines as committed", () => {
    const report = read("docs/build/reports/T99a-nft-macos.json") as NftReport;
    const t99 = read(SOURCES.t99) as NftReport;
    const { record } = read(SOURCES.nft1) as { readonly record: TimingRecord };
    expect(checkNftReport(report).ok).toBe(true);
    const darwin = report.lines.filter((l) => l.nft === "NFT-1" && l.platform.os === "darwin");
    expect(darwin).toEqual(NFT1.flatMap((t) => nft1Lines(record, t)));
    expect(darwin.map((l) => l.verdict)).toEqual(
      NFT1.flatMap((t) =>
        record.conditions.map(
          (c) =>
            judgeNft({ cell: "", part: "kernel", target: t, source: "", record, condition: c.name })
              .verdict,
        ),
      ),
    );
    const kept = t99.lines.filter((l) => l.reason !== "measured-by-t99a");
    expect(report.lines.filter((l) => kept.some((k) => k.cell === l.cell))).toEqual(kept);
    expect(report.lines.some((l) => l.reason === "measured-by-t99a")).toBe(false);
    expect(report.claims).toContainEqual({ nft: "NFT-6", platform: "any", verdict: "not-run" });
  });
});

// T99b deliverable 4's checks (REQ-ARCH-910; ADR-390): the builder writes NFT-3's warm and cold-cache
// lines, NFT-4's measured lines by `nft4Verdict` and its 200-step line not-run, over a record in the
// NFT-3/4 driver's layout, and the committed report is what the committed records build.
const MIB = 1_048_576;
const T99B_AT = "2026-12-13T00:00:00.000Z";
/** A record in the NFT-3/4 driver's layout: 3 warm-ups and 5 starts, each start's memory in bytes. */
async function nft34(steady: number, custody: number): Promise<Nft34Record> {
  const options = { warmups: 3, samples: 5, collection: "parallel-suite" as const };
  const sampled = await sampleTiming("nft3.warm", () => Promise.resolve(), options);
  const record = timingRecord(
    {
      claim: "T99b's builder checks: a record in the NFT-3/4 driver's layout",
      subjectDigest: unwrap(digest({ part: "reference-agent", benchmark: "nft34-check" }), "t99b"),
      qualification: {
        host: timingHost(),
        durability: { store: "sqlite", mode: "sqlite-wal-full-fullfsync" },
        workload: {
          name: "nft3-cold-start",
          parameters: { samples: 5, warmups: 3, idleTurns: 256 },
        },
      },
    },
    [sampled],
  );
  const { warmups, samples } = sampled.condition;
  const starts = [...warmups, ...samples].map((i) => ({
    phase: i.phase,
    kernel: { steady },
    custody,
  }));
  return { record, memory: { starts } };
}
/** The builder over T99a's committed report and `run` in place of the committed NFT-3/4 record. */
const overT99b = (run: Nft34Record) =>
  t99bReport(T99B_AT, (path) => (path === SOURCES.nft34 ? run : read(path)));
const onMac = (r: NftReport, nft: string) =>
  r.lines.filter((l) => l.nft === nft && l.target.platform === "darwin-arm64");

describe("T99b's NFT-3 and NFT-4 lines (deliverable 4)", () => {
  it("builds T99b's report from a short-run record that checkNftReport accepts: NFT-3 warm and cold-cache, NFT-4 measured at idle and its 200-step line not-run, T99a's other lines as committed", async () => {
    const report = overT99b(await nft34(100 * MIB, 50 * MIB));
    expect(checkNftReport(report).ok).toBe(true);
    const three = NFT_TARGETS.filter((t) => t.nft === "NFT-3" && t.platform === "darwin-arm64");
    expect(onMac(report, "NFT-3").map((l) => [l.cell, l.samples, l.warmups, l.reason])).toEqual(
      three.flatMap((t) => [
        [`nft-3.${t.name}.darwin-arm64.warm`, 5, 3, undefined],
        [`nft-3.${t.name}.darwin-arm64.cold-cache`, 0, 0, "cold-cache-needs-privileged-purge"],
      ]),
    );
    const four = onMac(report, "NFT-4");
    expect(four.map((l) => [l.target.name, l.samples, l.warmups, l.notRun, l.reason])).toEqual([
      ["engine-rss-idle", 5, 3, undefined, undefined],
      ["engine-rss-run", 0, 0, "blocked", "200-step-run-needs-model-and-sandbox"],
      ["custody-rss", 5, 3, undefined, undefined],
    ]);
    // The 200-step line quotes T99a's warm-up run inside ADR-389's envelope, and judges nothing.
    const { rss } = read(SOURCES.nft1) as { readonly rss: { readonly warmup: { peak: number } } };
    const quoted = four[1]?.qualification.join(" ") ?? "";
    expect([quoted.includes(rss.warmup.peak.toLocaleString("en-US")), four[1]?.source]).toEqual([
      true,
      SOURCES.nft1,
    ]);
    expect(quoted).toMatch(/never judged against 300 MiB.+ADR-389 decision 4/u);
    const t99a = read(SOURCES.t99a) as NftReport;
    const kept = t99a.lines.filter((l) => l.reason !== "measured-by-t99b");
    expect(report.lines.filter((l) => kept.some((k) => k.cell === l.cell))).toEqual(kept);
    expect(report.lines.some((l) => l.reason === "measured-by-t99b")).toBe(false);
  });

  it("writes each NFT-4 line met at its role's limit and held past it, by nft4Verdict, and the claim held", async () => {
    const t99a = read(SOURCES.t99a) as NftReport;
    const idle = t99a.lines.filter(
      (l) =>
        l.reason === "measured-by-t99b" && l.nft === "NFT-4" && l.target.name !== "engine-rss-run",
    );
    const verdicts = (run: Nft34Record) =>
      idle.map((l) => [l.target.name, nft4Line(l, run, l.platform).verdict]);
    const past = await nft34(150 * MIB + 1024, 80 * MIB + 1024);
    expect(verdicts(await nft34(150 * MIB, 80 * MIB))).toEqual([
      ["engine-rss-idle", "met"],
      ["custody-rss", "met"],
    ]);
    expect(verdicts(past)).toEqual([
      ["engine-rss-idle", "held"],
      ["custody-rss", "held"],
    ]);
    expect(overT99b(past).claims).toContainEqual({
      nft: "NFT-4",
      platform: "darwin-arm64",
      verdict: "held",
    });
  });

  // The committed report and its record are frozen, dated artifacts of this ticket's run.
  it("holds T99b's committed report: checked, built from the committed records, T99a's other lines as committed", () => {
    const report = read("docs/build/reports/T99b-nft-macos.json") as NftReport;
    expect(checkNftReport(report).ok).toBe(true);
    expect(t99bReport(report.observedAt)).toEqual(report);
    const t99a = read(SOURCES.t99a) as NftReport;
    const kept = t99a.lines.filter((l) => l.reason !== "measured-by-t99b");
    expect(report.lines.filter((l) => kept.some((k) => k.cell === l.cell))).toEqual(kept);
    expect(report.lines.some((l) => l.reason === "measured-by-t99b")).toBe(false);
  });
});
