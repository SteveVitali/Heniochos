import "../no-network.js";
// T105d's cases (ADR-460; AC1 to AC4): CELL-10b's job at fixture. Each replicate runs the never-passing
// `ts-04-verify-retry` variant in an engine child, killed once at the `retry` aim by the child's own
// handle, resumed by the next child's start-up sweep with the job's eval bound (FIX.18), and scored. No
// model, provider or non-loopback call: T44's exchanges, the fixture backend with egress denied, a fake
// key made here (seed 181). The job runs once, read whole before its roots are removed.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  budget,
  contracts,
  type contractsCompute,
  type contractsModel,
  deployment,
  evals,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { SCOPE, later, localIdentity, tempRoot } from "../support.js";
import { CASE_SET, REWARD_ARGS, REWARD_FILES } from "./cases/case-set.js";
import { NEVER_PASSING as VARIANT } from "./cases/content/variants.js";
import type { RunSandbox } from "./driver.js";
import { SCRIPTED } from "./evidence.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { LV01_JOBS, type Lv01Job, NO_RERUN, lv01Eval, lv01Input } from "./lv01.js";
import { backend, fixtureDeps, usd } from "./lv01-fixture-support.js";
import { LV02_JOBS, type Lv02Deps, type Lv02Job, lv02Input, runLv02Job } from "./lv02.js";
import { type ChildMessage, type EngineInput, holdKey, recordsOf, stopGroup } from "./lv02-kill.js";
import { LV02_ORACLE, runChecks } from "./lv02-matrix.js";
import { census } from "./lv03-world.js";
import { LV10_ENVELOPES, NEVER_PASSING, lv10Input } from "./lv10.js";
import {
  type Attempts,
  C10B,
  type Round,
  accountIn,
  attemptHolds,
  attemptsOf,
  retryAim,
  roundsIn,
  roundsOf,
  runC10b,
  variantSet,
  withFailing,
} from "./lv10-c10b.js";
import { conserved } from "./lv10-conserved.js";
import { exitOf } from "./lv10-exits.js";
import { lv10Journal } from "./lv10-fixture.js";
import { caseManifest } from "./manifest.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 181);
const ZERO = usd("0", 0);
/** What one of T44's `Done` answers costs at the fixture's list price: 3 tokens in and 2 out. */
const PER_CALL = usd("27", 6);
/** Each run's repair, scripted as its first call: an edit of a variant file that no test reads. */
const REPAIR = {
  path: "README.md",
  old_text: "Orders release versions, pre-releases included.",
  new_text: "Orders release versions, with their pre-releases.",
};
type Records = contracts.EventEnvelope[];
const of = (rs: Records, ...kinds: string[]) => rs.filter((r) => kinds.includes(r.kind));
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const each = <T>(v: T, n = C10B.runs) => Array.from({ length: n }, () => v);
const sum = (ms: readonly contracts.Money[]) => ms.reduce(contracts.addMoney, ZERO);
const count = (ms: readonly ChildMessage[], t: string) => ms.filter((m) => m.t === t).length;

const isScripted = (r: Records[number] | undefined) =>
  (body(r).adapter as { kind?: string } | undefined)?.kind === SCRIPTED;
const repaired = (deps: Lv02Deps) => runC10b({ ...deps, child: { at: 1, edit: REPAIR } });

