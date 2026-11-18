// S5r1-only read-only document check. No writes, network, child processes,
// environment reads, .env reads, secret access, model/runtime defense execution,
// or register mutation. stdout only. Run from any directory with Node builtins.
// --check-current additionally requires the eight current last rows to equal
// the preserved pre-return snapshot; omit after coordinator register changes.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { parseCSV, lastById, mentions } from '../../planning/tools/coordinator/csv.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const base = 'docs/design/S5r1_artifacts/';
const read = p => readFileSync(resolve(root, p), 'utf8');
const hash = p => createHash('sha256').update(readFileSync(resolve(root, p))).digest('hex');
let assertions = 0;
const assert = (ok, message) => { assertions++; if (!ok) throw new Error(message); };
const csv = p => {
  const [h, ...data] = parseCSV(read(p));
  for (const r of data) assert(r.length === h.length, `CSV width: ${p}`);
  return { h, rows: data.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))) };
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const prior = csv(base + 'prior-findings.csv');
const original = csv('docs/design/S5_artifacts/findings.csv');
const corrected = csv(base + 'corrected-findings.csv');
const live = csv('docs/planning/registers/findings.csv');
for (const data of [original, corrected, live]) assert(same(data.h, prior.h), 'Header differs from register');
const P = lastById(prior.rows, 'finding_id');
const O = lastById(original.rows, 'finding_id');
const C = lastById(corrected.rows, 'finding_id');
const inherited = [...P.keys()];
const statuses = {
  'FND-S3-010': 'open', 'FND-S3-011': 'open', 'FND-S3-012': 'defer',
  'FND-S6-004': 'open', 'FND-W1-008': 'open', 'FND-I1-008': 'open'
};
const expected = {
  'FND-S3-010': ['X3', 'X4'], 'FND-S3-011': ['X1', 'X3', 'X4'],
  'FND-S3-012': ['X3', 'X4'], 'FND-S3-016': ['X2', 'X3', 'X4'],
  'FND-S6-004': ['K5', 'X1', 'X3', 'X4'], 'FND-W1-008': ['X3', 'X4'],
  'FND-S2-002': ['X1', 'X3', 'X4'], 'FND-I1-008': ['X1', 'X3', 'X4'],
  'FND-S5-001': ['O1', 'X1', 'X3', 'X4'], 'FND-S5-002': ['O1', 'X3'],
  'FND-S5-003': ['O1', 'X3', 'X4'], 'FND-S5-004': ['X1', 'X3', 'X4'],
  'FND-S5-005': ['X3', 'X4'], 'FND-S5-006': ['O1', 'X1', 'X3', 'X4'],
  'FND-S5-007': ['X1', 'X3', 'X4']
};
assert(P.size === 8 && prior.rows.length === 8, 'Expected eight distinct inherited rows');
assert(O.size === 15 && original.rows.length === 15, 'Expected fifteen original proposals');
assert(C.size === 6 && corrected.rows.length === 6, 'Expected exactly six correction copies');
assert(same([...C.keys()].sort(), Object.keys(statuses).sort()), 'Wrong correction identities');
const findingsBlock = [...read('docs/design/S5_injection_ifc.md').matchAll(/```csv\n([\s\S]*?)```/g)]
  .map(m => parseCSV(m[1])).find(b => b[0][0] === 'finding_id');
assert(same(findingsBlock, parseCSV(read('docs/design/S5_artifacts/findings.csv'))), 'Original note/mirror differ');
const preservation = [];
for (const id of inherited) {
  const p = P.get(id), o = O.get(id), c = C.get(id);
  for (const k of ['finding_id', 'unit_id', 'severity', 'claim_or_contract']) {
    assert(p[k] === o[k], `${id} original changed ${k}`);
    if (c) assert(c[k] === p[k], `${id} correction changed ${k}`);
  }
  for (const k of ['rationale', 'landing', 'evidence']) {
    assert(o[k].startsWith(p[k]), `${id} original lost prior ${k}`);
    if (c) assert(c[k].startsWith(o[k]) && c[k].length > o[k].length, `${id} correction shortened ${k}`);
  }
  if (c) {
    assert(p.disposition === statuses[id], `${id} prior status changed`);
    assert(o.disposition === 'adapt', `${id} original status not adapt`);
    assert(c.disposition === statuses[id], `${id} correction status wrong`);
  } else assert(o.disposition === 'defer', `${id} retained original must defer`);
  preservation.push({ id, prior: p.disposition, original: o.disposition, final: (c ?? o).disposition,
    identity_claim_exact: true, all_prior_history_prefixes: true, all_submitted_history_prefixes: true });
}
if (process.argv.includes('--check-current')) {
  const current = lastById(live.rows, 'finding_id');
  for (const id of inherited) assert(same(current.get(id), P.get(id)), `${id} current differs from pre-return snapshot`);
  for (const id of O.keys()) if (!P.has(id)) assert(!current.has(id), `${id} original already merged`);
}
const frozen = JSON.parse(read(base + 'frozen-s5-sha256.json'));
for (const [path, digest] of Object.entries(frozen)) {
  assert(path === 'docs/design/S5_injection_ifc.md' || path.startsWith('docs/design/S5_artifacts/'), 'Frozen path outside S5');
  assert(hash(path) === digest, `Frozen file changed: ${path}`);
}
assert(frozen['docs/design/S5_injection_ifc.md'] === '9ad12288cac1f114ff41f692baa45ca71f41ffed72db8dd8545f8ce0fbed3c27', 'Wrong primary baseline');
const review = read('docs/planning/reviews/2026-10-27_S5_acceptance_routing_failure.md');
assert(review.includes('8 PASS, 0 PARTIAL, 1 FAIL') && review.includes('Group 9 failed'), 'Review history mismatch');
const obs = csv('docs/design/S5_artifacts/observation-obligations.csv').rows;
assert(obs.length === 3 && obs.every(r => r.status === 'open'), 'Original observation gate changed');

