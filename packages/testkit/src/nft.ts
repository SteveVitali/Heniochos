/**
 * The NFT report (T99; REQ-ARCH-909, REQ-ARCH-910, REQ-ARCH-911; spec §14.2; X3 §9; ADR-387).
 * §14.2's values are planning targets: a missed target holds its performance claim and is never
 * passed, and no figure here is a public performance claim before a release gate (spec §4.1).
 * - `NFT_TARGETS` is §14.2's table: one target per statistic, platform and tier.
 * - `judgeNft` sets one condition of a T20 timing record against a target by nearest rank, less
 *   another condition's median where given (NFT-5's difference). A record `checkTimingClaim` refuses,
 *   a host other than the target's platform, or a miss holds the claim; only a valid record inside the
 *   limit meets it. A line that did not run names its class and reason in T17's vocabulary.
 * - `nftReport` builds the report: its lines, one T17 evidence cell per line (met is `passed`, held
 *   `failed` with `claim-held`, not-run its class), and one claim per NFT and platform at C0.
 *   `checkNftReport` checks all three, and refuses a met claim or line that a miss or a gap contradicts.
 */
import {
  type Digest,
  type Instant,
  type Issue,
  type Result,
  digest,
  err,
  ok,
  unwrap,
} from "@heniochos/contracts";
import {
  type EvidenceCell,
  type EvidenceReport,
  type EvidenceTarget,
  NOT_RUN,
  type NotRun,
  REASON_CODE,
  isInstant,
  validateReport,
} from "./evidence.js";
import { TIMING_MIN_SAMPLES, type TimingRecord, checkTimingClaim } from "./timing.js";

export const NFT_IDS = ["NFT-1", "NFT-2", "NFT-3", "NFT-4", "NFT-5", "NFT-6"] as const;
export type NftId = (typeof NFT_IDS)[number];
/** Nearest-rank median, 99th percentile or maximum of the samples, or the samples' rate per second. */
export type NftStatistic = "p50" | "p99" | "max" | "rate";
export interface NftTarget {
  readonly nft: NftId;
  readonly name: string;
  readonly statistic: NftStatistic;
  /** `at-least` for a rate; `at-most` for a time, a size or a count. */
  readonly direction: "at-most" | "at-least";
  /** Null where §14.2 leaves the target unset (NFT-5 on Linux until LV-12): nothing meets it. */
  readonly limit: number | null;
  readonly unit: "ms" | "MiB" | "per-second" | "count";
  /** `<os>-<arch>` as Node spells them, `remote`, or `any`. */
  readonly platform: string;
  readonly tier: "C0" | "C1" | "C2";
}
export type NftVerdict = "met" | "held" | "not-run";
export interface NftLine {
  /** Its evidence cell's id. */
  readonly cell: string;
  readonly nft: NftId;
  readonly part: string;
  readonly target: NftTarget;
  readonly platform: EvidenceTarget;
  /** The samples kept and the warm-ups discarded and counted. */
  readonly samples: number;
  readonly warmups: number;
  readonly observed: number | null;
  readonly verdict: NftVerdict;
  readonly notRun?: NotRun;
  readonly reason?: string;
  readonly qualification: readonly string[];
  /** Where the line's record is, such as a committed report's path. */
  readonly source: string;
}
/** One NFT's claim on one platform at C0: met only when every line is met. */
export interface NftClaim {
  readonly nft: NftId;
  readonly platform: string;
  readonly verdict: NftVerdict;
}
export interface NftReport {
  readonly record: "testkit.nft-report";
  readonly schemaVersion: 1;
  readonly observedAt: Instant;
  readonly statement: string;
  readonly lines: readonly NftLine[];
  readonly claims: readonly NftClaim[];
  readonly evidence: EvidenceReport;
}

