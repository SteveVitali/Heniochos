// The crash matrix and its oracle (SD-077; ADR-248; R3 §6.3 and docs/design/R3_artifacts/crash-matrix.csv;
// REQ-RUN-343, REQ-POS-821). Eleven lifecycle boundaries × R3's nine class variants make 99 cells. Six
// are n/a by R3's rule, and B3h's seven need a durable remote handle (`accept`, C1), so 86 cells are
// executable at C0. Each cell's expectation is R3's row: the action T39's (class × state) table gives
// the state recovery finds, the final state, the attempt count and what the world shows. Where a
// landed decision reads a row differently, the cell names it in `DEVIATIONS`, with its ADR. The
// oracle checks one run's observations against those expectations, and every effect's records
// against the invariants a storm must keep: one intent, at most one settle and one resolve, dense
// attempts in order, and nothing out of position. Synthetic values only.
import type { EffectClass, EffectIntendedBody } from "@heniochos/contracts/run";
import { recoveryAction } from "@heniochos/effects";
import { CLASS_BOUNDS, type OracleCheck } from "@heniochos/testkit";
import { VARIANTS, VARIANT_NAMES, type Variant } from "../fixtures/recovery.fixture.js";
import type { Seen } from "./world.js";

export const BOUNDARIES = [
  "B0",
  "B1a",
  "B1b",
  "B2",
  "B3",
  "B3h",
  "B4",
  "B5",
  "B6",
  "B7",
  "B8",
] as const;
export type Boundary = (typeof BOUNDARIES)[number];
export { VARIANT_NAMES, type Variant };
const NA_BY_RULE: Readonly<Record<string, string>> = {
  "B3h P": "a pure computation has no remote handle",
  "B3h Ip": "a sandboxed edit has no remote handle",
  "B6 X": "surface takes no recovery action to cut off",
  "B7 X": "surface takes no recovery action to cut off",
  "B8 P": "pure never settles unknown",
  "B8 O": "observe never settles unknown",
};
export type Cell =
  | { readonly boundary: Boundary; readonly variant: Variant; readonly executable: true }
  | {
      readonly boundary: Boundary;
      readonly variant: Variant;
      readonly executable: false;
      readonly reason: string;
    };
/** Every boundary × variant cell, the n/a ones with R3's reason and B3h's with its tier. */
export const CELLS: readonly Cell[] = BOUNDARIES.flatMap((boundary) =>
  VARIANT_NAMES.map((variant): Cell => {
    const na = NA_BY_RULE[`${boundary} ${variant}`];
    if (na) {
      return { boundary, variant, executable: false, reason: `n/a: ${na}` };
    }
    return boundary === "B3h"
      ? {
          boundary,
          variant,
          executable: false,
          reason: "C1: a durable remote handle needs `accept` (REQ-RUN-306, REQ-RUN-357)",
        }
      : { boundary, variant, executable: true };
  }),
);
export const executable = (b: Boundary): readonly Variant[] =>
  CELLS.filter((c) => c.boundary === b && c.executable).map((c) => c.variant);

/** What a cell ends as after its recovery. `action` is the report row's (`normal`: no effect existed at the crash). */
export interface Expected {
  readonly action: string;
  readonly state: string;
  readonly outcome?: string;
  readonly reason?: string;
  readonly resolution?: string;
  readonly attempts: number;
  readonly applied: number;
  readonly compensated: boolean;
}
/**
 * The cells a landed decision reads differently from R3's CSV, each with the reading the matrix
 * holds and its ADR. R3's own outcome for each is recorded in ADR-248 for the spec reconciliation.
 */
export const DEVIATIONS: Readonly<
  Record<string, { readonly adr: string; readonly holds: string }>
> = {
  "B1b Ip": {
    adr: "ADR-160",
    holds:
      "a new attempt takes the first marker's precondition; with no marker, recovery leaves it permitted (`precondition_required`)",
  },
  "B7 C": {
    adr: "ADR-159, ADR-160",
    holds:
      "each recovery's compensation is a new helper effect with its own durable count, so the fourth recovery compensates",
  },
  "B7 Cp": {
    adr: "ADR-159, ADR-160",
    holds: "each recovery's probe is a new helper effect, so the fourth recovery's probe decides",
  },
  "B7 Xp": {
    adr: "ADR-159, ADR-160",
    holds: "each recovery's probe is a new helper effect, so the fourth recovery's probe decides",
  },
};
const applies = (v: Variant) => v !== "P" && v !== "O";
const ok = (action: string, attempts: number, applied: number): Expected => ({
  action,
  state: "settled",
  outcome: "ok",
  attempts,
  applied,
  compensated: false,
});
const redo = (v: Variant) => (v === "P" ? "recompute" : "reexecute");