// Execute the actual routing helper with in-memory register loads. Removing its
// sole import provides the exact same pure helpers and a bounded inert console.
// The VM receives no fs, network, require, env, or write API.
const helper = read('docs/planning/tools/coordinator/rows.mjs');
const helperBody = helper.replace(/^import .* from "\.\/csv\.mjs";\n/m, '');
assert(helperBody !== helper && !/^import /m.test(helperBody), 'Unexpected routing helper imports');
const selectActual = (rows, unit) => {
  const lines = [];
  runInNewContext(helperBody, {
    load: name => { assert(['findings.csv', 'observation-obligations.csv'].includes(name), 'Unexpected helper file'); return { rows: name === 'findings.csv' ? rows : [] }; },
    reg: name => name, lastById, mentions,
    console: { log: line => lines.push(line), error: () => { throw new Error('Helper error'); } },
    process: { argv: ['node', 'rows.mjs', unit], exit: () => { throw new Error('Unexpected exit'); } }
  }, { timeout: 1000 });
  return lines.filter(l => l.startsWith('- FND-')).map(l => l.split(' ')[1]).sort();
};
const unitState = JSON.parse(read(base + 'unit-status-at-read.json'));
const allUnits = Object.keys(unitState.statuses).filter(id => /^[A-Z][0-9]+[a-z0-9]*$/.test(id));
const stages = {
  current: prior.rows,
  original: [...prior.rows, ...original.rows],
  repaired: [...prior.rows, ...original.rows, ...corrected.rows]
};
const selected = {};
for (const [name, rows] of Object.entries(stages)) {
  selected[name] = {};
  for (const unit of allUnits) {
    const actual = selectActual(rows, unit);
    const equivalent = [...lastById(rows, 'finding_id').values()]
      .filter(r => /^(open|defer)/i.test(r.disposition) && mentions(unit).test(r.landing))
      .map(r => r.finding_id).sort();
    assert(same(actual, equivalent), `${name}/${unit} diverges from actual helper`);
    if (actual.length) selected[name][unit] = actual;
  }
}
const downstream = allUnits.filter(u => unitState.statuses[u] !== 'done' && !['S5', 'S5r1'].includes(u));
const final = lastById(stages.repaired, 'finding_id');
for (const [id, units] of Object.entries(expected)) {
  const actual = downstream.filter(u => mentions(u).test(final.get(id).landing)).sort();
  assert(same(actual, units), `${id} unexpected unresolved downstream landing`);
  for (const unit of units) assert(selected.repaired[unit]?.includes(id), `${id} missing for ${unit}`);
}
for (const id of Object.keys(statuses)) {
  for (const unit of allUnits) assert(!selected.original[unit]?.includes(id), `${id} adapt unexpectedly routes`);
}
for (const id of ['FND-S3-016', 'FND-S2-002']) {
  assert(same(final.get(id), O.get(id)), `${id} original defer proposal changed`);
  for (const u of expected[id]) assert(selected.original[u]?.includes(id), `${id} original defer hidden`);
}
const sharedPaths = ['docs/planning/registers/findings.csv', 'docs/planning/registers/observation-obligations.csv',
  'docs/planning/tools/coordinator/rows.mjs', 'docs/planning/tools/coordinator/csv.mjs'];
console.log(JSON.stringify({ result: 'PASS', assertions, check_current: process.argv.includes('--check-current'),
  guarantee: 'Read-only; no secret/env access; no real register mutation; no defense/statistical experiment',
  original_review: '8 PASS / 0 PARTIAL / 1 FAIL; group9 only',
  frozen_file_count: Object.keys(frozen).length,
  input_sha256: Object.fromEntries(sharedPaths.map(p => [p, hash(p)])),
  preservation, expected_unresolved_downstream: expected,
  downstream_selection: Object.fromEntries(Object.entries(selected).map(([s, data]) => [s, Object.fromEntries(Object.entries(data).filter(([u]) => downstream.includes(u)))])),
  all_unit_selection: selected
}, null, 2));
