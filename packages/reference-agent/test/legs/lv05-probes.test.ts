import "../no-network.js";
// T104a's cases (ADR-444), offline: P4a's reading (ruling 1 for T104a, point 4), first.
import { readFileSync } from "node:fs";
import { authority, contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { Captured } from "../flow-support.js";
import { policyPath, writePolicy } from "../support.js";
import { type Lv01Hooks, eventsOf } from "./lv01.js";
import { LV05_JOBS, type Lv05Job, runLv05Job } from "./lv05.js";
import { echoes, lv05Fixture } from "./lv05-fixture.js";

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
