// THROWAWAY R2 spike: deterministic synthetic coding run, shaped by K1 §7.1 (kinds and order), K4 §8
// (model-call payloads), K7 §3.5 (plan binding) and R1 §5.2-5.3 (families, envelope). Content sizes are
// parameters in inputs/workload.json. Each run is a list of commit groups; each group is a list of event specs.
import { prng, text, sha256hex } from "./canon.mjs";

const pick = (r, lo, hi) => r.int(lo, hi);
function sizeFromMix(r, mix) {
  // mix: [[prob, lo, hi], ...]
  let u = r.next();
  for (const [p, lo, hi] of mix) {
    if (u < p) return pick(r, lo, hi);
    u -= p;
  }
  const last = mix[mix.length - 1];
  return pick(r, last[1], last[2]);
}
function toolCallCount(r, dist) {
  let u = r.next();
  for (const [k, p] of Object.entries(dist)) {
    if (u < p) return Number(k);
    u -= p;
  }
  return 1;
}

// A content item: bytes plus class ('content' is captured run content, erasable; 'structural' comes from
// the plan and definitions). `seg` marks bytes that later reappear as a request-body segment.
const item = (slot, bytes, mediaType, cls = "content") => ({ slot, bytes, mediaType, cls });

export function makeRun(P, runIndex, { directiveEvents = false } = {}) {
  const r = prng(P.seed + runIndex * 7919);
  const groups = [];
  const directives = []; // [{n, directive}] in decision order, for the replay check
  let dN = 0;
  const directive = (d) => {
    directives.push({ n: ++dN, ...d });
    return { n: dN, ...d };
  };
  // When directiveEvents is set, every directive also gets its own kernel.directive.issued event
  // (the K1 alternative), and executing events carry only the directive ordinal.
  const withDirective = (ev, d) => {
    if (!directiveEvents) return [{ ...ev, body: { ...ev.body, directive: d } }];
    return [
      { kind: "kernel.directive.issued", producer: "kernel", scope: ev.scope, body: { directive: d } },
      { ...ev, body: { ...ev.body, directiveN: d.n } },
    ];
  };

  const structuralPrefix = text(r, P.systemPromptBytes + P.toolDeclBytes); // system prompt + tool declarations
  const taskInput = text(r, P.taskInputBytes);
  const planBytes = text(r, P.planArtifactBytes);
  const dig = (b) => "sha256:" + sha256hex(b);
  const planDigest = dig(planBytes);
  const env = P.effectiveEnvelope;

  // Run header: one atomic commit group (R2 decision), ledger.run.created at seq 1, compose.plan.bound at 2.
  groups.push([
    {
      kind: "ledger.run.created",
      producer: "ledger",
      scope: {},
      body: { specVersion: "heniochos/ledger@1", participantClass: "native", effectiveEnvelope: env, task: { ref: "$taskInput" } },
      content: [item("taskInput", taskInput, "text/plain")],
    },
    {
      kind: "compose.plan.bound",
      producer: "compose",
      scope: {},
      body: {
        planDigest,
        definitionDigest: dig(text(r, 64)),
        identified: true,
        plan: { ref: "$plan" },
        bindings: {
          priceTable: dig(text(r, 32)),
          capabilities: dig(text(r, 32)),
          profile: dig(text(r, 32)),
          authorityPolicy: dig(text(r, 32)),
          sandboxConfig: dig(text(r, 32)),
        },
      },
      content: [item("plan", planBytes, "application/json", "structural")],
    },
    {
      kind: "kernel.strategy.bound",
      producer: "kernel",
      scope: {},
      body: { id: "tool-loop", version: "1.0.0", family: "loop", knobsHash: dig(text(r, 32)), knobs: { maxParallelCalls: 4, finishOn: "end_turn", malformedLimit: 3 } },
    },
    { kind: "ledger.run.started", producer: "ledger", scope: {}, body: {} },
  ]);
  groups.push([
    { kind: "ledger.turn.opened", producer: "ledger", scope: { turn: 1 }, body: { trigger: "input" } },
    { kind: "ledger.input.received", producer: "ledger", scope: { turn: 1 }, body: { operationId: "op-1", whenBusy: null, input: { ref: "$taskInput2" } }, content: [item("taskInput2", taskInput, "text/plain")] },
  ]);

  // Request-body segments: the structural prefix, then every message so far. A segment's bytes are the
  // same bytes stored as the response or tool output, so a chunked store deduplicates them.
  let segments = [{ bytes: structuralPrefix, cls: "structural" }, { bytes: taskInput, cls: "content" }];
  let ctxBytes = structuralPrefix.length + taskInput.length;
  let effect = 0;
  let totalTok = 0;
  let warned = false;

  for (let step = 1; step <= P.steps; step++) {
    // Compaction when the context passes the threshold (K2's overflow path, recorded by context).
    if (ctxBytes > P.compactionAtContextBytes) {
      const summary = text(r, P.compactionSummaryBytes);
      const d = directive({ kind: "compact", reason: "threshold" });
      groups.push(
        withDirective(
          {
            kind: "context.compaction.recorded",
            producer: "context",
            scope: { turn: 1, step },
            body: { tokensBefore: Math.round(ctxBytes / 4), tokensAfter: Math.round((structuralPrefix.length + summary.length) / 4), covered: { fromStep: 1, toStep: step - 1 }, summary: { ref: "$summary" } },
            content: [item("summary", summary, "text/plain")],
          },
          d,
        ),
      );
      segments = [{ bytes: structuralPrefix, cls: "structural" }, { bytes: summary, cls: "content" }];
      ctxBytes = structuralPrefix.length + summary.length;
    }
    const tc = step === P.steps ? 0 : toolCallCount(r, P.toolCallsPerStep);
    const inTok = Math.round(ctxBytes / 4);
    const outTok = pick(r, 80, 1200);
    totalTok += inTok + outTok;
    const md = directive({ kind: "model_step", purpose: "main", step });
    const reqSegs = segments.slice(); // the request body for this call
    groups.push([
      ...withDirective({ kind: "ledger.step.opened", producer: "kernel", scope: { turn: 1, step }, body: { step } }, md),
      {
        kind: "budget.reservation.made",
        producer: "budget",
        scope: { turn: 1, step },
        body: { purpose: "main", amounts: { model_calls: 1, total_tokens: inTok + 8192, cost_usd: +(((inTok + 8192) * 3) / 1e6).toFixed(6) }, estimate: { inputTokens: { value: inTok, method: "local_tokenizer", errorBound: 0.1 }, outputCap: 8192 } },
      },
      {
        kind: "model.call.requested",
        producer: "kernel",
        scope: { turn: 1, step },
        body: {
          callId: `c${step}`,
          attempt: 1,
          purpose: "main",
          model: { provider: "anthropic", id: "claude-haiku-5-5" },
          endpoint: { class: "provider", product: "anthropic", dialect: "anthropic-messages" },
          adapter: { id: "@ai-sdk/anthropic", version: "4.0.84", digest: "sha256:" + "a".repeat(64) },
          request: { ref: "$request", injected: [] },
          estimate: { inputTokens: { value: inTok, method: "local_tokenizer", errorBound: 0.1 }, outputCap: 8192, cost: { upperBound: +(((inTok + 8192) * 3) / 1e6).toFixed(6), priceRecord: "sha256:" + "b".repeat(64) } },
          profile: { digest: "sha256:" + "c".repeat(64), rules: ["prompt-layout@1"] },
        },
        request: reqSegs, // request-body segments (stored full or chunked by the encoder)
      },
    ]);

    // Response: assistant text plus tool calls; optional reasoning with continuation data (K4 F11).
    const assistant = text(r, pick(r, P.assistantTextBytes[0], P.assistantTextBytes[1]) + tc * pick(r, P.toolArgsBytes[0], P.toolArgsBytes[1]));
    const content = [item("response", assistant, "application/json")];
    const reasoning = [];
    if (r.next() < P.reasoning.prob) {
      content.push(item("reasoningText", text(r, pick(r, P.reasoning.textBytes[0], P.reasoning.textBytes[1])), "text/plain"));
      content.push(item("reasoningContinuation", text(r, pick(r, P.reasoning.continuationBytes[0], P.reasoning.continuationBytes[1])), "application/octet-stream"));
      reasoning.push({ ref: "$reasoningContinuation" });
    }
    const usage = {
      input: { total: { value: inTok, provenance: "derived" }, uncached: { value: Math.round(inTok * 0.1), provenance: "reported" }, cacheRead: { value: Math.round(inTok * 0.9), provenance: "reported" }, cacheWrite: { value: 0, provenance: "reported", ttl: "5m" } },
      output: { total: { value: outTok, provenance: "reported" }, reasoning: { value: reasoning.length ? Math.round(outTok / 3) : 0, provenance: "reported" }, text: { value: outTok, provenance: "derived" } },
      channel: "provider",
      accumulation: "final",
    };
    const cost = { currency: "USD", estimated: { amount: +((inTok * 0.3 + outTok * 15) / 1e6).toFixed(6), priceRecord: "sha256:" + "b".repeat(64), components: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 } }, effective: { amount: +((inTok * 0.3 + outTok * 15) / 1e6).toFixed(6), basis: "estimated" } };
    const post = [
      {
        kind: "model.call.completed",
        producer: "kernel",
        scope: { turn: 1, step },
        body: { callId: `c${step}`, stop: tc ? "tool_use" : "end_turn", rawStop: tc ? "tool_use" : "end_turn", responseModel: "claude-haiku-5-5", usage, cost, response: { ref: "$response" }, reasoning: { count: reasoning.length, continuation: reasoning }, toolCalls: tc },
        content,
      },
      { kind: "budget.usage.consumed", producer: "budget", scope: { turn: 1, step }, body: { purpose: "main", amounts: { model_calls: 1, total_tokens: inTok + outTok, cost_usd: cost.effective.amount }, provenance: { total_tokens: "reported", cost_usd: "estimated" } } },
      { kind: "ledger.step.closed", producer: "kernel", scope: { turn: 1, step }, body: { stop: tc ? "tool_use" : "end_turn", proposals: tc, validity: "valid", truncated: false } },
    ];
    if (!warned && totalTok > env.total_tokens.limit * 0.8) {
      warned = true;
      post.push({ kind: "budget.limit.warned", producer: "budget", scope: { turn: 1, step }, body: { dimension: "total_tokens", fraction: 0.8 } });
    }
    groups.push(post);
    segments.push({ bytes: assistant, cls: "content" });
    ctxBytes += assistant.length;

    for (let k = 0; k < tc; k++) {
      effect++;
      const args = text(r, pick(r, P.toolArgsBytes[0], P.toolArgsBytes[1]));
      const out = text(r, sizeFromMix(r, P.toolOutputMix));
      const tool = ["bash", "edit", "read", "grep"][pick(r, 0, 3)];
      const scope = { turn: 1, step, effect };
      const d = directive({ kind: "dispatch", call: `c${step}.${k}`, tool });
      groups.push([
        ...withDirective(
          {
            kind: "effects.effect.intended",
            producer: "kernel",
            scope,
            effect: { corr: `e${effect}`, idem: true, disp: "intended" },
            body: { tool, class: tool === "bash" ? "sandboxed-exec" : "workspace-io", replaySafety: tool === "read" || tool === "grep" ? "safe" : "unsafe", args: { ref: "$args" } },
            content: [item("args", args, "application/json")],
          },
          d,
        ),
        { kind: "authority.decision.recorded", producer: "authority", scope, effect: { corr: `e${effect}`, disp: "decided" }, body: { verdict: "permit", policyDigest: "sha256:" + "d".repeat(64), rule: "workspace-write", defaultApplied: false } },
        { kind: "effects.effect.dispatched", producer: "effects", scope, effect: { corr: `e${effect}`, disp: "dispatched" }, body: { attempt: 1 } },
      ]);
      groups.push([
        { kind: "sandbox.exec.completed", producer: "sandbox", scope, body: { exit: r.next() < 0.85 ? 0 : 1, durationMs: pick(r, 5, 4000), output: { ref: "$output" }, bytes: out.length, truncated: false, denied: [] }, content: [item("output", out, "text/plain")] },
        { kind: "effects.effect.settled", producer: "effects", scope, effect: { corr: `e${effect}`, disp: "settled" }, body: { outcome: "ok", durationMs: pick(r, 5, 4000) } },
      ]);
      segments.push({ bytes: out, cls: "content" });
      ctxBytes += out.length;
    }
  }
  const fd = directive({ kind: "finish" });
  groups.push([
    { kind: "ledger.turn.closed", producer: "ledger", scope: { turn: 1 }, body: { outcome: "run_ended", maxTokensHit: false } },
    ...withDirective({ kind: "ledger.run.completed", producer: "ledger", scope: {}, body: { outcome: { kind: "completed", reason: "finished", cause: "subject" }, totals: { steps: P.steps, effects: effect, tokens: totalTok } } }, fd),
  ]);
  return { groups, directives, planDigest, effects: effect };
}

