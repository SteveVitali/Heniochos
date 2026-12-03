import "./no-network.js";
// T94m.2 deliverables 1 and 2 (ADR-330; D-T59-5's `interrupt` clause and D-T94h-1's T94m clause; REQ-KRN-122,
// REQ-KRN-121, REQ-KRN-415 and REQ-KRN-114 bound): the kernel's turn interrupt over T65's rig, and an
// in-flight stop's precedence over an aborted call's `budget_unpriced` verdict. Every stand-in is
// synthetic: no wall-clock sleep, no network, no real process. Each case was red at 4f0b9aa0, where
// neither the member nor the precedence existed.
import type { Decimal } from "@heniochos/contracts";
import type { CallOutcome, Directive, RunEnv } from "@heniochos/contracts/harness";
import type { ModelClient, ModelEvent, ModelRequest } from "@heniochos/contracts/model";
import type { ExecutionEnvelopePolicy } from "@heniochos/contracts/run";
import { type TariffBound, resolveExecutionEnvelope } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import {
  type KernelRunHandle,
  type Permit,
  type PlaneCall,
  type ResumeBinding,
  createKernel,
} from "../src/index.js";
import { compactionRig, manual, responses } from "./compaction-support.js";
import { standInResumer } from "./resume-support.js";
import {
  CONTEXT,
  DEFINITION,
  POLICY,
  RUN,
  SPEC,
  type Rig,
  bytesBound,
  inputPort,
  kinds,
  manualTimer,
  okOutcome,
  payloadsOf,
  plane,
  rig,
  scriptedModel,
  step,
  strategy,
  toolLoop,
  withBudget,
} from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const TEXT = (text: string) => ({ parts: [{ kind: "text", text }] }) as never;
const OP = (id: string) => ({ scope: RUN.scope, principal: "principal-1", id }) as never;
type Box = { h?: KernelRunHandle };
const aborted = (s: AbortSignal) =>
  new Promise<void>((resolve) =>
    s.aborted ? resolve() : s.addEventListener("abort", () => resolve(), { once: true }),
  );
type Hold = "abort" | "finish" | "pass";
/**
 * The rig's model, each call `hold` names held once it has started, `held` run and awaited first: until
 * its signal aborts, then `aborted` (`abort`) or its scripted rest, a `finish` in the drain (`finish`);
 * `pass` holds nothing more.
 */
function holding(
  r: Pick<Rig, "model">,
  hold: (q: ModelRequest, n: number) => Hold | undefined,
  held: (n: number, signal: AbortSignal) => unknown,
): ModelClient {
  return {
    ...r.model,
    async *stream(q: ModelRequest, c: never, o: { readonly signal: AbortSignal }) {
      const n = r.model.requests.length + 1;
      let way = hold(q, n);
      for await (const e of r.model.stream(q, c, o)) {
        if (way && e.type !== "start") {
          const w = way;
          way = undefined;
          await held(n, o.signal);
          if (w !== "pass") {
            await aborted(o.signal);
          }
          if (w === "abort") {
            yield { type: "aborted", by: "signal" } as unknown as ModelEvent;
            return;
          }
        }
        yield e;
      }
    },
  } as unknown as ModelClient;
}
/** The run's open turn, as its last committed opening names it. */
const open = (r: Pick<Rig, "ledger">) =>
  r.ledger.log.filter((e) => e.kind === "ledger.turn.opened").at(-1)?.payload as { turn: number };
/** The rig's tool loop, stepping again after a step that closed `error`, as a cut one does. */
const again = () => strategy((o, k) => (o.last?.stop === "error" ? step() : toolLoop(o, k)));
/** Starts `r`'s run under `policy` with `env`, its handle in `box` before any model call. */
function started(r: Rig, box: Box, env: Partial<RunEnv>, policy = POLICY, deps = r.deps) {
  box.h = createKernel({ ...DEFINITION, envelope: policy }, deps).start(SPEC, { ...r.env, ...env });
  return box.h.exit;
}
/** The rig's plane, whose running call is held until the kernel's cooperative stop after `running` runs. */
function stalled(running: () => void) {
  const p = plane();
  return {
    ...p,
    async execute(call: PlaneCall, permit: Permit, o?: { signal?: AbortSignal }) {
      p.executed.push({ call, permit });
      running();
      await aborted(o?.signal as AbortSignal);
      return okOutcome(call.tool);
    },
  };
}
const seen = () => {
  const outcomes: CallOutcome[] = [];
  return { outcomes, seams: { afterOutcome: (o: CallOutcome) => void outcomes.push(o) } };
};
const cancelled = { kind: "cancelled", tool: "read", stop: "cooperative" };

