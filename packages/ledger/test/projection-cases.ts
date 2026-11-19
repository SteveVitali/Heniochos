// The ledger kit's T38 cases (deliverable 7), for T72's kit: the projection runner over the memory
// store, P-search's rebuild check under the SD-187 wrapper, and P-live after commit. They run in the
// package suite (projection.test.ts) until T72's kit takes them, and import only public entry points
// and the shared fixtures.
import type { Scenario } from "@heniochos/testkit";
import {
  LIVE_DECLARATION,
  type LiveItem,
  SEARCH_PROJECTION,
  assertRebuildEqualsIncremental,
  createLedger,
  createLive,
  createMemoryProjectionStore,
  createMemoryStore,
  createProjector,
  ledgerFeed,
  perturbFeed,
} from "@heniochos/ledger";
import { SCOPE, append, open, requested, twoRuns } from "./fixtures/projection.fixture.js";

const rows = async (p: { rows(): Promise<readonly unknown[]> }) => JSON.stringify(await p.rows());

/** T38's projection cases (REQ-RUN-109, -240, -241, -242; SD-187). */
export const LEDGER_PROJECTION_CASES: readonly Scenario[] = [
  {
    id: "projects-under-redelivery-and-reordering-as-one-in-order-pass",
    run: async () => {
      const ledger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }) });
      const followed = createProjector(SEARCH_PROJECTION, {
        reader: ledger.reader,
        store: createMemoryProjectionStore(),
      });
      const stop = followed.follow(ledger);
      const runs = await twoRuns(ledger);
      await followed.idle();
      stop();
      const inOrder = createProjector(SEARCH_PROJECTION, {
        reader: ledger.reader,
        store: createMemoryProjectionStore(),
      });
      await inOrder.consume(ledgerFeed(ledger.reader, runs));
      const faulted = createProjector(SEARCH_PROJECTION, {
        reader: ledger.reader,
        store: createMemoryProjectionStore(),
      });
      await faulted.consume(
        perturbFeed(ledgerFeed(ledger.reader, runs), {
          redeliver: (_e, i) => i % 3,
          reorderWindow: 4,
        }),
      );
      const checked = await assertRebuildEqualsIncremental(followed, runs, ledger.reader);
      return [
        {
          name: "a feed redelivered and reordered across two runs gives the rows of one in-order pass",
          holds: (await rows(faulted)) === (await rows(inOrder)),
        },
        {
          name: "the projection followed after each commit equals a rebuild from empty",
          holds:
            checked.runs === 2 &&
            checked.rows === 2 &&
            (await rows(followed)) === (await rows(inOrder)),
        },
      ];
    },
  },
  {
    id: "delivers-live-only-after-commit-with-tagged-deltas",
    run: async () => {
      const ledger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }) });
      const live = createLive(ledger);
      const w = await open(ledger);
      const seen: LiveItem[] = [];
      live.subscribe(w.run, (i) => seen.push(i));
      await append(w, [requested(1)]);
      const delta = await live.publish(w.run, {
        kind: "model.call.delta",
        payload: { call: 1, text: "fixture" },
      });
      await live.idle();
      const resumed: LiveItem[] = [];
      live.subscribe(w.run, (i) => resumed.push(i), { from: 2 });
      await live.idle();
      live.close();
      const last = seen.at(-1);
      return [
        {
          name: "P-live declares every committed kind and ephemeral deltas, with no rows",
          holds:
            LIVE_DECLARATION.sources === "all" &&
            LIVE_DECLARATION.ephemeral &&
            LIVE_DECLARATION.rows === "none",
        },
        {
          name: "a delta follows the committed position it is tagged with",
          holds:
            delta.ok &&
            delta.value.after === w.head.seq &&
            last?.kind === "delta" &&
            last.after === w.head.seq &&
            seen.at(-2)?.kind === "event",
        },
        {
          name: "a view resumed from a position replays committed events only",
          holds: resumed.length > 0 && resumed.every((i) => i.kind === "event" && i.event.seq > 2),
        },
      ];
    },
  },
];
