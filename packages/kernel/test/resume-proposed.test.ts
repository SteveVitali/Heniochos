import "./no-network.js";
// T94n.2a's restored calls (ADR-340; REQ-KRN-415): a resume restores the calls a closed step proposed, through the
// binding's `proposed` member over that step's own completion, and answers each exactly once. Under a turn the
// record keeps open the strategy dispatches them; under a turn it closed the kernel answers them as one batch at
// the resumed turn's first boundary, a permitted call `cancelled`. A call the record answers is never dispatched
// again, and an answer the record does not hold suspends the run. Each resume is a second kernel over the same
// test ledger through T41's stand-in resumer (`resume-support.ts`), its models scripted.
import { type EventEnvelope, ok } from "@heniochos/contracts";
import type {
  Authorization,
  CapabilityRequirement,
  Decision,
  DecisionPoint,
} from "@heniochos/contracts/authority";
import type { Observation, RunEnv } from "@heniochos/contracts/harness";
import type { ModelEvent, UsageRecord } from "@heniochos/contracts/model";
import type { EventDraft } from "@heniochos/contracts/run";
import { createFakeDecisionPoint } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  type ApprovalWaits,
  type KernelDeps,
  type KernelRunHandle,
  type PlaneCall,
  type ResumeBinding,
  createKernel,
} from "../src/index.js";
import {
  CONTEXT,
  DEFINITION,
  READ,
  RUN,
  SPEC,
  type Rig,
  type StandInPlane,
  type Turn,
  kinds,
  manualTimer,
  okOutcome,
  payloadsOf,
  plane,
  recorder,
  rig,
  scriptedModel,
  strategy,
  toolLoop,
} from "./support.js";
import {
  type Checkpoint,
  checkpointFindings,
  gatedPlane,
  holding,
  intentGate,
  loggingGate,
  never,
  standInResumer,
  toolRecorder,
} from "./resume-support.js";

type ToolCall = Extract<ModelEvent, { type: "tool_call" }>;
type Proposed = NonNullable<ResumeBinding["proposed"]>;
async function until(f: () => boolean) {
  for (let i = 0; i < 2_000 && !f(); i += 1) {
    await new Promise((x) => setImmediate(x));
  }
  expect(f()).toBe(true);
}
const callOf = (e: EventEnvelope) => (e.payload as { call: number }).call;
/** The calls the first kernel's model streamed for a completion, as `model` stores its response. */
const callsOf = (r: Rig, e: EventEnvelope) =>
  (r.model.recorded[callOf(e) - 1] ?? []).filter((x): x is ToolCall => x.type === "tool_call");
/** The member as T94n.7's binding answers: the stored calls, with the ids the record answers. */
const member =
  (r: Rig, answered?: readonly string[]): Proposed =>
  async (e) => ({ calls: callsOf(r, e), ...(answered ? { answered } : {}) });
/** The resume binding over the stand-in resumer; `usage` reads the first model's recorded usage. */
const bound = (r: Rig, proposed?: Proposed, report = {}): ResumeBinding => ({
  resumer: standInResumer(r.ledger, { report }),
  recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
  usage: async (e) =>
    (r.model.recorded[callOf(e) - 1]?.at(-1) as { usage: UsageRecord } | undefined)?.usage,
  ...(proposed ? { proposed } : {}),
});
/** The first process: a kernel over `tools`, its completions carrying their call counts. */
async function first(
  turns: readonly Turn[],
  tools: StandInPlane,
  env: (r: Rig) => Partial<RunEnv> = () => ({}),
  over: Partial<KernelDeps> = {},
) {
  const r = await rig(turns, {
    timer: manualTimer().timer,
    calls: toolRecorder(),
    tools,
    ...over,
  });
  const h = createKernel(DEFINITION, r.deps).start(SPEC, { ...r.env, ...env(r) });
  return { r, h };
}
/**
 * The first process killed at its `at`-th proposal: the step closed with `calls`, each call before it dispatched
 * through the intent gate, so its intent is on the record, and none after it begun.
 */
