/**
 * P-transcript and resume (SD-131, SD-069; ADR-194, ADR-196; K2 §3.6 and §6.5; REQ-KRN-513,
 * REQ-KRN-550): the transcript view as a projection on the `contracts/run` contract, folding the run's
 * lineage and applying overlays and edits in seq order, with its sources declared, no drops and
 * synchronous lag. Judge calls never enter it. Resume re-folds the transcript, the handle table, the
 * epoch and the state record from the lineage alone, so nothing is held in memory across a crash.
 */
import {
  type CallOptions,
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type EventRef,
  type JsonObject,
  type Refusal,
  type Result,
  type RunRef,
  canonicalize,
  err,
  ok,
} from "@heniochos/contracts";
import type { ContextEdit, ContextItemRef } from "@heniochos/contracts/harness";
import {
  type ArtifactRef,
  type LedgerReader,
  type Projection,
  projectEvent,
} from "@heniochos/contracts/run";
import {
  EMPTY_TABLE,
  HANDLE_TABLE,
  type HandleTable,
  bindingsOf,
  eventRefOf,
  printHandle,
} from "./handles.js";
import { refuse } from "./kinds.js";

export type TranscriptSource = "principal" | "model" | "tool" | "context" | "compaction";
export type TranscriptRole = "system" | "developer" | "user" | "assistant" | "tool";
/** One history item, by reference: its content is read lazily, never copied into the view. */
export interface TranscriptItem {
  readonly item: ContextItemRef;
  readonly source: TranscriptSource;
  readonly role: TranscriptRole;
  readonly content?: ArtifactRef;
  /** The model call (`model` items) or the effect (`tool` items) the item came from. */
  readonly call?: number;
  readonly effect?: number;
  /** A handle bound for the item by the event that created it. */
  readonly handle?: string;
  /** The edit that replaced the item at read time (the original stays in the ledger, rule E1). */
  readonly replaced?: {
    readonly by: EventRef;
    readonly epoch: number;
    readonly replacement: ArtifactRef;
    readonly reason: string;
  };
  /** The epoch whose compaction covers the item (an overlay: nothing is deleted). */
  readonly covered?: number;
  /** A compaction item's place in its record's replacement: the summary, the receipt or the state block. */
  readonly compaction?: "summary" | "receipt" | "state";
  /**
   * A call's typed answer when it carries no content (ADR-310): a settled outcome with none (`denied`,
   * `timeout`, `cancelled`, `unknown`, `abandoned`, the crash-loop `tool_error`), or a rejected call's
   * rejection and errors. Its item is `context`-sourced under role `tool`, and it renders as its
   * canonical JSON (`prepareHistory`, `spanText`).
   */
  readonly answer?: JsonObject;
}
/** K2 §5.2's fact-derived state as T52 folds it: the task, pins and delivered facts by item, and the last recorded state digest. */
export interface ContextState {
  readonly task: ContextItemRef | null;
  readonly pins: readonly ContextItemRef[];
  readonly facts: readonly ContextItemRef[];
  readonly recorded: Digest | null;
}
/** The P-transcript row (one per run). */
export interface TranscriptView {
  readonly epoch: number;
  readonly items: readonly TranscriptItem[];
  /** Each model call of the lineage by ordinal: its first attempt's purpose (a retry keeps it), and whether an attempt is open. */
  readonly calls: Readonly<Record<string, { readonly purpose: string; readonly open: boolean }>>;
  /** The last prefix refresh: the tiers and the binding re-rendered from its epoch on. */
  readonly prefix: {
    readonly epoch: number;
    readonly tiers: readonly string[];
    readonly binding: unknown;
  } | null;
  readonly state: ContextState;
  /**
   * The open step's transcript call (ADR-337): set by its first attempt's request, kept by a retry,
   * cleared by the step's close. A step closed `error` withdraws that call's response.
   */
  readonly openCall?: number;
}
export const EMPTY_VIEW: TranscriptView = Object.freeze({
  epoch: 0,
  items: [],
  calls: {},
  prefix: null,
  state: { task: null, pins: [], facts: [], recorded: null },
});

