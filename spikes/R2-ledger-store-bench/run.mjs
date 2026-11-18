// THROWAWAY R2 spike orchestrator. Runs every condition in inputs/conditions.json: one warm-up (discarded,
// counted) plus --reps replicates, each in a fresh process on a fresh store; concurrent conditions start W
// writer processes against one store. Raw JSON lines go to out/raw.jsonl; summarize.mjs builds the tables.
//   node spikes/R2-ledger-store-bench/run.mjs [--reps 5] [--only id1,id2] [--checks-only]
import { spawnSync, spawn } from "node:child_process";
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir, cpus, totalmem, loadavg, release, platform, arch } from "node:os";

const HERE = dirname(fileURLToPath(import.meta.url));
const IN = join(HERE, "inputs");
const OUT = join(HERE, "out");
mkdirSync(OUT, { recursive: true });
const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i < 0 ? d : process.argv[i + 1];
};
const REPS = Number(arg("reps", 5));
const ONLY = arg("only", null)?.split(",");
const CHECKS_ONLY = process.argv.includes("--checks-only");
const TOOLS = process.env.R2_TOOLS ?? join(homedir(), "heniochos-audits/_tools/R2");
const DATA = process.env.R2_DATA ?? join(TOOLS, "data");
const NODES = {
  node26: process.env.R2_NODE26 ?? join(TOOLS, "node-v26.12.0-linux-x64/bin/node"),
  node24: process.env.R2_NODE24 ?? join(TOOLS, "node-v24.22.0-linux-x64/bin/node"),
  node22: process.env.R2_NODE22 ?? "/opt/node22/bin/node",
};
const WORKLOAD = join(IN, "workload.json");
const conds = JSON.parse(readFileSync(join(IN, "conditions.json"), "utf8")).conditions.filter((c) => !ONLY || ONLY.includes(c.id));
const stamp = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const raw = (o) => appendFileSync(join(OUT, "raw.jsonl"), JSON.stringify(o) + "\n");
// child processes get an explicit environment allowlist (CONVENTIONS §9.3); no secrets are needed
const childEnv = { PATH: process.env.PATH, HOME: process.env.HOME, R2_PG_PORT: process.env.R2_PG_PORT ?? "55432", NODE_NO_WARNINGS: "0" };

function env() {
  const v = (bin, a) => {
    const r = spawnSync(bin, a, { encoding: "utf8", env: childEnv });
    return (r.stdout || r.stderr || "").trim().split("\n")[0];
  };
  const e = {
    at: stamp(),
    host: { platform: platform(), arch: arch(), kernel: release(), cpus: cpus().length, cpu_model: cpus()[0]?.model, mem_bytes: totalmem(), loadavg: loadavg() },
    runtimes: Object.fromEntries(Object.entries(NODES).map(([k, p]) => [k, existsSync(p) ? v(p, ["-e", "const {DatabaseSync}=require('node:sqlite');process.stdout.write(process.version+' sqlite '+new DatabaseSync(':memory:').prepare('select sqlite_version() v').get().v)"]) : "absent"])),
    postgres: v("/usr/lib/postgresql/16/bin/postgres", ["--version"]),
    pg_package: JSON.parse(readFileSync(join(HERE, "node_modules/pg/package.json"), "utf8")).version,
    lockfile_sha256: sha(join(HERE, "package-lock.json")),
    inputs_sha256: { "workload.json": sha(WORKLOAD), "conditions.json": sha(join(IN, "conditions.json")) },
    code_sha256: Object.fromEntries(["run.mjs", "bench.mjs", "summarize.mjs", "lib/canon.mjs", "lib/workload.mjs", "lib/encode.mjs", "lib/store-sqlite.mjs", "lib/store-pg.mjs", "lib/store-jsonl.mjs"].map((f) => [f, sha(join(HERE, f))])),
  };
  return e;
}