async function crashed(calls: readonly string[], at = 1, over: Partial<KernelDeps> = {}) {
  const log: Checkpoint[] = [];
  const tools = holding(gatedPlane(log), at);
  const { r } = await first(
    [{ calls }],
    tools,
    (x) => ({ effects: intentGate(x.ledger, log) }),
    over,
  );
  await until(() => tools.held());
  r.ledger.kill(RUN);
  return { r, tools };
}
/** The first process stopped `host_shutdown` on the close's observation, its dispatch breaking before any call. */
async function stopped(turns: readonly Turn[], tools: StandInPlane = plane()) {
  const ref: { h?: KernelRunHandle } = {};
  const s = strategy((o, k) => {
    if (o.last?.proposed) {
      ref.h?.stop("host_shutdown");
    }
    return toolLoop(o, k);
  });
  const { r, h } = await first(turns, tools, () => ({}), { strategy: s });
  ref.h = h;
  expect(await h.exit).toEqual({ kind: "suspended", stop: "host_shutdown" });
  expect(kinds(r).slice(-3)).toEqual([
    "ledger.step.closed",
    "ledger.turn.closed",
    "ledger.run.suspended",
  ]);
  // A fresh start's writer holds no lease the test ledger can release: its holder is gone.
  r.ledger.kill(RUN);
  return r;
}
/** A later process's kernel resuming the run: its strategy `toolLoop`, each decision kept with its model's request count. */
function resumed(
  r: Rig,
  b: ResumeBinding,
  turns: readonly Turn[],
  tools: StandInPlane,
  env: Partial<RunEnv> = {},
  over: Partial<KernelDeps> = {},
) {
  const model = scriptedModel(turns, r.ledger);
  const seen: [Observation, number][] = [];
  const s = strategy((o, k) => (seen.push([o, model.requests.length]), toolLoop(o, k)));
  const k = createKernel(DEFINITION, { ...r.deps, strategy: s, resume: b, tools, ...over });
  const h = k.resume(RUN, { ...r.env, model, ...env });
  return { h, exit: h.exit, model, seen };
}
/** Each decision: the restored or last close's proposed count (null: none), the outcomes' tools, and the requests made. */
const decisions = (seen: readonly [Observation, number][]) =>
  seen.map(([o, n]) => [o.last?.proposed ?? null, o.outcomes.map((x) => x.tool), n]);
const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const COMPLETED = { kind: "ended", outcome: { kind: "completed" } };
const CANCELLED = (tool: string) => ({ kind: "cancelled", tool, stop: "cooperative" });

describe("a turn the record keeps open: the strategy dispatches the restored calls (ADR-340; REQ-KRN-415)", () => {
  it("(a) a custom strategy's dispatch: the restored call runs once through effect, with its recorded id and arguments, before the resumed model's first request", async () => {
    const { r } = await crashed(["read"]);
    const log: Checkpoint[] = [];
    const tools = gatedPlane(log);
    // Asked first, the resumed model would propose another call.
    const s = resumed(r, bound(r, member(r)), [{ calls: ["grep"] }, { text: "done" }], tools, {
      effects: loggingGate(log),
    });
    expect(await s.exit).toMatchObject(COMPLETED);
    expect(checkpointFindings(log, ["read"])).toEqual([]);
    expect(tools.executed.map((x) => x.call.proposed)).toEqual([
      r.model.recorded[0]?.[1],
      expect.objectContaining({ name: "grep" }) as unknown,
    ]);
    expect(tools.executed[0]?.call.proposed).toEqual({
      type: "tool_call",
      call: "c1-0",
      name: "read",
      argumentsJson: "{}",
      parsed: {},
    });
    expect(tools.proposedEffects).toHaveLength(2);
    expect(decisions(s.seen)).toEqual([
      [1, [], 0],
      [null, ["read"], 0],
      [1, [], 1],
      [null, ["grep"], 1],
      [0, [], 2],
    ]);
    expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task"]);
  });

  it("(a) without the member: nothing is restored, so the strategy steps and the call is never dispatched (as before T94n.2a)", async () => {
    const { r } = await crashed(["read"]);
    const tools = plane();
    const s = resumed(r, bound(r), [{ calls: ["grep"] }, { text: "done" }], tools);
    expect(await s.exit).toMatchObject(COMPLETED);
    expect(tools.executed.map((x) => x.call.tool)).toEqual(["grep"]);
    expect(decisions(s.seen)[0]).toEqual([null, [], 0]);
  });

  it("(c) a stop inside a batch: the calls the record answers are never proposed, decided or run again; the rest are dispatched once", async () => {
    const { r, tools: before } = await crashed(["read", "grep", "glob"], 2);
    const after: Checkpoint[] = [];
    const tools = gatedPlane(after);
    const s = resumed(r, bound(r, member(r, ["c1-0"])), [{ text: "done" }], tools, {
      effects: intentGate(r.ledger, after),
    });
    expect(await s.exit).toMatchObject(COMPLETED);
    expect([before.executed, tools.executed].map((x) => x.map((c) => c.call.tool))).toEqual([
      ["read"],
      ["grep", "glob"],
    ]);
    expect(tools.proposedEffects).toHaveLength(2);
    expect(decisions(s.seen)).toEqual([
      [3, [], 0],
      [null, ["grep", "glob"], 0],
      [0, [], 1],
    ]);
    expect(kinds(r).filter((k) => k === "effects.effect.intended")).toHaveLength(3);
  });
});

