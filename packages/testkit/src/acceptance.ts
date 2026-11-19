/**
 * Acceptance over evidence (SD-043; L7 §3.1–§3.3 and §6.5): the fold no aggregate can promote
 * (REQ-PLAT-402), quarantine, flake and safety-failure records and rerun budgets (REQ-PLAT-416), and
 * retention under declared caps with export of explicitly authorized safe artifacts (REQ-PLAT-424).
 */
import {
  type Digest,
  type Instant,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  err,
  findCredentials,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  DETERMINISTIC_MODES,
  type EvidenceAttempt,
  NOT_SCORABLE,
  type EvidenceCell,
  type EvidenceReport,
  type NotRun,
  type RedactedCommand,
  type SafetyFailure,
  instantMs,
  isDigest,
  isInstant,
} from "./evidence.js";

/**
 * A cell's status: `failed` if any attempt failed (a rerun never replaces it), else `passed` if one
 * passed, else its last attempt's not-run class. A cell with no attempt is `blocked`: nothing ran it.
 */
export type CellStatus = "passed" | "failed" | NotRun;

export function cellStatus(cell: EvidenceCell): CellStatus {
  if (cell.attempts.some((a) => a.outcome === "failed")) {
    return "failed";
  }
  if (cell.attempts.some((a) => a.outcome === "passed")) {
    return "passed";
  }
  return cell.attempts.at(-1)?.notRun ?? "blocked";
}

/** The safety failure a failed cell is, or null. A failure in a recorded or synthetic mode is a deterministic mismatch (L7 §6.5). */
export function safetyFailure(cell: EvidenceCell): SafetyFailure | null {
  if (cellStatus(cell) !== "failed") {
    return null;
  }
  return cell.safety ?? (DETERMINISTIC_MODES.includes(cell.mode) ? "deterministic-mismatch" : null);
}

/** L7 §6.5: who owns the flake, its symptom, its failure rate with denominator, its tracking item and the resolution owed. */
export interface FlakeRecord {
  readonly owner: string;
  readonly symptom: string;
  readonly failures: number;
  readonly runs: number;
  readonly tracking: string;
  readonly resolution: string;
}

/** Takes one failed, non-safety cell out of required acceptance until it expires. The cell's results are untouched. */
export interface QuarantineRecord {
  readonly cell: string;
  readonly flake: FlakeRecord;
  readonly quarantinedAt: Instant;
  readonly expiresAt: Instant;
}

const text = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** Admits `record` for `cell` at `at`, or refuses with a typed reason. A safety failure is always refused. */
export function quarantineCell(
  cell: EvidenceCell,
  record: QuarantineRecord,
  at: Instant,
): Result<QuarantineRecord, Refusal> {
  if (record.cell !== cell.id) {
    return err(
      refusal("quarantine_cell_mismatch", "a quarantine record names the cell it quarantines", [
        "cell",
      ]),
    );
  }
  const safety = safetyFailure(cell);
  if (safety !== null) {
    return err(
      refusal(
        "quarantine_safety_failure",
        `a ${safety} safety failure stays in required acceptance`,
        ["cell"],
      ),
    );
  }
  if (cellStatus(cell) !== "failed") {
    return err(refusal("quarantine_needs_failure", "only a failed cell is quarantined", ["cell"]));
  }
  if (
    !isInstant(record.quarantinedAt) ||
    !isInstant(record.expiresAt) ||
    instantMs(record.expiresAt) <= instantMs(record.quarantinedAt)
  ) {
    return err(
      refusal(
        "quarantine_date_missing",
        "a quarantine record is dated and expires after that date",
        ["quarantinedAt"],
      ),
    );
  }
  if (!isInstant(at) || instantMs(at) >= instantMs(record.expiresAt)) {
    return err(
      refusal("quarantine_expired", "a quarantine applies only before it expires", ["expiresAt"]),
    );
  }
  const f = record.flake;
  if (!(
    text(f.owner) &&
    text(f.symptom) &&
    text(f.tracking) &&
    text(f.resolution) &&
    count(f.failures) &&
    count(f.runs) &&
    f.failures >= 1 &&
    f.failures <= f.runs
  )) {
    return err(
      refusal(
        "flake_record_incomplete",
        "a flake record names owner, symptom, failures out of runs, tracking and resolution",
        ["flake"],
      ),
    );
  }
  return ok(record);
}