function runBench(c, rep, extra = []) {
  const node = NODES[c.node ?? "node26"];
  const r = spawnSync(node, [join(HERE, "bench.mjs"), "--cond", JSON.stringify(c), "--rep", String(rep), "--workload", WORKLOAD, "--data", DATA, ...extra], { encoding: "utf8", env: childEnv, maxBuffer: 256 * 1024 * 1024, timeout: 15 * 60 * 1000 });
  if (r.status !== 0) return { error: (r.stderr || String(r.error)).split("\n").slice(0, 6).join(" | ") };
  return JSON.parse(r.stdout.trim().split("\n").pop());
}

async function runConc(c, rep) {
  const node = NODES[c.node ?? "node26"];
  const setup = runBench(c, rep);
  if (setup.error) return setup;
  const start = performance.timeOrigin + performance.now() + 800;
  const outs = await Promise.all(
    Array.from({ length: c.conc }, (_, i) =>
      new Promise((res) => {
        const p = spawn(node, [join(HERE, "bench.mjs"), "--cond", JSON.stringify(c), "--rep", String(rep), "--workload", WORKLOAD, "--data", DATA, "--worker", String(i), "--start-ms", String(start)], { env: childEnv });
        let s = "";
        let er = "";
        p.stdout.on("data", (d) => (s += d));
        p.stderr.on("data", (d) => (er += d));
        p.on("close", (code) => res(code === 0 ? JSON.parse(s.trim().split("\n").pop()) : { error: er.split("\n").slice(0, 4).join(" | ") }));
      }),
    ),
  );
  if (outs.some((o) => o.error)) return { error: outs.find((o) => o.error).error };
  const w0 = Math.min(...outs.map((o) => o.w0));
  const w1 = Math.max(...outs.map((o) => o.w1));
  const events = outs.reduce((a, o) => a + o.events, 0);
  const commits = outs.reduce((a, o) => a + o.commits, 0);
  const lat = outs.flatMap((o) => o.lat_us).sort((a, b) => a - b);
  const q = (p) => +lat[Math.min(lat.length - 1, Math.ceil(p * lat.length) - 1)].toFixed(2);
  return { cond: c.id, rep, conc: c.conc, settings: setup.settings, write: { events, commits, wall_ms: +(w1 - w0).toFixed(1), events_per_s: Math.round(events / ((w1 - w0) / 1000)), commits_per_s: Math.round(commits / ((w1 - w0) / 1000)), commit_us: { n: lat.length, p50: q(0.5), p90: q(0.9), p99: q(0.99), max: +lat[lat.length - 1].toFixed(2) }, per_worker_ms: outs.map((o) => +o.ms.toFixed(1)) } };
}

const started = stamp();
const E = env();
raw({ section: "env", started, ...E });
console.log(`R2 spike ${started}: ${conds.length} conditions x (1 warm-up + ${REPS}); data ${DATA}`);
for (const c of conds) {
  if (c.checks) {
    const r = runBench(c, 0, ["--checks"]);
    raw({ section: "checks", cond: c.id, at: stamp(), ...r });
    console.log(`checks ${c.id}: ${JSON.stringify(r.results ?? r.error)}`);
  }
  if (CHECKS_ONLY) continue;
  for (let rep = 0; rep <= REPS; rep++) {
    const t = stamp();
    const r = c.conc > 1 ? await runConc(c, rep) : runBench(c, rep);
    raw({ section: "bench", cond: c.id, rep, warmup: rep === 0, at: t, loadavg: loadavg(), ...r });
    const w = r.write;
    console.log(`${c.id} rep ${rep}${rep === 0 ? " (warm-up)" : ""}: ${r.error ? "ERROR " + r.error : `${w.events} ev, ${w.commits_per_s} commits/s, p50 ${w.commit_us.p50} us, p99 ${w.commit_us.p99} us`}`);
  }
}
raw({ section: "end", started, finished: stamp() });
console.log(`done ${stamp()}`);
