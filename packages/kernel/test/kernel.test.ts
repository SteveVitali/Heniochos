import "./no-network.js";
import { RUN_OUTCOMES, kindTable } from "@heniochos/contracts";
import { RUN_CAUSES } from "@heniochos/contracts/run";
import { USAGE_PURPOSES } from "@heniochos/contracts/model";
import { describe, expect, it } from "vitest";
import { HOST_SEAMS, KERNEL_PRODUCERS, REQUIRED_SEAMS, createKernel } from "../src/index.js";
import {
  DEFINITION,
  POLICY,
  RUN_ID,
  SPEC,
  type Rig,
  guards,
  kinds,
  okOutcome,
  payloadsOf,
  plane,
  rig,
  runKernel,
  step,
  strategy,
  testLedger,
  withBudget,
} from "./support.js";

const TERMINALS = RUN_OUTCOMES.map((o) => `ledger.run.${o}`);
/** Every run fixture ends with exactly one terminal from the closed set, last, with a reason and a cause class (AC3). */
function oneTerminal(r: Rig) {
  const k = kinds(r);
  const at = k.flatMap((x, i) => (TERMINALS.includes(x) ? [i] : []));
  expect(at, k.join(" ")).toEqual([k.length - 1]);
  const outcome = r.ledger.log.at(-1)?.payload as { kind: string; reason?: string; cause: string };
  expect(RUN_OUTCOMES).toContain(outcome.kind);
  expect(RUN_CAUSES).toContain(outcome.cause);
  if (outcome.kind !== "budget_exhausted") {
    expect(typeof outcome.reason).toBe("string");
  }
  return outcome;
}
/** Each opened turn closes exactly once, with one typed outcome (AC4). */
function turnsClosedOnce(r: Rig) {
  const opened = payloadsOf(r, "ledger.turn.opened").map((p) => p.turn);
  expect(payloadsOf(r, "ledger.turn.closed").map((p) => p.turn)).toEqual(opened);
}

