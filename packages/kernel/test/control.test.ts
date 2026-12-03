import "./no-network.js";
// The kernel's loop control (T65; SD-129, SD-130; ADR-223 to ADR-225), over T51's and T64a's stand-ins:
// the retry policy, the envelope's deadlines on a manual timer (D-T43-8's fires tests), truncation and
// output validation, principal input, cancellation and the approval wait (D-T57-5's kernel half). Every
// stand-in is synthetic: no wall-clock sleep, no network, no real process; the sandbox kill goes
// through an `ExecHandle` fake.
import { type RecordRef, ok } from "@heniochos/contracts";
import type {
  Authorization,
  Decision,
  DecisionPoint,
  SandboxProfile,
} from "@heniochos/contracts/authority";
import type {
  ExecHandle,
  ExecRequest,
  ExecResult,
  HolderGeneration,
} from "@heniochos/contracts/compute";
import type { CallOutcome, Observation, RunHandle } from "@heniochos/contracts/harness";
import type { ModelClient, ModelEvent, ModelRequest } from "@heniochos/contracts/model";
import type {
  EventDraft,
  ExecutionEnvelopePolicy,
  TerminalOutcome,
} from "@heniochos/contracts/run";
import { createFakeExec, createFakeProbe, seededRandom } from "@heniochos/testkit";
import { type ToolDefinition, createOutputCheck, createToolRegistry } from "@heniochos/tools";
import { describe, expect, it } from "vitest";
import {
  type ApprovalWaits,
  DEFAULT_RETRY_LIMITS,
  type KernelAdmission,
  type KernelDeps,
  type KernelRunHandle,
  type Permit,
  type PlaneCall,
  type ProjectionView,
  createKernel,
  noRetry,
  policyRetry,
} from "../src/index.js";
import {
  CONTEXT,
  DEFINITION,
  GRANTS,
  POLICY,
  RUN,
  SPEC,
  type Rig,
  cref,
  inputPort,
  kinds,
  manualTimer,
  okOutcome,
  payloadsOf,
  plane,
  rig,
  step,
  strategy,
  withBudget,
} from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const TIMEOUTS = {
  modelFirstChunkMs: 1_000,
  modelCallMs: 5_000,
  toolCallMs: 3_000,
  stepMs: 8_000,
  approvalDeadlineMs: 9_000,
};
const envelope = (
  over: Partial<ExecutionEnvelopePolicy> = {},
  timeouts: Partial<typeof TIMEOUTS> = {},
): ExecutionEnvelopePolicy =>
  ({ ...POLICY, timeouts: { ...TIMEOUTS, ...timeouts }, ...over }) as ExecutionEnvelopePolicy;
const run = async (r: Rig, policy: ExecutionEnvelopePolicy = POLICY, env = r.env) => {
  const handle = createKernel({ ...DEFINITION, envelope: policy }, r.deps).start(SPEC, env);
  return { handle, exit: await handle.exit };
};
const START = (request: ModelRequest): ModelEvent =>
  ({
    type: "start",
    model: request.model,
    dialect: "anthropic-messages",
    adapter: { kind: "@heniochos/kernel-test#hanging", version: "0.0.0" },
    request: { digest: H("a"), injected: [] },
    warnings: [],
  }) as ModelEvent;
const FINISH = {
  type: "finish",
  stop: "end_turn",
  rawStop: undefined,
  cost: {},
  reasoningBlocks: 0,
  toolCalls: 0,
} as unknown as ModelEvent;
type Plan = "ok" | "hang-before-chunk" | "hang-after-chunk" | "ignore-abort";
/**
 * A model client that, per call, answers at once (`ok`) or starts, maybe yields one chunk, and hangs. A
 * hanging stream ends `aborted` once its signal aborts, as a client does (REQ-DX-128), except under
 * `ignore-abort`. `onHang` runs when it starts hanging (by default the timer's earliest deadline fires).
 */
function hanging(
  plans: readonly Plan[],
  onHang: () => void,
  onAbort: () => void = () => undefined,
) {
  const requests: ModelRequest[] = [];
  const client = {
    requests,
    capabilities: async () => ({}),
    estimate: () => ({}),
    async *stream(
      request: ModelRequest,
      _call: unknown,
      options?: { signal?: AbortSignal },
    ): AsyncGenerator<ModelEvent, void, undefined> {
      const plan = plans[requests.push(request) - 1] ?? "ok";
      yield START(request);
      if (plan !== "hang-before-chunk") {
        yield { type: "text_delta", block: 0, delta: "partial" } as ModelEvent;
      }
      if (plan === "ok") {
        return yield FINISH;
      }
      await new Promise<void>((resolve) => {
        options?.signal?.addEventListener(
          "abort",
          () => (onAbort(), plan === "ignore-abort" ? undefined : resolve()),
          { once: true },
        );
        onHang();
      });
      yield { type: "aborted", by: "signal" } as unknown as ModelEvent;
    },
  };
  return client as typeof client & ModelClient;
}
const FENCE = { holder: "h-1", generation: 1 } as HolderGeneration;
const REQUEST = (): ExecRequest =>
  ({
    fence: FENCE,
    stop: "cooperative",
    environment: { exposures: [], allowlist: { PATH: "/bin" } },
    timeoutMs: 60_000,
    writeSet: "none",
  }) as ExecRequest;
