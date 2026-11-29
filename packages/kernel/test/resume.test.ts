import "./no-network.js";
// T78's kernel durability and resume (spec §9.6; K1 §3.8, §6.2): AC1's driver stops, AC2's refold, fenced claim,
// park, divergence, fork and reconciliation, AC3's stream recovery and AC4's checkpoint and in-doubt recovery. A
// "process" is a kernel instance: one that crashes is abandoned mid-call, its holder marked dead, and another
// kernel over the same ledger resumes the run through a stand-in of T41's resumer (`resume-support.ts`).
import type { EventEnvelope } from "@heniochos/contracts";
import type { ControlStrategy, RunEnv } from "@heniochos/contracts/harness";
import type { ModelClient, UsageRecord } from "@heniochos/contracts/model";
import { createFakeExec, createFakeProbe, seededRandom } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  KERNEL_PRODUCERS,
  type KernelDeps,
  type KernelRunHandle,
  type ResumeBinding,
  createKernel,
} from "../src/index.js";
import {
  CONTEXT,
  DEFINITION,
  POLICY,
  RUN,
  RUN_ID,
  SPEC,
  STRATEGY_ID,
  type Rig,
  type ScriptedModel,
  type Turn,
  kinds,
  manualTimer,
  okOutcome,
  payloadsOf,
  plane,
  rig,
  scriptedModel,
  strategy,
} from "./support.js";
import {
  type Checkpoint,
  checkpointFindings,
  gatedPlane,
  loggingGate,
  standInResumer,
  stated,
} from "./resume-support.js";

/** A model that answers like `inner`, except that its `at`-th request yields `start` and then waits on `gate` (for ever without one). */
function hangs(inner: ScriptedModel, at: number, gate = new Promise<void>(() => undefined)) {
  return {
    ...inner,
    async *stream(request, options, call) {
      const n = inner.requests.length + 1;
      for await (const e of inner.stream(request, options, call)) {
        yield e;
        if (n === at && e.type === "start") {
          await gate;
        }
      }
    },
  } as ModelClient;
}
/** A strategy that keeps every state it decides on, with the ledger's length at that decision. */
function capturing(r: Rig) {
  const s = strategy();
  const seen: [unknown, number][] = [];
  return Object.assign(
    {
      ...s,
      decide: (st: unknown, o: never) => (seen.push([st, r.ledger.log.length]), s.decide(st, o)),
    },
    { seen },
  ) as unknown as ControlStrategy<unknown> & { readonly seen: [unknown, number][] };
}
const usageOf = (r: Rig, call: number) =>
  (r.model.recorded[call - 1]?.at(-1) as { usage: UsageRecord } | undefined)?.usage;
/** The resume binding over the stand-in resumer; `usage` reads a completed call's recorded usage from the first model. */
const binding = (r: Rig, script: Parameters<typeof standInResumer>[1] = {}) => {
  const resumer = standInResumer(r.ledger, script);
  const b: ResumeBinding = {
    resumer,
    recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
    usage: async (e: EventEnvelope) => usageOf(r, (e.payload as { call: number }).call),
  };
  return { resumer, b };
};
/** Starts the run on a kernel whose `hangAt`-th model request never answers, then kills its process. */
async function crashed(turns: readonly Turn[], hangAt: number, over: Partial<KernelDeps> = {}) {
  const r = await rig(turns, { timer: manualTimer().timer, ...over });
  const h = createKernel(DEFINITION, r.deps).start(SPEC, {
    ...r.env,
    model: hangs(r.model, hangAt),
  });
  await until(
    () => r.model.requests.length === hangAt && kinds(r).at(-1) === "model.call.requested",
  );
  r.ledger.kill(RUN);
  return { r, h };
}
/** A second process's kernel over the same ledger and guard, its model answering `turns`. */
function second(r: Rig, b: ResumeBinding, turns: readonly Turn[], over: Partial<KernelDeps> = {}) {
  const model = scriptedModel(turns, r.ledger);
  const s = capturing(r);
  const k = createKernel(DEFINITION, { ...r.deps, strategy: s, resume: b, ...over });
  return { k, model, s, env: { ...r.env, model } as RunEnv };
}
async function until(f: () => boolean) {
  for (let i = 0; i < 2_000 && !f(); i += 1) {
    await new Promise((x) => setImmediate(x));
  }
  expect(f()).toBe(true);
}
const TERMINALS = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u;
const terminals = (r: Rig) => kinds(r).filter((k) => TERMINALS.test(k));
const after = (r: Rig, kind: string) => kinds(r).slice(kinds(r).lastIndexOf(kind) + 1);
const TOOLS = { tools: plane(), decisions: { context: () => CONTEXT } };

