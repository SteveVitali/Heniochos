/**
 * The evidence vocabulary (SD-043; spec §4.4; L7-A, L7:89–153). An `EvidenceCell` is execution
 * evidence: what ran, against what, how, and every attempt's outcome. Documentation example
 * bindings reference a cell by its id; a cell never points back at them (REQ-ARCH-225, X1:899).
 *
 * Outcomes reuse `contracts`' `EvidenceOutcome` (`passed`, `failed`, `not-run`; T3's REQ-ARCH-218
 * pair member). A not-run attempt names its class, `blocked`, `unavailable` or `skipped`, and a
 * reason code in the LV-11 check-result record's grammar, so failed, blocked, unavailable and skipped
 * stay four distinct non-passes (REQ-PLAT-402). No report type carries a completeness flag: a finite
 * set of cells is evidence of those cells only, never of release or execution completeness.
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
  findCredentials,
  ok,
  refusal,
} from "@heniochos/contracts";

/** How close to the real world a cell ran (L7 §3.1). */
export const MODES = [
  "pure",
  "simulated",
  "transport-replay",
  "real-local",
  "real-provider",
  "public-install",
] as const;
export type Mode = (typeof MODES)[number];
/** The modes whose inputs are recorded or synthetic. A cell in one never claims `live-executed` or `public`. */
export const DETERMINISTIC_MODES: readonly Mode[] = ["pure", "simulated", "transport-replay"];
/** Why a cell did not run: a missing prerequisite or authority, a missing resource, or a deliberate skip. */
export const NOT_RUN = ["blocked", "unavailable", "skipped"] as const;
export type NotRun = (typeof NOT_RUN)[number];
/** The acceptance layers, in order (L7 §1). */
export const EVIDENCE_LAYERS = [
  "engineered",
  "fixture-verified",
  "live-executed",
  "public",
] as const;
export type EvidenceLayer = (typeof EVIDENCE_LAYERS)[number];
export const TIME_BASES = ["fake", "monotonic-real", "wall-real"] as const;
export type TimeBasis = (typeof TIME_BASES)[number];
/** L7 §6.5's safety failures: none is ever quarantined out of required acceptance (REQ-PLAT-416). */
export const SAFETY_FAILURES = [
  "deterministic-mismatch",
  "secret-disclosure",
  "authority-widening",
  "uncommitted-visibility",
  "duplicate-effect",
  "stale-fence-acceptance",
  "sandbox-escape",
] as const;
export type SafetyFailure = (typeof SAFETY_FAILURES)[number];

export interface EvidenceTarget {
  readonly os: string;
  readonly arch: string;
  readonly version: string;
}

export interface EvidenceClocks {
  readonly startedAt: Instant;
  readonly endedAt: Instant;
  readonly timeBasis: TimeBasis;
}

/** A command as evidence: no credential, environment names only, never the process environment (L7 §3.1). */
export interface RedactedCommand {
  readonly executable: string;
  readonly args: readonly string[];
  readonly envNames: readonly string[];
  readonly cwdClass: string;
  readonly exitCode: number | null;
  readonly outputDigest: Digest;
}

/** One attempt. Attempts are numbered from 1, and each rerun names the attempt it reruns, so no result is erased. */
export interface EvidenceAttempt {
  readonly attempt: number;
  readonly rerunOf?: number;
  readonly outcome: EvidenceOutcome;
  readonly notRun?: NotRun;
  readonly reason?: string;
  readonly clocks: EvidenceClocks;
  readonly commands: readonly RedactedCommand[];
  readonly artifacts: readonly Digest[];
}

export interface EvidenceCell {
  readonly id: string;
  readonly requirements: readonly string[];
  readonly part: string;
  readonly subjectDigest: Digest;
  readonly definitionDigest: Digest;
  readonly runtimeDigest: Digest;
  readonly fixtureDigest: Digest;
  readonly oracleDigest: Digest;
  readonly target: EvidenceTarget;
  readonly mode: Mode;
  readonly layer: EvidenceLayer;
  readonly enforcement: readonly string[];
  /** The safety property this cell guards: its failure is that safety failure. */
  readonly safety?: SafetyFailure;
  readonly attempts: readonly EvidenceAttempt[];
}

