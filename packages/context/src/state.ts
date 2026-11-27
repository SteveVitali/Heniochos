/**
 * The task-state fold (T75a; SD-143; ADR-252; K2-C §5.2, K2:903–919; REQ-KRN-535): a pure,
 * deterministic fold of a run's lineage into K2's classes S1 to S9, each read from its own fact kinds,
 * never from model text and never from `ContextState` alone. An item carries its line's structural
 * text and, where K2's line is verbatim content, that content by reference, never a copy of its bytes.
 * A class or sub-item whose fact kind C0 does not state or record is listed as unfilled, with its
 * reason, and stays empty (K2:918). The digest is over the canonical items (T3), so it is recomputed
 * from the lineage alone (INV-K2-1, `checkStateInvariant`). `TASK_STATE_PORT` is the fold alone,
 * with no block; the code-rendered block, its token budget and its overflow are `createStatePort`'s
 * (T76, block.ts), which the composition binds.
 */
import {
  type CallOptions,
  type Digest,
  type EventEnvelope,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import { type ArtifactRef, projectEvent } from "@heniochos/contracts/run";
import type { StatePort } from "./compact.js";
import { type PrepareDeps, placeholderText } from "./edits.js";
import { EMPTY_TABLE, HANDLE_TABLE, type HandleTable, printHandle } from "./handles.js";
import { refuse } from "./kinds.js";

/** K2's state classes: task, principal, pins, workspace, plan, verification, facts, handles, open work. */
export const STATE_CLASSES = Object.freeze([
  "S1",
  "S2",
  "S3",
  "S4",
  "S5",
  "S6",
  "S7",
  "S8",
  "S9",
] as const);
export type StateClass = (typeof STATE_CLASSES)[number];
/** One item: its line's structural text, through the separator when a verbatim tail follows, and that tail by reference. */
export interface StateItem {
  readonly class: StateClass;
  readonly text: string;
  readonly content?: ArtifactRef;
}
/** A class or sub-item C0 cannot fill from a recorded fact, and why (K2:918): it stays empty, never inferred. */
export interface UnfilledState {
  readonly class: StateClass;
  readonly reason: string;
}
/** The folded task state: its items in canonical line order, what C0 leaves unfilled, and the digest over both. */
export interface TaskState {
  readonly items: readonly StateItem[];
  readonly unfilled: readonly UnfilledState[];
  readonly digest: Digest;
}
/** The digest's domain: a change to the items' form or order is a new version. */
export const TASK_STATE_FORMAT = "heniochos/context/task-state@1";
/** What C0 records no fact for (ADR-252; D-T75a-2); S6 reads `verify.requirement.verdict` since T87a (D-T75a-1). */
const UNFILLED: readonly UnfilledState[] = Object.freeze([
  {
    class: "S4",
    reason: "paths and exit codes: `effects.effect.settled` records neither at C0 (D-T75a-2)",
  },
  { class: "S5", reason: "no C0 tool records todo state; `kernel.plan.item_*` is C1" },
  { class: "S7", reason: "the host snapshot is an assembler input, not a recorded fact" },
]);

type Body = Record<string, unknown>;
const isObject = (v: unknown): v is Body =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isRef = (v: unknown): v is ArtifactRef =>
  isObject(v) && typeof v.digest === "string" && Number.isSafeInteger(v.byteLength);
const ordinalOf = (effect: string): number => Number(effect.slice(1));
const byOrdinal = (a: string, b: string): number => ordinalOf(a) - ordinalOf(b);

/** The lineage's effect and approval facts: S4 and S9 read them. */
function effectsOf(lineage: readonly EventEnvelope[]) {
  const classes = new Map<string, string>();
  const settled = new Map<string, { readonly tool: string; readonly kind: string }>();
  const resolved = new Set<string>();
  const approvals = new Map<string, string>();
  for (const e of lineage) {
    const p = isObject(e.payload) ? e.payload : {};
    const id = typeof p.correlationId === "string" ? p.correlationId : "";
    if (e.kind === "effects.effect.intended" && id) {
      const delivery = isObject(p.delivery) ? p.delivery : {};
      classes.set(id, typeof delivery.class === "string" ? delivery.class : "unclassified");
    } else if (e.kind === "effects.effect.settled" && id && isObject(p.outcome)) {
      settled.set(id, { tool: String(p.outcome.tool), kind: String(p.outcome.kind) });
    } else if (e.kind === "effects.effect.resolved" && id) {
      resolved.add(id);
    } else if (e.kind === "authority.approval.requested" && isObject(p.effect)) {
      approvals.set(String(p.approval), `e${String(p.effect.ordinal)}`);
    } else if (e.kind === "authority.approval.resolved") {
      approvals.delete(String(p.approval));
    }
  }
  return { classes, settled, resolved, waiting: new Set(approvals.values()) };
}
/**
 * S6: the latest verdict per validator, in first-verdict order, as K2:912's `verify: <validator> <outcome>`.
 * A C0 verdict binds no handle to its output, so no `(<handle>)` is printed (T87a; ADR).
 */
function verdictItems(lineage: readonly EventEnvelope[]): StateItem[] {
  const latest = new Map<string, StateItem>();
  for (const e of lineage) {
    const p = isObject(e.payload) ? e.payload : {};
    if (e.kind === "verify.requirement.verdict" && typeof p.validator === "string") {
      latest.set(p.validator, { class: "S6", text: `verify: ${p.validator} ${String(p.status)}` });
    }
  }
  return [...latest.values()];
}
/** S8: each bound handle, by kind and ordinal, with its blob's size and its label by reference. */
function handleItems(table: HandleTable): StateItem[] {
  return Object.values(table.bound)
    .map((b) => b.binding)
    .sort((a, b) => a.id.kind.localeCompare(b.id.kind) || a.id.ordinal - b.id.ordinal)
    .map((b) => {
      const size = b.content ? ` ${b.content.byteLength} bytes` : "";
      const head = `handle: ${printHandle(b.id)}${size}`;
      return b.labelRef
        ? { class: "S8", text: `${head} — `, content: b.labelRef as ArtifactRef }
        : { class: "S8", text: head };
    });
}

/**
 * Folds `lineage` (events in seq order, up to the compaction point) into the task state, in K2's line
 * order: S1 `task:` (the run's task, else its first input); S2 `user:` for each later input, newest
 * first; S3 `pin:` and S7 `fact:` in recorded order; S4 `settled:` for each settled effect, with its
 * tool, its intent's effect class and its outcome, by ordinal; S6 `verify:` for each validator's latest
 * verdict; S8 `handle:` for each bound handle; S9 `open:` for each effect intended and not settled,
 * settled `unknown` and not resolved, or awaiting an approval, by ordinal. S5 is unfilled at C0.
 */
export function foldTaskState(lineage: readonly EventEnvelope[]): TaskState {
  let task: StateItem | null = null;
  const inputs: StateItem[] = [];
  const pins: StateItem[] = [];
  const facts: StateItem[] = [];
  let table: HandleTable = EMPTY_TABLE;
  for (const e of lineage) {
    table = projectEvent(HANDLE_TABLE, e, () => table)?.row ?? table;
    const p = isObject(e.payload) ? e.payload : {};
    if (e.kind === "ledger.run.created" && task === null && isRef(p.task)) {
      task = { class: "S1", text: "task: ", content: p.task };
    } else if (e.kind === "ledger.input.received" && isRef(p.input)) {
      const input = { class: "S2", text: "user: ", content: p.input } as const;
      task ??= { ...input, class: "S1", text: "task: " };
      if (task.content !== p.input) {
        inputs.push(input);
      }
    } else if (e.kind === "context.message.appended" && isRef(p.ref)) {
      if (p.purpose === "pin") {
        pins.push({ class: "S3", text: "pin: ", content: p.ref });
      } else if (p.purpose === "deployment_facts") {
        facts.push({ class: "S7", text: "fact: ", content: p.ref });
      }
    }
  }
  const { classes, settled, resolved, waiting } = effectsOf(lineage);
  const workspace = [...settled.entries()]
    .sort(([a], [b]) => byOrdinal(a, b))
    .map(([id, s]): StateItem => {
      const effectClass = classes.get(id) ?? "unclassified";
      return { class: "S4", text: `settled: ${id} ${s.tool} ${effectClass} ${s.kind}` };
    });
  const open = [...new Set([...classes.keys(), ...waiting])]
    .sort(byOrdinal)
    .flatMap((id): StateItem[] => {
      const s = settled.get(id);
      const isUnknown = s?.kind === "unknown" && !resolved.has(id);
      const state = waiting.has(id)
        ? "awaiting_approval"
        : !s
          ? "intended"
          : isUnknown && "unknown";
      return state ? [{ class: "S9", text: `open: ${id} ${state}` }] : [];
    });
  const items = [
    ...(task ? [task] : []),
    ...inputs.reverse(),
    ...pins,
    ...workspace,
    ...verdictItems(lineage),
    ...facts,
    ...handleItems(table),
    ...open,
  ];
  const d = digest({ v: TASK_STATE_FORMAT, items, unfilled: UNFILLED });
  return { items, unfilled: UNFILLED, digest: (d.ok ? d.value : "sha256:") as Digest };
}

const decoder = new TextDecoder("utf-8", { fatal: false });
const READ_REFUSALS = {
  missing: "content_missing",
  corrupt: "content_corrupt",
  unavailable: "content_unavailable",
} as const;
/**
 * Each item's line as K2 writes it: its structural text, then its content's text, or the typed
 * placeholder of erased, redacted or expired content. A missing, corrupt or unreadable blob refuses.
 */
export async function stateLines(
  state: TaskState,
  deps: Pick<PrepareDeps, "content">,
  options: CallOptions = {},
): Promise<Result<readonly string[], Refusal>> {
  const out: string[] = [];
  for (const [i, item] of state.items.entries()) {
    if (!item.content) {
      out.push(item.text);
      continue;
    }
    const read = await deps.content(item.content, options);
    if (read.state === "ok") {
      out.push(item.text + decoder.decode(read.bytes));
    } else if (read.state === "erased" || read.state === "redacted" || read.state === "expired") {
      out.push(item.text + placeholderText({ reason: "content_state", state: read.state }));
    } else {
      return err(refuse(READ_REFUSALS[read.state], `state line ${i} reads ${read.state}`, [i]));
    }
  }
  return ok(out);
}

/**
 * The fold alone behind the state port (T75 ruling 2): it records the digest, the line count and no
 * overflow, and renders no block. With the state carrier on, the chain refuses an applied compaction
 * through it (`state_block_missing`); only the research arm, `stateCarrier: 'off'`, takes it (T76).
 */
export const TASK_STATE_PORT: StatePort = Object.freeze({
  record: ({ lineage }: { readonly lineage: readonly EventEnvelope[] }) => {
    const state = foldTaskState(lineage);
    return Promise.resolve(
      ok({ manifestDigest: state.digest, lines: state.items.length, overflow: [] }),
    );
  },
});