describe("driver stops leave the run suspended, never terminal (AC1; REQ-KRN-131, REQ-POS-706)", () => {
  it.each(["host_shutdown", "evicted"] as const)(
    "%s: drained at the next boundary, the open step and turn closed and the stop recorded with its value",
    async (stop) => {
      const r = await rig([{ calls: ["read"] }, { text: "never sent" }], TOOLS);
      const ref: { h?: KernelRunHandle } = {};
      const s = strategy((o) => {
        if (o.outcomes.length > 0) {
          ref.h?.stop(stop);
        }
        return o.last?.stop === "tool_use"
          ? ({ kind: "dispatch", calls: [1] } as never)
          : ({
              kind: "model_step",
              purpose: "main",
              need: { view: "full" },
              toolset: "all",
            } as never);
      });
      ref.h = createKernel(DEFINITION, { ...r.deps, strategy: s }).start(SPEC, r.env);
      const exit = await ref.h.exit;
      expect(exit).toEqual({ kind: "suspended", stop });
      expect(terminals(r)).toEqual([]);
      expect(kinds(r).slice(-3)).toEqual([
        "ledger.step.closed",
        "ledger.turn.closed",
        "ledger.run.suspended",
      ]);
      expect(payloadsOf(r, "ledger.turn.closed").at(-1)).toMatchObject({
        outcome: { kind: "suspended" },
      });
      expect(payloadsOf(r, "ledger.run.suspended")).toEqual([
        expect.objectContaining({ driverStop: stop, waits: [] }) as unknown,
      ]);
      expect(r.model.requests).toHaveLength(1);
    },
  );

  it("a failed append surfaces recording-degraded at once; the run event follows once the store takes appends", async () => {
    const r = await rig([{ text: "ok" }, { text: "done" }]);
    r.ledger.failAppend = 2;
    const k = createKernel(DEFINITION, { ...r.deps, resume: binding(r).b });
    const exit = await k.start(SPEC, r.env).exit;
    expect(exit).toEqual({
      kind: "suspended",
      stop: "recording-degraded",
      error: { code: "unavailable", cause: "fixture" },
    });
    expect(terminals(r)).toEqual([]);
    const before = kinds(r).length;
    // The store recovers and the dead holder's lease lapses: the kernel's resume records the stop with its registered value.
    r.ledger.kill(RUN);
    const resumed = await k.resume(RUN, r.env).exit;
    expect(kinds(r).slice(before, before + 2)).toEqual([
      "ledger.run.resumed",
      "ledger.run.suspended",
    ]);
    expect(payloadsOf(r, "ledger.run.suspended")[0]).toMatchObject({
      driverStop: "ledger_unavailable",
      reconstructed: true,
      clock: { uncertain: expect.any(Object) as unknown },
    });
    expect(resumed).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(stated("ledger.run.suspended")).toBe(true);
  });

  it("a process crash leaves no terminal; the next holder records it as crashed, reconstructed", async () => {
    const { r } = await crashed([{ text: "cut by the crash" }], 1);
    expect(terminals(r)).toEqual([]);
    const { b } = binding(r);
    const { k, env } = second(r, b, [{ text: "done" }]);
    const exit = await k.resume(RUN, env).exit;
    expect(payloadsOf(r, "ledger.run.suspended")).toEqual([
      expect.objectContaining({ driverStop: "crashed", reconstructed: true }) as unknown,
    ]);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
  });

  it("superseded: a writer whose fence another holder raised stops, appending nothing after the takeover", async () => {
    let release = () => undefined as void;
    const gate = new Promise<void>((x) => (release = x));
    const r = await rig([{ text: "late" }], { timer: manualTimer().timer });
    const h = createKernel(DEFINITION, r.deps).start(SPEC, {
      ...r.env,
      model: hangs(r.model, 1, gate),
    });
    await until(() => kinds(r).at(-1) === "model.call.requested");
    r.ledger.kill(RUN);
    expect((await r.ledger.acquire(RUN, KERNEL_PRODUCERS)).ok).toBe(true);
    const taken = kinds(r).length;
    release();
    expect(await h.exit).toMatchObject({ kind: "suspended", stop: "superseded" });
    expect(kinds(r)).toHaveLength(taken);
  });

  it.each([
    ["superseded", "superseded"],
    ["unavailable", "ledger_unavailable"],
  ] as const)(
    "a resumed run's lost lease (%s) is the driver stop %s, and the run stays suspended",
    async (why, stop) => {
      const { r } = await crashed([{ text: "x" }], 1);
      let release = () => undefined as void;
      const gate = new Promise<void>((x) => (release = x));
      const { b } = binding(r);
      const { k, model, env } = second(r, b, [{ text: "slow" }], { timer: manualTimer().timer });
      const h = k.resume(RUN, { ...env, model: hangs(model, 1, gate) });
      await until(() => model.requests.length === 1);
      r.ledger.lose(RUN, why);
      release();
      expect(await h.exit).toMatchObject({ kind: "suspended", stop });
      expect(terminals(r)).toEqual([]);
    },
  );
});

