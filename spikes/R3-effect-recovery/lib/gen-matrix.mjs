// Generates docs/design/R3_artifacts/crash-matrix.csv from the R3 recovery rules (§6).
// Usage: node gen-matrix.mjs <out.csv>
import { writeFileSync } from 'node:fs';

const variants = {
  P:  { cls: 'pure',         idem: '-',            probe: 'no',  comp: 'no' },
  O:  { cls: 'observe',      idem: '-',            probe: 'no',  comp: 'no' },
  In: { cls: 'idempotent',   idem: 'natural',      probe: 'no',  comp: 'no' },
  Ik: { cls: 'idempotent',   idem: 'key',          probe: 'no',  comp: 'no' },
  Ip: { cls: 'idempotent',   idem: 'precondition', probe: 'no',  comp: 'preimage (not automatic)' },
  C:  { cls: 'compensable',  idem: 'none',         probe: 'no',  comp: 'key, absence-safe' },
  Cp: { cls: 'compensable',  idem: 'none',         probe: 'yes', comp: 'key, absence-safe' },
  X:  { cls: 'irreversible', idem: 'none',         probe: 'no',  comp: 'no' },
  Xp: { cls: 'irreversible', idem: 'none',         probe: 'yes', comp: 'no' },
};
// World state after one normal application, and with nothing applied.
const once = { P: 'none', O: 'reads>=1', In: 'kv_ok', Ik: 'keyed=1', Ip: 'file=post', C: 'resource=1', Cp: 'resource=1', X: 'sent=1', Xp: 'sent=1' };
const untouched = { P: 'none', O: 'reads=0', In: 'kv_absent', Ik: 'keyed=0', Ip: 'file=pre', C: 'resource=0', Cp: 'resource=0', X: 'sent=0', Xp: 'sent=0' };

const boundaries = [
  ['B0', 'before_decide', 'no effect events; the proposing model step is durable'],
  ['B1a', 'pending_approval', 'intended + decision ask + approval requested'],
  ['B1b', 'permitted_waiting', 'intended + decision permit; no dispatch marker'],
  ['B2', 'marker_committed', 'dispatch marker (attempt n); external call not started'],
  ['B3', 'in_flight', 'dispatch marker; call started and not applied (ledger view identical to B2 and B4)'],
  ['B3h', 'in_flight_with_handle', 'dispatch marker + accepted (durable remote handle)'],
  ['B4', 'applied_not_settled', 'dispatch marker; external action applied; no settle'],
  ['B5', 'settled_not_visible', 'settled; result not yet in any model request'],
  ['B6', 'recovery_interrupted', 'in-doubt effect whose recovery action (re-execution attempt >= 2, probe or compensation) was cut off'],
  ['B7', 'crash_loop', 'maxAttempts (3) attempts of the effect or of its recovery action cut off by crashes'],
  ['B8', 'unknown_settled', 'settled unknown (after recovery or a live unacknowledged cooperative stop); resolution incomplete'],
];

