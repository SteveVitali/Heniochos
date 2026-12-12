// NFT-1's p50 target set against a seeded record: steps of 4 ms meet it, and the same steps slowed to
// 6 ms hold the claim. No verdict here is a public performance claim.
import type { Digest } from "@heniochos/contracts";
import { NFT_TARGETS, type NftVerdict, type TimingRecord, judgeNft } from "@heniochos/testkit";

const target = NFT_TARGETS.find(
  (t) => t.name === "step-overhead-p50" && t.platform === "darwin-arm64",
);

/** Five seeded steps of `ms` each on the named Mac, after one warm-up kept apart. */
function seeded(ms: number): TimingRecord {
  const host = { os: "darwin", osVersion: "23.4.0", arch: "arm64", cpu: "seeded", cores: 1 };
  return {
    record: "testkit.timing-record",
    schemaVersion: 1,
    claim: "NFT-1: per-step overhead, seeded",
    subjectDigest: `sha256:${"0".repeat(64)}` as Digest,
    basis: "monotonic-real",
    qualification: {
      host: { ...host, memoryBytes: 1, node: "24.15.0" },
      durability: { store: "sqlite", mode: "sqlite-wal-full-fullfsync" },
      workload: { name: "seeded-steps", parameters: { steps: 5 } },
    },
    conditions: [
      {
        name: "step",
        collection: "isolated",
        warmups: [{ iteration: 1, phase: "warmup", ms }],
        samples: [2, 3, 4, 5, 6].map((iteration) => ({ iteration, phase: "sample" as const, ms })),
      },
    ],
  };
}

/** The verdict on steps of `ms`: met inside NFT-1's 5 ms, held past it, never passed. */
export function verdictAt(ms: number): NftVerdict {
  if (target === undefined) {
    throw new Error("NFT-1's p50 target is missing");
  }
  const record = seeded(ms);
  const line = { cell: "nft-1.example", part: "kernel", target, source: "seeded" };
  return judgeNft({ ...line, record, condition: "step" }).verdict;
}