/** The purposes whose calls enter the transcript (K2 §3.6); `judge`, `compaction`, `subcall` and `tool` calls never do. */
export const TRANSCRIPT_PURPOSES = Object.freeze(["main", "plan", "validation"] as const);
const SOURCES = [
  "ledger.run.created",
  "model.call.requested",
  "model.call.completed",
  "model.call.failed",
  "effects.effect.dispatched",
  "effects.effect.settled",
  "tools.call.rejected",
  "context.message.appended",
  "context.edit.recorded",
  "context.compaction.recorded",
  "kernel.retry.scheduled",
  "ledger.step.closed",
] as const;

/** `sandbox`'s `MATERIALIZE_TOOL`, its reserved tool id: `context` has no `sandbox` edge. */
const MATERIALIZE_TOOL = "workspace.materialize";

type Body = Record<string, unknown>;
const isObject = (v: unknown): v is Body =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isRef = (v: unknown): v is ArtifactRef =>
  isObject(v) && typeof v.digest === "string" && Number.isSafeInteger(v.byteLength);
const at = (e: EventEnvelope, item = 1): ContextItemRef =>
  ({ event: eventRefOf(e), item }) as ContextItemRef;
const sameItem = (a: ContextItemRef, b: unknown): boolean =>
  isObject(b) &&
  isObject(b.event) &&
  a.item === b.item &&
  a.event.seq === b.event.seq &&
  a.event.hash === b.event.hash &&
  a.event.run.run === (b.event.run as Body | undefined)?.run;

const effectOf = (e: EventEnvelope): number | undefined =>
  (e.scope as { readonly effect?: number } | undefined)?.effect;
/** An effect dispatched and not yet settled: an item that holds its place, with no content and no answer. */
const isPending = (i: TranscriptItem | undefined): boolean =>
  i?.effect !== undefined && !i.content && !i.answer && !i.replaced;
/** A typed answer's bytes: its canonical JSON (ADR-310). */
export const answerText = (answer: JsonObject): string => {
  const text = canonicalize(answer);
  return text.ok ? text.value : "{}";
};
/** A typed answer's item, `context`-sourced under role `tool` (ADR-310). */
const answerItem = (e: EventEnvelope, answer: JsonObject, effect?: number): TranscriptItem => ({
  item: at(e),
  source: "context",
  role: "tool",
  answer,
  ...(effect !== undefined ? { effect } : {}),
});

function replaceItem(
  view: TranscriptView,
  target: unknown,
  patch: (i: TranscriptItem) => TranscriptItem,
): readonly TranscriptItem[] {
  return view.items.map((i) => (sameItem(i.item, target) ? patch(i) : i));
}
/**
 * `view` without `call`'s response, whose calls the kernel never proposes, so none is answered
 * (ADR-337). Withdrawal is removal, as the materialisation's settle removes its place (ADR-319).
 */
function withdrawn(view: TranscriptView, call: number): TranscriptView {
  const place = view.items.findLastIndex((i) => i.source === "model" && i.call === call);
  return place < 0
    ? view
    : { ...view, items: [...view.items.slice(0, place), ...view.items.slice(place + 1)] };
}

