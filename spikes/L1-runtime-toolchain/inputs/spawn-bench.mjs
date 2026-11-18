// L1 child-process spawn latency, measured inside the runtime under test.
// Usage: <runtime> spawn-bench.mjs [--k 100] [--api node-async|node-sync|bun|deno]
// Spawns /usr/bin/true K times sequentially and prints per-spawn latency statistics (ms) as JSON.
import { spawn, spawnSync } from "node:child_process";

const argv = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : dflt;
};
const K = Number(opt("k", 100));
const api = opt("api", "node-async");
const CMD = "/usr/bin/true";
const env = { PATH: "/usr/bin:/bin" };

const once = {
  "node-async": () =>
    new Promise((resolve, reject) => {
      const c = spawn(CMD, [], { stdio: "ignore", env });
      c.on("error", reject);
      c.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`exit ${code}`))));
    }),
  "node-sync": async () => {
    const r = spawnSync(CMD, [], { stdio: "ignore", env });
    if (r.status !== 0) throw new Error(`exit ${r.status}`);
  },
  bun: async () => {
    const p = globalThis.Bun.spawn([CMD], { stdio: ["ignore", "ignore", "ignore"], env });
    const code = await p.exited;
    if (code !== 0) throw new Error(`exit ${code}`);
  },
  deno: async () => {
    const r = await new globalThis.Deno.Command(CMD, { stdout: "null", stderr: "null", env, clearEnv: true }).output();
    if (r.code !== 0) throw new Error(`exit ${r.code}`);
  },
}[api];
if (!once) throw new Error(`unknown api ${api}`);

const xs = [];
for (let k = 0; k < K; k++) {
  const t = performance.now();
  await once();
  xs.push(performance.now() - t);
}
xs.sort((a, b) => a - b);
const q = (p) => xs[Math.min(xs.length - 1, Math.floor(p * xs.length))];
const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
console.log(
  JSON.stringify({
    api,
    k: K,
    median_ms: +q(0.5).toFixed(3),
    p95_ms: +q(0.95).toFixed(3),
    mean_ms: +mean.toFixed(3),
    min_ms: +xs[0].toFixed(3),
    max_ms: +xs[xs.length - 1].toFixed(3),
  }),
);
