/**
 * The definition's assumption debt (SD-165; REQ-DX-305; U2 §3.2's debt table, U2:174–181). Every value
 * the definition binds is a useful bound, not a calibrated optimum, so each one is covered by exactly
 * one record with U2:181's fields: the assumption, `because: design-hypothesis`, its sources, the
 * model and capability predicate it holds under, the digest of the values it covers, `onModelChange`,
 * a re-check interval of at most 90 days, and its calibration obligation (owner, readout and the
 * observation it waits on). Publishing a hypothesis does not satisfy its observation obligation.
 */
import type { Digest, JsonValue } from "@heniochos/contracts";
import { CODING_VALUES, digestOf, freeze } from "./values.js";

/** A calibration obligation: who re-checks the values, by which readout, against which observation, and when. */
export interface CalibrationObligation {
  readonly owner: string;
  readonly readout: string;
  /** The observation obligation it waits on, when one is registered. */
  readonly observation?: string;
  readonly revisit: string;
}
/** One debt record (U2:181). */
export interface DebtRecord {
  readonly id: "AD-U2-01" | "AD-U2-02" | "AD-U2-03";
  readonly assumption: string;
  readonly because: "design-hypothesis";
  readonly sources: readonly string[];
  /** The models and the capability facts the record holds under. */
  readonly predicate: { readonly models: "any"; readonly capabilities: readonly string[] };
  /** The values it covers, by path into `CODING_VALUES`, and their digest: a changed value is a changed digest. */
  readonly values: readonly string[];
  readonly profile: { readonly id: string; readonly digest: Digest };
  readonly onModelChange: true;
  readonly recheckDays: 90;
  readonly obligation: CalibrationObligation;
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
/** The leaf paths under `prefix` of `v`; an array is one value. */
export function valuePaths(v: unknown, prefix: string): string[] {
  return isRecord(v)
    ? Object.entries(v).flatMap(([k, x]) => valuePaths(x, `${prefix}.${k}`))
    : [prefix];
}
/** The value at `path` in `CODING_VALUES`. */
export const valueAt = (path: string): JsonValue =>
  path
    .split(".")
    .reduce<unknown>((o, k) => (isRecord(o) ? o[k] : undefined), CODING_VALUES) as JsonValue;
const of = (paths: readonly string[]) =>
  digestOf(Object.fromEntries(paths.map((p) => [p, valueAt(p)])));

const QUEUE = "envelope.steering.maxQueued";
const REPAIR = [...valuePaths(CODING_VALUES.repair, "repair"), QUEUE];
const ENVELOPE = valuePaths(CODING_VALUES.envelope, "envelope").filter((p) => p !== QUEUE);
const COMPACTION = valuePaths(CODING_VALUES.compaction, "compaction");
const BASE = { because: "design-hypothesis", onModelChange: true, recheckDays: 90 } as const;

/** U2's AD-U2-01 to AD-U2-03 over the definition's values (AD-U2-04 is the C1 child-enabled profile's). */
export const CODING_DEBT: readonly DebtRecord[] = freeze([
  {
    ...BASE,
    id: "AD-U2-01",
    assumption:
      "All adopted K1 ceilings, guards and timeouts are useful bounds, not calibrated optima; the upstream proposal is kept to avoid unsupported tuning",
    sources: ["U2:160–167", "U2:176", "K1 §5.11"],
    predicate: { models: "any", capabilities: [] },
    values: ENVELOPE,
    profile: { id: CODING_VALUES.envelope.profile, digest: of(ENVELOPE) },
    obligation: {
      owner: "L7 with X4, preserving E2's accepted design and history",
      readout:
        "the distribution of each consumed dimension and the knob-effect cases on the coding trials",
      observation: "OBS-K1-004",
      revisit: "on a model or profile change, and before the default profile freezes",
    },
  },
  {
    ...BASE,
    id: "AD-U2-02",
    assumption:
      "K2's compaction values preserve useful history; the 4096 state-block tokens and the 1024 minimum saving are U2's provisional values, not measurements",
    sources: ["U2:168–169", "U2:177", "K2 §4.4", "K2 §4.6"],
    predicate: { models: "any", capabilities: ["context-window"] },
    values: COMPACTION,
    profile: { id: "reference-coding/compaction", digest: of(COMPACTION) },
    obligation: {
      owner: "L7 with X4",
      readout:
        "an L7 fixture for every knob and a forced overflow, then X4's live compaction comparison before any public performance claim",
      revisit: "a model, window or template change invalidates the evidence",
    },
  },
  {
    ...BASE,
    id: "AD-U2-03",
    assumption:
      "Two repair rounds after the first test and a 16-input steering queue bound useful interactive work",
    sources: ["U2:154", "U2:165", "U2:178"],
    predicate: { models: "any", capabilities: [] },
    values: REPAIR,
    profile: { id: "reference-coding/repair", digest: of(REPAIR) },
    obligation: {
      owner: "L7 with X4",
      readout:
        "L7 effect tests plus X4 coding trials; the three verification attempts are charged as validation",
      revisit: "before the public default freezes",
    },
  },
]);
