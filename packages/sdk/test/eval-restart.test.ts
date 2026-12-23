import "./no-network.js";
// FIX.18's eval subject after an engine restart (ADR-433; AC1 to AC4), over T94i's eval world: one
// SQLite store across four engines, each a composition over the same world. Engine 1 runs the
// two-case eval and is drained while case b's subject waits at its model request, so that subject
// is suspended `host_shutdown` with its lease released (the in-process kill of T103's P1). Engine
// 1b, with no eval bound, refuses the subject's sweep, `runs/resume`, `runs/unpark` and
// `runs/cancel` `eval_operation_unmapped`, appending nothing; it leaves a plain run evicted and an
// eval-form run of no bound trial suspended. Engine 2, constructed with the eval bound, resumes the
// subject in its start-up sweep alone, on its case's inputs over its existing root, before any eval
// runs; its sweep is held at the plain run's model request while the bound eval is called, so the
// eval's first fresh start comes after the sweep's end; each trial is scored once, and the earlier
// engine's score is read back. Engine 3 scores nothing again. Each case runs the steps it reads in
// worlds of its own. Fixture backend, T94e's scripted exchanges, fake credentials, temporary roots
// only.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type EventEnvelope, type EventSeq, type RunRef, digest } from "@heniochos/contracts";
import { type LocalTaskConfig, trialId } from "@heniochos/evals";
import type { EvalRequest, LiveRunLaunch } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { startRun } from "../src/defaults/composed-run.js";
import { PLACEMENT, backend, depsOf, requestOf, seamsFor } from "./composed-support.js";
import { type Answer, LATER, recordsOf, terminalOf } from "./engine-support.js";
import { CODING, EVAL_CHECK, type EvalWorld, evalWorld } from "./eval-support.js";

const CONFIG: LocalTaskConfig = {
  runner: "local-task",
  experiment: "exp-t94i",
  cell: "cell-coding",
  replicates: 2,
  definition: { tag: "coding" },
  principal: "principal-eval",
};
const trial = (c: string, replicate: number) =>
  trialId({ experiment: CONFIG.experiment, cell: CONFIG.cell, case: c, replicate });
/** An operation of the eval form naming no trial of the bound version. */
const OTHER = `trial-${"f".repeat(32)}.1`;
const OTHER_TASK = "the other version's trial";
const kinds = (es: readonly EventEnvelope[]) => es.map((e) => e.kind);
const ok = <T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  return r.value;
};
const codeOf = (a: Answer) =>
  (a.result as { refusal?: { code?: string } } | undefined)?.refusal?.code ?? a.error?.code;
function latch() {
  let open = () => undefined as void;
  const p = new Promise<void>((resolve) => (open = resolve));
  return { p, open };
}
const bodyOf = (init?: RequestInit) =>
  typeof init?.body === "string" ? init.body : new TextDecoder().decode(init?.body as Uint8Array);
/** Holds the first model request whose body holds `text`, until released. */
function holdOn(text: string) {
  const [reached, released] = [latch(), latch()];
  let armed = true;
  const before = (init?: RequestInit) => {
    if (armed && bodyOf(init).includes(text)) {
      armed = false;
      reached.open();
      return released.p;
    }
    return Promise.resolve();
  };
  return { before, reached: reached.p, release: released.open };
}
async function call(e: EvalWorld, method: string, params: Record<string, unknown>) {
  const client = ok(ok(e.k.c.engine()).connect());
  return (await client.call({ jsonrpc: "2.0", id: 1, method, params } as never)) as Answer;
}
const headOf = async (e: EvalWorld, run: RunRef) => ok(e.k.c.store()).ledger.reader.head(run);
/**
 * A plain run of the stored coding definition, stopped `evicted` at once (T94f's form; no recorded
 * operation). Its id sorts after every id the engines mint on their clocks, so the sweep reaches it
 * last.
 */