describe("resume refolds the run from its ledger under the fenced claim (AC2; REQ-KRN-131, REQ-POS-107, REQ-POS-406)", () => {
  it("resumes with the KernelState its ledger folds to, the strategy refolded from the facts after the header", async () => {
    const tools = plane();
    const { r } = await crashed([{ calls: ["read"] }, { text: "cut" }], 2, {
      tools,
      decisions: { context: () => CONTEXT },
    });
    const { b } = binding(r);
    const { k, s, env } = second(r, b, [{ text: "done" }], { tools: plane() });
    const replayed = await k.replay(RUN);
    expect(replayed.ok).toBe(true);
    const state = (replayed as { value: { turn: number; step: number; openStep: boolean } }).value;
    expect([state.turn, state.step, state.openStep]).toEqual([1, 2, true]);
    await k.resume(RUN, env).exit;
    const started = kinds(r).indexOf("ledger.run.started");
    const [first, at] = s.seen[0] ?? [];
    expect(first).toEqual(kinds(r).slice(started + 1, at));
    expect(tools.executed).toHaveLength(1);
  });

  it("records the run's code identity on its takeover: the header's plan digest and the strategy binding kernel.strategy.bound records (T93b; D-T78-3)", async () => {
    const { r } = await crashed([{ text: "cut" }], 1);
    const { b } = binding(r);
    const { k, env } = second(r, b, [{ text: "done" }]);
    await k.resume(RUN, env).exit;
    const [plan] = payloadsOf(r, "compose.plan.bound") as unknown as {
      binding: { planDigest: string };
    }[];
    const [bound] = payloadsOf(r, "kernel.strategy.bound");
    expect(bound?.id).toBe(STRATEGY_ID);
    const [taken] = payloadsOf(r, "ledger.run.resumed") as unknown as {
      resume: { code: unknown };
    }[];
    // Valid against the committed run-resumed@1: the test ledger checks every body it is given.
    expect(taken?.resume.code).toEqual({
      check: "pinned",
      result: "equal",
      identity: {
        planDigest: plan?.binding.planDigest,
        strategy: { id: bound?.id, version: bound?.version, knobsHash: bound?.knobsHash },
      },
    });
  });

  it("takes the fenced claim: a second resumer is refused held while the first drives, and appends nothing", async () => {
    const { r } = await crashed([{ text: "x" }], 1);
    const { b } = binding(r);
    const { k, model, env } = second(r, b, [{ text: "slow" }], { timer: manualTimer().timer });
    void k.resume(RUN, { ...env, model: hangs(model, 1) });
    await until(() => model.requests.length === 1);
    const before = kinds(r).length;
    const refused = await k.resume(RUN, env).exit;
    expect(refused).toMatchObject({ kind: "resume_refused", refusal: { code: "held" } });
    expect(kinds(r)).toHaveLength(before);
  });

  it("never crosses an unknown its policy cannot answer; recovery's fail policy ends the run failed/unresolved_effects", async () => {
    const { r } = await crashed([{ text: "x" }], 1);
    const blocked = binding(r, {
      report: { unknown: [{ effect: 1, policy: "ask", refused: "ask_unsupported" }] } as never,
    });
    const first = second(r, blocked.b, [{ text: "never" }]);
    expect(await first.k.resume(RUN, first.env).exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "unresolved_effects", path: ["effects", 1] },
    });
    // Only the resumer's own reconstruction of the cut-off call follows the takeover: the kernel appends nothing.
    expect(after(r, "ledger.run.resumed")).toEqual(["model.call.failed"]);
    expect(first.model.requests).toEqual([]);
    // Its lease was released: the next resume is not refused held.
    const failing = binding(r, {
      report: {
        unknown: [{ effect: 1, policy: "fail" }],
        end: { kind: "failed", reason: "unresolved_effects" },
      } as never,
    });
    const next = second(r, failing.b, [{ text: "never" }]);
    expect(await next.k.resume(RUN, next.env).exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "failed", reason: "unresolved_effects", cause: "infrastructure" },
    });
    expect(next.model.requests).toEqual([]);
  });

  it("refuses a replay or resume over an altered committed sequence with a typed divergence, model-free and appending nothing", async () => {
    const { r } = await crashed([{ text: "x" }], 1);
    const { b, resumer } = binding(r);
    const patched = {
      ...r.ledger.reader,
      async *events(run: never, options?: never) {
        for await (const e of r.ledger.reader.events(run, options)) {
          yield e.seq === 4 ? { ...e, previous: `sha256:${"9".repeat(64)}` as const } : e;
        }
      },
    };
    const { k, model, env } = second(r, b, [], { ledger: { ...r.ledger, reader: patched } });
    expect(await k.replay(RUN)).toMatchObject({
      ok: false,
      error: { code: "replay_diverged", path: ["events", 4] },
    });
    const before = kinds(r).length;
    expect(await k.resume(RUN, env).exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "replay_diverged" },
    });
    expect([kinds(r).length, resumer.requests.length, model.requests.length]).toEqual([
      before,
      0,
      0,
    ]);
  });

  it("parks after maxResumesWithoutProgress resumes with no progress fact, never failing; only a recorded unpark moves it on", async () => {
    const { r } = await crashed([{ text: "x" }], 1);
    const { b } = binding(r);
    for (let i = 1; i <= 4; i += 1) {
      const { k, model, env } = second(r, b, [], { timer: manualTimer().timer });
      void k.resume(RUN, { ...env, model: hangs(model, 1) });
      await until(() => model.requests.length === 1);
      r.ledger.kill(RUN);
    }
    const fifth = second(r, b, []);
    expect(await fifth.k.resume(RUN, fifth.env).exit).toMatchObject({
      kind: "parked",
      resumesWithoutProgress: 5,
    });
    expect(terminals(r)).toEqual([]);
    expect(
      kinds(r).filter((x) => ["ledger.step.closed", "ledger.turn.closed"].includes(x)),
    ).toEqual([]);
    expect(await fifth.k.resume(RUN, fifth.env).exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "parked" },
    });
    const op = { by: { kind: "operator", id: "principal-op" }, operation: "op-unpark-1" } as never;
    const moved = second(r, b, [{ text: "done" }]);
    expect(await moved.k.unpark(RUN, op, moved.env).exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed" },
    });
    expect(kinds(r).filter((x) => x === "ledger.run.unparked")).toHaveLength(1);
  });

  it("forks into a new run whose ledger.run.created carries forkOf with the source's exclusive position", async () => {
    const r = await rig([{ text: "done" }], {
      ids: { next: () => "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a78" },
    });
    const h = createKernel(DEFINITION, r.deps).fork(RUN, 3 as never, SPEC, r.env);
    await h.exit;
    expect(h.run.run).not.toBe(RUN_ID);
    expect(r.ledger.headers[0]?.forkOf).toEqual({ run: RUN_ID, before: 3 });
    expect(payloadsOf(r, "ledger.run.created")[0]).toMatchObject({
      forkOf: { run: RUN_ID, before: 3 },
    });
  });

  it("reconciles a reservation its crash left open at its bound before the next model call, and never reuses its attempt id (D-T77a-1)", async () => {
    const { r } = await crashed([{ text: "cut" }], 1);
    const { b } = binding(r);
    const { k, model, env } = second(r, b, [{ text: "done" }]);
    expect(await k.resume(RUN, env).exit).toMatchObject({ kind: "ended" });
    const tail = after(r, "ledger.run.resumed");
    expect(tail.indexOf("budget.reservation.released")).toBeLessThan(
      tail.indexOf("model.call.requested"),
    );
    expect(payloadsOf(r, "budget.reservation.released")).toEqual([
      expect.objectContaining({
        attempt: `${RUN_ID}:1:1`,
        basis: expect.objectContaining({ input_tokens: "estimated" }) as unknown,
      }) as unknown,
    ]);
    // retry_step re-enters the interrupted step at its next attempt, a fresh reservation id.
    expect(payloadsOf(r, "kernel.retry.scheduled")).toEqual([
      expect.objectContaining({ call: 1, attempt: 2, errorClass: "aborted" }) as unknown,
    ]);
    expect(model.requests.map((q) => [q.call, q.attempt, q.purpose])).toEqual([[1, 2, "retry"]]);
    expect(payloadsOf(r, "budget.usage.consumed").map((p) => p.attempt)).toEqual([`${RUN_ID}:1:2`]);
  });

  it("charges a call completed before its consumption with its recorded usage, with no release, and closes its step", async () => {
    const r = await rig([{ text: "answered" }], { timer: manualTimer().timer });
    const live = r.deps.guard;
    const deps = {
      ...r.deps,
      guard: ((run, seams) => {
        const g = live(run, seams);
        return { ...g, afterResponse: () => new Promise(() => undefined) };
      }) as KernelDeps["guard"],
    };
    void createKernel(DEFINITION, deps).start(SPEC, r.env);
    await until(() => kinds(r).at(-1) === "model.call.completed");
    r.ledger.kill(RUN);
    const { b } = binding(r);
    const { k, env } = second(r, b, [{ text: "done" }]);
    expect(await k.resume(RUN, env).exit).toMatchObject({ kind: "ended" });
    expect(payloadsOf(r, "budget.reservation.released")).toEqual([]);
    expect(payloadsOf(r, "budget.usage.consumed").map((p) => p.attempt)).toEqual([
      `${RUN_ID}:1:1`,
      `${RUN_ID}:2:1`,
    ]);
    // The step its crash interrupted closes with the typed synthetic result: an error stop, nothing proposed.
    expect(payloadsOf(r, "ledger.step.closed")[0]).toEqual({
      turn: 1,
      step: 1,
      stop: "error",
      proposed: 0,
      truncated: false,
    });
  });
});

