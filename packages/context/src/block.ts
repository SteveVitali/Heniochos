/**
 * The code-rendered state block (T76; ADR-253; K2-C §5.2 and §5.3, K2:903–931; REQ-KRN-536,
 * REQ-KRN-537, REQ-KRN-538, REQ-KRN-549). `createStatePort` is the real `StatePort` behind the
 * compaction chain: it folds the lineage into the task state (T75a's `foldTaskState`), renders a
 * `<task-state v="1" source="ledger" digest="…">` block of the state's lines in K2's class order,
 * never model-written, and keeps it within its token budget. Overflowing lines move to one listing
 * per class, which the chain binds as a `hist` handle in the same record, and a count line in the
 * block names it, so no line is dropped. S1's head and S3's pins never leave the block (K2:907,
 * :909). `checkStateInvariant` is INV-K2-1, run before the next main request.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type JsonObject,
  type Refusal,
  type Result,
  ok,
} from "@heniochos/contracts";
import { type KnobRegistration, readKnobs } from "@heniochos/contracts/compose";
import type { ContextCompactionRecordedBody, HandleId } from "@heniochos/contracts/harness";
import type { TerminalOutcome } from "@heniochos/contracts/run";
import type { Chunk, ChunkCounter } from "./assemble.js";
import { type StatePort, knob, missingSeam, registration } from "./compact.js";
import type { PrepareDeps } from "./edits.js";
import { nextHandle, printHandle } from "./handles.js";
import {
  STATE_CLASSES,
  type StateClass,
  type TaskState,
  foldTaskState,
  stateLines,
} from "./state.js";
import { foldLineage } from "./transcript.js";

const int = (min: number) => ({ type: "integer", minimum: min, maximum: Number.MAX_SAFE_INTEGER });
const budget = (name: string, value: number) =>
  knob(name, int(1), value, { fields: ["state", "replacement"], test: "state" });
/** The block's budgets, K2-C §5.2's overflow column (`default@1`, uncalibrated), each effect-tested. */
export const STATE_BLOCK_KNOBS: KnobRegistration = registration([
  budget("stateBlockBudgetTokens", 2_000),
  budget("taskBudgetTokens", 800),
  budget("principalBudgetTokens", 1_000),
  budget("maxPaths", 100),
  budget("maxListedHandles", 50),
]);
interface Budgets {
  readonly stateBlockBudgetTokens: number;
  readonly taskBudgetTokens: number;
  readonly principalBudgetTokens: number;
  readonly maxPaths: number;
  readonly maxListedHandles: number;
}
/** The name a count line gives each class. */
const NAMES: Readonly<Record<StateClass, string>> = {
  S1: "task",
  S2: "principal",
  S3: "pin",
  S4: "workspace",
  S5: "plan",
  S6: "verification",
  S7: "fact",
  S8: "handle",
  S9: "open-work",
};
/** The classes that move whole, in this order, while the block is over its budget. */
const MOVABLE: readonly StateClass[] = ["S8", "S4", "S7", "S9", "S2"];

/** One class's overflow: its handle and every line it moved, in the class's order. */
export interface StateOverflow {
  readonly class: StateClass;
  readonly handle: HandleId;
  readonly lines: readonly string[];
}
export interface StateBlock {
  readonly text: string;
  readonly overflow: readonly StateOverflow[];
}
export interface RenderOptions {
  readonly counter: ChunkCounter;
  /** The first `hist` ordinal the listings take, in class order. */
  readonly overflowFrom: number;
  readonly config?: JsonObject;
  readonly knobs?: KnobRegistration;
}

const encoder = new TextEncoder();
/** The longest head of `line` that fits `max` tokens with its ellipsis. */
function headOf(line: string, max: number, tokens: (t: string) => number): string {
  const chars = Array.from(line);
  let [lo, hi] = [0, chars.length];
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (tokens(`${chars.slice(0, mid).join("")}…`) <= max) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return `${chars.slice(0, lo).join("")}…`;
}
/** The block's line for a class whose `n` lines moved to the listing at `id`. */
const countLine = (c: StateClass, n: number, id: HandleId): string =>
  `… ${n} ${NAMES[c]} line${n === 1 ? "" : "s"} moved to ${printHandle(id)}; page it with read_handle`;
/** A class's lines within its own limit: what stays, and what moves. */
function capClass(
  c: StateClass,
  lines: readonly string[],
  k: Budgets,
  tokens: (t: string) => number,
): { readonly kept: readonly string[]; readonly moved: readonly string[] } {
  const [first] = lines;
  if (c === "S1" && first !== undefined && tokens(first) > k.taskBudgetTokens) {
    return { kept: [headOf(first, k.taskBudgetTokens, tokens)], moved: lines };
  }
  if (c === "S2") {
    // Newest first: the newest inputs that fit stay, and the older ones move.
    let used = 0;
    const n = lines.findIndex((l) => (used += tokens(l)) > k.principalBudgetTokens);
    return n < 0 ? { kept: lines, moved: [] } : { kept: lines.slice(0, n), moved: lines.slice(n) };
  }
  const max = c === "S4" ? k.maxPaths : c === "S8" ? k.maxListedHandles : lines.length;
  // In ordinal order: the newest `max` stay, and the earlier ones move.
  const cut = Math.max(0, lines.length - max);
  return { kept: lines.slice(cut), moved: lines.slice(0, cut) };
}

