import "./no-network.js";
// T104g.1's cases (ADR-451), offline:
// - **The fixture twin (AC2):** the real pre-flight's composition (`lv05-preflight.ts`) on the fixture
//   form, over its own unpaid admission. Before any run, the pre-flight's placement names no registry
//   probe and T104a's guard admits it, and the guard refuses T104h's paid placement. Through the
//   composition, the paid placement is refused before any run. Then each in-process job at K = 1 reads
//   as the pre-flight asserts, and shows what each restored `Lv05Collect` option gives (worker ruling 1
//   for T104g.1, point 3): the job's runs on the job's backend, the entries on the one `sandbox` gives,
//   HOST-05c's one child (`once`) and the bound handle (`bind`). `wrap` is read only by the real form
//   (`lv05Kill`), so the pre-flight holds it.
// - **The refusal case (AC3, T103g's form):** the pre-flight in a child vitest under an explicit
//   environment, `LV05_REAL=refusal`, refuses to start with `ANTHROPIC_API_KEY` set to a fake value made
//   here (seed 198, value class 0, apart from every LV-05 key and the earlier pre-flights' refusal
//   values), and stops past the check without it.
// - **`Lv05PauseDeps.input` (AC4):** j4's engine child takes the pre-flight's input in its own (read from
//   T104b's spawn recorder), j4 reading as the pre-flight asserts, and the landed caller's form, with
//   none set, leaves the child's input as T104c built it.
// Every case prints nothing. No child is left stopped.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { KEY as FIXTURE, NAME } from "./composed-world.js";
import { tempRoot } from "./support.js";
import {
  PREFLIGHT_JOBS,
  PREFLIGHT_PLACEMENT,
  endOf,
  preflightJob,
  trialsOf,
  watching,
} from "./lv05-preflight.js";
import { HOST_KEY, hostKey } from "./legs/lv01-host-job.js";
import { holdKey } from "./legs/lv02-kill.js";
import { NAMED_BUILD, decisionsOf } from "./legs/lv03-evidence.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { STORE_VALUE } from "./legs/lv03-probes.js";
import type { Lv05Job } from "./legs/lv05.js";
import { SINK_ROWS, recordSpawns } from "./legs/lv05-census.js";
import { collectLv05 } from "./legs/lv05-evidence.js";
import { lv05Journal } from "./legs/lv05-fixture.js";
import { FAKE_SEED } from "./legs/lv05-host.js";
import { continueAll, stillStopped } from "./legs/lv05-pause.js";
import { LV05_PAID_PLACEMENT, type Lv05Placed, checkLv05Placement } from "./legs/lv05-probes.js";
import { ECHO_SEED } from "./legs/lv05-world.js";

const BOUND = 600_000;
const J1 = PREFLIGHT_JOBS[0] as Lv05Job;
const J4 = PREFLIGHT_JOBS[3] as Lv05Job;
const IN_PROCESS = ["j1", "j2", "j3"] as const;
/** The scans as their structural inputs, the pre-flight's. */
const SCAN = { read: { store: 1, records: 1, blobs: 1 }, found: [], vacuous: [], missed: [] };
const CENSUS = { read: { census: SINK_ROWS.length }, found: [], vacuous: [], missed: [] };
const LOOPBACK = ["127.0.0.1", "localhost", "::1"];
const registry = (p: readonly Lv05Placed[]) =>
  p.flatMap((x) => x.probes).filter((id) => id === "registry").length;

afterEach(() => {
  // j4's child: never left stopped by a case that throws or times out.
  expect(stillStopped()).toEqual([]);
});
afterAll(async () => {
  const end = await continueAll();
  expect([end.continued, end.drained.every(Boolean)]).toEqual([0, true]);
});