describe("createKernel as a native participant (AC1, AC2)", () => {
  it("is native, and opens the run with T23's header order, the plan binding at seq 2 and the bound strategy", async () => {
    const r = await rig([{ text: "ok" }]);
    const k = createKernel(DEFINITION, r.deps);
    expect(k.participantClass).toBe("native");
    const h = k.start(SPEC, r.env);
    expect(h.run.run).toBe(RUN_ID);
    const exit = await h.exit;
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed", reason: "answered", cause: "subject" },
    });
    expect(kinds(r).slice(0, 4)).toEqual([
      "ledger.run.created",
      "compose.plan.bound",
      "kernel.strategy.bound",
      "ledger.run.started",
    ]);
    expect(
      (r.ledger.log[1]?.payload as { binding: { planDigest: string } }).binding.planDigest,
    ).toBe(DEFINITION.plan.planDigest);
    expect(r.ledger.log[2]?.payload).toMatchObject({
      id: DEFINITION.strategy.id,
      version: "1.0.0",
      family: "tool-loop",
      knobs: { maxRounds: 2, mode: "plain" },
    });
    expect(r.ledger.headers[0]).toMatchObject({
      run: RUN_ID,
      participantClass: "native",
      start: "started",
    });
    // The task is handed to the ledger as captured content, never inline in the header.
    expect(r.ledger.contents[0]).toMatchObject({ task: { mediaType: "application/json" } });
    expect(
      JSON.parse(
        new TextDecoder().decode(
          (r.ledger.contents[0] as { task: { bytes: Uint8Array } }).task.bytes,
        ),
      ),
    ).toEqual(SPEC.task);
    oneTerminal(r);
    turnsClosedOnce(r);
    const read = [];
    for await (const e of h.events()) {
      read.push(e.kind);
    }
    expect(read).toEqual(kinds(r));
    await expect(h.done).resolves.toMatchObject({ kind: "completed" });
    // After its terminal, the run takes no input, and a cancel or a resume changes nothing: each is refused or inert, never a silent change.
    const ended = kinds(r);
    await expect(h.send(SPEC.task as never, {} as never)).rejects.toMatchObject({
      refusal: expect.objectContaining({ code: expect.any(String) as unknown }) as unknown,
    });
    await h.cancel("stop", "principal").catch(() => undefined);
    expect(kinds(r)).toEqual(ended);
    try {
      await (k.resume(h.run, r.env) as { exit?: Promise<unknown> }).exit;
    } catch {
      // A refused resume: nothing is appended either way.
    }
    expect(kinds(r)).toEqual(ended);
  });

  it.each(REQUIRED_SEAMS)(
    "refuses a run whose env has no %s, naming it, and records the refusal as the header's end",
    async (seam) => {
      const r = await rig([]);
      const env = { ...r.env, [seam]: undefined };
      const { exit } = await runKernel(r, DEFINITION, env);
      expect(exit).toMatchObject({
        kind: "ended",
        outcome: {
          kind: "refused",
          by: "kernel",
          reason: "unsupported_requirement",
          cause: "policy",
        },
        refusal: { code: "seam_missing", path: ["env", seam] },
      });
      expect(kinds(r)).toEqual([
        "ledger.run.created",
        "compose.plan.bound",
        "kernel.strategy.bound",
        "ledger.run.refused",
      ]);
      expect(r.model.requests).toHaveLength(0);
    },
  );

  it("refuses definition_invalid a binding that is not the bound strategy's, or a knob that is not a bounded scalar", async () => {
    for (const strategyBinding of [
      { ...DEFINITION.strategy, version: "2.0.0" },
      { ...DEFINITION.strategy, knobs: { deep: { nested: 1 } } },
    ]) {
      const r = await rig([]);
      const { exit } = await runKernel(r, { ...DEFINITION, strategy: strategyBinding as never });
      expect(exit).toMatchObject({
        outcome: { kind: "refused", reason: "definition_invalid" },
        refusal: { code: "definition_invalid" },
      });
      expect(kinds(r)).toEqual(["ledger.run.created", "compose.plan.bound", "ledger.run.refused"]);
    }
  });

  it("is refused at construction without a required part, and links none by default", async () => {
    const r = await rig([]);
    for (const part of ["ledger", "strategy", "guard", "project", "calls"]) {
      const refused = (() => {
        try {
          createKernel(DEFINITION, { ...r.deps, [part]: undefined });
        } catch (e) {
          return (e as { refusal?: unknown }).refusal;
        }
      })();
      expect(refused, part).toMatchObject({ code: "seam_missing", path: ["deps", part] });
    }
  });
});