/** A job at fixture (`c10b`) over a fresh job world, its key held from this process's environment, read whole. */
async function fixtureJob(start: (deps: Lv02Deps) => ReturnType<typeof runLv02Job> = repaired) {
  const root = tempRoot("lv10-c10b");
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await lv10Journal(tempRoot("lv10-c10b-journal"));
  const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: () => 0, ms: 60_000 };
  const h = start(deps);
  later(() => h.result.then((r) => r.children.forEach((c) => stopGroup(c))));
  const r = await h.result;
  const drained = await h.close();
  const read = async (n: number, run: contracts.RunRef) => {
    const rs = await recordsOf(h.db, run);
    const kill = r.kills.find((k) => k.replicate === n);
    const copy = kill ? await recordsOf(kill.copy, run) : [];
    const kept = conserved(rs, await accountIn(h.db, run, rs));
    return { run, rs, copy, conserved: kept, attempts: attemptsOf(rs, copy) };
  };
  const report = r.report?.ok ? r.report.value : undefined;
  const trials = report?.trials ?? [];
  const messages = r.children.map((c) => c.messages);
  return {
    r,
    drained,
    messages,
    inputs: r.children.map((c) => JSON.parse(c.child.spawnargs.at(-1) ?? "{}") as EngineInput),
    runs: await Promise.all([...r.runs].map(([n, run]) => read(n, run))),
    dataset: report?.dataset.version,
    trials,
    scoring: await Promise.all(trials.map((t) => recordsOf(h.db, t.scoring.run))),
    found: census(KEY, [root], { report: JSON.stringify(report), said: JSON.stringify(messages) }),
    ended: admission.journal.events.filter((e) => e.kind === "ended").at(-1),
  };
}
let made: ReturnType<typeof fixtureJob> | undefined;
const fixture = () => (made ??= fixtureJob());

/** A task verdict's record as the gate commits one. */
const verdict = (seq: number, decision: object, verdicts: object[] = [{}]) =>
  ({ seq, kind: "verify.task.verdict", payload: { decision, verdicts } }) as unknown as Records[0];
const FIRST = verdict(5, { kind: "retry", round: 1, rounds: 3 });

describe("the retry aim (AC1)", () => {
  /** One request through the aim over `rs`: what the client gave, and what the hold was called with. */
  function requested(rs: Records) {
    const wakes = new Set<() => void>();
    const [given, held] = [[], []] as [string[], object[]];
    const wrap = retryAim(
      {
        onCommit: (wake) => (wakes.add(wake), () => void wakes.delete(wake)),
        records: async () => rs,
      },
      (read) => (held.push(read), new Promise<never>(() => undefined)),
    );
    const client = {
      async *stream() {
        for (const type of ["start", "text_delta", "finish"]) {
          given.push(type);
          yield { type };
        }
      },
    } as unknown as contractsModel.ModelClient;
    const ended = (async () => {
      for await (const e of wrap(client).stream({} as never, {} as never)) {
        void e;
      }
      return "ended";
    })();
    const turns = async () => {
      for (let n = 0; n < 5; n += 1) {
        await new Promise((resolve) => setImmediate(resolve));
      }
    };
    return { given, held, ended, wakes, turns, commit: () => wakes.forEach((wake) => wake()) };
  }

  it("passes a request on before any failed round, whatever else is committed", async () => {
    const escalated = verdict(4, { kind: "escalate" }, []);
    const x = requested([escalated]);
    x.commit();
    expect([await x.ended, x.given.length, x.held]).toEqual(["ended", 3, []]);
    // A decision over no verdict judged nothing, so it is no round.
    expect(roundsIn([escalated, FIRST])).toEqual([{ seq: 5, kind: "retry", round: 1, rounds: 3 }]);
  });

  it("holds a request that arrives before the round's notification until it comes, never on a timer", async () => {
    const x = requested([FIRST]);
    await x.turns();
    expect([x.given, x.held, x.wakes.size]).toEqual([["start"], [], 1]);
    x.commit();
    await x.turns();
    const round = { seq: 5, kind: "retry", round: 1, rounds: 3 };
    // The call's next event is never asked for, so it never reaches the transport; the watch has ended.
    expect([x.given, x.held, x.wakes.size]).toEqual([["start"], [{ round }], 0]);
  });

  it("is refused for a run the engine does not hold", () => {
    expect(() => roundsOf(undefined, undefined)).toThrow("not in the engine's store");
  });

  it("lands each kill after the first failed round's record, at the next request, before the transport", async () => {
    const f = await fixture();
    const read = f.runs.map(({ copy }, i) => {
      const [aim, rounds, last] = [f.r.kills[i]?.kill.aim, roundsIn(copy), copy.at(-1)];
      const { call, attempt } = body(last);
      // Two of the killed child's requests never reached its transport: the scripted one and the cut-off one.
      const said = f.messages[i] ?? [];
      return {
        aim: [aim?.aim, aim?.replicate, aim?.round],
        isFirst: rounds.length === 1 && rounds[0]?.kind === "retry" && rounds[0].round === 1,
        last: [last?.kind, call, attempt, (last?.seq ?? 0) > (rounds[0]?.seq ?? Infinity)],
        isScripted: isScripted(last),
        unsent: count(said, "asked") - count(said, "body"),
      };
    });
    expect(read).toEqual(
      f.runs.map(({ copy }, i) => ({
        aim: ["retry", i + 1, roundsIn(copy)[0]],
        isFirst: true,
        last: ["model.call.requested", 3, 1, true],
        isScripted: false,
        unsent: 2,
      })),
    );
  });
});

