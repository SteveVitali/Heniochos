// THROWAWAY R4 spike: the P-replay fold (what a resume rebuilds), in two snapshot shapes.
//  - "bounded": only what resume needs (K1 KernelState counters and guards, R3 open effects and
//    pending model call, K2 handle table, epoch, current-epoch transcript items and the last
//    request's chunk count). Its size is bounded by the compaction threshold plus the handle table.
//  - "full": additionally every settled effect and every transcript item of every epoch, the naive
//    "snapshot the whole state" shape (LangGraph-style full checkpoints, R1 F9).
import { readFileSync } from "node:fs";
import { sha256hex, canon } from "./canon.mjs";

export const FOLD_FORMAT = "r4-spike-fold@1";
export const FOLD_IMPL = "sha256:" + sha256hex(readFileSync(new URL(import.meta.url)));

export function emptyState(shape) {
  const s = {
    v: FOLD_FORMAT, shape, seq: 0, status: "created", plan: null, strategy: null,
    turn: 0, step: 0, effect: 0, directives: 0,
    budget: { steps: 0, model_calls: 0, total_tokens: 0, cost_usd: 0, tool_calls: 0, reserved: 0 },
    guards: { malformed: 0, toolErrors: 0, lastProgressSeq: 0 },
    epoch: 0, hw: { out: 0, hist: 0 }, handles: {},
    open: {}, pendingModel: null, transcript: [], lastRequest: null,
  };
  if (shape === "full") {
    s.effects = {};
    s.history = [];
  }
  return s;
}

export function apply(s, seq, kind, scope, body) {
  s.seq = seq;
  switch (kind) {
    case "ledger.run.created": s.status = "created"; s.envelope = body.effectiveEnvelope; break;
    case "compose.plan.bound": s.plan = body.planDigest; break;
    case "kernel.strategy.bound": s.strategy = { id: body.id, version: body.version, knobsHash: body.knobsHash }; break;
    case "ledger.run.started": s.status = "running"; break;
    case "ledger.turn.opened": s.turn = scope.turn; break;
    case "ledger.input.received": pushItem(s, { seq, role: "user", d: body.input.d, n: body.input.n }); break;
    case "context.compaction.recorded":
      s.epoch++;
      s.directives = body.directive.n;
      for (const h of body.handles) bind(s, h);
      if (s.history) s.history.push(...s.transcript.map((i) => ({ seq: i.seq, role: i.role, d: i.d })));
      s.transcript = [{ seq, role: "summary", d: body.summary.d, n: body.summary.n }];
      break;
    case "ledger.step.opened": s.step = scope.step; s.directives = body.directive.n; break;
    case "budget.reservation.made": s.budget.reserved += body.amounts.cost_usd; break;
    case "model.call.requested":
      s.pendingModel = { callId: body.callId, attempt: body.attempt, step: scope.step };
      s.lastRequest = { step: scope.step, digest: body.request.digest, chunks: s.transcript.length + 2 };
      break;
    case "model.call.completed":
      s.pendingModel = null;
      pushItem(s, { seq, role: "assistant", d: body.response.d, n: body.response.n });
      break;
    case "budget.usage.consumed":
      s.budget.model_calls += body.amounts.model_calls;
      s.budget.total_tokens += body.amounts.total_tokens;
      s.budget.cost_usd = +(s.budget.cost_usd + body.amounts.cost_usd).toFixed(6);
      s.budget.reserved = 0;
      break;
    case "ledger.step.closed":
      s.budget.steps++;
      s.guards.malformed = body.validity === "valid" ? 0 : s.guards.malformed + 1;
      s.guards.lastProgressSeq = seq;
      break;
    case "effects.effect.intended":
      s.effect = scope.effect; s.directives = body.directive.n;
      s.open[scope.effect] = { tool: body.tool.id, cls: body.effectClass, argsDigest: body.argsDigest, plan: body.recovery.onDoubt, state: "permitted?" };
      break;
    case "authority.decision.recorded": if (s.open[scope.effect]) s.open[scope.effect].state = body.verdict === "permit" ? "permitted" : "denied"; break;
    case "effects.effect.dispatched": if (s.open[scope.effect]) { s.open[scope.effect].state = "dispatched"; s.open[scope.effect].attempt = body.attempt; } break;
    case "sandbox.exec.completed": s.guards.toolErrors = body.exit === 0 ? 0 : s.guards.toolErrors + 1; break;
    case "effects.effect.settled": {
      const e = s.open[scope.effect];
      delete s.open[scope.effect];
      s.budget.tool_calls++;
      s.guards.lastProgressSeq = seq;
      if (body.spill) bind(s, body.spill);
      pushItem(s, { seq, role: "tool", d: body.resultRef.d, n: body.resultRef.n, h: body.spill ? body.spill.handle : undefined });
      if (s.effects) s.effects[scope.effect] = { tool: e && e.tool, cls: e && e.cls, argsDigest: e && e.argsDigest, outcome: body.outcome.kind, result: body.resultRef.d };
      break;
    }
    case "ledger.turn.closed": break;
    case "ledger.run.completed": s.status = "completed"; break;
    default: s.unknownKinds = (s.unknownKinds || 0) + 1;
  }
}
function pushItem(s, item) {
  s.transcript.push(item);
}
function bind(s, h) {
  const [kind, n] = h.handle.split(":");
  s.hw[kind] = Math.max(s.hw[kind] || 0, Number(n));
  s.handles[h.handle] = { d: h.ref.d, n: h.bytes };
}

export const stateDigest = (s) => "sha256:" + sha256hex(canon(s));

// The chain link R2 §7.6 specifies: hash = sha256(prev ‖ JCS(record)), record without content bytes.
export function link(prev, seq, kind, fence, scope, corr, bodyText) {
  return sha256hex(prev + "|" + canon({ seq, kind, sv: 1, fence, scope, corr: corr ?? null }) + "|" + bodyText);
}
