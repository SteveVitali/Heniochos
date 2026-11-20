// The context part's smallest adopter (spec §9.1, standalone adoption): assemble, then compact a
// synthetic transcript, with no kernel and no compose. A hand-rolled loop keeps its own ledger and
// content store; here testkit's fake ledger and a memory store play them (support.ts). The kit's S2
// runs it on testkit's bare loop, and the docs page shows this file as it is.
import type { ContextCompactionRecordedBody } from "@heniochos/contracts/harness";
import type { KitAdoption } from "@heniochos/testkit";
import { createCompactionChain, createStatePort, summarizeOldest } from "@heniochos/context";
import { COUNTER } from "./fixtures/assembly.fixture.js";
import { WINDOW_TOKENS } from "./fixtures/state.fixture.js";
import { assembler, must, observe, scenarioRun } from "./state-pres.js";
import { RUN, fx } from "./support.js";

/** One compaction of a long synthetic transcript, and the next request's history it leaves. */
export async function compactTranscript() {
  const h = await scenarioRun();
  for (let n = 1; n <= 24; n += 1) {
    const text = (s: string) => h.r.text(`${s} ${n}: `.padEnd(1_600, "."));
    await h.r.fixture([fx.requested(n, "main")]);
    await h.r.fixture([fx.completed(n, await text("I read the next file"))]);
    await h.r.fixture([fx.settled(n, await text("the file's contents"))]);
  }
  // The real state port renders the block; the chain places it after the receipt.
  const state = must(
    createStatePort({}, { content: (a) => h.r.store.content(a), counter: COUNTER }),
  );
  const chain = must(
    createCompactionChain(
      {
        components: [summarizeOldest("compact-1")],
        window: WINDOW_TOKENS,
        lineage: "lineage-1",
        origin: RUN,
      },
      { ...h.r.store, counter: COUNTER, state },
    ),
  );
  const obs = await observe(h);
  const need = must(chain.needs(obs));
  if (!need) {
    throw new Error("the transcript does not reach the trigger");
  }
  const lineage = await h.r.events();
  const done = must(await chain.finish(must(chain.plan(obs, need, lineage)), { lineage }));
  await h.r.fixture([done.draft]);
  await h.r.fixture([fx.step(1)]);
  const next = must(await assembler(h)(await h.r.events()));
  const history = next.chunks.filter((c) => c.segment.tier === "history");
  return {
    record: done.body as ContextCompactionRecordedBody,
    history: history.map((c) => new TextDecoder().decode(c.bytes)),
  };
}

export async function adopt(): Promise<KitAdoption> {
  const { record } = await compactTranscript();
  if (record.outcome !== "applied" || record.stateCarrier !== "immediate") {
    throw new Error("the synthetic transcript was not compacted with its state block");
  }
  // The loop's own requests pass through unchanged: the adoption is the compaction above.
  return { attach: { beforeModel: (request) => Promise.resolve(request) } };
}
