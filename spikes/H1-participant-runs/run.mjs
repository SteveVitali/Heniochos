// run.mjs -- THROWAWAY H1 spike entry point (not product code). See README.md.
// Usage (repo root): node --env-file=.env spikes/H1-participant-runs/run.mjs --leg claude --cond base --reps 3 \
//          --model claude-haiku-5-5 --batch-cap-usd 1.2 [--budget-usd 0.004]
// Secrets come only from process.env; every line written under out/ passes the redacting writer.
import fs from "node:fs";
import path from "node:path";
import { OUT, redact, now } from "./lib/common.mjs";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const leg = opt("leg"), cond = opt("cond", "base"), reps = +opt("reps", 1), model = opt("model");
const batchCap = +opt("batch-cap-usd", 0), budgetUsd = opt("budget-usd") ? +opt("budget-usd") : undefined;
const budgetTokens = opt("budget-tokens") ? +opt("budget-tokens") : undefined;
const runCap = +opt("run-cap-usd", 0.05);
if (!leg || !model || !(batchCap > 0)) { console.error("need --leg, --model and --batch-cap-usd"); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sumFile = path.join(OUT, "summary.jsonl");
let spent = 0; // running cost meter for this batch (host-measured where available)
const costOf = (s) => s.meter?.proxyUsd ?? s.meter?.estUsd ?? Math.max(0, ...(s.results || []).map((r) => r.total_cost_usd || 0));
for (let i = 1; i <= reps; i++) {
  if (spent >= batchCap) { console.log(JSON.stringify({ abort: "batch cap reached", spent, batchCap })); break; }
  let s;
  if (leg === "claude") { const { runClaude } = await import("./lib/claude.mjs"); s = await runClaude({ cond, rep: i, model, budgetUsd, perRunCapUsd: Math.min(runCap, batchCap - spent) }); }
  else if (leg === "acp") { const { runAcp } = await import("./lib/acp.mjs"); s = await runAcp({ cond, rep: i, model, budgetUsd, perRunCapUsd: Math.min(runCap, batchCap - spent) }); }
  else if (leg === "acp2") { const { runAcp2 } = await import("./lib/acp2.mjs"); s = await runAcp2({ cond, rep: i, model, budgetUsd, perRunCapUsd: Math.min(runCap, batchCap - spent) }); }
  else if (leg === "codex") { const { runCodex } = await import("./lib/codex.mjs"); s = await runCodex({ cond, rep: i, model, budgetUsd, budgetTokens, capUsd: Math.min(runCap, batchCap - spent) }); }
  else { console.error(`unknown leg ${leg}`); process.exit(2); }
  spent += costOf(s);
  s.batch = { spentSoFarUsd: spent, batchCap, at: now() };
  fs.appendFileSync(sumFile, redact(JSON.stringify(s)) + "\n");
  console.log(redact(JSON.stringify({ leg, cond, rep: i, cost: costOf(s), spent, wallMs: s.wallMs, verify: s.verify, results: (s.results || []).map((r) => [r.subtype, r.terminal_reason, r.total_cost_usd]) })));
}
console.log(JSON.stringify({ done: true, leg, cond, spent }));
