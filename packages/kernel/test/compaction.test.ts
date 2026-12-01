import "./no-network.js";
// T94g deliverable 1 (ADR-309; D-T75-3's and D-T76-3's kernel halves; D-T66-5's awaited projection;
// REQ-KRN-519 to -521): the kernel drives `context`'s real chain at K1's points through
// `KernelDeps.compaction`, over the suite's test ledger, which validates every non-model body against its
// committed schema and refuses a kind no header producer owns. Each case was red at T94f's close
// (e07b6a6), where the member did not exist; the last two hold the run there exactly as it was.
import type { EventEnvelope } from "@heniochos/contracts";
import type { Directive } from "@heniochos/contracts/harness";
import type { ModelClient, UsageRecord } from "@heniochos/contracts/model";
import { describe, expect, it } from "vitest";
import { type ResumeBinding, createKernel } from "../src/index.js";
import {
  LARGE,
  ON_TEMPLATE,
  RESPONSE,
  compactionRig,
  manual,
  responses,
  stepping,
} from "./compaction-support.js";
import { standInResumer } from "./resume-support.js";
import {
  CONTEXT,
  RUN,
  SPEC,
  type Turn,
  kinds,
  manualTimer,
  payloadsOf,
  rig,
  runKernel,
  scriptedModel,
} from "./support.js";

type Rig = Awaited<ReturnType<typeof compactionRig>>;
const RECORDED = "context.compaction.recorded";
const records = (r: Rig) => payloadsOf(r, RECORDED);
/** The log positions of each `kind`. */
const at = (r: Rig, kind: string) => kinds(r).flatMap((k, i) => (k === kind ? [i] : []));
const purposes = (r: Rig) => r.model.requests.map((q) => q.purpose);
const mains = (n: number): string[] => Array.from({ length: n }, () => "main");
/** A manual directive whose target is a tenth of the large window, so it always has items to evict. */
const tight = { ...manual, target: { fractionOfWindow: 0.1 } } as Directive;
const overflow = (how: string): Turn =>
  how === "error" ? { error: "context_overflow" } : { stop: "context_window_exceeded" };

describe("the implicit directive before each model step (REQ-KRN-520)", () => {
  it("compacts at the threshold before the next step opens, its record before the next request", async () => {
    const r = await compactionRig(responses(7), { strategy: stepping(7) });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const [body, ...rest] = records(r);
    expect(rest).toEqual([]);
    expect(body).toMatchObject({
      outcome: "applied",
      directive: { kind: "compact", reason: "threshold", implicit: true },
    });
    // The threshold crosses with five responses: the record follows the fifth step and precedes the sixth.
    const [record] = at(r, RECORDED);
    const opened = at(r, "ledger.step.opened");
    const requested = at(r, "model.call.requested");
    expect(record).toBeGreaterThan(opened[4] as number);
    expect(record).toBeLessThan(opened[5] as number);
    expect(record).toBeLessThan(requested[5] as number);
    // Model-free with no summariser bound: no call is made for it.
    expect(purposes(r)).toEqual(mains(7));
  });
});

