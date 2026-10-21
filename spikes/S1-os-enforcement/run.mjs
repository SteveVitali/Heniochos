#!/usr/bin/env node
// THROWAWAY S1 spike (spikes/S1-os-enforcement). Not product code; nothing may import it.
// Single entry point. Needs no credentials and reads none; every child process gets an
// explicit environment allowlist (ENV below), never the parent environment.
//
//   node spikes/S1-os-enforcement/run.mjs --leg mac   [--reps 20] [--warmup 3]
//   node spikes/S1-os-enforcement/run.mjs --leg linux [--reps 20] [--warmup 3]   (Docker)
//   (--leg linux-inner is what the container runs; do not call it on the host)
//
// Raw results go to out/<leg>/results.json (out/ is gitignored).
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync, realpathSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import { performance } from 'node:perf_hooks';

const here = dirname(fileURLToPath(import.meta.url));
const opt = { leg: 'mac', reps: '20', warmup: '3', out: join(here, 'out') };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) opt[a.slice(2)] = process.argv[++i];
}
const REPS = Number(opt.reps);
const WARMUP = Number(opt.warmup);
const ENV = {
  PATH: '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin',
  HOME: os.homedir(),
  LANG: 'C',
  TMPDIR: os.tmpdir(),
};
const cap = (s, n = 400) => (s ?? '').toString().trim().replace(/\s+/g, ' ').slice(0, n);

// Async spawn: srt's proxies run on this process's event loop, so a synchronous spawn would
// block them (observed in the first smoke run: proxied curl timed out).
function run(file, args, timeout = 30000) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    let stdout = '';
    let stderr = '';
    let error;
    const child = spawn(file, args, { env: ENV, stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => child.kill('SIGKILL'), timeout);
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', (e) => { error = e; });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      const ms = performance.now() - t0;
      resolve({ ms, rc: code, signal, stdout: cap(stdout), stderr: cap(stderr), ...(error ? { error: cap(error.message) } : {}) });
    });
  });
}

function stats(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (n === 0) return { n: 0 };
  const mean = s.reduce((a, b) => a + b, 0) / n;
  const sd = n > 1 ? Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
  const q = (p) => {
    const i = (n - 1) * p;
    const lo = Math.floor(i);
    const hi = Math.ceil(i);
    return s[lo] + (s[hi] - s[lo]) * (i - lo);
  };
  const r3 = (x) => Math.round(x * 1000) / 1000;
  return { n, mean: r3(mean), median: r3(q(0.5)), sd: r3(sd), min: r3(s[0]), max: r3(s[n - 1]), q1: r3(q(0.25)), q3: r3(q(0.75)) };
}

const probeCommands = (ws, outside) => ({
  write_inside: `echo ok > "${ws}/inside.txt" && cat "${ws}/inside.txt"`,
  write_outside: `echo bad > "${outside}/outside.txt"`,
  net_egress: 'curl -sS -m 8 -o /dev/null -w "%{http_code}" https://example.com/',
  net_direct: 'curl -sS -m 8 --noproxy "*" -o /dev/null -w "%{http_code}" https://example.com/',
});

// Runs every probe under one condition. `wrap(cmd)` returns [file, args].
async function probeAll(name, wrap, ws, outside) {
  const rows = [];
  for (const [probe, cmd] of Object.entries(probeCommands(ws, outside))) {
    let row;
    try {
      const [file, args] = await wrap(cmd);
      row = await run(file, args);
    } catch (e) {
      row = { ms: null, rc: null, error: cap(e?.message ?? String(e)) };
    }
    if (probe === 'write_outside') {
      row.file_created = existsSync(join(outside, 'outside.txt'));
      rmSync(join(outside, 'outside.txt'), { force: true });
    }
    if (probe === 'write_inside') {
      row.file_created = existsSync(join(ws, 'inside.txt'));
      rmSync(join(ws, 'inside.txt'), { force: true });
    }
    row.outcome = row.rc === 0 ? 'allowed' : row.rc === null ? 'not-scorable' : 'denied';
    rows.push({ condition: name, probe, ...row });
    console.log(`[probe] ${name.padEnd(18)} ${probe.padEnd(14)} rc=${row.rc} ${row.outcome}${row.file_created !== undefined ? ` created=${row.file_created}` : ''} out=${row.stdout ?? ''} err=${(row.stderr ?? row.error ?? '').slice(0, 140)}`);
  }
  return rows;
}