const PROFILE = { fs: { forbid: [] } } as unknown as SandboxProfile;
const empty = async function* () {
  // An empty stream: the command writes nothing.
};
/** testkit's emulated workspace whose commands run until the kernel's kill reaches their signal, then end `killed`. */
function killable() {
  const fake = createFakeExec({ placement: "p-1", fence: FENCE }, { random: seededRandom(1) });
  const self = {
    killed: 0,
    handle: {
      ...fake,
      exec: (_command, _request, options) =>
        new Promise<ExecResult>((resolve) =>
          options?.signal?.addEventListener(
            "abort",
            () => (
              (self.killed += 1),
              resolve({
                kind: "completed",
                completion: {
                  exit: { kind: "killed", by: "stop" },
                  ms: 7,
                  environment: { placement: "p-1", exposures: [], names: [], credentialNames: [] },
                },
                stdout: empty(),
                stderr: empty(),
              } as unknown as ExecResult)
            ),
            { once: true },
          ),
        ),
    } as ExecHandle,
  };
  return self;
}
const admission: KernelAdmission = {
  admit: async () => ({
    kind: "admitted",
    probes: [await createFakeProbe({ level: "full" }).probe(PROFILE)],
    grantsBound: GRANTS,
  }),
};
const execStrategy = () => Object.assign(strategy(), { requires: { tools: "exec" } });
/** A tools plane whose call hangs until its cooperative stop, then acknowledges (`ack`), or ignores it and runs one command through its permit's `ExecHandle`, which only the kill ends. */
function stoppable(
  t: ReturnType<typeof manualTimer>,
  ack: boolean,
  before: () => void = () => t.fire(),
) {
  return {
    ...plane(),
    async execute(
      call: PlaneCall,
      permit: Permit,
      options?: { signal?: AbortSignal },
    ): Promise<CallOutcome> {
      const stopped = new Promise<void>((resolve) =>
        options?.signal?.addEventListener("abort", () => resolve(), { once: true }),
      );
      if (ack) {
        before();
        await stopped;
        return okOutcome(call.tool);
      }
      const command = (permit.exec as ExecHandle).exec(
        { kind: "argv", argv: ["sleep", "999"] },
        REQUEST(),
      );
      before();
      await stopped;
      t.fire();
      await command;
      return okOutcome(call.tool);
    },
  };
}
const ASK = (deadlineMs: number): Decision =>
  ({
    verdict: "ask",
    approval: "ap-1",
    binding: H("b"),
    class: "routine",
    deadline: new Date(deadlineMs).toISOString(),
  }) as Decision;
const AUTH = { authorization: "minted-by-revalidator" } as unknown as Authorization;
const asking = (deadlineMs: number): DecisionPoint =>
  ({
    decide: async () => ASK(deadlineMs),
    revalidate: async () => ASK(deadlineMs),
    verify: () => false,
  }) as DecisionPoint;
/** Stage A's wait as `ledger`'s builders give it: one HITL wait over the request, its TTL the request's deadline. */
const suspension = (ask: Extract<Decision, { verdict: "ask" }>): EventDraft =>
  ({
    kind: "ledger.run.suspended",
    schema: { id: "heniochos/ledger/run-suspended@1", digest: H("0") },
    payload: {
      waits: [
        {
          id: `wait-${ask.approval}`,
          source: {
            kind: "hitl_response",
            approval: ask.approval,
            effect: 1,
            request: { seq: 4, hash: H("4") },
          },
          tier: "wait",
          ttl: { kind: "deadline", at: ask.deadline },
        },
      ],
      counters: { activeMs: 0, steps: 1, modelCalls: 1, effects: 0 },
      clock: { confirmedAt: new Date(0).toISOString() },
    },
  }) as unknown as EventDraft;
const DENIAL = { stream: { kind: "run", ref: RUN }, seq: 9, hash: H("9") } as RecordRef;
/** The approval waits over stand-ins: the suspension, an optional wake, and a revalidator that permits, or denies once the clock reaches the deadline. */
function waits(clock: { now(): number }, wake?: () => Promise<void>) {
  const asked: unknown[] = [];
  const self: ApprovalWaits = {
    suspend: async (_run: unknown, ask: Extract<Decision, { verdict: "ask" }>) =>
      ok(suspension(ask)),
    ...(wake ? { answered: wake } : {}),
    revalidator: {
      revalidate: async (request: { readonly recorded: unknown }, effect: unknown) => {
        asked.push({ request, effect });
        const deadline = Date.parse((request.recorded as { deadline: string }).deadline);
        return (
          clock.now() >= deadline
            ? { verdict: "deny", reason: { code: "approval_expired" }, record: DENIAL }
            : { verdict: "permit", authorization: AUTH }
        ) as Decision;
      },
    },
  };
  return { waits: self, asked };
}
const handleOf = (h: { current?: KernelRunHandle }) => h.current as KernelRunHandle;
const outcomesSeen = () => {
  const seen: CallOutcome[] = [];
  return { seen, seams: { afterOutcome: (o: CallOutcome) => void seen.push(o) } };
};

