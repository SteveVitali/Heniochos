// T100b AC3's cases (A4; ADR-395): the NFT-report reader. Its exact cases read a fixed list of the
// committed reports of T99, T99a and T99b and FIX.6's record: each is a dated record that later work
// never rewrites (a new measurement is a new report), so the list is frozen. The reader returns the
// latest dated report whose line is measured, skips a not-run line, and never reads a file
// `checkNftReport` refuses; over the whole directory it holds as an invariant.
import "../no-network.js";
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { checkNftReport } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { tempRoot } from "../support.js";
import { REPORTS, latestMeasured } from "./nft-read.js";

const [T99, T99A, T99B, FIX6] = [
  "T99-nft-macos.json",
  "T99a-nft-macos.json",
  "T99b-nft-macos.json",
  "FIX.6-nft1-macos.json",
].map((f) => join(REPORTS, f)) as [string, string, string, string];
const FROZEN = [FIX6, T99B, T99, T99A];
const NFT1 = "nft-1.step-overhead-p50.darwin-arm64.run-1";
const fileOf = (cell: string, files = FROZEN) => {
  const m = latestMeasured(cell, files);
  return m && basename(m.file);
};

describe("the NFT-report reader (T100b AC3)", () => {
  it("returns the latest dated report whose line is measured, whatever the files' order", () => {
    expect(fileOf("nft-4.engine-rss-idle.darwin-arm64")).toBe("T99b-nft-macos.json");
    expect(fileOf("nft-3.cold-start-p50.darwin-arm64.warm")).toBe("T99b-nft-macos.json");
    expect(fileOf("nft-2.commit-group-p50.darwin-arm64", [T99, T99A, T99B])).toBe(
      "T99b-nft-macos.json",
    );
    const nft1 = latestMeasured(NFT1, [T99, T99A, T99B]);
    expect(nft1 && [basename(nft1.file), nft1.line.verdict]).toEqual([
      "T99b-nft-macos.json",
      "held",
    ]);
    expect(nft1?.line.source).toBe("docs/build/reports/T99a-nft1-macos.json");
    expect(fileOf(NFT1, [T99, T99A])).toBe("T99a-nft-macos.json");
  });

  it("skips a not-run line: T99's blocked lines and every unmeasured line read nothing", () => {
    expect(fileOf("nft-1.step-overhead-p50.darwin-arm64")).toBeUndefined();
    expect(fileOf("nft-3.cold-start-p50.darwin-arm64.cold-cache")).toBeUndefined();
    expect(fileOf("nft-4.engine-rss-run.darwin-arm64")).toBeUndefined();
    expect(fileOf("nft-4.engine-rss-idle.darwin-arm64", [T99, T99A])).toBeUndefined();
  });

  it("never reads FIX.6's record, or any file the check refuses, as a report", () => {
    expect(checkNftReport(JSON.parse(readFileSync(FIX6, "utf8"))).ok).toBe(false);
    expect(fileOf(NFT1, [FIX6])).toBeUndefined();
    const copy = { ...(JSON.parse(readFileSync(T99B, "utf8")) as object) };
    const later = join(tempRoot("t100b-nft"), "later-record.json");
    const record = {
      ...copy,
      record: "testkit.timing-record",
      observedAt: "2026-12-14T00:00:00.000Z",
    };
    writeFileSync(later, JSON.stringify(record));
    expect(fileOf(NFT1, [later, T99A, T99B])).toBe("T99b-nft-macos.json");
  });

  it("over the whole reports directory, returns only a measured line of a report the check accepts", () => {
    const m = latestMeasured(NFT1);
    expect(m?.line.verdict).not.toBe("not-run");
    expect(m && checkNftReport(JSON.parse(readFileSync(m.file, "utf8"))).ok).toBe(true);
    expect(m && basename(m.file)).not.toBe("FIX.6-nft1-macos.json");
  });
});