async function evicted(e: EvalWorld) {
  const base = requestOf(e.k.w, 0, CODING);
  const r = {
    ...base,
    run: { ...base.run, run: "019f0000-0000-7000-8000-0000000f1018" } as RunRef,
  };
  const deps = depsOf(e.k, seamsFor({ history: [] }), backend());
  const started = ok(await startRun(r, deps, { definitionDigest: ok(digest(CODING)) }));
  started.run.handle.stop("evicted");
  await started.run.handle.exit;
  return r.run;
}
/** Every scoring run's trial, from each header that carries one. */
async function scoringTrials(e: EvalWorld) {
  const { reader } = ok(e.k.c.store()).ledger;
  const out: string[] = [];
  for (const s of await reader.streams()) {
    for await (const h of s.kind === "run"
      ? reader.events(s.ref as RunRef, { until: 1 as EventSeq })
      : []) {
      const t = (h.correlate as { trial?: string } | undefined)?.trial;
      out.push(...(t ? [t] : []));
    }
  }
  return out.sort();
}

/** The restart: engines 1, 1b, 2 and 3 over one store, each step's readings kept. */
async function restart() {
  // Engine 1: case a's trial ends and is scored; case b's subject is drained at its model request.
  const cut = holdOn("answer for case b");
  const e1 = await evalWorld("restart", { before: cut.before });
  const first = e1.k.c.eval(e1.request({ config: { ...CONFIG, replicates: 1 } }));
  // Engine 1's eval never ends typed once its engine is drained, and its result is not read.
  void first.catch(() => undefined);
  await cut.reached;
  const drained = e1.k.c.drain(LATER);
  cut.release();
  await drained;
  const op = `${trial("case-b", 1)}.1`;
  const root = join(e1.root, "subjects", op);
  // The killed run's own work, which a fresh workspace on resume would remove.
  writeFileSync(join(root, "marker.txt"), "kept\n");
  // Engine 1b, with no eval bound: the subject's sweep, resume, unpark and cancel are refused.
  const other = holdOn(OTHER_TASK);
  const e1b = await evalWorld("restart", { w: e1.k.w, before: other.before });
  const { reader } = ok(e1b.k.c.store()).ledger;
  let subject: RunRef | undefined;
  for (const s of await reader.streams()) {
    for await (const h of s.kind === "run"
      ? reader.events(s.ref as RunRef, { until: 1 as EventSeq })
      : []) {
      const recorded = (h.payload as { submission?: { operation?: { id?: string } } }).submission;
      subject = recorded?.operation?.id === op ? (s.ref as RunRef) : subject;
    }
  }
  const b1 = subject as RunRef;
  const plain = await evicted(e1b);
  const before = await recordsOf(e1b.k, b1);
  const expectedHead = await headOf(e1b, b1);
  const unbound = [
    await call(e1b, "runs/resume", { operationId: "op-r", run: b1, expectedHead }),
    await call(e1b, "runs/unpark", { operationId: "op-u", run: b1, expectedHead, reason: "go" }),
    await call(e1b, "runs/cancel", { operationId: "op-c", run: b1, reason: "stop" }),
  ];
  const afterUnbound = await recordsOf(e1b.k, b1);
  // An eval-form run of no bound trial, started with no eval running, then drained at its request.
  const task = { parts: [{ kind: "text", text: OTHER_TASK }] };
  const d = await call(e1b, "runs/start", {
    operationId: OTHER,
    definition: { tag: "coding" },
    task,
  });
  const stray = (d.result?.receipt?.result as { run: RunRef }).run;
  await other.reached;
  const strayDrained = e1b.k.c.drain(LATER);
  other.release();
  await strayDrained;
  // Engine 2, the eval bound: its sweep resumes the subject, then holds at the plain run's request.
  const [gate, plainReached, plainReleased] = [latch(), latch(), latch()];
  let armed = false;
  const launches: LiveRunLaunch[] = [];
  const seen: unknown[] = [];
  const e2 = await evalWorld("restart", {
    w: e1.k.w,
    bind: { config: CONFIG },
    seen,
    before: async () => {
      await gate.p;
      if (armed) {
        armed = false;
        plainReached.open();
        await plainReleased.p;
      }
    },
    runs: (base) => ({
      ...base,
      run(launch) {
        launches.push(launch);
        armed ||= launch.run.run === plain.run;
        return base.run(launch);
      },
    }),
  });
  gate.open();
  await plainReached.p;
  const swept = await recordsOf(e2.k, b1);
  const marker = existsSync(join(root, "marker.txt"));
  const probed = [...e2.b.probed];
  const checks = [...seen];
  return {
    ...{ e1, e2, b1, op, root, plain, stray, plainReleased, before, afterUnbound, unbound },
    ...{ swept, marker, probed, checks, launches },
  };
}
/** Engine 2's bound eval, called while its sweep waits at the plain run, and the readings after. */
async function evaluated(r: Awaited<ReturnType<typeof restart>>) {
  const { e2, stray } = r;
  const second = e2.k.c.eval(e2.bound as EvalRequest);
  r.plainReleased.open();
  const report2 = await second;
  const plainEnd = await terminalOf(e2.k, r.plain);
  const b1After = await recordsOf(e2.k, r.b1);
  const strayAfter = await recordsOf(e2.k, stray);
  const expectedHead = await headOf(e2, stray);
  const strayResume = await call(e2, "runs/resume", {
    operationId: "op-s",
    run: stray,
    expectedHead,
  });
  const strayLast = await recordsOf(e2.k, stray);
  const scored2 = await scoringTrials(e2);
  return { report2, plainEnd, b1After, strayAfter, strayResume, strayLast, scored2 };
}
/** Engine 3, the same eval bound: nothing is resumed or scored again. */
async function third(r: Awaited<ReturnType<typeof restart>>) {
  await r.e2.k.c.drain(LATER);
  const e3 = await evalWorld("restart", { w: r.e1.k.w, bind: { config: CONFIG } });
  const report3 = await e3.k.c.eval(e3.bound as EvalRequest);
  return { report3, scored3: await scoringTrials(e3) };
}
/**
 * The restart's steps for one case, each run once and in order; a case awaits only the steps it
 * reads, so it fails on its own reading. Each case runs its own, since every world is removed after
 * its test.
 */