describe("row 8: an overflow retried after a model-free compaction (REQ-KRN-519)", () => {
  it.each(["error", "stop"])("answers an overflow by %s and retries the step once", async (how) => {
    const r = await compactionRig([...responses(5), overflow(how), { text: RESPONSE }], {
      strategy: stepping(6),
      window: LARGE,
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const [body, ...rest] = records(r);
    expect(rest).toEqual([]);
    expect(body).toMatchObject({ outcome: "applied", rejected: { attempt: 1 } });
    expect(payloadsOf(r, "kernel.retry.scheduled")).toEqual([
      {
        call: 6,
        attempt: 2,
        delayMs: 0,
        errorClass: "context_overflow",
        decision: { by: "policy" },
      },
    ]);
    // The record commits before the retry is scheduled, and the retried attempt follows both.
    expect(at(r, RECORDED)[0]).toBeLessThan(at(r, "kernel.retry.scheduled")[0] as number);
    expect(purposes(r)).toEqual([...mains(6), "retry"]);
  });

  it.each(["error", "stop"])(
    "ends failed/context_overflow on a second overflow by %s past overflowAttempts",
    async (how) => {
      const r = await compactionRig([...responses(5), overflow(how), overflow(how)], {
        strategy: stepping(6),
        window: LARGE,
      });
      const { exit } = await runKernel(r);
      expect(exit).toMatchObject({
        kind: "ended",
        outcome: { kind: "failed", reason: "context_overflow", cause: "subject" },
      });
      expect(records(r)).toHaveLength(1);
      expect(payloadsOf(r, "kernel.retry.scheduled")).toHaveLength(1);
      expect(purposes(r)).toEqual([...mains(6), "retry"]);
    },
  );
});

describe("a strategy's compact directive and the per-turn limit (REQ-KRN-520, -521)", () => {
  it("compacts once for a non-threshold reason, recorded", async () => {
    const r = await compactionRig(responses(5), {
      strategy: stepping(5, { 5: [tight] }),
      window: LARGE,
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(records(r)).toMatchObject([
      { outcome: "applied", directive: { kind: "compact", reason: "manual", implicit: false } },
    ]);
  });

  it("refuses a threshold reason from a strategy as an invalid directive", async () => {
    const threshold = { ...manual, reason: "threshold" } as Directive;
    const r = await compactionRig(responses(2), { strategy: stepping(2, { 2: [threshold] }) });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({
      outcome: {
        kind: "failed",
        reason: "strategy_invalid_directive",
        errorClass: "compaction_reason_invalid",
      },
    });
    expect(records(r)).toEqual([]);
  });

  it("ends failed/context_overflow with compaction_limit past maxCompactionsPerTurn", async () => {
    const r = await compactionRig(responses(9), {
      strategy: stepping(9, { 5: [tight], 9: [tight] }),
      window: LARGE,
      limits: { maxCompactionsPerTurn: 1 },
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: {
        kind: "failed",
        reason: "context_overflow",
        cause: "subject",
        errorClass: "compaction_limit",
      },
    });
    expect(records(r)).toMatchObject([
      { outcome: "applied" },
      { outcome: "failed", failure: { errorClass: "compaction_limit" } },
    ]);
    expect(purposes(r)).toHaveLength(8);
  });
});

describe("the summariser's call (ADR-254 decision 11)", () => {
  it("records it under purpose compaction, with no tools and no tool choice, charged to a model call and never a step", async () => {
    const r = await compactionRig([...responses(5), { text: ON_TEMPLATE }, ...responses(2)], {
      strategy: stepping(7),
      summariser: { role: "compaction" },
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(purposes(r)).toEqual([...mains(5), "compaction", "main", "main"]);
    const summariser = r.model.requests[5];
    // `allowedTools: []` is no tool definitions and no tool choice: `model`'s wire check admits only `auto` (worker ruling 2).
    expect(summariser).toMatchObject({ call: 6, attempt: 1 });
    expect(summariser?.tools).toBeUndefined();
    expect(summariser?.toolChoice).toBeUndefined();
    expect(summariser?.output.maxTokens).toBeGreaterThan(0);
    // Its request and completion commit before the record that cites it, outside any step.
    const requested = payloadsOf(r, "model.call.requested");
    expect(requested.map((p) => p.purpose)).toEqual(purposes(r));
    // The summariser's call takes its own ordinal, so each later step's call is one past it.
    expect(requested.map((p) => p.call)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const [record] = at(r, RECORDED);
    expect(at(r, "model.call.requested")[5]).toBeLessThan(record as number);
    expect(records(r)).toMatchObject([
      { outcome: "applied", summary: { call: { seq: expect.any(Number) as unknown } } },
    ]);
    // Seven steps and eight model calls: the summariser's call admitted no step.
    expect(at(r, "ledger.step.opened")).toHaveLength(7);
    const view = await (r.subject.made[0] as NonNullable<(typeof r.subject.made)[0]>).view();
    expect(view.consumed).toMatchObject({ steps: 7, model_calls: 8 });
  });

  it("evicts when the summariser's reservation is refused, with no call made", async () => {
    const r = await compactionRig(responses(7), {
      strategy: stepping(7),
      summariser: { role: "compaction" },
      refuse: true,
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(purposes(r)).toEqual(mains(7));
    const [body] = records(r);
    expect(body).toMatchObject({ outcome: "applied", model: { role: "compaction" } });
    expect(body?.summary).toBeUndefined();
  });
});

describe("a resumed run after a summariser's call (ADR-309)", () => {
  it("re-enters the interrupted step at its own call, past the summariser's", async () => {
    const turns = [...responses(5), { text: ON_TEMPLATE }, { text: RESPONSE }];
    const r = await compactionRig(turns, {
      strategy: stepping(6),
      summariser: { role: "compaction" },
      over: { timer: manualTimer().timer },
    });
    // The seventh request, the sixth step's call 7, yields `start` and never answers; then its process dies.
    const hung = {
      ...r.model,
      async *stream(...a: Parameters<ModelClient["stream"]>) {
        const n = r.model.requests.length + 1;
        for await (const e of r.model.stream(...a)) {
          yield e;
          if (n === 7 && e.type === "start") {
            await new Promise<void>(() => undefined);
          }
        }
      },
    } as ModelClient;
    void createKernel(r.definition, r.deps).start(SPEC, { ...r.env, model: hung });
    for (let i = 0; i < 2_000 && kinds(r).at(-1) !== "model.call.requested"; i += 1) {
      await new Promise((x) => setImmediate(x));
    }
    expect(r.model.requests).toHaveLength(7);
    r.ledger.kill(RUN);
    const usage = async (e: EventEnvelope) =>
      (r.model.recorded[(e.payload as { call: number }).call - 1]?.at(-1) as { usage: UsageRecord })
        .usage;
    const b: ResumeBinding = {
      resumer: standInResumer(r.ledger),
      recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
      usage,
    };
    const model = scriptedModel([{ text: "done" }], r.ledger);
    const exit = await createKernel(r.definition, { ...r.deps, resume: b }).resume(RUN, {
      ...r.env,
      model,
    }).exit;
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(model.requests.map((q) => [q.call, q.attempt, q.purpose])).toEqual([[7, 2, "retry"]]);
  });
});

describe("INV-K2-1 and INV-K2-2 at the kernel's call sites (ADR-253, ADR-309)", () => {
  it("ends failed/invariant_violated before the next main request when the recorded digest is tampered", async () => {
    const r = await compactionRig(responses(7), { strategy: stepping(7), tamper: true });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "failed", reason: "invariant_violated", invariant: "INV-K2-1" },
    });
    expect(records(r)).toHaveLength(1);
    expect(purposes(r)).toHaveLength(5);
    expect(at(r, "model.call.requested").at(-1)).toBeLessThan(at(r, RECORDED)[0] as number);
  });

  it("never appends a record whose covered span is unbound, and ends naming INV-K2-2", async () => {
    const r = await compactionRig(responses(7), {
      strategy: stepping(7),
      chain: (c) => ({
        ...c,
        finish: async (...a) => {
          const f = await c.finish(...a);
          return f.ok ? { ...f, value: { ...f.value, body: { ...f.value.body, handles: [] } } } : f;
        },
      }),
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: {
        kind: "failed",
        reason: "invariant_violated",
        invariant: "INV-K2-2",
        errorClass: "compaction_unbound",
      },
    });
    expect(records(r)).toEqual([]);
    expect(purposes(r)).toHaveLength(5);
  });
});

describe("the awaited projection, and a run without the member (REQ-POS-300)", () => {
  it("awaits a projection that answers a promise", async () => {
    const messages = [{ role: "user", content: [{ type: "text", text: "from a promise" }] }];
    const r = await rig([{ text: "ok" }], {
      project: () =>
        Promise.resolve({ system: [{ type: "text", text: "sys" }], messages }) as never,
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(r.model.requests[0]).toMatchObject({
      system: [{ type: "text", text: "sys" }],
      messages,
    });
  });

  it("keeps a compact directive unbound and ends an overflow, as at e07b6a6", async () => {
    const unbound = await compactionRig(responses(2), {
      strategy: stepping(2, { 2: [tight] }),
      plane: false,
    });
    expect((await runKernel(unbound)).exit).toMatchObject({
      outcome: {
        kind: "failed",
        reason: "strategy_invalid_directive",
        errorClass: "compact_unbound",
      },
    });
    for (const how of ["error", "stop"]) {
      const r = await compactionRig([...responses(5), overflow(how)], {
        strategy: stepping(6),
        plane: false,
      });
      expect((await runKernel(r)).exit).toMatchObject({
        outcome: { kind: "failed", reason: "context_overflow" },
      });
      expect(records(r)).toEqual([]);
      expect(payloadsOf(r, "kernel.retry.scheduled")).toEqual([]);
    }
  });
});