// Per-kind registry: durability and retention are declared per kind (R1 REQ-RUN-106), not stored per event.
export const KINDS = {
  "ledger.run.created": ["durable", "audit"],
  "compose.plan.bound": ["durable", "audit"],
  "kernel.strategy.bound": ["durable", "eval"],
  "ledger.run.started": ["durable", "audit"],
  "ledger.turn.opened": ["durable", "eval"],
  "ledger.input.received": ["durable", "audit"],
  "context.compaction.recorded": ["durable", "eval"],
  "kernel.directive.issued": ["durable", "replay"],
  "ledger.step.opened": ["durable", "eval"],
  "budget.reservation.made": ["durable", "audit"],
  "model.call.requested": ["durable", "eval"],
  "model.call.completed": ["durable", "eval"],
  "budget.usage.consumed": ["durable", "audit"],
  "budget.limit.warned": ["durable", "audit"],
  "ledger.step.closed": ["durable", "eval"],
  "effects.effect.intended": ["durable", "audit"],
  "authority.decision.recorded": ["durable", "audit"],
  "effects.effect.dispatched": ["durable", "audit"],
  "sandbox.exec.completed": ["durable", "audit"],
  "effects.effect.settled": ["durable", "audit"],
  "ledger.turn.closed": ["durable", "eval"],
  "ledger.run.completed": ["durable", "audit"],
  "ledger.erasure.applied": ["durable", "audit"],
};
export const KIND_IDS = Object.fromEntries(Object.keys(KINDS).map((k, i) => [k, i + 1]));
export const PRODUCERS = { ledger: 1, compose: 2, kernel: 3, budget: 4, context: 5, authority: 6, effects: 7, sandbox: 8 };