describe("an interrupted stream recovers by retry_step (AC3; REQ-KRN-118)", () => {
  it("a stream cut mid-response is retried as attempt n+1, charged per attempt, and no settled effect runs again", async () => {
    const tools = plane();
    const r = await rig([{ calls: ["read"] }, { text: "part", cut: true }, { text: "done" }], {
      tools,
      decisions: { context: () => CONTEXT },
    });
    const exit = await createKernel(DEFINITION, r.deps).start(SPEC, r.env).exit;
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(tools.executed).toHaveLength(1);
    expect(payloadsOf(r, "kernel.retry.scheduled")).toEqual([
      expect.objectContaining({ call: 2, attempt: 2, errorClass: "transport" }) as unknown,
    ]);
    expect(payloadsOf(r, "budget.usage.consumed").map((p) => p.attempt)).toEqual([
      `${RUN_ID}:1:1`,
      `${RUN_ID}:2:1`,
      `${RUN_ID}:2:2`,
    ]);
  });

  it("continue_from_partial stays refused at C0 (ADR-072, ADR-165): the run is refused at its header and never driven", async () => {
    const r = await rig([{ text: "never" }]);
    const envelope = { ...POLICY, streamRecovery: "continue_from_partial" } as typeof POLICY;
    const exit = await createKernel({ ...DEFINITION, envelope }, r.deps).start(SPEC, r.env).exit;
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "refused", reason: "definition_invalid" },
      refusal: { code: "limit_unsupported", path: ["envelope", "streamRecovery"] },
    });
    expect(r.model.requests).toEqual([]);
  });
});

