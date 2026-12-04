import "./no-network.js";
// T94n.1a deliverable 1 (ADR-337; D-T94m.2-1's five paths; REQ-KRN-513, REQ-KRN-519 and REQ-KRN-415
// bound): a completed response whose calls the kernel never proposes, because its step closes
// `error` or its call is retried, is withdrawn from the P-transcript, so the view the next request
// is projected from holds no proposed call without its result. Over T94g's compaction rig, whose
// recorder stores each finished call's text as its response; `context`'s `foldLineage` folds the
// run's lineage as of the next request (the rig's own projection prints fixed text). No wall-clock
// sleep, network or real process. Each case was red at 6dfed3e0, whose fold kept the response.
import type { EventEnvelope } from "@heniochos/contracts";
import type { ModelClient, ModelRequest, UsageRecord } from "@heniochos/contracts/model";
import type { ExecutionEnvelopePolicy } from "@heniochos/contracts/run";
import { foldLineage } from "@heniochos/context";
import { describe, expect, it } from "vitest";
import {
  type KernelDeps,
  type KernelRunHandle,
  type ResumeBinding,
  createKernel,
} from "../src/index.js";
import { LARGE, RESPONSE, compactionRig, responses, stepping } from "./compaction-support.js";
import { standInResumer } from "./resume-support.js";
import {
  CONTEXT,
  POLICY,
  RUN,
  SPEC,
  type Turn,
  kinds,
  manualTimer,
  payloadsOf,
  step,
  strategy,
  toolLoop,
} from "./support.js";

type Rig = Awaited<ReturnType<typeof compactionRig>>;
/** A response that proposes one call. */
const CALLS: Turn = { text: "reads a file", calls: ["read"] };
const COMPLETED = { kind: "ended", outcome: { kind: "completed" } };
const ERROR_CLOSE = { turn: 1, step: 1, stop: "error", proposed: 0, truncated: false };
const aborted = (s: AbortSignal) =>
  new Promise<void>((resolve) =>
    s.aborted ? resolve() : s.addEventListener("abort", () => resolve(), { once: true }),
  );
/**
 * The rig's model, its `at`-th call held at its first tool call, `held` run first, until its signal
 * aborts; then its scripted rest, the `finish` in the drain.
 */
function holding(r: Pick<Rig, "model">, at: number, held: () => unknown): ModelClient {
  return {
    ...r.model,
    async *stream(q: ModelRequest, c: never, o: { readonly signal: AbortSignal }) {
      let hold = r.model.requests.length + 1 === at;
      for await (const e of r.model.stream(q, c, o)) {
        if (hold && e.type === "tool_call") {
          hold = false;
          await held();
          await aborted(o.signal);
        }
        yield e;
      }
    },
  } as unknown as ModelClient;
}
/** The rig's tool loop, stepping again after a step that closed `error`. */
const again = () => strategy((o, k) => (o.last?.stop === "error" ? step() : toolLoop(o, k)));
/** The envelope with control.test.ts's deadlines, `timeouts` over them. */
const envelope = (timeouts: object = {}): ExecutionEnvelopePolicy =>
  ({
    ...POLICY,
    timeouts: {
      modelFirstChunkMs: 1_000,
      modelCallMs: 5_000,
      toolCallMs: 3_000,
      stepMs: 8_000,
      approvalDeadlineMs: 9_000,
      ...timeouts,
    },
  }) as ExecutionEnvelopePolicy;
/**
 * The resume binding over the stand-in resumer, a completed call's usage read from the rig's
 * model.
 */
const binding = (r: Rig): ResumeBinding => ({
  resumer: standInResumer(r.ledger),
  recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
  usage: (e) =>
    Promise.resolve(
      (r.model.recorded[(e.payload as { call: number }).call - 1]?.at(-1) as { usage: UsageRecord })
        .usage,
    ),
});
const resumed = (r: Rig) =>
  createKernel(r.definition, { ...r.deps, resume: binding(r) }).resume(RUN, r.env).exit;
async function until(f: () => boolean) {
  for (let i = 0; i < 2_000 && !f(); i += 1) {
    await new Promise((x) => setImmediate(x));
  }
  expect(f()).toBe(true);
}
/**
 * The view the `n`-th request is projected from holds no response of `call`, and the record holds
 * no proposed call and no outcome (REQ-KRN-415: one outcome per proposed call).
 */
async function unanswered(r: Rig, call: number, n: number) {
  const lineage: EventEnvelope[] = [];
  for await (const e of r.ledger.reader.events(RUN)) {
    lineage.push(e);
  }
  const next = lineage.filter((e) => e.kind === "model.call.requested")[n - 1] as EventEnvelope;
  const view = foldLineage(lineage.filter((e) => e.seq < next.seq)).transcript;
  expect(view.items.filter((i) => i.source === "model").map((i) => i.call)).not.toContain(call);
  expect(payloadsOf(r, "ledger.step.closed").every((p) => p.proposed === 0)).toBe(true);
  expect(kinds(r).filter((k) => /^(effects|tools)\./u.test(k))).toEqual([]);
}