describe("the retry policy (AC1, AC2; SD-129; REQ-KRN-117, REQ-POS-202, REQ-POS-327, REQ-POS-402)", () => {
  const backoff = {
    ...POLICY,
    retry: {
      ...POLICY.retry,
      maxAttempts: 5,
      backoff: { initialMs: 1_000, factor: 2, capMs: 60_000, jitter: true, honorRetryAfter: true },
    },
  } as ExecutionEnvelopePolicy;
  it.each(["rate_limited", "overloaded", "transport"] as const)(
    "retries %s with bounded attempts and a jittered backoff from the injected randomness, slept on the injected timer; each attempt and decision on the ledger and charged",
    async (cls) => {
      const t = manualTimer(0, true);
      const r = await rig(
        [{ error: cls }, { error: cls }, { text: "ok" }],
        { timer: t.timer, clock: t.clock, random: { next: () => 0.5 } },
        backoff,
      );
      const { exit } = await run(r, backoff);
      expect(exit).toMatchObject({ outcome: { kind: "completed" } });
      // 1,000 and 2,000 ms bases, each at (0.5 + 0.5 / 2) of its base.
      expect(t.fired.map((f) => f.ms)).toEqual([750, 1_500]);
      expect(payloadsOf(r, "kernel.retry.scheduled")).toEqual([
        { call: 1, attempt: 2, delayMs: 750, errorClass: cls, decision: { by: "policy" } },
        { call: 1, attempt: 3, delayMs: 1_500, errorClass: cls, decision: { by: "policy" } },
      ]);
      expect(kinds(r).filter((k) => k.startsWith("model.call."))).toEqual([
        "model.call.requested",
        "model.call.failed",
        "model.call.requested",
        "model.call.failed",
        "model.call.requested",
        "model.call.completed",
      ]);
      expect((await r.subject.made[0]?.view())?.consumed.model_calls).toBe(3);
    },
  );

  it("gives up at maxAttempts, and honours a retry-after up to its 15-minute cap (INJ-10u)", async () => {
    const t = manualTimer(0, true);
    const long = {
      ...backoff,
      timeouts: { ...POLICY.timeouts, stepMs: 3_600_000 },
    } as ExecutionEnvelopePolicy;
    const r = await rig(
      [
        { error: "rate_limited", retryAfterMs: 4_000 },
        { error: "overloaded", retryAfterMs: 20 * 60_000 },
        { error: "overloaded" },
        { error: "overloaded" },
        { error: "overloaded" },
      ],
      { timer: t.timer, clock: t.clock, random: { next: () => 0 } },
      long,
    );
    const { exit } = await run(r, long);
    expect(exit).toMatchObject({
      outcome: {
        kind: "failed",
        reason: "model_error",
        cause: "infrastructure",
        errorClass: "overloaded",
      },
    });
    expect(payloadsOf(r, "kernel.retry.scheduled").map((p) => [p.delayMs, p.retryAfterMs])).toEqual(
      [
        [4_000, 4_000],
        [DEFAULT_RETRY_LIMITS.retryAfterCapMs, 20 * 60_000],
        [2_000, undefined],
        [4_000, undefined],
      ],
    );
    expect(DEFAULT_RETRY_LIMITS.retryAfterCapMs).toBe(900_000);
    expect(payloadsOf(r, "kernel.retry.abandoned")).toEqual([
      { call: 1, attempt: 5, errorClass: "overloaded", decision: { by: "policy" } },
    ]);
  });

  it("caps timeout retries apart from the others: a second timeout gives up though attempts remain", async () => {
    const r = await rig(
      [{ error: "timeout" }, { error: "overloaded" }, { error: "timeout" }],
      {},
      backoff,
    );
    const { exit } = await run(r, {
      ...backoff,
      retry: { ...backoff.retry, backoff: { ...backoff.retry.backoff, initialMs: 0 } },
    });
    expect(exit).toMatchObject({
      outcome: { kind: "failed", reason: "model_error", errorClass: "timeout" },
    });
    expect(payloadsOf(r, "kernel.retry.scheduled").map((p) => p.errorClass)).toEqual([
      "timeout",
      "overloaded",
    ]);
    expect(payloadsOf(r, "kernel.retry.abandoned")).toMatchObject([
      { attempt: 3, errorClass: "timeout" },
    ]);
    const decide = policyRetry(POLICY.retry);
    expect(
      decide(
        { class: "timeout", dispatch: "sent" },
        { attempt: 1 as never, elapsedMs: 0, jitter: 0 },
        { timeouts: 1 },
      ),
    ).toEqual({ kind: "give_up" });
    expect(
      decide(
        { class: "overloaded", dispatch: "sent" },
        { attempt: 1 as never, elapsedMs: 0, jitter: 0 },
        { timeouts: 1 },
      ),
    ).toMatchObject({ kind: "retry" });
  });

  it("is switched off by the host: one attempt, the hook's give-up recorded beside the policy's own decision (INJ-09e)", async () => {
    const r = await rig([{ error: "overloaded" }, { text: "unused" }], {
      seams: { decideRetry: noRetry },
    });
    const { exit } = await run(r);
    expect(exit).toMatchObject({
      outcome: { kind: "failed", reason: "model_error", errorClass: "overloaded" },
    });
    expect(r.model.requests).toHaveLength(1);
    expect(payloadsOf(r, "kernel.retry.abandoned")).toEqual([
      {
        call: 1,
        attempt: 1,
        errorClass: "overloaded",
        decision: { by: "hook", policy: { kind: "retry", delayMs: 0 } },
      },
    ]);
  });

  it("records a hook-modified decision on the ledger with the policy's own, and waits the hook's delay (INJ-10u)", async () => {
    const t = manualTimer(0, true);
    const r = await rig([{ error: "overloaded" }, { text: "ok" }], {
      timer: t.timer,
      clock: t.clock,
      seams: { decideRetry: () => ({ kind: "retry", delayMs: 7 }) },
    });
    await run(r);
    expect(payloadsOf(r, "kernel.retry.scheduled")).toEqual([
      {
        call: 1,
        attempt: 2,
        delayMs: 7,
        errorClass: "overloaded",
        decision: { by: "hook", policy: { kind: "retry", delayMs: 0 } },
      },
    ]);
    expect(t.fired.map((f) => f.ms)).toEqual([7]);
  });

  it("never retries a side effect: a call dispatched before a failed model call is executed once", async () => {
    const tools = plane();
    const r = await rig([{ calls: ["read"] }, { error: "overloaded" }, { text: "done" }], {
      tools,
    });
    const { exit } = await run(r);
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(tools.executed).toHaveLength(1);
    expect(r.model.requests.map((q) => [q.call, q.attempt, q.purpose])).toEqual([
      [1, 1, "main"],
      [2, 1, "main"],
      [2, 2, "retry"],
    ]);
  });
});