describe("a turn the record closed: the batch answers the restored calls at the resumed turn's first boundary (ADR-340; REQ-KRN-415, REQ-POS-207)", () => {
  it("(b) a recorded host stop before the dispatch: each restored call is proposed and decided, refused `cancelled` through the plane and never run, before the resumed model's first request", async () => {
    const r = await stopped([{ calls: ["read"] }]);
    const tools = plane();
    const s = resumed(r, bound(r, member(r)), [{ text: "done" }], tools);
    expect(await s.exit).toMatchObject(COMPLETED);
    expect([tools.proposedEffects.length, tools.executed.length]).toEqual([1, 0]);
    expect(tools.refusals.map((x) => x.code)).toEqual(["cancelled"]);
    expect(s.seen[0]?.[0].outcomes).toEqual([CANCELLED("read")]);
    expect(decisions(s.seen)).toEqual([
      [null, ["read"], 0],
      [0, [], 1],
    ]);
    expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task", "continue"]);
  });

  it("(b) its second resume: the `continue` turn an earlier resume opened is not the step's, so the batch still answers the call `cancelled`", async () => {
    const r = await stopped([{ calls: ["read"] }]);
    const held = holding(plane(), 1);
    resumed(r, bound(r, member(r)), [{ text: "never sent" }], held);
    await until(() => held.held());
    r.ledger.kill(RUN);
    const tools = plane();
    const s = resumed(r, bound(r, member(r)), [{ text: "done" }], tools);
    expect(await s.exit).toMatchObject(COMPLETED);
    expect([tools.proposedEffects.length, tools.executed.length, held.executed.length]).toEqual([
      1, 0, 0,
    ]);
    expect(tools.refusals.map((x) => x.code)).toEqual(["cancelled"]);
    expect(s.seen[0]?.[0].outcomes).toEqual([CANCELLED("read")]);
    // The second resume keeps the turn the first opened.
    expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task", "continue"]);
  });
  it("(d) a stop inside a batch: the batch answers only the call the record leaves unanswered, `cancelled`; the answered call is never proposed again", async () => {
    const log: Checkpoint[] = [];
    const ref: { h?: KernelRunHandle } = {};
    const before = gatedPlane(log);
    // Call 1's execute stops the run once its intent is durable: the stop wins the call's race, so the batch breaks.
    const { r, h } = await first([{ calls: ["read", "grep"] }], before, (x) => ({
      effects: intentGate(x.ledger, log, (n) => n === 1 && ref.h?.stop("host_shutdown")),
    }));
    ref.h = h;
    expect(await h.exit).toEqual({ kind: "suspended", stop: "host_shutdown" });
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([
      { target: "tool", stop: "cooperative" },
    ]);
    r.ledger.kill(RUN);
    const tools = plane();
    const s = resumed(r, bound(r, member(r, ["c1-0"])), [{ text: "done" }], tools);
    expect(await s.exit).toMatchObject(COMPLETED);
    expect([before.executed.length, tools.proposedEffects.length, tools.executed.length]).toEqual([
      1, 1, 0,
    ]);
    expect(tools.refusals.map((x) => x.code)).toEqual(["cancelled"]);
    expect(s.seen[0]?.[0].outcomes).toEqual([CANCELLED("grep")]);
  });
});