/** One executable cell's expectation (R3 §6.3, with `DEVIATIONS`). B6 and B7 are seeded at B4; B8 at B4 with the caller's `unknown` settle. */
export function expected(b: Boundary, v: Variant): Expected {
  const once = applies(v) ? 1 : 0;
  const compensated = (attempts: number, applied: number): Expected => ({
    action: "compensate",
    state: "resolved",
    outcome: "unknown",
    resolution: "compensated",
    attempts,
    applied,
    compensated: applied > 0,
  });
  switch (b) {
    case "B0":
      return ok("normal", 1, once);
    case "B1a":
      return {
        action: "leave_pending",
        state: "pending_approval",
        attempts: 0,
        applied: 0,
        compensated: false,
      };
    case "B1b":
      return v === "Ip"
        ? {
            action: "dispatch",
            state: "permitted",
            reason: "precondition_required",
            attempts: 0,
            applied: 0,
            compensated: false,
          }
        : ok("dispatch", 1, once);
    case "B2":
    case "B3":
    case "B4": {
      const world = b === "B4" ? once : 0;
      if (v === "C") {
        return compensated(1, world);
      }
      if (v === "X") {
        return {
          action: "surface",
          state: "settled_unknown",
          outcome: "unknown",
          attempts: 1,
          applied: world,
          compensated: false,
        };
      }
      if (v === "Cp" || v === "Xp") {
        return world ? ok("probe", 1, 1) : ok("probe", 2, 1);
      }
      return ok(redo(v), 2, b === "B4" && v === "In" ? 2 : once);
    }
    case "B5":
      return ok("none", 1, once);
    case "B6":
    case "B7":
      if (v === "C") {
        return compensated(1, 1);
      }
      if (v === "Cp" || v === "Xp") {
        return ok("probe", 1, 1);
      }
      return b === "B6"
        ? ok(redo(v), 3, v === "In" ? 2 : once)
        : {
            action: redo(v),
            state: "settled",
            outcome: "tool_error",
            reason: "crash_loop",
            attempts: 3,
            applied: once,
            compensated: false,
          };
    case "B8": {
      const resolved = (
        action: string,
        resolution: string,
        attempts: number,
        applied: number,
      ): Expected => ({
        action,
        state: "resolved",
        outcome: "unknown",
        resolution,
        attempts,
        applied,
        compensated: resolution === "compensated",
      });
      if (v === "X") {
        return {
          action: "none",
          state: "settled_unknown",
          outcome: "unknown",
          attempts: 1,
          applied: 1,
          compensated: false,
        };
      }
      if (v === "C") {
        return resolved("compensate", "compensated", 1, 1);
      }
      return v === "Cp" || v === "Xp"
        ? resolved("probe", "applied", 1, 1)
        : resolved("reexecute", "applied", 2, v === "In" ? 2 : 1);
    }
    default:
      throw new Error(`no executable cell at ${b}`);
  }
}

/** The ledger's records of one effect, in position order, as the oracle reads them. */
export interface EffectRecords {
  readonly effect: number;
  readonly intent?: EffectIntendedBody;
  /** `[kind, position]` for each of the effect's own records. */
  readonly records: readonly (readonly [string, number])[];
  readonly attempts: readonly number[];
  readonly settled?: { readonly kind: string; readonly reason?: string };
  readonly resolution?: string;
  /** The fold's state of the effect. */
  readonly state: string;
}
/** One cell's observation after its recovery: the report row, the fold's state, the records and the world. */
export interface CellObservation {
  readonly name: string;
  readonly boundary: Boundary;
  readonly variant: Variant;
  readonly row?: { readonly found: string; readonly action: string; readonly reason?: string };
  readonly state: string;
  readonly records: EffectRecords;
  /** What the world saw, including the view states its consumers acted on (only ever after the settle). */
  readonly world: Seen;
}

const SETTLED_STATES = ["settled", "settled_unknown", "resolved", "unresolved", "abandoned"];
const check = (name: string, holds: boolean): OracleCheck => ({ name, holds });

