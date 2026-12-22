// T102's fixture job support (ADR-423), moved here from `lv03.test.ts` unchanged so T102a's probes
// reuse it (START rule 3; ADR-424): the round journal's form in a per-test root, and T101's fixture deps
// over the hop-stating backend and that journal, each body sent kept. T102a adds one optional input,
// the backend's scripted `programs`, which each probe's fixture reading fills (ADR-424).
import type { FakeProgram } from "@heniochos/testkit";
import { NAME } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { fixtureAdmission } from "./dry-run.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { LV01_JOBS, type Lv01Job, lv01Input } from "./lv01.js";
import { fixtureDeps, usd } from "./lv01-fixture-support.js";
import { hopBackend } from "./lv03-world.js";

const ZERO = usd("0", 0);

/** The round journal's form at the tip, in a per-test root: GATE-LIVE-0 released, LV-01's six admissions ended. */
export async function roundJournal(root: string) {
  const admission = fixtureAdmission(root);
  const { journal, stopPaid } = admission;
  for (const [i, rerun] of [false, true, true, false, false, true].entries()) {
    const job: Lv01Job = { ...(LV01_JOBS[i % 3] as Lv01Job), ...(rerun ? { rerun } : {}) };
    const plan = planLegJob(lv01Input(job, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    const step = async () => ({ cost: ZERO });
    await runLegJob(admitted, { journal, stopPaid, clock: () => 0, step });
  }
  return admission;
}
/** T101's fixture deps for `job` over the hop-stating backend and that journal, each body sent kept. */
export async function lv03Fixture(job: Lv01Job, programs?: Readonly<Record<string, FakeProgram>>) {
  const f = fixtureDeps(job);
  const hop = hopBackend(job.case, programs);
  const admission = await roundJournal(tempRoot("lv03-journal"));
  const bodies: unknown[] = [];
  const transport: typeof fetch = (input, init) => {
    const b = init?.body;
    bodies.push(JSON.parse(typeof b === "string" ? b : new TextDecoder().decode(b as Uint8Array)));
    return f.deps.transport(input, init);
  };
  return { ...f, hop, bodies, deps: { ...f.deps, transport, sandbox: hop.sandbox, admission } };
}
