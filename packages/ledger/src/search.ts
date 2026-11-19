/**
 * P-search (SD-069; ADR-156; spec §5.1; R2 §6.3; REQ-RUN-242), C0 slice: one row per run for
 * listing, status and totals, from the run stream's lifecycle, model-call and effect kinds and its
 * terminal outcome. Its reducer is pure and reads only the event and its last row (REQ-RUN-446).
 * Budget totals live on the accounting control stream, which `budget`'s projection reads (T36), and
 * token usage rides `model.call.*` by reference, so this slice counts calls and reads no content.
 */
import type { EventEnvelope } from "@heniochos/contracts";
import type { Projection } from "@heniochos/contracts/run";
import { CREATED, STARTED, TERMINAL_KINDS } from "./header.js";

/** One run's P-search row. Every absence is an explicit `null`, so the row is I-JSON and digests the same everywhere. */
export type SearchRow = {
  readonly run: string;
  readonly conversation: string | null;
  readonly status: "created" | "running" | "ended";
  readonly createdAt: string | null;
  readonly startedAt: string | null;
  readonly endedAt: string | null;
  /** The terminal outcome's kind, its cause and, when it is a code, its reason. */
  readonly outcome: string | null;
  readonly cause: string | null;
  readonly reason: string | null;
  readonly modelCalls: number;
  readonly modelFailures: number;
  readonly effects: number;
  readonly resumes: number;
};

const RESUMED = "ledger.run.resumed";
const SOURCES = [
  CREATED,
  STARTED,
  RESUMED,
  "model.call.requested",
  "model.call.failed",
  "effects.effect.intended",
  ...TERMINAL_KINDS,
];
const text = (v: unknown): string | null => (typeof v === "string" ? v : null);

/** P-search's reducer and declaration: after commit, at most a second behind on the local tier (measured by the leg, not asserted here). */
export const SEARCH_PROJECTION: Projection<SearchRow> = Object.freeze({
  declaration: Object.freeze({
    id: "P-search",
    schemaVersion: 1,
    sources: Object.freeze(SOURCES),
    ephemeral: false,
    drops: Object.freeze(["evidence", "attrs", "causes", "producer"] as const),
    maxLagMs: 1000,
    rows: "per-run",
    update: "after-commit",
  } as const),
  apply(e: EventEnvelope, cur: SearchRow | undefined): SearchRow {
    const p = (e.payload ?? {}) as Record<string, unknown>;
    const row: SearchRow = cur ?? {
      run: e.stream.kind === "run" ? e.stream.ref.run : "",
      conversation: null,
      status: "created",
      createdAt: null,
      startedAt: null,
      endedAt: null,
      outcome: null,
      cause: null,
      reason: null,
      modelCalls: 0,
      modelFailures: 0,
      effects: 0,
      resumes: 0,
    };
    if (e.kind === CREATED) {
      return { ...row, conversation: text(p.conversation), createdAt: e.at };
    }
    if (e.kind === STARTED) {
      return { ...row, status: "running", startedAt: e.at };
    }
    if (e.kind === RESUMED) {
      return { ...row, resumes: row.resumes + 1 };
    }
    if (e.kind === "model.call.requested") {
      return { ...row, modelCalls: row.modelCalls + 1 };
    }
    if (e.kind === "model.call.failed") {
      return { ...row, modelFailures: row.modelFailures + 1 };
    }
    if (e.kind === "effects.effect.intended") {
      return { ...row, effects: row.effects + 1 };
    }
    return {
      ...row,
      status: "ended",
      endedAt: e.at,
      outcome: text(p.kind),
      cause: text(p.cause),
      reason: text(p.reason),
    };
  },
});