describe("every side-effecting call checkpoints through the effect seam (AC4; REQ-POS-108, -207, -208, -305, -403)", () => {
  const run = async (env: (r: Rig, log: Checkpoint[]) => RunEnv, bypass = false) => {
    const log: Checkpoint[] = [];
    const tools = gatedPlane(log, bypass);
    const r = await rig([{ calls: ["read", "grep"] }, { text: "done" }], {
      tools,
      decisions: { context: () => CONTEXT },
    });
    await createKernel(DEFINITION, r.deps).start(SPEC, env(r, log)).exit;
    return { findings: checkpointFindings(log, ["read", "grep"]), tools, log };
  };

  it("the kernel composition passes: each call's intent with its class precedes its action", async () => {
    const { findings, log } = await run((r, log) => ({ ...r.env, effects: loggingGate(log) }));
    expect(findings).toEqual([]);
    expect(log).toEqual([
      { intent: "read", class: "observe" },
      { action: "read" },
      { intent: "grep", class: "observe" },
      { action: "grep" },
    ]);
  });

  it("a composition without the effect seam fails it: each side-effecting call is refused, typed, and never run", async () => {
    const { findings, tools } = await run((r) => {
      const { effects: _omitted, ...env } = r.env;
      return env;
    });
    expect(findings).toEqual(["read: never executed", "grep: never executed"]);
    expect(tools.executed).toEqual([]);
    expect(tools.refusals.map((x) => x.code)).toEqual(["seam_missing", "seam_missing"]);
  });

  it("a plane that runs around the gate fails it", async () => {
    const { findings } = await run((r, log) => ({ ...r.env, effects: loggingGate(log) }), true);
    expect(findings).toEqual([
      "read: executed with no intent recorded before it",
      "grep: executed with no intent recorded before it",
    ]);
  });

  it("a resumed run dispatches no settled effect again, and its record survives completion: a later resume is refused closed", async () => {
    const before = plane();
    const { r } = await crashed([{ calls: ["read"] }, { text: "cut" }], 2, {
      tools: before,
      decisions: { context: () => CONTEXT },
    });
    const { b } = binding(r, {
      report: {
        effects: [{ effect: 1, state: "settled", action: "none", class: "observe" }],
      } as never,
    });
    const resumedPlane = plane();
    const { k, env } = second(r, b, [{ text: "done" }], { tools: resumedPlane });
    expect(await k.resume(RUN, env).exit).toMatchObject({ kind: "ended" });
    expect([before.executed.length, resumedPlane.executed.length]).toEqual([1, 0]);
    const record = kinds(r);
    const replayed = await k.replay(RUN);
    expect(replayed).toMatchObject({
      ok: true,
      value: { terminal: { kind: "ledger.run.completed" } },
    });
    expect(await k.resume(RUN, env).exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "closed", terminal: { seq: record.length } },
    });
    expect(kinds(r)).toEqual(record);
  });
});

