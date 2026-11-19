// A third party's part, checked by testkit's stage runner with no other Heniochos part loaded.
import {
  type KitAdoption,
  type LoopSeams,
  type StandaloneKit,
  admitForShipping,
  runStandalone,
} from "@heniochos/testkit";

/** The part: a hook that counts the model requests the loop makes. */
export function createRequestCounter(): KitAdoption & { readonly requests: () => number } {
  let n = 0;
  return { attach: { beforeModel: async (request) => ((n += 1), request) }, requests: () => n };
}

/** The adoption entry: the part, attached to the bare loop's seams. */
export const adopt = (_seams: LoopSeams): KitAdoption => createRequestCounter();

/** Its kit at C0. It gives S2 only, so S3 and S4 are not-run, and S0 and S1 wait on the CI side. */
export const kit: StandaloneKit = { part: "request-counter", tier: "C0", adopt };

/** Its report never ships while a stage its tier requires has not run. */
export async function check(): Promise<{ readonly status: string; readonly ships: boolean }> {
  const report = await runStandalone(kit, {
    subject: { version: "0.1.0", implDigest: `sha256:${"0".repeat(64)}` },
  });
  return { status: report.summary.status, ships: admitForShipping(report).ok };
}
