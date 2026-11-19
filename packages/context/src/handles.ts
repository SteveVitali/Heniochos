/**
 * Off-context handles (SD-132; ADR-195; K2 §6.3–§6.5, U1 §5.6; REQ-DX-149, REQ-KRN-545 to -548,
 * REQ-SCOPE-305): one grammar, `<kind>:<n>`, over kinds registered to an owning part; ordinals one more
 * than the kind's maximum over the run's lineage, folded from the binding events and never kept in a
 * counter; the handle table, a projection on the `contracts/run` contract; the H3 print check; and the
 * C0 dereference path, which returns a typed result in every state and never empty bytes.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type EventRef,
  type Refusal,
  type Result,
  err,
  ok,
} from "@heniochos/contracts";
import {
  HANDLE_KINDS,
  type HandleBinding,
  type HandleId,
  type HandleResolution,
} from "@heniochos/contracts/harness";
import type { ArtifactRef, ContentResult, Projection } from "@heniochos/contracts/run";
import { CONTEXT_REASONS, type ContextRefusalCode, refuse } from "./kinds.js";

/** Each first-party kind's owning part (U1 §5.6: `out` and `proc` tools, `hist` and `in` context). */
export const HANDLE_KIND_OWNERS: Readonly<Record<(typeof HANDLE_KINDS)[number], string>> =
  Object.freeze({ out: "tools", hist: "context", in: "context", proc: "tools" });