describe("K1's `any` at resume (T90a AC4; ADR-288): the start's judgement re-read through the binding", () => {
  const probe = (level: "full" | "none") => createFakeProbe({ level }).probe({} as never);
  const ECHO = { kind: "argv", argv: ["echo", "tests"] } as const;
  const REQUEST = { stop: "cooperative", environment: { exposures: [], allowlist: {} } };
  /** A run of `tools` admitted under a full probe at start, cut by a crash, then resumed by a second kernel whose binding's `probes` is `probes` (absent when undefined). */
  async function resumed(tools: "any" | "exec", probes?: ResumeBinding["probes"]) {
    const fence = { holder: "h-1", generation: 1 } as never;
    const sandbox = createFakeExec({ placement: "p-1", fence }, { random: seededRandom(1) });
    const seen: string[] = [];
    const toolPlane = plane(
      async (tool, permit) => (
        permit.exec &&
          seen.push((await permit.exec.exec(ECHO, { ...REQUEST, fence } as never)).kind),
        okOutcome(tool)
      ),
      undefined,
      () => ({ command: ECHO }),
    );
    const over = {
      strategy: Object.assign(strategy(), { requires: { tools } }),
      tools: toolPlane,
      admission: {
        admit: async () => ({ kind: "admitted", probes: [await probe("full")] }) as const,
      },
    } as Partial<KernelDeps>;
    // As `crashed`, with the run's ExecHandle bound at start too, which an `exec` strategy's admission requires.
    const r = await rig([{ text: "cut by the crash" }], { timer: manualTimer().timer, ...over });
    createKernel(DEFINITION, r.deps).start(SPEC, {
      ...r.env,
      model: hangs(r.model, 1),
      exec: sandbox,
    });
    await until(() => kinds(r).at(-1) === "model.call.requested");
    r.ledger.kill(RUN);
    const { b } = binding(r);
    const { k, env } = second(
      r,
      { ...b, ...(probes ? { probes } : {}) },
      [{ calls: ["read"] }, { text: "done" }],
      over,
    );
    const exit = await k.resume(RUN, { ...env, exec: sandbox }).exit;
    return { exit, seen, executed: toolPlane.executed.length, r };
  }

  it("a resumed `any` run whose binding's probes show enforcement gets the handle", async () => {
    const { exit, seen } = await resumed("any", async () => [await probe("full")]);
    expect([exit, seen]).toMatchObject([
      { kind: "ended", outcome: { kind: "completed" } },
      ["completed"],
    ]);
  });

  it.each([
    ["no probes member", undefined],
    ["a member that throws", () => Promise.reject(new Error("fault"))],
    ["a member that answers no report", async () => []],
    ["a report at none", async () => [await probe("none")]],
  ] as const)(
    "with %s, a resumed `any` run fails closed: its first exec call ends refused/enforcement_unavailable",
    async (_name, probes) => {
      const { exit, seen, executed, r } = await resumed("any", probes as ResumeBinding["probes"]);
      expect(exit).toMatchObject({
        kind: "ended",
        outcome: { kind: "refused", by: "sandbox", reason: "enforcement_unavailable" },
        refusal: { code: "enforcement_unavailable" },
      });
      expect([seen, executed, terminals(r)]).toEqual([[], 0, ["ledger.run.refused"]]);
    },
  );

  it("a resumed `exec` run is offered the handle on its start's admission, as at T90's close", async () => {
    const { exit, seen } = await resumed("exec");
    expect([exit, seen]).toMatchObject([
      { kind: "ended", outcome: { kind: "completed" } },
      ["completed"],
    ]);
  });
});
