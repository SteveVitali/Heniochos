/**
 * The conformance record (SD-048; spec §2.3 and §4.4; K7 §6.3–§6.10 and §7.1; L7 §5.1): the stages,
 * K7's per-part stage table, the standalone-required set, the JSON `ConformanceReport` with its
 * validation and shipping check, and the digest-bound conformance plan.
 *
 * Every outcome is T17's: `contracts`' `EvidenceOutcome`, with a not-run class and a reason code. A
 * stage folds its assertions as T17's report fold does, so no not-run assertion is promoted, and a
 * report passes only when every stage its part's tier requires passed and no stage failed
 * (REQ-KRN-227). A failed scenario leaves required acceptance only through T17's dated, expiring
 * `QuarantineRecord`, which the report carries.
 */
import {
  type Digest,
  type EvidenceOutcome,
  type Instant,
  type Issue,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { CellStatus, QuarantineRecord } from "./acceptance.js";
import {
  DETERMINISTIC_MODES,
  MODES,
  type Mode,
  NOT_RUN,
  type NotRun,
  REASON_CODE,
  instantMs,
  isDigest,
  isInstant,
} from "./evidence.js";

/** The kit stages (K7 §6.4): S0 static isolation, S1 public API only, S2 bare-loop adoption, S3 contract scenarios, S4 knobs and limits, S5 one foreign loop (C1), S6 a live leg. */
export const STAGES = ["S0", "S1", "S2", "S3", "S4", "S5", "S6"] as const;
export type Stage = (typeof STAGES)[number];
export const KIT_TIERS = ["C0", "C1", "C2", "C3"] as const;
export type KitTier = (typeof KIT_TIERS)[number];
/** This `testkit`'s version, written into every report (a test holds it equal to the package's). */
export const KIT_VERSION = "0.11.0";

/** A part's kit stages: its required stages, S5 from a tier, S6 against a named real backend, or the census of a composition (T26). */
export interface StagePlan {
  readonly stages: readonly Stage[];
  readonly foreign?: KitTier;
  readonly backend?: string;
  readonly census?: true;
}

const S0_S4: readonly Stage[] = ["S0", "S1", "S2", "S3", "S4"];
const kit = (extra: Omit<StagePlan, "stages"> = {}): StagePlan => ({ stages: S0_S4, ...extra });
const live = (backend: string): StagePlan => ({ stages: [...S0_S4, "S6"], backend });
const census: StagePlan = { stages: [], census: true };

/**
 * K7's per-part stage table (K7 §7.1, K7:1124; REQ-KRN-221) over the 40-part map of §2.2. `documents`,
 * `strategies` and `keystore`, which the table omits, take S0–S4, and `keystore` S6 on LV-08. A part
 * outside the map takes the kit rule's S0–S4 (§2.3).
 */
export const STAGE_TABLE: Readonly<Record<string, StagePlan>> = {
  contracts: { stages: ["S0"] },
  compose: kit(),
  testkit: { stages: ["S0", "S1"] },
  ledger: live("the ledger's disk store"),
  effects: kit(),
  budget: kit({ foreign: "C1" }),
  scheduler: kit(),
  "engine-adapters": { stages: ["S0", "S1", "S2", "S3"] },
  model: live("a real model provider"),
  profiles: kit(),
  sandbox: live("the local OS sandbox, through S1's probes"),
  egress: live("the egress proxy"),
  authority: kit({ foreign: "C1" }),
  trust: kit(),
  ifc: kit(),
  identity: kit(),
  context: kit(),
  tools: kit(),
  instructions: kit(),
  verify: kit(),
  kernel: census,
  hosting: live("a hosted harness"),
  subagents: kit(),
  workflows: kit(),
  fleet: kit(),
  "shared-state": kit(),
  trace: kit(),
  evals: live("the sandboxed verifier"),
  experiments: kit(),
  improve: kit(),
  interop: kit(),
  "reference-agent": census,
  server: census,
  web: census,
  expose: census,
  distribution: { stages: ["S0", "S1"] },
  sdk: { stages: ["S0"], census: true },
  documents: kit(),
  strategies: kit(),
  keystore: live("the keystore's custody child process (LV-08)"),
};

/** The thirteen standalone-required parts of §2.3 (REQ-ARCH-901, REQ-KRN-226), each at the tier it is first required. */
export const STANDALONE_REQUIRED: readonly { readonly part: string; readonly tier: KitTier }[] = [
  ...["ledger", "effects", "budget", "model", "sandbox", "authority", "keystore"].map((part) => ({
    part,
    tier: "C0" as const,
  })),
  { part: "hosting", tier: "C1" },
  { part: "trace", tier: "C1" },
  { part: "evals", tier: "C0" },
  { part: "experiments", tier: "C1" },
  { part: "documents", tier: "C0" },
  { part: "strategies", tier: "C0" },
];
/** The next adoption tier: standalone, not standalone-required, with kits at their C0 slices (§2.3). */
export const NEXT_ADOPTION_TIER = ["context", "tools", "instructions", "verify"] as const;

/** One checked property of a stage, in T17's outcome vocabulary. A quarantined failure is a failure that left required acceptance by a dated record. */
export interface KitAssertion {
  readonly name: string;
  readonly outcome: EvidenceOutcome;
  readonly notRun?: NotRun;
  readonly reason?: string;
  readonly quarantined?: true;
}
export interface StageRecord {
  /** Whether the part's tier requires the stage (STAGE_TABLE). */
  readonly required: boolean;
  readonly outcome: EvidenceOutcome;
  readonly notRun?: NotRun;
  readonly reason?: string;
  /** S6 only: the mode the live leg ran in. */
  readonly mode?: Mode;
  readonly details: readonly KitAssertion[];
}
/** A knob's or limit's S4 result. Only a passed one is `eligible` as an experiment factor, and only for the report's `implDigest`. */
export interface KnobRecord {
  readonly name: string;
  readonly kind: "knob" | "limit";
  readonly outcome: EvidenceOutcome;
  readonly notRun?: NotRun;
  readonly reason?: string;
  /** The digests of what each tested value showed. */
  readonly observed: readonly Digest[];
  readonly factor: "eligible" | "ineligible";
}
export interface ReportSummary {
  readonly status: CellStatus;
  readonly required: readonly Stage[];
}
/** The JSON conformance report one part version publishes with its release (REQ-KRN-227; K7 §6.7). */
export interface ConformanceReport {
  readonly record: "testkit.conformance-report";
  readonly schemaVersion: 1;
  readonly part: string;
  readonly version: string;
  readonly implDigest: Digest;
  readonly kitVersion: string;
  readonly tier: KitTier;
  readonly runtime: { readonly node: string; readonly os: string; readonly arch: string };
  readonly at: Instant;
  readonly stages: Readonly<Record<Stage, StageRecord>>;
  readonly knobs: readonly KnobRecord[];
  /** Every admitted quarantine, so each one is visible. */
  readonly quarantines: readonly QuarantineRecord[];
  readonly summary: ReportSummary;
}

const RANK: Readonly<Record<CellStatus, number>> = {
  passed: 0,
  skipped: 1,
  unavailable: 2,
  blocked: 3,
  failed: 4,
};
const statusOf = (r: {
  readonly outcome: EvidenceOutcome;
  readonly notRun?: NotRun;
}): CellStatus => (r.outcome === "not-run" ? (r.notRun ?? "blocked") : r.outcome);

/** The stages `part`'s tier requires: STAGE_TABLE's (S0–S4 outside the map), S5 from its foreign tier, S6 with a real backend. */
export function requiredStages(part: string, tier: KitTier, backend?: string): readonly Stage[] {
  const plan = Object.hasOwn(STAGE_TABLE, part) ? (STAGE_TABLE[part] as StagePlan) : kit();
  const out = new Set(plan.stages);
  if (plan.foreign && KIT_TIERS.indexOf(tier) >= KIT_TIERS.indexOf(plan.foreign)) {
    out.add("S5");
  }
  if (plan.backend ?? backend) {
    out.add("S6");
  }
  return STAGES.filter((s) => out.has(s));
}

/** A stage's outcome from its assertions: failed if one failed (a quarantined one aside), else the worst not-run class, else passed; nothing to fold is not-run. */
export function foldStage(
  details: readonly KitAssertion[],
): Pick<StageRecord, "outcome" | "notRun" | "reason"> {
  let worst: CellStatus | null = null;
  let reason: string | undefined;
  for (const a of details) {
    if (a.quarantined) {
      continue;
    }
    const s = statusOf(a);
    if (worst === null || RANK[s] > RANK[worst]) {
      [worst, reason] = [s, a.reason];
    }
  }
  if (worst === null) {
    return { outcome: "not-run", notRun: "blocked", reason: "no-assertion" };
  }
  if (worst === "passed" || worst === "failed") {
    return { outcome: worst, ...(worst === "failed" && reason ? { reason } : {}) };
  }
  return { outcome: "not-run", notRun: worst, reason: reason ?? "not-run" };
}

/** `passed` only when every required stage passed and no stage failed; otherwise failed, or the worst required not-run class. */
export function summarise(stages: Readonly<Record<Stage, StageRecord>>): ReportSummary {
  const required = STAGES.filter((s) => stages[s].required);
  let status: CellStatus = required.length ? "passed" : "skipped";
  for (const s of STAGES) {
    const st = statusOf(stages[s]);
    if (st === "failed") {
      return { status: "failed", required };
    }
    if (stages[s].required && RANK[st] > RANK[status]) {
      status = st;
    }
  }
  return { status, required };
}

type Obj = Readonly<Record<string, unknown>>;
type Add = (code: string, path: (string | number)[], message: string) => void;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const among = <T>(values: readonly T[], v: unknown): v is T => values.includes(v as T);
const keysOnly = (o: Obj, keys: readonly string[], path: (string | number)[], add: Add): void => {
  for (const k of Object.keys(o)) {
    if (!keys.includes(k)) {
      add("unknown_field", [...path, k], "conformance records carry only their declared fields");
    }
  }
};

/** T17's outcome rules on one record: a not-run names its class and reason code, and nothing else names a class. */
function checkOutcome(o: Obj, path: (string | number)[], add: Add): void {
  if (!among<EvidenceOutcome>(["passed", "failed", "not-run"], o.outcome)) {
    return add("binding_invalid", [...path, "outcome"], "an outcome is passed, failed or not-run");
  }
  if (
    o.outcome === "not-run" &&
    !(among(NOT_RUN, o.notRun) && typeof o.reason === "string" && REASON_CODE.test(o.reason))
  ) {
    add("not_run_reason_missing", path, "a not-run names its class and reason code");
  }
  if (o.outcome !== "not-run" && o.notRun !== undefined) {
    add("not_run_class_unexpected", [...path, "notRun"], "only a not-run has a not-run class");
  }
  if (o.reason !== undefined && !(typeof o.reason === "string" && REASON_CODE.test(o.reason))) {
    add("binding_invalid", [...path, "reason"], "a reason is a reason code");
  }
}

const REPORT_KEYS = [
  "record",
  "schemaVersion",
  "part",
  "version",
  "implDigest",
  "kitVersion",
  "tier",
  "runtime",
  "at",
  "stages",
  "knobs",
  "quarantines",
  "summary",
];

/**
 * Validates a `ConformanceReport`: its bindings, T17's outcome rules on every stage, assertion and
 * knob, each stage's outcome against the fold of its assertions, every stage STAGE_TABLE requires at
 * the report's tier marked required, an S6 pass in a live mode only, a
 * knob eligible as a factor only when it passed, a dated quarantine record behind every quarantined
 * assertion, and the summary against the stages. Each issue names its rule and path, never a value.
 */
export function validateConformanceReport(
  report: unknown,
): Result<ConformanceReport, readonly Issue[]> {
  const issues: Issue[] = [];
  const add: Add = (code, path, message) => void issues.push({ code, path, message });
  if (!isObj(report)) {
    return err([
      { code: "binding_invalid", path: [], message: "a conformance report is a record" },
    ]);
  }
  keysOnly(report, REPORT_KEYS, [], add);
  if (report.record !== "testkit.conformance-report" || report.schemaVersion !== 1) {
    add(
      "report_record_unknown",
      ["record"],
      "the record is testkit.conformance-report, schema version 1",
    );
  }
  for (const k of ["part", "version", "kitVersion"]) {
    if (!text(report[k])) {
      add("binding_missing", [k], `the report binds its ${k}`);
    }
  }
  if (!isDigest(report.implDigest)) {
    add("binding_missing", ["implDigest"], "the report binds its implementation digest");
  }
  if (!among(KIT_TIERS, report.tier)) {
    add("binding_invalid", ["tier"], "a tier is C0 to C3");
  }
  if (!(
    isObj(report.runtime) && ["node", "os", "arch"].every((k) => text((report.runtime as Obj)[k]))
  )) {
    add("binding_missing", ["runtime"], "the report binds its runtime");
  }
  if (!isInstant(report.at)) {
    add("binding_missing", ["at"], "the report is dated");
  }
  const stages = isObj(report.stages) ? report.stages : {};
  if (!isObj(report.stages) || Object.keys(stages).sort().join() !== [...STAGES].join()) {
    add("stages_incomplete", ["stages"], "the report records every stage, S0 to S6");
  }
  const quarantined: string[] = [];
  for (const s of STAGES) {
    const r = stages[s];
    if (!isObj(r)) {
      continue;
    }
    keysOnly(r, ["required", "outcome", "notRun", "reason", "mode", "details"], ["stages", s], add);
    checkOutcome(r, ["stages", s], add);
    if (typeof r.required !== "boolean") {
      add("binding_invalid", ["stages", s, "required"], "a stage states whether it is required");
    }
    if (r.mode !== undefined && !among(MODES, r.mode)) {
      add("binding_invalid", ["stages", s, "mode"], "a mode is one of T17's modes");
    }
    const details = Array.isArray(r.details) ? (r.details as unknown[]) : [];
    if (!Array.isArray(r.details)) {
      add("binding_missing", ["stages", s, "details"], "a stage lists its assertions");
    }
    details.forEach((d, i) => {
      if (!isObj(d) || !text(d.name)) {
        return add("binding_invalid", ["stages", s, "details", i], "an assertion is named");
      }
      keysOnly(
        d,
        ["name", "outcome", "notRun", "reason", "quarantined"],
        ["stages", s, "details", i],
        add,
      );
      checkOutcome(d, ["stages", s, "details", i], add);
      if (d.quarantined !== undefined && !(d.quarantined === true && d.outcome === "failed")) {
        add(
          "binding_invalid",
          ["stages", s, "details", i, "quarantined"],
          "only a failed assertion is quarantined",
        );
      }
      if (d.quarantined === true) {
        quarantined.push(d.name as string);
      }
    });
    const fold = foldStage(details.filter(isObj) as unknown as KitAssertion[]);
    if (fold.outcome !== r.outcome || fold.notRun !== r.notRun) {
      add(
        "stage_outcome_inconsistent",
        ["stages", s, "outcome"],
        "a stage's outcome is the fold of its assertions",
      );
    }
    if (
      s === "S6" &&
      r.outcome === "passed" &&
      (!among(MODES, r.mode) || DETERMINISTIC_MODES.includes(r.mode as Mode))
    ) {
      add("live_stage_not_live", ["stages", s, "mode"], "a live leg passes only in a live mode");
    }
  }
  if (text(report.part) && among(KIT_TIERS, report.tier)) {
    for (const s of requiredStages(report.part, report.tier)) {
      if (isObj(stages[s]) && stages[s].required !== true) {
        add(
          "stage_requirement_weakened",
          ["stages", s, "required"],
          "a report requires every stage its part's tier requires",
        );
      }
    }
  }
  const knobs = Array.isArray(report.knobs) ? (report.knobs as unknown[]) : [];
  if (!Array.isArray(report.knobs)) {
    add("binding_missing", ["knobs"], "the report lists its knobs");
  }
  knobs.forEach((k, i) => {
    if (!isObj(k) || !text(k.name) || !among(["knob", "limit"], k.kind)) {
      return add("binding_invalid", ["knobs", i], "a knob record names its knob and kind");
    }
    keysOnly(
      k,
      ["name", "kind", "outcome", "notRun", "reason", "observed", "factor"],
      ["knobs", i],
      add,
    );
    checkOutcome(k, ["knobs", i], add);
    if (!(Array.isArray(k.observed) && k.observed.every(isDigest))) {
      add("binding_invalid", ["knobs", i, "observed"], "observations are digests");
    }
    if (
      !among(["eligible", "ineligible"], k.factor) ||
      (k.factor === "eligible") !== (k.outcome === "passed")
    ) {
      add(
        "knob_factor_inconsistent",
        ["knobs", i, "factor"],
        "only a knob whose effect test passed is eligible as an experiment factor",
      );
    }
  });
  const records = Array.isArray(report.quarantines) ? (report.quarantines as unknown[]) : [];
  if (!Array.isArray(report.quarantines)) {
    add("binding_missing", ["quarantines"], "the report lists its quarantines");
  }
  records.forEach((q, i) => {
    const dated =
      isObj(q) &&
      isInstant(q.quarantinedAt) &&
      isInstant(q.expiresAt) &&
      instantMs(q.expiresAt as Instant) > instantMs(q.quarantinedAt as Instant);
    if (!dated) {
      add(
        "quarantine_undated",
        ["quarantines", i],
        "a quarantine record is dated and expires after that date",
      );
    }
    if (!(isObj(q) && text(q.cell) && isObj(q.flake))) {
      add(
        "quarantine_record_incomplete",
        ["quarantines", i],
        "a quarantine record names its scenario and its flake",
      );
    }
  });
  for (const name of quarantined) {
    if (!records.some((q) => isObj(q) && q.cell === name)) {
      add(
        "quarantine_record_missing",
        ["quarantines"],
        "a quarantined scenario has its dated record in the report",
      );
    }
  }
  const summary = report.summary;
  if (issues.length === 0) {
    const expected = summarise(stages as unknown as Record<Stage, StageRecord>);
    if (
      !isObj(summary) ||
      summary.status !== expected.status ||
      JSON.stringify(summary.required) !== JSON.stringify(expected.required)
    ) {
      add(
        "summary_inconsistent",
        ["summary"],
        "the summary is the stages' fold: passed only when every required stage passed",
      );
    }
  }
  return issues.length ? err(issues) : ok(report as unknown as ConformanceReport);
}

/**
 * The shipping check (REQ-KRN-227, REQ-PLAT-407): admits a valid report whose summary passed, and
 * refuses one with an inert knob, a failed stage, or a required stage not run.
 */
export function admitForShipping(report: unknown): Result<ConformanceReport, Refusal> {
  const valid = validateConformanceReport(report);
  if (!valid.ok) {
    return err(
      refusal(
        "report_invalid",
        "a part ships only on a valid conformance report",
        valid.error[0]?.path ?? [],
      ),
    );
  }
  const r = valid.value;
  const inert = r.knobs.find((k) => k.reason === "knob-inert");
  if (inert) {
    return err(refusal("knob_inert", "an inert knob blocks publication", ["knobs", inert.name]));
  }
  if (r.summary.status === "passed") {
    return ok(r);
  }
  const failed = STAGES.find((s) => r.stages[s].outcome === "failed");
  const stage =
    failed ?? STAGES.find((s) => r.stages[s].required && r.stages[s].outcome !== "passed") ?? "S0";
  return err(
    refusal(
      failed ? "stage_failed" : "stage_not_run",
      failed
        ? `stage ${stage} failed`
        : `stage ${stage} is required at this tier and did not run, which is never a pass`,
      ["stages", stage],
    ),
  );
}

/** A part version's digest-bound S0–S6 plan (REQ-PLAT-406; L7:800): kernel-free public adoption, its actual backend and its declared foreign-consumer stage. */
export interface ConformancePlan {
  readonly record: "testkit.conformance-plan";
  readonly schemaVersion: 1;
  readonly part: string;
  readonly version: string;
  readonly implDigest: Digest;
  readonly tier: KitTier;
  /** Each stage, required or not at the tier. */
  readonly stages: Readonly<Record<Stage, boolean>>;
  /** The public entry points the adoption example loads, with no kernel, `compose` or composition module. */
  readonly adoption: {
    readonly entries: readonly string[];
    readonly example: string;
    readonly kernelFree: true;
  };
  /** The real backend S6 runs against, or null when the part has none. */
  readonly backend: string | null;
  /** S5 and the tier it starts at, or null when no foreign consumer is declared. */
  readonly foreignConsumer: { readonly stage: "S5"; readonly from: KitTier } | null;
  /** The digest of the plan without this member. */
  readonly digest: Digest;
}
export type ConformancePlanBody = Omit<
  ConformancePlan,
  "record" | "schemaVersion" | "stages" | "digest"
>;

/** Builds and seals the plan for `body`'s members, its stages from STAGE_TABLE at its tier. */
export function conformancePlan(body: ConformancePlanBody): ConformancePlan {
  const { part, version, implDigest, tier, adoption, backend, foreignConsumer } = body;
  const required = requiredStages(part, tier, backend ?? undefined);
  const stages = Object.fromEntries(STAGES.map((s) => [s, required.includes(s)])) as Record<
    Stage,
    boolean
  >;
  const unsealed = {
    record: "testkit.conformance-plan" as const,
    schemaVersion: 1 as const,
    part,
    version,
    implDigest,
    tier,
    stages,
    adoption,
    backend,
    foreignConsumer,
  };
  return { ...unsealed, digest: unwrap(digest(unsealed), "testkit") };
}

const PUBLIC_ENTRY = /^@[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/u;
const PRIVATE_SEGMENT = /\/(?:dist|src|internal|test)(?:\/|$)/u;

/** Checks a plan: every stage stated, none weaker than STAGE_TABLE, kernel-free public adoption, the backend and the foreign-consumer stage declared, and its digest. */
export function checkConformancePlan(plan: unknown): Result<ConformancePlan, readonly Issue[]> {
  const issues: Issue[] = [];
  const add: Add = (code, path, message) => void issues.push({ code, path, message });
  if (!isObj(plan)) {
    return err([{ code: "binding_invalid", path: [], message: "a conformance plan is a record" }]);
  }
  if (plan.record !== "testkit.conformance-plan" || plan.schemaVersion !== 1) {
    add(
      "plan_record_unknown",
      ["record"],
      "the record is testkit.conformance-plan, schema version 1",
    );
  }
  if (!(
    text(plan.part) &&
    text(plan.version) &&
    isDigest(plan.implDigest) &&
    among(KIT_TIERS, plan.tier)
  )) {
    add(
      "plan_binding_invalid",
      [],
      "a plan binds its part, version, implementation digest and tier",
    );
  }
  const stages = isObj(plan.stages) ? plan.stages : {};
  if (!STAGES.every((s) => typeof stages[s] === "boolean")) {
    add("plan_stages_incomplete", ["stages"], "a plan states every stage, S0 to S6");
  }
  const backend = plan.backend;
  if (text(plan.part) && among(KIT_TIERS, plan.tier)) {
    for (const s of requiredStages(plan.part, plan.tier, text(backend) ? backend : undefined)) {
      if (stages[s] === false) {
        add(
          "plan_weaker_than_table",
          ["stages", s],
          "a plan requires every stage the part's tier requires",
        );
      }
    }
  }
  const a = plan.adoption;
  if (!(
    isObj(a) &&
    Array.isArray(a.entries) &&
    a.entries.length > 0 &&
    text(a.example) &&
    a.kernelFree === true
  )) {
    add(
      "plan_adoption_missing",
      ["adoption"],
      "a plan names its kernel-free public adoption and its example",
    );
  } else if (
    !(a.entries as unknown[]).every(
      (e) => typeof e === "string" && PUBLIC_ENTRY.test(e) && !PRIVATE_SEGMENT.test(e),
    )
  ) {
    add(
      "plan_adoption_not_public",
      ["adoption", "entries"],
      "adoption goes through public entry points only",
    );
  }
  if (
    !(Object.hasOwn(plan, "backend") && (backend === null || text(backend))) ||
    (backend === null && stages.S6 === true)
  ) {
    add(
      "plan_backend_missing",
      ["backend"],
      "a plan names its actual backend, or null when S6 does not apply",
    );
  }
  const f = plan.foreignConsumer;
  if (!(
    Object.hasOwn(plan, "foreignConsumer") &&
    (f === null || (isObj(f) && f.stage === "S5" && among(KIT_TIERS, f.from)))
  )) {
    add(
      "plan_foreign_stage_missing",
      ["foreignConsumer"],
      "a plan declares its foreign-consumer stage, or null",
    );
  }
  if (issues.length === 0) {
    const { digest: sealed, ...unsealed } = plan;
    const d = digest(unsealed);
    if (!d.ok || d.value !== sealed) {
      add("plan_digest_mismatch", ["digest"], "a plan's digest is the digest of its body");
    }
  }
  return issues.length ? err(issues) : ok(plan as unknown as ConformancePlan);
}
