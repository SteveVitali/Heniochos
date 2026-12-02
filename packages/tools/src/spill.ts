/**
 * The model-visible output budget and off-context handles (REQ-KRN-421, -422, REQ-POS-705; SD-132;
 * ADR-239; K3 §4.8 rules 4–6). Output over a tool's budget (default 30,000 characters or 2,000 lines,
 * whichever comes first) is stored once as captured content, and the model sees its head and its tail
 * (40 % of the budget each) around one line naming the handle and the full size. Media and other
 * binary output is always stored by reference. A handle is bound through the injected seam, whose
 * ordinal is one more than the lineage's maximum folded from the ledger (T52's `bindHandles` over
 * `HANDLE_TABLE`), so no counter lives here; the binding settles with the call. `read` with a handle
 * pages the stored blob under the same budget.
 */
import { type ContentRef, type Refusal, type Result, ok } from "@heniochos/contracts";
import type { HandleBinding } from "@heniochos/contracts/harness";

/** A tool's model-visible budget, in characters and in lines. */
export interface OutputBudget {
  readonly chars: number;
  readonly lines: number;
}
export const DEFAULT_OUTPUT_BUDGET: OutputBudget = Object.freeze({ chars: 30_000, lines: 2_000 });
/** One page of a bound handle's blob, or its typed state; `context`'s `HandleRead` has this shape. */
export type HandlePage =
  | { readonly kind: "available"; readonly bytes: Uint8Array; readonly total: number }
  | { readonly kind: "unavailable"; readonly state: string };
/** The content store and handle table, as the composition binds them (T33's content port, T52's handles). */
export interface SpillSeam {
  /** Stores bytes once as captured content in the run's erasure scope. */
  store(bytes: Uint8Array, mediaType: string): Promise<ContentRef>;
  /** Binds the run's next `out` handle to a stored blob, its ordinal folded from the ledger. */
  bind(content: ContentRef): Promise<HandleBinding>;
  /** `limit` bytes from `offset` of a bound handle's blob (T52's `readHandle`). */
  read(handle: string, offset: number, limit: number): Promise<Result<HandlePage, Refusal>>;
}
/** What the model sees of an output, and the handles it spilled to. */
export interface Presented {
  readonly text: string;
  readonly spill: readonly HandleBinding[];
}

const encoder = new TextEncoder();
/** Room kept for a page's footer line within the budget. */
const FOOTER = 160;
const printHandle = (b: HandleBinding): string => `${b.id.kind}:${b.id.ordinal}`;
const count = (n: number) => n.toLocaleString("en-US");
const lineCount = (text: string) => (text === "" ? 0 : text.split("\n").length);
export const withinBudget = (text: string, budget: OutputBudget): boolean =>
  text.length <= budget.chars && lineCount(text) <= budget.lines;

/** At most `chars` characters and `lines` lines from the start (or, `fromEnd`, the end) of `text`. */
function cut(text: string, chars: number, lines: number, fromEnd = false): string {
  const parts = text.split("\n");
  const kept = (fromEnd ? parts.slice(-lines) : parts.slice(0, lines)).join("\n");
  return fromEnd ? kept.slice(Math.max(0, kept.length - chars)) : kept.slice(0, chars);
}

/** The key a built-in call's context carries its presenter under (T94k.3; ADR-323), beside `BuiltinContext`'s typed members. */
const PRESENTER: unique symbol = Symbol("heniochos.tools.presenter");
type Presenter = (...a: Parameters<typeof present>) => Promise<Presented>;
/** One built-in call's context carrying `presenter`, which `codingToolsWithOutput` was given. */
export const presentingWith = <T extends object>(context: T, presenter: Presenter): T =>
  Object.assign(context, { [PRESENTER]: presenter });
/** The presenter a built-in call's context presents through: the one it carries, else `present`. */
export const presenterOf = (context: object): Presenter =>
  (context as { readonly [PRESENTER]?: Presenter })[PRESENTER] ?? present;

/** Stores `bytes` once and binds the next handle to them. */
async function spillOnce(seam: SpillSeam, bytes: Uint8Array, mediaType: string) {
  return seam.bind(await seam.store(bytes, mediaType));
}

/** The model-visible form of `text`: as it is within the budget; otherwise its head, the handle line and its tail. */
export async function present(
  text: string,
  budget: OutputBudget,
  seam: SpillSeam,
): Promise<Presented> {
  if (withinBudget(text, budget)) {
    return { text, spill: [] };
  }
  const binding = await spillOnce(seam, encoder.encode(text), "text/plain; charset=utf-8");
  const share = (n: number) => Math.max(1, Math.floor(n * 0.4));
  const head = cut(text, share(budget.chars), share(budget.lines));
  const tail = cut(text, share(budget.chars), share(budget.lines), true);
  const handle = printHandle(binding);
  const line = `[output truncated: ${count(text.length)} chars, ${count(lineCount(text))} lines; full output at ${handle}; read it with {"handle": "${handle}", "offset": <byte>}]`;
  return { text: `${head}\n${line}\n${tail}`, spill: [binding] };
}

/** Binary or media output, always by reference: the line the model sees names its handle and size. */
export async function byReference(
  what: string,
  bytes: Uint8Array,
  mediaType: string,
  seam: SpillSeam,
): Promise<Presented> {
  const binding = await spillOnce(seam, bytes, mediaType);
  return {
    text: `[${what}: ${count(bytes.length)} bytes, ${mediaType}; stored at ${printHandle(binding)}]`,
    spill: [binding],
  };
}

/** Whether `bytes` are UTF-8 text: no NUL, and a strict decode succeeds. */
export function decodeText(bytes: Uint8Array): string | undefined {
  if (bytes.includes(0)) {
    return undefined;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/** How many of `bytes` hold whole UTF-8 characters: all of them at the blob's end, else up to the last complete one. */
function wholeCharacters(bytes: Uint8Array, last: boolean): number {
  let i = bytes.length - 1;
  while (i > 0 && bytes.length - i < 4 && ((bytes[i] ?? 0) & 0xc0) === 0x80) {
    i -= 1;
  }
  const lead = bytes[i] ?? 0;
  // A lead byte's leading one bits count its sequence's bytes; an ASCII byte has none.
  const size = Math.max(1, Math.clz32(~(lead << 24)));
  return last || i + size <= bytes.length ? bytes.length : Math.max(0, i);
}

/** One page of a handle, at most the budget from `offset`, ending on a whole character, with where the next page starts. */
export async function page(
  handle: string,
  offset: number,
  limit: number | undefined,
  budget: OutputBudget,
  seam: SpillSeam,
): Promise<Result<string, Refusal>> {
  const want = Math.min(limit ?? budget.chars, budget.chars);
  const read = await seam.read(handle, offset, want);
  if (!read.ok) {
    return read;
  }
  const r = read.value;
  if (r.kind === "unavailable") {
    return ok(`[${handle} is unavailable: ${r.state}]`);
  }
  const end = wholeCharacters(r.bytes, offset + r.bytes.length >= r.total);
  const full = new TextDecoder().decode(r.bytes.subarray(0, end));
  // The page and its footer line fit the budget together.
  const text = cut(full, Math.max(1, budget.chars - FOOTER), Math.max(1, budget.lines - 1));
  const next = offset + (text === full ? end : encoder.encode(text).length);
  const more = next < r.total ? `; next offset ${count(next)}` : "";
  return ok(
    `${text}\n[${handle}: bytes ${count(offset)}–${count(next)} of ${count(r.total)}${more}]`,
  );
}