function stepsOf() {
  let first: ReturnType<typeof restart> | undefined;
  let second: ReturnType<typeof evaluated> | undefined;
  let last: ReturnType<typeof third> | undefined;
  const restarted = () => (first ??= restart());
  const after = async () => (second ??= evaluated(await restarted()));
  const finally3 = async () => (last ??= after().then(async () => third(await restarted())));
  return { restarted, after, last: finally3 };
}

describe("FIX.18: the eval subject after an engine restart (ADR-433)", () => {
  it("AC1: maps the bound subject by its recorded operation over its existing root, on its case's inputs", async () => {
    const steps = stepsOf();
    const s = await steps.restarted();
    // The sweep's launch carried the subject's recorded operation, and no start's operation.
    const asked = s.launches.find((l) => l.run.run === s.b1.run);
    expect([asked?.recorded?.id, asked?.operation]).toEqual([s.op, undefined]);
    // Its resume ran the case's own test command in the subject's root and passed its verification.
    const ran = (s.checks as { command: { argv?: string[] }; request: { cwd?: string } }[]).filter(
      (c) => c.command.argv?.[0] === EVAL_CHECK,
    );
    expect(ran.map((c) => [c.command.argv, c.request.cwd])[0]).toEqual([
      [EVAL_CHECK, "tests/b.test.ts"],
      s.root,
    ]);
    expect(s.swept.at(-1)?.payload).toMatchObject({
      verification: { required: true, status: "passed" },
    });
    // Its placement was admitted under the case's forbid layer, at the subject's root.
    type Rule = { path: string; match: string };
    const denied = s.probed
      .filter((p) => (p as { placement?: string }).placement === PLACEMENT)
      .flatMap((p) => (p as { fs?: { write?: { deny?: Rule[] } } }).fs?.write?.deny ?? []);
    expect(denied.some((d) => d.path === `${s.root}/tests/b.test.ts`)).toBe(true);
    // No fresh workspace: the killed run's own file is still there.
    expect(s.marker).toBe(true);
    // An eval-form run that names no trial of the bound version is refused, appending nothing: the
    // sweep left it suspended, and its resume is refused with its head unmoved.
    const v = await steps.after();
    expect([v.strayAfter.at(-1)?.kind, kinds(v.strayAfter).includes("ledger.run.resumed")]).toEqual(
      ["ledger.run.suspended", false],
    );
    expect([codeOf(v.strayResume), v.strayLast.length]).toEqual([
      "eval_operation_unmapped",
      v.strayAfter.length,
    ]);
  });

  it("AC2: the start-up sweep alone resumes the subject once, and the bound eval's first start waits for the sweep's end", async () => {
    const steps = stepsOf();
    const s = await steps.restarted();
    // Before any eval ran: one takeover, then its terminal.
    expect(kinds(s.swept).filter((k) => k === "ledger.run.resumed")).toHaveLength(1);
    expect(s.swept.at(-1)?.kind).toBe("ledger.run.completed");
    const v = await steps.after();
    // The bound eval, called while the sweep was held, ran every trial: none met `sweep_pending`.
    const report = v.report2.ok ? v.report2.value : undefined;
    expect([v.report2.ok ? "ok" : JSON.stringify(v.report2.error), report?.trials.length]).toEqual([
      "ok",
      4,
    ]);
    // The swept subject is its trial's run, never resumed again.
    const b = report?.trials.find((t) => t.identity.trial === trial("case-b", 1));
    expect(b?.attempts.map((a) => a.run.run)).toEqual([s.b1.run]);
    expect(kinds(v.b1After).filter((k) => k === "ledger.run.resumed")).toHaveLength(1);
    // The plain run, swept next on `LiveRuns.run`'s inputs, completed.
    expect(v.plainEnd.kind).toBe("ledger.run.completed");
  });

  it("AC3: each trial is scored once across engines 1 to 3, and each report counts each trial once", async () => {
    const steps = stepsOf();
    const s = { ...(await steps.after()), ...(await steps.last()) };
    const ids = ["case-a", "case-b"].flatMap((c) => [trial(c, 1), trial(c, 2)]).sort();
    for (const r of [s.report2, s.report3]) {
      const trials = r.ok ? r.value.trials : [];
      expect(trials.map((t) => t.identity.trial).sort()).toEqual(ids);
      expect(trials.map((t) => t.scoring.record.outcome.kind)).toEqual(Array(4).fill("scored"));
    }
    // One scoring run per trial attempt in the store, after engine 2 and after engine 3.
    expect([s.scored2, s.scored3]).toEqual([ids, ids]);
    // Engine 3's report reads back engine 1's and engine 2's scoring runs.
    const runs = (r: typeof s.report2) =>
      r.ok ? r.value.trials.map((t) => t.scoring.run.run) : [];
    expect(runs(s.report3)).toEqual(runs(s.report2));
  });

  it("AC1: a bound eval whose mapping cannot be resolved starts no engine", async () => {
    // A configuration `evals` refuses (`config_invalid`): the engine role's start is refused.
    const refused = evalWorld("bind-refused", { bind: { config: { ...CONFIG, replicates: 0 } } });
    await expect(refused).rejects.toThrow("the composition did not start");
  });

  it("AC4: with no eval bound, the subject's sweep, resume, unpark and cancel are refused eval_operation_unmapped, appending nothing", async () => {
    const steps = stepsOf();
    const s = await steps.restarted();
    expect(s.unbound.map(codeOf)).toEqual(Array(3).fill("eval_operation_unmapped"));
    expect(s.unbound.map((a) => a.result?.class)).toEqual(Array(3).fill("refused-before-mutation"));
    // The unbound sweep and the three calls appended nothing: the subject stayed suspended.
    expect(kinds(s.afterUnbound)).toEqual(kinds(s.before));
    expect(s.before.at(-1)?.kind).toBe("ledger.run.suspended");
  });
});
