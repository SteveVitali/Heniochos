// S6 throwaway spike (see README.md). Measures, for the installed sample in this directory:
//   1. registry-signature and provenance-attestation coverage reported by `npm audit signatures`;
//   2. wall-clock cost of `npm audit signatures` (1 warm-up discarded + N measured runs);
//   3. per top-level package: whether the packument version carries dist.signatures and dist.attestations;
//   4. release age of every locked package (the 7-day floor check);
//   5. cost of a load-time tree digest (sha256 over each top-level package directory), N runs;
//   6. a tamper probe: after editing one installed, non-executed file, does `npm audit signatures` still pass,
//      and does the tree digest change?
// No package code is executed. No credentials are read. Raw output goes to out/.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, lstatSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const here = new URL('.', import.meta.url).pathname;
const out = join(here, 'out');
mkdirSync(out, { recursive: true });
const reps = Number(process.argv[process.argv.indexOf('--reps') + 1] || 5);
const env = { PATH: process.env.PATH, HOME: process.env.HOME }; // explicit allowlist (CONVENTIONS §9.3)
const npm = (args) => {
  try {
    return { code: 0, stdout: execFileSync('npm', args, { cwd: here, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
  } catch (e) {
    return { code: e.status ?? 1, stdout: String(e.stdout ?? ''), stderr: String(e.stderr ?? '').slice(0, 2000) };
  }
};
const ms = (f) => { const t = process.hrtime.bigint(); const r = f(); return { r, ms: Number(process.hrtime.bigint() - t) / 1e6 }; };
const stats = (xs) => {
  const s = [...xs].sort((a, b) => a - b); const n = s.length; const mean = s.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / (n > 1 ? n - 1 : 1));
  return { n, mean: +mean.toFixed(1), median: +s[Math.floor(n / 2)].toFixed(1), sd: +sd.toFixed(1), min: +s[0].toFixed(1), max: +s[n - 1].toFixed(1) };
};
function parseAudit(text) {
  const m = (re) => { const x = text.match(re); return x ? Number(x[1]) : null; };
  return {
    audited: m(/audited (\d+) packages?/),
    verifiedSignatures: m(/(\d+) packages? ha(?:s|ve) verified registry signatures?/),
    verifiedAttestations: m(/(\d+) packages? ha(?:s|ve) verified attestations?/),
    invalid: /invalid/i.test(text) && !/0 invalid/i.test(text),
    missing: /missing/i.test(text),
  };
}
function treeDigest(dir) {
  const h = createHash('sha256'); h.update('s6-tree-v1');
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name); const st = lstatSync(p);
      const rel = p.slice(dir.length);
      if (st.isSymbolicLink()) { h.update(`L${rel}`); continue; }
      if (st.isDirectory()) { if (name === 'node_modules') continue; h.update(`D${rel}`); walk(p); continue; }
      h.update(`F${rel}:${st.size}:`); h.update(readFileSync(p));
    }
  };
  walk(dir); return `sha256:${h.digest('hex')}`;
}

const result = { startedAt: new Date().toISOString(), node: process.version, npm: npm(['--version']).stdout.trim(), reps };
const pkg = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
const lock = JSON.parse(readFileSync(join(here, 'package-lock.json'), 'utf8'));
const tops = Object.entries(pkg.dependencies);

// 1-2. npm audit signatures: warm-up + reps
const warm = ms(() => npm(['audit', 'signatures']));
result.auditWarmup = { ms: +warm.ms.toFixed(1), code: warm.r.code };
writeFileSync(join(out, 'audit-signatures-warmup.txt'), warm.r.stdout + (warm.r.stderr ?? ''));
const runs = [];
for (let i = 0; i < reps; i++) {
  const x = ms(() => npm(['audit', 'signatures']));
  runs.push({ rep: i + 1, ms: +x.ms.toFixed(1), code: x.r.code, ...parseAudit(x.r.stdout) });
  if (i === 0) writeFileSync(join(out, 'audit-signatures-rep1.txt'), x.r.stdout + (x.r.stderr ?? ''));
}
result.auditRuns = runs; result.auditStats = stats(runs.map((r) => r.ms));
const js = npm(['audit', 'signatures', '--json']);
writeFileSync(join(out, 'audit-signatures.json'), js.stdout);