describe("the variant and the cell (AC2)", () => {
  /** An eval request's whole content as text: its dataset, its config and its verifier's spec for `id`. */
  const text = (request: ReturnType<typeof lv01Eval>, id: string) => {
    const r = contracts.unwrap(request, "t105d");
    const { datasets, verifier, sandbox, ...rest } = r;
    const spec = (verifier as (record: object) => object)({ case: id });
    const dataset = (datasets as evals.DatasetStore).get(r.version);
    return JSON.stringify([rest, dataset, spec, sandbox !== undefined]);
  };
  const e = { identity: localIdentity() } as Captured;

  it("leaves LV-01's eval request byte-equal with the case set unset, over CASE_SET alone", () => {
    const manifest = contracts.unwrap(caseManifest(CASE_SET), "t105d");
    for (const j of LV01_JOBS) {
      const { deps } = fixtureDeps(j);
      const unset = text(lv01Eval(deps, j, e), j.case);
      // Its form as T101 landed it: the case's one-case dataset, the manifest's config and verifier.
      const one = CASE_SET.cases.filter((c) => c.id === j.case);
      const dataset = contracts.unwrap(evals.fixtureDataset({ ...CASE_SET, cases: one }), "t105d");
      const config = contracts.unwrap(manifest.config(e.identity), "t105d");
      const layout = contracts.unwrap(deployment.defaultLayout(deps.world.host.facts()), "t105d");
      const landed = [
        {
          config: { ...config, replicates: j.runs, policy: NO_RERUN },
          version: dataset.version,
          testEnvironment: { PATH: deps.nodeBin },
        },
        dataset,
        manifest.verifier({ layout, path: deps.nodeBin })({ case: j.case } as never),
        true,
      ];
      expect(unset).toBe(JSON.stringify(landed));
    }
    const refused = lv01Eval(fixtureDeps(LV01_JOBS[0] as Lv01Job).deps, C10B, e);
    expect(refused.ok ? "ok" : [refused.error.code, refused.error.path]).toEqual([
      "not_found",
      ["case"],
    ]);
  });

  it("scores the variant's own case: its dataset, its digest and its tests, never ts-04's", async () => {
    const f = await fixture();
    const set = variantSet("CELL-10b");
    const { version, cases } = contracts.unwrap(caseManifest(set), "t105d");
    expect([set.cases, C10B.case, CASE_SET.cases.some((c) => c.id === C10B.case)]).toEqual([
      [VARIANT],
      NEVER_PASSING,
      false,
    ]);
    expect([f.dataset, f.trials.map((t) => [t.identity.case, t.caseDigest])]).toEqual([
      version,
      each([NEVER_PASSING, cases[0]?.digest]),
    ]);
  });

  it("holds the variant's files: each run's scripted repair edits one, before its first round", async () => {
    const f = await fixture();
    const read = f.runs.map(({ rs }) => {
      const scripted = of(rs, "model.call.requested").filter(isScripted);
      const [asked] = of(rs, "effects.effect.intended").filter(
        (x) => (body(x).tool as { id?: string }).id === "edit",
      );
      const settled = of(rs, "effects.effect.settled").find(
        (x) => x.scope.effect === asked?.scope.effect,
      );
      const isBefore = (settled?.seq ?? Infinity) < (roundsIn(rs)[0]?.seq ?? 0);
      const outcome = body(settled).outcome as { kind?: string } | undefined;
      return [scripted.map((x) => body(x).call), outcome?.kind, isBefore];
    });
    expect(read).toEqual(each([[1], "ok", true]));
  });

  it("gives every child of the job the leg, the cell, the variant and the aim, and an LV-02 job's none of them", async () => {
    const own = { leg: "LV-10", cell: "CELL-10b", variant: "CELL-10b", reattach: true };
    const { inputs } = await fixture();
    expect(inputs.map((x) => [x.mode, x.aim, x.job?.aimAt, x.job?.bound])).toEqual([
      ["start", "retry", 1, false],
      ["resume", "retry", 2, true],
      ["resume", "retry", 3, true],
      ["resume", "retry", undefined, true],
    ]);
    inputs.forEach((x) => expect(x.job).toMatchObject({ ...own, case: NEVER_PASSING, runs: 3 }));
    const mid = LV02_JOBS.find((j) => j.id === "mid") as Lv02Job;
    const f = await fixtureJob((deps) => runLv02Job({ ...mid, runs: 1 }, deps));
    const landed = { id: "mid", case: mid.case, runs: 1 };
    expect(f.inputs.map((x) => [x.aim, x.job])).toEqual([
      ["mid", { ...landed, aimAt: 1, bound: false }],
      ["mid", { ...landed, bound: true }],
    ]);
    const plan = "code" in f.r.admitted ? f.r.admitted : f.r.admitted.plan;
    expect([f.r.report?.ok, plan]).toMatchObject([true, { leg: "LV-02", cell: "LV-02" }]);
  });

  it("binds the job's envelope in each run: USD 0.30 and maxIdenticalToolErrors 5 over default@1", async () => {
    const f = await fixture();
    const set = { ...LV10_ENVELOPES.c10b, budget: { cost_usd: usd("30", 2).amount } };
    const { budget: line, guards } = budget.resolveExecutionEnvelope("default@1", set as never);
    const read = f.runs.map(({ rs }) => body(rs[0]).effectiveEnvelope as Record<string, unknown>);
    expect(read.map((x) => [x.profile, x.budget, x.guards])).toEqual(
      each(["default@1", line, guards]),
    );
    expect(guards.maxIdenticalToolErrors).toBe(5);
  });

  it("holds the variant's tests in each fixture placement and answers their command as failed", async () => {
    const { command, files } = VARIANT.tests;
    const [run, fence] = [{ scope: SCOPE, run: "run-t105d" }, { generation: 1 }];
    const reading = async (made: RunSandbox) => {
      const value = contracts.unwrap(
        made({ run, record: () => undefined, fingerprints: [] } as never),
        "t105d",
      );
      const provider = value.provider as unknown as {
        setup: (p: object) => Promise<contractsCompute.ExecHandle>;
      };
      const h = await provider.setup({ placement: "exec-t105d", fence });
      const request = { fence, environment: { exposures: [], allowlist: {} } } as never;
      const answered = async (argv: readonly string[]) => {
        const done = await h.exec({ kind: "argv", argv } as never, request);
        return "stdout" in done
          ? [done.completion.exit, (await new Response(done.stdout as never).text()).trim()]
          : [done];
      };
      const held = async (path: string) => {
        const read = await h.readFile(path);
        return "bytes" in read ? new TextDecoder().decode(read.bytes).trim() : undefined;
      };
      const tests = Object.entries(files).map(
        async ([path, text]) => (await held(path)) === text.trim(),
      );
      return {
        tests: await Promise.all(tests),
        test: await answered(command),
        verifier: await answered([...command, ...REWARD_ARGS]),
        reward: await held(REWARD_FILES.json),
        other: await answered(["echo", "kept"]),
      };
    };
    const ran: string[] = [];
    const landed = backend(C10B.case, [], (argv) => ran.push(argv.join(" ")));
    const code = (n: number) => ({ kind: "code", code: n });
    const failed = [code(1), JSON.stringify({ assertions_executed: 1, assertions_failed: 1 })];
    expect(await reading(withFailing(landed, variantSet("CELL-10b")))).toEqual({
      tests: [true, true],
      test: failed,
      verifier: failed,
      reward: JSON.stringify({ passed: 0, assertions_executed: 1 }),
      other: [code(0), "kept"],
    });
    // The landed backend still ran each command, and alone it answers the same test as passed.
    expect(ran).toEqual([command.join(" "), [...command, ...REWARD_ARGS].join(" "), "echo kept"]);
    const alone = await reading(landed);
    const passed = JSON.stringify({ passed: 1, assertions_executed: 1 });
    expect([alone.tests, alone.test[0], alone.reward]).toEqual([[false, false], code(0), passed]);
  });

  it("runs in CELL-10b, whose three re-runs it draws, and refuses one past them", async () => {
    const f = await fixture();
    const plan = "code" in f.r.admitted ? f.r.admitted : f.r.admitted.plan;
    expect(plan).toMatchObject({ leg: "LV-10", cell: "CELL-10b", runs: 3 });
    expect(lv02Input(C10B, NAME, C10B.leg)).toEqual(lv10Input(C10B, NAME));
    const mid = { case: "ts-07-large-output", runs: 5, kind: "full" } as const;
    expect(lv02Input(mid, NAME)).toEqual(lv01Input({ ...mid, leg: "LV-02" }, NAME));
    const admission = await lv10Journal(tempRoot("lv10-c10b-rerun"));
    const rerun = async (step: () => Promise<{ cost?: contracts.Money }>) => {
      const p = planLegJob(lv02Input({ ...C10B, rerun: true }, NAME, C10B.leg));
      const a = "code" in p ? p : admitLegJob(p, admission);
      return "code" in a
        ? [a.code, a.path]
        : (await runLegJob(a, { ...admission, clock: () => 0, step })).outcome;
    };
    // A failed attempt counts: its cost unknown, the job held.
    expect([await rerun(async () => ({})), await rerun(async () => ({ cost: ZERO }))]).toEqual([
      "held",
      ["budget_insufficient", ["HUMAN-H7", "rerun"]],
    ]);
  });
});

