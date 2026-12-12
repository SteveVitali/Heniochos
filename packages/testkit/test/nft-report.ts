// T99's NFT report (deliverable 4; REQ-ARCH-909, -910, -911; ADR-387): spec §14.2's targets set
// against the records committed at T99, on the named Mac. NFT-2's lines are T72's record
// (`T72-nft2-sqlite.json`, ADR-246) and NFT-5's are T97a's (`T97a-nft5-macos.json`, ADR-380), judged
// on the composed handle path by ruling 1 for T99. Every other line is not-run in T17's classes:
// `blocked` with the insert that measures it (T99a: NFT-1 and NFT-6; T99b: NFT-3 and NFT-4),
// `unavailable` on Linux, which has no host in round 1 until LV-12, and `skipped` for C1. It runs no
// measurement. `node test/nft-report.ts --out <file>` writes the report.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest, unwrap } from "@heniochos/contracts";
import {
  NFT_TARGETS,
  type NftId,
  type NftLine,
  type NftReport,
  type NftTarget,
  type TimingRecord,
  judgeNft,
  nftReport,
} from "@heniochos/testkit";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
/** The committed records this report reads, by their paths in the tree. */
export const SOURCES = {
  nft2: "docs/build/reports/T72-nft2-sqlite.json",
  nft5: "docs/build/reports/T97a-nft5-macos.json",
} as const;
/** A committed report's timing record. */
export const recordOf = (path: string): TimingRecord =>
  (JSON.parse(readFileSync(`${ROOT}${path}`, "utf8")) as { record: TimingRecord }).record;

const PART: Readonly<Record<NftId, string>> = {
  "NFT-1": "kernel",
  "NFT-2": "ledger",
  "NFT-3": "reference-agent",
  "NFT-4": "reference-agent",
  "NFT-5": "sandbox",
  "NFT-6": "kernel",
};
/** The inserts that measure the lines ruling 1 for T99 moved. */
const MOVED: Readonly<Partial<Record<NftId, string>>> = {
  "NFT-1": "measured-by-t99a",
  "NFT-3": "measured-by-t99b",
  "NFT-4": "measured-by-t99b",
  "NFT-6": "measured-by-t99a",
};
const NFT2_CONDITION: Readonly<Record<string, string>> = {
  "commit-group-p50": "commit-group",
  "commit-group-p99": "commit-group",
  "commit-group-rate": "commit-group",
  "replay-p50": "replay",
};
const NFT2_QUALIFICATION = [
  "T72's record (ADR-246): R2's seeded 200-step run through the real ledger, SQLite WAL with synchronous=FULL and fullfsync, one warm-up replicate and five sampled, pooled by nearest rank",
  "macOS arm64 is provisional for NFT-2: its measured basis is a Linux VM (X3 §9)",
  "commit-group-rate is the samples per second of their summed time, from one sequential writer; T72 timed no separate throughput run",
];
const NFT5_QUALIFICATION = [
  "the composed handle path (ruling 1 for T99, point 3): each exec on the macOS handle appends three fence-registry rows, each fsynced (ADR-380)",
  "the two conditions were sampled one after the other, not round-robin as S1 sampled them",
  "/usr/bin/true through the handle, with its checks, against a plain execFile, where S1 timed bare sandbox-exec of /bin/sh -c true against /bin/sh -c true",
  "p99 is the sandboxed condition's nearest-rank 99th percentile less the plain median",
];

const cellOf = (t: NftTarget) => `${t.nft.toLowerCase()}.${t.name}.${t.platform}`;

/** T99's lines over every target: NFT-2 and NFT-5 on the named Mac from their records, the rest not-run. */
export function t99Lines(read: (path: string) => TimingRecord = recordOf): NftLine[] {
  const [nft2, nft5] = [read(SOURCES.nft2), read(SOURCES.nft5)];
  const host = nft5.qualification.host;
  const named = { os: host.os, arch: host.arch, version: host.osVersion };
  const onMac = (t: NftTarget) => t.platform === `${host.os}-${host.arch}`;
  return NFT_TARGETS.map((target) => {
    const base = { cell: cellOf(target), part: PART[target.nft], target };
    if (target.nft === "NFT-2" && onMac(target)) {
      const condition = NFT2_CONDITION[target.name] ?? target.name;
      const qualification = NFT2_QUALIFICATION;
      return judgeNft({ ...base, source: SOURCES.nft2, record: nft2, condition, qualification });
    }
    if (target.nft === "NFT-5" && onMac(target)) {
      const measured = { record: nft5, condition: "sandboxed", minus: "plain" };
      return judgeNft({
        ...base,
        source: SOURCES.nft5,
        ...measured,
        qualification: NFT5_QUALIFICATION,
      });
    }
    const missing =
      target.tier !== "C0"
        ? { notRun: "skipped" as const, reason: `later-slice-${target.tier.toLowerCase()}` }
        : target.platform === "linux-x64"
          ? { notRun: "unavailable" as const, reason: "no-linux-host-until-lv-12" }
          : { notRun: "blocked" as const, reason: MOVED[target.nft] ?? "not-measured" };
    const platform =
      target.platform === "linux-x64"
        ? { os: "linux", arch: "x64", version: "unset" }
        : target.platform === "remote"
          ? { os: "remote", arch: "any", version: "unset" }
          : named;
    return judgeNft({ ...base, source: "none", ...missing, platform });
  });
}

/** The report over T99's lines, bound to the two records it reads. */
export function t99Report(
  observedAt: string,
  read: (path: string) => TimingRecord = recordOf,
): NftReport {
  const subject = [SOURCES.nft2, SOURCES.nft5].map((p) => read(p).subjectDigest);
  const subjectDigest = unwrap(digest({ report: "T99", subject }), "testkit");
  return nftReport(
    { observedAt: observedAt as NftReport["observedAt"], subjectDigest },
    t99Lines(read),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf("--out");
  const report = t99Report(new Date().toISOString());
  if (at > 0 && process.argv[at + 1]) {
    writeFileSync(process.argv[at + 1] as string, `${JSON.stringify(report, null, 2)}\n`);
  }
  process.stdout.write(`${JSON.stringify(report.claims)}\n`);
}