export interface EvidenceReport {
  readonly record: "testkit.evidence-report";
  readonly schemaVersion: 1;
  readonly subjectDigest: Digest;
  readonly observedAt: Instant;
  readonly cells: readonly EvidenceCell[];
}

export interface ValidateOptions {
  /** Cell ids the run scheduled: each must be in the report, so none is silently dropped. */
  readonly scheduled?: readonly string[];
}

const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const INSTANT =
  /^[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](?:\.[0-9]{1,9})?Z$/u;
/** The LV-11 check-result record's reason-code grammar. */
export const REASON_CODE = /^[a-z0-9][a-z0-9.-]*$/u;
/**
 * The reason code of an observation that ran but could not be scored (T5's `not-scorable`): missing
 * data, carried as a not-run `unavailable` attempt, never a pass and never a failure (spec §3.4.1).
 */
export const NOT_SCORABLE = "not-scorable";
const REPORT_KEYS = ["record", "schemaVersion", "subjectDigest", "observedAt", "cells"];
const CELL_KEYS = [
  "id",
  "requirements",
  "part",
  "subjectDigest",
  "definitionDigest",
  "runtimeDigest",
  "fixtureDigest",
  "oracleDigest",
  "target",
  "mode",
  "layer",
  "enforcement",
  "safety",
  "attempts",
];
const ATTEMPT_KEYS = [
  "attempt",
  "rerunOf",
  "outcome",
  "notRun",
  "reason",
  "clocks",
  "commands",
  "artifacts",
];
const COMMAND_KEYS = ["executable", "args", "envNames", "cwdClass", "exitCode", "outputDigest"];
const DIGEST_BINDINGS = [
  "subjectDigest",
  "definitionDigest",
  "runtimeDigest",
  "fixtureDigest",
  "oracleDigest",
] as const;
const OUTCOMES: readonly EvidenceOutcome[] = ["passed", "failed", "not-run"];

type Path = readonly (string | number)[];
type Obj = Readonly<Record<string, unknown>>;
type Add = (code: string, path: Path, message: string) => void;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string" && v.length > 0;
export const isDigest = (v: unknown): v is Digest => typeof v === "string" && DIGEST.test(v);
export const isInstant = (v: unknown): v is Instant => typeof v === "string" && INSTANT.test(v);
/** Milliseconds since the epoch; sub-millisecond digits are dropped. */
export const instantMs = (v: Instant): number =>
  Date.parse(v.replace(/\.([0-9]{1,3})[0-9]*Z$/u, ".$1Z"));
const among =
  <T>(values: readonly T[]) =>
  (v: unknown): v is T =>
    values.includes(v as T);
const strings = (v: unknown): v is readonly string[] => Array.isArray(v) && v.every(text);

/** A binding is missing when absent, invalid when present in the wrong shape. */
function bound(o: Obj, key: string, path: Path, test: (v: unknown) => boolean, add: Add): boolean {
  if (o[key] === undefined) {
    return (add("binding_missing", [...path, key], `every result binds its ${key}`), false);
  }
  if (!test(o[key])) {
    return (add("binding_invalid", [...path, key], `${key} has its declared shape`), false);
  }
  return true;
}

function strict(o: Obj, keys: readonly string[], path: Path, add: Add): void {
  for (const k of Object.keys(o)) {
    if (!keys.includes(k)) {
      add("unknown_field", [...path, k], "evidence records carry only their declared fields");
    }
  }
}

/** True when `s` holds text of a registered credential pattern. */
const credentialIn = (s: string): boolean => findCredentials(s).length > 0;

function checkCommand(c: unknown, path: Path, add: Add): void {
  if (!isObj(c)) {
    return add("binding_invalid", path, "a command is a redacted command record");
  }
  strict(c, COMMAND_KEYS, path, add);
  const shaped =
    bound(c, "executable", path, text, add) &&
    bound(c, "args", path, (v) => Array.isArray(v) && v.every((a) => typeof a === "string"), add);
  bound(c, "envNames", path, strings, add);
  bound(c, "cwdClass", path, text, add);
  if (c.exitCode !== null) {
    bound(c, "exitCode", path, Number.isSafeInteger, add);
  }
  bound(c, "outputDigest", path, isDigest, add);
  if (
    shaped &&
    [
      c.executable as string,
      ...(c.args as string[]),
      ...((strings(c.envNames) ? c.envNames : []) as string[]),
    ].some(credentialIn)
  ) {
    add("unredacted_credential", path, "a retained command holds no credential");
  }
}