describe("the restart (AC3)", () => {
  it("kills each replicate once and resumes it, its attempts continued to the gate's bound", async () => {
    const f = await fixture();
    const { r } = f;
    expect([
      r.kills.map((k) => [k.replicate, k.kill.signal]),
      r.children.length,
      f.drained,
    ]).toEqual([[1, 2, 3].map((n) => [n, "SIGKILL"]), 4, each(true, 4)]);
    const read = f.runs.map(({ attempts: a }) => [a.before.length, a.after.length, a.bound, a.end]);
    expect(read).toEqual(each([1, 2, 3, "ledger.run.failed verification_failed"]));
    expect(f.runs.map((x) => exitOf(x.rs))).toEqual(each({ observed: "failed", exit: 4 }));
    expect(f.runs.map((x) => attemptHolds(x.attempts))).toEqual(each([]));
    expect(f.runs.map((x) => runChecks(x.run, x.rs, x.copy, LV02_ORACLE.mid))).toEqual(each([]));
    expect(f.runs.map((x) => [x.conserved.settled, x.conserved.findings])).toEqual(each([5, []]));
    expect(f.runs.map((x) => of(x.rs, "ledger.run.resumed").length)).toEqual(each(1));
  });

  it("scores each trial once as failed, by the eval's report, with egress denied and the census empty", async () => {
    const f = await fixture();
    // T102b's finding: the report and each trial's status, never the job's status alone.
    const scored = f.trials.map((t) => {
      const o = t.scoring.record.outcome;
      return [t.identity.replicate, t.attempts.at(-1)?.run.run, o.kind, "raw" in o && o.raw];
    });
    const failed = { kind: "assertion", value: false };
    expect([f.r.report?.ok, scored]).toEqual([
      true,
      f.runs.map((x, i) => [i + 1, x.run.run, "scored", failed]),
    ]);
    expect([f.r.record?.outcome, f.r.refused, f.r.stopped()]).toEqual(["completed", [], undefined]);
    const records = [...f.runs.map((x) => x.rs), ...f.scoring].flat();
    const said = f.messages.flat();
    expect([
      of(records, "egress.request.decided", "egress.journal.gap").length,
      count(said, "unanswered"),
      f.found,
    ]).toEqual([0, 0, []]);
    expect(said.filter((m) => m.t === "asked").every((m) => m.reasoning === "off")).toBe(true);
  });

  const round = (seq: number, n: number): Round => ({ seq, kind: "retry", round: n, rounds: 3 });
  const block = { seq: 9, kind: "block", blocked: "verification_failed" };
  const good: Attempts = {
    before: [round(5, 1)],
    after: [round(7, 2), block],
    bound: 3,
    commands: 3,
    end: "ledger.run.failed verification_failed",
  };
  it.each<[string, Partial<Attempts>, string[]]>([
    ["a run that stopped at the bound", {}, []],
    [
      "a kill before any round",
      { before: [], commands: 2 },
      ["round-before-the-kill", "count-continues", "total-is-the-bound"],
    ],
    [
      "no round after the restart",
      { after: [], commands: 1 },
      ["round-after-the-restart", "total-is-the-bound", "stopped-by-the-gate"],
    ],
    [
      "a count the restart began again",
      { after: [round(7, 1), round(8, 2), block], commands: 4 },
      ["count-continues", "total-is-the-bound"],
    ],
    ["a command no round judged", { commands: 4 }, ["one-command-a-round"]],
    [
      "a verifier that could not be read",
      {
        after: [round(7, 2), { ...block, blocked: "verification_unavailable" }],
        end: "ledger.run.failed verification_unavailable",
      },
      ["stopped-by-the-gate", "ends-failed"],
    ],
    ["a run that ended as a success", { end: "ledger.run.completed submitted" }, ["ends-failed"]],
  ])("names each failed check on %s", (_, more, names) => {
    expect(attemptHolds({ ...good, ...more })).toEqual(names);
  });
});