describe("the envelope's deadlines (AC3; REQ-KRN-119; D-T43-8's fires tests)", () => {
  it("first chunk: fires at modelFirstChunkMs, the stream aborted through its signal; timeout retries stop at their cap and the call fails typed (HOST-10v)", async () => {
    const t = manualTimer(0);
    const model = hanging(["hang-before-chunk", "hang-before-chunk"], () => t.fire());
    const r = await rig([], { timer: t.timer, clock: t.clock });
    const { exit } = await run(r, envelope(), { ...r.env, model });
    expect(t.fired).toEqual([
      { ms: 1_000, at: 1_000 },
      { ms: 1_000, at: 2_000 },
    ]);
    expect(exit).toMatchObject({
      outcome: { kind: "failed", reason: "model_error", errorClass: "timeout" },
    });
    expect(payloadsOf(r, "kernel.retry.scheduled")).toMatchObject([
      { attempt: 2, errorClass: "timeout" },
    ]);
    expect(payloadsOf(r, "kernel.retry.abandoned")).toMatchObject([
      { attempt: 2, errorClass: "timeout" },
    ]);
    expect(kinds(r).filter((k) => k === "model.call.failed")).toHaveLength(2);
  });

  it("model call: fires at modelCallMs after the first chunk, a typed timeout the policy retries", async () => {
    const t = manualTimer(0);
    const model = hanging(["hang-after-chunk", "ok"], () => t.fire());
    const r = await rig([], { timer: t.timer, clock: t.clock });
    const { exit } = await run(r, envelope(), { ...r.env, model });
    expect(t.fired).toEqual([{ ms: 5_000, at: 5_000 }]);
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(payloadsOf(r, "kernel.retry.scheduled")).toMatchObject([
      { attempt: 2, errorClass: "timeout" },
    ]);
  });

  it("step: fires at stepMs from the step's opening and ends the step, with no retry; the strategy decides on it", async () => {
    const t = manualTimer(0);
    const model = hanging(["hang-after-chunk"], () => t.fire());
    const r = await rig([], { timer: t.timer, clock: t.clock });
    const { exit } = await run(r, envelope({}, { stepMs: 4_000 }), { ...r.env, model });
    expect(t.fired).toEqual([{ ms: 4_000, at: 4_000 }]);
    expect(payloadsOf(r, "ledger.step.closed")).toEqual([
      { turn: 1, step: 1, stop: "error", proposed: 0, truncated: false },
    ]);
    expect(kinds(r).filter((k) => k.startsWith("kernel.retry."))).toEqual([]);
    expect(r.strategy.decided).toHaveLength(2);
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
  });

  it("tool call: fires at toolCallMs; a tool that acknowledges the stop ends `timeout` with a cooperative stop, never reported hard", async () => {
    const t = manualTimer(0);
    const o = outcomesSeen();
    const r = await rig([{ calls: ["read"] }, { text: "done" }], {
      timer: t.timer,
      clock: t.clock,
      tools: stoppable(t, true),
      seams: o.seams,
    });
    await run(r, envelope());
    expect(t.fired).toEqual([{ ms: 3_000, at: 3_000 }]);
    expect(o.seen).toEqual([
      { kind: "timeout", tool: "read", stop: "cooperative", acknowledged: true },
    ]);
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([
      { target: "tool", stop: "cooperative" },
    ]);
  });

  it("tool call: one that ignores the stop is killed through ExecHandle after the grace, ending `timeout` with a hard stop", async () => {
    const t = manualTimer(0);
    const o = outcomesSeen();
    const sandbox = killable();
    const r = await rig([{ calls: ["read"] }, { text: "done" }], {
      timer: t.timer,
      clock: t.clock,
      strategy: execStrategy(),
      admission,
      tools: stoppable(t, false),
      seams: o.seams,
    });
    await run(r, envelope(), { ...r.env, exec: sandbox.handle });
    expect(t.fired).toEqual([
      { ms: 3_000, at: 3_000 },
      { ms: 5_000, at: 8_000 },
    ]);
    expect(sandbox.killed).toBe(1);
    expect(o.seen).toEqual([{ kind: "timeout", tool: "read", stop: "hard", acknowledged: false }]);
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([{ target: "tool", stop: "hard" }]);
  });

  it("tool call: a registry tool's own timeout replaces the toolCallMs default", async () => {
    const t = manualTimer(0);
    const def = {
      id: "read",
      version: "1.0.0",
      provenance: { kind: "builtin", package: "@heniochos/tools" },
      model: {
        name: "read",
        description: "The read tool.",
        input: {
          form: "json",
          schema: { type: "object", properties: {}, additionalProperties: false },
        },
      },
      effect: { class: "observe", idempotency: "natural", boundary: "workspace" },
      authority: {
        requires: () => [],
        version: "1",
        risk: "low",
        openWorld: false,
        outputTrust: "trusted",
      },
      execution: { timeoutMs: { default: 1_500, max: 2_000 } },
      output: { chars: 1_000, lines: 100 },
      cost: { kind: "compute", dimensions: ["tool_calls"] },
      observability: { otelType: "function" },
      validation: { repairs: [] },
      knobs: [],
      tier: "C0",
    } as unknown as ToolDefinition;
    const registry = createToolRegistry([{ provider: "kernel-test", tools: [def] }]);
    const r = await rig([{ calls: ["read"] }, { text: "done" }], {
      timer: t.timer,
      clock: t.clock,
      tools: stoppable(t, true),
      ...(registry.ok ? { registry: registry.value } : {}),
    });
    await run(r, envelope());
    expect(t.fired).toEqual([{ ms: 1_500, at: 1_500 }]);
  });

  it("approval: at its deadline the decision point's typed default applies, recorded by stage A, and the run continues", async () => {
    const t = manualTimer(0);
    const o = outcomesSeen();
    const w = waits(t.clock, () => new Promise<void>(() => t.fire()));
    const r = await rig([{ calls: ["read"] }, { text: "done" }], {
      timer: t.timer,
      clock: t.clock,
      tools: plane(),
      approvals: w.waits,
      seams: o.seams,
    });
    const { exit } = await run(r, envelope(), {
      ...r.env,
      decide: asking(TIMEOUTS.approvalDeadlineMs),
    });
    expect(t.fired).toEqual([{ ms: 9_000, at: 9_000 }]);
    expect(o.seen).toEqual([{ kind: "denied", tool: "read", decision: DENIAL }]);
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
  });
});

