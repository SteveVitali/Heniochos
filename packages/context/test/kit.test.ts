import "./no-network.js";
// T76 AC6 and AC7: the context kit passes S0–S4 through T19's runner over the bare loop, with every
// T52, T66, T67, T75, T75a and T76 case by name, STATE-PRES-1's grid at S3, each required key and seam
// refused at construction, and every configuration key's knob effective. S0 and S1 are the CI side's
// (CI-11a supplies them; krn-221 runs the kit there); context has no real backend, so S6 is not
// applicable. The kit imports no kernel (its S1 rule is held in state.test.ts's closure check).
// T82b (ADR-273) splits the one case: S3's owner scenarios run in the kit's declared shards, one
// file each (`kit.shard-<n>.test.ts`), which vitest's bounded pool runs as separate processes. The
// main case here runs S2, the obligatory S3 cases, the scenarios in no shard and S4, and the
// partition test holds the files to the declaration, so each scenario runs once through the runner.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { kit } from "./kit.js";

const GRIDS = [
  "state-pres.grid summarize-oldest/summarise",
  "state-pres.grid summarize-oldest/evict",
];
const IDS = (kit.scenarios ?? []).map((c) => c.id);
const DECLARED = new Set((kit.shards ?? []).flat());
/** The main run's kit: no declaration, and only the scenarios in no shard. */
const { shards: _shards, ...whole } = kit;
const MAIN = { ...whole, scenarios: (kit.scenarios ?? []).filter((c) => !DECLARED.has(c.id)) };

const TEST = fileURLToPath(new URL(".", import.meta.url));
const SHARD_FILE = /^kit\.shard-(\d+)\.test\.ts$/u;
interface ShardFile {
  readonly name: string;
  /** The shard its name gives, counted from 1. */
  readonly number: number;
  /** The shard index its `runShard(kit, <index>)` call names, read with whitespace ignored. */
  readonly runs: number | undefined;
}
const shardFiles = (): ShardFile[] =>
  readdirSync(TEST)
    .filter((name) => SHARD_FILE.test(name))
    .map((name) => {
      const call = /runShard\(\s*kit\s*,\s*(\d+)\s*\)/u.exec(
        readFileSync(`${TEST}${name}`, "utf8"),
      );
      return {
        name,
        number: Number(SHARD_FILE.exec(name)?.[1]),
        runs: call ? Number(call[1]) : undefined,
      };
    });

/** Why the declaration and the shard files do not run each scenario once, or nothing. */
function partitionIssues(
  shards: readonly (readonly string[])[],
  files: readonly ShardFile[],
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const [n, shard] of shards.entries()) {
    if (shard.length === 0) {
      out.push(`shard ${n + 1} is empty`);
    }
    for (const id of shard) {
      if (!IDS.includes(id)) {
        out.push(`shard ${n + 1} names ${id}, which is no scenario of the kit`);
      }
      if (seen.has(id)) {
        out.push(`${id} is declared twice`);
      }
      seen.add(id);
    }
    if (shard.includes(GRIDS[0] ?? "") && shard.length > 1) {
      out.push(`the summarising grid case shares shard ${n + 1}`);
    }
    const own = files.filter((f) => f.number === n + 1);
    if (own.length !== 1) {
      out.push(`shard ${n + 1} has ${own.length} files`);
    }
  }
  for (const f of files) {
    if (f.number < 1 || f.number > shards.length) {
      out.push(`${f.name} names no declared shard`);
    } else if (f.runs !== f.number - 1) {
      out.push(`${f.name} runs other ids than the declaration's shard ${f.number}`);
    }
  }
  if (!shards.some((s) => s.includes(GRIDS[0] ?? ""))) {
    out.push("the summarising grid case is in no shard");
  }
  if (shards.length > 3) {
    out.push("more than 3 shards");
  }
  return out;
}

describe("the context kit", () => {
  it("passes S2, the obligatory S3 cases, the scenarios in no shard and S4, and each configuration key takes effect", async () => {
    const report: ConformanceReport = await runStandalone(MAIN, {
      subject: { version: "0.6.0", implDigest: `sha256:${"7".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    const failing = (["S2", "S3", "S4"] as const).flatMap((s) =>
      report.stages[s].details.filter((d) => d.outcome !== "passed").map((d) => `${s} ${d.name}`),
    );
    expect(failing).toEqual([]);
    for (const id of MAIN.scenarios
      .map((c) => c.id)
      .concat(
        "s3.refusal config.window",
        "s3.refusal deps.content",
        "s3.refusal deps.capture",
        "s3.refusal deps.counter",
        "s3.teardown",
        "s3.namespace-and-envelope",
      )) {
      expect(
        report.stages.S3.details.some((d) => d.name === id && d.outcome === "passed"),
        id,
      ).toBe(true);
    }
    expect(report.knobs.map((k) => `${k.name} ${k.outcome}`).sort()).toEqual([
      "block passed",
      "limits passed",
      "window passed",
    ]);
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 600_000); // ADR-271 (addendum 15): the split kit case's bound, kept (ADR-273)

  it("runs each owner scenario once across its files: one file per declared shard, the grid case alone", () => {
    const files = shardFiles();
    expect(partitionIssues(kit.shards ?? [], files)).toEqual([]);
    expect(IDS).toEqual(expect.arrayContaining(GRIDS));
    const runs = [...(kit.shards ?? []).flat(), ...MAIN.scenarios.map((c) => c.id)];
    expect(runs.toSorted()).toEqual(IDS.toSorted());
    const shards = kit.shards ?? [];
    const [first = [], second = [], ...rest] = shards;
    const mutations: [readonly (readonly string[])[], readonly ShardFile[], string][] = [
      [[[...first, "no-such-case"], second, ...rest], files, "no scenario of the kit"],
      [[first, [...second, second[0] ?? ""], ...rest], files, "declared twice"],
      [[...shards, []], files, "is empty"],
      [[[...first, ...second], ...rest], files, "shares shard 1"],
      [shards, files.slice(1), "has 0 files"],
      [shards, files.map((f) => (f.number === 2 ? { ...f, runs: 0 } : f)), "other ids"],
    ];
    for (const [declaration, given, issue] of mutations) {
      expect(partitionIssues(declaration, given).join("; "), issue).toContain(issue);
    }
  }, 600_000); // ADR-271 (addendum 15): the split kit case's bound, kept (ADR-273)
});