function checkAttempt(a: unknown, i: number, path: Path, add: Add): void {
  if (!isObj(a)) {
    return add("binding_invalid", path, "an attempt is an attempt record");
  }
  strict(a, ATTEMPT_KEYS, path, add);
  if (a.attempt !== i + 1) {
    add(
      "attempt_sequence_broken",
      [...path, "attempt"],
      "attempts are numbered from 1 with none dropped",
    );
  }
  if (
    i === 0
      ? a.rerunOf !== undefined
      : !(
          Number.isSafeInteger(a.rerunOf) &&
          (a.rerunOf as number) >= 1 &&
          (a.rerunOf as number) <= i
        )
  ) {
    add(
      "rerun_parent_invalid",
      [...path, "rerunOf"],
      "the first attempt reruns nothing; each later one names an earlier attempt",
    );
  }
  if (bound(a, "outcome", path, among(OUTCOMES), add)) {
    if (a.outcome === "not-run") {
      bound(a, "notRun", path, among(NOT_RUN), add);
      if (!(typeof a.reason === "string" && REASON_CODE.test(a.reason))) {
        add(
          "not_run_reason_missing",
          [...path, "reason"],
          "a not-run attempt gives its reason code",
        );
      }
    } else if (a.notRun !== undefined) {
      add(
        "not_run_class_unexpected",
        [...path, "notRun"],
        "only a not-run attempt has a not-run class",
      );
    }
    if (a.reason === NOT_SCORABLE && !(a.outcome === "not-run" && a.notRun === "unavailable")) {
      add(
        "not_scorable_misclassed",
        [...path, "reason"],
        "a not-scorable observation is missing data: a not-run unavailable attempt",
      );
    }
  }
  if (a.reason !== undefined && !(typeof a.reason === "string" && REASON_CODE.test(a.reason))) {
    add("binding_invalid", [...path, "reason"], "a reason is a reason code");
  }
  if (bound(a, "clocks", path, isObj, add)) {
    const k = a.clocks as Obj;
    const p = [...path, "clocks"];
    strict(k, ["startedAt", "endedAt", "timeBasis"], p, add);
    const both = bound(k, "startedAt", p, isInstant, add) && bound(k, "endedAt", p, isInstant, add);
    bound(k, "timeBasis", p, among(TIME_BASES), add);
    if (both && instantMs(k.startedAt as Instant) > instantMs(k.endedAt as Instant)) {
      add("clocks_reversed", p, "an attempt ends no earlier than it starts");
    }
  }
  if (bound(a, "commands", path, Array.isArray, add)) {
    (a.commands as unknown[]).forEach((c, j) => checkCommand(c, [...path, "commands", j], add));
  }
  if (
    bound(a, "artifacts", path, (v) => Array.isArray(v) && v.every(isDigest), add) &&
    a.outcome === "passed" &&
    (a.artifacts as unknown[]).length === 0
  ) {
    add(
      "passed_without_artifacts",
      [...path, "artifacts"],
      "a passed attempt binds the artifacts it observed",
    );
  }
}

