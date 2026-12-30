// T105's fixture support (ADR-453), in LV-05's form (`lv05-fixture.ts`):
// - **`lv10Journal`:** the round journal's form at the tip, built in a per-test root and never copied:
//   LV-05's thirteen admissions (`lv05Journal`) and LV-05's four, each ended `completed` at zero, so
//   seventeen, and no LV-10 admission (ruling 4 for T105, point 7).
// - **`lv10Fixture`:** T101's fixture deps over that journal. Its replay answers a run's requests in the
//   form of T101e's measured runs (about four calls a run): a `read` of the case's harness file until the
//   request carries three tool results, then the final answer, so a run's natural end is its fourth call.
//   Each sent body is kept with its byte length.
import type { model } from "@heniochos/sdk";
import { NAME, answer } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import type { Lv01Job } from "./lv01.js";
import { fixtureDeps, usd } from "./lv01-fixture-support.js";
import { LV05_JOBS, lv05Input } from "./lv05.js";
import { lv05Journal } from "./lv05-fixture.js";

const ZERO = usd("0", 0);
/** The tool results a fixture run's request carries before its final answer. */
export const NATURAL_RESULTS = 3;

/** The round journal's form at the tip, in `root`: seventeen admissions, each ended as the round's. */
export async function lv10Journal(root: string) {
  const admission = await lv05Journal(root);
  for (const j of LV05_JOBS) {
    const plan = planLegJob(lv05Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    const step = async () => ({ cost: ZERO });
    await runLegJob(admitted, { ...admission, clock: () => 0, step });
  }
  return admission;
}

const text = (b: unknown) =>
  typeof b === "string" ? b : b instanceof Uint8Array ? new TextDecoder().decode(b) : "";
/** T101's fixture deps for `job` over LV-10's journal, each request answered in T101e's run form. */
export async function lv10Fixture(
  job: Lv01Job,
  o: { readonly exchange?: () => model.RecordedExchange } = {},
) {
  const tests = CASE_SET.cases.find((c) => c.id === job.case)?.tests.files ?? {};
  const read = { tool: "read", input: { path: Object.keys(tests)[0] } };
  let body = "";
  let n = 0;
  const next = () =>
    body.split('"tool_result"').length - 1 < NATURAL_RESULTS
      ? answer("", [{ ...read, id: `toolu_lv10_${String((n += 1))}` }])
      : answer("Done");
  const f = fixtureDeps(job, { exchange: o.exchange ?? next });
  const bodies: Record<string, unknown>[] = [];
  const sizes: number[] = [];
  const transport: typeof fetch = (input, init) => {
    body = text(init?.body);
    sizes.push(new TextEncoder().encode(body).byteLength);
    bodies.push(JSON.parse(body) as Record<string, unknown>);
    return f.deps.transport(input, init);
  };
  const admission = await lv10Journal(tempRoot("lv10-journal"));
  return { ...f, bodies, sizes, deps: { ...f.deps, transport, admission } };
}
