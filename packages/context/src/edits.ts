/**
 * The C0 context edits and placeholders (SD-131; ADR-194, ADR-196; K2 §6.6 and §3.9; REQ-KRN-553,
 * REQ-KRN-514, REQ-KRN-554, REQ-POS-708): `context.edit.recorded` drafts for `replace` and
 * `refresh_prefix` under rules E1–E6 as they apply to those two operations, `rewind` and `omit` refused
 * at C0; `context.message.appended` drafts; and the pre-dispatch pass that replaces credential-pattern
 * segments and erased, redacted or expired items with typed placeholders, recording each edit before the
 * next request, and refuses assembly over a missing, corrupt or unreadable blob.
 */
import {
  type CallOptions,
  type CredentialPatternSet,
  type Refusal,
  type Result,
  credentialPatterns,
  digest,
  err,
  findCredentials,
  ok,
} from "@heniochos/contracts";
import type {
  ContextEdit,
  ContextEditRecordedBody,
  ContextItemRef,
  ContextMessageAppendedBody,
  HandleBinding,
} from "@heniochos/contracts/harness";
import type {
  ArtifactRef,
  ContentInput,
  ContentResult,
  EventDraft,
} from "@heniochos/contracts/run";
import { type HandleTable, checkBindings } from "./handles.js";
import { CONTEXT_SCHEMAS, refuse } from "./kinds.js";
import { type TranscriptItem, type TranscriptView, answerText, liveContent } from "./transcript.js";

/** An edit as a caller asks for it: a C0 `ContextEdit`, or a C1 operation, which is refused. */
export type EditRequest = ContextEdit | { readonly op: "rewind" | "omit" };
const sameItem = (a: ContextItemRef, b: ContextItemRef): boolean =>
  a.item === b.item &&
  a.event.seq === b.event.seq &&
  a.event.hash === b.event.hash &&
  a.event.run.run === b.event.run.run;

/**
 * Drafts one `context.edit.recorded` per edit, in order, for one commit group (E1–E6 as they apply to
 * `replace` and `refresh_prefix`): an edit only appends, so nothing earlier is removed (E1); it lands on a
 * step boundary, with no model call open, and a replace names an exact transcript item (E2); handles it
 * binds are each the next ordinal (E4); each starts the next epoch (E5); it leaves the fact-derived state
 * as it is (E6). `rewind` and `omit` are refused `feature_unavailable` (C1).
 */
export function editDrafts(
  view: TranscriptView,
  edits: readonly EditRequest[],
  options: { readonly table?: HandleTable; readonly handles?: readonly HandleBinding[] } = {},
): Result<readonly EventDraft[], Refusal> {
  const open = Object.entries(view.calls).find(([, c]) => c.open);
  if (open) {
    return err(refuse("edit_not_on_boundary", `model call ${open[0]} has an attempt open`));
  }
  if (options.handles?.length) {
    if (options.handles.length > 8) {
      return err(
        refuse(
          "handle_binding_invalid",
          "an edit binds at most 8 handles (`heniochos/context/edit-recorded@1`)",
          ["handles"],
        ),
      );
    }
    const checked = checkBindings(options.table, options.handles);
    if (!checked.ok) {
      return checked;
    }
  }
  const out: EventDraft[] = [];
  for (const [i, edit] of edits.entries()) {
    if (edit.op === "rewind" || edit.op === "omit") {
      return err(
        refuse(
          "feature_unavailable",
          `${edit.op} is C1's: it needs principal-facing review (K2 §6.6)`,
          [i, "op"],
        ),
      );
    }
    if (edit.op === "replace" && !view.items.some((t) => sameItem(t.item, edit.item))) {
      return err(
        refuse("edit_target_unknown", "the replace names no item of the transcript", [i, "item"]),
      );
    }
    if (edit.op !== "replace" && edit.op !== "refresh_prefix") {
      return err(
        refuse("feature_unavailable", "C0 edits are replace and refresh_prefix", [i, "op"]),
      );
    }
    const body: ContextEditRecordedBody = {
      edit,
      epoch: view.epoch + i + 1,
      handles: i === 0 ? [...(options.handles ?? [])] : [],
    };
    out.push({
      kind: "context.edit.recorded",
      schema: CONTEXT_SCHEMAS["context.edit.recorded"],
      payload: body,
    } as EventDraft);
  }
  return ok(out);
}
/** A `context.message.appended` draft: a context-originated message entering history, its bytes by reference. */
export const messageDraft = (body: ContextMessageAppendedBody): EventDraft =>
  ({
    kind: "context.message.appended",
    schema: CONTEXT_SCHEMAS["context.message.appended"],
    payload: body,
  }) as EventDraft;

// ---- Placeholders (REQ-KRN-514, REQ-KRN-554) ----

export type Placeholder =
  | { readonly reason: "credential_pattern"; readonly pattern: string }
  | { readonly reason: "content_state"; readonly state: "erased" | "redacted" | "expired" };
/** A placeholder's typed text, deterministic so a replay renders the same bytes; it never carries the replaced text. */
export const placeholderText = (p: Placeholder): string =>
  p.reason === "credential_pattern"
    ? `[placeholder reason=credential_pattern pattern=${p.pattern}]`
    : `[placeholder reason=content_state state=${p.state}]`;