type Row = readonly [
  NftId,
  string,
  NftStatistic,
  number | null,
  NftTarget["unit"],
  string,
  NftTarget["tier"]?,
];
const MAC = "darwin-arm64";
const LINUX = "linux-x64";
const target = ([nft, name, statistic, limit, unit, platform, tier = "C0"]: Row): NftTarget =>
  Object.freeze({
    nft,
    name,
    statistic,
    direction: statistic === "rate" ? "at-least" : "at-most",
    limit,
    unit,
    platform,
    tier,
  });
const onBoth = (p: string): Row[] => [
  ["NFT-1", "step-overhead-p50", "p50", 5, "ms", p],
  ["NFT-1", "step-overhead-p99", "p99", 20, "ms", p],
  ["NFT-2", "commit-group-p50", "p50", 1, "ms", p],
  ["NFT-2", "commit-group-p99", "p99", 5, "ms", p],
  ["NFT-2", "replay-p50", "p50", 50, "ms", p],
  ["NFT-2", "commit-group-rate", "rate", 1_000, "per-second", p],
  ["NFT-3", "cold-start-p50", "p50", 300, "ms", p],
  ["NFT-3", "cold-start-p99", "p99", 600, "ms", p],
  ["NFT-4", "engine-rss-idle", "p50", 150, "MiB", p],
  ["NFT-4", "engine-rss-run", "max", 300, "MiB", p],
  ["NFT-4", "custody-rss", "max", 80, "MiB", p],
];
const ROWS: Row[] = [
  ...onBoth(MAC),
  ...onBoth(LINUX),
  ["NFT-2", "postgres-commit-group-p50", "p50", 2, "ms", LINUX, "C1"],
  ["NFT-2", "postgres-commit-group-p99", "p99", 10, "ms", LINUX, "C1"],
  ["NFT-5", "start-up-p50", "p50", 15, "ms", MAC],
  ["NFT-5", "start-up-p99", "p99", 40, "ms", MAC],
  ["NFT-5", "start-up-p50", "p50", null, "ms", LINUX],
  ["NFT-5", "remote-create-p50", "p50", 1_000, "ms", "remote", "C1"],
  ["NFT-5", "remote-exec-p50", "p50", 250, "ms", "remote", "C1"],
  ["NFT-6", "operations-page", "max", 100, "count", "any"],
  ["NFT-6", "notification-attempts", "max", 8, "count", "any", "C1"],
  ["NFT-6", "sse-replay-events", "max", 10_000, "count", "any", "C1"],
  ["NFT-6", "sse-replay-bytes", "max", 16, "MiB", "any", "C1"],
  ["NFT-6", "export-queue", "max", 10_000, "count", "any", "C1"],
  ["NFT-6", "fleet-pump", "max", 100, "count", "any", "C1"],
];
/** Spec §14.2's targets (X3 §9's statistics). NFT-6's caps are tunable planning values. */
export const NFT_TARGETS: readonly NftTarget[] = Object.freeze(ROWS.map(target));
/** The report's own statement, which every report carries. */
export const NFT_STATEMENT =
  "Planning targets measured on the named host: a miss holds its claim, and no figure here is a public performance claim before a release gate (spec §4.1, §14.2).";

/** The nearest-rank statistic of `ms`: its median, 99th percentile, maximum, or samples per second. */
function statistic(ms: readonly number[], s: NftStatistic): number {
  if (s === "rate") {
    return (1_000 * ms.length) / ms.reduce((a, b) => a + b, 0);
  }
  const sorted = [...ms].sort((a, b) => a - b);
  const q = s === "p50" ? 0.5 : s === "p99" ? 0.99 : 1;
  return sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)] ?? Number.NaN;
}
const within = (t: NftTarget, x: number | null): boolean =>
  t.limit !== null &&
  x !== null &&
  Number.isFinite(x) &&
  (t.direction === "at-most" ? x <= t.limit : x >= t.limit);

