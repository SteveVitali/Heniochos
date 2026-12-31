import "../no-network.js";
// T105e (ADR-462), in process and at fixture: the four controls through T100's A5 seam, each run's state,
// exit and spend read from its own records (AC2, AC3); the harness's own checks, each with what it refuses;
// the typed exits (AC4); and the `cancel` job in its own form, its three `bin` steps outside the eval
// (AC5). The packed `bin`'s own cases are gated (`../lv10-bin-real.test.ts`). One case starts a plain Node
// child with the `bin`'s denial loaded, which records what the child tries and sends nothing.
import { type ChildProcess, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { budget, contracts, type evals } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { readInvocation } from "../../src/index.js";
import { LIMITS, TARIFF, answer } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { tempRoot } from "../support.js";
import { LV01_JOBS, type Lv01Deps, type Lv01Job, evalJobOf, lv01Eval, runLv01Job } from "./lv01.js";
import { TARIFF as JOB_TARIFF, fixtureDeps, usd } from "./lv01-fixture-support.js";
import { LV10_JOBS, type Lv10Job, runLv10Job } from "./lv10.js";
import {
  type BinControl,
  type BinStep,
  LEFT,
  denialIn,
  leaks,
  outsideSteps,
  resumeFindings,
  seamControl,
  seamStep,
  signalBin,
  stepFindings,
  trialConditions,
} from "./lv10-bin.js";
import { type BinCondition, cancelHooks } from "./lv10-cancel.js";
import { exitFindings, exitOf } from "./lv10-exits.js";
import { type Handle, lv10Fixture, outlasting, ranOf, trialsOf } from "./lv10-fixture.js";
import { lv10Spend, totalOf } from "./lv10-spend.js";

type Records = readonly contracts.EventEnvelope[];
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const ZERO: contracts.Money = { currency: "USD", amount: { coefficient: "0", scale: 0 } };
const sum = (ms: readonly contracts.Money[]) => ms.reduce(contracts.addMoney, ZERO);
/** `rs` with its last record replaced by one of `kind` and `payload`. */
const ending = (rs: Records, kind: string, payload: object): Records => [
  ...rs.slice(0, -1),
  { ...rs.at(-1), kind, payload } as Records[number],
];

describe("the controls through the A5 seam (AC2, AC3)", () => {
  it.each(Object.keys(LEFT) as BinControl[])(
    "%s: exits its own code, its run cancelled by a signal alone, its sent call charged at the bound",
    async (control) => {
      const { exit, rs, findings, spend } = await seamControl(control);
      expect([exit, findings]).toEqual([LEFT[control][0], []]);
      const isSignal = control === "SIGINT" || control === "SIGTERM";
      const last = body(rs.at(-1));
      const used = body(of(rs, "budget.usage.consumed")[0]) as {
        charged: { input_tokens: number; output_tokens: number; cost_usd: unknown };
        basis: Record<string, unknown>;
      };
      const { input_tokens: input, output_tokens: output, cost_usd: priced } = used.charged;
      const bound = budget.priceTokens(TARIFF as never, input, output);
      expect({
        left: [rs.at(-1)?.kind, last.by ?? last.driverStop, last.cause ?? last.waits],
        interrupts: of(rs, "kernel.interrupt.applied").map((r) => body(r).target),
        charged: [output, priced, used.basis.output_tokens],
        cut: spend && contracts.compareMoney(spend.cut, { currency: "USD", amount: bound }),
        rest: spend && contracts.compareMoney(totalOf(spend), spend.cut),
      }).toEqual({
        left: isSignal
          ? ["ledger.run.cancelled", "principal", "operator"]
          : ["ledger.run.suspended", "host_shutdown", []],
        interrupts: ["stream"],
        charged: [LIMITS.maxOutputTokens, "unpriced", "estimated"],
        cut: "equal",
        rest: "equal",
      });
      // The same run, had it been cancelled, ended or resumed instead: each is a finding of the step.
      const other = isSignal
        ? ending(rs, "ledger.run.suspended", { driverStop: "host_shutdown", waits: [] })
        : ending(rs, "ledger.run.cancelled", { kind: "cancelled", cause: "operator" });
      expect(stepFindings(control, exit, other)).toHaveLength(isSignal ? 1 : 2);
      expect(stepFindings(control, 0, rs)).toHaveLength(1);
    },
    120_000,
  );

  it("finds a signal sent before the first model call: the run reads failed, its cancel's reason uncaptured", async () => {
    const { exit, rs, findings } = await seamStep("SIGINT", true);
    expect([exit, body(rs.at(-1)).errorClass, of(rs, "model.call.requested").length]).toEqual([
      130,
      "cancel_reason_uncaptured",
      0,
    ]);
    expect(findings).toEqual(["SIGINT leaves its run failed, not cancelled"]);
  }, 120_000);

  it("refuses --wait-ms as a member of the request, which T96's schema does not hold", async () => {
    const request = {
      schema: "heniochos/cli-request@1",
      definition: "conversation",
      input: { text: "T105e" },
      operationId: "op-t105e",
    };
    const read = (document: object) =>
      readInvocation(["run", "--request-file", "-"], {
        stdin: (async function* () {
          yield new TextEncoder().encode(JSON.stringify(document));
        })(),
      });
    const refused = await read({ ...request, waitMs: 1 });
    expect([(await read(request)).ok, refused.ok ? undefined : refused.error.code]).toEqual([
      true,
      "engine/invalid_params",
    ]);
  });
});

describe("the suspended steps' resume (FIX.25 AC5)", () => {
  /** The resumed run's one call at the fixture's price: three tokens in and two out. */
  const PRICED = usd("27", 6);
  it.each<[string, BinCondition, boolean, number]>([
    ["an expired wait, its call cut", "wait-expired", false, 2],
    ["a closed reader, its call cut", "reader-closed", false, 2],
    ["a reader closed before the first call, a known zero", "reader-closed", true, 1],
  ])(
    "%s: run wait on a new engine ends it completed, and its spend is both parts'",
    async (_, condition, isEarly, calls) => {
      const { exit, rs, findings, spend, resumed } = await seamStep(condition, isEarly);
      const left = resumed?.left ?? 0;
      expect({
        exits: [exit, resumed?.exit],
        findings,
        joint: [rs[left - 1]?.kind, rs[left]?.kind, rs.at(-1)?.kind],
        calls: of(rs, "model.call.requested").length,
        cut: spend && contracts.compareMoney(spend.cut, ZERO),
        priced: spend && contracts.compareMoney(spend.priced, PRICED),
        rest: spend && contracts.compareMoney(totalOf(spend), sum([spend.cut, spend.priced])),
      }).toEqual({
        exits: [LEFT[condition][0], 0],
        findings: [],
        joint: ["ledger.run.suspended", "ledger.run.resumed", "ledger.run.completed"],
        calls,
        cut: isEarly ? "equal" : "greater",
        priced: "equal",
        rest: "equal",
      });
      expect([
        resumeFindings(0, rs),
        resumeFindings(7, rs),
        resumeFindings(7, rs.slice(0, left)),
      ]).toEqual([[], ["run wait exits 7, not 0"], ["run wait leaves its run suspended"]]);
    },
    120_000,
  );
});

describe("the harness's own checks (AC2, AC3)", () => {
  it("signals no process it did not start", () => {
    const sent: unknown[] = [];
    const other = { kill: (s: unknown) => sent.push(s) } as unknown as ChildProcess;
    expect(() => signalBin(other, "SIGINT")).toThrow("only a bin child started here is signalled");
    expect(sent).toEqual([]);
  });

  it("records what a child of the bin's denial tries, sends none of it, and finds each", () => {
    const root = tempRoot("lv10-bin-denial");
    const [script, exchange] = [join(root, "tries.mjs"), join(root, "exchange.json")];
    writeFileSync(exchange, JSON.stringify(answer("Done")));
    // A TEST-NET literal with its signal already aborted: nothing could be sent even undenied (T103).
    writeFileSync(
      script,
      `import { execFile } from "node:child_process";
       const signal = AbortSignal.abort();
       const said = [];
       const tried = (f) => f().then((r) => said.push(r.status), (e) => said.push(e.name === "Error" ? e.code : e.name));
       await tried(() => fetch("http://127.0.0.1:9/token/route/v1/messages", { signal }));
       if (process.argv[2]) {
         await tried(() => fetch("http://192.0.2.1/", { signal }));
         await tried(async () => execFile("/bin/ps", []));
       }
       if (process.argv[3]) {
         await tried(async () => execFile("/bin/ls", []));
       }
       process.stdout.write(said.join());`,
    );
    const tries = (query: string, ...more: string[]) => {
      const denial = `${new URL("../fixtures/lv10-bin-denial.mjs", import.meta.url).href}${query}`;
      const env = { PATH: "/usr/bin:/bin", HOME: root, TMPDIR: root };
      const args = ["--import", denial, script, ...more];
      const c = spawnSync(process.execPath, args, { cwd: root, env, encoding: "utf8" });
      return { said: c.stdout, denial: denialIn(c.stderr) };
    };
    const held = tries("");
    expect([held.said, held.denial?.model, leaks(held.denial, [])]).toEqual([
      "AbortError",
      ["held"],
      [],
    ]);
    const bad = tries(`?exchange=${encodeURIComponent(exchange)}`, "more");
    expect([bad.said, bad.denial?.model, leaks(bad.denial, [])]).toEqual([
      "200,ERR_T105E_DENIED,ERR_T105E_DENIED",
      ["answered"],
      ["the bin attempted fetch", "the bin asked for execFile /bin/ps"],
    ]);
    expect(leaks(null, [])).toEqual(["the bin left no denial record"]);
    // FIX.25: a resume's fence reads the process table, so its own member passes `/bin/ps` and no other.
    const query = `?exchange=${encodeURIComponent(exchange)}&fence=ps`;
    const fenced = tries(query, "more", "other");
    expect([fenced.said, fenced.denial?.started, leaks(fenced.denial, [])]).toEqual([
      "200,ERR_T105E_DENIED,,ERR_T105E_DENIED",
      ["execFile /bin/ps"],
      ["the bin attempted fetch", "the bin asked for execFile /bin/ls"],
    ]);
  }, 60_000);

  it("finds a request the sidecar forwarded, or could not journal, in a copy of a run's records", async () => {
    const { rs } = await seamStep("wait-expired");
    const none = { attempts: [], model: [], started: [], refused: [] };
    const decided = (kind: string, verdict: string) =>
      leaks(none, ending(rs, kind, { mode: "route", verdict }));
    expect([
      leaks(none, rs),
      decided("egress.request.decided", "deny"),
      decided("egress.request.decided", "permit"),
      decided("egress.journal.gap", ""),
    ]).toEqual([
      [],
      [],
      [`the sidecar: egress.request.decided at ${String(rs.length)}`],
      [`the sidecar: egress.journal.gap at ${String(rs.length)}`],
    ]);
  }, 120_000);
});

describe("the typed exits (AC4)", () => {
  const at = (kind: string, payload: object = {}): Records => [
    { kind, payload } as Records[number],
  ];
  const terminal = (kind: string, more: object = {}) => at(`ledger.run.${kind}`, { kind, ...more });
  it.each<[string, Records, Parameters<typeof exitOf>[1], number]>([
    ["a completion", terminal("completed"), {}, 0],
    ["a completion whose output was cut", terminal("completed"), { outputComplete: false }, 8],
    ["a subject's failure", terminal("failed", { cause: "subject" }), {}, 4],
    ["any other failure", terminal("failed", { cause: "policy" }), {}, 6],
    ["a ceiling", terminal("budget_exhausted"), {}, 5],
    ["a refusal", terminal("refused"), {}, 3],
    ["a cancel", terminal("cancelled"), {}, 10],
    ["a cancel a signal sent", terminal("cancelled"), { signal: "SIGTERM" }, 143],
    ["a suspension", at("ledger.run.suspended"), {}, 7],
    ["a run read back with no end", at("model.call.requested"), {}, 8],
    ["an outcome its record does not hold", at("ledger.run.completed"), {}, 8],
    ["no record at all", [], {}, 8],
  ])("maps %s", (_, rs, facts, exit) => {
    expect(exitOf(rs, facts).exit).toBe(exit);
  });
  it("finds a completion that exits as none, and nothing in another end or in none", () => {
    expect(exitFindings(at("ledger.run.completed"))).toEqual(["completed exits 8"]);
    expect(exitFindings(terminal("failed", { cause: "subject" }))).toEqual([]);
    expect(exitFindings(at("model.call.requested"))).toEqual([]);
  });
});

describe("the cancel job in its own form (AC5)", () => {
  const CANCEL = LV10_JOBS.find((j) => j.id === "cancel") as Lv10Job;
  /** The runs `e`'s store holds: an eval records each trial's and each scoring's. */
  const runsOf = async (e: Captured | undefined) => {
    const store = e?.composition.store();
    const streams = store?.ok ? await store.value.ledger.reader.streams() : undefined;
    return streams?.filter((s) => s.kind === "run").length;
  };
  /** The job at fixture, its first steps `run`'s, its in-process trials hooked by `hooks`. */
  async function cancelJob(
    run: (c: BinCondition, deps: Lv01Deps) => Promise<BinStep>,
    hooks: ReturnType<typeof cancelHooks> = () => ({}),
  ) {
    const f = await lv10Fixture(CANCEL);
    const steps: BinStep[] = [];
    const held: Handle = {};
    const deps = { ...f.deps, outside: outsideSteps((c) => run(c, f.deps), steps) };
    return { steps, ...(await ranOf({ ...f, deps }, CANCEL, hooks(held), held)) };
  }

  it("runs five steps: r1 to r3 outside the eval, r4 and r5 its trials 1 and 2, each with its typed exit, the job charged for all", async () => {
    expect([...trialConditions()]).toEqual([
      [1, "mid-stream"],
      [2, "mid-tool"],
    ]);
    const hooks = cancelHooks(trialConditions(), { sandbox: { "mid-tool": outlasting([]) } });
    const { r, steps, subjects, exits, census } = await cancelJob((c) => seamStep(c), hooks);
    expect([r.record?.outcome, r.record?.steps]).toEqual(["completed", 5]);
    const e = r.engine as NonNullable<typeof r.engine>;
    const inEval = await Promise.all(
      [...r.runs.values()].map((run) => lv10Spend(e, run, { tariff: JOB_TARIFF })),
    );
    const spends = [...steps.map((s) => s.spend), ...inEval].map((s) => s && totalOf(s));
    expect({
      steps: steps.map((s) => [s.condition, s.form, s.exit, s.findings]),
      trials: trialsOf(r),
      runs: await runsOf(e),
      ends: subjects.map((rs) => [rs.at(-1)?.kind, of(rs, "kernel.interrupt.applied").length]),
      exits,
      spent: contracts.compareMoney(
        r.record?.spent as contracts.Money,
        sum(spends as contracts.Money[]),
      ),
      cut: steps.map((s) => s.spend && contracts.compareMoney(s.spend.cut, ZERO)),
      census,
    }).toEqual({
      steps: [
        ["SIGINT", "seam", 130, []],
        ["wait-expired", "seam", 7, []],
        ["reader-closed", "seam", 141, []],
      ],
      trials: ["scored", "scored"],
      runs: 4,
      ends: [
        ["ledger.run.cancelled", 1],
        ["ledger.run.cancelled", 1],
      ],
      exits: [10, 10],
      spent: "equal",
      cut: ["greater", "greater", "greater"],
      census: [0, 0, []],
    });
    // FIX.25: steps 2 and 3 end at their runs' terminal records, each resumed run's call priced.
    expect(steps.map((s) => [s.resumed?.exit, s.rs.at(-1)?.kind])).toEqual([
      [undefined, "ledger.run.cancelled"],
      [0, "ledger.run.completed"],
      [0, "ledger.run.completed"],
    ]);
  }, 300_000);

  const step = (more: Partial<BinStep>): BinStep => ({
    form: "seam",
    condition: "SIGINT",
    exit: 130,
    rs: [],
    findings: [],
    spend: { priced: ZERO, released: ZERO, cut: ZERO, errored: ZERO, unforwarded: 0 },
    ...more,
  });
  it.each<[string, Partial<BinStep>]>([
    ["an unknown spend", { spend: undefined }],
    ["a finding", { findings: ["SIGINT exits 0, not 130"] }],
  ])(
    "holds the job at a step with %s: no later step runs, and it ends with no eval started",
    async (_, more) => {
      const { r, steps } = await cancelJob(async () => step(more));
      expect([r.record?.outcome, steps.length, await runsOf(r.engine), r.report]).toEqual([
        "held",
        1,
        0,
        undefined,
      ]);
    },
    120_000,
  );

  it("goes on past a closed reader that stopped its run before any call: a known zero, then r4 and r5", async () => {
    const cut = { ...(step({}).spend as object), cut: usd("1", 3) } as BinStep["spend"];
    const { r, steps } = await cancelJob(async (condition) =>
      condition === "reader-closed"
        ? seamControl(condition, true)
        : step({ condition, exit: LEFT[condition][0], spend: cut }),
    );
    const { exit, rs, findings, spend } = steps[2] as BinStep;
    expect({
      step: [exit, findings, of(rs, "model.call.requested").length, rs.at(-1)?.kind],
      spend: spend && contracts.compareMoney(totalOf(spend), ZERO),
      record: [r.record?.outcome, r.record?.steps],
      trials: trialsOf(r),
    }).toEqual({
      step: [141, [], 0, "ledger.run.suspended"],
      spend: "equal",
      record: ["completed", 5],
      trials: ["scored", "scored"],
    });
  }, 120_000);

  it("leaves a job with no outside steps as it was: LV-01's request over all its runs, its eval started before the first step", async () => {
    const job = LV01_JOBS[0] as Lv01Job;
    const f = fixtureDeps(job);
    const handle = runLv01Job(job, f.deps);
    // Stopped before its first step, the job still has its eval's report, over all its runs.
    handle.stop();
    const r = await handle.result;
    expect([r.record?.outcome, r.record?.steps]).toEqual(["stopped", 0]);
    expect(r.report?.ok && r.report.value.trials.length).toBe(job.runs);
    const text = (j: Lv01Job) => {
      const q = contracts.unwrap(lv01Eval(f.deps, j, r.engine as Captured), "t105e");
      const { datasets, verifier, sandbox, ...rest } = q;
      const dataset = (datasets as evals.DatasetStore).get(q.version);
      const spec = (verifier as (record: object) => object)({ case: j.case });
      return JSON.stringify([rest, dataset, spec, sandbox === f.deps.sandbox]);
    };
    expect(text(evalJobOf(job, f.deps as Lv01Deps))).toBe(text(job));
    const outside = outsideSteps(async () => step({}), []);
    expect(evalJobOf(CANCEL, { outside }).runs).toBe(2);
  }, 120_000);

  it("reads STOP-PAID before each step: written during r1, it stops the job before r2", async () => {
    const { r, steps } = await cancelJob(async (_, deps) => {
      writeFileSync(deps.admission.stopPaid, "");
      return step({});
    });
    expect([r.record?.outcome, steps.length, r.runs.size]).toEqual(["stopped", 1, 0]);
  }, 120_000);

  it("starts nothing without its bin steps", async () => {
    const f = await lv10Fixture(CANCEL);
    const refused = runLv10Job(CANCEL, f.deps);
    expect(refused.ok ? undefined : [refused.error.code, refused.error.path]).toEqual([
      "not_admitted",
      ["job", "cancel"],
    ]);
  }, 60_000);
});