describe("the spend (AC4)", () => {
  it("logs each run's priced calls and its cut-off call's charge at its bound", async () => {
    const f = await fixture();
    const charges = f.runs.map(({ rs }) =>
      of(rs, "budget.reservation.released").map((x) => ({
        currency: "USD" as const,
        amount: (body(x).charged as { cost_usd: contracts.Decimal }).cost_usd,
      })),
    );
    expect(charges.map((c) => c.length)).toEqual(each(1));
    // Three replayed answers a run; the scripted repair was never sent, and costs nothing.
    const priced = f.runs.map(({ rs }) => {
      const answered = of(rs, "model.call.completed").length;
      const scripted = of(rs, "model.call.requested").filter(isScripted).length;
      return sum(each(PER_CALL, answered - scripted));
    });
    expect(priced).toEqual(each(sum(each(PER_CALL))));
    const same = f.r.spend.map((s, i) => [
      s.replicate,
      contracts.compareMoney(s.estimated, sum(charges[i] ?? [])),
      contracts.compareMoney(s.priced, priced[i] ?? ZERO),
    ]);
    expect(same).toEqual([1, 2, 3].map((n) => [n, "equal", "equal"]));
    const logged = (f.ended as { spent?: contracts.Money } | undefined)?.spent as contracts.Money;
    expect(contracts.compareMoney(logged, sum([...priced, ...charges.flat()]))).toBe("equal");
  });
});