export interface NftJudgement {
  readonly cell: string;
  readonly part: string;
  readonly target: NftTarget;
  readonly source: string;
  readonly qualification?: readonly string[];
}
/** A measured line: `condition`'s samples in `record`, less the median of `minus` where given. */
export interface NftMeasured extends NftJudgement {
  readonly record: TimingRecord;
  readonly condition: string;
  readonly minus?: string;
}
/** A line that did not run, with T17's class and reason and the platform it would run on. */
export interface NftNotRun extends NftJudgement {
  readonly notRun: NotRun;
  readonly reason: string;
  readonly platform: EvidenceTarget;
}

/** Sets one line against its target. Only a valid record, on the target's platform, inside the limit is met. */
export function judgeNft(j: NftMeasured | NftNotRun): NftLine {
  const base = {
    cell: j.cell,
    nft: j.target.nft,
    part: j.part,
    target: j.target,
    source: j.source,
  };
  if ("notRun" in j) {
    return {
      ...base,
      platform: j.platform,
      samples: 0,
      warmups: 0,
      observed: null,
      verdict: "not-run",
      notRun: j.notRun,
      reason: j.reason,
      qualification: j.qualification ?? [],
    };
  }
  const of = (name: string) => j.record.conditions.find((c) => c.name === name);
  const kept = of(j.condition);
  const ms = (name: string) => (of(name)?.samples ?? []).map((s) => s.ms);
  const less = j.minus === undefined ? 0 : statistic(ms(j.minus), "p50");
  const observed = statistic(ms(j.condition), j.target.statistic) - less;
  const valid = checkTimingClaim(j.record);
  const host = j.record.qualification.host;
  const elsewhere = ![`${host.os}-${host.arch}`, "any"].includes(j.target.platform);
  const held = [
    ...(valid.ok ? [] : [`record-invalid: ${valid.error.map((i) => i.code).join(", ")}`]),
    ...(elsewhere ? [`measured on ${host.os}-${host.arch}, not ${j.target.platform}`] : []),
    ...(kept ? [] : [`no condition ${j.condition} in the record`]),
  ];
  return {
    ...base,
    platform: { os: host.os, arch: host.arch, version: host.osVersion },
    samples: kept?.samples.length ?? 0,
    warmups: kept?.warmups.length ?? 0,
    observed,
    verdict: held.length === 0 && within(j.target, observed) ? "met" : "held",
    qualification: [...(j.qualification ?? []), ...held],
  };
}

const REQUIREMENT: Readonly<Record<NftId, string>> = {
  "NFT-1": "REQ-ARCH-909",
  "NFT-2": "REQ-ARCH-909",
  "NFT-3": "REQ-ARCH-910",
  "NFT-4": "REQ-ARCH-910",
  "NFT-5": "REQ-ARCH-911",
  "NFT-6": "REQ-ARCH-911",
};
const hash = (v: unknown): Digest => unwrap(digest(v), "testkit");
const OUTCOME = { met: "passed", held: "failed", "not-run": "not-run" } as const;

/** One NFT's claim on each platform from its C0 lines: held on any held line, met only when all are met. */
function claimsOf(lines: readonly NftLine[]): NftClaim[] {
  const keys = [
    ...new Set(
      lines.filter((l) => l.target.tier === "C0").map((l) => `${l.nft} ${l.target.platform}`),
    ),
  ];
  return keys.sort().map((key) => {
    const [nft, platform] = key.split(" ") as [NftId, string];
    const verdicts = lines
      .filter((l) => l.nft === nft && l.target.platform === platform && l.target.tier === "C0")
      .map((l) => l.verdict);
    const verdict = verdicts.includes("held")
      ? "held"
      : verdicts.every((v) => v === "met")
        ? "met"
        : "not-run";
    return { nft, platform, verdict };
  });
}