describe("D-T94m.2-1's five paths: the response is withdrawn from the transcript (AC1)", () => {
  it("1: a step deadline in the drain closes the step `error`, and the next step's request carries no proposed call", async () => {
    const t = manualTimer(0);
    const r = await compactionRig([CALLS, { text: "done" }], {
      plane: false,
      strategy: again(),
      over: { timer: t.timer, clock: t.clock },
    });
    const model = holding(r, 1, () => t.fire());
    const definition = { ...r.definition, envelope: envelope({ stepMs: 4_000 }) };
    const exit = await createKernel(definition, r.deps).start(SPEC, { ...r.env, model }).exit;
    expect(exit).toMatchObject(COMPLETED);
    expect(t.fired).toEqual([{ ms: 4_000, at: 4_000 }]);
    expect(payloadsOf(r, "ledger.step.closed")[0]).toEqual(ERROR_CLOSE);
    expect(kinds(r).indexOf("model.call.completed")).toBeLessThan(
      kinds(r).indexOf("ledger.step.closed"),
    );
    await unanswered(r, 1, 2);
  });

  it("2: a call deadline whose retry sends the call again", async () => {
    const t = manualTimer(0);
    const r = await compactionRig([CALLS, { text: "done" }], {
      plane: false,
      over: { timer: t.timer, clock: t.clock },
    });
    const model = holding(r, 1, () => t.fire());
    const definition = { ...r.definition, envelope: envelope() };
    const exit = await createKernel(definition, r.deps).start(SPEC, { ...r.env, model }).exit;
    expect(exit).toMatchObject(COMPLETED);
    expect(t.fired).toEqual([{ ms: 5_000, at: 5_000 }]);
    expect(payloadsOf(r, "kernel.retry.scheduled")).toMatchObject([
      { call: 1, attempt: 2, errorClass: "timeout" },
    ]);
    expect(r.model.requests.map((q) => [q.call, q.attempt])).toEqual([
      [1, 1],
      [1, 2],
    ]);
    await unanswered(r, 1, 2);
  });

  it("3: a host stop before the `finish` is pulled closes the step `error` in the stop's group; the resume's request carries no proposed call", async () => {
    const box: { h?: KernelRunHandle } = {};
    const r = await compactionRig([CALLS, { text: "done" }], {
      plane: false,
      strategy: again(),
      over: { timer: manualTimer().timer },
    });
    const model = holding(r, 1, () => box.h?.stop("evicted"));
    box.h = createKernel(r.definition, r.deps).start(SPEC, { ...r.env, model });
    expect(await box.h.exit).toEqual({ kind: "suspended", stop: "evicted" });
    expect(kinds(r).filter((k) => k.startsWith("model.call."))).toEqual([
      "model.call.requested",
      "model.call.completed",
    ]);
    expect(payloadsOf(r, "ledger.step.closed")).toEqual([ERROR_CLOSE]);
    r.ledger.kill(RUN);
    expect(await resumed(r)).toMatchObject(COMPLETED);
    await unanswered(r, 1, 2);
  });

  it("4: a resume whose open step's call completed closes the step `error` at `reenter`", async () => {
    const r = await compactionRig([CALLS, { text: "done" }], {
      plane: false,
      strategy: again(),
      over: { timer: manualTimer().timer },
    });
    // The first holder's guard never answers the response's charge: its drive ends inside the step,
    // after the completion.
    const live = r.deps.guard;
    const guard: KernelDeps["guard"] = (run, seams) => ({
      ...live(run, seams),
      afterResponse: () => new Promise(() => undefined),
    });
    void createKernel(r.definition, { ...r.deps, guard }).start(SPEC, r.env);
    await until(() => kinds(r).at(-1) === "model.call.completed");
    r.ledger.kill(RUN);
    expect(await resumed(r)).toMatchObject(COMPLETED);
    expect(payloadsOf(r, "ledger.step.closed")[0]).toEqual(ERROR_CLOSE);
    await unanswered(r, 1, 2);
  });

  it("5: an overflow `finish`, retried after its compaction", async () => {
    const overflow: Turn = { ...CALLS, text: RESPONSE, stop: "context_window_exceeded" };
    const r = await compactionRig([...responses(5), overflow, { text: RESPONSE }], {
      strategy: stepping(6),
      window: LARGE,
    });
    const exit = await createKernel(r.definition, r.deps).start(SPEC, r.env).exit;
    expect(exit).toMatchObject(COMPLETED);
    expect(payloadsOf(r, "context.compaction.recorded")).toMatchObject([{ outcome: "applied" }]);
    expect(payloadsOf(r, "kernel.retry.scheduled")).toMatchObject([
      { call: 6, attempt: 2, errorClass: "context_overflow" },
    ]);
    await unanswered(r, 6, 7);
  });
});
