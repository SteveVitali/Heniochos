/**
 * P-live (SD-069; ADR-156; spec §5.1; R2 §6.3; REQ-RUN-241, REQ-POS-1007), C0 slice: the in-process
 * fan-out of one ledger. It is not stored and holds no fact of its own:
 * - **After commit.** A committed event reaches a view only once its commit has returned: P-live
 *   reads it through the reader after the ledger's commit wake-up, never from the writer.
 * - **Positions.** Turn state, pending approvals and steering inputs are ledger events, so a view
 *   sees each with its per-run position, and a view resumed from a position replays the committed
 *   events after it, in order, and nothing else.
 * - **Ephemeral deltas.** Only a kind the registry declares ephemeral is published, never appended,
 *   and each delta carries the committed position it follows, delivered after that event. Deltas are
 *   kept nowhere, so a resumed view never sees one again.
 * Cross-process delivery (a wake-up followed by a cursor read on Postgres) is C1.
 */
import {
  type EventEnvelope,
  type EventSeq,
  type JsonValue,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { LedgerReader, ProjectionDeclaration } from "@heniochos/contracts/run";
import type { Wake } from "./ledger.js";
import type { KindRegistry } from "./registry.js";

/** P-live's declaration: every committed kind plus ephemeral deltas, no rows, delivered after commit. */
export const LIVE_DECLARATION: ProjectionDeclaration = Object.freeze({
  id: "P-live",
  schemaVersion: 1,
  sources: "all",
  ephemeral: true,
  drops: Object.freeze([]),
  maxLagMs: 100,
  rows: "none",
  update: "after-commit",
} as const);
/** An ephemeral delta: a kind the registry declares ephemeral, and its body. */
export interface LiveDelta {
  readonly kind: string;
  readonly payload: JsonValue;
}
/** What a view receives: a committed event, or a delta tagged with the committed position it follows. */
export type LiveItem =
  | { readonly kind: "event"; readonly event: EventEnvelope }
  | { readonly kind: "delta"; readonly after: number; readonly delta: LiveDelta };
/** The ledger P-live serves: its reader, its registry and its commit wake-ups. */
export interface LiveSource {
  readonly reader: LedgerReader;
  readonly registry: KindRegistry;
  onCommit(listener: (wake: Wake) => void): () => void;
}
export interface Live {
  readonly declaration: ProjectionDeclaration;
  /** Delivers `run`'s committed events after `from` (default 0), then each later commit and delta in order; returns the unsubscribe function. */
  subscribe(
    run: RunRef,
    listener: (item: LiveItem) => void,
    options?: { readonly from?: number },
  ): () => void;
  /** Delivers an ephemeral delta to the run's current views, tagged with the run's committed head, and keeps it nowhere. */
  publish(run: RunRef, delta: LiveDelta): Promise<Result<{ readonly after: number }, Refusal>>;
  /** Resolves once every delivery queued so far has run. */
  idle(): Promise<void>;
  close(): void;
}
interface View {
  readonly run: RunRef;
  readonly listener: (item: LiveItem) => void;
  cursor: number;
  queue: Promise<void>;
}

/** P-live over one ledger. */
export function createLive(source: LiveSource): Live {
  const views = new Map<string, Set<View>>();
  const heads = new Map<string, number>();
  const send = (v: View, item: LiveItem) => {
    try {
      v.listener(item);
    } catch {
      /* a view's listener never affects another view or the ledger */
    }
  };
  const drain = async (v: View, until?: number) => {
    for await (const event of source.reader.events(v.run, {
      after: v.cursor as EventSeq,
      ...(until === undefined ? {} : { until: until as EventSeq }),
    })) {
      v.cursor = event.seq;
      send(v, { kind: "event", event });
    }
  };
  const enqueue = (v: View, task: () => Promise<void>) => {
    v.queue = v.queue.then(task).catch(() => undefined);
  };
  const unsubscribe = source.onCommit((wake) => {
    if (wake.stream.kind !== "run") {
      return;
    }
    const id = wake.stream.ref.run;
    heads.set(id, Math.max(heads.get(id) ?? 0, wake.head.seq));
    for (const v of views.get(id) ?? []) {
      enqueue(v, () => drain(v, wake.head.seq));
    }
  });
  return {
    declaration: LIVE_DECLARATION,
    subscribe(run, listener, options = {}) {
      const v: View = {
        run,
        listener,
        cursor: Math.max(0, Math.floor(options.from ?? 0)),
        queue: Promise.resolve(),
      };
      const set = views.get(run.run) ?? new Set<View>();
      views.set(run.run, set);
      set.add(v);
      enqueue(v, () => drain(v));
      return () => void set.delete(v);
    },
    async publish(run, delta) {
      const kind = source.registry.get(delta?.kind);
      if (!kind) {
        return err(refusal("kind_unknown", "a delta's kind is a registered kind", ["kind"]));
      }
      if (kind.durability !== "ephemeral") {
        return err(
          refusal(
            "kind_not_ephemeral",
            `${delta.kind} is durable: it is appended to the ledger, never published as a delta`,
            ["kind"],
          ),
        );
      }
      const after = Math.max(heads.get(run.run) ?? 0, (await source.reader.head(run)).seq);
      heads.set(run.run, after);
      for (const v of views.get(run.run) ?? []) {
        enqueue(v, async () => {
          if (v.cursor < after) {
            await drain(v, after);
          }
          send(v, { kind: "delta", after, delta });
        });
      }
      return ok({ after });
    },
    idle: async () =>
      void (await Promise.all([...views.values()].flatMap((s) => [...s].map((v) => v.queue)))),
    close: () => {
      unsubscribe();
      views.clear();
    },
  };
}