/** The evidence cell of one line: met `passed`, held `failed` (`claim-held`), not-run its class and reason. */
function cellOf(l: NftLine, subjectDigest: Digest, at: Instant): EvidenceCell {
  const outcome = OUTCOME[l.verdict];
  const notRun = l.verdict === "not-run" ? { notRun: l.notRun, reason: l.reason } : {};
  return {
    id: l.cell,
    requirements: [REQUIREMENT[l.nft]],
    part: l.part,
    subjectDigest,
    definitionDigest: hash(l.target),
    runtimeDigest: hash(l.platform),
    fixtureDigest: hash({ source: l.source, qualification: l.qualification }),
    oracleDigest: hash({ judgement: "testkit.nft-judgement@1", target: l.target }),
    target: l.platform,
    mode: "real-local",
    layer: "fixture-verified",
    enforcement: [],
    attempts: [
      {
        attempt: 1,
        outcome,
        ...notRun,
        ...(l.verdict === "held" ? { reason: "claim-held" } : {}),
        clocks: { startedAt: at, endedAt: at, timeBasis: "wall-real" },
        commands: [],
        artifacts:
          l.verdict === "not-run" ? [] : [hash({ source: l.source, observed: l.observed })],
      },
    ],
  } as EvidenceCell;
}

/** The NFT report over `lines`: its statement, the claims they carry and one evidence cell per line. */
export function nftReport(
  head: { readonly observedAt: Instant; readonly subjectDigest: Digest },
  lines: readonly NftLine[],
): NftReport {
  return {
    record: "testkit.nft-report",
    schemaVersion: 1,
    observedAt: head.observedAt,
    statement: NFT_STATEMENT,
    lines,
    claims: claimsOf(lines),
    evidence: {
      record: "testkit.evidence-report",
      schemaVersion: 1,
      subjectDigest: head.subjectDigest,
      observedAt: head.observedAt,
      cells: lines.map((l) => cellOf(l, head.subjectDigest, head.observedAt)),
    },
  };
}

type Obj = Readonly<Record<string, unknown>>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** Checks one line: its sample size, warm-ups, platform and verdict, and that the verdict is what its figures give. */
function checkLine(
  l: Obj,
  path: (string | number)[],
  add: (code: string, p: (string | number)[], m: string) => void,
) {
  const t = isObj(l.target) ? (l.target as unknown as NftTarget) : undefined;
  const listed = NFT_TARGETS.find(
    (x) => x.nft === t?.nft && x.name === t.name && x.platform === t.platform,
  );
  const fields = ["statistic", "direction", "limit", "unit", "tier"] as const;
  const shaped =
    t?.direction === (t?.statistic === "rate" ? "at-least" : "at-most") &&
    (t.limit === null || Number.isFinite(t.limit)) &&
    (listed === undefined || fields.every((k) => listed[k] === t[k]));
  if (t && !shaped) {
    add(
      "nft_target_altered",
      [...path, "target"],
      "a line's target is §14.2's where it names one, and its direction is its statistic's",
    );
  }
  if (!(
    text(l.cell) &&
    NFT_IDS.includes(l.nft as NftId) &&
    text(l.part) &&
    text(l.source) &&
    t?.nft === l.nft
  )) {
    add("binding_invalid", path, "a line names its cell, NFT, part, source and its NFT's target");
  }
  if (!count(l.samples)) {
    add("nft_samples_missing", [...path, "samples"], "a line gives its sample size");
  }
  if (!count(l.warmups)) {
    add(
      "nft_warmups_missing",
      [...path, "warmups"],
      "a line gives its warm-ups, discarded and counted",
    );
  }
  const p = isObj(l.platform) ? l.platform : {};
  if (!["os", "arch", "version"].every((k) => text(p[k]))) {
    add("nft_platform_missing", [...path, "platform"], "a line names its platform");
  }
  if (!["met", "held", "not-run"].includes(l.verdict as string)) {
    return add(
      "nft_verdict_missing",
      [...path, "verdict"],
      "a line's verdict is met, held or not-run",
    );
  }
  const observed = typeof l.observed === "number" ? l.observed : null;
  const notRunValid =
    NOT_RUN.includes(l.notRun as NotRun) &&
    typeof l.reason === "string" &&
    REASON_CODE.test(l.reason);
  if (l.verdict === "not-run" ? !(notRunValid && observed === null) : observed === null) {
    add(
      "nft_verdict_inconsistent",
      [...path, "verdict"],
      "a measured line has a figure; a not-run one its class and reason, and none",
    );
  }
  if (l.verdict !== "not-run" && count(l.samples) && l.samples < TIMING_MIN_SAMPLES) {
    add(
      "nft_samples_insufficient",
      [...path, "samples"],
      `a measured line keeps at least ${TIMING_MIN_SAMPLES} samples`,
    );
  }
  if (l.verdict === "met" && !(t && within(t, observed))) {
    add(
      "nft_verdict_inconsistent",
      [...path, "verdict"],
      "a line is met only inside its target's limit; a miss holds the claim",
    );
  }
}