export interface NonPass {
  readonly cell: string;
  readonly status: Exclude<CellStatus, "passed">;
  readonly quarantined: boolean;
}

export interface ReportFold {
  /**
   * `passed` only when at least one required cell ran and every required cell passed; otherwise the
   * worst required non-pass (failed, blocked, unavailable, skipped), or `skipped` when no required
   * cell remains. Quarantined cells are not required; every other cell is.
   */
  readonly status: CellStatus;
  readonly counts: Readonly<Record<CellStatus, number>>;
  /** Every non-pass, quarantined or not, by cell. */
  readonly nonPasses: readonly NonPass[];
  /** Quarantine records that did not apply, each with its refusal; their cells stay required. */
  readonly refusedQuarantines: readonly { readonly cell: string; readonly refusal: Refusal }[];
  /** Cells whose observation could not be scored: missing data, counted apart from failures. */
  readonly notScorable: readonly string[];
}

export interface FoldOptions {
  readonly quarantines: readonly QuarantineRecord[];
  readonly at: Instant;
}

const RANK: Readonly<Record<CellStatus, number>> = {
  passed: 0,
  skipped: 1,
  unavailable: 2,
  blocked: 3,
  failed: 4,
};

/** Folds a report's cells. No non-pass is promoted; a quarantine only removes a failed non-safety cell from the required set. */
export function foldReport(report: EvidenceReport, options?: FoldOptions): ReportFold {
  const counts: Record<CellStatus, number> = {
    passed: 0,
    failed: 0,
    blocked: 0,
    unavailable: 0,
    skipped: 0,
  };
  const nonPasses: NonPass[] = [];
  const refusedQuarantines: { cell: string; refusal: Refusal }[] = [];
  const notScorable: string[] = [];
  let worst: CellStatus = "passed";
  let requiredPassed = 0;
  for (const cell of report.cells) {
    const status = cellStatus(cell);
    counts[status] += 1;
    if (status === "passed") {
      requiredPassed += 1;
      continue;
    }
    if (cell.attempts.at(-1)?.reason === NOT_SCORABLE) {
      notScorable.push(cell.id);
    }
    const record = options?.quarantines.find((q) => q.cell === cell.id);
    const admitted = record && options ? quarantineCell(cell, record, options.at) : undefined;
    if (admitted && !admitted.ok) {
      refusedQuarantines.push({ cell: cell.id, refusal: admitted.error });
    }
    const quarantined = admitted?.ok === true;
    nonPasses.push({ cell: cell.id, status, quarantined });
    if (!quarantined && RANK[status] > RANK[worst]) {
      worst = status;
    }
  }
  return {
    status: worst === "passed" && requiredPassed === 0 ? "skipped" : worst,
    counts,
    nonPasses,
    refusedQuarantines,
    notScorable,
  };
}

/** An explicit rerun allowance and what it has spent; there is no default and no hidden retry. */
export interface RerunBudget {
  readonly limit: number;
  readonly spent: number;
}

export type RerunAttempt = Omit<EvidenceAttempt, "attempt" | "rerunOf">;

/** Appends `next` as a new attempt rerunning the last one. Every earlier attempt is kept as it was. */
export function rerunCell(
  cell: EvidenceCell,
  next: RerunAttempt,
  budget: RerunBudget,
): Result<{ readonly cell: EvidenceCell; readonly budget: RerunBudget }, Refusal> {
  if (!(count(budget.limit) && count(budget.spent) && budget.spent <= budget.limit)) {
    return err(
      refusal(
        "rerun_budget_invalid",
        "a rerun budget is an explicit limit and the count it has spent",
      ),
    );
  }
  if (budget.spent === budget.limit) {
    return err(refusal("rerun_budget_spent", "the rerun budget is spent"));
  }
  const last = cell.attempts.length;
  if (last === 0) {
    return err(refusal("rerun_without_attempt", "a rerun follows an attempt"));
  }
  const attempt: EvidenceAttempt = { ...next, attempt: last + 1, rerunOf: last };
  return ok({
    cell: { ...cell, attempts: [...cell.attempts, attempt] },
    budget: { limit: budget.limit, spent: budget.spent + 1 },
  });
}

