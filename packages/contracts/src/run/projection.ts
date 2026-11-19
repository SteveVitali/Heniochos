/**
 * The projection contract (SD-069; ADR-156; spec §5.1, §2.6; R2 §6.2; REQ-RUN-109, REQ-RUN-240,
 * REQ-RUN-242, REQ-RUN-446). A projection is a rebuildable view of committed ledger events and never
 * a source of truth. Its reducer is pure and reads only its recorded inputs, the event and the row it
 * produced before, so a rebuild from empty equals the incrementally maintained rows; a schema change
 * means a rebuild, never a migration of rows. `ledger` runs projections (per-run cursors, idempotent
 * upserts, `assertRebuildEqualsIncremental`); `context`, the kernel, `effects` and `evals` implement
 * their reducers on this one contract, and every runner applies an event through `projectEvent`.
 */
import type { EventEnvelope, ProjectionDeclaration } from "../generated/types.js";

/** A projection: its declaration and its pure reducer over one run's events in position order. */
export interface Projection<Row = unknown> {
  readonly declaration: ProjectionDeclaration;
  /** The row `event` updates within its run: `""` (the default) for one row per run, else its step or trial key. */
  key?(event: EventEnvelope): string;
  /** The row after `event`, from `current` (none yet: `undefined`); `undefined` leaves the row as it is. It reads nothing but its arguments. */
  apply(event: EventEnvelope, current: Row | undefined): Row | undefined;
}

/**
 * One committed event through `projection`, as every runner applies it: an event of a kind it does
 * not consume changes nothing, and its declared drops are removed before the reducer sees it, so a
 * dropped field reads as absent. Returns the row key and the new row, or `undefined` for no change.
 */
export function projectEvent<Row>(
  projection: Projection<Row>,
  event: EventEnvelope,
  current: (key: string) => Row | undefined,
): { readonly key: string; readonly row: Row } | undefined {
  const { sources, drops } = projection.declaration;
  if (sources !== "all" && !sources.includes(event.kind)) {
    return undefined;
  }
  const seen =
    drops.length === 0
      ? event
      : (Object.fromEntries(
          Object.entries(event).filter(([field]) => !(drops as readonly string[]).includes(field)),
        ) as EventEnvelope);
  const key = projection.key?.(seen) ?? "";
  const row = projection.apply(seen, current(key));
  return row === undefined ? undefined : { key, row };
}
