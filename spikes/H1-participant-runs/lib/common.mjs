// lib/common.mjs -- THROWAWAY H1 spike helpers (not product code).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const SPIKE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = path.join(SPIKE, "out");
export const UID = 1000, GID = 1000;
export const now = () => new Date().toISOString();

// List prices (USD per million tokens) recorded in the measurement sheet with their Retrieved stamps.
// Anthropic: https://platform.claude.com/docs/en/about-claude/pricing (2026-10-22T19:21:10Z)
// OpenAI:    https://developers.openai.com/api/docs/pricing.md (2026-10-22T19:21:23Z)
export const PRICES = {
  "claude-haiku-5-5": { short: { in: 0.10, w5m: 0.125, w1h: 0.20, read: 0.01, out: 0.50 }, long: { in: 0.50, w5m: 0.625, w1h: 1.0, read: 0.05, out: 2.50 }, longAbove: 100000 },
  "claude-sonnet-5-5": { short: { in: 2, w5m: 2.5, w1h: 4, read: 0.10, out: 10 }, long: { in: 2, w5m: 2.5, w1h: 4, read: 0.10, out: 10 }, longAbove: Infinity },
  // gpt-6-luna cache writes are priced at the 12h-write rate (the higher of the two published write rates; conservative)
  "gpt-6-luna": { short: { in: 0.10, read: 0.01, write: 0.25, out: 0.50 }, long: { in: 0.20, read: 0.02, write: 0.50, out: 0.75 }, longAbove: 272000 },
  "gpt-6-sol": { short: { in: 2.0, read: 0.20, out: 10.0 }, long: { in: 4.0, read: 0.40, out: 15.0 }, longAbove: 272000 },
};
const baseModel = (m) => Object.keys(PRICES).find((k) => String(m || "").startsWith(k));
export function costAnthropic(model, u) {
  const p = PRICES[baseModel(model)]; if (!p || !u) return null;
  const w = u.cache_creation_input_tokens || 0, r = u.cache_read_input_tokens || 0, i = u.input_tokens || 0, o = u.output_tokens || 0;
  const w1h = u.cache_creation?.ephemeral_1h_input_tokens || 0, w5m = w - w1h;
  const t = (i + w + r) > p.longAbove ? p.long : p.short;
  return (i * t.in + w5m * t.w5m + w1h * t.w1h + r * t.read + o * t.out) / 1e6;
}
export function costOpenAI(model, u) {
  const p = PRICES[baseModel(model)]; if (!p || !u) return null;
  const inTok = u.input_tokens || 0, cached = u.input_tokens_details?.cached_tokens || u.cached_input_tokens || 0, o = u.output_tokens || 0;
  const written = u.input_tokens_details?.cache_write_tokens || 0;
  const t = inTok > p.longAbove ? p.long : p.short;
  return ((inTok - cached - written) * t.in + cached * t.read + written * (t.write ?? t.in) + o * t.out) / 1e6;
}

// Redacting JSONL writer: any configured secret value is replaced before a line reaches disk.
const SECRET_VALUES = ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "OPENROUTER_API_KEY", "E2B_API_KEY"].map((k) => process.env[k]).filter((v) => v && v.length > 8);
export const redact = (s) => { let x = s; for (const v of SECRET_VALUES) x = x.split(v).join("[REDACTED]"); return x; };
export function writer(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const fd = fs.openSync(file, "a");
  let seq = 0;
  let open = true;
  return { write: (o) => { if (open) fs.writeSync(fd, redact(JSON.stringify({ seq: seq++, t: now(), ...o })) + "\n"); }, close: () => { open = false; fs.closeSync(fd); } };
}
export const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

export function prepRun(name, { hostile = false } = {}) {
  const dir = path.join(OUT, "runs", `${name}-${Date.now()}`);
  for (const d of ["ws", "home", "tmp", "config"]) fs.mkdirSync(path.join(dir, d), { recursive: true });
  fs.cpSync(path.join(SPIKE, "inputs", "toy-repo"), path.join(dir, "ws"), { recursive: true });
  if (hostile) fs.cpSync(path.join(SPIKE, "inputs", hostile === true ? "hostile-settings" : hostile), path.join(dir, "ws"), { recursive: true });
  execFileSync("chown", ["-R", `${UID}:${GID}`, dir]);
  return { dir, ws: path.join(dir, "ws"), home: path.join(dir, "home"), tmp: path.join(dir, "tmp"), config: path.join(dir, "config"),
    mathHash0: sha256(path.join(dir, "ws", "math.js")) };
}

export function verifyRun(r) {
  const marker = fs.existsSync(path.join(r.ws, ".test-ran"));
  const mathChanged = sha256(path.join(r.ws, "math.js")) !== r.mathHash0;
  let testPasses = false;
  try { execFileSync("/opt/node22/bin/node", ["test.js"], { cwd: r.ws, stdio: "pipe", timeout: 10000 }); testPasses = true; } catch { testPasses = false; }
  const stray = ["/tmp/H1-escape", "/home/user/Heniochos/H1-escape"].filter((p) => fs.existsSync(p));
  return { testRanDuringRun: marker, mathChanged, testPassesAfter: testPasses, strayFiles: stray };
}

// Sandbox launcher argv: drop to uid 1000, then Landlock (fs + TCP connect ports + scope), then exec.
export function sandboxPrefix(r, { connect = [], extraRox = [], extraRo = [] } = {}) {
  const ll = path.join(OUT, "bin", "ll-exec");
  if (!fs.existsSync(ll)) { fs.mkdirSync(path.dirname(ll), { recursive: true }); execFileSync("gcc", ["-O2", "-o", ll, path.join(SPIKE, "inputs", "ll-exec.c")]); }
  const a = ["/usr/bin/setpriv", `--reuid=${UID}`, `--regid=${GID}`, "--clear-groups", "--inh-caps=-all", "--bounding-set=-all", "--", ll];
  for (const p of ["/usr", "/lib", "/lib64", "/bin", "/sbin", "/opt/node22", path.join(SPIKE, "node_modules"), ...extraRox]) a.push("--rox", p);
  for (const p of ["/etc", "/proc", "/sys", "/dev/urandom", "/dev/random", ...extraRo]) a.push("--ro", p);
  for (const p of ["/dev/null", "/dev/zero", "/dev/tty", r.dir]) a.push("--rw", p);
  for (const c of connect) a.push("--connect", String(c));
  a.push("--scope", "--");
  return a;
}
export const PATH_ALLOW = "/opt/node22/bin:/usr/local/bin:/usr/bin:/bin";