function checkCell(c: unknown, path: Path, subject: unknown, ids: Set<string>, add: Add): void {
  if (!isObj(c)) {
    return add("binding_invalid", path, "a cell is an evidence cell record");
  }
  strict(c, CELL_KEYS, path, add);
  if (bound(c, "id", path, text, add)) {
    if (ids.has(c.id as string)) {
      add("duplicate_cell", [...path, "id"], "cell ids are unique, so no two results merge");
    }
    ids.add(c.id as string);
  }
  bound(c, "requirements", path, (v) => strings(v) && v.length > 0, add);
  bound(c, "part", path, text, add);
  for (const k of DIGEST_BINDINGS) {
    bound(c, k, path, isDigest, add);
  }
  if (isDigest(c.subjectDigest) && isDigest(subject) && c.subjectDigest !== subject) {
    add("subject_mismatch", [...path, "subjectDigest"], "every cell binds the report's subject");
  }
  if (bound(c, "target", path, isObj, add)) {
    const t = c.target as Obj;
    strict(t, ["os", "arch", "version"], [...path, "target"], add);
    for (const k of ["os", "arch", "version"]) {
      bound(t, k, [...path, "target"], text, add);
    }
  }
  const mode = bound(c, "mode", path, among(MODES), add);
  const layer = bound(c, "layer", path, among(EVIDENCE_LAYERS), add);
  if (
    mode &&
    layer &&
    DETERMINISTIC_MODES.includes(c.mode as Mode) &&
    (c.layer === "live-executed" || c.layer === "public")
  ) {
    add(
      "layer_exceeds_mode",
      [...path, "layer"],
      "a recorded or synthetic mode never claims a live or public layer",
    );
  }
  bound(c, "enforcement", path, (v) => Array.isArray(v) && v.every(text), add);
  if (c.safety !== undefined && !among(SAFETY_FAILURES)(c.safety)) {
    add("binding_invalid", [...path, "safety"], "safety names a safety failure");
  }
  if (bound(c, "attempts", path, (v) => Array.isArray(v) && v.length > 0, add)) {
    (c.attempts as unknown[]).forEach((a, i) => checkAttempt(a, i, [...path, "attempts", i], add));
  }
}

/**
 * Validates every binding REQ-PLAT-400 names on every result: subject, definition, runtime, fixture
 * and oracle digests, target, mode, enforcement, clocks, artifacts and all attempts. Unknown fields,
 * merged or dropped cells, a passed attempt with no artifacts, a recorded mode claiming a live layer
 * and an unredacted credential are rejected too. Each issue names its rule and path, never a value.
 */
export function validateReport(
  report: unknown,
  options: ValidateOptions = {},
): Result<EvidenceReport, readonly Issue[]> {
  const issues: Issue[] = [];
  const add: Add = (code, path, message) => void issues.push({ code, path: [...path], message });
  if (!isObj(report)) {
    return err([{ code: "binding_invalid", path: [], message: "an evidence report is a record" }]);
  }
  strict(report, REPORT_KEYS, [], add);
  if (report.record !== "testkit.evidence-report" || report.schemaVersion !== 1) {
    add(
      "report_record_unknown",
      ["record"],
      "the record is testkit.evidence-report, schema version 1",
    );
  }
  bound(report, "subjectDigest", [], isDigest, add);
  bound(report, "observedAt", [], isInstant, add);
  const ids = new Set<string>();
  if (bound(report, "cells", [], Array.isArray, add)) {
    (report.cells as unknown[]).forEach((c, i) =>
      checkCell(c, ["cells", i], report.subjectDigest, ids, add),
    );
  }
  for (const id of options.scheduled ?? []) {
    if (!ids.has(id)) {
      add("scheduled_cell_missing", ["cells"], "every scheduled cell has a result in the report");
    }
  }
  return issues.length ? err(issues) : ok(report as unknown as EvidenceReport);
}

export interface CommandInput {
  readonly executable: string;
  readonly args: readonly string[];
  /** The names of the variables passed explicitly; their values are never taken. */
  readonly envNames: readonly string[];
  readonly cwdClass: string;
  readonly exitCode: number | null;
  readonly output: string;
}

const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/u;

function scrub(s: string): string {
  let out = "";
  let at = 0;
  for (const span of findCredentials(s)) {
    if (span.start < at) {
      continue;
    }
    out += `${s.slice(at, span.start)}[redacted:${span.pattern}]`;
    at = span.end;
  }
  return out + s.slice(at);
}

/** A `RedactedCommand`: credential text replaced by its pattern id, environment names only, the output kept as its digest. */
export function redactCommand(input: CommandInput): Result<RedactedCommand, Refusal> {
  if (!input.envNames.every((n) => ENV_NAME.test(n))) {
    return err(
      refusal("env_name_invalid", "an environment name is a variable name, never an assignment", [
        "envNames",
      ]),
    );
  }
  const output = digest(input.output);
  if (!output.ok) {
    return output;
  }
  return ok({
    executable: scrub(input.executable),
    args: input.args.map(scrub),
    envNames: [...new Set(input.envNames)].sort(),
    cwdClass: input.cwdClass,
    exitCode: input.exitCode,
    outputDigest: output.value,
  });
}
