// Adopting the `evals` part's measurement records with no other Heniochos part (spec §11.2's
// standalone adoption, T86's slice): when a hand-rolled loop's run ends, the loop scores the frozen
// run with its own scorer under a binary, gating declaration. It reads the run's events and never
// writes one: the score goes to the scoring run's sink (here an in-memory one) as
// `evals.score.recorded`, the aggregate counts the trial, and every run-stream record reads the same
// before and after. No kernel, composer or server is loaded. Then `local-task.ts` runs the part's
// local-task runner over a dataset version with hand-rolled seams, and the loop fails unless its
// trials, their separate scoring runs, the aggregate and the identity closure all hold.
import { type Digest, type EventRef, type ImmutableRef, digest } from "@heniochos/contracts";
import type { ScorerDeclaration, Scorer, ScoringSubject } from "@heniochos/contracts/measurement";
import type { AppendReceipt, EventDraft, EventSink, LedgerReader } from "@heniochos/contracts/run";
import {
  MEASUREMENT_SCHEMAS,
  aggregate,
  createMeasurement,
  declarationDigest,
} from "@heniochos/evals";
import { runLocalTask } from "./local-task.js";

/** The loop's scorer: did the run end `completed`? */
const DECLARATION: ScorerDeclaration = {
  scorer: { id: "examples-evals#endedCompleted", version: "1.0.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const CASE: ImmutableRef = {
  schema: { id: "heniochos/case@1", digest: `sha256:${"c".repeat(64)}` },
  digest: `sha256:${"1".repeat(64)}`,
};

/** Every event of the run, each by its digest. */
async function snapshot(reader: LedgerReader, run: EventRef["run"]): Promise<string> {
  const out: string[] = [];
  for await (const e of reader.events(run)) {
    const d = digest(e);
    out.push(d.ok ? d.value : "unhashable");
  }
  return out.join();
}

/** Reads the terminal event and scores whether the run completed. */
function scorerOver(reader: LedgerReader, address: Digest): Scorer {
  return {
    identity: { kind: DECLARATION.scorer.id, version: DECLARATION.scorer.version },
    async score(subject) {
      const end = await reader.get(subject.subject.terminal);
      const outcome = (end?.payload as { readonly outcome?: string } | undefined)?.outcome;
      return {
        kind: "scored",
        target: subject.case,
        scale: { schema: MEASUREMENT_SCHEMAS.declaration, digest: address },
        raw: { kind: "assertion", value: outcome === "completed" },
        evidence: end ? [{ stream: end.stream, seq: end.seq, hash: end.hash }] : [],
      };
    },
  };
}

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export function adopt(seams: { readonly reader: LedgerReader }): {
  readonly attach: { onEnd(result: { readonly terminal: EventRef }): Promise<void> };
} {
  const scoring: EventDraft[] = [];
  const sink: EventSink = {
    append: async (group): Promise<AppendReceipt> => {
      scoring.push(...group);
      const head = { kind: "committed", seq: scoring.length, hash: `sha256:${"0".repeat(64)}` };
      return {
        head,
        commit: "scoring-commit",
        first: scoring.length,
        last: scoring.length,
      } as unknown as AppendReceipt;
    },
  };
  const measurement = createMeasurement(
    { declarations: [DECLARATION] },
    { reader: seams.reader, sink },
  );
  return {
    attach: {
      onEnd: async ({ terminal }) => {
        const before = await snapshot(seams.reader, terminal.run);
        const address = declarationDigest(DECLARATION);
        const subject = {
          trial: {
            scope: terminal.run.scope,
            trial: "trial-1",
            subject: terminal.run,
            scoring: [],
          },
          case: CASE,
          subject: { run: terminal.run, terminal },
          evidence: [],
        } as unknown as ScoringSubject;
        const record = await measurement.score(
          scorerOver(seams.reader, address.ok ? address.value : CASE.digest),
          subject,
        );
        await measurement.record(record, terminal);
        const [counts] = aggregate(
          [
            {
              trial: "trial-1",
              case: "case-1",
              replicate: 1,
              attempt: 1,
              cause: "subject",
              answered: true,
              results: [record],
            },
          ],
          [DECLARATION],
        );
        const problems = [
          record.outcome.kind === "scored" ? "" : `the score is ${record.outcome.kind}`,
          scoring.map((d) => d.kind).join() === "evals.score.recorded"
            ? ""
            : "a draft other than the score",
          counts?.denominator === 1 && counts.passRate === 1
            ? ""
            : "an aggregate that did not count the pass",
          (await snapshot(seams.reader, terminal.run)) === before
            ? ""
            : "a run-stream record changed",
        ].filter((problem) => problem !== "");
        if (problems.length) {
          throw new Error(problems.join("; "));
        }
        await runLocalTask();
      },
    },
  };
}