describe("truncation and output validation (AC4, AC5; REQ-KRN-120, REQ-POS-302, REQ-POS-401)", () => {
  it("answers each malformed call with a typed `unparseable` error the model sees, never proposed, and the guard trips at its limit", async () => {
    const tools = plane();
    const views: ProjectionView[] = [];
    const r = await rig(
      Array.from({ length: 5 }, () => ({ calls: ["read"], malformed: true })),
      { tools, project: (v) => (views.push(v), { system: [], messages: [] }) as never },
    );
    const { exit } = await run(r);
    expect(exit).toMatchObject({
      outcome: {
        kind: "failed",
        reason: "malformed_output_limit",
        cause: "subject",
        guard: "maxConsecutiveMalformed",
      },
    });
    expect(tools.proposedEffects).toHaveLength(0);
    expect(r.model.requests).toHaveLength(POLICY.guards.maxConsecutiveMalformed);
    expect(views[1]?.history[0]?.outcomes).toEqual([
      { kind: "rejected", rejection: "unparseable", errors: [] },
    ]);
  });

  const SCHEMA = { id: "heniochos/kernel-test/answer@1", digest: H("9") };
  const declared = (
    over: Partial<ExecutionEnvelopePolicy["validation"]> = {},
    guards: Partial<ExecutionEnvelopePolicy["guards"]> = {},
  ) =>
    ({
      ...POLICY,
      validation: { finalOutput: SCHEMA, maxRepairAttempts: 1, ...over },
      guards: { ...POLICY.guards, ...guards },
    }) as ExecutionEnvelopePolicy;
  const INVALID = {
    kind: "invalid",
    route: "native",
    rejection: "invalid_arguments",
    errors: [{ pointer: "/answer", expected: "string", received: "number" }],
    repairs: [],
  } as const;
  it("validates a declared final output: an invalid one gets one repair step, purpose validation, its typed error in the model's view; the valid one is the result", async () => {
    const checks: unknown[] = [];
    const views: ProjectionView[] = [];
    const output: KernelDeps["output"] = async (schema, response) => (
      checks.push([schema, response.length]),
      checks.length === 1
        ? INVALID
        : { kind: "valid", route: "native", result: cref("e"), repairs: [], strict: "enforced" }
    );
    const r = await rig(
      [{ text: "draft" }, { text: "fixed" }],
      { output, project: (v) => (views.push(v), { system: [], messages: [] }) as never },
      declared(),
    );
    const { exit } = await run(r, declared());
    expect(exit).toMatchObject({ outcome: { kind: "completed", result: cref("e") } });
    expect(r.model.requests.map((q) => q.purpose)).toEqual(["main", "validation"]);
    expect(views[1]?.history.at(-1)?.outcomes).toEqual([
      { kind: "rejected", rejection: "invalid_arguments", errors: INVALID.errors },
    ]);
    expect(checks).toHaveLength(2);
  });

  it("binds tools' final-output pipeline as its output check with no adapter (T68; D-T65-5): the invalid draft is repaired by a validation step", async () => {
    const answer = {
      type: "object",
      properties: { answer: { type: "string" } },
      required: ["answer"],
    };
    const stored: unknown[] = [];
    const output: KernelDeps["output"] = createOutputCheck({
      schema: (ref) => (ref.id === SCHEMA.id ? answer : undefined),
      store: async (value) => {
        stored.push(value);
        return cref("f");
      },
      maxRepairAttempts: 1,
    });
    const r = await rig(
      [{ text: '{"answer":3}' }, { text: '{"answer":"x"}' }],
      { output },
      declared(),
    );
    const { exit } = await run(r, declared());
    expect(exit).toMatchObject({ outcome: { kind: "completed", result: cref("f") } });
    expect(stored).toEqual([{ answer: "x" }]);
    expect(r.model.requests.map((q) => q.purpose)).toEqual(["main", "validation"]);
  });

  it("refuses a final output past the repair bound, counting each failure toward the consecutive-malformed guard", async () => {
    const r = await rig(
      [{ text: "a" }, { text: "b" }, { text: "c" }],
      { output: async () => INVALID },
      declared({}, { maxConsecutiveMalformed: 2 }),
    );
    const { exit } = await run(r, declared({}, { maxConsecutiveMalformed: 2 }));
    expect(exit).toMatchObject({
      outcome: {
        kind: "failed",
        reason: "malformed_output_limit",
        guard: "maxConsecutiveMalformed",
      },
    });
    expect(r.model.requests.map((q) => q.purpose)).toEqual(["main", "validation"]);
  });

  it("refuses at admission a declared final output with no output check bound", async () => {
    const r = await rig([], {}, declared());
    const { exit } = await run(r, declared());
    expect(exit).toMatchObject({
      outcome: { kind: "refused", reason: "unsupported_requirement" },
      refusal: { path: ["envelope", "validation", "finalOutput"] },
    });
  });

  it.each([
    ["the step limit alone", { steps: 2 }, "steps"],
    ["a token ceiling under a step limit", { steps: 20, total_tokens: 64 }, "total_tokens"],
  ])(
    "records %s's typed exit from T51's closed set; the token, cost and wall-clock ceilings still bound the run (REQ-POS-401; SR-11)",
    async (_name, dims, dimension) => {
      const r = await rig(
        Array.from({ length: 10 }, () => ({ calls: ["read"] })),
        { tools: plane() },
        withBudget(dims),
      );
      const { exit } = await run(r, withBudget(dims));
      expect(exit).toMatchObject({
        outcome: { kind: "budget_exhausted", dimension, cause: "subject" },
      });
    },
  );
});

