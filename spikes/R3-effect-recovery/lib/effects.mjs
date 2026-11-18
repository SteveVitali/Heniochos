// Mini EffectGate for the R3 spike: the lifecycle and recovery rules of R3 §3–§6, small enough to
// read in one sitting. Effect 1 is the call under test; probes and compensations are helper
// effects with their own ordinals, decisions, markers and settles (R3 §4.6, §4.7).
import { appendFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { perform, probe as worldProbe, compensate as worldCompensate, createTask, pollTask, sha, PRE, POST } from './world.mjs';

export const CLASS = { P: 'pure', O: 'observe', In: 'idempotent', Ik: 'idempotent', Ip: 'idempotent', C: 'compensable', Cp: 'compensable', X: 'irreversible', Xp: 'irreversible' };
const IDEM = { In: 'natural', Ik: 'key', Ip: 'precondition' };
const REEXECUTABLE = new Set(['P', 'O', 'In', 'Ik', 'Ip']);
const FOLDABLE = new Set(['P', 'O', 'In', 'Ik']); // no preparation, re-execution safe (R3 §3.4 CG-2)
// Oracle-strength mutants (each breaks one R3 rule); selected with R3_MUTANT.
const MUTANT = process.env.R3_MUTANT ?? '';
if (MUTANT === 'M1_irreversible_reexecuted') { REEXECUTABLE.add('X'); }

// R2 §3.5 default key: sha256(JCS({ runId, effect })). JCS of this two-member object is fixed-order.
export const effectKey = (runId, effect) => 'sha256:' + createHash('sha256').update(JSON.stringify({ effect, runId })).digest('hex');

export function recoveryPlan(variant) {
  const cls = CLASS[variant];
  const onDoubt = variant === 'P' ? 'recompute'
    : variant === 'O' || variant === 'In' ? 'reexecute'
    : variant === 'Ik' ? 'reexecute_keyed'
    : variant === 'Ip' ? 'reexecute_precondition'
    : variant === 'Cp' || variant === 'Xp' ? 'probe'
    : variant === 'C' ? 'compensate' : 'surface';
  const delivery = cls === 'pure' ? 'recompute' : cls === 'compensable' || cls === 'irreversible' ? 'at-most-once' : 'at-least-once';
  return { delivery, onDoubt, onUnknown: 'surface', maxAttempts: 3 };
}

export function fold(events) {
  const fx = new Map();
  let maxEffect = 0, proposal = null, resumed = [];
  for (const e of events) {
    const f = e.effect != null ? fx.get(e.effect) : undefined;
    switch (e.kind) {
      case 'model.call.completed': proposal = e.body.proposal; break;
      case 'ledger.run.resumed': resumed.push({ seq: e.seq, fence: e.body.fence }); break;
      case 'effects.effect.intended':
        fx.set(e.effect, { n: e.effect, intent: e.body, decision: null, approvalPending: false, markers: [], accepted: null, settled: null, resolved: null });
        maxEffect = Math.max(maxEffect, e.effect); break;
      case 'authority.decision.recorded': f.decision = e.body.verdict; f.approvalPending = e.body.verdict === 'ask'; break;
      case 'authority.approval.resolved': f.decision = e.body.verdict; f.approvalPending = false; break;
      case 'effects.effect.dispatched': f.markers.push({ attempt: e.attempt, fence: e.fence, ...e.body }); break;
      case 'effects.effect.accepted': f.accepted = e.body; break;
      case 'effects.effect.settled': f.settled = { seq: e.seq, ...e.body }; break;
      case 'effects.effect.resolved': f.resolved = { seq: e.seq, ...e.body }; break;
    }
  }
  return { fx, maxEffect, proposal, resumed };
}

export function stateOf(f) {
  if (!f) return 'absent';
  if (f.resolved) return 'resolved:' + f.resolved.resolution;
  if (f.settled) {
    const o = f.settled.outcome;
    if (o === 'ok') return 'settled:ok' + (f.settled.alreadyApplied ? '(alreadyApplied)' : f.settled.via === 'probe' ? '(probe)' : '');
    if (o === 'tool_error') return `settled:tool_error(${f.settled.detail ?? f.settled.errorClass})`;
    return 'settled:' + o;
  }
  if (f.approvalPending) return 'pending_approval';
  if (f.markers.length === 0) return 'permitted';
  return f.accepted ? 'in_flight_with_handle' : 'in_doubt';
}

export class Gate {
  constructor({ writer, world, runId, runDir, crash, fold: foldMarkers = true, maxAttempts = 3, log = () => {} }) {
    Object.assign(this, { writer, world, runId, runDir, crash, foldMarkers, maxAttempts, log });
  }
  events() { return this.writer.db.prepare('SELECT seq, fence, kind, effect, attempt, body FROM events WHERE run_id = ? ORDER BY seq').all(this.runId).map((e) => ({ ...e, body: JSON.parse(e.body) })); }
  state() { return fold(this.events()); }
  cut(boundary, n, attempt) { this.crash(boundary, n, attempt); }

  // CG-1: intended + decision (+ approval requested); folded marker for safe classes on an immediate permit.
  begin(n, variant, { role = 'call', of, args, verdict = 'permit', task = false } = {}) {
    const key = effectKey(this.runId, role === 'call' ? n : of); // helpers act on the original's key
    const cls = role === 'probe' ? 'observe' : role === 'compensation' ? 'idempotent' : CLASS[variant];
    const intent = { role, of, variant, class: cls, idempotency: role === 'call' ? (IDEM[variant] ?? 'none') : role === 'compensation' ? 'natural' : '-', key, args, argsDigest: sha(JSON.stringify(args ?? {})), task, recovery: role === 'call' ? recoveryPlan(variant) : { onDoubt: 'reexecute', maxAttempts: this.maxAttempts } };
    const group = [{ kind: 'effects.effect.intended', effect: n, body: intent }, { kind: 'authority.decision.recorded', effect: n, body: { verdict } }];
    if (verdict === 'ask') group.push({ kind: 'authority.approval.requested', effect: n, body: { argsDigest: intent.argsDigest, requestedAt: Date.now() } });
    const folded = verdict === 'permit' && role === 'call' && this.foldMarkers && FOLDABLE.has(variant) && !task;
    if (folded) group.push({ kind: 'effects.effect.dispatched', effect: n, attempt: 1, body: { folded: true } });
    this.writer.append(group);
    return { folded, intent };
  }

  // One attempt of an effect: CG-2 marker (unless folded), the external action, CG-4 settle.
  attempt(n, attempt, { prefolded = false, asResolution = false, liveUnknown = false } = {}) {
    const st = this.state();
    const f = st.fx.get(n);
    const { intent } = f;
    let precondition = f.markers.find((m) => m.precondition)?.precondition; // always the recorded one
    if (!prefolded && !(MUTANT === 'M7_no_marker' && intent.class === 'irreversible' && intent.role === 'call')) {
      if (intent.variant === 'Ip' && intent.role === 'call' && !precondition) precondition = { pre: sha(readFileSync(this.world.file, 'utf8')), post: sha(POST) }; // preparation (B1b..B2)
      this.writer.append([{ kind: 'effects.effect.dispatched', effect: n, attempt, body: { precondition } }]);
    }
    this.cut('B2', n, attempt);
    const crash = (b) => this.cut(b, n, attempt);
    let res;
    if (intent.role === 'probe') { crash('B3'); res = { value: worldProbe(this.world, intent.variant, intent.key) }; }
    else if (intent.role === 'compensation') res = worldCompensate(this.world, intent.variant, intent.key, crash);
    else if (intent.task) {
      const { taskId } = createTask(this.world, intent.variant, intent.key);
      this.writer.append([{ kind: 'effects.effect.accepted', effect: n, attempt, body: { handle: { taskId }, probe: 'tasks' } }]); // CG-3
      this.cut('B3h', n, attempt);
      return { pending: true, taskId };
    } else res = perform(this.world, intent.variant, MUTANT === 'M3_key_per_attempt' ? effectKey(this.runId, n * 1000 + attempt) : intent.key, { ...intent.args, ...(precondition ?? {}) }, crash);
    if (MUTANT === 'M4_visible_before_settle' && intent.role === 'call') appendFileSync(join(this.runDir, 'visible.jsonl'), JSON.stringify({ effect: n, seq: -1, state: 'settled:ok' }) + '\n');
    this.cut('B4', n, attempt);
    if (liveUnknown) {
      this.writer.append([{ kind: 'effects.effect.settled', effect: n, attempt, body: { outcome: 'unknown', reason: 'cooperative_stop_unacknowledged' } }]);
      this.cut('B8', n, attempt);
      return { unknown: true };
    }
    const outcome = res.error ? { outcome: 'tool_error', errorClass: res.error } : { outcome: 'ok', result: res.value, alreadyApplied: res.alreadyApplied ?? undefined, deduplicated: res.deduplicated ?? undefined };
    if (asResolution) this.writer.append([{ kind: 'effects.effect.resolved', effect: n, attempt, body: { from: 'unknown', resolution: 'applied', by: 'reexecution', ...outcome } }]);
    else this.writer.append([{ kind: 'effects.effect.settled', effect: n, attempt, body: outcome }]); // CG-4
    this.cut('B5', n, attempt);
    return outcome;
  }

  settleUnknown(n, attempt, reason) {
    this.writer.append([{ kind: 'effects.effect.settled', effect: n, attempt, body: { outcome: 'unknown', reason, mediation: 'reconstructed' } }]);
  }

  // Run (or resume) a helper effect to completion under the attempt cap. Returns its settle or 'capped'.
  helper(parent, role) {
    let st = this.state();
    let h = [...st.fx.values()].find((x) => x.intent.role === role && x.intent.of === parent.n);
    if (!h) {
      const n = st.maxEffect + 1;
      this.begin(n, parent.intent.variant, { role, of: parent.n, args: {} });
      st = this.state(); h = st.fx.get(n);
    }
    while (!h.settled) {
      const done = h.markers.length;
      if (done >= this.maxAttempts) { this.writer.append([{ kind: 'effects.effect.settled', effect: h.n, attempt: done, body: { outcome: 'tool_error', errorClass: 'resource_limit', detail: 'crash_loop' } }]); return 'capped'; }
      this.attempt(h.n, done + 1);
      h = this.state().fx.get(h.n);
    }
    return h.settled.outcome === 'ok' ? h.settled : 'capped';
  }

  // Recovery of one effect after takeover (R3 §6). Returns a short action label.
  recoverEffect(f) {
    const v = f.intent.variant;
    if (f.settled && f.settled.outcome === 'unknown' && !f.resolved) return this.resolveUnknown(f); // B8
    if (f.settled) return 'none';
    if (f.approvalPending) return 'pending';                                                 // B1a
    if (f.markers.length === 0) { this.attempt(f.n, 1); return 'dispatch_attempt_1'; }          // B1b
    const last = f.markers.at(-1).attempt;
    if (f.accepted) {                                                                       // B3h
      const p = pollTask(this.world, f.accepted.handle.taskId);
      if (p.status === 'completed') { this.writer.append([{ kind: 'effects.effect.settled', effect: f.n, attempt: last, body: { outcome: 'ok', result: p.result, via: 'handle' } }]); return 'poll_completed'; }
      if (p.status === 'working') return 'poll_working';
      // the target forgot the handle: fall through to the class rule
    }
    if (REEXECUTABLE.has(v)) {
      if ((MUTANT === 'M8_cap_in_memory' ? 0 : last) >= this.maxAttempts) { this.writer.append([{ kind: 'effects.effect.settled', effect: f.n, attempt: last, body: { outcome: 'tool_error', errorClass: 'resource_limit', detail: 'crash_loop' } }]); return 'crash_loop'; } // B7
      this.attempt(f.n, last + 1); return `reexecute_attempt_${last + 1}`;
    }
    if (v === 'C') { this.settleUnknown(f.n, last, 'in_doubt_after_restart'); return MUTANT === 'M6_no_compensation' ? 'surface_unknown' : this.compensateFor(f.n); }
    if (v === 'X') { this.settleUnknown(f.n, last, 'in_doubt_after_restart'); return 'surface_unknown'; }
    // Cp, Xp: probe first
    const p = this.helper(f, 'probe');
    if (p === 'capped') {
      this.settleUnknown(f.n, last, 'probe_indeterminate');
      return v === 'Cp' ? this.compensateFor(f.n) : 'surface_unknown';
    }
    if (p.result.applied) { this.writer.append([{ kind: 'effects.effect.settled', effect: f.n, attempt: last, body: { outcome: 'ok', via: 'probe', result: p.result } }]); return 'probe_applied'; }
    if (last >= this.maxAttempts) { this.settleUnknown(f.n, last, 'crash_loop'); return 'crash_loop'; }
    this.attempt(f.n, last + 1); return `probe_not_applied_attempt_${last + 1}`;
  }

  compensateFor(n) {
    const f = this.state().fx.get(n);
    const r = this.helper(f, 'compensation');
    if (r === 'capped') { this.writer.append([{ kind: 'effects.effect.resolved', effect: n, body: { from: 'unknown', resolution: 'unresolved', by: 'compensation_failed' } }]); return 'compensation_capped'; }
    this.writer.append([{ kind: 'effects.effect.resolved', effect: n, body: { from: 'unknown', resolution: 'compensated', by: 'compensation' } }]);
    return 'compensated';
  }

  resolveUnknown(f) {
    const v = f.intent.variant;
    const last = f.markers.at(-1)?.attempt ?? 0;
    if (v === 'In' || v === 'Ik' || v === 'Ip') { this.attempt(f.n, last + 1, { asResolution: true }); return 'reexecute_resolve'; }
    if (v === 'C') return this.compensateFor(f.n);
    if (v === 'Cp' || v === 'Xp') {
      const p = this.helper(f, 'probe');
      const resolution = p === 'capped' ? 'unresolved' : p.result.applied ? 'applied' : 'not_applied';
      this.writer.append([{ kind: 'effects.effect.resolved', effect: f.n, body: { from: 'unknown', resolution, by: 'probe' } }]);
      return 'probe_resolve';
    }
    return 'surface_unknown'; // X: nothing to re-run
  }

  recoverAll() {
    const actions = [];
    const st = this.state();
    for (const f of [...st.fx.values()].filter((x) => x.intent.role === 'call').sort((a, b) => a.n - b.n)) actions.push([f.n, this.recoverEffect(this.state().fx.get(f.n))]);
    return actions;
  }

  // The "next model request": only committed outcomes become visible (R3 §3.4 CG-4, OL-119).
  makeVisible() {
    const path = join(this.runDir, 'visible.jsonl');
    const shown = new Set(existsSync(path) ? readFileSync(path, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).effect) : []);
    const st = this.state();
    for (const f of st.fx.values()) {
      if (f.intent.role !== 'call' || shown.has(f.n)) continue;
      const s = stateOf(f);
      if (s.startsWith('settled:') || s.startsWith('resolved:')) appendFileSync(path, JSON.stringify({ effect: f.n, seq: (f.resolved ?? f.settled).seq, state: s }) + '\n');
    }
  }
}
