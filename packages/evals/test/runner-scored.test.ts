// FIX.18's one seam in `evals` (ADR-433; deliverable 3): `LocalTaskDeps.scored`, asked before a
// trial's scoring run is opened. Over runner-support.ts's stand-ins, a second runner whose starts
// are answered from the first runner's (ADR-357's replay) reads each trial's earlier score back
// from its scoring run, opening none; an answered run whose score is not that subject's is refused
// `score_unreadable`; an answer of none scores the trial in a new scoring run, as with the member
// absent.
import type { RunRef } from "@heniochos/contracts";
import type { EngineRequest, EngineResponse } from "@heniochos/contracts/engine";
import type { ScoringSubject } from "@heniochos/contracts/measurement";
import { type LocalTaskDeps, type LocalTaskReport, createLocalTaskRunner } from "@heniochos/evals";
import { describe, expect, it } from "vitest";
import { codeOf } from "./runner-cases.js";
import { SCOPE, world } from "./runner-support.js";

type World = Awaited<ReturnType<typeof world>>;
/** `w`'s deps, each start answered from the first start of its operation, with `scored`. */
function replaying(w: World, first: Map<string, RunRef>, scored?: LocalTaskDeps["scored"]) {
  const engine: LocalTaskDeps["engine"] = {
    call: (c, r, o) => w.deps.engine.call(c, r, o),
    bind(credential) {
      const bound = w.deps.engine.bind(credential);
      return async (request: EngineRequest, options): Promise<EngineResponse> => {
        const id = (request.params as { operationId: string }).operationId;
        const run = first.get(id);
        if (run) {
          const receipt = { accepted: {}, result: { run }, targets: [], replayed: true };
          const result = { class: "success", receipt };
          return { jsonrpc: "2.0", id: request.id, result } as unknown as EngineResponse;
        }
        const answer = await bound(request, options);
        const made = (answer as { result?: { receipt?: { result?: { run?: RunRef } } } }).result;
        first.set(id, made?.receipt?.result?.run as RunRef);
        return answer;
      };
    },
  };
  return { ...w.deps, engine, ...(scored ? { scored } : {}) };
}
/** The scoring run the stand-in opened for `subject`'s terminal. */
const earlier =
  (w: World) =>
  async ({ subject }: ScoringSubject): Promise<RunRef | undefined> => {
    const at = w.opened.findIndex(({ causes: [c] }) => {
      const run = c?.stream.ref as RunRef | undefined;
      return run?.run === subject.terminal.run.run && c?.seq === subject.terminal.seq;
    });
    return at < 0 ? undefined : ({ scope: SCOPE, run: `run-scoring-${at + 1}` } as RunRef);
  };
const scoringRuns = (r: LocalTaskReport) => r.trials.map((t) => t.scoring.run.run);

describe("evals: the scored seam (FIX.18; ADR-433)", () => {
  it("reads each trial's earlier score back from its scoring run, opening none", async () => {
    const w = await world();
    const first = new Map<string, RunRef>();
    const one = await createLocalTaskRunner(w.config, replaying(w, first)).run(w.version.version);
    const opened = w.opened.length;
    const deps = replaying(w, first, earlier(w));
    const two = await createLocalTaskRunner(w.config, deps).run(w.version.version);
    expect([w.opened.length, opened]).toEqual([9, 9]);
    expect(scoringRuns(two)).toEqual(scoringRuns(one));
    expect(two.trials.map((t) => t.record)).toEqual(one.trials.map((t) => t.record));
    expect(two.aggregate).toEqual(one.aggregate);
    // The read-back attempt carries the run's own records: its score and the verifier's start.
    expect(two.trials.map((t) => [t.scoring.score, t.scoring.started])).toEqual(
      one.trials.map((t) => [t.scoring.score, t.scoring.started]),
    );
  });

  it("refuses score_unreadable when the answered run's score is not the subject's", async () => {
    const w = await world();
    const first = new Map<string, RunRef>();
    await createLocalTaskRunner(w.config, replaying(w, first)).run(w.version.version);
    const wrong = async () => ({ scope: SCOPE, run: "run-scoring-1" }) as RunRef;
    const runner = createLocalTaskRunner(w.config, replaying(w, first, wrong));
    expect(await codeOf(() => runner.run(w.version.version))).toBe("score_unreadable");
  });

  it("scores a trial in a new scoring run when the seam answers none", async () => {
    const w = await world();
    const first = new Map<string, RunRef>();
    await createLocalTaskRunner(w.config, replaying(w, first)).run(w.version.version);
    const none = async () => undefined;
    const two = await createLocalTaskRunner(w.config, replaying(w, first, none)).run(
      w.version.version,
    );
    expect([w.opened.length, two.trials.every((t) => t.record.results.length === 1)]).toEqual([
      18,
      true,
    ]);
  });
});