function cell(b, v) {
  const n = (action, rerun, final, attempts, world, model) => ({ action, rerun, final, attempts, world, model });
  const normal = n('none: the strategy re-decides from the fold; the same directive yields the same ordinal and key; normal dispatch', 'first execution', 'settled:ok', '1', once[v], 'the result');
  switch (b) {
    case 'B0': return normal;
    case 'B1a': return n('none: stays pending_approval; run resumes awaiting_decision; deadline counted from the recorded request; permit then follows the normal path', 'none', 'pending_approval', '0', untouched[v], 'nothing until decided');
    case 'B1b': return n('not started: re-check the recorded decision (bound to the args digest); dispatch attempt 1' + (['P', 'O', 'In', 'Ik'].includes(v) ? ' (reachable only when the marker is not folded into the decide group)' : v === 'Ip' ? ' (always reachable: the precondition read is a preparation between the two commits)' : ''), 'first execution', 'settled:ok', '1', once[v], 'the result');
    case 'B2': case 'B3': case 'B4': {
      const applied = b === 'B4';
      switch (v) {
        case 'P': return n('recompute', 'recompute', 'settled:ok', '2', 'none', 'the result');
        case 'O': return n('re-execute as attempt 2', 'yes (observation only)', 'settled:ok', '2', 'reads>=1', 'the attempt-2 result (attempt 1 was never shown)');
        case 'In': return n('re-execute as attempt 2 with the recorded arguments', 'yes (natural idempotency)', 'settled:ok', '2', 'kv_ok', 'the result');
        case 'Ik': return n('re-execute as attempt 2 with the same idempotency key', 'yes (target deduplicates)', 'settled:ok', '2', 'keyed=1', 'the result');
        case 'Ip': return n('re-execute as attempt 2: current digest = post -> already applied; = pre -> apply; else precondition_failed', 'yes (precondition-checked)', applied ? 'settled:ok(alreadyApplied)' : 'settled:ok', '2', 'file=post', 'the result');
        case 'C': return n('settle unknown; run the compensation as a new decided effect; resolve compensated', 'compensation only', 'resolved:compensated', '1', 'resource=0', 'interrupted and rolled back; re-issue if still needed');
        case 'Cp': return applied
          ? n('probe -> applied: settle with the probe evidence', 'probe only', 'settled:ok(probe)', '1', 'resource=1', 'the result (from the probe)')
          : n('probe -> not applied: dispatch attempt 2', 'probe, then attempt 2', 'settled:ok', '2', 'resource=1', 'the result');
        case 'X': return n('settle unknown; onUnknown=surface (default); never re-dispatched', 'none', 'settled:unknown', '1', applied ? 'sent=1' : 'sent=0', 'interrupted after dispatch; may or may not have run; verify before repeating');
        case 'Xp': return applied
          ? n('probe -> applied: settle with the probe evidence', 'probe only', 'settled:ok(probe)', '1', 'sent=1', 'the result (from the probe)')
          : n('probe -> not applied: dispatch attempt 2 (still at most one application)', 'probe, then attempt 2', 'settled:ok', '2', 'sent=1', 'the result');
      }
      break;
    }
    case 'B3h': if (v === 'P' || v === 'Ip') return n('n/a: a pure computation or a sandboxed file edit has no remote handle', 'none', 'n/a', '-', once[v], '-');
      return n('poll by the recorded handle; never re-call while the target knows the handle; a handle the target no longer knows falls back to the B3 row of the class', 'none (poll only)', 'settled:<target terminal state>', '1', once[v], 'the result');
    case 'B5': return n('none: the settle is durable; the next model request includes the result', 'none', 'settled:ok', '1', once[v], 'the result');
    case 'B6': switch (v) {
      case 'P': case 'O': case 'In': case 'Ik': case 'Ip':
        return n('the recovery attempt 2 was cut off: re-execute as attempt 3 (same key or precondition)', 'yes', v === 'Ip' ? 'settled:ok(alreadyApplied)' : 'settled:ok', '3', once[v], 'the result');
      case 'C': return n('the compensation was cut off: re-execute it (compensations are idempotent); resolve compensated', 'compensation (attempt 2)', 'resolved:compensated', '1', 'resource=0', 'interrupted and rolled back; re-issue if still needed');
      case 'Cp': return n('the probe was cut off: re-execute the probe; applied -> settle with the probe evidence', 'probe (attempt 2)', 'settled:ok(probe)', '1', 'resource=1', 'the result (from the probe)');
      case 'X': return n('n/a: surface takes no recovery action (with onUnknown=ask the pending ask persists, as B1a)', 'none', 'n/a', '-', 'sent<=1', '-');
      case 'Xp': return n('the probe was cut off: re-execute the probe; applied -> settle with the probe evidence', 'probe (attempt 2)', 'settled:ok(probe)', '1', 'sent=1', 'the result (from the probe)');
    } break;
    case 'B7': switch (v) {
      case 'P': case 'O': case 'In': case 'Ik': case 'Ip':
        return n('attempts 1-3 all cut off: no further attempt; settle tool_error{resource_limit, detail: crash_loop}', 'no (cap reached)', 'settled:tool_error(crash_loop)', '3', v === 'O' ? 'reads>=1' : once[v], 'the tool crashed the process repeatedly and was not retried');
      case 'C': return n('compensation attempts 1-3 all cut off: resolve unresolved; onUnknown=surface', 'no (cap reached)', 'resolved:unresolved', '1', 'resource=0', 'interrupted; rollback could not be confirmed; verify');
      case 'Cp': return n('probe attempts 1-3 all cut off: probe indeterminate -> compensate as C; resolve compensated', 'compensation', 'resolved:compensated', '1', 'resource=0', 'interrupted and rolled back; re-issue if still needed');
      case 'X': return n('n/a: no recovery action is attempted', 'none', 'n/a', '-', 'sent<=1', '-');
      case 'Xp': return n('probe attempts 1-3 all cut off: probe indeterminate -> settle unknown; onUnknown=surface', 'no (cap reached)', 'settled:unknown', '1', 'sent=1', 'interrupted after dispatch; may or may not have run; verify before repeating');
    } break;
    case 'B8': switch (v) {
      case 'P': case 'O': return n('n/a: pure and observe never settle unknown (a live cooperative stop is a plain timeout, K3 §4.7 rule 3)', 'none', 'n/a', '-', once[v], '-');
      case 'In': case 'Ik': case 'Ip':
        return n('re-execute as attempt n+1 with the same key or precondition; resolve applied with the result', 'yes (same key or precondition)', 'resolved:applied', '2', once[v], 'the result');
      case 'C': return n('start (or resume) the compensation; resolve compensated', 'compensation only', 'resolved:compensated', '1', 'resource=0', 'interrupted and rolled back; re-issue if still needed');
      case 'Cp': return n('probe; resolve applied or not_applied (no re-dispatch after a settled unknown)', 'probe only', 'resolved:applied', '1', 'resource=1', 'the result (from the probe)');
      case 'X': return n('nothing to re-run; the model sees the unknown at its next step (surface); an ask stays pending', 'none', 'settled:unknown', '1', 'sent=1', 'interrupted after dispatch; may or may not have run; verify before repeating');
      case 'Xp': return n('probe; resolve applied or not_applied (no re-dispatch after a settled unknown)', 'probe only', 'resolved:applied', '1', 'sent=1', 'the result (from the probe)');
    } break;
  }
  throw new Error(`no cell ${b} ${v}`);
}

const q = (s) => (/[",]/.test(s) ? `"${String(s).replaceAll('"', '""')}"` : String(s));
const rows = [['boundary', 'boundary_name', 'ledger_evidence', 'variant', 'class', 'idempotency', 'probe', 'compensation', 'recovery_action', 'external_rerun', 'final_state', 'attempts', 'world_expectation', 'model_sees'].join(',')];
for (const [b, name, ev] of boundaries) for (const [v, d] of Object.entries(variants)) {
  const c = cell(b, v);
  rows.push([b, name, ev, v, d.cls, d.idem, d.probe, d.comp, c.action, c.rerun, c.final, c.attempts, c.world, c.model].map(q).join(','));
}
writeFileSync(process.argv[2], rows.join('\n') + '\n');
console.log(`${rows.length - 1} cells`);