/**
 * The block for `state`, whose items' lines are `lines` (`stateLines`): each class's lines in K2's
 * order, a class over its own limit (S1's `taskBudgetTokens`, S2's `principalBudgetTokens`, S4's
 * `maxPaths`, S8's `maxListedHandles`) keeping its head or its newest lines, then whole classes moved
 * (S8, S4, S7, S9, S2) while the block is over `stateBlockBudgetTokens`. Each class that moved lines
 * ends with one count line naming its listing's handle.
 */
export function renderStateBlock(
  state: TaskState,
  lines: readonly string[],
  options: RenderOptions,
): StateBlock {
  const k = readKnobs(
    options.knobs ?? STATE_BLOCK_KNOBS,
    options.config ?? {},
  ) as unknown as Budgets;
  const tokens = (t: string) => options.counter.count(encoder.encode(t));
  const of = (c: StateClass) => lines.filter((_, i) => state.items[i]?.class === c);
  const classes = STATE_CLASSES.map((c) => ({ c, all: of(c), ...capClass(c, of(c), k, tokens) }));
  const handles = () => {
    const moving = classes.filter((x) => x.moved.length > 0);
    return new Map(
      moving.map((x, i) => [x.c, { kind: "hist", ordinal: options.overflowFrom + i } as HandleId]),
    );
  };
  const render = () => {
    const ids = handles();
    const body = classes.flatMap(({ c, kept, moved }) => {
      const id = ids.get(c);
      return id ? [...kept, countLine(c, moved.length, id)] : kept;
    });
    return [
      `<task-state v="1" source="ledger" digest="${state.digest}">`,
      ...body,
      "</task-state>",
    ].join("\n");
  };
  for (const c of MOVABLE) {
    if (tokens(render()) <= k.stateBlockBudgetTokens) {
      break;
    }
    const at = classes.findIndex((x) => x.c === c);
    const x = classes[at];
    if (x && x.all.length > 0) {
      classes[at] = { ...x, kept: [], moved: x.all };
    }
  }
  const ids = handles();
  return {
    text: render(),
    overflow: classes.flatMap(({ c, moved }) => {
      const handle = ids.get(c);
      return handle ? [{ class: c, handle, lines: moved }] : [];
    }),
  };
}

export interface StatePortDeps extends Pick<PrepareDeps, "content"> {
  readonly counter: ChunkCounter;
}
/**
 * The real state port (REQ-KRN-535 to REQ-KRN-538): it folds the lineage it is given, records the
 * digest and the line count, and gives the block and its overflow listings, each under the handle
 * the chain binds after the span's (`overflowFrom`, else the lineage's next `hist` ordinal plus one).
 * `config` holds `STATE_BLOCK_KNOBS`. Refused at construction without the content read or the counter.
 */
export function createStatePort(
  config: JsonObject,
  deps: StatePortDeps,
  knobs: KnobRegistration = STATE_BLOCK_KNOBS,
): Result<StatePort, Refusal> {
  const seams = missingSeam(deps, ["content", "counter"]);
  if (!seams.ok) {
    return seams;
  }
  const port: StatePort = {
    async record(input, options: CallOptions = {}) {
      const state = foldTaskState(input.lineage);
      const lines = await stateLines(state, deps, options);
      if (!lines.ok) {
        return lines;
      }
      const from =
        input.overflowFrom ?? nextHandle(foldLineage(input.lineage).handles, "hist").ordinal + 1;
      const block = renderStateBlock(state, lines.value, {
        counter: deps.counter,
        overflowFrom: from,
        config,
        knobs,
      });
      return ok({
        manifestDigest: state.digest,
        lines: state.items.length,
        overflow: block.overflow.map((o) => o.handle),
        block: block.text,
        listings: block.overflow.map((o) => ({ handle: o.handle, text: o.lines.join("\n") })),
      });
    },
  };
  return ok(Object.freeze(port));
}

type Body = ContextCompactionRecordedBody;
/** INV-K2-1's terminal outcome: the harness component `context` violated it (K1 §5.6). */
export const STATE_INVARIANT_VIOLATED: Extract<TerminalOutcome, { readonly kind: "failed" }> =
  Object.freeze({
    kind: "failed",
    reason: "invariant_violated",
    cause: "subject",
    invariant: "INV-K2-1",
  });
/**
 * INV-K2-1 (K2:927–930; REQ-KRN-537), before the next main request is dispatched: the last applied
 * compaction of `lineage` records the digest recomputed from the lineage before it, and `request`'s
 * history tier holds its state block's chunk. Null when it holds (or nothing applied yet), else the
 * run's end, `failed/invariant_violated`. A research run with `stateCarrier: 'off'` checks the digest
 * alone.
 */
export function checkStateInvariant(
  lineage: readonly EventEnvelope[],
  request: { readonly chunks: readonly Chunk[] },
  options: { readonly stateCarrier?: "immediate" | "off" } = {},
): typeof STATE_INVARIANT_VIOLATED | null {
  const at = lineage.findLast(
    (e) => e.kind === "context.compaction.recorded" && (e.payload as Body).outcome === "applied",
  );
  if (!at) {
    return null;
  }
  const body = at.payload as Body;
  const recomputed = foldTaskState(lineage.filter((e) => e.seq < at.seq)).digest;
  const block = body.replacement.find((r) => r.kind === "state");
  const isCarried =
    options.stateCarrier === "off" ||
    (block !== undefined &&
      request.chunks.some(
        (c) => c.segment.tier === "history" && c.segment.chunk === block.ref.digest,
      ));
  return body.state?.manifestDigest === recomputed && isCarried ? null : STATE_INVARIANT_VIOLATED;
}