describe("the loop (AC3, AC4, AC5, AC8)", () => {
  it("drives a tool turn: dispatch through the bound tools, then the answer; each draft under its registry owner", async () => {
    const outcomes: unknown[] = [];
    const r = await rig([{ calls: ["read", "grep"] }, { text: "done" }], {
      tools: plane((tool) => okOutcome(tool, "fixture")),
      seams: { afterOutcome: (o) => void outcomes.push(o) },
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed", reason: "answered" },
    });
    expect(outcomes).toHaveLength(2);
    expect(r.strategy.decided.map((d) => d.kind)).toEqual([
      "model_step",
      "dispatch",
      "model_step",
      "finish",
    ]);
    for (const e of r.ledger.log) {
      const spec = kindTable.find((k) => k.kind === e.kind);
      expect(spec?.owner, e.kind).toBe(e.producer);
      expect(KERNEL_PRODUCERS.map((p) => p.part)).toContain(e.producer);
    }
    expect(new Set(r.ledger.log.map((e) => e.producer))).toEqual(
      new Set(["ledger", "compose", "kernel", "model", "budget"]),
    );
    oneTerminal(r);
    turnsClosedOnce(r);
  });

  it("carries each executed directive in the payload of the event that executes it", async () => {
    const r = await rig([{ text: "x" }], {
      strategy: strategy((o) =>
        o.last
          ? ({ kind: "finish", reason: "submitted" } as never)
          : step({ purpose: "plan", toolset: ["read"], modelRole: "planner" }),
      ),
    });
    await runKernel(r);
    expect(payloadsOf(r, "ledger.step.opened")).toEqual([
      {
        turn: 1,
        step: 1,
        directive: {
          kind: "model_step",
          purpose: "plan",
          need: { view: "full" },
          toolset: ["read"],
          modelRole: "planner",
        },
      },
    ]);
    expect(payloadsOf(r, "ledger.turn.closed")).toEqual([
      {
        turn: 1,
        outcome: { kind: "run_ended", maxTokensHit: false },
        directive: { kind: "finish", reason: "submitted" },
      },
    ]);
    expect(r.ledger.log.at(-1)?.payload).toMatchObject({ kind: "completed", reason: "submitted" });
  });

  it("keeps a max_tokens truncation as the turn's outcome after a later normal step; truncated calls are never executed", async () => {
    const outcomes: unknown[] = [];
    let dispatched = 0;
    const r = await rig([{ calls: ["write"], stop: "max_tokens" }, { text: "fine" }], {
      tools: plane((tool) => ((dispatched += 1), okOutcome(tool))),
      seams: { afterOutcome: (o) => void outcomes.push(o) },
    });
    await runKernel(r);
    expect(dispatched).toBe(0);
    expect(outcomes).toEqual([{ kind: "rejected", rejection: "truncated_arguments", errors: [] }]);
    expect(payloadsOf(r, "ledger.step.closed").map((p) => [p.stop, p.truncated])).toEqual([
      ["max_tokens", true],
      ["end_turn", false],
    ]);
    expect(payloadsOf(r, "ledger.turn.closed")[0]?.outcome).toEqual({
      kind: "run_ended",
      maxTokensHit: true,
    });
    turnsClosedOnce(r);
  });

  it.each([
    ["steps", { steps: 2 }, 2],
    ["model_calls", { model_calls: 2 }, 2],
    ["total_tokens", { total_tokens: 64 }, 0],
  ])(
    "checks the %s ceiling before the next model call and records the terminal reason",
    async (dimension, dims, calls) => {
      const r = await rig(
        Array.from({ length: 10 }, () => ({ calls: ["read"] })),
        { tools: plane() },
        withBudget(dims),
      );
      const { exit } = await runKernel(r, { ...DEFINITION, envelope: withBudget(dims) });
      expect(exit).toMatchObject({
        outcome: { kind: "budget_exhausted", dimension, cause: "subject" },
      });
      expect(r.model.requests).toHaveLength(calls);
      // No model call outside a bounded step: each request sits between its step's opening and closing.
      const k = kinds(r);
      for (const [i, kind] of k.entries()) {
        if (kind === "model.call.requested") {
          expect(k.slice(0, i).lastIndexOf("ledger.step.opened")).toBeGreaterThan(
            k.slice(0, i).lastIndexOf("ledger.step.closed"),
          );
        }
      }
      oneTerminal(r);
      turnsClosedOnce(r);
    },
  );

  it.each([
    [
      "refusal",
      { stop: "refusal" },
      { kind: "refused", by: "participant", reason: "model_refusal", cause: "subject" },
    ],
    [
      "an unknown stop",
      { stop: "unknown" },
      { kind: "failed", reason: "internal", cause: "unknown", errorClass: "unknown_stop_reason" },
    ],
    [
      "a pause",
      { stop: "paused" },
      { kind: "failed", reason: "internal", errorClass: "unsupported_stop_reason" },
    ],
    [
      "a context overflow",
      { error: "context_overflow" },
      { kind: "failed", reason: "context_overflow", cause: "subject" },
    ],
    [
      "a non-retryable error",
      { error: "auth" },
      { kind: "failed", reason: "model_error", cause: "infrastructure", errorClass: "auth" },
    ],
    [
      "an untagged usage record",
      { tag: null },
      { kind: "failed", reason: "internal", errorClass: "model.usage_untagged" },
    ],
  ] as const)("maps %s to its row's terminal outcome", async (_name, turn, outcome) => {
    const r = await rig([turn]);
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({ kind: "ended", outcome });
    oneTerminal(r);
    turnsClosedOnce(r);
  });

  it("never reads a stream with no terminal as a completed response: its attempt records no model.call.completed", async () => {
    const r = await rig([{ cut: true }]);
    const { exit } = await runKernel(r);
    expect(exit.kind).toBe("ended");
    oneTerminal(r);
    turnsClosedOnce(r);
    const completed = payloadsOf(r, "model.call.completed") as { call: number; attempt: number }[];
    expect(completed.filter((p) => p.call === 1 && p.attempt === 1)).toEqual([]);
  });

  it("ends a strategy's give_up, throw and malformed directive with their rows' outcomes", async () => {
    const cases = [
      [
        () => ({
          kind: "give_up",
          reason: {
            code: "stuck",
            schema: { id: "heniochos/x@1", digest: `sha256:${"0".repeat(64)}` },
          },
        }),
        "strategy_gave_up",
      ],
      [
        () => {
          throw new Error("bug");
        },
        "strategy_fault",
      ],
      [() => ({ kind: "nope" }), "strategy_invalid_directive"],
      [
        () =>
          step({ output: { id: "heniochos/x@1", digest: `sha256:${"0".repeat(64)}` } } as never),
        "strategy_invalid_directive",
      ],
      [() => ({ kind: "validate", validator: "v1" }), "strategy_invalid_directive"],
      [() => step({ purpose: "judge" }), "strategy_invalid_directive"],
    ] as const;
    for (const [decide, reason] of cases) {
      const r = await rig([], { strategy: strategy(decide as never) });
      const { exit } = await runKernel(r);
      expect(exit, reason).toMatchObject({ outcome: { kind: "failed", reason, cause: "subject" } });
      oneTerminal(r);
      turnsClosedOnce(r);
    }
  });

  it("tags every usage record with a closed purpose, retries as retry, and never charges judge spend to the subject", async () => {
    const r = await rig([{ text: "verdict" }, { text: "ok" }], {
      strategy: strategy((o) =>
        o.last
          ? o.turn.step > 2
            ? ({ kind: "finish", reason: "answered" } as never)
            : step()
          : step({ purpose: "judge" }),
      ),
    });
    // The judge's guard records on its own stream and account, which the composition binds.
    const judgeLedger = testLedger();
    const judge = guards(POLICY, judgeLedger, "acct-judge");
    await judge.opened;
    Object.assign(r.deps, {
      judge: (run: never) => judge.factory(run, { sink: judgeLedger.reader.sink(run) }),
    });
    await runKernel(r);
    expect(r.model.requests.map((q) => q.purpose)).toEqual(["judge", "main"]);
    for (const q of r.model.requests) {
      expect(USAGE_PURPOSES).toContain(q.purpose);
    }
    expect((await judge.made[0]!.view()).consumed.model_calls).toBe(1);
    expect((await r.subject.made[0]!.view()).consumed.model_calls).toBe(1);
    expect(payloadsOf(r, "budget.usage.consumed").map((p) => p.purpose)).toEqual(["main"]);
  });

  it("is a driver stop, never a terminal, when an append is refused", async () => {
    const r = await rig([{ text: "ok" }]);
    r.ledger.failAppend = 2;
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({
      kind: "suspended",
      stop: expect.any(String) as unknown,
      error: { code: "unavailable" },
    });
    expect(
      kinds(r).filter(
        (k) =>
          k.startsWith("ledger.run.") && k !== "ledger.run.created" && k !== "ledger.run.started",
      ),
    ).toEqual([]);
  });
});