describe("the record's answers: a call it answers is never restored, and an answer it does not hold suspends the run (ADR-340)", () => {
  it.each([
    ["answers every call", (r: Rig) => member(r, ["c1-0", "c1-1"])],
    ["answers nothing", (): Proposed => async () => undefined],
  ])(
    "(e) both intents on the record before a kill, and a member that %s: nothing is restored, each call ran once",
    async (_, proposed) => {
      const log: Checkpoint[] = [];
      const before = gatedPlane(log);
      const at = { held: false };
      // Call 2's execute hangs once its intent is durable, and the holder is killed there.
      const { r } = await first([{ calls: ["read", "grep"] }], before, (x) => ({
        effects: intentGate(x.ledger, log, (n) => (n === 2 ? ((at.held = true), never()) : n)),
      }));
      await until(() => at.held);
      r.ledger.kill(RUN);
      const tools = plane();
      const report = {
        effects: [{ effect: 2, state: "settled", action: "none", class: "observe" }],
      };
      const s = resumed(r, bound(r, proposed(r), report), [{ text: "done" }], tools);
      expect(await s.exit).toMatchObject(COMPLETED);
      expect([before.executed.length, tools.proposedEffects.length]).toEqual([2, 0]);
      expect(decisions(s.seen)[0]).toEqual([null, [], 0]);
    },
  );

  const other: ToolCall = {
    type: "tool_call",
    call: "c9-9",
    name: "glob",
    argumentsJson: "{}",
    parsed: {},
  };
  const answering =
    (f: (calls: ToolCall[]) => ToolCall[]) =>
    (r: Rig): Proposed =>
    async (e) => ({ calls: f(callsOf(r, e)) });
  it.each([
    ["one call more than the close proposed", 1, answering((c) => [...c, other])],
    ["a repeated call id", 1, answering((c) => c.map((x) => ({ ...x, call: "c1-0" })))],
    ["a call with an empty id", 1, answering((c) => c.map((x, i) => (i ? { ...x, call: "" } : x)))],
    [
      "a part that is not a tool call",
      1,
      answering((c) => c.map((x, i) => (i ? ({ type: "text_delta" } as never) : x))),
    ],
    ["an answered id that names no call", 2, (r: Rig) => member(r, ["c9-9"])],
    ["a repeated answered id", 2, (r: Rig) => member(r, ["c1-0", "c1-0"])],
    ["an empty answered set while an intent follows the close", 2, (r: Rig) => member(r)],
    ["an answered id while no answer follows the close", 1, (r: Rig) => member(r, ["c1-0"])],
    [
      "a throw",
      1,
      (): Proposed => async () => {
        throw new Error("the stored response is unreadable");
      },
    ],
  ])(
    "(f) %s: the run suspends `ledger_unavailable`, nothing dispatched and the plane never called",
    async (_, at, proposed) => {
      const { r } = await crashed(["read", "grep"], at);
      const tools = plane();
      const s = resumed(r, bound(r, proposed(r)), [{ text: "never sent" }], tools);
      expect(await s.exit).toEqual({ kind: "suspended", stop: "ledger_unavailable" });
      expect([
        tools.proposedEffects.length,
        tools.executed.length,
        tools.refusals.length,
        s.model.requests.length,
        s.seen.length,
      ]).toEqual([0, 0, 0, 0, 0]);
    },
  );

  it("(f) a completion that does not carry its call count: the run suspends `ledger_unavailable`, nothing dispatched", async () => {
    const { r } = await crashed(["read"], 1, { calls: recorder() });
    const tools = plane();
    const s = resumed(r, bound(r, member(r)), [{ text: "never sent" }], tools);
    expect(await s.exit).toEqual({ kind: "suspended", stop: "ledger_unavailable" });
    expect([tools.proposedEffects.length, s.model.requests.length]).toEqual([0, 0]);
  });
});

