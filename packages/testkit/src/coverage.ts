/**
 * The requirement-to-cell coverage join (SD-044; REQ-PLAT-401, REQ-ARCH-1202) and routed obligations
 * (REQ-PLAT-426). The join reads a requirement index in the spec's Appendix A form, the authoritative
 * index, and gives each C0 row its fixture cell, its owning part's conformance kit in the row's round,
 * plus either a named live cell (leg, kind, gates, named cells and binding) or, for a NONE row, its
 * explicit statement that no live leg can observe it. Any gap is reported, never filled in.
 */
import type { Digest, EvidenceOutcome, Instant, Issue, Result } from "@heniochos/contracts";
import { err, ok } from "@heniochos/contracts";
import { EVIDENCE_LAYERS, type EvidenceLayer } from "./evidence.js";

/** Appendix A's columns, in order. */
export const INDEX_COLUMNS = [
  "Id",
  "Section",
  "Acceptance hook",
  "Part",
  "Tier",
  "Round",
  "Layer",
  "Disposition",
  "Reason",
] as const;

export interface IndexRow {
  readonly id: string;
  readonly hook: string;
  readonly part: string;
  readonly tier: string;
  readonly round: string;
  readonly layer: string;
  /** The 1-based line of the row in the source text. */
  readonly line: number;
}

const cellsOf = (line: string): string[] | null => {
  const t = line.trim();
  return t.startsWith("|") && t.endsWith("|") && t.length > 1
    ? t
        .slice(1, -1)
        .split(/(?<!\\)\|/u)
        .map((c) => c.trim())
    : null;
};

/** Reads the index table: the one whose header row is `INDEX_COLUMNS`, up to the first line that is not a table row. */
export function parseRequirementIndex(
  markdown: string,
): Result<readonly IndexRow[], readonly Issue[]> {
  const lines = markdown.split("\n");
  const start = lines.findIndex((l) => cellsOf(l)?.join("|") === INDEX_COLUMNS.join("|"));
  if (start < 0) {
    return err([
      {
        code: "index_table_missing",
        path: [],
        message: "the index has a table with the Appendix A columns",
      },
    ]);
  }
  const rows: IndexRow[] = [];
  const issues: Issue[] = [];
  for (let i = start + 2; i < lines.length; i++) {
    const c = cellsOf(lines[i] as string);
    if (!c) {
      break;
    }
    if (c.length !== INDEX_COLUMNS.length) {
      issues.push({
        code: "index_row_malformed",
        path: [i + 1],
        message: "an index row has every Appendix A column",
      });
    } else {
      rows.push({
        id: c[0] as string,
        hook: c[2] as string,
        part: c[3] as string,
        tier: c[4] as string,
        round: c[5] as string,
        layer: c[6] as string,
        line: i + 1,
      });
    }
  }
  return issues.length ? err(issues) : ok(rows);
}

export const CELL_KINDS = ["COMPOSED", "HOST", "CI"] as const;
export type CellKind = (typeof CELL_KINDS)[number];
export type GateName = "GATE-LIVE-0" | "GATE-LIVE-1";
/** A composed run is its own binding; HOST and CI cells bind a composed run's build and stores, or, on LV-12, a source commit (SR-03). */
export type LiveBinding = "composed" | "composed-build" | "source-commit";
export const NONE_GROUPS = ["review", "property", "later", "release"] as const;
export type NoneGroup = (typeof NONE_GROUPS)[number];

export interface LiveCell {
  readonly leg: string;
  readonly kind: CellKind;
  readonly gates: readonly GateName[];
  /** Named cells, injections and host conditions the hook lists (`INJ-05a`, `HOST-01b`, `CI-11a`, …). */
  readonly cells: readonly string[];
  readonly binding: LiveBinding;
}

export interface NoLiveStatement {
  readonly group: NoneGroup;
  readonly statement: string;
}

export interface FixtureCell {
  readonly kit: string;
  readonly round: string;
}

export interface CoverageRow {
  readonly requirement: string;
  readonly layer: string;
  readonly fixture: FixtureCell | null;
  readonly live: LiveCell | null;
  readonly noLive: NoLiveStatement | null;
}

export type CoverageGapCode =
  | "duplicate_id"
  | "fixture_cell_missing"
  | "live_cell_missing"
  | "no_live_statement_missing"
  | "live_layer_without_composed_cell";

export interface CoverageGap {
  readonly requirement: string;
  readonly code: CoverageGapCode;
  readonly line: number;
}

export interface CoverageCounts {
  readonly ids: number;
  readonly c0: number;
  readonly kinds: Readonly<Record<CellKind | "NONE", number>>;
  readonly noneGroups: Readonly<Record<NoneGroup, number>>;
  readonly legs: Readonly<Record<string, number>>;
  readonly bindings: Readonly<Record<LiveBinding, number>>;
}

/** The join's result. It has no completeness flag: `gaps` empty means only that every row of this index joined. */
export interface CoverageReport {
  readonly rows: readonly CoverageRow[];
  readonly gaps: readonly CoverageGap[];
  readonly counts: CoverageCounts;
}

const LIVE_HOOK = /^(LV-[0-9]{2})\b[^·]*?\b(COMPOSED|HOST|CI)\b/u;
const NONE_HOOK = /^NONE \(([a-z]+)\)(?::\s*(.*))?$/u;
const GATES = /\bG(?:ATE)?-LIVE-([01])\b/gu;
const NAMED_CELLS = /\b(?:INJ|HOST|CELL|CI|G0)-[0-9]{2}[a-z]\b/gu;

