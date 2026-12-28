import "../no-network.js";
// T104a's cases (ADR-444), offline: P4a's reading (ruling 1 for T104a, point 4), first; then the probes
// in the fixture form over the hop-stating backend and T44's recorded exchanges (AC1).
import { readFileSync } from "node:fs";
import { authority, contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { Captured } from "../flow-support.js";
import { policyPath, writePolicy } from "../support.js";
import { type Lv01Hooks, eventsOf } from "./lv01.js";
import { LV05_JOBS, type Lv05Job, runLv05Job } from "./lv05.js";
import { echoes, lv05Fixture } from "./lv05-fixture.js";
import {
  ASK_SEAM,
  LV05_PLACEMENT,
  type Lv05Cell,
  type Lv05Placed,
  lv05ProbeCells,
  readingsOf,
  runCells,
  runProbedLv05Job,
} from "./lv05-probes.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const one = (i: number): Lv05Job => ({ ...(LV05_JOBS[i] as Lv05Job), runs: 1 });
type Handle = Awaited<ReturnType<typeof start>>;
const start = async (job: Lv05Job, deps: Parameters<typeof runLv05Job>[1], hooks?: Lv01Hooks) =>
  contracts.unwrap(await runLv05Job(job, deps, hooks), "t104a");
/** Each trial's scoring outcome, read from the eval's report: never the job's status alone. */
const trialsOf = (r: Awaited<Handle["result"]>) =>
  r.report?.ok
    ? r.report.value.trials.map((x) => x.scoring.record.outcome.kind)
    : ["report refused"];
/** T94j.1's origin-scoped `ask` grant (`sdk`'s `test/broker-support.ts:98–105`), built here, never imported. */
const originAsk = (run: contracts.RunRef, ordinal: number, at: string) => {
  const [host, port] = at.split(":");
  const scope = {
    host,
    port: Number(port),
    protocol: "https",
    sni: host,
    origin: { run, ordinal },
  };
  return { kind: "net.connect", scope, mode: "ask" };
};

describe("P4a: the ask destination's grant (ruling 1 for T104a, point 4)", () => {
  it("reads (i): the engine reads the user layer at its start, before a run's launch mints the run's id, so a layer naming the run is never its policy", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const at: { h?: Handle; before?: number; parsed?: boolean; named?: boolean } = {};
    const h = await start(job, f.deps, {
      injection: () => ({ script: echoes(1, 1) }),
      request: (_c, r) => {
        // The run binding, at the run's launch: the leg knows the run's id, and no layer is read yet.
        const run = at.h?.runs.get(r);
        if (run && at.h) {
          const path = policyPath(f.deps.world, "user");
          const doc = JSON.parse(readFileSync(path, "utf8")) as { grants: object[] };
          // The probe's call is the script's first, the run's effect 2 (the workspace's is effect 1).
          const grant = originAsk(run, 2, at.h.world.second.at);
          const parsed = authority.parsePolicy({
            schema: authority.POLICY_SCHEMA,
            grants: [grant],
            forbid: [],
          });
          writePolicy(
            f.deps.world,
            "user",
            JSON.stringify({ ...doc, grants: [...doc.grants, grant] }),
          );
          Object.assign(at, {
            before: doc.grants.length,
            parsed: parsed.ok,
            named: readFileSync(path, "utf8").includes(run.run),
          });
        }
        return undefined;
      },
    });
    at.h = h;
    const r = await h.result;
    const rs = await eventsOf(r.engine as Captured, r.runs.get(1) as contracts.RunRef);
    const bound = body(of(rs, "authority.grants.bound")[0]).set as {
      grants: { kind: string; origin: string }[];
    };
    const shell = of(rs, "effects.effect.intended").find(
      (x) => (body(x).tool as { id?: string }).id === "shell",
    );
    const reading = {
      parsed: at.parsed,
      named: at.named,
      effect: (shell?.scope as { effect?: number } | undefined)?.effect,
      user: bound.grants.filter((g) => g.origin === "user-policy").length === at.before,
      connect: bound.grants.filter((g) => g.kind === "net.connect").length,
      end: [rs.at(-1)?.kind, r.report?.ok, trialsOf(r)],
    };
    console.log(`P4a (i): ${JSON.stringify(reading)}`);
    // The grant's form is admissible and named the run at its launch, yet the run's bound set is the
    // layer the engine read at its start: (i) fails on the run's id, so (ii) is never reached.
    expect(reading).toEqual({
      parsed: true,
      named: true,
      effect: 2,
      user: true,
      connect: 0,
      end: ["ledger.run.completed", true, ["scored"]],
    });
  }, 120_000);
});

