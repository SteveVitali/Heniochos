// S4 spike (THROWAWAY) — orchestrator. node: built-ins only; macOS only (/usr/bin/sandbox-exec).
// Question: can a minimal egress broker that runs outside the orchestrator's event loop inject a
// credential the sandboxed workload never holds, enforce an allowlist with method/path rules and a
// pre-call gate, and record every decision, and what does it add per request?
// No network beyond 127.0.0.1, no provider calls, no real credentials: the only "secret" is a random
// throwaway value generated at run time, written to a 0600 file outside the sandbox's read set,
// never printed, never passed in argv or env, and overwritten and deleted at the end.
import { spawn, fork, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, realpathSync, unlinkSync, appendFileSync, openSync, writeSync, closeSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { startProxy } from './inputs/proxy.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const REPS = Number(opt('--reps', 30)); const WARM = Number(opt('--warmup', 5)); const GAP = Number(opt('--gap-ms', 25));
if (process.platform !== 'darwin') { console.error('macOS only'); process.exit(2); }

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const OUT = join(HERE, 'out', stamp); const WS = join(OUT, 'ws'); const KS = join(OUT, 'keystore');
for (const d of [OUT, WS, KS, join(WS, 'tmp')]) mkdirSync(d, { recursive: true, mode: 0o700 });
const out = realpathSync(OUT); const ws = realpathSync(WS); const ks = realpathSync(KS);
const SECRET_FILE = join(ks, 'model-key');
const SECRET = 's4-throwaway-' + randomBytes(24).toString('hex'); // throwaway; never printed
writeFileSync(SECRET_FILE, SECRET + '\n', { mode: 0o600 });
const DECISIONS = join(out, 'decisions.jsonl');
const log = (o) => appendFileSync(DECISIONS, JSON.stringify(o) + '\n');
const captured = []; // everything the workloads printed (scanned for the secret at the end)
const results = { host: {}, probes: {}, latency: {}, notes: [] };

// ---------- mock upstream (unsandboxed; reads the expected key from the keystore file itself) ----------
const upstream = spawn(process.execPath, [join(HERE, 'inputs/upstream.mjs'), SECRET_FILE], { env: { PATH: '/usr/bin:/bin' }, stdio: ['ignore', 'pipe', 'inherit'] });
const UP = await new Promise((r) => upstream.stdout.once('data', (d) => r(JSON.parse(String(d).split('\n')[0]).port)));

// ---------- policy (compiled-egress-policy stand-in) ----------
const tok = () => randomBytes(16).toString('hex');
const T_U = tok(); const T_S = tok();
const PH_U = 'heniochos-ph-' + randomBytes(16).toString('hex');
const PH_S = 'heniochos-ph-' + randomBytes(16).toString('hex');
const routeModel = { verdict: 'permit', upstream: { host: '127.0.0.1', port: UP }, methods: ['POST'], paths: ['/v1/messages', '/v1/reflect'], credential: { secret: 'model-key', slot: 'x-api-key' }, meter: true };
const routeDocs = { verdict: 'ask', upstream: { host: '127.0.0.1', port: UP }, methods: ['GET'], paths: ['/v1/docs'], meter: false };
const policyV = (version, docsVerdict) => ({ version, destinations: [], routes: { model: routeModel, docs: { ...routeDocs, verdict: docsVerdict }, plain: { ...routeDocs, verdict: 'permit' } },
  placements: { [T_U]: { placement: 'exec:unsandboxed-control', origin: 'effect:1', placeholders: { 'model-key': PH_U } },
                [T_S]: { placement: 'exec:sandboxed', origin: 'effect:2', placeholders: { 'model-key': PH_S } } } });

// ---------- decision point and budget stand-ins (the orchestrator side) ----------
const state = { budgetCalls: 1e9, leaseChunk: 50, approvals: new Map(), nextApproval: 1 };
function handleRpc(type, msg) {
  if (type === 'reserve') { const granted = state.budgetCalls > 0; if (granted) state.budgetCalls--; return { granted, reason: granted ? undefined : 'budget_exhausted' }; }
  if (type === 'lease') { const g = Math.max(0, Math.min(state.budgetCalls, state.leaseChunk)); state.budgetCalls -= g; log({ kind: 'budget.lease.granted', calls: g }); return { calls: g }; }
  if (type === 'decide') {
    if (msg.compiled === 'ask') {
      const id = 'apr-' + state.nextApproval++; state.approvals.set(id, { route: msg.route, origin: msg.origin });
      log({ kind: 'authority.decision.recorded', requirement: 'net.connect', rule: msg.route, origin: msg.origin, verdict: 'ask', basis: 'grant' });
      log({ kind: 'authority.approval.requested', approvalId: id, approvalClass: 'routine', rule: msg.route });
      return { verdict: 'ask', approvalId: id };
    }
    log({ kind: 'authority.decision.recorded', requirement: 'net.connect', rule: null, origin: msg.origin, verdict: 'deny', basis: 'default-deny' });
    return { verdict: 'deny', basis: 'default_deny' };
  }
  return {};
}
function forkProxy(gateMode, policy) {
  const p = fork(join(HERE, 'inputs/proxy.mjs'), [], { env: { PATH: '/usr/bin:/bin' }, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
  let ackWaiter = null;
  return new Promise((resolve) => {
    p.on('message', (m) => {
      if (m.type === 'record') return log(m.evt);
      if (m.type === 'policy-ack') { const w = ackWaiter; ackWaiter = null; return w?.(m); }
      if (m.type === 'ready') return resolve({ kind: 'child', proc: p, port: m.port, setPolicy: (pol) => new Promise((r) => { ackWaiter = r; p.send({ type: 'policy', policy: pol }); }), close: async () => { p.kill('SIGTERM'); } });
      if (m.id) p.send({ re: m.id, ...handleRpc(m.type, m) });
    });
    p.send({ type: 'init', secretPath: SECRET_FILE, policy, gateMode });
  });
}
async function inProcessProxy(gateMode, policy) {
  const px = await startProxy({ secretPath: SECRET_FILE, policy, gateMode, record: log, rpc: async (type, payload) => handleRpc(type, payload) });
  return { kind: 'in-process', port: px.port, setPolicy: async (pol) => px.setPolicy(pol), close: px.close };
}

// ---------- the sandbox profile (deny default; reads open except the keystore; writes only ws; network only the proxy port) ----------
function profileFor(port) {
  const text = [
    '; S4 spike, generated profile (throwaway)', '(version 1)', '(deny default)', '(import "system.sb")',
    '(allow process-exec)', '(allow process-fork)', '(allow file-read*)',
    `(deny file-read* (subpath "${ks}"))`,
    `(allow file-write* (subpath "${ws}") (literal "/dev/null"))`,
    `(allow network-outbound (remote ip "localhost:${port}"))`, ''].join('\n');
  const f = join(out, `profile-${port}.sb`); writeFileSync(f, text); return f;
}
function runChild({ sandboxed, proxy, token, ph, args }) {
  const env = { PATH: '/usr/bin:/bin', HOME: ws, TMPDIR: join(ws, 'tmp'), PROXY_PORT: String(proxy.port), ROUTE_TOKEN: token, MODEL_API_KEY: ph, UPSTREAM_PORT: String(UP), KEYSTORE_FILE: SECRET_FILE };
  const cmd = sandboxed ? '/usr/bin/sandbox-exec' : process.execPath;
  const a = sandboxed ? ['-f', profileFor(proxy.port), process.execPath, join(HERE, 'inputs/child.mjs'), ...args] : [join(HERE, 'inputs/child.mjs'), ...args];
  return new Promise((resolve) => {
    const c = spawn(cmd, a, { env, stdio: ['ignore', 'pipe', 'pipe'], cwd: ws });
    let so = ''; let se = '';
    c.stdout.on('data', (d) => { so += d; }); c.stderr.on('data', (d) => { se += d; });
    c.on('close', (code) => { captured.push(so, se); let parsed = null; try { parsed = JSON.parse(so.trim().split('\n').pop()); } catch {} resolve({ code, result: parsed, stderr: se.slice(0, 400) }); });
  });
}
function blockHost(ms, every) { // blocks the orchestrator's event loop for `ms` out of every `every` ms, from t = 0
  const ia = new Int32Array(new SharedArrayBuffer(4)); let on = true; let h;
  const tick = () => { if (!on) return; Atomics.wait(ia, 0, 0, ms); h = setTimeout(tick, every - ms); };
  h = setTimeout(tick, 0);
  return () => { on = false; clearTimeout(h); };
}
const stats = (xs) => {
  const s = [...xs].sort((a, b) => a - b); const n = s.length; const q = (p) => s[Math.min(n - 1, Math.floor(p * (n - 1)))];
  const mean = s.reduce((a, b) => a + b, 0) / n; const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  return { n, mean: +mean.toFixed(3), median: +q(0.5).toFixed(3), sd: +sd.toFixed(3), min: s[0], max: s[n - 1], p25: q(0.25), p75: q(0.75), p95: q(0.95), ci95mean: [+(mean - 1.96 * sd / Math.sqrt(n)).toFixed(3), +(mean + 1.96 * sd / Math.sqrt(n)).toFixed(3)] };
};

results.host = { node: process.version, platform: `${process.platform} ${process.arch}`, sw_vers: spawnSync('/usr/bin/sw_vers', { encoding: 'utf8' }).stdout.trim().split('\n').map((l) => l.trim()).join('; '), cpu: spawnSync('/usr/sbin/sysctl', ['-n', 'machdep.cpu.brand_string'], { encoding: 'utf8' }).stdout.trim(), startedAt: new Date().toISOString(), reps: REPS, warmups: WARM, gapMs: GAP };

// ---------- 1. security probes (child-process proxy, lease gate) ----------
const pxA = await forkProxy('lease', policyV(1, 'ask'));
log({ kind: 'egress.policy.loaded', version: 1, proxy: 'child-process' });
results.probes.control = await runChild({ sandboxed: false, proxy: pxA, token: T_U, ph: PH_U, args: ['probes'] });
results.probes.sandboxed = await runChild({ sandboxed: true, proxy: pxA, token: T_S, ph: PH_S, args: ['probes'] });
// approve the pending ask, mint a run-scoped grant, recompile and push policy v2, then retry
const apr = results.probes.sandboxed.result?.askFirst?.approval;
if (apr && state.approvals.has(apr)) {
  log({ kind: 'authority.approval.resolved', approvalId: apr, answer: 'approve', scope: 'run', decider: { kind: 'human' } });
  log({ kind: 'authority.grant.issued', origin: 'approval', rule: 'docs', version: 2 });
  await pxA.setPolicy(policyV(2, 'permit'));
  log({ kind: 'egress.policy.loaded', version: 2, proxy: 'child-process' });
  results.probes.askRetry = await runChild({ sandboxed: true, proxy: pxA, token: T_S, ph: PH_S, args: ['oneNoKey', 'GET', 'docs', '/v1/docs'] });
}
// upstream view: how many requests it served and with which key outcome
results.probes.upstreamStats = await new Promise((r) => { const h = spawnSync(process.execPath, ['-e', `require('http').get('http://127.0.0.1:${UP}/__stats',res=>{let b='';res.on('data',d=>b+=d);res.on('end',()=>process.stdout.write(b))})`], { encoding: 'utf8' }); r(JSON.parse(h.stdout)); });

// ---------- 2. keychain reachability from inside the profile (throwaway keychain file; login keychain untouched) ----------
{
  const kc = join(out, 's4-probe.keychain-db'); const kcPw = randomBytes(12).toString('hex'); const item = randomBytes(16).toString('hex');
  const before = spawnSync('/usr/bin/security', ['list-keychains', '-d', 'user'], { encoding: 'utf8' }).stdout;
  const sec = (input) => spawnSync('/usr/bin/security', ['-i'], { input, encoding: 'utf8' }); // values via stdin, never argv
  sec(`create-keychain -p ${kcPw} ${kc}\nadd-generic-password -a s4 -s heniochos-s4-probe -w ${item} ${kc}\n`);
  const outside = spawnSync('/usr/bin/security', ['find-generic-password', '-a', 's4', '-s', 'heniochos-s4-probe', '-w', kc], { encoding: 'utf8' });
  const prof = profileFor(pxA.port);
  const inside = spawnSync('/usr/bin/sandbox-exec', ['-f', prof, '/usr/bin/security', 'find-generic-password', '-a', 's4', '-s', 'heniochos-s4-probe', '-w', kc], { encoding: 'utf8' });
  spawnSync('/usr/bin/security', ['delete-keychain', kc]);
  const after = spawnSync('/usr/bin/security', ['list-keychains', '-d', 'user'], { encoding: 'utf8' }).stdout;
  results.probes.keychain = { outsideReadMatches: outside.stdout.trim() === item, outsideExit: outside.status, insideReadMatches: inside.stdout.trim() === item, insideExit: inside.status, insideStderr: (inside.stderr || '').trim().split('\n').pop(), searchListUnchanged: before === after };
}

// ---------- 3. pre-call gate: a budget of 3 calls, then a provider-shaped refusal ----------
{
  state.budgetCalls = 3;
  const pxG = await forkProxy('lease', policyV(1, 'ask'));
  results.probes.gate = await runChild({ sandboxed: true, proxy: pxG, token: T_S, ph: PH_S, args: ['calls', '4'] });
  await pxG.close(); state.budgetCalls = 1e9;
}

// ---------- 4. latency conditions ----------
async function cond(name, { proxyKind, gate, sandboxed, target = 'route', block = false }) {
  const px = proxyKind === 'in-process' ? await inProcessProxy(gate, policyV(1, 'ask')) : await forkProxy(gate, policyV(1, 'ask'));
  const unblock = block ? blockHost(200, 250) : () => {};
  const r = await runChild({ sandboxed, proxy: px, token: sandboxed ? T_S : T_U, ph: sandboxed ? PH_S : PH_U, args: ['latency', target, String(REPS), String(WARM), String(GAP)] });
  unblock(); await px.close();
  results.latency[name] = { config: { proxyKind, gate, sandboxed, target, hostBlocked: block ? '200 ms of every 250 ms' : 'no' }, failures: r.result?.failures, warmupsDiscarded: r.result?.warmupsDiscarded, stats: r.result ? stats(r.result.samples) : null, samples: r.result?.samples, stderr: r.stderr };
}
await cond('L1-direct-unsandboxed', { proxyKind: 'child', gate: 'lease', sandboxed: false, target: 'direct' });
await cond('L2-route-lease-unsandboxed', { proxyKind: 'child', gate: 'lease', sandboxed: false });
await cond('L3-route-lease-sandboxed', { proxyKind: 'child', gate: 'lease', sandboxed: true });
await cond('L4-route-percall-sandboxed', { proxyKind: 'child', gate: 'percall', sandboxed: true });
await cond('L5-route-lease-sandboxed-hostblocked', { proxyKind: 'child', gate: 'lease', sandboxed: true, block: true });
await cond('L6-route-percall-sandboxed-hostblocked', { proxyKind: 'child', gate: 'percall', sandboxed: true, block: true });
await cond('L7-inprocess-lease-sandboxed', { proxyKind: 'in-process', gate: 'lease', sandboxed: true });
await cond('L8-inprocess-lease-sandboxed-hostblocked', { proxyKind: 'in-process', gate: 'lease', sandboxed: true, block: true });

// ---------- 5. fail closed when the broker dies ----------
await pxA.close(); await new Promise((r) => setTimeout(r, 300));
results.probes.brokerDead = await runChild({ sandboxed: true, proxy: pxA, token: T_S, ph: PH_S, args: ['failclosed'] });

// ---------- 6. secret scan over everything written or printed, then cleanup ----------
upstream.kill('SIGTERM');
const files = []; const walk = (d) => { for (const e of readdirSync(d)) { const p = join(d, e); statSync(p).isDirectory() ? walk(p) : files.push(p); } }; walk(out);
const scanned = files.filter((f) => f !== SECRET_FILE);
let fileHits = 0; for (const f of scanned) if (readFileSync(f).includes(SECRET)) fileHits++;
const capturedHits = captured.filter((s) => s.includes(SECRET)).length;
const decisionText = readFileSync(DECISIONS, 'utf8');
results.secretScan = { filesScanned: scanned.length, fileHits, workloadOutputsScanned: captured.length, capturedHits,
  placeholdersInDecisionRecords: [PH_U, PH_S].filter((p) => decisionText.includes(p)).length, routeTokensInDecisionRecords: [T_U, T_S].filter((t) => decisionText.includes(t)).length,
  decisionRecords: decisionText.trim().split('\n').length };
const fd = openSync(SECRET_FILE, 'r+'); writeSync(fd, Buffer.alloc(SECRET.length + 1)); closeSync(fd); unlinkSync(SECRET_FILE);
results.host.finishedAt = new Date().toISOString();
// sanitize: control-child results include no secret by construction; drop raw sample arrays from the console summary only
writeFileSync(join(out, 'results.json'), JSON.stringify(results, null, 2));
if (JSON.stringify(results).includes(SECRET)) { console.error('SECRET FOUND IN RESULTS — aborting summary'); process.exit(3); }
const summary = { out, secretScan: results.secretScan, keychain: results.probes.keychain, gate: results.probes.gate.result, askRetry: results.probes.askRetry?.result, brokerDead: results.probes.brokerDead.result,
  latency: Object.fromEntries(Object.entries(results.latency).map(([k, v]) => [k, { failures: v.failures, ...v.stats, samples: undefined }])) };
console.log(JSON.stringify(summary, null, 1));
process.exit(0);
