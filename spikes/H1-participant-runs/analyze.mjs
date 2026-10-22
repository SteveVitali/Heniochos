// analyze.mjs -- THROWAWAY H1 spike: summarise out/summary.jsonl into the sheet's tables (markdown on stdout).
// Usage: node spikes/H1-participant-runs/analyze.mjs [--exclude-before ISO] ; prints no secrets (summaries hold none).
import fs from "node:fs";
import path from "node:path";
import { OUT, SPIKE, costOpenAI } from "./lib/common.mjs";

const rows = fs.readFileSync(path.join(OUT, "summary.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
// Re-price OpenAI-routed runs from their egress logs with the current price table (the first Codex run was metered
// before cache writes were priced at the write rate); `reportedUsd` for Codex = the final cumulative `total` priced.
const tok = (t) => t && { input_tokens: t.inputTokens, input_tokens_details: { cached_tokens: t.cachedInputTokens, cache_write_tokens: t.cacheWriteInputTokens }, output_tokens: t.outputTokens };
for (const r of rows) {
  if (!(r.leg === "codex" || (r.leg === "acp" && String(r.cond).startsWith("codex")))) continue;
  const f = path.join(SPIKE, r.dir, "egress.jsonl"); if (!fs.existsSync(f)) continue;
  const calls = fs.readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e) => /^egress.call/.test(e.event)).flatMap((e) => e.calls || []);
  const usd = calls.reduce((a, c) => a + (costOpenAI(c.model || r.model, c.usage) || 0), 0);
  r.meter = { ...(r.meter || {}), proxyUsd: usd, estUsd: usd, repriced: true };
  if (r.leg === "codex") r.reportedUsd = r.lastTotal ? costOpenAI(r.model, tok(r.lastTotal)) : 0;
}
const superseded = new Set((process.env.H1_SUPERSEDED || "").split(",").filter(Boolean)); // run dirs to drop
const live = rows.filter((r) => !superseded.has(r.dir));
const stats = (xs) => { const v = xs.filter((x) => typeof x === "number" && !Number.isNaN(x)).sort((a, b) => a - b);
  if (!v.length) return "n/a"; const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const med = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, v.length - 1));
  const f = (x) => (Math.abs(x) < 0.01 && x !== 0 ? x.toExponential(2) : +x.toFixed(4));
  return `n=${v.length} mean=${f(mean)} median=${f(med)} sd=${f(sd)} min=${f(v[0])} max=${f(v[v.length - 1])}`; };
const groups = {};
for (const r of live) (groups[`${r.leg}/${r.cond}`] ||= []).push(r);
console.log("| leg/cond | N | outcome (test ran during run / math changed / test passes after) | terminal | host cost USD (proxy) | reported cost USD | wall ms | host decisions or permission requests | interrupt or cancel latency ms | overshoot USD |");
console.log("|---|---|---|---|---|---|---|---|---|---|");
for (const [k, rs] of Object.entries(groups)) {
  const out = rs.map((r) => r.verify ? `${+!!r.verify.testRanDuringRun}/${+!!r.verify.mathChanged}/${+!!r.verify.testPassesAfter}` : "n/a").join(", ");
  const term = [...new Set(rs.map((r) => r.leg === "claude-sdk" ? r.results?.map((x) => `${x.subtype}:${x.terminal_reason}`).join("+")
    : r.leg === "acp" ? (r.responses || []).map((x) => x.stopReason).join("+") || (r.answeredProtocolVersion !== undefined ? `answered v${r.answeredProtocolVersion}${r.error ? " error " + r.error.code : ""}` : "n/a")
    : r.leg === "acp2" ? (r.states || []).filter((x) => x.state === "idle").map((x) => `idle:${x.stopReason}`).join("+") || (r.error ? `error:${r.error.code}` : "n/a")
    : r.leg === "codex" ? (r.turns || []).map((t) => `${t.status}${t.error ? ":" + t.error.slice(0, 40) : ""}`).join("+") || (r.error ? `error:${r.error.code}` : "n/a") : "n/a"))].join(" | ");
  const proxy = stats(rs.map((r) => r.meter?.proxyUsd ?? r.meter?.estUsd));
  const reported = stats(rs.map((r) => r.leg === "claude-sdk" ? Math.max(0, ...(r.results || []).map((x) => x.total_cost_usd || 0)) : r.leg === "acp" ? r.lastUsageUpdate?.cost?.amount : r.reportedUsd));
  const wall = stats(rs.map((r) => r.wallMs));
  const dec = [...new Set(rs.map((r) => (r.decisions || r.perms?.map((p) => `${p.kind ?? "v2"}:${p.chose}`) || r.approvals?.map((a) => `${a.method.replace("item/", "").replace("/requestApproval", "")}:${a.decision}`) || []).join(" ")))].join(" | ");
  const lat = stats(rs.map((r) => r.meter?.interruptLatencyMs ?? r.meter?.cancelLatencyMs ?? r.meter?.interruptLatency));
  const over = stats(rs.map((r) => r.meter?.budgetUsd !== undefined && r.meter?.budgetUsd !== null && (r.cond.includes("budget") || r.cond.includes("meter"))
    ? (r.leg === "claude-sdk" ? Math.max(0, ...(r.results || []).map((x) => x.total_cost_usd || 0)) : (r.meter.proxyUsd ?? r.meter.estUsd)) - r.meter.budgetUsd : NaN));
  console.log(`| ${k} | ${rs.length} | ${out} | ${term} | ${proxy} | ${reported} | ${wall} | ${dec} | ${lat} | ${over} |`);
}
const spent = live.concat(rows.filter((r) => superseded.has(r.dir))).reduce((a, r) => a + (r.meter?.proxyUsd ?? r.meter?.estUsd ?? 0), 0);
console.log(`\nTotal host-measured spend over all ${rows.length} recorded runs (superseded included): ${spent.toFixed(6)} USD`);
const diffs = live.filter((r) => r.leg === "claude-sdk").map((r) => Math.abs((r.meter?.proxyUsd || 0) - Math.max(0, ...(r.results || []).map((x) => x.total_cost_usd || 0))));
if (diffs.length) console.log(`Claude SDK: max |proxy - total_cost_usd| over ${diffs.length} runs = ${Math.max(...diffs).toExponential(2)} USD`);
const adiffs = live.filter((r) => r.leg === "acp" && r.lastUsageUpdate?.cost).map((r) => Math.abs((r.meter?.proxyUsd || 0) - r.lastUsageUpdate.cost.amount));
if (adiffs.length) console.log(`ACP: max |proxy - last usage_update.cost| over ${adiffs.length} runs = ${Math.max(...adiffs).toExponential(2)} USD`);