/** The oracle over one cell: the row's action is the table's, and the outcome, attempts and world are the cell's. */
export function checkCell(o: CellObservation): readonly OracleCheck[] {
  const e = expected(o.boundary, o.variant);
  const plan = o.records.intent?.delivery.recovery;
  const cls = VARIANTS[o.variant].class as EffectClass;
  const n = (what: string) => `${o.name} ${what}`;
  const applied = o.world.applied;
  const removed = o.world.compensated > 0 ? applied : 0;
  return [
    check(n("action"), (o.row?.action ?? "normal") === e.action),
    check(
      n("action is the table's"),
      o.row === undefined ||
        plan === undefined ||
        recoveryAction(o.row.found as never, cls, plan) === o.row.action,
    ),
    check(n("state"), o.state === e.state),
    check(n("outcome"), o.records.settled?.kind === e.outcome),
    check(
      n("outcome reason"),
      e.reason === undefined || (o.records.settled?.reason ?? o.row?.reason) === e.reason,
    ),
    check(n("resolution"), o.records.resolution === e.resolution),
    check(n("attempts"), new Set(o.records.attempts).size === e.attempts),
    check(n("world applications"), applied === e.applied),
    check(n("world compensation"), removed > 0 === e.compensated),
    check(n("observe reads"), o.variant !== "O" || e.outcome !== "ok" || o.world.reads > 0),
    check(
      n("one key across attempts"),
      o.world.keys.every((k) => k === o.records.intent?.delivery.key),
    ),
    check(
      n("class bound"),
      CLASS_BOUNDS[cls]({
        applied,
        compensated: removed,
        outcomes: o.variant === "In" ? Math.min(applied, 1) : applied,
      }),
    ),
    check(
      n("shown only once settled"),
      o.world.shown.every((s) => SETTLED_STATES.includes(s)),
    ),
  ];
}

/** The storm's invariants over every effect of a run, helpers included: no duplicate and no reordered record. */
export function checkRecords(run: string, all: readonly EffectRecords[]): readonly OracleCheck[] {
  const out: OracleCheck[] = [];
  const intents = all.map(
    (r) => r.records.find(([k]) => k === "effects.effect.intended")?.[1] ?? -1,
  );
  out.push(
    check(
      `${run} intents in ordinal order`,
      intents.every((p, i) => p > (intents[i - 1] ?? 0)),
    ),
  );
  for (const r of all) {
    const n = (what: string) => `${run} effect ${r.effect} ${what}`;
    const count = (k: string) =>
      r.records.filter(([kind]) => kind === `effects.effect.${k}`).length;
    const pos = (k: string) =>
      r.records.filter(([kind]) => kind === `effects.effect.${k}`).map(([, p]) => p);
    const [intent] = pos("intended");
    const last = (k: string) => Math.max(-1, ...pos(k));
    out.push(
      check(n("one intent"), count("intended") === 1),
      check(n("at most one settle"), count("settled") <= 1),
      check(n("at most one resolve"), count("resolved") <= 1),
      check(
        n("attempts dense and in order"),
        r.attempts.every((a, i) => a === i + 1),
      ),
      // A marker after the settle is only a settled `unknown`'s re-execution (B8), which the resolve closes.
      check(
        n("intent, markers, settle, resolve in order"),
        pos("dispatched").every((p) => p > (intent ?? Infinity)) &&
          (count("settled") === 0 || (pos("settled")[0] ?? -1) > (pos("dispatched")[0] ?? -1)) &&
          (r.settled?.kind === "unknown" ||
            last("dispatched") < last("settled") ||
            count("settled") === 0) &&
          (count("resolved") === 0 ||
            (pos("resolved")[0] ?? -1) > Math.max(last("settled"), last("dispatched"))),
      ),
    );
  }
  return out;
}

const ending = (e: Expected): string => {
  if (e.state === "pending_approval" || e.state === "permitted") {
    return e.state.replace("_", " ");
  }
  const outcome = e.reason === "crash_loop" ? "tool_error{crash_loop}" : (e.outcome ?? e.state);
  return e.resolution ? `${outcome}, ${e.resolution}` : outcome;
};
/** The docs page's view of the matrix: one row per boundary, each executable cell's action, ending and attempts; † marks a deviation. */
export function matrixTable(): string {
  const head = `| | ${VARIANT_NAMES.join(" | ")} |\n|---|${VARIANT_NAMES.map(() => "---|").join("")}`;
  const rows = BOUNDARIES.map((b) => {
    const cells = CELLS.filter((c) => c.boundary === b).map((c) => {
      if (!c.executable) {
        return c.reason.startsWith("C1") ? "C1" : "n/a";
      }
      const e = expected(b, c.variant);
      const mark = DEVIATIONS[`${b} ${c.variant}`] ? " †" : "";
      return `${e.action} → ${ending(e)} ×${e.attempts}${mark}`;
    });
    return `| **${b}** | ${cells.join(" | ")} |`;
  });
  return [head, ...rows].join("\n");
}