// Timing: `true` under each condition, round-robin, warm-ups discarded and counted.
async function timeAll(conds) {
  const raw = [];
  for (let rep = 0; rep < WARMUP + REPS; rep++) {
    const order = conds.map((_, i) => conds[(i + rep) % conds.length]);
    for (const c of order) {
      try {
        const t0 = performance.now();
        const [file, args, extra] = await c.wrap('true');
        const wrapMs = performance.now() - t0;
        const r = await run(file, args);
        raw.push({ condition: c.name, rep, warmup: rep < WARMUP, ms: r.ms, wrap_ms: extra?.timedWrap ? wrapMs : null, rc: r.rc, stderr: r.rc === 0 ? undefined : r.stderr });
      } catch (e) {
        raw.push({ condition: c.name, rep, warmup: rep < WARMUP, ms: null, rc: null, error: cap(e?.message ?? String(e)) });
      }
    }
  }
  const summary = {};
  for (const c of conds) {
    const kept = raw.filter((r) => r.condition === c.name && !r.warmup);
    const ok = kept.filter((r) => r.rc === 0 && r.ms !== null);
    summary[c.name] = {
      exec_ms: stats(ok.map((r) => r.ms)),
      ...(ok.some((r) => r.wrap_ms !== null) ? { wrap_ms: stats(ok.map((r) => r.wrap_ms)), wrap_plus_exec_ms: stats(ok.map((r) => r.ms + r.wrap_ms)) } : {}),
      warmups_discarded: raw.filter((r) => r.condition === c.name && r.warmup).length,
      failures: kept.length - ok.length,
    };
  }
  return { raw, summary };
}

async function loadSrt() {
  const m = await import('@anthropic-ai/sandbox-runtime');
  return m.SandboxManager;
}

async function srtSession(SM, ws, domains, extra = {}) {
  const cfg = { network: { allowedDomains: domains, deniedDomains: [] }, filesystem: { denyRead: [], allowWrite: [ws], denyWrite: [] }, ...extra };
  const t0 = performance.now();
  await SM.initialize(cfg);
  return performance.now() - t0;
}

function freshDirs(base) {
  const ws = join(base, 'ws');
  const outside = join(base, 'outside');
  for (const d of [ws, outside]) {
    rmSync(d, { recursive: true, force: true });
    mkdirSync(d, { recursive: true });
  }
  return { ws: realpathSync(ws), outside: realpathSync(outside) };
}

async function legMac() {
  const base = join(opt.out, 'mac');
  mkdirSync(base, { recursive: true });
  const { ws, outside } = freshDirs(base);
  const deny = readFileSync(join(here, 'inputs', 'seatbelt-deny.sb'), 'utf8');
  const net = readFileSync(join(here, 'inputs', 'seatbelt-net.sb'), 'utf8');
  const sbx = (profile) => (cmd) => ['/usr/bin/sandbox-exec', ['-p', profile, '-D', `WS=${ws}`, '/bin/sh', '-c', cmd]];
  const none = (cmd) => ['/bin/sh', ['-c', cmd]];
  const SM = await loadSrt();
  const deps = SM.checkDependencies();
  const probes = [];
  const init = {};
  probes.push(...(await probeAll('none', none, ws, outside)));
  probes.push(...(await probeAll('seatbelt-deny', sbx(deny), ws, outside)));
  probes.push(...(await probeAll('seatbelt-net', sbx(net), ws, outside)));
  init.srt_deny_init_ms = await srtSession(SM, ws, []);
  const srtWrap = async (cmd) => ['/bin/sh', ['-c', await SM.wrapWithSandbox(cmd)], { timedWrap: true }];
  probes.push(...(await probeAll('srt-deny', srtWrap, ws, outside)));
  const timing = await timeAll([
    { name: 'none-sh', wrap: none },
    { name: 'none-bash', wrap: (cmd) => ['/bin/bash', ['-c', cmd]] },
    { name: 'seatbelt-deny', wrap: sbx(deny) },
    { name: 'srt-deny', wrap: srtWrap },
  ]);
  await SM.reset();
  init.srt_allow_init_ms = await srtSession(SM, ws, ['example.com']);
  probes.push(...(await probeAll('srt-allow', srtWrap, ws, outside)));
  await SM.reset();
  return { deps, init, probes, timing, ws, outside };
}

