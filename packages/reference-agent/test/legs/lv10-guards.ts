// T105b's guard job and its riders on `step` and `cost` (ADR-455), over T105's run path (`lv10.ts`) by
// T101's hooks: each run `LV10_PLACEMENT` names is given one guard's failures, or one rider's condition.
// - **The failures** (INJ-10k's split) are scripted through FIX.7's slot from the first ordinal, so they
//   precede every real call. r1 is three responses; r2 to r4 each make their calls in one, so a loaded host
//   spends less of the no-progress window, which the guard reads at every step and every tool call. r3's
//   five differ as the guard tells failures apart, by tool and error. r5's `shell` outlasts that window at
//   its own timeout.
// - **`guardReading`** reads a trip only before the run's last record, beside the run's own failed calls.
// - **The riders.** INJ-10l scripts a `shell` asking past its tool's declared maximum. INJ-10n arms the
//   script at the ordinal after the step ceiling. INJ-10m lowers one run's compaction trigger by an overlay
//   and binds a summariser, which no shipped plan does (ADR-310): on `step` its call is one step before the
//   ceiling, and on `cost` its own output cap passes the ceiling, so the guard refuses it.
// No scripted call is `glob` or `grep` (D-T101e-6).
import {
  type contracts,
  deployment,
  type model,
  referenceCodingDefinition,
  tools,
} from "@heniochos/sdk";
import { type ToolCall, answer } from "../composed-world.js";
import type { RunSandbox } from "./driver.js";
import { SCRIPTED } from "./evidence.js";
import { CASE_SET } from "./cases/case-set.js";
import type { Lv01Deps, Lv01Hooks, Lv01Request } from "./lv01.js";
import { MALFORMED_STEPS } from "./lv01-slot.js";
import { LV10_CEILINGS, NO_PROGRESS_MS } from "./lv10.js";
import type { GuardCondition, Lv10Condition, RiderCondition } from "./lv10-cancel.js";
import { evalRoot } from "./manifest.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);

/**
 * Request `call`'s scripted answer: `calls`, or a final answer with none. It declares one token in and one
 * out, so it is priced and never sent.
 */
