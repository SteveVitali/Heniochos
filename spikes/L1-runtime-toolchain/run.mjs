#!/usr/bin/env node
// THROWAWAY L1 spike entry point (see README.md). Not product code; nothing may import it.
//
// node spikes/L1-runtime-toolchain/run.mjs [--reps 20] [--sqlite-reps 5] [--only a,b,...]
// sections: env, startup, sqlite, spawn, pty, package, helper, toolchain
//
// Runtimes come from official archives unpacked under $L1_TOOLS (default
// ~/heniochos-audits/_tools/L1), verified against published checksums before use (see the sheet).
// Every child runs under a timeout with an explicit environment allowlist; nothing reads .env.
// Raw rows go to out/<section>-raw.jsonl, summaries to out/<section>-summary.json and out/summary.md.
import { spawnSync } from "node:child_process";
import {
  appendFileSync, chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const IN = join(ROOT, "inputs");
const OUT = join(ROOT, "out");
const TOOLS = process.env.L1_TOOLS ?? join(homedir(), "heniochos-audits", "_tools", "L1");
mkdirSync(OUT, { recursive: true });

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const REPS = Number(opt("reps", 20));
const SQLITE_REPS = Number(opt("sqlite-reps", 5));
const ONLY = opt("only", "env,startup,sqlite,spawn,pty,package,helper").split(",");

const BASE_ENV = {
  PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
  HOME: process.env.HOME,
  TMPDIR: process.env.TMPDIR ?? "/tmp",
  LANG: "C",
  NO_COLOR: "1",
  DO_NOT_TRACK: "1",
  DENO_NO_UPDATE_CHECK: "1",
  DENO_NO_PROMPT: "1",
};

const RT = {
  node26: { bin: join(TOOLS, "node-v26.12.0-darwin-arm64/bin/node"), kind: "node" },
  node24: { bin: join(TOOLS, "node-v24.22.0-darwin-arm64/bin/node"), kind: "node" },
  node25host: { bin: process.execPath, kind: "node" },
  bun: { bin: join(TOOLS, "bun-v1.4.3/bun-darwin-aarch64/bun"), kind: "bun" },
  deno: { bin: join(TOOLS, "deno-v2.9.7/deno"), kind: "deno" },
};
const RUNTIMES = Object.keys(RT);
const DENORT = join(TOOLS, "denort-v2.9.7/denort");

// argv for "run this file" per runtime; Deno gets explicit permissions only where needed.
const runArgs = (rt, file, perms = []) => (RT[rt].kind === "deno" ? ["run", ...perms, file] : [file]);

function timed(bin, args, { env = BASE_ENV, cwd = ROOT, timeout = 60_000 } = {}) {
  const t = process.hrtime.bigint();
  const r = spawnSync(bin, args, { env, cwd, timeout, encoding: "utf8", maxBuffer: 64 << 20 });
  const ms = Number(process.hrtime.bigint() - t) / 1e6;
  return {
    ms: +ms.toFixed(3),
    status: r.status,
    signal: r.signal,
    timedOut: r.error?.code === "ETIMEDOUT" || r.signal === "SIGTERM",
    stdout: (r.stdout ?? "").trim(),
    stderr: (r.stderr ?? "").trim().slice(0, 600),
    error: r.error ? String(r.error.message) : undefined,
  };
}

const T95 = { 4: 2.776, 5: 2.571, 9: 2.262, 14: 2.145, 19: 2.093, 29: 2.045 };
function stats(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (!n) return { n: 0 };
  const mean = s.reduce((a, b) => a + b, 0) / n;
  const sd = n > 1 ? Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
  const q = (p) => {
    const i = (n - 1) * p;
    const lo = Math.floor(i);
    return s[lo] + (s[Math.min(n - 1, lo + 1)] - s[lo]) * (i - lo);
  };
  const t = T95[n - 1] ?? 1.96;
  const r3 = (x) => +x.toFixed(3);
  return {
    n, mean: r3(mean), median: r3(q(0.5)), sd: r3(sd), min: r3(s[0]), max: r3(s[n - 1]),
    q1: r3(q(0.25)), q3: r3(q(0.75)), ci95: [r3(mean - (t * sd) / Math.sqrt(n)), r3(mean + (t * sd) / Math.sqrt(n))],
  };
}

const stamp = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
const raw = (section, row) => appendFileSync(join(OUT, `${section}-raw.jsonl`), JSON.stringify({ at: stamp(), ...row }) + "\n");
const summaryMd = [];
const md = (line) => {
  summaryMd.push(line);
  console.log(line);
};
const sha256 = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const load = () => timed("/usr/bin/uptime", []).stdout.replace(/.*load averages?: /, "");
const freshDir = (prefix) => {
  mkdirSync(join(OUT, "tmp"), { recursive: true });
  return mkdtempSync(join(OUT, "tmp", `${prefix}-`));
};

// ---------------------------------------------------------------------------------------------
function sectionEnv() {
  const v = (bin, a) => timed(bin, a).stdout.split("\n")[0];
  const env = {
    at: stamp(),
    sw_vers: timed("/usr/bin/sw_vers", []).stdout.replace(/\s+/g, " "),
    uname_m: timed("/usr/bin/uname", ["-m"]).stdout,
    cpu: timed("/usr/sbin/sysctl", ["-n", "machdep.cpu.brand_string"]).stdout,
    ncpu: timed("/usr/sbin/sysctl", ["-n", "hw.ncpu"]).stdout,
    memsize: timed("/usr/sbin/sysctl", ["-n", "hw.memsize"]).stdout,
    load: load(),
    harness_node: process.version,
    runtimes: Object.fromEntries(
      RUNTIMES.map((rt) => [rt, { bin: RT[rt].bin.replace(homedir(), "~"), version: v(RT[rt].bin, ["--version"]) }]),
    ),
    archives: existsSync(TOOLS)
      ? Object.fromEntries(
          readdirSync(TOOLS)
            .filter((f) => /\.(zip|tar\.gz)$/.test(f))
            .map((f) => [f, sha256(join(TOOLS, f))]),
        )
      : {},
    lockfile_sha256: existsSync(join(ROOT, "package-lock.json")) ? sha256(join(ROOT, "package-lock.json")) : null,
    inputs: Object.fromEntries(
      ["hello.mjs", "hello.ts", "imports.mjs", "sqlite-bench.mjs", "spawn-bench.mjs", "pty-probe.mjs", "cli.cjs", "helper-rs/src/main.rs", "helper-go/main.go"].map((f) => [f, sha256(join(IN, f))]),
    ),
    cargo: v("/bin/sh", ["-c", "PATH=$HOME/.cargo/bin:/opt/homebrew/bin:$PATH cargo --version"]),
    go: v("/bin/sh", ["-c", "PATH=/opt/homebrew/bin:$PATH go version"]),
  };
  writeFileSync(join(OUT, "env.json"), JSON.stringify(env, null, 2));
  md(`## env\n\n\`\`\`json\n${JSON.stringify(env, null, 2)}\n\`\`\``);
}

// Round-robin measurement: warm-ups per condition first (discarded, counted), then N rounds over
// all conditions so slow drift in host load is spread across conditions instead of hitting one.
function measure(section, conds, { warm, n }) {
  const rows = Object.fromEntries(conds.map((c) => [c.id, []]));
  const fails = Object.fromEntries(conds.map((c) => [c.id, 0]));
  for (const c of conds) {
    for (let w = 0; w < warm; w++) {
      const r = c.run();
      raw(section, { cond: c.id, warmup: true, rep: w + 1, ms: r.ms, status: r.status, stdout: r.stdout.slice(0, 200), stderr: r.stderr.slice(0, 200) });
    }
  }
  for (let i = 0; i < n; i++) {
    for (const c of conds) {
      const r = c.run();
      const ok = r.status === 0 && (!c.expect || c.expect.test(r.stdout));
      raw(section, { cond: c.id, warmup: false, rep: i + 1, ms: r.ms, status: r.status, ok, stdout: r.stdout.slice(0, 200), stderr: r.stderr.slice(0, 300) });
      if (ok) rows[c.id].push(r.ms);
      else fails[c.id]++;
    }
  }
  return conds.map((c) => ({ cond: c.id, warmups_discarded: warm, failures: fails[c.id], ...stats(rows[c.id]) }));
}

const statHeader = "| Condition | N | warm-ups discarded | failures | mean | median | sd | min | max | IQR (q1–q3) | 95 % CI of mean |\n|---|---|---|---|---|---|---|---|---|---|---|";
const statRow = (s) =>
  `| ${s.cond} | ${s.n} | ${s.warmups_discarded} | ${s.failures} | ${s.mean} | ${s.median} | ${s.sd} | ${s.min} | ${s.max} | ${s.q1}–${s.q3} | ${s.ci95?.[0]}–${s.ci95?.[1]} |`;

// ---------------------------------------------------------------------------------------------
function sectionStartup() {
  const loadBefore = load();
  const cacheEnv = (rt, dir) =>
    RT[rt].kind === "deno"
      ? { ...BASE_ENV, DENO_DIR: join(dir, "deno") }
      : RT[rt].kind === "bun"
        ? { ...BASE_ENV, BUN_RUNTIME_TRANSPILER_CACHE_PATH: join(dir, "bun") }
        : { ...BASE_ENV };
  const warmDir = join(OUT, "cache", "startup-warm");
  mkdirSync(warmDir, { recursive: true });
  const denoImportPerms = ["--allow-read", "--allow-write"];
  const conds = [];
  for (const rt of RUNTIMES) {
    conds.push({ id: `${rt} warm hello.mjs`, expect: /^ok$/, run: () => timed(RT[rt].bin, runArgs(rt, join(IN, "hello.mjs")), { env: cacheEnv(rt, warmDir) }) });
    conds.push({
      id: `${rt} cold-cache hello.mjs`,
      expect: /^ok$/,
      run: () => {
        // fresh script path and content, fresh runtime cache dirs; the OS page cache stays warm
        const d = freshDir(`cold-${rt}`);
        const f = join(d, "hello.mjs");
        writeFileSync(f, readFileSync(join(IN, "hello.mjs"), "utf8") + `// ${randomBytes(8).toString("hex")}\n`);
        const r = timed(RT[rt].bin, runArgs(rt, f), { env: cacheEnv(rt, d) });
        rmSync(d, { recursive: true, force: true });
        return r;
      },
    });
    conds.push({ id: `${rt} warm hello.ts`, expect: /^ok$/, run: () => timed(RT[rt].bin, runArgs(rt, join(IN, "hello.ts")), { env: cacheEnv(rt, warmDir) }) });
    conds.push({
      id: `${rt} warm imports.mjs`,
      expect: /^[0-9a-f]{8}$/,
      run: () => timed(RT[rt].bin, runArgs(rt, join(IN, "imports.mjs"), denoImportPerms), { env: cacheEnv(rt, warmDir) }),
    });
  }
  // knob: Node's on-disk compile cache (NODE_COMPILE_CACHE) on the import-heavy script
  const ccDir = join(OUT, "cache", "node-compile-cache");
  mkdirSync(ccDir, { recursive: true });
  conds.push({
    id: "node26 warm imports.mjs NODE_COMPILE_CACHE",
    expect: /^[0-9a-f]{8}$/,
    run: () => timed(RT.node26.bin, [join(IN, "imports.mjs")], { env: { ...BASE_ENV, NODE_COMPILE_CACHE: ccDir } }),
  });
  const res = measure("startup", conds, { warm: 3, n: REPS });
  // stderr of one warm run per condition (warnings such as ExperimentalWarning)
  const notes = conds.map((c) => {
    const r = c.run();
    return { cond: c.id, status: r.status, stdout: r.stdout.slice(0, 80), stderr_first_line: r.stderr.split("\n")[0] };
  });
  const out = { section: "startup", unit: "ms wall-clock per process (spawnSync from the harness)", load_before: loadBefore, load_after: load(), results: res, notes };
  writeFileSync(join(OUT, "startup-summary.json"), JSON.stringify(out, null, 2));
  md(`\n## startup (ms; load before ${out.load_before}, after ${out.load_after})\n\n${statHeader}\n${res.map(statRow).join("\n")}`);
  md(`\n| Condition | status | stdout | stderr (first line) |\n|---|---|---|---|\n${notes.map((x) => `| ${x.cond} | ${x.status} | ${x.stdout} | ${x.stderr_first_line} |`).join("\n")}`);
}

// ---------------------------------------------------------------------------------------------
function sectionSqlite() {
  const loadBefore = load();
  const bench = join(IN, "sqlite-bench.mjs");
  const denoPerms = ["--allow-read", "--allow-write"];
  const arms = [
    ["node26", "node"], ["node24", "node"], ["node25host", "node"], ["bun", "bun"], ["bun", "node"], ["deno", "node"],
  ];
  const results = [];
  const availability = [];
  for (const [rt, binding] of arms) {
    const d = freshDir(`sq-probe-${rt}-${binding}`);
    const r = timed(RT[rt].bin, [...runArgs(rt, bench, denoPerms), "--binding", binding, "--dir", d, "--commits", "10", "--rows", "1000", "--batch", "100", "--lookups", "10"]);
    rmSync(d, { recursive: true, force: true });
    const ok = r.status === 0 && r.stdout.startsWith("{");
    availability.push({ rt, binding, ok, sqliteVersion: ok ? JSON.parse(r.stdout).sqliteVersion : null, stderr_first_line: r.stderr.split("\n")[0], error: ok ? undefined : (r.stderr || r.error || "").split("\n").slice(0, 3).join(" ") });
  }
  const live = arms.filter((_, i) => availability[i].ok);
  for (const sync of ["NORMAL", "FULL"]) {
    const per = Object.fromEntries(live.map(([rt, b]) => [`${rt}/${b}`, []]));
    for (let i = -1; i < SQLITE_REPS; i++) {
      for (const [rt, binding] of live) {
        const d = freshDir(`sq-${rt}-${binding}`);
        const r = timed(RT[rt].bin, [...runArgs(rt, bench, denoPerms), "--binding", binding, "--dir", d, "--sync", sync], { timeout: 180_000 });
        rmSync(d, { recursive: true, force: true });
        const row = r.status === 0 ? JSON.parse(r.stdout) : { error: r.stderr.slice(0, 300) };
        raw("sqlite", { rt, binding, sync, warmup: i < 0, rep: i + 1, wall_ms: r.ms, ...row });
        if (i >= 0 && r.status === 0) per[`${rt}/${binding}`].push(row);
      }
    }
    for (const [k, rows] of Object.entries(per)) {
      const pick = (f) => stats(rows.map((x) => x[f]));
      results.push({
        arm: k, sync, warmups_discarded: 1, n: rows.length,
        single_commit_rows_per_s: pick("single_commit_rows_per_s"),
        batched_rows_per_s: pick("batched_rows_per_s"),
        replay_rows_per_s: pick("replay_rows_per_s"),
        lookups_per_s: pick("lookups_per_s"),
        projection_ms: pick("projection_ms"),
        open_ms: pick("open_ms"),
      });
    }
  }
  const out = { section: "sqlite", load_before: loadBefore, load_after: load(), availability, results };
  writeFileSync(join(OUT, "sqlite-summary.json"), JSON.stringify(out, null, 2));
  md(`\n## sqlite availability\n\n| runtime | binding | ok | sqlite_version | stderr / error |\n|---|---|---|---|---|\n${availability.map((a) => `| ${a.rt} | ${a.binding} | ${a.ok} | ${a.sqliteVersion} | ${(a.error ?? a.stderr_first_line ?? "").replace(/\|/g, "/")} |`).join("\n")}`);
  const f = (s) => `${s.median} (${s.min}–${s.max}, sd ${s.sd})`;
  md(`\n## sqlite (median (min–max, sd); N=${SQLITE_REPS} per arm, 1 warm-up discarded; load before ${out.load_before}, after ${out.load_after})\n\n| arm | synchronous | N | single-commit rows/s | batched rows/s | replay rows/s | lookups/s | projection ms |\n|---|---|---|---|---|---|---|---|\n${results.map((r) => `| ${r.arm} | ${r.sync} | ${r.n} | ${f(r.single_commit_rows_per_s)} | ${f(r.batched_rows_per_s)} | ${f(r.replay_rows_per_s)} | ${f(r.lookups_per_s)} | ${f(r.projection_ms)} |`).join("\n")}`);
}

// ---------------------------------------------------------------------------------------------
function sectionSpawn() {
  const loadBefore = load();
  const bench = join(IN, "spawn-bench.mjs");
  const arms = [];
  for (const rt of RUNTIMES) {
    const apis = ["node-async", "node-sync", ...(RT[rt].kind === "bun" ? ["bun"] : []), ...(RT[rt].kind === "deno" ? ["deno"] : [])];
    for (const api of apis) arms.push([rt, api]);
  }
  const per = Object.fromEntries(arms.map(([rt, api]) => [`${rt}/${api}`, []]));
  const fails = Object.fromEntries(arms.map(([rt, api]) => [`${rt}/${api}`, 0]));
  for (let i = -1; i < 5; i++) {
    for (const [rt, api] of arms) {
      // Deno's node:child_process also reads NODE_V8_COVERAGE, hence --allow-env
      const r = timed(RT[rt].bin, [...runArgs(rt, bench, ["--allow-run", "--allow-env"]), "--k", "100", "--api", api], { timeout: 120_000 });
      const row = r.status === 0 ? JSON.parse(r.stdout) : { error: r.stderr.slice(0, 300) };
      raw("spawn", { rt, api, warmup: i < 0, rep: i + 1, wall_ms: r.ms, ...row });
      if (i >= 0) {
        if (r.status === 0) per[`${rt}/${api}`].push(row);
        else fails[`${rt}/${api}`]++;
      }
    }
  }
  const results = Object.entries(per).map(([k, rows]) => ({
    arm: k, n_reps: rows.length, spawns_per_rep: 100, warmup_reps_discarded: 1, failures: fails[k],
    median_of_rep_medians_ms: stats(rows.map((x) => x.median_ms)),
    p95_of_reps_ms: stats(rows.map((x) => x.p95_ms)),
  }));
  const out = { section: "spawn", load_before: loadBefore, load_after: load(), results };
  writeFileSync(join(OUT, "spawn-summary.json"), JSON.stringify(out, null, 2));
  md(`\n## spawn /usr/bin/true (ms per spawn; per-rep median and p95 over 100 spawns; N=5 reps, 1 warm-up rep discarded; load before ${out.load_before}, after ${out.load_after})\n\n| arm | N reps | failures | per-rep median: median (min–max, sd) | per-rep p95: median (min–max) |\n|---|---|---|---|---|\n${results.map((r) => `| ${r.arm} | ${r.n_reps} | ${r.failures} | ${r.median_of_rep_medians_ms.median} (${r.median_of_rep_medians_ms.min}–${r.median_of_rep_medians_ms.max}, sd ${r.median_of_rep_medians_ms.sd}) | ${r.p95_of_reps_ms.median} (${r.p95_of_reps_ms.min}–${r.p95_of_reps_ms.max}) |`).join("\n")}`);
}

// ---------------------------------------------------------------------------------------------
function sectionPty() {
  const probe = join(IN, "pty-probe.mjs");
  const helper = join(ROOT, "node_modules/node-pty/prebuilds/darwin-arm64/spawn-helper");
  const origMode = existsSync(helper) ? statSync(helper).mode & 0o777 : null;
  const arms = [];
  for (const rt of RUNTIMES) {
    const methods = ["node-pty", "script", ...(RT[rt].kind === "bun" ? ["bun-terminal"] : [])];
    for (const m of methods) arms.push([rt, m]);
  }
  const runArm = (rt, m, label) => {
    const xs = [];
    let last;
    let fails = 0;
    for (let i = -1; i < 5; i++) {
      const r = timed(RT[rt].bin, [...runArgs(rt, probe, ["-A"]), "--method", m], { env: { ...BASE_ENV, TERM: "xterm-256color" }, timeout: 30_000 });
      let row;
      try {
        row = JSON.parse(r.stdout.split("\n").pop());
      } catch {
        row = { ok: false, error: (r.stderr || r.stdout || r.error || "").slice(0, 300) };
      }
      raw("pty", { rt, method: m, label, warmup: i < 0, rep: i + 1, wall_ms: r.ms, status: r.status, ...row });
      if (i >= 0) {
        if (row.ok) xs.push(row.ms);
        else fails++;
      }
      last = row;
    }
    return { arm: `${rt}/${m}`, label, ok_reps: xs.length, failures: fails, warmups_discarded: 1, tty: last.tty, size: last.size, error: last.error, in_process_ms: stats(xs) };
  };
  const results = arms.map(([rt, m]) => runArm(rt, m, `spawn-helper mode ${origMode?.toString(8)} (as installed with --ignore-scripts)`));
  // second condition for node-pty: make the prebuilt spawn-helper executable, then restore the mode
  if (origMode !== null) {
    chmodSync(helper, 0o755);
    try {
      for (const rt of RUNTIMES) results.push(runArm(rt, "node-pty", "spawn-helper chmod 755"));
    } finally {
      chmodSync(helper, origMode);
    }
  }
  const out = { section: "pty", results };
  writeFileSync(join(OUT, "pty-summary.json"), JSON.stringify(out, null, 2));
  md(`\n## pty (TTY seen by child; in-process ms to child exit; N=5, 1 warm-up discarded)\n\n| arm | condition | ok reps | failures | tty | size | median ms (min–max) | error |\n|---|---|---|---|---|---|---|---|\n${results.map((r) => `| ${r.arm} | ${r.label} | ${r.ok_reps} | ${r.failures} | ${r.tty ?? ""} | ${r.size ?? ""} | ${r.in_process_ms.median ?? ""} (${r.in_process_ms.min ?? ""}–${r.in_process_ms.max ?? ""}) | ${(r.error ?? "").replace(/\|/g, "/").slice(0, 160)} |`).join("\n")}`);
}

// ---------------------------------------------------------------------------------------------
function sectionPackage() {
  const loadBefore = load();
  const P = join(OUT, "pkg");
  rmSync(P, { recursive: true, force: true });
  mkdirSync(P, { recursive: true });
  const cli = join(IN, "cli.cjs");
  const builds = [];
  const step = (name, bin, args, env = BASE_ENV) => {
    const r = timed(bin, args, { env, timeout: 300_000 });
    return { name, ms: r.ms, status: r.status, stderr: r.stderr.slice(0, 400), stdout: r.stdout.slice(0, 200) };
  };
  const build = (id, steps, output) => {
    const log = [];
    let ok = true;
    for (const s of steps) {
      const r = s();
      log.push(r);
      if (r.status !== 0) {
        ok = false;
        break;
      }
    }
    const size = ok && existsSync(output) ? statSync(output).size : null;
    builds.push({ id, ok, output, size_bytes: size, build_ms: +log.reduce((a, b) => a + b.ms, 0).toFixed(1), log });
  };
  // Node 26: built-in --build-sea, then ad-hoc codesign (macOS)
  for (const [id, cc] of [["node26-sea", false], ["node26-sea-codecache", true]]) {
    const cfg = join(P, `${id}.json`);
    const output = join(P, `cli-${id}`);
    writeFileSync(cfg, JSON.stringify({ main: cli, output, disableExperimentalSEAWarning: true, useCodeCache: cc }));
    build(id, [() => step("build-sea", RT.node26.bin, ["--build-sea", cfg]), () => step("codesign", "/usr/bin/codesign", ["--sign", "-", "--force", output])], output);
  }
  // Node 24: blob via --experimental-sea-config, injection via postject (no --build-sea before v25.5)
  {
    const id = "node24-sea-postject";
    const blob = join(P, "node24.blob");
    const cfg = join(P, `${id}.json`);
    const output = join(P, `cli-${id}`);
    writeFileSync(cfg, JSON.stringify({ main: cli, output: blob, disableExperimentalSEAWarning: true }));
    build(id, [
      () => step("sea-config", RT.node24.bin, ["--experimental-sea-config", cfg]),
      () => { copyFileSync(RT.node24.bin, output); return { name: "copy", ms: 0, status: 0 }; },
      () => step("remove-signature", "/usr/bin/codesign", ["--remove-signature", output]),
      () => step("postject", RT.node24.bin, [join(ROOT, "node_modules/postject/dist/cli.js"), output, "NODE_SEA_BLOB", blob, "--sentinel-fuse", "NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2", "--macho-segment-name", "NODE_SEA"]),
      () => step("codesign", "/usr/bin/codesign", ["--sign", "-", "--force", output]),
    ], output);
  }
  // Bun: --compile, and --compile --bytecode as a knob
  for (const [id, extra] of [["bun-compile", []], ["bun-compile-bytecode", ["--bytecode"]]]) {
    const output = join(P, `cli-${id}`);
    build(id, [() => step("bun build", RT.bun.bin, ["build", "--compile", ...extra, cli, "--outfile", output], { ...BASE_ENV, BUN_INSTALL_CACHE_DIR: join(OUT, "cache", "bun-install") })], output);
  }
  // Deno: compile against the checksum-verified denort from the release archive (no download)
  {
    const id = "deno-compile";
    const output = join(P, `cli-${id}`);
    build(id, [() => step("deno compile", RT.deno.bin, ["compile", "--output", output, cli], { ...BASE_ENV, DENORT_BIN: DENORT, DENO_DIR: join(OUT, "cache", "deno-compile") })], output);
  }
  for (const b of builds) {
    if (!b.ok) continue;
    const v = timed("/usr/bin/codesign", ["--verify", "--verbose=1", b.output]);
    b.codesign_verify = v.status === 0 ? "valid" : v.stderr.split("\n")[0];
    const r = timed(b.output, ["--name", "l1"], { env: { ...BASE_ENV, DENO_DIR: join(OUT, "cache", "deno-run") } });
    b.first_run = { status: r.status, stdout: r.stdout.slice(0, 200), stderr: r.stderr.split("\n")[0] };
    b.works = r.status === 0 && /"rows":100/.test(r.stdout);
  }
  // start-up of each working binary, plus the same CLI run by the plain runtime for comparison
  const conds = builds.filter((b) => b.works).map((b) => ({ id: `${b.id} binary`, expect: /"rows":100/, run: () => timed(b.output, ["--name", "l1"], { env: { ...BASE_ENV, DENO_DIR: join(OUT, "cache", "deno-run") } }) }));
  for (const rt of ["node26", "node24", "bun", "deno"]) {
    conds.push({ id: `${rt} plain cli.cjs`, expect: /"rows":100/, run: () => timed(RT[rt].bin, [...runArgs(rt, cli), "--name", "l1"], { env: { ...BASE_ENV, DENO_DIR: join(OUT, "cache", "deno-run") } }) });
  }
  const res = measure("package", conds, { warm: 3, n: REPS });
  const out = { section: "package", load_before: loadBefore, load_after: load(), builds: builds.map(({ log, ...b }) => ({ ...b, log: log.map((l) => ({ ...l, stderr: l.stderr?.split("\n").slice(0, 3).join(" ") })) })), startup: res };
  writeFileSync(join(OUT, "package-summary.json"), JSON.stringify(out, null, 2));
  md(`\n## package builds\n\n| build | ok | works | size bytes | size MiB | build ms | codesign | first-run stdout / stderr |\n|---|---|---|---|---|---|---|---|\n${builds.map((b) => `| ${b.id} | ${b.ok} | ${b.works ?? false} | ${b.size_bytes ?? ""} | ${b.size_bytes ? (b.size_bytes / 1048576).toFixed(1) : ""} | ${b.build_ms} | ${b.codesign_verify ?? ""} | ${(b.first_run?.stdout || b.first_run?.stderr || b.log.at(-1)?.stderr || "").replace(/\|/g, "/").slice(0, 160)} |`).join("\n")}`);
  md(`\n## package start-up (ms)\n\n${statHeader}\n${res.map(statRow).join("\n")}`);
}

// ---------------------------------------------------------------------------------------------
function sectionHelper() {
  const loadBefore = load();
  const H = join(OUT, "helper");
  mkdirSync(H, { recursive: true });
  const hostPath = `${homedir()}/.cargo/bin:/opt/homebrew/bin:/usr/bin:/bin`;
  const rs = timed("/bin/sh", ["-c", "cargo build --release --offline --quiet"], {
    cwd: join(IN, "helper-rs"),
    env: { ...BASE_ENV, PATH: hostPath, CARGO_TARGET_DIR: join(H, "rs-target") },
    timeout: 600_000,
  });
  const rsBin = join(H, "rs-target/release/l1-helper-rs");
  const go = timed("/bin/sh", ["-c", `go build -trimpath -ldflags='-s -w' -o '${join(H, "helper-go")}' .`], {
    cwd: join(IN, "helper-go"),
    env: { ...BASE_ENV, PATH: hostPath, GOCACHE: join(OUT, "cache", "go-build"), GOPATH: join(OUT, "cache", "gopath"), GOTOOLCHAIN: "local", CGO_ENABLED: "0", GOFLAGS: "-mod=mod" },
    timeout: 600_000,
  });
  const goBin = join(H, "helper-go");
  const builds = [
    { id: "rust (std only, release, lto, strip)", ok: rs.status === 0, build_ms: rs.ms, size_bytes: existsSync(rsBin) ? statSync(rsBin).size : null, stderr: rs.stderr.slice(0, 300) },
    { id: "go (std only, -s -w, CGO_ENABLED=0)", ok: go.status === 0, build_ms: go.ms, size_bytes: existsSync(goBin) ? statSync(goBin).size : null, stderr: go.stderr.slice(0, 300) },
  ];
  const conds = [{ id: "direct /usr/bin/true", run: () => timed("/usr/bin/true", []) }];
  if (builds[0].ok) conds.push({ id: "via rust helper", run: () => timed(rsBin, ["--", "/usr/bin/true"]) });
  if (builds[1].ok) conds.push({ id: "via go helper", run: () => timed(goBin, ["--", "/usr/bin/true"]) });
  const res = measure("helper", conds, { warm: 3, n: REPS });
  const out = { section: "helper", load_before: loadBefore, load_after: load(), builds, results: res };
  writeFileSync(join(OUT, "helper-summary.json"), JSON.stringify(out, null, 2));
  md(`\n## helper builds\n\n| helper | ok | size bytes | build ms (incl. toolchain start) | stderr |\n|---|---|---|---|---|\n${builds.map((b) => `| ${b.id} | ${b.ok} | ${b.size_bytes} | ${b.build_ms} | ${b.stderr.replace(/\|/g, "/")} |`).join("\n")}`);
  md(`\n## helper exec overhead (ms, harness spawnSync)\n\n${statHeader}\n${res.map(statRow).join("\n")}`);
}

// ---------------------------------------------------------------------------------------------
// Toolchain trial: the same two-package workspace driven by pnpm + Turborepo + Vitest and by Bun
// workspaces + bun test. Installs run offline from a store populated by a first online install that
// enforces the 7-day release-age floor (pnpm minimumReleaseAge, bun install.minimumReleaseAge).
function sectionToolchain() {
  const loadBefore = load();
  const WS = join(IN, "toolchain-ws");
  // Generated lockfiles never live under inputs/ (committable): their base64 integrity strings can
  // trip the repository's text sweeps. They are written to and read from out/toolchain-locks/
  // (gitignored); a fresh checkout re-resolves them under the 7-day floor on the first run.
  const LOCKS = join(OUT, "toolchain-locks");
  mkdirSync(LOCKS, { recursive: true });
  const node26dir = dirname(RT.node26.bin);
  const bunDir = dirname(RT.bun.bin);
  const PNPM = process.env.L1_PNPM ?? "/opt/homebrew/bin/pnpm";
  const env = {
    ...BASE_ENV,
    PATH: `${node26dir}:${bunDir}:/opt/homebrew/bin:/usr/bin:/bin`,
    TURBO_TELEMETRY_DISABLED: "1",
    TURBO_NO_UPDATE_NOTIFIER: "1",
    NPM_CONFIG_UPDATE_NOTIFIER: "false",
    BUN_INSTALL_CACHE_DIR: join(OUT, "cache", "bun-install"),
    CI: "1",
  };
  const pnpmStore = join(OUT, "cache", "pnpm-store");
  const pnpmCache = join(OUT, "cache", "pnpm-cache");
  // each arm gets its own copy of the workspace with its own root manifest (package.<arm>.json), so
  // the Bun arm installs no Vitest or Turborepo and the pnpm arm carries both
  const copyWs = (name, arm = name) => {
    const d = join(OUT, "ws", name);
    rmSync(d, { recursive: true, force: true });
    mkdirSync(dirname(d), { recursive: true });
    cpSync(WS, d, { recursive: true, filter: (s) => !/node_modules|\.turbo|pnpm-lock\.yaml$|bun\.lock$/.test(s) });
    copyFileSync(join(WS, `package.${arm}.json`), join(d, "package.json"));
    for (const m of ["pnpm", "bun"]) rmSync(join(d, `package.${m}.json`), { force: true });
    // drop the other arm's files so neither tool migrates the other's lockfile or workspace file
    const foreign = arm === "bun" ? ["pnpm-lock.yaml", "pnpm-workspace.yaml", "turbo.json"] : ["bun.lock", "bunfig.toml"];
    for (const f of foreign) rmSync(join(d, f), { force: true });
    // this arm's lockfile, if a previous run generated one, comes from out/toolchain-locks/
    const lock = arm === "bun" ? "bun.lock" : "pnpm-lock.yaml";
    if (existsSync(join(LOCKS, lock))) copyFileSync(join(LOCKS, lock), join(d, lock));
    return d;
  };
  const steps = [];
  const run = (label, cwd, cmd, args, timeout = 600_000) => {
    const r = timed(cmd, args, { cwd, env, timeout });
    steps.push({ label, ms: r.ms, status: r.status, stderr: r.stderr.split("\n").slice(-3).join(" ").slice(0, 300), stdout_tail: r.stdout.split("\n").slice(-4).join(" ").slice(0, 300) });
    raw("toolchain", { label, ms: r.ms, status: r.status, stdout_tail: r.stdout.slice(-400), stderr_tail: r.stderr.slice(-400) });
    return r;
  };
  // 1) resolve + populate stores (online), writing generated lockfiles to out/toolchain-locks/ if absent
  const pw = copyWs("pnpm");
  const frozenP = existsSync(join(LOCKS, "pnpm-lock.yaml"));
  run("pnpm install (populate store)", pw, PNPM, ["install", "--store-dir", pnpmStore, "--cache-dir", pnpmCache, ...(frozenP ? ["--frozen-lockfile"] : []), "--ignore-scripts"]);
  if (!frozenP && existsSync(join(pw, "pnpm-lock.yaml"))) copyFileSync(join(pw, "pnpm-lock.yaml"), join(LOCKS, "pnpm-lock.yaml"));
  const bw = copyWs("bun");
  const frozenB = existsSync(join(LOCKS, "bun.lock"));
  run("bun install (populate cache)", bw, RT.bun.bin, ["install", ...(frozenB ? ["--frozen-lockfile"] : []), "--ignore-scripts"]);
  if (!frozenB && existsSync(join(bw, "bun.lock"))) copyFileSync(join(bw, "bun.lock"), join(LOCKS, "bun.lock"));
  // Q-6 floor check: adding a version published inside the 7-day window must be refused by both
  // package managers (turbo@2.11.10 was published 2026-10-20T20:35Z). Scratch copies, then discarded.
  const young = process.env.L1_YOUNG_PKG ?? "turbo@2.11.10";
  const pf = copyWs("pnpm-floor", "pnpm");
  run(`pnpm add -D ${young} (floor check; expect refusal)`, pf, PNPM, ["add", "-D", "-w", young, "--store-dir", pnpmStore, "--cache-dir", pnpmCache, "--ignore-scripts"]);
  const bf = copyWs("bun-floor", "bun");
  run(`bun add -d ${young} (floor check; expect refusal)`, bf, RT.bun.bin, ["add", "-d", young, "--ignore-scripts"]);
  rmSync(pf, { recursive: true, force: true });
  rmSync(bf, { recursive: true, force: true });
  // 2) timed, repeated: offline frozen install from a clean tree, then the test run
  const conds = [
    { id: "pnpm install --offline --frozen-lockfile (clean node_modules)", run: () => { rmSync(join(pw, "node_modules"), { recursive: true, force: true }); for (const p of ["a", "b"]) rmSync(join(pw, "packages", p, "node_modules"), { recursive: true, force: true }); return timed(PNPM, ["install", "--offline", "--frozen-lockfile", "--store-dir", pnpmStore, "--cache-dir", pnpmCache, "--ignore-scripts"], { cwd: pw, env }); } },
    { id: "bun install --frozen-lockfile (clean node_modules, warm cache)", run: () => { rmSync(join(bw, "node_modules"), { recursive: true, force: true }); for (const p of ["a", "b"]) rmSync(join(bw, "packages", p, "node_modules"), { recursive: true, force: true }); return timed(RT.bun.bin, ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd: bw, env }); } },
    { id: "vitest run (pnpm exec, node26)", run: () => timed(PNPM, ["exec", "vitest", "run", "--globals"], { cwd: pw, env }) },
    { id: "turbo run test --force (vitest per package)", run: () => timed(PNPM, ["exec", "turbo", "run", "test", "--force", "--output-logs=none"], { cwd: pw, env }) },
    { id: "turbo run test (cache hit)", run: () => timed(PNPM, ["exec", "turbo", "run", "test", "--output-logs=none"], { cwd: pw, env }) },
    { id: "bun test (same test files)", run: () => timed(RT.bun.bin, ["test"], { cwd: bw, env }) },
  ];
  // make sure node_modules exist before the test conditions' warm-ups
  conds[0].run();
  conds[1].run();
  const res = measure("toolchain", conds, { warm: 1, n: Math.max(5, Math.floor(REPS / 4)) });
  const lockP = existsSync(join(LOCKS, "pnpm-lock.yaml")) ? sha256(join(LOCKS, "pnpm-lock.yaml")) : null;
  const lockB = existsSync(join(LOCKS, "bun.lock")) ? sha256(join(LOCKS, "bun.lock")) : null;
  const versions = {
    pnpm: timed(PNPM, ["--version"], { env }).stdout,
    turbo: timed(PNPM, ["exec", "turbo", "--version"], { cwd: pw, env }).stdout.split("\n").pop(),
    vitest: timed(PNPM, ["exec", "vitest", "--version"], { cwd: pw, env }).stdout.split("\n").pop(),
    bun: timed(RT.bun.bin, ["--version"], { env }).stdout,
  };
  const out = { section: "toolchain", load_before: loadBefore, load_after: load(), versions, lockfiles: { "pnpm-lock.yaml": lockP, "bun.lock": lockB }, setup: steps, results: res };
  writeFileSync(join(OUT, "toolchain-summary.json"), JSON.stringify(out, null, 2));
  md(`\n## toolchain setup\n\n| step | status | ms | stdout tail | stderr tail |\n|---|---|---|---|---|\n${steps.map((s) => `| ${s.label} | ${s.status} | ${s.ms} | ${s.stdout_tail.replace(/\|/g, "/")} | ${s.stderr.replace(/\|/g, "/")} |`).join("\n")}\n\nversions: ${JSON.stringify(versions)}; lockfiles: ${JSON.stringify(out.lockfiles)}`);
  md(`\n## toolchain timings (ms)\n\n${statHeader}\n${res.map(statRow).join("\n")}`);
}

const SECTIONS = { env: sectionEnv, startup: sectionStartup, sqlite: sectionSqlite, spawn: sectionSpawn, pty: sectionPty, package: sectionPackage, helper: sectionHelper, toolchain: sectionToolchain };
const started = stamp();
for (const s of ONLY) {
  if (!SECTIONS[s]) throw new Error(`unknown section ${s}`);
  console.error(`[${stamp()}] section ${s} start`);
  SECTIONS[s]();
  console.error(`[${stamp()}] section ${s} done`);
}
writeFileSync(join(OUT, `summary-${ONLY.join("+")}.md`), `# L1 spike summary (${started} → ${stamp()}; reps ${REPS}, sqlite reps ${SQLITE_REPS})\n\n${summaryMd.join("\n")}\n`);
rmSync(join(OUT, "tmp"), { recursive: true, force: true });
