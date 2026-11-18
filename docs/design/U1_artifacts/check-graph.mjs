#!/usr/bin/env node
// U1 package-graph check (local-measurement over U1_artifacts/packages.csv and A3_artifacts/parts.csv).
// It is the design-time form of the CI check REQ-DX-104 asks for: the same rules run over the real
// workspace manifests once packages exist (L7 owns that job).
// Usage: node docs/design/U1_artifacts/check-graph.mjs [packages.csv] [parts.csv] [--examples adoption-index.csv]
import fs from 'node:fs';

const argv = process.argv.slice(2);
const exIdx = argv.indexOf('--examples');
const examplesPath = exIdx >= 0 ? argv.splice(exIdx, 2)[1] : null;
const pkgPath = argv[0] ?? 'docs/design/U1_artifacts/packages.csv';
const partsPath = argv[1] ?? 'docs/design/A3_artifacts/parts.csv';
const TIERS = ['C0', 'C1', 'C2', 'C3'];
const COMPOSITION = 'composition';

function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f.length || row.length) { row.push(f); rows.push(row); }
  const [h, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])));
}

const pkgs = parseCsv(fs.readFileSync(pkgPath, 'utf8'));
const parts = parseCsv(fs.readFileSync(partsPath, 'utf8'));
const byName = new Map(pkgs.map((p) => [p.package, p]));
const errors = [];
const t = (x) => TIERS.indexOf(x);

// edges: { from, to, tier }
const edges = [];
for (const p of pkgs) {
  if (t(p.tier) < 0) errors.push(`R0 ${p.package}: unknown tier ${p.tier}`);
  for (const raw of p.deps.split(';').map((s) => s.trim()).filter(Boolean)) {
    const [to, at] = raw.split('@');
    const tier = at ?? p.tier;
    if (!byName.has(to)) { errors.push(`R0 ${p.package}: unknown dependency ${to}`); continue; }
    if (t(tier) < t(p.tier)) errors.push(`R0 ${p.package}: edge ${to}@${tier} predates the package tier ${p.tier}`);
    edges.push({ from: p.package, to, tier });
  }
}

// R1 acyclic, per tier (edges active at or below the tier, packages at or below the tier)
const layersAt = {};
for (const tier of TIERS) {
  const active = pkgs.filter((p) => t(p.tier) <= t(tier)).map((p) => p.package);
  const set = new Set(active);
  const es = edges.filter((e) => set.has(e.from) && set.has(e.to) && t(e.tier) <= t(tier));
  const indeg = new Map(active.map((n) => [n, 0]));
  const out = new Map(active.map((n) => [n, []]));
  for (const e of es) { indeg.set(e.from, indeg.get(e.from) + 1); out.get(e.to).push(e.from); } // dependency first
  const queue = active.filter((n) => indeg.get(n) === 0);
  const layer = new Map(queue.map((n) => [n, 0]));
  const order = [];
  while (queue.length) {
    const n = queue.shift(); order.push(n);
    for (const m of out.get(n)) {
      layer.set(m, Math.max(layer.get(m) ?? 0, layer.get(n) + 1));
      indeg.set(m, indeg.get(m) - 1);
      if (indeg.get(m) === 0) queue.push(m);
    }
  }
  if (order.length !== active.length) {
    const stuck = active.filter((n) => !order.includes(n));
    errors.push(`R1 cycle at ${tier} among: ${stuck.join(', ')}`);
  }
  layersAt[tier] = { packages: active.length, edges: es.length, layer, depth: Math.max(...[...layer.values()]) };
}

// R2 contracts depends on no Heniochos package
const contracts = byName.get('contracts');
if (!contracts || contracts.deps.trim()) errors.push('R2 contracts must exist and have no Heniochos dependency');

// R3 no non-composition package depends on a composition
for (const e of edges) {
  const from = byName.get(e.from), to = byName.get(e.to);
  if (to.adoption_class === COMPOSITION && from.adoption_class !== COMPOSITION)
    errors.push(`R3 ${e.from} (a part) depends on composition ${e.to}`);
}