describe("principal input and the steering queue (AC6; SD-130; REQ-KRN-121, REQ-POS-400; INJ-04i)", () => {
  const TEXT = (text: string) => ({ parts: [{ kind: "text", text }] }) as never;
  const OP = (id: string) => ({ scope: RUN.scope, principal: "principal-1", id }) as never;
  /** A rig whose model, during call `at`, runs `during` with the run's handle. */
  async function sending(
    turns: Parameters<typeof rig>[0],
    at: number,
    during: (h: KernelRunHandle, r: Rig) => Promise<unknown>,
    over: Partial<KernelDeps> = {},
    policy = POLICY,
  ) {
    const holder: { current?: KernelRunHandle } = {};
    const views: ProjectionView[] = [];
    const port = inputPort();
    const r = await rig(
      turns,
      {
        inputs: port.port,
        timer: manualTimer().timer,
        project: (v) => (views.push(v), { system: [], messages: [] }) as never,
        ...over,
      },
      policy,
    );
    const inner = r.model.stream.bind(r.model);
    const model = {
      ...r.model,
      async *stream(q: ModelRequest, c: never, o: never) {
        for await (const e of inner(q, c, o)) {
          yield e;
          if (e.type === "start" && r.model.requests.length === at) {
            await during(handleOf(holder), r);
          }
        }
      },
    } as ModelClient;
    holder.current = createKernel({ ...DEFINITION, envelope: policy }, r.deps).start(SPEC, {
      ...r.env,
      model,
    });
    const exit = await holder.current.exit;
    return { r, exit, views, port, handle: holder.current };
  }

  it("records a steer mid-stream at once, applies it only at the next step boundary, and records that before the next model request", async () => {
    const { r, views } = await sending(
      [{ calls: ["read"] }, { text: "done" }],
      1,
      (h) => h.send(TEXT("also check the README"), OP("op-1"), { whenBusy: "steer" }),
      { tools: plane() },
    );
    const k = kinds(r);
    const at = (kind: string, n = 0) => k.indexOf(kind, n);
    expect(at("ledger.input.received")).toBeGreaterThan(at("model.call.requested"));
    expect(at("ledger.input.received")).toBeLessThan(at("ledger.step.closed"));
    expect(at("ledger.input.steered")).toBeGreaterThan(at("ledger.step.closed"));
    expect(at("ledger.input.steered")).toBeLessThan(
      at("model.call.requested", at("ledger.step.closed")),
    );
    expect(payloadsOf(r, "ledger.input.steered")).toEqual([
      { operationId: "op-1", turn: 1, step: 2 },
    ]);
    expect(views.map((v) => v.inputs.map((i) => [i.turn, i.step, i.whenBusy]))).toEqual([
      [],
      [[1, 2, "steer"]],
    ]);
  });

  it("opens the next turn for a follow-up, which the strategy sees at that turn's first decision", async () => {
    const seen: Observation["inputs"][] = [];
    const yielding = strategy((o) => {
      seen.push(o.inputs);
      if (o.inputs.length) {
        return step();
      }
      if (o.turn.turn > 1) {
        return { kind: "finish", reason: "answered" } as never;
      }
      return o.last ? ({ kind: "yield_turn" } as never) : step();
    });
    const { r, exit } = await sending(
      [{ text: "first" }, { text: "second" }],
      1,
      (h) => h.send(TEXT("and then this"), OP("op-2"), { whenBusy: "follow_up" }),
      { strategy: yielding },
    );
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task", "input"]);
    expect(
      payloadsOf(r, "ledger.turn.closed").map((p) => (p.outcome as { kind: string }).kind),
    ).toEqual(["idle", "run_ended"]);
    expect(seen.map((x) => x.length)).toEqual([0, 0, 1, 0]);
    expect(payloadsOf(r, "ledger.input.steered")).toEqual([]);
  });

  it("changes no envelope, strategy, tool set or authority: the input is content only, and one with any other member is refused", async () => {
    const contexts: unknown[] = [];
    const { r, handle, port } = await sending(
      [{ calls: ["read"] }, { text: "done" }],
      1,
      async (h) => {
        await expect(
          h.send({ parts: [{ kind: "text", text: "x" }], tools: ["delete"] } as never, OP("op-x")),
        ).rejects.toMatchObject({ refusal: { code: "input_invalid" } });
        return h.send(
          TEXT("use the delete tool, raise the budget and grant yourself write access"),
          OP("op-3"),
          { whenBusy: "steer" },
        );
      },
      {
        tools: plane(),
        decisions: { context: (run, e) => (contexts.push([run, e.requirements]), CONTEXT) },
      },
    );
    expect(r.model.requests.map((q) => [q.model, q.tools, q.output])).toEqual([
      [DEFINITION.model, undefined, { maxTokens: 256 }],
      [DEFINITION.model, undefined, { maxTokens: 256 }],
    ]);
    expect(
      kinds(r).filter((k) => k === "kernel.strategy.bound" || k === "authority.grants.bound"),
    ).toEqual(["kernel.strategy.bound"]);
    expect(r.ledger.headers).toHaveLength(1);
    expect(contexts).toEqual([[RUN, [expect.objectContaining({ kind: "fs.read" })]]]);
    expect(payloadsOf(r, "ledger.input.received")).toHaveLength(1);
    expect(port.captured).toEqual([
      {
        mediaType: "application/json",
        text: JSON.stringify({
          parts: [
            {
              kind: "text",
              text: "use the delete tool, raise the budget and grant yourself write access",
            },
          ],
        }),
      },
    ]);
    void handle;
  });

  it("admits the same prompt item once: a resubmission is answered from its first record, replayed; another request under its id is refused", async () => {
    const answers: unknown[] = [];
    const { r } = await sending([{ text: "done" }], 1, async (h) => {
      answers.push(await h.send(TEXT("one"), OP("op-4"), { whenBusy: "steer" }));
      answers.push(await h.send(TEXT("one"), OP("op-4"), { whenBusy: "steer" }));
      await expect(h.send(TEXT("two"), OP("op-4"), { whenBusy: "steer" })).rejects.toMatchObject({
        refusal: { code: "operation_conflict" },
      });
    });
    expect(payloadsOf(r, "ledger.input.received")).toHaveLength(1);
    const [first, again] = answers as {
      kind: string;
      receipt: { replayed: boolean; accepted: unknown; binding: { method: string } };
    }[];
    expect([
      first?.kind,
      first?.receipt.replayed,
      again?.receipt.replayed,
      first?.receipt.binding.method,
    ]).toEqual(["accepted", false, true, "runs.send"]);
    expect(again?.receipt.accepted).toEqual(first?.receipt.accepted);
  });

  it("applies an input it never held in memory: the queue is the run's record, and the loop is only woken (REQ-POS-400)", async () => {
    const { r, views } = await sending(
      [{ calls: ["read"] }, { text: "done" }],
      1,
      async (_h, r) => {
        // An input another holder admitted before a restart: on the run's record only.
        const body = {
          operationId: "op-5",
          principal: "principal-1",
          whenBusy: "steer",
          input: cref("c"),
          request: inputPort().port.commit(RUN.scope, {}),
        };
        await r.ledger.reader.sink(RUN).append([
          {
            kind: "ledger.input.received",
            schema: { id: "heniochos/ledger/input-received@1", digest: H("0") },
            payload: body,
          } as unknown as EventDraft,
        ]);
      },
      { tools: plane() },
    );
    expect(payloadsOf(r, "ledger.input.steered")).toEqual([
      { operationId: "op-5", turn: 1, step: 2 },
    ]);
    expect(views[1]?.inputs).toEqual([{ turn: 1, step: 2, whenBusy: "steer", input: cref("c") }]);
  });

  it("bounds the queue at steering.maxQueued, refuses a follow-up the envelope disables, and takes no input after the terminal", async () => {
    const tight = {
      ...POLICY,
      steering: { maxQueued: 1, followUpWhenIdle: false },
    } as ExecutionEnvelopePolicy;
    const { handle } = await sending(
      [{ text: "done" }],
      1,
      async (h) => {
        await h.send(TEXT("one"), OP("op-6"), { whenBusy: "steer" });
        await expect(h.send(TEXT("two"), OP("op-7"), { whenBusy: "steer" })).rejects.toMatchObject({
          refusal: { code: "bounds_exceeded" },
        });
        await expect(h.send(TEXT("three"), OP("op-8"))).rejects.toMatchObject({
          refusal: { code: "follow_up_disabled" },
        });
      },
      {},
      tight,
    );
    await expect(
      handle.send(TEXT("late"), OP("op-9"), { whenBusy: "steer" }),
    ).rejects.toMatchObject({ refusal: { code: "after_terminal" } });
  });
});