// 3. per top-level packument fields
result.topLevel = [];
for (const [name, version] of tops) {
  const v = npm(['view', `${name}@${version}`, 'dist', '--json']);
  let dist = {}; try { dist = JSON.parse(v.stdout); } catch {}
  result.topLevel.push({
    name, version, shasum: dist.shasum ?? null,
    registrySignatures: Array.isArray(dist.signatures) ? dist.signatures.length : 0,
    attestations: dist.attestations ? { url: dist.attestations.url ?? null, predicate: dist.attestations.provenance?.predicateType ?? null } : null,
  });
}

// 4. release age of every locked package
const cutoffDays = 7; const now = Date.now(); result.releaseAge = { checked: 0, underFloor: [] };
const seen = new Set();
for (const [path, entry] of Object.entries(lock.packages)) {
  if (!path) continue; const name = path.split('node_modules/').pop(); const key = `${name}@${entry.version}`;
  if (seen.has(key)) continue; seen.add(key);
  const t = npm(['view', name, 'time', '--json']); let time = {}; try { time = JSON.parse(t.stdout); } catch {}
  const pub = time[entry.version]; result.releaseAge.checked++;
  if (!pub || (now - Date.parse(pub)) / 86400000 < cutoffDays) result.releaseAge.underFloor.push({ key, published: pub ?? null });
}

// 5. load-time tree digest cost
const dirs = tops.map(([n]) => join(here, 'node_modules', n));
treeDigest(dirs[0]); // warm-up (discarded)
const digestRuns = [];
let digests = {};
for (let i = 0; i < reps; i++) {
  const x = ms(() => Object.fromEntries(dirs.map((d, j) => [tops[j][0], treeDigest(d)])));
  digestRuns.push(+x.ms.toFixed(1)); digests = x.r;
}
const sizes = Object.fromEntries(dirs.map((d, j) => {
  let files = 0, bytes = 0; const walk = (p) => { for (const n of readdirSync(p)) { const q = join(p, n); const st = lstatSync(q); if (st.isDirectory()) { if (n !== 'node_modules') walk(q); } else if (st.isFile()) { files++; bytes += st.size; } } };
  walk(d); return [tops[j][0], { files, bytes }];
}));
result.treeDigest = { stats: stats(digestRuns), digests, sizes };

// 6. tamper probe: append one byte to an installed, non-executed metadata file (README) of one package
const victimDir = join(here, 'node_modules', 'yaml');
const victim = readdirSync(victimDir).find((f) => /^readme/i.test(f)) ?? 'package.json';
const victimPath = join(victimDir, victim); copyFileSync(victimPath, join(out, 'victim.bak'));
const before = treeDigest(victimDir);
writeFileSync(victimPath, readFileSync(victimPath, 'utf8') + '\n');
const after = treeDigest(victimDir);
const tam = npm(['audit', 'signatures']);
writeFileSync(join(out, 'audit-signatures-after-tamper.txt'), tam.stdout + (tam.stderr ?? ''));
copyFileSync(join(out, 'victim.bak'), victimPath); // restore
result.tamper = { file: `node_modules/yaml/${victim}`, digestBefore: before, digestAfter: after, digestChanged: before !== after,
  auditExitAfterTamper: tam.code, auditAfterTamper: parseAudit(tam.stdout), restoredDigest: treeDigest(victimDir) };

result.finishedAt = new Date().toISOString();
writeFileSync(join(out, 'result.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ auditStats: result.auditStats, auditRun1: runs[0], topLevel: result.topLevel.map((t) => [t.name, t.registrySignatures, !!t.attestations]), releaseAge: result.releaseAge, treeDigest: result.treeDigest.stats, tamper: result.tamper }, null, 1));