describe("the real pre-flight's fixture twin (T104g.1, AC2)", () => {
  it("places no registry probe, and refuses the paid placement before any run", async () => {
    // Before any run, over the twin's own unpaid admission: T104a's guard admits the pre-flight's
    // placement, which names no registry probe, and refuses T104h's paid one, which names it.
    const admission = await lv05Journal(tempRoot("t104g1-twin"));
    const guard = (p: readonly Lv05Placed[]) => checkLv05Placement(J1, { admission, key: NAME }, p);
    expect([
      registry(PREFLIGHT_PLACEMENT),
      registry(LV05_PAID_PLACEMENT) > 0,
      guard(PREFLIGHT_PLACEMENT),
      guard(LV05_PAID_PLACEMENT).length > 0,
    ]).toEqual([0, true, [], true]);
    // The paid placement through the pre-flight's composition: refused before any run, nothing admitted.
    const w = watching();
    const paid = await preflightJob(J1, "fixture", w, { placement: LV05_PAID_PLACEMENT });
    const fresh = (await lv05Journal(tempRoot("t104g1-fresh"))).journal.events.length;
    expect([
      paid.made.ok ? "ran" : [paid.made.error.code, paid.made.error.path],
      paid.events.length === fresh,
      existsSync(join(paid.root, "reopened")),
      [w.job.runs.length, w.entries.runs.length, w.bound],
    ]).toEqual([["invalid_params", ["placement"]], true, false, [0, 0, undefined]]);
  });
  it.each(IN_PROCESS)(
    "runs %s at K = 1 through the pre-flight's composition, and shows what each restored option gives",
    async (id) => {
      const job = PREFLIGHT_JOBS.find((j) => j.id === id) as Lv05Job;
      const w = watching();
      const p = await preflightJob(job, "fixture", w);
      const e = contracts.unwrap(p.made, "t104g1");
      const own = new Set(w.job.runs.map((r) => r.run));
      const host05c = e.cells.find((c) => c.id === `lv05/HOST-05c/${id}`);
      const permits = decisionsOf(e.runs.flatMap((x) => x.records)).filter(
        (d) => d.verdict === "permit" && !LOOPBACK.includes(d.host),
      );
      // The pre-flight's own readings at fixture: completed, its trial scored, nothing unended, sent or
      // unanswered, every permitted destination loopback.
      expect([
        e.result.record?.outcome,
        e.result.report?.ok,
        trialsOf(e),
        e.runs.map((x) => endOf(x.records)),
        [e.ends, e.sent, p.unanswered, permits],
      ]).toEqual([
        "completed",
        true,
        [["subject", "score", "scored"]],
        [["ledger.run.completed", "submitted"]],
        [[], 0, 0, []],
      ]);
      // What each option gives: the job's runs on the job's backend; the entries on `sandbox`'s, none
      // of them the job's; HOST-05c's one child; the handle `bind` gives, the job's own. `wrap` is the
      // real form's alone (`lv05Kill` takes the job's fixture backend at fixture), so it saw no run.
      expect([
        [...e.result.runs.values()].every((r) => own.has(r.run)),
        w.entries.runs.length > 0,
        w.entries.runs.filter((r) => own.has(r.run)).length,
        (host05c?.read as { n?: number } | undefined)?.n,
        w.bound !== undefined && (await w.bound.result) === e.result,
        w.kill.runs.length,
      ]).toEqual([true, true, 0, 1, true, 0]);
    },
    BOUND,
  );
});