export function scripted(
  call: number,
  calls: readonly (readonly [string, object])[] = [],
): model.ScriptStep {
  const id = (i: number) => `toolu_t105b_${String(call)}_${String(i + 1)}`;
  const made = answer(
    calls.length === 0 ? "Done" : "",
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

/** What INJ-10l's `shell` asks for, past the tool's declared maximum. */
export const PAST_MAXIMUM_MS = tools.SHELL_TIMEOUT_MS.max + 60_000;
const HARNESS = Object.keys(
  CASE_SET.cases.find((c) => c.id === "ts-07-large-output")?.tests.files ?? {},
);
export const RIDER_SCRIPTS: Readonly<Partial<Record<Lv10Condition, readonly model.ScriptStep[]>>> =
  Object.freeze({
    "INJ-10l": [scripted(1, [["shell", { argv: ["ls"], timeoutMs: PAST_MAXIMUM_MS }]])],
    // The step before the summary is scripted, so the span it covers is the same in every run.
    "INJ-10m": [scripted(1, [["read", { path: HARNESS[0] }]])],
    "INJ-10n": [scripted(LV10_CEILINGS.steps + 1)],
  });

/**
 * INJ-10m's two compactions. `past` is the request size that triggers one and that it must reach, in the
 * counter's units, less the eval root the prompt names once: it lies between the request before the run's
 * first coverable step and the same request compacted. The refused one's output cap alone passes the cost
 * ceiling at the job's tariff, and a main call's does not.
 */
const COMPACTIONS: Readonly<
  Partial<Record<RiderCondition, { readonly past: number; readonly summaryMaxTokens: number }>>
> = Object.freeze({
  "INJ-10m": { past: 5_389, summaryMaxTokens: 200 },
  "INJ-10m-refused": { past: 4_228, summaryMaxTokens: 128_000 },
});
/** The window and output reserve the trigger resolves against; by default, a fixture run's. */
export interface Sizes {
  readonly window: number;
  readonly output: number;
}
const FIXTURE_SIZES: Sizes = Object.freeze({ window: 200_000, output: 256 });
/** The request that gives `condition`'s run its low trigger and its summariser; none for a run without one. */
function compacting(
  deps: Lv01Deps,
  condition: Lv10Condition | undefined,
  { window, output }: Sizes,
): Lv01Request | undefined {
  const own = COMPACTIONS[condition as RiderCondition];
  if (!own) {
    return undefined;
  }
  const layout = deployment.defaultLayout(deps.world.host.facts());
  const { components } = referenceCodingDefinition({ model: deps.model }).plan;
  const compact = components.find((x) => x.name === "compact");
  if (!layout.ok || !compact) {
    throw new Error("INJ-10m needs an eval root and the definition's compact component");
  }
  const tokens = own.past + evalRoot(layout.value).length;
  const config = {
    ...compact.config,
    triggerFractionOfWindow: tokens / (window - output),
    targetFractionOfWindow: tokens / window,
    minSavingsTokens: 0,
    template: { headings: ["Task"] },
    summaryMaxTokens: own.summaryMaxTokens,
  };
  const plan = { description: "a low trigger", components: [{ ...compact, config }] };
  return {
    overlay: { name: "t105b-low-trigger", cell: "A1", plan } as Lv01Request["overlay"],
    summariser: { role: "summariser" },
  };
}

/** The placement a condition's run takes at fixture, over the job's own. */
export type Placements = Readonly<
  Partial<Record<Lv10Condition, (fixture: RunSandbox) => RunSandbox>>
>;
type Conditions = ReadonlyMap<number, Lv10Condition>;
const injecting =
  (
    scripts: Readonly<Partial<Record<Lv10Condition, readonly model.ScriptStep[]>>>,
    conditions: Conditions,
    placements: Placements,
  ): NonNullable<Lv01Hooks["injection"]> =>
  (_case, replicate) => {
    const condition = conditions.get(replicate);
    const [script, sandbox] = condition ? [scripts[condition], placements[condition]] : [];
    return { ...(script ? { script } : {}), ...(sandbox ? { sandbox } : {}) };
  };
/** The hooks that give each replicate of the guard job its guard's failures. */
export const guardHooks = (conditions: Conditions, placements: Placements = {}): Lv01Hooks => ({
  injection: injecting(GUARD_SCRIPTS, conditions, placements),
});
/** The hooks that give each replicate its rider, over the job's `deps`. */
export const riderHooks = (
  deps: Lv01Deps,
  conditions: Conditions,
  placements: Placements = {},
  sizes: Sizes = FIXTURE_SIZES,
): Lv01Hooks => ({
  injection: injecting(RIDER_SCRIPTS, conditions, placements),
  request: (_case, replicate) => compacting(deps, conditions.get(replicate), sizes),
});

/** Each of a run's model requests' purpose, in order. */
export const purposesOf = (rs: Records) =>
  of(rs, "model.call.requested").map((r) => body(r).purpose);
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

/** The timeout a run's record holds for each of its `tool` calls, as intake applied it. */
export const appliedTimeouts = (rs: Records, tool: string) =>
  of(rs, "effects.effect.intended")
    .filter((r) => (body(r).tool as { id?: string }).id === tool)
    .map((r) => body(r).timeoutMs);
/** A run's model calls as they were charged, in order: the purpose, the charge, and the steps counted by then. */
export const chargesOf = (rs: Records) =>
  of(rs, "budget.usage.consumed").map((r) => {
    const { purpose, charged, counters } = body(r);
    return { purpose, charged: charged as Body, steps: (counters as Body).steps };
  });
/** A run's applied compactions: each one's operations and model, and whether a summary was written. */
export const compactionsOf = (rs: Records) =>
  of(rs, "context.compaction.recorded")
    .filter((r) => body(r).outcome === "applied")
    .map((r) => ({
      ops: (body(r).applied as readonly { readonly op: string }[]).map((x) => x.op),
      model: body(r).model,
      summary: body(r).summary !== undefined,
    }));