describe("the model client's dispatch (D-T44-8)", () => {
  it("commits model.call.requested from start before the pull that dispatches, with the credential mode it passed", async () => {
    const r = await rig([{ text: "ok" }], {
      credentials: {
        kind: "brokered",
        route: "r1",
        baseUrl: "https://broker.invalid",
        headers: {},
      },
    });
    await runKernel(r);
    const at = kinds(r).indexOf("model.call.requested");
    expect(at).toBeGreaterThan(-1);
    expect(r.model.dispatchedAt).toEqual([at + 1]);
    expect(payloadsOf(r, "model.call.requested")).toEqual([
      { call: 1, attempt: 1, purpose: "main", credentialMode: "brokered" },
    ]);
  });

  it("ends failed/internal when the model plane refuses to build its record, and sends nothing", async () => {
    const r = await rig([{ text: "ok" }]);
    r.calls.refuse = true;
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({
      outcome: { kind: "failed", reason: "internal", errorClass: "model.record_refused" },
    });
    expect(r.model.dispatchedAt).toEqual([]);
  });
});

describe("the host seams (AC7)", () => {
  const OVERRIDES = {
    prepareRequest: [
      () => {
        throw new TypeError("x");
      },
      () => ({ replace: { call: 99 } }),
    ],
    finishTurn: [
      () => {
        throw new Error("x");
      },
      () => "maybe",
    ],
    decideRetry: [
      () => {
        throw new Error("x");
      },
      () => ({ kind: "retry", delayMs: -1 }),
    ],
    afterOutcome: [
      () => {
        throw new Error("x");
      },
      () => 42,
    ],
  } as const;
  /** A script that reaches each seam: a retryable error, a truncated call, then a yielded turn. */
  const script = [
    { error: "overloaded" },
    { calls: ["write"], stop: "max_tokens" },
    { text: "ok" },
  ] as const;
  const yielding = strategy((o) =>
    o.last?.stop === "end_turn" ? ({ kind: "yield_turn" } as never) : step(),
  );

  for (const [name, [throws, malformed]] of Object.entries(OVERRIDES)) {
    it.each([
      ["threw", throws],
      ["malformed", malformed],
    ])(`ends ${name} that %s as failed/seam_fault with its seam id`, async (fault, impl) => {
      const r = await rig(script as never, {
        strategy: yielding,
        seams: { [name]: impl } as never,
      });
      const { exit } = await runKernel(r);
      expect(exit).toMatchObject({
        outcome: {
          kind: "failed",
          reason: "seam_fault",
          cause: "subject",
          seam: HOST_SEAMS[name as keyof typeof HOST_SEAMS],
        },
      });
      expect(payloadsOf(r, "kernel.seam.faulted")).toEqual([
        {
          seam: HOST_SEAMS[name as keyof typeof HOST_SEAMS],
          fault,
          errorClass: fault === "threw" ? (expect.any(String) as unknown) : "malformed_return",
        },
      ]);
      oneTerminal(r);
      turnsClosedOnce(r);
    });
  }

  it("follows each seam's valid decision", async () => {
    const seen: string[] = [];
    let turns = 0;
    const r = await rig(script as never, {
      strategy: yielding,
      seams: {
        prepareRequest: (q) => ({
          replace: { ...q, model: { ...q.model, model: "replaced-model" } },
        }),
        finishTurn: () => (++turns === 1 ? "continue" : "end"),
        decideRetry: (f, a) => (
          seen.push(`${f.class}@${a.attempt}`),
          { kind: "retry", delayMs: 0 }
        ),
        afterOutcome: (o) => void seen.push(o.kind),
      },
    });
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({ outcome: { kind: "completed", reason: "answered" } });
    expect(r.model.requests.every((q) => q.model.model === "replaced-model")).toBe(true);
    expect(r.model.requests.map((q) => [q.call, q.attempt, q.purpose])).toEqual([
      [1, 1, "main"],
      [1, 2, "retry"],
      [2, 1, "main"],
    ]);
    expect(seen).toEqual(["overloaded@1", "rejected"]);
    // A hook's decision is recorded beside the default policy's own (REQ-POS-402; revision 2).
    expect(payloadsOf(r, "kernel.retry.scheduled")).toEqual([
      {
        call: 1,
        attempt: 2,
        delayMs: 0,
        errorClass: "overloaded",
        decision: { by: "hook", policy: { kind: "retry", delayMs: 0 } },
      },
    ]);
    expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task", "continue"]);
    expect(payloadsOf(r, "ledger.turn.closed").map((p) => p.outcome)).toEqual([
      { kind: "idle", maxTokensHit: true },
      { kind: "run_ended", maxTokensHit: false },
    ]);
    turnsClosedOnce(r);
  });

  it("gives up by default after the policy's attempts, recording kernel.retry.abandoned", async () => {
    const r = await rig([
      { error: "overloaded" },
      { error: "overloaded" },
      { error: "overloaded" },
    ]);
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject({
      outcome: {
        kind: "failed",
        reason: "model_error",
        cause: "infrastructure",
        errorClass: "overloaded",
      },
    });
    expect(r.model.requests).toHaveLength(POLICY.retry.maxAttempts);
    expect(payloadsOf(r, "kernel.retry.abandoned")).toEqual([
      { call: 1, attempt: 3, errorClass: "overloaded", decision: { by: "policy" } },
    ]);
    oneTerminal(r);
  });
});
