// THROWAWAY R4 spike: a deterministic synthetic coding run of N steps, shaped like the accepted
// ledger note's measured mix (R2 F11: a model step writes six durable events of about 3.2 KB, a
// tool call five of about 1.4 KB; R2 §3.5 commit groups; K1 §7.1 kinds and order; R3 §3.6 effect
// kinds; K2 §7 compaction events and handle bindings). Content is by reference only.
import { prng, ref } from "./canon.mjs";

function pickMix(r, mix) {
  let u = r.next();
  for (const [p, lo, hi] of mix) {
    if (u < p) return r.int(lo, hi);
    u -= p;
  }
  const last = mix[mix.length - 1];
  return r.int(last[1], last[2]);
}
function toolCalls(r, dist) {
  let u = r.next();
  for (const [k, p] of Object.entries(dist)) {
    if (u < p) return Number(k);
    u -= p;
  }
  return 1;
}
const hex = (r, n) => {
  let s = "";
  while (s.length < n) s += (r.int(0, 0xffffffff) >>> 0).toString(16).padStart(8, "0");
  return s.slice(0, n);
};

// Returns { groups: Event[][], stepEnd: number[] } where stepEnd[s] is the index (0-based count of
// events before it, i.e. seq) of the last event belonging to step s, so "crash at the end of step s"
// is seq = stepEnd[s].
export function makeRun(P, steps) {
  const r = prng(P.seed + steps);
  const groups = [];
  const env = { steps: 8000, model_calls: 12000, total_tokens: 2e9, cost_usd: 400, tool_calls: 16000, turn_wall_ms: 86400000 };
  groups.push([
    { kind: "ledger.run.created", scope: {}, body: { specVersion: "heniochos/ledger@1", participantClass: "native", effectiveEnvelope: env, principal: "p-" + hex(r, 12), task: ref(r, P.taskInputBytes, "text/plain") } },
    { kind: "compose.plan.bound", scope: {}, body: { planDigest: "sha256:" + hex(r, 64), definitionDigest: "sha256:" + hex(r, 64), identified: true, plan: { d: "sha256:" + hex(r, 64), n: 6000, t: "application/json" }, bindings: { priceTable: "sha256:" + hex(r, 64), capabilities: "sha256:" + hex(r, 64), profile: "sha256:" + hex(r, 64), sandboxConfig: "sha256:" + hex(r, 64) } } },
    { kind: "kernel.strategy.bound", scope: {}, body: { id: "tool-loop", version: "1.0.0", knobsHash: "sha256:" + hex(r, 64), knobs: { maxParallelCalls: 4, malformedLimit: 3 } } },
    { kind: "ledger.run.started", scope: {}, body: {} },
  ]);
  groups.push([
    { kind: "ledger.turn.opened", scope: { turn: 1 }, body: { trigger: "input" } },
    { kind: "ledger.input.received", scope: { turn: 1 }, corr: "op-1", body: { operationId: "op-1", input: ref(r, P.taskInputBytes, "text/plain") } },
  ]);
  let ctx = P.structuralPrefixBytes + P.taskInputBytes;
  let effect = 0;
  let dN = 0;
  let out = 0;
  let hist = 0;
  const stepEnd = [0];
  let count = groups.flat().length;
  const push = (g) => {
    groups.push(g);
    count += g.length;
  };
  for (let step = 1; step <= steps; step++) {
    if (ctx > P.compactionAtContextBytes) {
      hist++;
      push([
        { kind: "context.compaction.recorded", scope: { turn: 1, step }, body: { directive: { n: ++dN, kind: "compact", reason: "threshold", implicit: true }, tokensBefore: Math.round(ctx / 4), tokensAfter: Math.round((P.structuralPrefixBytes + P.compactionSummaryBytes) / 4), covered: { toStep: step - 1 }, summary: ref(r, P.compactionSummaryBytes, "text/plain"), handles: [{ handle: "hist:" + hist, ref: ref(r, ctx, "application/json"), bytes: ctx, label: "history to step " + (step - 1) }] } },
      ]);
      ctx = P.structuralPrefixBytes + P.compactionSummaryBytes;
    }
    const tc = step === steps ? 0 : toolCalls(r, P.toolCallsPerStep);
    const inTok = Math.round(ctx / 4);
    const outTok = r.int(80, 1200);
    const cost = +((inTok * 0.3 + outTok * 15) / 1e6).toFixed(6);
    push([
      { kind: "ledger.step.opened", scope: { turn: 1, step }, body: { directive: { n: ++dN, kind: "model_step", purpose: "main" } } },
      { kind: "budget.reservation.made", scope: { turn: 1, step }, body: { purpose: "main", amounts: { model_calls: 1, total_tokens: inTok + 8192, cost_usd: +(((inTok + 8192) * 3) / 1e6).toFixed(6) }, estimate: { inputTokens: { value: inTok, method: "local_tokenizer", errorBound: 0.1 }, outputCap: 8192 } } },
      { kind: "model.call.requested", scope: { turn: 1, step }, body: { callId: "c" + step, attempt: 1, purpose: "main", model: { endpoint: "anthropic", model: "claude-haiku-5-5" }, endpoint: { class: "provider", dialect: "anthropic-messages" }, adapter: { id: "@scope/model-aisdk#anthropic", version: "1.0.0", implDigest: "sha256:" + hex(r, 64) }, request: { digest: "hmac-sha256:" + hex(r, 64), ref: ref(r, ctx, "application/json"), injected: [] }, estimate: { cost: { upperBound: cost * 2, priceRecord: "sha256:" + hex(r, 64) } }, profile: { digest: "sha256:" + hex(r, 64), rules: ["prompt-layout@1"] } } },
    ]);
    const asst = r.int(P.assistantTextBytes[0], P.assistantTextBytes[1]) + tc * r.int(P.toolArgsBytes[0], P.toolArgsBytes[1]);
    const reasoning = r.next() < P.reasoningProb ? [ref(r, r.int(960, 7000), "application/octet-stream")] : [];
    push([
      { kind: "model.call.completed", scope: { turn: 1, step }, body: { callId: "c" + step, stop: tc ? "tool_use" : "end_turn", rawStop: tc ? "tool_use" : "end_turn", responseModel: "claude-haiku-5-5", usage: { input: { total: { value: inTok, provenance: "derived" }, cacheRead: { value: Math.round(inTok * 0.9), provenance: "reported" } }, output: { total: { value: outTok, provenance: "reported" } } }, cost: { currency: "USD", effective: { amount: cost, basis: "estimated" } }, response: ref(r, asst, "application/json"), reasoning: { count: reasoning.length, continuation: reasoning }, toolCalls: tc } },
      { kind: "budget.usage.consumed", scope: { turn: 1, step }, body: { purpose: "main", amounts: { model_calls: 1, total_tokens: inTok + outTok, cost_usd: cost }, provenance: { total_tokens: "reported", cost_usd: "estimated" } } },
      { kind: "ledger.step.closed", scope: { turn: 1, step }, body: { stop: tc ? "tool_use" : "end_turn", proposals: tc, validity: "valid", truncated: false } },
    ]);
    ctx += asst;
    for (let k = 0; k < tc; k++) {
      effect++;
      const tool = P.tools[r.int(0, P.tools.length - 1)];
      const cls = P.classes[tool];
      const argsBytes = r.int(P.toolArgsBytes[0], P.toolArgsBytes[1]);
      const outBytes = pickMix(r, P.toolOutputMix);
      const corr = "e" + effect;
      const scope = { turn: 1, step, effect };
      const g1 = [
        { kind: "effects.effect.intended", scope, corr, body: { directive: { n: ++dN, kind: "dispatch", call: "c" + step + "." + k }, tool: { id: tool, version: "1.0.0", surfaceName: tool }, argsRef: ref(r, argsBytes, "application/json"), argsDigest: "hmac-sha256:" + hex(r, 64), effectClass: cls, idempotency: cls === "idempotent" ? "precondition" : "none", boundary: tool === "shell" ? "workspace" : "none", key: "sha256:" + hex(r, 64), recovery: { delivery: cls === "irreversible" ? "at-most-once" : "at-least-once", onDoubt: cls === "irreversible" ? "surface" : "reexecute", onUnknown: "surface", maxAttempts: 3 }, timeoutMs: 120000, stop: tool === "shell" ? "hard" : "cooperative" } },
        { kind: "authority.decision.recorded", scope, corr, body: { verdict: "permit", basis: "grant", grantSetVersion: 3, rule: tool === "shell" ? "exec.opaque" : "fs", requirementDigest: "sha256:" + hex(r, 64) } },
      ];
      const marker = { kind: "effects.effect.dispatched", scope, corr, body: { attempt: 1, fence: 1, deadline: 1760000000000 + step * 1000 } };
      if (cls === "irreversible") {
        push(g1);
        push([marker]); // CG-2: own commit for at-most-once classes (R3 §3.3)
      } else push([...g1, marker]);
      const spill = outBytes > P.spillAboveBytes ? { handle: "out:" + ++out, ref: ref(r, outBytes, "text/plain"), bytes: outBytes, label: tool + " output" } : undefined;
      push([
        { kind: "sandbox.exec.completed", scope, body: { exit: r.next() < 0.85 ? 0 : 1, durationMs: r.int(5, 4000), output: ref(r, outBytes, "text/plain"), bytes: outBytes } },
        { kind: "effects.effect.settled", scope, corr, body: { attempt: 1, outcome: { kind: "ok" }, resultRef: ref(r, Math.min(outBytes, P.spillAboveBytes), "text/plain"), spill } },
      ]);
      ctx += spill ? 2048 : outBytes;
    }
    stepEnd[step] = count;
  }
  push([
    { kind: "ledger.turn.closed", scope: { turn: 1 }, body: { outcome: "run_ended", maxTokensHit: false } },
    { kind: "ledger.run.completed", scope: {}, body: { outcome: { kind: "completed", reason: "answered", cause: "subject", verification: { status: "not-run", required: false } } } },
  ]);
  return { groups, stepEnd, effects: effect, events: count + 2 };
}