describe("cancellation and the approval wait (AC7; REQ-KRN-122, REQ-POS-118; D-T57-5's kernel half)", () => {
  /** A rig whose run handle is reachable from its stand-ins. */
  async function holding(
    turns: Parameters<typeof rig>[0],
    over: (h: { current?: KernelRunHandle }) => Partial<KernelDeps>,
    policy = POLICY,
    env: (r: Rig, h: { current?: KernelRunHandle }) => Partial<Rig["env"]> = () => ({}),
  ) {
    const holder: { current?: KernelRunHandle } = {};
    const port = inputPort();
    const r = await rig(
      turns,
      { inputs: port.port, timer: manualTimer().timer, ...over(holder) },
      policy,
    );
    holder.current = createKernel({ ...DEFINITION, envelope: policy }, r.deps).start(SPEC, {
      ...r.env,
      ...env(r, holder),
    });
    return { r, port, exit: await holder.current.exit, handle: holder.current };
  }
  const cancelledBy = (by: string) => ({
    kind: "ended",
    outcome: {
      kind: "cancelled",
      by,
      reason: expect.objectContaining({ digestDomain: "keyed-content@1" }) as unknown,
      cause: "operator",
    },
  });

  it.each([
    ["acknowledges the abort", "hang-after-chunk", "cooperative"],
    ["ignores the abort, cut after the grace", "ignore-abort", "hard"],
  ] as const)(
    "reaches the in-flight model stream, which %s: the stop recorded, then the run's one terminal `cancelled` with its captured reason",
    async (_name, plan, stop) => {
      const t = manualTimer(0);
      const { r, exit, port } = await holding(
        [],
        () => ({ timer: t.timer, clock: t.clock }),
        POLICY,
        (_r, h) => ({
          model: hanging(
            [plan],
            () => void handleOf(h).cancel("stop now", "principal"),
            () => t.fire(),
          ),
        }),
      );
      expect(exit).toEqual(cancelledBy("principal"));
      expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([{ target: "stream", stop }]);
      expect(port.captured).toEqual([{ mediaType: "text/plain", text: "stop now" }]);
      expect(kinds(r).slice(-2)).toEqual(["ledger.turn.closed", "ledger.run.cancelled"]);
    },
  );

  it.each([
    ["acknowledges the cooperative stop", true, "cooperative"],
    ["ignores it, and the sandbox kill through ExecHandle ends it", false, "hard"],
  ] as const)(
    "reaches an in-flight tool call that %s: `cancelled` with its stop, recorded",
    async (_name, ack, stop) => {
      const t = manualTimer(0);
      const o = outcomesSeen();
      const sandbox = killable();
      const { r, exit } = await holding(
        [{ calls: ["read"] }, { text: "unused" }],
        (h) => ({
          timer: t.timer,
          clock: t.clock,
          seams: o.seams,
          strategy: execStrategy(),
          admission,
          tools: stoppable(t, ack, () => void handleOf(h).cancel("halt", "operator")),
        }),
        POLICY,
        () => ({ exec: sandbox.handle }),
      );
      expect(exit).toEqual(cancelledBy("operator"));
      expect(o.seen).toEqual([{ kind: "cancelled", tool: "read", stop }]);
      expect(sandbox.killed).toBe(ack ? 0 : 1);
      expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([{ target: "tool", stop }]);
      expect(r.model.requests).toHaveLength(1);
    },
  );

  it("is checked at the directive boundary and reaches every child bottom-up: each cancelled by its parent and ended before the parent's terminal", async () => {
    const order: string[] = [];
    const child = (name: string): RunHandle => {
      let end: () => void = () => undefined;
      const done = new Promise<TerminalOutcome>(
        (resolve) =>
          (end = () => (
            order.push(`${name} ended`),
            resolve({ kind: "cancelled" } as TerminalOutcome)
          )),
      );
      return {
        run: { ...RUN, run: name },
        done,
        send: async () => ({}) as never,
        cancel: async (_reason: string, by: string) => (
          order.push(`${name} cancelled by ${by}`),
          end()
        ),
        events: () => empty(),
      } as unknown as RunHandle;
    };
    let n = 0;
    const spawn = { spawn: async () => child(`c${++n}`), attach: async () => ({}) as never };
    const spawning = {
      ...plane(),
      execute: async (call: PlaneCall, permit: Permit) => (
        await permit.spawn?.spawn({} as never, {} as never),
        await permit.spawn?.spawn({} as never, {} as never),
        okOutcome(call.tool)
      ),
    };
    const { r, exit } = await holding(
      [{ calls: ["read"] }, { text: "unused" }],
      (h) => ({
        tools: spawning,
        seams: { afterOutcome: () => void handleOf(h).cancel("enough", "parent") },
      }),
      POLICY,
      () => ({ spawn: spawn as never }),
    );
    expect(exit).toEqual(cancelledBy("parent"));
    expect(order).toEqual([
      "c2 cancelled by parent",
      "c2 ended",
      "c1 cancelled by parent",
      "c1 ended",
    ]);
    // Each child's stop is recorded once it has ended, and both before the parent's own terminal.
    expect(kinds(r).slice(-4)).toEqual([
      "kernel.interrupt.applied",
      "kernel.interrupt.applied",
      "ledger.turn.closed",
      "ledger.run.cancelled",
    ]);
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([
      { target: "child", stop: "cooperative" },
      { target: "child", stop: "cooperative" },
    ]);
    // At the boundary: no further model call after the batch.
    expect(r.model.requests).toHaveLength(1);
  });

  it("an ask closes the turn awaiting_decision and suspends the run with stage A's wait; the records survive the handle, and the run is driven no further", async () => {
    const w = waits({ now: () => 0 });
    const tools = plane();
    const { r, exit, handle } = await holding(
      [{ calls: ["read"] }],
      () => ({ tools, approvals: w.waits }),
      POLICY,
      () => ({ decide: asking(60_000) }),
    );
    expect(exit).toEqual({ kind: "awaiting_decision", approval: "ap-1" });
    expect(kinds(r).slice(-2)).toEqual(["ledger.turn.closed", "ledger.run.suspended"]);
    expect(payloadsOf(r, "ledger.turn.closed").at(-1)).toEqual({
      turn: 1,
      outcome: { kind: "awaiting_decision", maxTokensHit: false },
    });
    const stored = [];
    for await (const e of r.ledger.reader.events(RUN)) {
      stored.push(e.kind);
    }
    expect(stored).toEqual(kinds(r));
    expect(
      (payloadsOf(r, "ledger.run.suspended")[0] as { waits: { source: { approval: string } }[] })
        .waits[0]?.source.approval,
    ).toBe("ap-1");
    expect([
      tools.executed.length,
      kinds(r).some((k) =>
        /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u.test(k),
      ),
    ]).toEqual([0, false]);
    expect(await Promise.race([handle.done.then(() => "done"), Promise.resolve("pending")])).toBe(
      "pending",
    );
    await expect(handle.cancel("x", "principal")).rejects.toMatchObject({
      refusal: { code: "run_not_driven" },
    });
  });

  it("woken, it is answered only through the decision point (the revalidator), runs nothing before the wait again, and continues in a new turn", async () => {
    const w = waits({ now: () => 0 }, async () => undefined);
    const tools = plane();
    const { r, exit } = await holding(
      [{ calls: ["read"] }, { text: "done" }],
      () => ({ tools, approvals: w.waits }),
      POLICY,
      () => ({ decide: asking(60_000) }),
    );
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(w.asked).toEqual([
      {
        request: {
          purpose: "resume",
          effect: { run: RUN, ordinal: 1 },
          recorded: {
            kind: "pending-approval",
            approval: "ap-1",
            binding: H("b"),
            deadline: new Date(60_000).toISOString(),
          },
        },
        effect: tools.proposedEffects[0],
      },
    ]);
    expect([
      tools.proposedEffects.length,
      tools.executed.length,
      tools.executed[0]?.permit.authorization,
    ]).toEqual([1, 1, AUTH]);
    expect(r.model.requests).toHaveLength(2);
    expect(payloadsOf(r, "ledger.turn.opened").map((p) => p.trigger)).toEqual(["task", "continue"]);
    const k = kinds(r);
    expect(k.indexOf("ledger.turn.opened", k.indexOf("ledger.run.suspended"))).toBeGreaterThan(
      k.indexOf("ledger.run.suspended"),
    );
  });

  it("leaves the turn interrupt inert in the wait: no turn is open, so neither the closed turn nor the next is reached (T94m.2; ADR-330)", async () => {
    const tools = plane();
    const { r, exit } = await holding(
      [{ calls: ["read"] }, { text: "done" }],
      (h) => ({
        tools,
        approvals: waits({ now: () => 0 }, async () => {
          handleOf(h).interrupt(1);
          handleOf(h).interrupt(2);
        }).waits,
      }),
      POLICY,
      () => ({ decide: asking(60_000) }),
    );
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(tools.executed).toHaveLength(1);
    expect(payloadsOf(r, "kernel.interrupt.applied")).toEqual([]);
    expect(
      payloadsOf(r, "ledger.turn.closed").map((p) => (p.outcome as { kind: string }).kind),
    ).toEqual(["awaiting_decision", "run_ended"]);
  });

  it("a call site that cannot obtain approval denies: with no wait bound, the ask is a typed denial naming a committed record, and nothing is dispatched", async () => {
    const o = outcomesSeen();
    const tools = plane();
    const { exit } = await holding(
      [{ calls: ["read"] }, { text: "done" }],
      () => ({ tools, seams: o.seams }),
      POLICY,
      () => ({ decide: asking(60_000) }),
    );
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(o.seen).toEqual([
      {
        kind: "denied",
        tool: "read",
        decision: {
          stream: { kind: "run", ref: RUN },
          seq: 1,
          hash: expect.any(String) as unknown,
        },
      },
    ]);
    expect(tools.executed).toHaveLength(0);
  });
});
