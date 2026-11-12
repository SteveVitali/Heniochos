# ADR-018: Streams, asynchrony and handles

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-129, REQ-DX-130 (shared decision SD-151)
- **Spec:** §12.6 text (the U1 conventions) and REQ-DX-129, REQ-DX-130; U1 C6, C7 (U1:417–566), U1:1381–1382

## Context

Streams, promises and handles must look the same in every part, and must be portable to Bun and Deno. No effect system or Node stream may reach a public signature.

## Decision

- **Types.** `EventStream<E> = AsyncIterable<E>`, where a stream with a terminal event includes that type in `E`, and `ByteStream = ReadableStream<Uint8Array>` (web streams).
- **Terminal events and release.** A terminal stream emits exactly one terminal event, last. Ending iteration early (`break` or `return()`) releases what the stream owns, as each API documents. An async generator's `finally` is the idiom the reference part uses.
- **Handles.** `Closable { close(): Promise<void> }`. `closable(release)` makes the idempotent close: `release` runs once, every call returns the first call's promise, and it doubles as `Symbol.asyncDispose` where the runtime defines it.
- **Asynchrony.** Asynchronous APIs are plain promises. Decisions and folds are synchronous, total and pure. The only callbacks are observer registrations, which return an unsubscribe function.
- **The property evidence.** An API report over the built `dist/index.d.ts` (a fixture report in the package's tests, made with the TypeScript compiler API) asserts two things. No public signature reaches TypeBox, zod, Effect, fp-ts, rxjs, `node:stream` or `node:events`; web streams are allowed. The only exports that return promises are the two waiting helpers, `abortable` and `settleOnAbort`. A leaky fixture shows that the report catches each case. REQ-DX-129 is a NONE (property) row: it closes at fixture-verified, is re-read on LV-11 over the composed build, and is listed as not live-verified.

## Consequences

- T6's API reports replace the fixture report as the build's own, and the rule carries over unchanged.
- Backpressure is pull; a producer never buffers unboundedly ahead of its consumer.

## Alternatives considered

- Node streams or event emitters: they are not portable and they reach the public types.
- Observables or Effect: they impose a runtime on adopters (F9).

## Revisit trigger

T6's API reports land, or a runtime the matrix adds lacks `Symbol.asyncDispose` or web streams.