/** One event folded into the view: the reducer of `TRANSCRIPT`, pure over its arguments. */
function fold(view: TranscriptView, e: EventEnvelope): TranscriptView | undefined {
  const p = (isObject(e.payload) ? e.payload : {}) as Body;
  switch (e.kind) {
    case "ledger.run.created": {
      if (!isRef(p.task)) {
        return undefined;
      }
      const item = at(e);
      return {
        ...view,
        items: [...view.items, { item, source: "principal", role: "user", content: p.task }],
        state: { ...view.state, task: item },
      };
    }
    case "model.call.requested": {
      if (!Number.isSafeInteger(p.call) || typeof p.purpose !== "string") {
        return undefined;
      }
      const call = String(p.call);
      // A retried attempt is tagged `retry` (budget's purpose); the call keeps its first attempt's purpose.
      const purpose =
        view.calls[call] && p.purpose === "retry"
          ? (view.calls[call]?.purpose as string)
          : p.purpose;
      // A transcript call's first attempt opens its step's call; a retry keeps it, and no other
      // purpose sets or clears it (ADR-337).
      const opens = (TRANSCRIPT_PURPOSES as readonly string[]).includes(p.purpose);
      return {
        ...view,
        calls: { ...view.calls, [call]: { purpose, open: true } },
        ...(opens ? { openCall: Number(p.call) } : {}),
      };
    }
    case "ledger.step.closed": {
      // Any close clears the open step's call; an `error` close first withdraws its response, whose
      // calls the kernel never proposes (ADR-337).
      const { openCall, ...closed } = view;
      if (openCall === undefined) {
        return undefined;
      }
      return p.stop === "error" ? withdrawn(closed, openCall) : closed;
    }
    case "kernel.retry.scheduled":
      // A retried call's response is never answered, under any error class (ADR-337).
      return Number.isSafeInteger(p.call) ? withdrawn(view, Number(p.call)) : undefined;
    case "model.call.failed":
    case "model.call.completed": {
      const call = String(p.call);
      const known = view.calls[call];
      // A completion whose request is not in the lineage cannot show it is not a judge call: it never enters.
      const enters =
        e.kind === "model.call.completed" &&
        known !== undefined &&
        (TRANSCRIPT_PURPOSES as readonly string[]).includes(known.purpose) &&
        isRef(p.response);
      return {
        ...view,
        calls: known ? { ...view.calls, [call]: { ...known, open: false } } : view.calls,
        items: enters
          ? [
              ...view.items,
              {
                item: at(e),
                source: "model",
                role: "assistant",
                content: p.response as ArtifactRef,
                call: Number(p.call),
              },
            ]
          : view.items,
      };
    }
    case "effects.effect.dispatched": {
      // An effect dispatched while another is pending is nested (the materialise hook inside a
      // command's dispatch, a tool's nested call): it answers no call, so it holds no place. A later
      // attempt's marker of the pending effect is the same effect.
      const effect = effectOf(e);
      if (effect === undefined || isPending(view.items.at(-1))) {
        return undefined;
      }
      return {
        ...view,
        items: [...view.items, { item: at(e), source: "context", role: "tool", effect }],
      };
    }
    case "effects.effect.settled": {
      const outcome = isObject(p.outcome) ? p.outcome : {};
      const result = isObject(outcome.result) ? outcome.result.content : outcome.message;
      const spill = bindingsOf(e)[0];
      const effect = effectOf(e);
      const place = view.items.findIndex((i) => isPending(i) && i.effect === effect);
      // The workspace materialisation answers no call: its settle removes any place its dispatch
      // took and adds nothing, nested or not (ADR-319). The tool id is `sandbox`'s reserved string.
      if (outcome.tool === MATERIALIZE_TOOL) {
        return place < 0
          ? undefined
          : { ...view, items: [...view.items.slice(0, place), ...view.items.slice(place + 1)] };
      }
      if ((place < 0 && isPending(view.items.at(-1))) || typeof outcome.kind !== "string") {
        return undefined;
      }
      // A settled outcome with no content answers its call with the outcome itself (ADR-310).
      const item: TranscriptItem = isRef(result)
        ? {
            item: at(e),
            source: "tool",
            role: "tool",
            content: result,
            ...(effect !== undefined ? { effect } : {}),
            ...(spill ? { handle: printHandle(spill.id) } : {}),
          }
        : answerItem(e, outcome as JsonObject, effect);
      return {
        ...view,
        items:
          place < 0
            ? [...view.items, item]
            : [...view.items.slice(0, place), item, ...view.items.slice(place + 1)],
      };
    }
    case "tools.call.rejected": {
      // A rejected call's typed error (`tools.call.rejected@1`'s inline members), unless it is a
      // nested call's, inside a pending effect.
      if (typeof p.rejection !== "string" || isPending(view.items.at(-1))) {
        return undefined;
      }
      const errors = Array.isArray(p.errors) ? (p.errors as JsonObject[]) : [];
      return {
        ...view,
        items: [
          ...view.items,
          answerItem(e, { kind: "rejected", rejection: p.rejection, errors } as JsonObject),
        ],
      };
    }
    case "context.message.appended": {
      if (!isRef(p.ref) || typeof p.role !== "string") {
        return undefined;
      }
      const item = at(e);
      const state =
        p.purpose === "pin"
          ? { ...view.state, pins: [...view.state.pins, item] }
          : p.purpose === "deployment_facts"
            ? { ...view.state, facts: [...view.state.facts, item] }
            : view.state;
      return {
        ...view,
        items: [
          ...view.items,
          { item, source: "context", role: p.role as TranscriptRole, content: p.ref },
        ],
        state,
      };
    }
    case "context.edit.recorded": {
      const edit = p.edit as ContextEdit | undefined;
      const epoch = Number(p.epoch);
      if (!isObject(edit) || !Number.isSafeInteger(epoch)) {
        return undefined;
      }
      if (edit.op === "replace") {
        return {
          ...view,
          epoch,
          items: replaceItem(view, edit.item, (i) => ({
            ...i,
            replaced: {
              by: eventRefOf(e),
              epoch,
              replacement: edit.replacement,
              reason: edit.reason,
            },
          })),
        };
      }
      // Read as `unknown`, so the check does not widen the declared tiers to `any[]`.
      return edit.op === "refresh_prefix" && Array.isArray(edit.tiers as unknown)
        ? { ...view, epoch, prefix: { epoch, tiers: [...edit.tiers], binding: edit.binding } }
        : undefined;
    }
    case "context.compaction.recorded": {
      // T75's body (ADR-251): an applied compaction covers one contiguous span, `from` through
      // `through`, except the pins it keeps; its replacement items take the span's place.
      const epoch = Number(p.epoch);
      const span = isObject(p.covered) ? p.covered : null;
      if (p.outcome !== "applied" || !Number.isSafeInteger(epoch) || !span) {
        return undefined;
      }
      const kept = Array.isArray(span.kept) ? span.kept : [];
      const from = view.items.findIndex((i) => sameItem(i.item, span.from));
      const through = view.items.findIndex((i) => sameItem(i.item, span.through));
      if (from < 0 || through < from) {
        return undefined;
      }
      const cleared = (Array.isArray(p.cleared) ? p.cleared : []).filter(isObject);
      let items = view.items.map((i, n) =>
        n >= from &&
        n <= through &&
        i.covered === undefined &&
        !kept.some((k: unknown) => sameItem(i.item, k))
          ? { ...i, covered: epoch }
          : i,
      );
      for (const c of cleared) {
        if (isRef(c.placeholder)) {
          items = items.map((i) =>
            sameItem(i.item, c.item)
              ? {
                  ...i,
                  replaced: {
                    by: eventRefOf(e),
                    epoch,
                    replacement: c.placeholder as ArtifactRef,
                    reason: "cleared",
                  },
                }
              : i,
          );
        }
      }
      const added = (Array.isArray(p.replacement) ? p.replacement : [])
        .filter((r): r is Body => isObject(r) && isRef(r.ref))
        .map((r, n): TranscriptItem => ({
          item: at(e, n + 1),
          source: "compaction",
          role: (typeof r.role === "string" ? r.role : "user") as TranscriptRole,
          content: r.ref as ArtifactRef,
          ...(r.kind === "summary" || r.kind === "receipt" || r.kind === "state"
            ? { compaction: r.kind }
            : {}),
        }));
      const state =
        isObject(p.state) && typeof p.state.manifestDigest === "string"
          ? { ...view.state, recorded: p.state.manifestDigest as Digest }
          : view.state;
      return {
        ...view,
        epoch,
        items: [...items.slice(0, from), ...added, ...items.slice(from)],
        state,
      };
    }
    default:
      return undefined;
  }
}