describe("the turn interrupt (deliverable 1; AC1)", () => {
  it.each([
    ["a follow-up sent during the step opens the next turn for itself", true, "input"],
    ["with none pending, the next turn opens to continue", false, "continue"],
  ] as const)(
    "cuts the in-flight attempt, recorded with the step's close, and closes the turn `awaiting_input`; %s, and the record replays",
    async (_name, follow, trigger) => {
      const port = inputPort();
      const box: Box = {};
      const r = await rig([{ text: "cut" }, { text: "done" }], {
        inputs: port.port,
        timer: manualTimer().timer,
        strategy: again(),
      });
      const model = holding(
        r,
        (_q, n) => (n === 1 ? "abort" : undefined),
        async () => {
          if (follow) {
            await box.h?.send(TEXT("next"), OP("op-1"), { whenBusy: "follow_up" });
          }
          box.h?.interrupt(1);
        },
      );
      expect(await started(r, box, { model })).toMatchObject({ outcome: { kind: "completed" } });
      expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([
        { target: "stream", stop: "cooperative" },
      ]);
      const k = kinds(r);
      const at = k.indexOf("kernel.interrupt.applied");
      expect(k.slice(at, at + 4)).toEqual([
        "kernel.interrupt.applied",
        "ledger.step.closed",
        "ledger.turn.closed",
        "ledger.turn.opened",
      ]);
      expect(payloadsOf(r, "ledger.turn.closed")[0]).toEqual({
        turn: 1,
        outcome: { kind: "awaiting_input", maxTokensHit: false },
      });
      expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task", trigger]);
      expect(r.model.requests.map((q) => [q.call, q.attempt])).toEqual([
        [1, 1],
        [2, 1],
      ]);
      expect((await createKernel(DEFINITION, r.deps).replay(RUN)).ok).toBe(true);
    },
  );

  it("closes the step as finished when a `finish` arrives in the drain, recording no stop: its call is answered `cancelled`, never run", async () => {
    const box: Box = {};
    const o = seen();
    const tools = plane();
    const r = await rig([{ calls: ["read"] }, { text: "done" }], {
      timer: manualTimer().timer,
      tools,
      seams: o.seams,
      strategy: again(),
    });
    const model = holding(
      r,
      (_q, n) => (n === 1 ? "finish" : undefined),
      () => box.h?.interrupt(1),
    );
    expect(await started(r, box, { model })).toMatchObject({ outcome: { kind: "completed" } });
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([]);
    expect(payloadsOf(r, "ledger.step.closed")[0]).toMatchObject({ stop: "tool_use", proposed: 1 });
    expect(o.outcomes).toEqual([cancelled]);
    expect([tools.executed, tools.refusals.map((x) => x.code)]).toEqual([[], ["cancelled"]]);
    expect(payloadsOf(r, "ledger.turn.closed")[0]).toMatchObject({
      outcome: { kind: "awaiting_input" },
    });
  });

  it("is inert for any turn but the open one and once the run is cancelled or ended; a stale call never reaches the next turn, and `send` and `cancel` are admitted after it", async () => {
    const port = inputPort();
    const box: Box = {};
    const inert: unknown[] = [];
    const r = await rig([{ text: "cut" }, { text: "held" }], {
      inputs: port.port,
      timer: manualTimer().timer,
      strategy: again(),
    });
    // Each call appends nothing, and leaves the held call's signal as it was.
    const quiet = (signal: AbortSignal, turns: readonly unknown[]) => {
      const [length, was] = [r.ledger.log.length, signal.aborted];
      for (const n of turns) {
        box.h?.interrupt(n as number);
      }
      inert.push([signal.aborted === was, r.ledger.log.length - length]);
    };
    const model = holding(
      r,
      () => "abort",
      async (n, signal) => {
        if (n === 1) {
          quiet(signal, [0, 2, Number.NaN, 1.5, "1", undefined]);
          return box.h?.interrupt(1);
        }
        quiet(signal, [1, 3]);
        await box.h?.send(TEXT("steer"), OP("op-1"), { whenBusy: "steer" });
        await box.h?.cancel("stop now", "principal");
        quiet(signal, [2]);
      },
    );
    expect(await started(r, box, { model })).toMatchObject({ outcome: { kind: "cancelled" } });
    expect(inert).toEqual([
      [true, 0],
      [true, 0],
      [true, 0],
    ]);
    expect(payloadsOf(r, "kernel.interrupt.applied")).toHaveLength(2);
    expect(kinds(r)).toContain("ledger.input.received");
    const length = r.ledger.log.length;
    box.h?.interrupt(2);
    expect(r.ledger.log.length).toBe(length);
  });

  it("reaches a turn a resume keeps open: the re-entered step's attempt is cut and the turn closes", async () => {
    const r = await rig([{ text: "never" }], { timer: manualTimer().timer, strategy: again() });
    const hung = {
      ...r.model,
      async *stream(...a: Parameters<ModelClient["stream"]>) {
        for await (const e of r.model.stream(...a)) {
          yield e;
          await new Promise<void>(() => undefined);
        }
      },
    } as ModelClient;
    void createKernel(DEFINITION, r.deps).start(SPEC, { ...r.env, model: hung });
    for (let i = 0; i < 2_000 && kinds(r).at(-1) !== "model.call.requested"; i += 1) {
      await new Promise((x) => setImmediate(x));
    }
    r.ledger.kill(RUN);
    const b: ResumeBinding = {
      resumer: standInResumer(r.ledger),
      recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
      usage: () => Promise.reject(new Error("no call completed")),
    };
    const box: Box = {};
    const second = { model: scriptedModel([{ text: "cut" }, { text: "done" }], r.ledger) };
    const model = holding(
      second,
      (_q, n) => (n === 1 ? "abort" : undefined),
      () => box.h?.interrupt(1),
    );
    box.h = createKernel(DEFINITION, { ...r.deps, resume: b }).resume(RUN, { ...r.env, model });
    expect(await box.h.exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([
      { target: "stream", stop: "cooperative" },
    ]);
    expect(payloadsOf(r, "ledger.turn.closed")[0]).toMatchObject({
      turn: 1,
      outcome: { kind: "awaiting_input" },
    });
    expect(second.model.requests.map((q) => [q.call, q.attempt])).toEqual([
      [1, 2],
      [2, 1],
    ]);
  });

  it("stops the running tool call, recorded; the batch's remaining calls, three to one tool, are never dispatched and each answered `cancelled`, and the turn closes after the batch", async () => {
    const box: Box = {};
    const o = seen();
    const tools = stalled(() => box.h?.interrupt(1));
    const r = await rig([{ calls: ["read", "read", "read", "read"] }, { text: "done" }], {
      timer: manualTimer().timer,
      tools,
      seams: o.seams,
    });
    expect(await started(r, box, {})).toMatchObject({ outcome: { kind: "completed" } });
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([
      { target: "tool", stop: "cooperative" },
    ]);
    expect(o.outcomes).toEqual([cancelled, cancelled, cancelled, cancelled]);
    expect([tools.executed.length, tools.refusals.map((x) => x.code)]).toEqual([
      1,
      ["cancelled", "cancelled", "cancelled"],
    ]);
    const k = kinds(r);
    expect(k.indexOf("ledger.turn.closed")).toBeGreaterThan(
      k.lastIndexOf("kernel.interrupt.applied"),
    );
    expect(r.model.requests).toHaveLength(2);
  });

  it("cuts a retry's wait with nothing in flight: no further attempt and no stop recorded, the step and the turn closed", async () => {
    const box: Box = {};
    const t = manualTimer(0);
    const backoff = {
      ...POLICY,
      retry: {
        ...POLICY.retry,
        backoff: {
          initialMs: 1_000,
          factor: 1,
          capMs: 1_000,
          jitter: false,
          honorRetryAfter: false,
        },
      },
    } as ExecutionEnvelopePolicy;
    const r = await rig([{ error: "overloaded" }, { text: "done" }], {
      timer: {
        sleep(ms, signal) {
          const slept = t.timer.sleep(ms, signal);
          if (ms === 1_000) {
            box.h?.interrupt(1);
          }
          return slept;
        },
      },
      strategy: again(),
    });
    expect(await started(r, box, {}, backoff)).toMatchObject({ outcome: { kind: "completed" } });
    expect(payloadsOf(r, "kernel.retry.scheduled")).toHaveLength(1);
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([]);
    expect(r.model.requests.map((q) => [q.call, q.attempt])).toEqual([
      [1, 1],
      [2, 1],
    ]);
    expect(kinds(r).filter((k) => /^ledger\.(step|turn)\.closed$/u.test(k))).toEqual([
      "ledger.step.closed",
      "ledger.turn.closed",
      "ledger.step.closed",
      "ledger.turn.closed",
    ]);
  });
});

describe("what bounds the turns that follow an interrupt (deliverable 1; ruling 0 for T94m.2, point 2)", () => {
  it("ends budget_exhausted at `steps` when every model step is interrupted", async () => {
    const box: Box = {};
    const r = await rig([], { timer: manualTimer().timer, strategy: again() });
    const model = holding(
      r,
      () => "abort",
      () => box.h?.interrupt(open(r).turn),
    );
    const exit = await started(r, box, { model }, withBudget({ steps: 2 }));
    expect(exit).toMatchObject({ outcome: { kind: "budget_exhausted", dimension: "steps" } });
    expect(payloadsOf(r, "kernel.interrupt.applied")).toHaveLength(2);
  });

  it("ends budget_exhausted at `tool_calls` when every dispatch is interrupted", async () => {
    const box: Box = {};
    const tools = stalled(() => box.h?.interrupt(open(r).turn));
    const r = await rig([{ calls: ["read"] }, { calls: ["read"] }, { calls: ["read"] }], {
      timer: manualTimer().timer,
      tools,
    });
    const exit = await started(r, box, {}, withBudget({ tool_calls: 2 }));
    expect(exit).toMatchObject({ outcome: { kind: "budget_exhausted", dimension: "tool_calls" } });
    expect(tools.executed).toHaveLength(2);
  });

  it("ends budget_exhausted at `model_calls` when every turn's summary is interrupted before any step; the summary the guard refuses is never sent", async () => {
    const box: Box = {};
    // A window whose kept tail (`keepRecent`'s 20,000 tokens) holds every response, and each turn's
    // compaction a tighter one, so each has a span to summarise with no new step.
    const tight = (n: number) => ({ ...manual, target: { fractionOfWindow: 0.025 - n / 200 } });
    const RECORDED = "context.compaction.recorded";
    const r = await compactionRig(responses(12), {
      strategy: strategy((o, k) =>
        o.turn.step > 12 && k.at(-1) !== RECORDED ? (tight(o.turn.turn) as Directive) : step(),
      ),
      summariser: { role: "compaction" },
      window: 200_000,
      over: { timer: manualTimer().timer },
    });
    const model = holding(
      r,
      (q) => (q.purpose === "compaction" ? "abort" : undefined),
      () => box.h?.interrupt(open(r).turn),
    );
    const exit = await started(r, box, { model }, withBudget({ model_calls: 15 }), r.deps);
    expect(exit).toMatchObject({ outcome: { kind: "budget_exhausted", dimension: "model_calls" } });
    // Four compactions: three summaries cut, and the fourth's, refused by the guard, never sent.
    expect(payloadsOf(r, RECORDED).map((p) => p.outcome)).toEqual(Array(4).fill("applied"));
    expect(r.model.requests.map((q) => q.purpose)).toEqual([
      ...responses(12).map(() => "main"),
      "compaction",
      "compaction",
      "compaction",
    ]);
    expect(payloadsOf(r, "kernel.interrupt.applied")).toHaveLength(3);
  });

  it("ends failed/no_progress on the manual clock when each turn is interrupted before its first step", async () => {
    const box: Box = {};
    let now = 0;
    // The host interrupts each turn before its first step, each 4 minutes on.
    const host = strategy((o) => (box.h?.interrupt(o.turn.turn), (now += 240_000), step()));
    const r = await rig([], { timer: manualTimer().timer, strategy: host });
    r.subject.clock = { now: () => now };
    const exit = await started(r, box, {});
    expect(exit).toMatchObject({ outcome: { kind: "failed", reason: "no_progress" } });
    expect([r.model.requests, kinds(r).includes("ledger.step.opened")]).toEqual([[], false]);
    expect(payloadsOf(r, "ledger.turn.opened").length).toBeGreaterThan(1);
  });
});

describe("the in-flight stop's precedence (deliverable 2; AC2)", () => {
  const TARIFF: TariffBound = {
    priceRecord: H("f"),
    currency: "USD",
    rates: [{ input: { coefficient: "1", scale: 3 }, output: { coefficient: "2", scale: 3 } }],
    change: { kind: "agreed" },
  };
  const usd = (coefficient: string, scale: number): Decimal => ({ coefficient, scale });
  const COST = resolveExecutionEnvelope("default@1", { budget: { cost_usd: usd("200", 2) } });
  const priced = {
    tariff: () => TARIFF,
    bound: (q: Parameters<typeof bytesBound>[0]) => ({ ...bytesBound(q), tariff: TARIFF }),
  };
  const UNPRICED = { outcome: { kind: "failed", reason: "budget_unpriced", cause: "policy" } };
  /** A run under the enforced cost whose first call is held `way`, `held` run as it holds. */
  async function costed(
    way: Hold,
    held: (h: KernelRunHandle, t: ReturnType<typeof manualTimer>) => unknown,
    definition: Partial<typeof DEFINITION> = {},
  ) {
    const box: Box = {};
    const t = manualTimer(0);
    const port = inputPort();
    const r = await rig([{ calls: ["read"] }, { text: "done" }], {
      ...priced,
      inputs: port.port,
      timer: t.timer,
      clock: t.clock,
      strategy: again(),
    });
    const model = holding(
      r,
      (_q, n) => (n === 1 ? way : undefined),
      () => held(box.h as KernelRunHandle, t),
    );
    box.h = createKernel({ ...DEFINITION, envelope: COST, ...definition }, r.deps).start(SPEC, {
      ...r.env,
      model,
    });
    const exit = await box.h.exit;
    const [charge] = payloadsOf(r, "budget.usage.consumed");
    return { r, exit, charge };
  }
  const atBound = {
    charged: { model_calls: 1, cost_usd: "unpriced" },
    basis: { input_tokens: "estimated", output_tokens: "estimated", cost_usd: "unpriced" },
  };

  it.each([
    [
      "a cancel ends the run `cancelled`",
      "cancel",
      { kind: "ended", outcome: { kind: "cancelled" } },
    ],
    [
      "a host stop suspends it `host_shutdown`",
      "stop",
      { kind: "suspended", stop: "host_shutdown" },
    ],
  ] as const)(
    "%s, the aborted call charged at its bound and no reservation released",
    async (_name, how, end) => {
      const { r, exit, charge } = await costed("abort", (h) =>
        how === "cancel" ? h.cancel("stop now", "principal") : h.stop("host_shutdown"),
      );
      expect(exit).toMatchObject(end);
      expect(charge).toMatchObject(atBound);
      expect(kinds(r)).not.toContain("budget.reservation.released");
      // The meter took the reservation's money, the bound priced, and holds nothing reserved.
      const { input_tokens: i, output_tokens: o } = (
        charge as typeof atBound & {
          charged: Record<"input_tokens" | "output_tokens", number>;
        }
      ).charged;
      const account = { scope: RUN.scope, id: "acct-subject" } as never;
      expect(await r.subject.meter.view(account)).toMatchObject({
        committed: { model_calls: "1", "money:USD": String((i + 2 * o) * 1_000_000) },
        reserved: {},
      });
    },
  );

  it.each([
    ["a response with no usage", "pass", () => undefined],
    ["a call cut by its deadline", "abort", (_h: KernelRunHandle, t: { fire(): void }) => t.fire()],
    [
      "a `finish` with no usage in a cancel's drain",
      "finish",
      (h: KernelRunHandle) => h.cancel("stop now", "principal"),
    ],
  ] as const)(
    "keeps every other verdict: %s still ends failed/budget_unpriced",
    async (_n, way, act) => {
      expect((await costed(way, act)).exit).toMatchObject(UNPRICED);
    },
  );

  it("fails closed for the interrupt: its cut ends the run failed/budget_unpriced, its stop in the terminal's group; under a recorded override the turn closes and the run goes on", async () => {
    const cut = await costed("abort", (h) => h.interrupt(1));
    expect(cut.exit).toMatchObject(UNPRICED);
    expect(cut.charge).toMatchObject(atBound);
    expect(kinds(cut.r).slice(-3)).toEqual([
      "kernel.interrupt.applied",
      "ledger.turn.closed",
      "ledger.run.failed",
    ]);
    expect(payloadsOf(cut.r, "ledger.turn.closed")).toMatchObject([
      { turn: 1, outcome: { kind: "run_ended" } },
    ]);
    const override = { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("9") } as never;
    const kept = await costed("abort", (h) => h.interrupt(1), { unpricedOverride: override });
    expect(kept.exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(payloadsOf(kept.r, "ledger.turn.closed")[0]).toMatchObject({
      outcome: { kind: "awaiting_input" },
    });
  });
});
