// T105's fixture support (ADR-453), in LV-05's form (`lv05-fixture.ts`):
// - **`lv10Journal`:** the round journal's form at the tip, built in a per-test root and never copied:
//   LV-05's thirteen admissions (`lv05Journal`) and LV-05's four, each ended `completed` at zero, so
//   seventeen, and no LV-10 admission (ruling 4 for T105, point 7).
// - **`lv10Fixture`:** T101's fixture deps over that journal. Its replay answers a run's requests in the
//   form of T101e's measured runs (about four calls a run): a `read` of the case's harness file until the
//   request carries three tool results, then the final answer, so a run's natural end is its fourth call.
//   Each sent body is kept with its byte length.
// - **`oneRun`, `refusing`, `cutMid`:** one run read back; a provider's error answer; and the mid-stream
//   cancel, whose wrapper ends the cut call in one of three forms (P8; worker ruling 2 for T105, point 3).
import { contracts, type contractsModel, type model } from "@heniochos/sdk";
import { NAME, answer, sessionOf } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { tempRoot } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type Lv01Hooks, type Lv01Job, eventsOf, type runLv01Job } from "./lv01.js";
import { fixtureDeps, usd } from "./lv01-fixture-support.js";
import { LV05_JOBS, lv05Input } from "./lv05.js";
import { lv05Journal } from "./lv05-fixture.js";
import { type Lv10Job, runLv10Job } from "./lv10.js";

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

/** The started job, which a hook reads once the run is under way. */
export interface Handle {
  h?: ReturnType<typeof runLv01Job>;
}
/** One run of `j` at fixture: its engine, the run, its records and the fixture's own reads. */
export async function oneRun(
  j: Lv10Job,
  o: {
    exchange?: () => model.RecordedExchange;
    hooks?: (h: Handle) => Lv01Hooks;
    deps?: object;
  } = {},
) {
  const f = await lv10Fixture(j, o.exchange ? { exchange: o.exchange } : {});
  const held: Handle = {};
  const deps = { ...f.deps, ...o.deps };
  held.h = contracts.unwrap(runLv10Job(j, deps, o.hooks?.(held)), "t105");
  const r = await held.h.result;
  const [e, run] = [r.engine as Captured, r.runs.get(1) as contracts.RunRef];
  return { f, r, e, run, rs: await eventsOf(e, run) };
}
/** T44's form of a provider's error answer: `status`, its error `type` and no usage. */
export const refusing = (status: number, type: string): model.RecordedExchange => ({
  ...answer("unused"),
  response: {
    status,
    headers: { "content-type": "application/json" },
    chunks: [JSON.stringify({ type: "error", error: { type, message: "no" } })],
  },
});
/**
 * How a cut call's stream ends once the run aborts it: `return`, without its terminal (`holdNext`'s
 * form); `drain`, the inner stream read to the client's own `aborted` end; `throw`, T103a's `mid` aim's.
 */
export type Cut = "return" | "drain" | "throw";
/** Hooks whose wrapper calls `runs/cancel` after the call's first event past `start`, then ends as `how`. */
export const cutMid =
  (how: Cut) =>
  (held: Handle): Lv01Hooks => {
    const wrap = (client: contractsModel.ModelClient): contractsModel.ModelClient => ({
      capabilities: (m, o) => client.capabilities(m, o),
      estimate: (q) => client.estimate(q),
      async *stream(request, call, options) {
        let first = true;
        for await (const e of client.stream(request, call, options)) {
          yield e;
          if (e.type === "start" || !first) {
            continue;
          }
          first = false;
          const [en, run] = [held.h?.engine(), held.h?.runs.get(1)];
          if (en && run) {
            const operationId = `op-${crypto.randomUUID()}`;
            void sessionOf(en).runs.cancel({ operationId, run, reason: "T105" } as never);
          }
          const signal = options?.signal;
          await new Promise<void>((resolve) => {
            if (signal?.aborted) {
              resolve();
            }
            signal?.addEventListener("abort", () => resolve(), { once: true });
          });
          if (how === "throw") {
            throw new Error("the held call was aborted");
          }
          if (how === "return") {
            return;
          }
        }
      },
    });
    return { injection: () => ({ wrap }) };
  };
