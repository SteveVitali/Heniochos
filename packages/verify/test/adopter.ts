// The verify part's smallest adopter (K6 §4.3, standalone adoption; spec §9.4): a hand-written loop,
// testkit's bare loop, with no kernel or composer, passes its finish through the completion gate
// before its terminal. When the model gives its final answer, the loop asks the gate about its finish
// candidate at its record's head. On an `allow` it presents the token to `admit` at the head the
// validation's own records left, and commits the drafts with its terminal; any other decision's drafts
// commit first, and the run fails. The validator runs under its own authority and placement (the
// stand-ins of `support.ts`, the `sandboxed-exec` path), never the loop's, and the gate reads its
// counters back from the record. The kit's S2 runs `adopt` on the bare loop.
import type { EventSeq } from "@heniochos/contracts";
import type { KitAdoption, LoopSeams } from "@heniochos/testkit";
import { createCompletionGate } from "@heniochos/verify";
import { RUN, candidate, receipt, taskOf, world } from "./support.js";

/** Attaches the gate to the bare loop's finish; the loop fails unless its finish was allowed and admitted. */
export function adopt(_seams: LoopSeams): KitAdoption {
  const w = world({ scripts: [{ code: 0, stdout: receipt(3, 0) }], durable: true });
  const head = async () => Math.max((await w.ledger.head(RUN)).seq, 1) as EventSeq;
  const gate = createCompletionGate(
    { task: taskOf(w.config) },
    { run: RUN, validator: w.command, snapshot: w.snapshot, head, history: w.ledger },
  );
  let admitted = false;
  return {
    attach: {
      afterModel: async (events) => {
        const calls = events.some((e) => e.type === "tool_call");
        if (events.at(-1)?.type !== "finish" || calls) {
          return;
        }
        const decision = await gate.beforeFinish(
          candidate({ reason: "answered", head: await head() }),
        );
        if (decision.kind !== "allow") {
          await w.facts.commit(decision);
          throw new Error(`the gate decided ${decision.kind}`);
        }
        const at = await gate.admit(decision.token, { head: await head() });
        await w.facts.commit(decision);
        admitted = at.ok && (await gate.state()).rounds === 1;
      },
      onEnd: async (result) => {
        if (result.outcome !== "completed" || !admitted) {
          throw new Error(`the loop ended ${result.outcome}, admitted ${String(admitted)}`);
        }
      },
    },
  };
}