/** A C0 hook as a live cell, a no-live statement, or null when it names neither. */
export function parseHook(hook: string): LiveCell | NoLiveStatement | null {
  const none = NONE_HOOK.exec(hook);
  if (none) {
    return (NONE_GROUPS as readonly string[]).includes(none[1] as string) && (none[2] ?? "").trim()
      ? { group: none[1] as NoneGroup, statement: (none[2] as string).trim() }
      : null;
  }
  const live = LIVE_HOOK.exec(hook);
  if (!live) {
    return null;
  }
  const gates = [
    ...new Set([...hook.matchAll(GATES)].map((m) => `GATE-LIVE-${m[1]}` as GateName)),
  ].sort();
  if (!gates.length) {
    return null;
  }
  const kind = live[2] as CellKind;
  const binding: LiveBinding =
    kind === "COMPOSED"
      ? "composed"
      : /\bbound by source commit\b/u.test(hook)
        ? "source-commit"
        : "composed-build";
  return {
    leg: live[1] as string,
    kind,
    gates,
    cells: [...new Set([...hook.matchAll(NAMED_CELLS)].map((m) => m[0]))],
    binding,
  };
}

/** Joins every C0 row of `index` to its cells; any row that cannot join is a gap. Non-C0 rows count as ids only. */
export function joinCoverage(index: readonly IndexRow[]): CoverageReport {
  const rows: CoverageRow[] = [];
  const gaps: CoverageGap[] = [];
  const seen = new Set<string>();
  const kinds = { COMPOSED: 0, HOST: 0, CI: 0, NONE: 0 };
  const noneGroups = { review: 0, property: 0, later: 0, release: 0 };
  const bindings = { composed: 0, "composed-build": 0, "source-commit": 0 };
  const legs: Record<string, number> = {};
  for (const r of index) {
    const gap = (code: CoverageGapCode) =>
      void gaps.push({ requirement: r.id, code, line: r.line });
    if (seen.has(r.id)) {
      gap("duplicate_id");
    }
    seen.add(r.id);
    if (r.tier !== "C0") {
      continue;
    }
    const fixture = r.part && r.round ? { kit: r.part, round: r.round } : null;
    if (!fixture) {
      gap("fixture_cell_missing");
    }
    const parsed = parseHook(r.hook);
    const noLive = parsed && "group" in parsed ? parsed : null;
    const live = parsed && "leg" in parsed ? parsed : null;
    if (!parsed) {
      gap(r.hook.startsWith("NONE") ? "no_live_statement_missing" : "live_cell_missing");
    }
    if (r.layer === "live-executed" && live?.kind !== "COMPOSED") {
      gap("live_layer_without_composed_cell");
    }
    if (noLive) {
      ((kinds.NONE += 1), (noneGroups[noLive.group] += 1));
    }
    if (live) {
      ((kinds[live.kind] += 1),
        (bindings[live.binding] += 1),
        (legs[live.leg] = (legs[live.leg] ?? 0) + 1));
    }
    rows.push({ requirement: r.id, layer: r.layer, fixture, live, noLive });
  }
  return {
    rows,
    gaps,
    counts: { ids: seen.size, c0: rows.length, kinds, noneGroups, legs, bindings },
  };
}

/** The evidence an obligation was routed to: a leg, its kind and gate, and the layer it must reach. */
export interface RequiredEvidence {
  readonly leg: string;
  readonly kind: CellKind;
  readonly gate: GateName;
  readonly layer: EvidenceLayer;
}

/** A readout attached to an obligation: which evidence it is, the report it comes from, when, and its outcome. */
export interface Readout extends RequiredEvidence {
  readonly report: Digest;
  readonly at: Instant;
  readonly outcome: EvidenceOutcome;
}

/** A routed obligation. `required` is fixed at routing; readouts are only appended. */
export interface ObligationRecord {
  readonly id: string;
  readonly requirements: readonly string[];
  readonly required: RequiredEvidence;
  readonly readouts: readonly Readout[];
}

export type ObligationStatus =
  { readonly status: "open" } | { readonly status: "read"; readonly readout: Readout };

export function openObligation(
  id: string,
  requirements: readonly string[],
  required: RequiredEvidence,
): ObligationRecord {
  return Object.freeze({
    id,
    requirements: Object.freeze([...requirements]),
    required: Object.freeze({ ...required }),
    readouts: Object.freeze([]),
  });
}

/** Appends `readout`; the original required evidence never changes. */
export function attachReadout(record: ObligationRecord, readout: Readout): ObligationRecord {
  return Object.freeze({
    ...record,
    readouts: Object.freeze([...record.readouts, Object.freeze({ ...readout })]),
  });
}

const reaches = (layer: EvidenceLayer, required: EvidenceLayer) =>
  EVIDENCE_LAYERS.indexOf(layer) >= EVIDENCE_LAYERS.indexOf(required);

/** Open until a readout of the required evidence (same leg, kind and gate, at its layer or above, and actually run) exists. */
export function obligationStatus(record: ObligationRecord): ObligationStatus {
  const q = record.required;
  const readout = record.readouts.find(
    (r) =>
      r.leg === q.leg &&
      r.kind === q.kind &&
      r.gate === q.gate &&
      reaches(r.layer, q.layer) &&
      r.outcome !== "not-run",
  );
  return readout ? { status: "read", readout } : { status: "open" };
}
