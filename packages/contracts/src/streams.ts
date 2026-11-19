/**
 * Asynchrony, streams and handles (REQ-DX-129, REQ-DX-130; SD-151; ADR-018; U1 C6, C7).
 * - Asynchronous APIs are plain promises; decisions and folds are synchronous, total, pure
 *   functions; no effect system appears in a public signature; callbacks only for observer
 *   registration, which returns an unsubscribe function.
 * - Event streams are `AsyncIterable`; byte streams are web `ReadableStream<Uint8Array>`; no Node
 *   stream or event emitter appears in a public type.
 * - A stream that ends with a terminal event says so in its element type and emits exactly one,
 *   last. Ending iteration early (`break`, `return()`) releases what the stream owns, as each API
 *   documents. Backpressure is pull: a producer never buffers unboundedly ahead of its consumer.
 * - A long-lived handle has an idempotent `close()`, and `Symbol.asyncDispose` where defined.
 */

/** An event stream, pulled with `for await`; a stream with a terminal event includes its type in `E`. */
export type EventStream<E> = AsyncIterable<E>;

/** A byte stream. */
export type ByteStream = ReadableStream<Uint8Array>;

export interface Closable {
  /** Releases the handle; every call after the first returns the first call's promise. */
  close(): Promise<void>;
}

/** An idempotent `close` over `release`, which runs once; also the handle's `Symbol.asyncDispose`. */
export function closable(release: () => void | Promise<void>): Closable {
  let closing: Promise<void> | undefined;
  const close = (): Promise<void> => (closing ??= Promise.resolve().then(release));
  const handle: Closable = { close };
  if (typeof Symbol.asyncDispose === "symbol") {
    Object.defineProperty(handle, Symbol.asyncDispose, { value: close });
  }
  return handle;
}