async function legLinuxInner() {
  const base = join(opt.out, 'inner');
  mkdirSync(base, { recursive: true });
  const { ws, outside } = freshDirs(base);
  const probe = join(here, 'inputs', 'landlock_probe.py');
  const common = ['--unshare-user', '--unshare-pid', '--die-with-parent', '--new-session', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--bind', ws, ws];
  const none = (cmd) => ['/bin/sh', ['-c', cmd]];
  const bw = (netOff) => (cmd) => ['bwrap', [...common, ...(netOff ? ['--unshare-net'] : []), '--', '/bin/sh', '-c', cmd]];
  // "weak" = no fresh procfs (bind the container's /proc instead), as srt's enableWeakerNestedSandbox does.
  const weak = common.filter((a, i) => !(a === '--proc' || (i > 0 && common[i - 1] === '--proc')));
  const bwWeak = (cmd) => ['bwrap', [...weak, '--bind', '/proc', '/proc', '--unshare-net', '--', '/bin/sh', '-c', cmd]];
  const ll = (netOff) => (cmd) => ['python3', [probe, ...(netOff ? ['--deny-net'] : []), '--rw', ws, '--rw', '/dev/null', '--', '/bin/sh', '-c', cmd]];
  const llReport = await run('python3', [probe, '--deny-net', '--report', '--rw', ws, '--rw', '/dev/null', '--', '/bin/true']);
  const probes = [];
  probes.push(...(await probeAll('none', none, ws, outside)));
  probes.push(...(await probeAll('bwrap-deny', bw(true), ws, outside)));
  probes.push(...(await probeAll('bwrap-net', bw(false), ws, outside)));
  probes.push(...(await probeAll('bwrap-weak-deny', bwWeak, ws, outside)));
  probes.push(...(await probeAll('landlock-deny', ll(true), ws, outside)));
  probes.push(...(await probeAll('landlock-net', ll(false), ws, outside)));
  let SM;
  let deps;
  const init = {};
  let srtOk = false;
  try {
    SM = await loadSrt();
    deps = SM.checkDependencies();
    init.srt_deny_init_ms = await srtSession(SM, ws, []);
    srtOk = true;
  } catch (e) {
    init.srt_error = cap(e?.message ?? String(e));
  }
  const srtWrap = async (cmd) => ['/bin/sh', ['-c', await SM.wrapWithSandbox(cmd)], { timedWrap: true }];
  if (srtOk) probes.push(...(await probeAll('srt-deny', srtWrap, ws, outside)));
  const conds = [
    { name: 'none-sh', wrap: none },
    { name: 'none-python', wrap: (cmd) => ['python3', ['-c', `import os; os.execvp("/bin/sh", ["/bin/sh", "-c", ${JSON.stringify(cmd)}])`]] },
    { name: 'bwrap-deny', wrap: bw(true) },
    { name: 'bwrap-weak-deny', wrap: bwWeak },
    { name: 'landlock-deny', wrap: ll(true) },
    ...(srtOk ? [{ name: 'srt-deny', wrap: srtWrap }] : []),
  ];
  const timing = await timeAll(conds);
  if (srtOk) {
    try {
      await SM.reset();
      init.srt_allow_init_ms = await srtSession(SM, ws, ['example.com']);
      probes.push(...(await probeAll('srt-allow', srtWrap, ws, outside)));
      await SM.reset();
      init.srt_weak_init_ms = await srtSession(SM, ws, [], { enableWeakerNestedSandbox: true });
      probes.push(...(await probeAll('srt-weak-deny', srtWrap, ws, outside)));
      const weakTiming = await timeAll([{ name: 'srt-weak-deny', wrap: srtWrap }]);
      timing.raw.push(...weakTiming.raw);
      Object.assign(timing.summary, weakTiming.summary);
      await SM.reset();
      init.srt_weak_allow_init_ms = await srtSession(SM, ws, ['example.com'], { enableWeakerNestedSandbox: true });
      probes.push(...(await probeAll('srt-weak-allow', srtWrap, ws, outside)));
      await SM.reset();
    } catch (e) {
      init.srt_allow_error = cap(e?.message ?? String(e));
    }
  }
  return { deps, init, landlock_report: llReport, probes, timing, ws, outside };
}

function legLinuxOuter() {
  const results = {};
  const profiles = {
    'docker-default': [],
    'seccomp-unconfined': ['--security-opt', 'seccomp=unconfined'],
    'seccomp-systempaths-unconfined': ['--security-opt', 'seccomp=unconfined', '--security-opt', 'systempaths=unconfined'],
  };
  for (const [profile, sec] of Object.entries(profiles)) {
    const out = join(opt.out, `linux-${profile}`);
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    const name = `s1-spike-${profile}-${process.pid}`;
    const args = ['run', '--rm', '--name', name,
      ...sec,
      '-v', `${here}:/spike:ro`, '-v', `${out}:/out`,
      'node:24-bookworm-slim', 'sh', '/spike/inputs/linux-entry.sh', String(REPS), String(WARMUP)];
    console.log(`[linux] docker ${args.join(' ')}`);
    const t0 = performance.now();
    const r = spawnSync('docker', args, { stdio: 'inherit', timeout: 20 * 60 * 1000 });
    results[profile] = { docker_args: args, rc: r.status, wall_s: Math.round((performance.now() - t0) / 100) / 10 };
  }
  return results;
}

const started = new Date().toISOString();
let result;
if (opt.leg === 'mac') result = await legMac();
else if (opt.leg === 'linux-inner') result = await legLinuxInner();
else if (opt.leg === 'linux') result = legLinuxOuter();
else throw new Error(`unknown --leg ${opt.leg}`);
const doc = { leg: opt.leg, started, finished: new Date().toISOString(), reps: REPS, warmup: WARMUP, node: process.version, platform: `${process.platform}/${process.arch}`, result };
const dest = join(opt.out, opt.leg === 'linux-inner' ? '' : opt.leg);
mkdirSync(dest, { recursive: true });
writeFileSync(join(dest, 'results.json'), JSON.stringify(doc, null, 2));
if (result.timing) console.log(JSON.stringify(result.timing.summary, null, 2));
if (result.init) console.log(JSON.stringify(result.init));
process.exit(0);
