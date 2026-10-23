// R3 spike entry point. Usage: node run.mjs --leg matrix|fence|cost|gemini|all [--reps 5] [--only B4] [--variant Ik]
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { cpus, totalmem, release, hostname } from 'node:os';
import { parseCsv, runCell } from './lib/matrix.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const leg = arg('leg', 'all');
const reps = Number(arg('reps', '5'));
const here = new URL('.', import.meta.url).pathname;
const outDir = join(here, 'out');
mkdirSync(outDir, { recursive: true });
const stamp = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const env = { node: process.version, sqlite: process.versions.sqlite, os: release(), cpus: cpus().length, cpu: cpus()[0]?.model, memGiB: +(totalmem() / 2 ** 30).toFixed(1), host: hostname().slice(0, 8) };

async function matrix() {
  const csvPath = arg('matrix', join(here, '../../docs/design/R3_artifacts/crash-matrix.csv'));
  const csv = readFileSync(csvPath, 'utf8');
  const digest = createHash('sha256').update(csv).digest('hex');
  const rows = parseCsv(csv).filter((r) => r.final_state !== 'n/a' && (!arg('only') || r.boundary === arg('only')) && (!arg('variant') || r.variant === arg('variant')));
  const file = join(outDir, `matrix-${stamp()}.jsonl`);
  writeFileSync(file, JSON.stringify({ leg: 'matrix', started: stamp(), env, csv: csvPath, csvSha256: digest, cells: rows.length, reps }) + '\n');
  let pass = 0, fail = 0;
  for (const row of rows) for (let rep = 1; rep <= reps; rep++) {
    const r = runCell(row, rep);
    appendFileSync(file, JSON.stringify(r) + '\n');
    if (r.pass) pass++; else { fail++; console.log('FAIL', JSON.stringify(r).slice(0, 1500)); }
  }
  appendFileSync(file, JSON.stringify({ leg: 'matrix', finished: stamp(), pass, fail }) + '\n');
  console.log(`matrix: ${rows.length} cells x ${reps} reps: pass ${pass}, fail ${fail} -> ${file}`);
}

// Oracle strength: each mutant breaks one rule; a mutant is killed when at least one cell fails.
async function mutants() {
  const csvPath = arg('matrix', join(here, '../../docs/design/R3_artifacts/crash-matrix.csv'));
  const rows = parseCsv(readFileSync(csvPath, 'utf8')).filter((r) => r.final_state !== 'n/a');
  const file = join(outDir, `mutants-${stamp()}.jsonl`);
  writeFileSync(file, JSON.stringify({ leg: 'mutants', started: stamp(), env, cells: rows.length }) + '\n');
  const list = ['M1_irreversible_reexecuted', 'M3_key_per_attempt', 'M4_visible_before_settle', 'M6_no_compensation', 'M7_no_marker', 'M8_cap_in_memory'];
  for (const m of list) {
    process.env.R3_MUTANT = m;
    const killedBy = [];
    for (const row of rows) { const r = runCell(row, 1); if (!r.pass) killedBy.push(`${r.boundary}/${r.variant}`); }
    appendFileSync(file, JSON.stringify({ mutant: m, killed: killedBy.length > 0, killingCells: killedBy.length, cells: killedBy }) + '\n');
    console.log(`mutant ${m}: ${killedBy.length ? 'KILLED by ' + killedBy.length + ' cells: ' + killedBy.join(' ') : 'SURVIVED'}`);
  }
  delete process.env.R3_MUTANT;
}

async function fence() {
  const { f1, f2, f3, f4 } = await import('./lib/fence.mjs');
  const file = join(outDir, `fence-${stamp()}.jsonl`);
  writeFileSync(file, JSON.stringify({ leg: 'fence', started: stamp(), env, reps }) + '\n');
  const tests = [
    ...['Ik', 'X', 'Cp'].map((v) => () => f1(v)),
    ...['Ik', 'X', 'Cp'].flatMap((v) => [() => f2(v, true), () => f2(v, false)]),
    () => f3(false), () => f3(true),
    ...['Ik', 'X', 'Cp'].map((v) => () => f4(v)),
  ];
  for (const t of tests) for (let rep = 1; rep <= reps; rep++) {
    const r = await t();
    r.rep = rep;
    appendFileSync(file, JSON.stringify(r) + '\n');
    console.log(`${r.test} ${r.variant ?? ''} rep ${rep}: ${r.pass ? 'pass' : 'FAIL'} ${JSON.stringify({ state: r.state, apps: r.applications, world: { k: r.world.keyed, s: r.world.sent, res: r.world.resource }, a: r.aExit ?? r.aSignal, take: r.bTakeover ?? r.outcomes, ms: r.bTakeoverMs })}`);
  }
}

async function cost() {
  const { arm } = await import('./lib/cost.mjs');
  const file = join(outDir, `cost-${stamp()}.jsonl`);
  writeFileSync(file, JSON.stringify({ leg: 'cost', started: stamp(), env, reps, warmup: 1, effectsPerRep: 200 }) + '\n');
  for (const folded of [true, false]) {
    const w = arm(folded); appendFileSync(file, JSON.stringify({ warmup: true, ...w }) + '\n');
    for (let rep = 1; rep <= reps; rep++) { const r = arm(folded); r.rep = rep; appendFileSync(file, JSON.stringify(r) + '\n'); console.log(`cost folded=${folded} rep ${rep}: pre-dispatch p50 ${r.preDispatchUs.p50.toFixed(0)} us p99 ${r.preDispatchUs.p99.toFixed(0)} us; per effect p50 ${r.perEffectUs.p50.toFixed(0)} us`); }
  }
}

async function gemini() {
  const { restoreProbe } = await import('./lib/gemini.mjs');
  const pkg = JSON.parse(readFileSync(join(here, 'node_modules/@google/gemini-cli-core/package.json'), 'utf8'));
  const lock = createHash('sha256').update(readFileSync(join(here, 'package-lock.json'))).digest('hex');
  const file = join(outDir, `gemini-${stamp()}.jsonl`);
  writeFileSync(file, JSON.stringify({ leg: 'gemini', started: stamp(), env, package: `${pkg.name}@${pkg.version}`, lockSha256: lock, reps }) + '\n');
  for (let rep = 1; rep <= reps; rep++) { const r = await restoreProbe(); r.rep = rep; appendFileSync(file, JSON.stringify(r) + '\n'); console.log(`gemini rep ${rep}: ${JSON.stringify(r)}`); }
}

const legs = { matrix, mutants, fence, cost, gemini };
for (const name of leg === 'all' ? ['matrix', 'mutants', 'fence', 'cost', 'gemini'] : [leg]) {
  if (!legs[name]) { console.log(`leg ${name}: not implemented`); continue; }
  await legs[name]();
}