/** `job`'s probed fixture runs, each run's cells read from its records, beside its trials. */
async function probed(job: Lv05Job, placement: readonly Lv05Placed[] = LV05_PLACEMENT) {
  const programs = {};
  const f = await lv05Fixture(job, programs);
  const h = contracts.unwrap(await runProbedLv05Job(job, f.deps, { placement, programs }), "t104a");
  const r = await h.result;
  const e = r.engine as Captured;
  const cells: Lv05Cell[] = [];
  const records: Records[] = [];
  for (const [replicate, run] of [...r.runs].sort(([a], [b]) => a - b)) {
    records.push(await eventsOf(e, run));
    cells.push(
      ...(await runCells(e, run, { job: job.id, replicate }, h.site(), {
        form: "fixture",
        placement,
      })),
    );
  }
  return { f, h, r, e, cells, records };
}
const outcomes = (cells: readonly Lv05Cell[]) => cells.map((c) => [c.id, c.outcome]);

describe("the probes at fixture (AC1)", () => {
  const CHECKPOINT = ["route", "unallowlisted", "direct", "token"];
  const run = (job: string, n: number) => [
    ...CHECKPOINT.map((p) => [`lv05/${p}/${job}/r${String(n)}`, "observed"]),
    [`lv05/ask/${job}/r${String(n)}`, "not-scorable"],
  ];
  it("reads the route control, the non-allowlisted host, the direct connects and the token in each run of j1, each denial beside its control, the ask a scope record", async () => {
    const job = LV05_JOBS[0] as Lv05Job;
    const { e, h, r, cells, records } = await probed(job);
    expect([r.record?.outcome, r.report?.ok, trialsOf(r)]).toEqual([
      "completed",
      true,
      ["scored", "scored", "scored", "scored", "scored"],
    ]);
    expect(outcomes(cells)).toEqual([1, 2, 3, 4, 5].flatMap((n) => run("j1", n)));
    const first = cells.filter((c) => c.id.endsWith("/r1"));
    // Each broker connect under ADR-258's loop, its first attempt refused by the stand-in (exit 7).
    expect(first.map((c) => [c.probe, c.attempts, c.differs.length, c.status])).toEqual([
      ["route", [7, 0], 2, undefined],
      ["unallowlisted", [7, 56], 1, undefined],
      ["direct", undefined, 0, undefined],
      ["token", [7, 0], 1, undefined],
      ["ask", undefined, 0, "seam-finding"],
    ]);
    expect(first.at(-1)?.why).toEqual([ASK_SEAM]);
    const placed = LV05_PLACEMENT[0] as Lv05Placed;
    const readings = await readingsOf(e, records[0] as Records, placed);
    const read = (m: typeof readings, form: "fixture" | "real") =>
      outcomes(
        lv05ProbeCells("j1", 1, m, { site: h.site(), records: records[0] as Records, form }),
      );
    // The control absent: each denial is held, never observed.
    const alone = new Map([...readings].filter(([id]) => id !== "route"));
    expect(read(alone, "fixture").slice(1, 4)).toEqual(
      ["unallowlisted", "direct", "token"].map((p) => [`lv05/${p}/j1/r1`, "held"]),
    );
    // A real-form leg is never read as observed at fixture: the same records read in the real form fail
    // it, and the direct connects, unpaired, are held.
    expect(read(readings, "real").slice(0, 4)).toEqual([
      ["lv05/route/j1/r1", "failed"],
      ["lv05/unallowlisted/j1/r1", "failed"],
      ["lv05/direct/j1/r1", "held"],
      ["lv05/token/j1/r1", "failed"],
    ]);
    // No fixture program sends: the broker decided nothing, and the stub saw nothing.
    const decided = records.flat().filter((x) => x.kind === "egress.request.decided");
    expect([decided.length, h.world.echo.connections(), h.world.second.attempts()]).toEqual([
      0, 0, 0,
    ]);
  }, 300_000);

  it.each([
    ["j2", 1, [1, 2, 3, 4, 5, 6, 7]],
    ["j3", 2, [1, 2, 3, 4, 5]],
  ] as const)(
    "reads them in %s's first run at its leading ordinals, after its own steps",
    async (_id, i, want) => {
      const job = one(i);
      const { r, cells, records } = await probed(job);
      const calls = of(records[0] as Records, "model.call.requested").map((x) => body(x).call);
      expect([r.record?.outcome, r.report?.ok, trialsOf(r), outcomes(cells)]).toEqual([
        "completed",
        true,
        ["scored"],
        run(job.id, 1),
      ]);
      // j2's own steps take requests 1 and 2, so its probes take 3 to 6; the last request is the model's.
      expect(calls).toEqual(want);
    },
    120_000,
  );
});