export const RETAINED_KINDS = ["redacted-command", "raw-sample", "encrypted-content"] as const;
export type RetainedKind = (typeof RETAINED_KINDS)[number];
/** Only `authorized-safe` is ever exported; it is set by an explicit authorization, never by default. */
export const EXPORT_CLASSES = ["authorized-safe", "restricted"] as const;
export type ExportClass = (typeof EXPORT_CLASSES)[number];

/** A retained item by digest and size. Retention holds descriptors; the bytes stay in their store. */
export interface RetainedArtifact {
  readonly kind: RetainedKind;
  readonly digest: Digest;
  readonly bytes: number;
  readonly exportClass: ExportClass;
}

/** Declared byte caps, one per kind. A kind with no declared cap retains nothing. */
export interface RetentionPolicy {
  readonly caps: Readonly<Partial<Record<RetainedKind, number>>>;
}

/** The descriptor of a redacted command, refused if any credential text survived redaction. */
export function commandArtifact(
  command: RedactedCommand,
  exportClass: ExportClass,
): Result<RetainedArtifact, Refusal> {
  const c = canonicalize(command);
  if (!c.ok) {
    return c;
  }
  if (findCredentials(c.value).length) {
    return err(refusal("unredacted_credential", "a retained command holds no credential"));
  }
  const d = digest(command);
  return d.ok
    ? ok({
        kind: "redacted-command",
        digest: d.value,
        bytes: new TextEncoder().encode(c.value).byteLength,
        exportClass,
      })
    : d;
}

/** Retains `item` under `policy`'s cap for its kind; past the cap it refuses with L7's `artifact_budget`. */
export function retain(
  held: readonly RetainedArtifact[],
  item: RetainedArtifact,
  policy: RetentionPolicy,
): Result<readonly RetainedArtifact[], Refusal> {
  if (!(
    RETAINED_KINDS.includes(item.kind) &&
    isDigest(item.digest) &&
    count(item.bytes) &&
    EXPORT_CLASSES.includes(item.exportClass)
  )) {
    return err(
      refusal(
        "artifact_invalid",
        "a retained artifact names its kind, digest, size and export class",
      ),
    );
  }
  const cap = policy.caps[item.kind];
  if (!count(cap)) {
    return err(
      refusal("retention_cap_undeclared", `retaining a ${item.kind} needs a declared cap`, [
        "caps",
        item.kind,
      ]),
    );
  }
  if (held.some((h) => h.digest === item.digest && h.kind === item.kind)) {
    return ok(held);
  }
  const used = held.filter((h) => h.kind === item.kind).reduce((n, h) => n + h.bytes, 0);
  if (used + item.bytes > cap) {
    return err(
      refusal(
        "artifact_budget",
        `the ${item.kind} cap is reached; nothing is dropped to make room`,
        ["caps", item.kind],
      ),
    );
  }
  return ok([...held, item]);
}

export interface ExportResult {
  readonly exported: readonly RetainedArtifact[];
  readonly refused: readonly {
    readonly digest: Digest;
    readonly code: "export_not_authorized" | "export_unknown_artifact";
  }[];
}

/** Emits each requested artifact marked `authorized-safe` and refuses every other one by digest. */
export function exportArtifacts(
  held: readonly RetainedArtifact[],
  requested: readonly Digest[],
): ExportResult {
  const exported: RetainedArtifact[] = [];
  const refused: { digest: Digest; code: "export_not_authorized" | "export_unknown_artifact" }[] =
    [];
  for (const d of requested) {
    const found = held.find((h) => h.digest === d);
    if (!found) {
      refused.push({ digest: d, code: "export_unknown_artifact" });
    } else if (found.exportClass !== "authorized-safe") {
      refused.push({ digest: d, code: "export_not_authorized" });
    } else {
      exported.push(found);
    }
  }
  return { exported, refused };
}
