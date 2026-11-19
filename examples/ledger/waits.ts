// Adopting the C0 persisted wait with `@heniochos/ledger` alone: no kernel, reference UI, hosted engine
// or channel adapter. A hand-rolled loop reaches a durable boundary while it waits for a timer, records
// the wait on its run (`ledger.run.suspended`, the deadline as an instant and its counters) and
// releases the run's lease; its process can then exit. Later, a fresh reader folds the wait from the
// store alone, the listing shows the run once the timer is due, and the start-up sweep hands it back to
// the loop's own resume, which takes the run's lease and fence. Nothing waits in memory meanwhile.
import {
  type MemoryStoreConfig,
  createLedger,
  createMemoryStore,
  createSweeper,
  readWaits,
  runIds,
  suspendedDraft,
  uuidv7,
} from "@heniochos/ledger";

/** The wait a loop records, its resume, and what a later process reads back. */
export async function timerWait(): Promise<{
  readonly due: string;
  readonly before: string;
  readonly after: string;
  readonly resumed: number;
}> {
  let now = Date.parse("2026-11-01T00:00:00.000Z");
  const clock = { now: () => now };
  const ids = runIds(uuidv7({ clock }));
  const scope = {
    deployment: "local",
    tenant: "local",
    store: "local",
    storeEpoch: 0,
  } as MemoryStoreConfig["scope"];
  const store = createMemoryStore({ scope }, { clock });
  const producers = [{ part: "_app" }];
  const ledger = createLedger({}, { store, clock });
  const header = {
    conversation: ids.conversation(),
    principal: "unknown",
    participantClass: "native",
    start: "started",
  } as Parameters<typeof ledger.createRun>[0];
  const run = await ledger.createRun(header, producers);
  if (!run.ok) {
    throw new Error(`the run's header was refused: ${run.error.code}`);
  }
  // The loop's boundary: one timer, due in an hour, and the counters it has spent so far.
  const due = new Date(now + 3_600_000).toISOString();
  const wait = suspendedDraft(
    {
      waits: [
        {
          id: "wake-at-due",
          source: { kind: "timer", at: due },
          tier: "wait",
          ttl: { kind: "held" },
        },
      ] as never,
      counters: { activeMs: 1_200, steps: 1, modelCalls: 1, effects: 0 } as never,
    },
    { clock },
  );
  if (!wait.ok) {
    throw new Error(`the wait was refused: ${wait.error.code}`);
  }
  await run.value.append([wait.value]);
  await run.value.lease.release();
  // A later process: the store alone says what the run waits on, and the sweep resumes it once due.
  const fresh = createLedger({}, { store, clock });
  const before = (await readWaits(fresh.reader, run.value.run, now)).waits[0]?.state ?? "missing";
  now += 3_600_000;
  const after = (await readWaits(fresh.reader, run.value.run, now)).waits[0]?.state ?? "missing";
  // The loop's own resume: it takes the run's lease and fence, then continues from the folded state.
  const resume = async (r: Parameters<typeof fresh.acquire>[0]) => {
    const t = await fresh.acquire(r, producers);
    return t.ok
      ? ({ kind: "resumed", writer: t.value.writer } as const)
      : ({ kind: "refused", code: t.error.code } as const);
  };
  const sweeper = createSweeper({ ledger: fresh, clock, resume });
  const report = await sweeper.sweep({ limit: 8 });
  return { due, before, after, resumed: report.advanced };
}

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop): the loop runs as it would, and when it ends the wait has outlived its writer and resumed once. */
export async function adopt<S>(loop: {
  readonly sink: S;
}): Promise<{ readonly sink: S; readonly attach: { onEnd(): Promise<void> } }> {
  return {
    sink: loop.sink,
    attach: {
      async onEnd() {
        const r = await timerWait();
        if (r.before !== "pending" || r.after !== "due" || r.resumed !== 1) {
          throw new Error(`the persisted wait did not resume once: ${JSON.stringify(r)}`);
        }
      },
    },
  };
}
