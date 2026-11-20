// The summariser on the bare loop (K2:781; T76a; ADR-254): `summarize-oldest` with its role bound,
// the loop making the call itself from the chain's request, answered by a recorded summariser fixture.
// The kit's S2 runs it, and the docs page shows this file as it is.
import type { ContextCompactionRecordedBody } from "@heniochos/contracts/harness";
import {
  createCompactionChain,
  createStatePort,
  pendingSummary,
  summarizeOldest,
} from "@heniochos/context";
import { COUNTER } from "./fixtures/assembly.fixture.js";
import { WINDOW_TOKENS } from "./fixtures/state.fixture.js";
import { onTemplate } from "./fixtures/summary.fixture.js";
import { assembler, must, observe, scenarioRun } from "./state-pres.js";
import { RUN, fx } from "./support.js";

/** One summarising compaction of a long synthetic transcript, and the request the loop sent for it. */
export async function summariseTranscript() {
  const h = await scenarioRun();
  for (let n = 1; n <= 24; n += 1) {
    await h.r.fixture([fx.requested(n, "main")]);
    await h.r.fixture([fx.completed(n, await h.r.text(`step ${n}: `.padEnd(1_600, ".")))]);
  }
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
        summariser: { role: "compaction" },
      },
      { ...h.r.store, counter: COUNTER, state },
    ),
  );
  const obs = await observe(h);
  const plan = must(chain.plan(obs, must(chain.needs(obs)) ?? never(), await h.r.events()));
  // The loop's own call: the chain's request rendered, with its output cap, then the recorded reply.
  const request = chain.summaryRequest(plan) ?? never();
  await h.r.fixture([fx.step(1)]);
  const sent = must(await assembler(h, { request: request.assembly })(await h.r.events()));
  await h.r.fixture([fx.requested(90, "compaction")]);
  await h.r.fixture([fx.completed(90, await h.r.text(onTemplate({ Goal: "Read 24 files." })))]);
  const lineage = await h.r.events();
  const summary = pendingSummary(lineage) ?? never();
  const done = must(await chain.finish(plan, { lineage, summary }));
  return { request, sent, record: done.body as ContextCompactionRecordedBody };
}
function never(): never {
  throw new Error("the transcript does not reach a summarising compaction");
}
