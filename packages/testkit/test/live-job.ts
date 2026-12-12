// One paid job under live-job control: GATE-LIVE-0's release, LV-10's admission, and its run.
import type { Money, Refusal } from "@heniochos/contracts";
import {
  type JobBook,
  type JobRecord,
  type JobRunDeps,
  admitJob,
  createJobBook,
  runJob,
} from "@heniochos/testkit";

const usd = (coefficient: string, scale = 0): Money => ({
  currency: "USD",
  amount: { coefficient, scale },
});
const KEY = "ANTHROPIC_API_KEY";

/** `present` says whether a credential is set, by name; `stopPaid` reads the STOP-PAID file. */
export async function liveJob(
  deps: Pick<JobRunDeps, "stopPaid" | "step"> & { present: (name: string) => boolean },
): Promise<{ book: JobBook; record?: JobRecord; refused?: Refusal }> {
  const book = createJobBook({ cap: usd("162") });
  book.release("GATE-LIVE-0", usd("27"), "release-g0");
  const admission = admitJob(
    {
      id: "LV-10",
      gate: "GATE-LIVE-0",
      authorization: "release-g0",
      credentials: [KEY],
      routeCredential: KEY,
      trials: 2,
      callsPerTrial: 3,
      callBounds: { inputTokens: 8192, outputTokens: 1024 },
      price: { inputPerMTok: usd("10", 2), outputPerMTok: usd("50", 2) },
      limits: { call: usd("1", 2), trial: usd("30", 2), job: usd("60", 2) },
      childEnvNames: ["PATH", "LANG"],
    },
    { book, present: deps.present, stopPaid: deps.stopPaid },
  );
  if ("kind" in admission) {
    return { book, refused: admission };
  }
  return { book, record: await runJob(admission, { book, ...deps }) };
}