describe("a restored call that asks takes the landed ask's wait (ADR-340; ADR-330 decision 4; REQ-KRN-415)", () => {
  const WRITE = { ...READ, kind: "fs.write" } as CapabilityRequirement;
  const writes = (call: PlaneCall) => (call.tool === "write" ? [WRITE] : [READ]);
  const AUTH = { authorization: "minted-by-revalidator" } as unknown as Authorization;
  const ASK = {
    verdict: "ask",
    approval: "ap-1",
    binding: H("b"),
    class: "routine",
    deadline: new Date(60_000).toISOString(),
  } as Decision;
  /** The run's decision point: an ask for a write, else the fake's verdict. */
  function asking(): DecisionPoint {
    const fake = createFakeDecisionPoint({ permit: ["fs.read"] });
    return {
      ...fake,
      decide: async (effect, context, options) =>
        effect.requirements.some((x) => x.kind === "fs.write")
          ? ASK
          : fake.decide(effect, context, options),
    };
  }
  /** Stage A's wait over control.test.ts's stand-in suspension; woken at once when `wake`, its revalidator permitting. */
  const waits = (wake: boolean): ApprovalWaits => ({
    suspend: async () =>
      ok({
        kind: "ledger.run.suspended",
        schema: { id: "heniochos/ledger/run-suspended@1", digest: H("0") },
        payload: {
          waits: [
            {
              id: "wait-ap-1",
              source: {
                kind: "hitl_response",
                approval: "ap-1",
                effect: 1,
                request: { seq: 4, hash: H("4") },
              },
              tier: "wait",
              ttl: { kind: "deadline", at: new Date(60_000).toISOString() },
            },
          ],
          counters: { activeMs: 0, steps: 1, modelCalls: 1, effects: 0 },
          clock: { confirmedAt: new Date(0).toISOString() },
        },
      } as unknown as EventDraft),
    ...(wake ? { answered: async () => undefined } : {}),
    revalidator: {
      revalidate: async () => ({ verdict: "permit", authorization: AUTH }) as Decision,
    },
  });

  it("(g) under a kept turn: the turn closes awaiting_decision with stage A's suspension, and nothing runs before the answer", async () => {
    const { r } = await crashed(["write"]);
    const tools = plane(undefined, writes);
    const s = resumed(
      r,
      bound(r, member(r)),
      [{ text: "never sent" }],
      tools,
      { decide: asking() },
      { approvals: waits(false) },
    );
    expect(await s.exit).toEqual({ kind: "awaiting_decision", approval: "ap-1" });
    expect(kinds(r).slice(-2)).toEqual(["ledger.turn.closed", "ledger.run.suspended"]);
    expect(payloadsOf(r, "ledger.turn.closed").at(-1)).toMatchObject({
      outcome: { kind: "awaiting_decision" },
    });
    expect([tools.proposedEffects.length, tools.executed.length, s.model.requests.length]).toEqual([
      1, 0, 0,
    ]);
  });

  it("(g) under a closed turn: the ask approved in place runs once in the turn its answer opens, and the permitted call after it is still answered `cancelled`", async () => {
    const r = await stopped([{ calls: ["write", "read"] }]);
    const tools = plane(undefined, writes);
    const s = resumed(
      r,
      bound(r, member(r)),
      [{ text: "done" }],
      tools,
      { decide: asking() },
      { approvals: waits(true) },
    );
    expect(await s.exit).toMatchObject(COMPLETED);
    expect(tools.executed.map((x) => [x.call.tool, x.permit.authorization])).toEqual([
      ["write", AUTH],
    ]);
    expect(tools.refusals.map((x) => x.code)).toEqual(["cancelled"]);
    expect(s.seen[0]?.[0].outcomes).toEqual([okOutcome("write"), CANCELLED("read")]);
    expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual([
      "task",
      "continue",
      "continue",
    ]);
  });
});
