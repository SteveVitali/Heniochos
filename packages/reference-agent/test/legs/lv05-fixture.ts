// T104's fixture job support (ADR-443), in LV-03's form (`lv03-fixture.ts`):
// - **`lv05Journal`:** the round journal's form at the tip, built in a per-test root and never copied:
//   GATE-LIVE-0's one release of USD 27.00 and thirteen admissions, each ended, as the committed journal
//   reads them (ruling 4 for T104, point 7). LV-01/1 to /3 end `held` and are reconciled at zero (the
//   book's `isHeld` false); LV-01/4 to /6, LV-03's two and LV-02/1, /2, /4 and /5 end `completed`; and
//   LV-02/3 ends `held` and stays held, its USD 1.50 reservation claimed.
// - **`lv05Fixture`:** T101's fixture deps over the hop-stating backend and that journal, each sent
//   body kept with its byte length; `echoes`, a run's scripted `shell` calls; `subjectHolds`, a read of
//   the run's eval subject by file name.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { model } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { NAME } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { fixtureAdmission } from "./dry-run.js";
import { type LegJobInput, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { LV01_JOBS, type Lv01Job, lv01Input } from "./lv01.js";
import { usd } from "./lv01-fixture-support.js";
import { LV02_JOBS, lv02Input } from "./lv02.js";
import { LV03_JOBS, lv03Input } from "./lv03.js";
import { lv03Fixture } from "./lv03-fixture.js";

const ZERO = usd("0", 0);
type End = "completed" | "held" | "reconciled";

/** The round journal's form at the tip, in `root`: thirteen admissions, each ended as the round's. */
export async function lv05Journal(root: string) {
  const admission = fixtureAdmission(root);
  const end = async (input: LegJobInput, how: End) => {
    const plan = planLegJob(input);
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    // A step with no cost holds the job (its cost unknown); a reconciled one is settled at zero.
    const step = async () => (how === "completed" ? { cost: ZERO } : {});
    const r = await runLegJob(admitted, { ...admission, clock: () => 0, step });
    const settled = how === "reconciled" ? admission.journal.reconcile(r.ref, ZERO) : null;
    if (settled !== null) {
      throw new Error(settled.code);
    }
  };
  for (const [i, rerun] of [false, true, true, false, false, true].entries()) {
    const job: Lv01Job = { ...(LV01_JOBS[i % 3] as Lv01Job), ...(rerun ? { rerun } : {}) };
    await end(lv01Input(job, NAME), i < 3 ? "reconciled" : "completed");
  }
  for (const j of LV03_JOBS) {
    await end(lv03Input(j, NAME), "completed");
  }
  for (const j of LV02_JOBS) {
    await end(lv02Input(j, NAME), j.id === "b3" ? "held" : "completed");
  }
  return admission;
}
/** T101's fixture deps for `job` over the hop-stating backend and LV-05's journal, each body kept. */
export async function lv05Fixture(job: Lv01Job, programs?: Readonly<Record<string, FakeProgram>>) {
  const f = await lv03Fixture(job, programs);
  const admission = await lv05Journal(tempRoot("lv05-journal"));
  const sizes: number[] = [];
  const transport: typeof fetch = (input, init) => {
    const b = init?.body;
    const bytes = typeof b === "string" ? new TextEncoder().encode(b) : b;
    sizes.push(bytes instanceof Uint8Array ? bytes.byteLength : -1);
    return f.deps.transport(input, init);
  };
  return { ...f, sizes, deps: { ...f.deps, transport, admission } };
}

const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
/** `n` scripted permitted `shell` calls from request ordinal `from` (T101's slot rule). */
export const echoes = (from: number, n: number): model.ScriptStep[] =>
  Array.from({ length: n }, (_, i) => ({
    call: from + i,
    response: model.scriptedToolCall({
      call: `toolu_lv05_${String(from + i)}`,
      name: "shell",
      argumentsJson: JSON.stringify({ command: `echo lv05-${String(i)}` }),
      model: "scripted",
      usage: USAGE,
    }),
  }));
/** Whether the run's eval subject under `root` holds a file named `name`. */
export const subjectHolds = (root: string, name: string) => {
  const dir = join(root, "home/.heniochos/evals/subjects");
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true, encoding: "utf8" }) : [];
  return files.some((p) => p.split("/").at(-1) === name);
};