/** A kind registry: kind → owning part. An adopter registers `_`-prefixed kinds only. */
export type HandleKinds = Readonly<Record<string, string>>;
const EXTENSION = /^_[a-z][a-z0-9]*$/u;
const GRAMMAR = /^(_?[a-z][a-z0-9]*):([1-9][0-9]{0,15})$/u;
const POSITIONAL =
  /^(?:(?:message|msg|step|turn|item|line|index|idx|position|pos|seq|event|entry|row)\s*[:#]?\s*|#|\[)?-?[0-9]+\]?$/iu;

/** The registry with `extensions` added: each a `_`-prefixed kind with an owner; a first-party kind is never re-registered. */
export function handleKinds(extensions: HandleKinds = {}): Result<HandleKinds, Refusal> {
  for (const [kind, owner] of Object.entries(extensions)) {
    if (!EXTENSION.test(kind) || typeof owner !== "string" || owner === "") {
      return err(
        refuse(
          "handle_kind_unregistered",
          `${kind} is not a \`_\`-prefixed extension kind with an owner`,
          ["extensions", kind],
        ),
      );
    }
  }
  return ok(Object.freeze({ ...extensions, ...HANDLE_KIND_OWNERS }));
}

/** A handle's printed form. */
export const printHandle = (
  id: HandleId | { readonly kind: string; readonly ordinal: number },
): string => `${id.kind}:${id.ordinal}`;
/** Parses `text` under the one grammar: a positional address, a random id and an unregistered kind are refused. */
export function parseHandle(
  text: string,
  kinds: HandleKinds = HANDLE_KIND_OWNERS,
): Result<{ readonly kind: string; readonly ordinal: number }, Refusal> {
  const t = typeof text === "string" ? text.trim() : "";
  const m = GRAMMAR.exec(t);
  if (POSITIONAL.test(t) || (m && POSITIONAL.test(`${m[1]} ${m[2]}`))) {
    return err(
      refuse(
        "handle_positional",
        "an artifact is addressed by a registered handle, never by position",
      ),
    );
  }
  if (!m || !Number.isSafeInteger(Number(m[2]))) {
    return err(refuse("handle_malformed", "a handle is `<kind>:<n>`, n a positive integer"));
  }
  if (!Object.hasOwn(kinds, m[1] as string)) {
    return err(refuse("handle_kind_unregistered", `${m[1]} is not registered to an owning part`));
  }
  return ok({ kind: m[1] as string, ordinal: Number(m[2]) });
}

// ---- The handle table (K2 §6.3), a fold over the lineage ----

/** One binding as the table holds it: the binding, and the event that carries it inline. */
export interface BoundHandle {
  readonly binding: HandleBinding;
  readonly origin: EventRef;
}
/** The handle table's row (one per run). Bindings are never removed, so the maxima never fall, even after erasure. */
export interface HandleTable {
  readonly max: Readonly<Record<string, number>>;
  readonly bound: Readonly<Record<string, BoundHandle>>;
  /** The seq of the lineage's last `ledger.run.resumed` (0: none); a `proc` handle bound before it resolves `ended`. */
  readonly resumedAt: number;
  /** Bindings the fold could not take as the next ordinal (a reused or skipped one), by printed handle. */
  readonly conflicts: readonly string[];
}
export const EMPTY_TABLE: HandleTable = Object.freeze({
  max: {},
  bound: {},
  resumedAt: 0,
  conflicts: [],
});

/** K2 §6.3's binding sites: each kind's payload field that carries `HandleBinding`s inline (DK2-3's spill is the tools part's). */
export const BINDING_SITES: Readonly<Record<string, string>> = Object.freeze({
  "context.edit.recorded": "handles",
  "context.compaction.recorded": "handles",
  "effects.effect.settled": "spill",
  "ledger.input.received": "handles",
});
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isBinding = (v: unknown): v is HandleBinding =>
  isObject(v) &&
  isObject(v.id) &&
  typeof (v.id as Record<string, unknown>).kind === "string" &&
  Number.isSafeInteger((v.id as Record<string, unknown>).ordinal);
/** The bindings `event` carries inline, in order. */
export function bindingsOf(event: EventEnvelope): readonly HandleBinding[] {
  const site = BINDING_SITES[event.kind];
  const v =
    site && isObject(event.payload) ? (event.payload as Record<string, unknown>)[site] : undefined;
  return (Array.isArray(v) ? v : v === undefined ? [] : [v]).filter(isBinding);
}
export const eventRefOf = (e: EventEnvelope): EventRef =>
  ({ run: e.stream.ref, seq: e.seq, hash: e.hash }) as EventRef;

/** The handle-table projection: it folds the bindings of the lineage, and a resume, in seq order. */
export const HANDLE_TABLE: Projection<HandleTable> = Object.freeze({
  declaration: Object.freeze({
    id: "P-handles",
    schemaVersion: 1,
    sources: Object.freeze([...Object.keys(BINDING_SITES), "ledger.run.resumed"]),
    ephemeral: false,
    drops: Object.freeze([]),
    maxLagMs: "synchronous",
    rows: "per-run",
    update: "on-demand",
  } as const),
  apply(e: EventEnvelope, cur: HandleTable | undefined): HandleTable | undefined {
    const t = cur ?? EMPTY_TABLE;
    if (e.kind === "ledger.run.resumed") {
      return { ...t, resumedAt: e.seq };
    }
    const found = bindingsOf(e);
    if (found.length === 0) {
      return undefined;
    }
    const max = { ...t.max };
    const bound = { ...t.bound };
    const conflicts = [...t.conflicts];
    for (const b of found) {
      const key = printHandle(b.id);
      if (b.id.ordinal !== (max[b.id.kind] ?? 0) + 1) {
        conflicts.push(key);
      }
      if (!Object.hasOwn(bound, key)) {
        bound[key] = { binding: b, origin: eventRefOf(e) };
      }
      max[b.id.kind] = Math.max(max[b.id.kind] ?? 0, b.id.ordinal);
    }
    return { ...t, max, bound, conflicts };
  },
});

/** The next handle of `kind`: one more than its lineage maximum in `table` (H4). No counter is kept anywhere else. */
export const nextHandle = (
  table: HandleTable | undefined,
  kind: (typeof HANDLE_KINDS)[number],
): HandleId => ({ kind, ordinal: ((table?.max[kind] ?? 0) + 1) as HandleId["ordinal"] });
/** What a binding records beside its id: the run and lineage, the item that introduced it, where, and its blob (none for `proc`). */
export type BindingSpec = Omit<HandleBinding, "id"> & { readonly kind: string };
/**
 * Bindings for `specs`, in order, each the next ordinal of its kind: a content kind binds its blob (H2),
 * a live `proc` binds none; an extension kind is refused at C0 (`contracts`' `HandleKind` has none).
 */
export function bindHandles(
  table: HandleTable | undefined,
  specs: readonly BindingSpec[],
): Result<readonly HandleBinding[], Refusal> {
  const max: Record<string, number> = { ...table?.max };
  const out: HandleBinding[] = [];
  for (const [i, { kind, ...rest }] of specs.entries()) {
    if (!(HANDLE_KINDS as readonly string[]).includes(kind)) {
      return err(
        refuse(
          EXTENSION.test(kind) ? "feature_unavailable" : "handle_kind_unregistered",
          `${kind} cannot be bound at C0`,
          [i, "kind"],
        ),
      );
    }
    if ((kind === "proc") !== (rest.content === undefined)) {
      return err(
        refuse(
          "handle_binding_invalid",
          `${kind} handles ${kind === "proc" ? "bind no blob" : "bind their committed blob"}`,
          [i, "content"],
        ),
      );
    }
    max[kind] = (max[kind] ?? 0) + 1;
    out.push({
      ...rest,
      id: { kind: kind as HandleId["kind"], ordinal: max[kind] as HandleId["ordinal"] },
    } as HandleBinding);
  }
  return ok(out);
}
/** A producer's check before it appends `bindings`: each is the next ordinal of its kind over `table`, never a reused one (H4). */
export function checkBindings(
  table: HandleTable | undefined,
  bindings: readonly HandleBinding[],
): Result<true, Refusal> {
  const max: Record<string, number> = { ...table?.max };
  for (const [i, b] of bindings.entries()) {
    const want = (max[b.id.kind] ?? 0) + 1;
    if (b.id.ordinal !== want) {
      return err(
        refuse(
          "handle_ordinal_invalid",
          `${printHandle(b.id)} is not ${printHandle({ kind: b.id.kind, ordinal: want })}`,
          [i, "id"],
        ),
      );
    }
    max[b.id.kind] = want;
  }
  return ok(true);
}

const HANDLE_TEXT = /(?<![A-Za-z0-9_:/-])(_?[a-z][a-z0-9]*):([1-9][0-9]{0,15})(?![A-Za-z0-9_:-])/gu;
/**
 * H3's check (REQ-KRN-546): every registered handle `text` prints is bound in the committed `table`, so a
 * request built before a binding's commit group cannot print it.
 */
export function checkPrinted(
  table: HandleTable | undefined,
  text: string,
  kinds: HandleKinds = HANDLE_KIND_OWNERS,
): Result<readonly string[], Refusal> {
  const printed: string[] = [];
  for (const m of text.matchAll(HANDLE_TEXT)) {
    if (!Object.hasOwn(kinds, m[1] as string)) {
      continue;
    }
    const key = `${m[1]}:${m[2]}`;
    if (!Object.hasOwn(table?.bound ?? {}, key)) {
      return err(
        refuse("handle_unbound", `${key} is printed before its binding committed`, [m.index]),
      );
    }
    printed.push(key);
  }
  return ok(printed);
}

// ---- Resolution and the C0 dereference path ----

const reason = (code: string) => ({ schema: CONTEXT_REASONS, code });
const unavailable = (
  state: Extract<HandleResolution, { kind: "unavailable" }>["state"],
  code: string,
): HandleResolution => ({ kind: "unavailable", state, reason: reason(code) }) as HandleResolution;
/** A `proc` handle whose sandbox session is still live: it is read through `pty_read` (C1), never dereferenced. */
export interface LiveResolution {
  readonly kind: "live";
  readonly binding: HandleBinding;
}
export interface ResolveDeps {
  /** The content store's read (the ledger reader's `content`). */
  content(ref: ArtifactRef, options?: CallOptions): Promise<ContentResult>;
  /** Whether a `proc` handle's sandbox session is live in this process (the tools part's); absent: none is. */
  live?(handle: string): boolean;
}
const READ_REFUSALS: Partial<Record<ContentResult["state"], ContextRefusalCode>> = {
  corrupt: "content_corrupt",
  unavailable: "content_unavailable",
};
/** The resolution of `text`, with the content read it took (none for an unbound or `proc` handle). */
async function resolve(
  table: HandleTable | undefined,
  text: string,
  deps: ResolveDeps,
  options: CallOptions,
): Promise<
  Result<
    {
      readonly resolution: HandleResolution | LiveResolution;
      readonly read?: Extract<ContentResult, { state: "ok" }>;
    },
    Refusal
  >
> {
  options.signal?.throwIfAborted();
  const id = parseHandle(text);
  if (!id.ok) {
    return ok({ resolution: unavailable("unknown", id.error.code) });
  }
  const key = printHandle(id.value);
  const entry = table?.bound[key];
  if (!entry) {
    return ok({ resolution: unavailable("unknown", "handle_unbound") });
  }
  if (id.value.kind === "proc") {
    if ((table as HandleTable).resumedAt > entry.origin.seq) {
      return ok({ resolution: unavailable("ended", "resumed") });
    }
    return ok({
      resolution:
        deps.live?.(key) === true
          ? { kind: "live", binding: entry.binding }
          : unavailable("ended", "sandbox_session_ended"),
    });
  }
  if (entry.binding.content === undefined) {
    return ok({ resolution: unavailable("missing", "content_missing") });
  }
  const read = await deps.content(entry.binding.content as ArtifactRef, options);
  if (read.state === "ok") {
    return ok({
      resolution: {
        kind: "available",
        binding: entry.binding,
        content: entry.binding.content,
      } as HandleResolution,
      read,
    });
  }
  const refused = READ_REFUSALS[read.state];
  if (refused) {
    return err(
      refuse(
        refused,
        `${key}'s blob read ${read.state}${read.state === "unavailable" ? ` (${read.refusal.code})` : ""}`,
      ),
    );
  }
  return ok({
    resolution: unavailable(
      read.state as "erased" | "redacted" | "expired" | "missing",
      read.state === "missing" ? "content_missing" : read.state,
    ),
  });
}
/**
 * A handle through the table (REQ-KRN-548): `available` (ok) with its blob, or `unavailable` as
 * `erased`, `redacted`, `expired`, `missing`, `unknown` (`unknown_handle`: never bound in this lineage)
 * or `ended` (a `proc` handle after its sandbox session exits or the run resumes); a live `proc` handle
 * is `live`. A corrupt or unavailable read is a refusal, never a state the content does not have.
 */
export async function resolveHandle(
  table: HandleTable | undefined,
  text: string,
  deps: ResolveDeps,
  options: CallOptions = {},
): Promise<Result<HandleResolution | LiveResolution, Refusal>> {
  const r = await resolve(table, text, deps, options);
  return r.ok ? ok(r.value.resolution) : r;
}

/** A dereference's result: the bytes of an `available` handle, or its typed unavailable state, never empty bytes in its place. */
export type HandleRead =
  | {
      readonly kind: "available";
      readonly handle: string;
      readonly bytes: Uint8Array;
      readonly mediaType: string;
      readonly total: number;
    }
  | (Extract<HandleResolution, { kind: "unavailable" }> & { readonly handle: string });
/**
 * C0's dereference path, `read` with a handle (REQ-DX-149, REQ-KRN-548), for `out` and `hist`: `limit`
 * bytes from `offset` of the blob, or the typed state. Reading `in` and `proc` handles is a later slice.
 */
export async function readHandle(
  table: HandleTable | undefined,
  text: string,
  deps: ResolveDeps,
  options: CallOptions & { readonly offset?: number; readonly limit?: number } = {},
): Promise<Result<HandleRead, Refusal>> {
  const id = parseHandle(text);
  if (id.ok && id.value.kind !== "out" && id.value.kind !== "hist") {
    return err(
      refuse("feature_unavailable", `${id.value.kind} handles are not read through \`read\` at C0`),
    );
  }
  const r = await resolve(table, text, deps, options);
  if (!r.ok) {
    return r;
  }
  const { resolution, read } = r.value;
  const handle = id.ok ? printHandle(id.value) : text;
  if (resolution.kind !== "available" || !read) {
    return ok({ ...(resolution as Extract<HandleResolution, { kind: "unavailable" }>), handle });
  }
  const offset = Math.max(0, Math.trunc(options.offset ?? 0));
  const end =
    options.limit === undefined
      ? read.bytes.length
      : Math.min(read.bytes.length, offset + Math.max(0, Math.trunc(options.limit)));
  return ok({
    kind: "available",
    handle,
    bytes: read.bytes.slice(offset, end),
    mediaType: read.mediaType,
    total: read.bytes.length,
  });
}