// R4 a satellite depends on its part's core package
for (const p of pkgs.filter((x) => x.kind === 'satellite')) {
  const core = pkgs.find((x) => x.part === p.part && x.kind === 'core');
  if (!core) { errors.push(`R4 ${p.package}: part ${p.part} has no core package`); continue; }
  if (!edges.some((e) => e.from === p.package && e.to === core.package)) errors.push(`R4 ${p.package} does not depend on ${core.package}`);
}

// R5 tier monotonicity: an edge introduced at tier T targets a package available at or below T
for (const e of edges) if (t(byName.get(e.to).tier) > t(e.tier)) errors.push(`R5 ${e.from} -> ${e.to}: target tier ${byName.get(e.to).tier} above edge tier ${e.tier}`);

// R6 third-party runtime dependencies: core part packages carry none, except the allowlist
const ALLOW = { contracts: 'typebox', documents: 'yaml' };
for (const p of pkgs.filter((x) => x.kind === 'core' && x.adoption_class !== COMPOSITION)) {
  const tp = p.third_party_runtime.trim();
  if (tp && tp !== ALLOW[p.package]) errors.push(`R6 ${p.package}: third-party runtime dependency in a core part package (${tp}); move it to a satellite`);
}

// R7 every non-foundation part package depends on contracts directly
for (const p of pkgs.filter((x) => x.package !== 'contracts' && x.adoption_class !== COMPOSITION)) {
  if (!edges.some((e) => e.from === p.package && e.to === 'contracts')) errors.push(`R7 ${p.package} does not depend on contracts`);
}

// R8 coverage of the A3 part map
const a3 = new Set(parts.map((p) => p.part_id));
const covered = new Set(pkgs.map((p) => p.part));
const missing = [...a3].filter((x) => !covered.has(x));
const added = [...covered].filter((x) => !a3.has(x));
if (missing.length) errors.push(`R8 A3 parts without a package: ${missing.join(', ')}`);

// R9 adoption examples: every non-composition part has one, and none imports a composition
let exampleLine = 'examples: not checked (no --examples file)';
if (examplesPath) {
  const ex = parseCsv(fs.readFileSync(examplesPath, 'utf8'));
  const partsNeeding = [...new Set(pkgs.filter((p) => p.adoption_class !== COMPOSITION).map((p) => p.part))];
  for (const part of partsNeeding) if (!ex.some((e) => e.part === part)) errors.push(`R9 part ${part} has no adoption example`);
  for (const e of ex) {
    const imports = e.packages.split(';').map((s) => s.trim()).filter(Boolean);
    for (const i of imports) {
      const p = byName.get(i);
      if (!p) errors.push(`R9 example for ${e.part} imports unknown package ${i}`);
      else if (p.adoption_class === COMPOSITION) errors.push(`R9 example for ${e.part} imports composition ${i}`);
    }
    if (!imports.some((i) => byName.get(i)?.part === e.part)) errors.push(`R9 example for ${e.part} imports no package of its own part`);
  }
  exampleLine = `examples: ${ex.length} rows covering ${new Set(ex.map((e) => e.part)).size} of ${partsNeeding.length} non-composition parts; compositions imported: ${ex.filter((e) => e.packages.split(';').some((i) => byName.get(i)?.adoption_class === COMPOSITION)).length}`;
}

// Report
console.log(exampleLine);
console.log(`packages: ${pkgs.length} (core ${pkgs.filter((p) => p.kind === 'core').length}, satellite ${pkgs.filter((p) => p.kind === 'satellite').length}); edges: ${edges.length}`);
console.log(`A3 parts: ${a3.size}; covered: ${[...a3].filter((x) => covered.has(x)).length}; parts added by U1: ${added.join(', ') || 'none'}`);
for (const tier of TIERS) {
  const L = layersAt[tier];
  const byLayer = {};
  for (const [n, l] of L.layer) (byLayer[l] ??= []).push(n);
  console.log(`${tier}: ${L.packages} packages, ${L.edges} edges, depth ${L.depth}`);
  for (const l of Object.keys(byLayer).sort((a, b) => a - b)) console.log(`  layer ${l}: ${byLayer[l].sort().join(' ')}`);
}
if (errors.length) { console.log(`FAIL (${errors.length})`); for (const e of errors) console.log('  ' + e); process.exit(1); }
console.log(`PASS: acyclic at every tier; rules R0-R8${examplesPath ? ' and R9' : ''} hold`);
