import "../no-network.js";
// T105c (ADR-459): LV-10's riders whose requests all stay in the replay, egress denied, the census empty;
// and `reissue`'s option, unset and set. The runs whose refused request crosses are in `lv10-broker.test.ts`.
import type { contractsModel } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { reissue } from "./seams.js";

describe("`reissue`'s one option (ruling 1 for T105c, point 5)", () => {
  /** A client whose every answer is a refusal; the call's types, how often it asked, and whether it ended by itself. */
  async function refusedCall(o: { readonly untilStopped?: true } | undefined, isStopped: boolean) {
    let asked = 0;
    const error = { type: "error", error: { class: "unknown", retryable: false } } as const;
    const client = {
      async *stream() {
        asked += 1;
        yield { type: "start" };
        yield error;
      },
    } as unknown as contractsModel.ModelClient;
    const stop = new AbortController();
    const wrapped = o ? reissue(2, o)(client) : reissue(2)(client);
    const types: string[] = [];
    const read = (async () => {
      for await (const e of wrapped.stream({} as never, {} as never, { signal: stop.signal })) {
        types.push(e.type);
      }
    })();
    let isEnded = false;
    void read.then(() => (isEnded = true));
    await new Promise((resolve) => setImmediate(resolve));
    const early = isEnded;
    if (isStopped) {
      stop.abort();
    }
    await read;
    return { asked, early, types };
  }

  it("unset, hands the run its last answer at once; set, holds it to the call's stop, which ends the call without it, or to the broker's bound", async () => {
    const answered = ["start", "error"];
    expect([
      await refusedCall(undefined, false),
      await refusedCall({ untilStopped: true }, true),
      await refusedCall({ untilStopped: true }, false),
    ]).toEqual([
      { asked: 3, early: true, types: answered },
      { asked: 3, early: false, types: [] },
      { asked: 3, early: false, types: answered },
    ]);
  });
});
