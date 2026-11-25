/**
 * The definitions store `runs/start` resolves from (spec §9.6 REQ-DX-203, REQ-DX-216; U4 §3.3): a
 * definition is stored once under the `sha256` digest of its JCS canonical form, and its stored
 * text is never replaced; a name is a pointer to a digest, moved only by compare-and-set. The
 * `definitions/*` methods are C1 (§9.6's inventory), so at C0 only the engine's `runs/start` and its
 * embedder reach the store. The memory store is the C0 binding; a durable one has the same shape.
 */
import {
  type CallOptions,
  type Digest,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";

/** A definition as `runs/start` names it: by digest, by tag name, or inline (stored first). */
export type DefinitionRef =
  | { readonly digest: Digest }
  | { readonly tag: string }
  | { readonly inline: Readonly<Record<string, unknown>> };
/** A stored definition: its digest and a deep-frozen copy of its stored canonical text. */
export interface StoredDefinition {
  readonly digest: Digest;
  readonly document: Readonly<Record<string, unknown>>;
}
export interface DefinitionStore {
  /** Stores `document` under its digest; a document already stored keeps its first stored text. */
  put(document: unknown, options?: CallOptions): Promise<Result<StoredDefinition, Refusal>>;
  get(digest: Digest, options?: CallOptions): Promise<StoredDefinition | undefined>;
  /** Moves `name` to `to` only if it points at `expected` now (`null`: the name is new). */
  tag(
    name: string,
    to: Digest,
    expected: Digest | null,
    options?: CallOptions,
  ): Promise<Result<Digest, Refusal>>;
  /** The digest `name` points at now, if any. */
  pointer(name: string, options?: CallOptions): Promise<Digest | undefined>;
}

const NAME = /^\S{1,256}$/u;
const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const x of Object.values(v)) {
      freeze(x);
    }
    Object.freeze(v);
  }
  return v;
};
/** A fresh frozen copy of the stored text, so no caller shares or changes what was stored. */
const parsed = (d: Digest, text: string): StoredDefinition =>
  freeze({ digest: d, document: JSON.parse(text) as Record<string, unknown> });

/** The C0 definitions store, in process memory. */
export function memoryDefinitions(): DefinitionStore {
  const texts = new Map<Digest, string>();
  const names = new Map<string, Digest>();
  return Object.freeze({
    put(document: unknown) {
      const isDocument =
        typeof document === "object" && document !== null && !Array.isArray(document);
      const text = isDocument ? canonicalize(document) : undefined;
      const d = isDocument ? digest(document) : undefined;
      if (!text?.ok || !d?.ok) {
        return Promise.resolve(
          err(refusal("definition_invalid", "a definition is one canonical JSON object")),
        );
      }
      if (!texts.has(d.value)) {
        texts.set(d.value, text.value);
      }
      return Promise.resolve(ok(parsed(d.value, texts.get(d.value) as string)));
    },
    get(d: Digest) {
      const text = texts.get(d);
      return Promise.resolve(text === undefined ? undefined : parsed(d, text));
    },
    tag(name: string, to: Digest, expected: Digest | null) {
      if (!NAME.test(name) || !texts.has(to)) {
        return Promise.resolve(
          err(refusal("not_found", "a tag names a stored definition", ["digest"])),
        );
      }
      if ((names.get(name) ?? null) !== expected) {
        return Promise.resolve(
          err(refusal("conflict", "the name no longer points at the expected digest", ["name"])),
        );
      }
      names.set(name, to);
      return Promise.resolve(ok(to));
    },
    pointer: (name: string) => Promise.resolve(names.get(name)),
  });
}

/** The stored definition `ref` names; an inline one is stored first. */
export async function resolveDefinition(
  store: DefinitionStore,
  ref: DefinitionRef,
  options?: CallOptions,
): Promise<Result<StoredDefinition, Refusal>> {
  if ("inline" in ref) {
    return store.put(ref.inline, options);
  }
  const d = "digest" in ref ? ref.digest : await store.pointer(ref.tag, options);
  const found = d === undefined ? undefined : await store.get(d, options);
  return found
    ? ok(found)
    : err(refusal("not_found", "no stored definition has this digest or tag", ["definition"]));
}
