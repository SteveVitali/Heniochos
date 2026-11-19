/**
 * Public helpers over the X1 §2 identity model (SD-026; ADR-026). The shapes are derived from their
 * TypeBox sources (`src/sources/identity.ts`) into `generated/types.ts` and exported from the root;
 * this module adds what a schema cannot state: the generic id brand, the storage backend's
 * connection type and the rule that a terminal subject takes no further fact.
 */
import type { ControlRef, OpenSubject, RecoveryRef, StoreScope } from "./generated/types.js";

/** An opaque, bounded, content-free identifier of kind `K`. It is never authority. */
export type Id<K extends string> = string & { readonly identityKind: K };

/** An id qualified by the store scope it resolves in: a bare id never selects a global row. */
export interface ScopedId<K extends string> {
  readonly scope: StoreScope;
  readonly id: Id<K>;
}

/**
 * A store backend's connection (`storage.StorageConnection`; the backend half of what was
 * `StoreBinding`, whose public half is `identity.StoreScope`). It is bound once, at construction,
 * to exactly one scope, which cannot change between calls; its operations belong to the store
 * packages.
 */
export interface StorageConnection {
  readonly scope: StoreScope;
}

/**
 * A stream that may take a further fact: an open subject run, a control stream or a recovery
 * stream. A terminal subject is frozen and is never one; facts after its terminal event go to its
 * recovery stream.
 */
export type AppendTarget =
  | { readonly kind: "run"; readonly subject: OpenSubject }
  | { readonly kind: "control"; readonly ref: ControlRef }
  | { readonly kind: "recovery"; readonly ref: RecoveryRef };
