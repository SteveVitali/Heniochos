// The evals part's smallest adopter (spec §11.2, standalone adoption; ADR-100; ADR-292): testkit's
// bare loop, a hand-written loop, adopts the local-task runner with no kernel, composer or reference
// agent loaded. When the loop's run ends, the runner walks a fixture dataset version of two cases K = 2
// times over T92's stand-in seams (runner-support.ts): its engine, the custody stand-in that keys each
// task, the sealing store, the wake hint, the scoring-run opener and each case's reward-file verifier.
// The loop fails unless there is one trial per case and replicate with its identity, each trial holds
// exactly one recorded outcome of its scorer, each subject was sealed before its own scoring run
// opened, the aggregate equals T86's `aggregate` over the stored score records, and the identity
// closure passes `checkIdentityClosure`. The kit's S2 runs `adopt` on the bare loop.
import type { EvalsScoreRecorded, ScoreRecord } from "@heniochos/contracts/measurement";
import {
  type LocalTaskReport,
  type TrialRecord,
  aggregate,
  checkIdentityClosure,
  trialId,
} from "@heniochos/evals";
import type { KitAdoption, LoopSeams } from "@heniochos/testkit";
import { DECLARATION, world } from "./runner-support.js";

/** The adoption's own inputs: K for the runner, the K its checks expect, and a stored score to drop. */
export interface AdoptInputs {
  readonly replicates: number;
  readonly expected: number;
  readonly drop?: boolean;
}
type World = Awaited<ReturnType<typeof world>>;

/** Each check `report` fails, by name: none when the adoption holds. */
async function problems(w: World, report: LocalTaskReport, inputs: AdoptInputs) {
  const out: string[] = [];
  const want = w.fixture.cases.flatMap((c) =>
    Array.from({ length: inputs.expected }, (_, i) => `${c.id}#${i + 1}`),
  );
  const got = report.trials.map(({ identity: { trial, ...rest } }) =>
    trial === trialId(rest) ? `${rest.case}#${rest.replicate}` : "unidentified",
  );
  if (got.join() !== want.join()) {
    out.push("one trial per case and replicate, each with its identity");
  }
  const stored: TrialRecord[] = [];
  for (const [i, t] of report.trials.entries()) {
    const read = (await w.events(t.scoring.run))
      .filter((e) => e.kind === "evals.score.recorded")
      .map((e) => e.payload as EvalsScoreRecorded);
    const bodies = inputs.drop && i === 0 ? [] : read;
    if (
      bodies.length !== 1 ||
      !bodies.every((b) => ["scored", "not-scorable"].includes(b.outcome))
    ) {
      out.push(`${t.identity.trial} holds one recorded outcome of its scorer`);
    }
    const end = t.attempts.at(-1)?.terminal;
    const head = end && (await w.ledger.head(end.run));
    const opened = w.opened.find(
      (o) => (o.header.correlate as { trial?: string } | undefined)?.trial === t.identity.trial,
    );
    const cause = opened?.causes[0];
    if (!end || head?.seq !== end.seq || cause?.seq !== end.seq || cause.hash !== end.hash) {
      out.push(`${t.identity.trial}'s subject was sealed before its scoring run opened`);
    }
    if (t.attempts.some((a) => a.run.run === t.scoring.run.run)) {
      out.push(`${t.identity.trial}'s scoring run is separate from its subject`);
    }
    const results = bodies.map((b) => ({
      scorer: b.scorer,
      declaration: b.declaration,
      outcome: b.outcome === "scored" ? { kind: "scored", raw: b.value } : { kind: b.outcome },
    }));
    stored.push({ ...t.record, results: results as unknown as ScoreRecord[] });
  }
  if (JSON.stringify(aggregate(stored, [DECLARATION])) !== JSON.stringify(report.aggregate)) {
    out.push("the aggregate equals the counts recomputed from the stored score records");
  }
  if (!checkIdentityClosure(report.closure).ok) {
    out.push("the identity closure passes its check");
  }
  return out;
}

/** The adoption over `inputs`: the runner runs at the loop's end, and the loop fails unless every check holds. */
export function adoptWith(inputs: AdoptInputs): (seams: LoopSeams) => Promise<KitAdoption> {
  return async () => {
    const w = await world({ cases: 2, config: { replicates: inputs.replicates } });
    return {
      attach: {
        onEnd: async (result) => {
          if (result.outcome !== "completed") {
            throw new Error(`the loop ended ${result.outcome}`);
          }
          const report = await w.runner().run(w.version.version);
          const failed = await problems(w, report, inputs);
          if (failed.length > 0) {
            throw new Error(`the adoption fails: ${failed.join("; ")}`);
          }
        },
      },
    };
  };
}

/** The kit's S2 adoption: two cases, K = 2. */
export const adopt = adoptWith({ replicates: 2, expected: 2 });