/**
 * Checks an NFT report (AC4): its evidence against T17's vocabulary (`validateReport`), every line's
 * sample size, warm-ups, platform and verdict, each target as §14.2 gives it, one cell per line whose
 * outcome and reason are the line's, the claims as its lines give them, and NFT-1 to NFT-6 each
 * covered. Issues name rules and paths, never values.
 */
export function checkNftReport(report: unknown): Result<NftReport, readonly Issue[]> {
  const issues: Issue[] = [];
  const add = (code: string, path: (string | number)[], message: string): void =>
    void issues.push({ code, path, message });
  if (!isObj(report)) {
    return err([{ code: "binding_invalid", path: [], message: "an NFT report is a record" }]);
  }
  if (
    report.record !== "testkit.nft-report" ||
    report.schemaVersion !== 1 ||
    !isInstant(report.observedAt)
  ) {
    add(
      "report_record_unknown",
      ["record"],
      "the record is testkit.nft-report, schema version 1, with its instant",
    );
  }
  if (report.statement !== NFT_STATEMENT) {
    add(
      "nft_statement_missing",
      ["statement"],
      "the report states that no figure is a public performance claim",
    );
  }
  const evidence = validateReport(report.evidence);
  if (!evidence.ok) {
    issues.push(...evidence.error.map((i) => ({ ...i, path: ["evidence", ...i.path] })));
  }
  const lines = Array.isArray(report.lines) ? (report.lines as unknown[]) : [];
  const cells = evidence.ok ? evidence.value.cells : [];
  lines.forEach((l, i) => {
    if (!isObj(l)) {
      return add("binding_invalid", ["lines", i], "a line is a record");
    }
    checkLine(l, ["lines", i], add);
    const a = cells.find((c) => c.id === l.cell)?.attempts[0];
    const reason = l.verdict === "held" ? "claim-held" : l.reason;
    const same =
      a?.outcome === OUTCOME[l.verdict as NftVerdict] &&
      a.notRun === l.notRun &&
      a.reason === reason;
    if (!same) {
      add(
        "nft_cell_mismatch",
        ["lines", i, "cell"],
        "each line has its cell, whose outcome is the line's verdict",
      );
    }
  });
  if (cells.length !== lines.length) {
    add(
      "nft_cell_mismatch",
      ["evidence", "cells"],
      "the evidence holds one cell per line, and no other",
    );
  }
  for (const nft of NFT_IDS) {
    if (!lines.some((l) => isObj(l) && l.nft === nft)) {
      add("nft_uncovered", ["lines"], `the report covers ${nft}`);
    }
  }
  const claimed = Array.isArray(report.claims) ? digest(report.claims) : undefined;
  const isClaimed = claimed?.ok === true && claimed.value === hash(claimsOf(lines as NftLine[]));
  if (issues.length === 0 && !isClaimed) {
    add(
      "nft_claim_inconsistent",
      ["claims"],
      "each claim is held on a held line and met only when all its lines are met",
    );
  }
  return issues.length ? err(issues) : ok(report as unknown as NftReport);
}