export interface PrepareDeps {
  /** The content store's read. */
  content(ref: ArtifactRef, options?: CallOptions): Promise<ContentResult>;
  /** The run's content writer: what it captures is committed with the first append that references it. */
  capture(
    input: ContentInput,
    options?: CallOptions,
  ): Promise<Result<{ readonly ref: ArtifactRef }, Refusal>>;
  /** The credential-pattern set (default: `contracts`' version 1). */
  readonly patterns?: CredentialPatternSet;
}
/** One live item as it renders in the next request: its text, or the typed placeholder that stands in for it. */
export interface RenderedItem {
  readonly item: TranscriptItem;
  readonly text: string;
  /** The bytes the item renders as: its recorded bytes, or the placeholder's; and the blob that holds them (T66). */
  readonly bytes: Uint8Array;
  readonly ref: ArtifactRef;
  readonly placeholder?: Placeholder["reason"];
}
const READ_REFUSALS = {
  missing: "content_missing",
  corrupt: "content_corrupt",
  unavailable: "content_unavailable",
} as const;
const decoder = new TextDecoder("utf-8", { fatal: false });

/** `text` with each credential span, in order and never overlapping an earlier one, replaced by its placeholder. */
const redactSpans = (text: string, spans: ReturnType<typeof findCredentials>): string => {
  let out = "";
  let from = 0;
  for (const s of spans) {
    if (s.start < from) {
      continue;
    }
    out +=
      text.slice(from, s.start) +
      placeholderText({ reason: "credential_pattern", pattern: s.pattern });
    from = s.end;
  }
  return out + text.slice(from);
};

/** A typed answer's bytes by structural digest, which `assemble` captures as the request's chunk. */
const answerRef = (bytes: Uint8Array): ArtifactRef | undefined => {
  const sum = digest(JSON.parse(decoder.decode(bytes)) as unknown);
  return sum.ok
    ? ({ digest: sum.value, digestDomain: "structural@1", byteLength: bytes.length } as ArtifactRef)
    : undefined;
};

/**
 * The pre-dispatch pass over `view`'s live items: each renders as its text, or as a typed placeholder
 * whose `replace` edit is drafted to commit before the next request (K2 §7, group 2): a credential-pattern
 * segment (reason `credential_pattern`; only the matched spans are replaced) and an erased, redacted or
 * expired item (reason `content_state`). A missing, corrupt or unreadable blob refuses assembly: a
 * placeholder edit is durable, and those states are a defect or a transient refusal, not the content's.
 */
export async function prepareHistory(
  view: TranscriptView,
  deps: PrepareDeps,
  options: CallOptions = {},
): Promise<
  Result<
    { readonly items: readonly RenderedItem[]; readonly edits: readonly EventDraft[] },
    Refusal
  >
> {
  const items: RenderedItem[] = [];
  const edits: ContextEdit[] = [];
  const place = async (
    item: TranscriptItem,
    text: string,
    p: Placeholder["reason"],
  ): Promise<Result<true, Refusal>> => {
    const bytes = new TextEncoder().encode(text);
    const captured = await deps.capture(
      { bytes, mediaType: "text/plain", class: "content" },
      options,
    );
    if (!captured.ok) {
      return captured;
    }
    if (captured.value.ref.digestDomain !== "keyed-content@1") {
      return err(refuse("content_ref_invalid", "a placeholder is captured content"));
    }
    edits.push({
      op: "replace",
      item: item.item,
      replacement: captured.value.ref,
      reason: p,
    } as ContextEdit);
    items.push({ item, text, bytes, ref: captured.value.ref, placeholder: p });
    return ok(true);
  };
  const live = new Map(liveContent(view).map((l) => [l.item, l.ref]));
  for (const item of view.items.filter((i) => i.covered === undefined)) {
    options.signal?.throwIfAborted();
    const ref = live.get(item);
    // A typed answer has no blob: its bytes are its canonical JSON, captured as the chunk's (ADR-310).
    // An item with neither (an effect still pending) renders nothing.
    const answer = !ref && item.answer ? answerText(item.answer) : undefined;
    if (!ref && answer === undefined) {
      continue;
    }
    const read: ContentResult = ref
      ? await deps.content(ref as ArtifactRef, options)
      : {
          state: "ok",
          bytes: new TextEncoder().encode(answer),
          mediaType: "application/json",
          losses: [],
        };
    let placed: Result<true, Refusal> = ok(true);
    if (read.state === "ok") {
      const text = decoder.decode(read.bytes);
      const spans = findCredentials(text, deps.patterns ?? credentialPatterns);
      if (spans.length === 0) {
        // A typed answer's ref is its bytes' structural digest: no blob holds it until the request's
        // chunk is captured (ADR-310).
        const held = ref ?? answerRef(read.bytes);
        if (!held) {
          return err(refuse("content_ref_invalid", "a typed answer is plain JSON data"));
        }
        items.push({ item, text, bytes: read.bytes, ref: held as ArtifactRef });
      } else {
        placed = await place(item, redactSpans(text, spans), "credential_pattern");
      }
    } else if (read.state === "erased" || read.state === "redacted" || read.state === "expired") {
      placed = await place(
        item,
        placeholderText({ reason: "content_state", state: read.state }),
        "content_state",
      );
    } else {
      return err(
        refuse(
          READ_REFUSALS[read.state],
          `item ${item.item.event.seq}.${item.item.item}'s blob read ${read.state}${read.state === "unavailable" ? ` (${read.refusal.code})` : ""}`,
          ["items", items.length],
        ),
      );
    }
    if (!placed.ok) {
      return placed;
    }
  }
  const drafts = editDrafts(view, edits);
  return drafts.ok ? ok({ items, edits: drafts.value }) : drafts;
}
