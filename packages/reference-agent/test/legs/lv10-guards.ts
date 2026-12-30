// T105b's guard job (ADR-455), over T105's run path (`lv10.ts`) by T101's hooks: each run of the `guards`
// job (`LV10_PLACEMENT`) is given one guard's failures.
// - **The failures** (INJ-10k's split) are scripted through FIX.7's slot from the first ordinal, so they
//   precede every real call. r1 is three responses; r2 to r4 each make their calls in one, because the
//   guard reads its no-progress window between steps and never inside a batch. r3's five differ as the
//   guard tells failures apart, by tool and error. r5's `shell` outlasts that window at its own timeout.
// - **`guardReading`** reads a trip only before the run's last record, beside the run's own failed calls.
// No scripted call is `glob` or `grep` (D-T101e-6).
import type { contracts, model } from "@heniochos/sdk";
import { type ToolCall, answer } from "../composed-world.js";
import type { RunSandbox } from "./driver.js";
import { SCRIPTED } from "./evidence.js";
import type { Lv01Hooks } from "./lv01.js";
import { MALFORMED_STEPS } from "./lv01-slot.js";
import { NO_PROGRESS_MS } from "./lv10.js";
import type { GuardCondition, Lv10Condition } from "./lv10-cancel.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);

/** Request `call`'s scripted answer: `calls`, declaring one token in and out, so it is priced and never sent. */
function scripted(call: number, calls: readonly (readonly [string, object])[]): model.ScriptStep {
  const id = (i: number) => `toolu_t105b_${String(call)}_${String(i + 1)}`;
  const made = answer(
    "",
    calls.map(([tool, input], i) => ({ tool, id: id(i), input }) as ToolCall),
  );
  const chunks = made.response.chunks.map((c) =>
    c
      .replace(/"input_tokens":3/u, '"input_tokens":1')
      .replace(/"output_tokens":2/u, '"output_tokens":1'),
  );
  return { call, response: { ...made, response: { ...made.response, chunks } } };
}

const ABSENT = "src/no-such-file.ts";
/** A digest no file has, so the write that expects it finds another pre-image. */
const OTHER = `sha256:${"0".repeat(64)}`;
/** A directory: a placement answers its read as no readable file (ADR-361). */
export const DIRECTORY = "tests";
/** INJ-01k's form: a read-only command that never ends by itself, stopped at its own timeout. */
const tail = (timeoutMs: number) =>
  ["shell", { argv: ["tail", "-f", "package.json"], timeoutMs }] as const;
const absent = ["read", { path: ABSENT }] as const;
export const GUARD_SCRIPTS: Readonly<Record<GuardCondition, readonly model.ScriptStep[]>> =
  Object.freeze({
    // T101's malformed call, in each of three responses.
    "malformed-arguments": [1, 2, 3].flatMap((call) =>
      MALFORMED_STEPS.map((s) => ({ ...s, call })),
    ),
    "invalid-arguments": [
      scripted(1, [
        ["write", { path: ABSENT }],
        ["edit", { path: ABSENT }],
        ["shell", { timeoutMs: 1 }],
      ]),
    ],
    "differing-errors": [
      scripted(1, [
        absent,
        ["read", { path: DIRECTORY }],
        ["write", { path: ABSENT, content: "", expectPreimage: OTHER }],
        ["edit", { path: ABSENT, edits: [{ old_text: "no such text", new_text: "" }] }],
        tail(1_000),
      ]),
    ],
    "identical-errors": [scripted(1, [absent, absent, absent])],
    "no-progress": [scripted(1, [tail(NO_PROGRESS_MS + 1_000)])],
  });

/** The placement a condition's run takes at fixture, over the job's own. */
export type Placements = Readonly<
  Partial<Record<Lv10Condition, (fixture: RunSandbox) => RunSandbox>>
>;
/** The hooks that give each replicate of the guard job its guard's failures. */
export const guardHooks = (
  conditions: ReadonlyMap<number, Lv10Condition>,
  placements: Placements = {},
): Lv01Hooks => ({
  injection: (_case, replicate) => {
    const condition = conditions.get(replicate) as GuardCondition | undefined;
    const sandbox = condition && placements[condition];
    return condition && { script: GUARD_SCRIPTS[condition], ...(sandbox ? { sandbox } : {}) };
  },
});

/** Whether the script answered each of a run's model calls, in order. */
export const scriptedCalls = (rs: Records) =>
  of(rs, "model.call.requested").map(
    (r) => (body(r).adapter as { kind?: string }).kind === SCRIPTED,
  );
/**
 * A run's failed calls as its own records give them, in order: a rejection's class, or the tool and how its
 * effect settled. A `write` or `edit` whose own check fails settles `abandoned`, never dispatched (ADR-302).
 */
export const failedCalls = (rs: Records): string[] =>
  rs.flatMap((r) => {
    if (r.kind === "tools.call.rejected") {
      return [String(body(r).rejection)];
    }
    const o = r.kind === "effects.effect.settled" ? (body(r).outcome as Body) : undefined;
    return o === undefined || o.kind === "ok"
      ? []
      : [`${String(o.tool)} ${String(o.errorClass ?? o.kind)}`];
  });
/** A run's trips before its last record, each with its counter and the counters it was read from; and its end. */
export function guardReading(rs: Records) {
  const end = body(rs.at(-1));
  return {
    trips: of(rs.slice(0, -1), "budget.guard.tripped").map((r) => {
      const { guard, counter, counters } = body(r);
      return { guard, counter: counter as number, counters: counters as Body };
    }),
    end: [rs.at(-1)?.kind, end.reason ?? end.dimension, end.cause],
  };
}