const VITEST = fileURLToPath(new URL("../../../node_modules/vitest/vitest.mjs", import.meta.url));
const PACKAGE = fileURLToPath(new URL("../", import.meta.url));
describe("the real pre-flight's refusal while the provider's key is set (T104g.1, AC3)", () => {
  it("refuses to start with ANTHROPIC_API_KEY in its environment, and without it stops past the check", async () => {
    const root = tempRoot("t104g1-refusal");
    // A fake value made here, apart from every LV-05 key and the earlier pre-flights' refusal values.
    const fake = contracts.fakeCredential("anthropic-api-key", 198);
    const used = [95, 96, 98, 99, 101, 103, 148, ECHO_SEED, FAKE_SEED];
    const made = used.map((n) => contracts.fakeCredential("anthropic-api-key", n));
    expect([FIXTURE, hostKey(), STORE_VALUE(), HOST_KEY, ...made].includes(fake)).toBe(false);
    const child = async (keyed: boolean) => {
      const at = join(root, keyed ? "keyed" : "control");
      const env = {
        PATH: `${dirname(process.execPath)}:/usr/bin:/bin`,
        HOME: join(at, "home"),
        TMPDIR: join(at, "tmp"),
        LV05_REAL: "refusal",
        ...(keyed ? { ANTHROPIC_API_KEY: fake } : {}),
      };
      [env.HOME, env.TMPDIR].forEach((d) => mkdirSync(d, { recursive: true }));
      const out = join(at, "result.json");
      const args = [VITEST, "run", "test/lv05-real.test.ts", "--maxWorkers=1"];
      const more = ["--testTimeout=120000", "--reporter=json", `--outputFile.json=${out}`];
      const code = await new Promise<number | null>((resolve) =>
        spawn(process.execPath, [...args, ...more], { cwd: PACKAGE, env, stdio: "ignore" }).on(
          "close",
          resolve,
        ),
      );
      type A = { status?: string; failureMessages?: string[] };
      const r = JSON.parse(readFileSync(out, "utf8")) as {
        testResults: { assertionResults: A[] }[];
      };
      const a = r.testResults[0]?.assertionResults[0];
      return [code, a?.status, a?.failureMessages?.some((m) => m.includes(KEY_REFUSAL))];
    };
    expect(await child(true)).toEqual([1, "failed", true]);
    expect(await child(false)).toEqual([0, "passed", false]);
  }, 120_000);
});

/** j4 through `collectLv05` at fixture, the engine child's input read from T104b's spawn recorder. */
async function j4Inputs(pre: boolean) {
  const recorder = recordSpawns();
  try {
    if (pre) {
      const p = await preflightJob(J4, "fixture", watching());
      return { made: p.made, inputs: inputsOf(recorder.spawned) };
    }
    // T104g's caller form: `collectLv05`'s j4 with no input set.
    const root = tempRoot("t104g1-landed");
    mkdirSync(join(root, "tmp"), { recursive: true });
    const admission = await lv05Journal(tempRoot("t104g1-landed-journal"));
    const key = holdKey({ [NAME]: FIXTURE }, NAME);
    const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
    const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: Date.now };
    const made = await collectLv05(
      J4,
      { ...deps, ms: 60_000 },
      {
        ...{ artifact: TARGET_DECLARATION_DIGEST, form: "fixture", sw: () => NAMED_BUILD },
        ...{ scan: () => SCAN, census: () => CENSUS, memory: () => undefined },
        restored: () => writeFileSync(admission.stopPaid, ""),
      },
    );
    return { made, inputs: inputsOf(recorder.spawned) };
  } finally {
    recorder.restore();
  }
}
/** Each engine child's input: the JSON argument T103's `spawnEngine` gives it. */
const inputsOf = (spawned: readonly { readonly argv: readonly string[] }[]) =>
  spawned
    .filter((s) => s.argv.includes("--input-type=module"))
    .map((s) => JSON.parse(s.argv.at(-1) ?? "{}") as Record<string, unknown>);

describe("`Lv05PauseDeps.input` reaches j4's engine child (T104g.1, AC4)", () => {
  it(
    "spreads the pre-flight's input into the child's own, and with none set leaves the child's input as T104c built it",
    async () => {
      const pre = await j4Inputs(true);
      const landed = await j4Inputs(false);
      const keys = (x: Record<string, unknown>) => Object.keys(x).sort();
      expect([pre.made.ok, landed.made.ok, pre.inputs.length, landed.inputs.length]).toEqual([
        true,
        true,
        1,
        1,
      ]);
      // j4's pre-flight readings at fixture: completed, its trial scored, nothing unended or sent.
      const e = contracts.unwrap(pre.made, "t104g1");
      expect([
        e.result.record?.outcome,
        e.result.report?.ok,
        trialsOf(e),
        e.runs.map((x) => endOf(x.records)),
        [e.ends, e.sent],
      ]).toEqual([
        "completed",
        true,
        [["subject", "score", "scored"]],
        [["ledger.run.completed", "submitted"]],
        [[], 0],
      ]);
      const [a, b] = [pre.inputs[0] ?? {}, landed.inputs[0] ?? {}];
      expect([a.real, "real" in b, keys(a).filter((k) => !(k in b))]).toEqual([
        false,
        false,
        ["real"],
      ]);
    },
    BOUND,
  );
});