/** The P-transcript projection (K2 §3.6): its sources, no drops, synchronous lag, one row per run. */
export const TRANSCRIPT: Projection<TranscriptView> = Object.freeze({
  declaration: Object.freeze({
    id: "P-transcript",
    // 2: rejected calls and content-less outcomes fold as typed answers, nested effects fold none
    // (ADR-310). The materialisation's rule keeps 2: every lineage recorded before it holds that
    // effect nested (ADR-319). 3: a response whose step closes `error`, or whose call is retried,
    // is withdrawn, so a lineage holding either folds otherwise (ADR-337).
    schemaVersion: 3,
    sources: Object.freeze([...SOURCES]),
    ephemeral: false,
    drops: Object.freeze([]),
    maxLagMs: "synchronous",
    rows: "per-run",
    update: "on-demand",
  } as const),
  apply: (e: EventEnvelope, cur: TranscriptView | undefined) => fold(cur ?? EMPTY_VIEW, e),
});

/** What resume re-folds (REQ-KRN-550): the transcript view, the handle table, the epoch and the state record. */
export interface ContextFold {
  readonly transcript: TranscriptView;
  readonly handles: HandleTable;
  readonly epoch: number;
  readonly state: ContextState;
  /** The seq of the last event folded (0: none). */
  readonly seq: number;
}
/** Folds `lineage` (events in seq order) from empty through both projections, as every runner applies them. */
export function foldLineage(lineage: readonly EventEnvelope[]): ContextFold {
  let transcript: TranscriptView = EMPTY_VIEW;
  let handles: HandleTable = EMPTY_TABLE;
  for (const e of lineage) {
    transcript = projectEvent(TRANSCRIPT, e, () => transcript)?.row ?? transcript;
    handles = projectEvent(HANDLE_TABLE, e, () => handles)?.row ?? handles;
  }
  return {
    transcript,
    handles,
    epoch: transcript.epoch,
    state: transcript.state,
    seq: lineage.at(-1)?.seq ?? 0,
  };
}
/**
 * Resume's re-fold (REQ-KRN-550, K2 §6.5 step 1): reads `run`'s lineage through `reader` and folds it from
 * empty. C0's lineage is the run's own events; a fork's (its parent before `forkOf`) is C1's.
 */
export async function resumeContext(
  reader: LedgerReader,
  run: RunRef,
  options: CallOptions = {},
): Promise<Result<ContextFold, Refusal>> {
  const lineage: EventEnvelope[] = [];
  for await (const e of reader.events(run, options.signal ? { signal: options.signal } : {})) {
    if (e.kind === "ledger.run.created" && isObject(e.payload) && e.payload.forkOf !== undefined) {
      return err(refuse("feature_unavailable", "folding a fork's parent lineage is C1's"));
    }
    lineage.push(e);
  }
  return ok(foldLineage(lineage));
}
/** The content references a view's live items render: an item's replacement when it was replaced, else its own. */
export const liveContent = (
  view: TranscriptView,
): readonly { readonly item: TranscriptItem; readonly ref: ArtifactRef | ContentRef }[] =>
  view.items
    .filter((i) => i.covered === undefined)
    .flatMap((i) =>
      i.replaced
        ? [{ item: i, ref: i.replaced.replacement }]
        : i.content
          ? [{ item: i, ref: i.content }]
          : [],
    );
