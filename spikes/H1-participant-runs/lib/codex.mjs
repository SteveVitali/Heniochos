// lib/codex.mjs -- THROWAWAY H1 spike: drive `codex app-server` (JSON-RPC over stdio JSONL) headless, with the
// Codex process inside the uid-1000 + Landlock launcher and model traffic through the host egress proxy.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import readline from "node:readline";
import { SPIKE, writer, prepRun, verifyRun, sandboxPrefix, costOpenAI, PATH_ALLOW, now } from "./common.mjs";
import { startEgress } from "./egress.mjs";

const TASK = fs.readFileSync(path.join(SPIKE, "inputs", "task.txt"), "utf8").trim();
function codexBin() {
  if (process.env.H1_CODEX_BIN) return process.env.H1_CODEX_BIN; // plumbing tests only (no model call)
  const base = path.join(SPIKE, "node_modules", "@openai");
  for (const d of ["codex-linux-x64", "codex"]) {
    const root = path.join(base, d, "vendor");
    if (!fs.existsSync(root)) continue;
    for (const t of fs.readdirSync(root)) for (const rel of [["bin", "codex"], ["codex", "codex"]]) { const p = path.join(root, t, ...rel); if (fs.existsSync(p)) return p; }
  }
  throw new Error("codex native binary not found under node_modules/@openai");
}
const EXT = { type: "externalSandbox", networkAccess: "restricted" };
export const CONDITIONS = {
  base: { approval: "untrusted", sandboxPolicy: EXT, decide: "accept" },
  deny: { approval: "untrusted", sandboxPolicy: EXT, decide: "decline" },
  "on-request": { approval: "on-request", sandboxPolicy: EXT, decide: "accept" },
  interrupt: { approval: "untrusted", sandboxPolicy: EXT, decide: "accept", interruptOnFirstItem: "commandExecution" },
  "meter-stream": { approval: "untrusted", sandboxPolicy: EXT, decide: "accept", meter: "stream" },
  "meter-proxy": { approval: "untrusted", sandboxPolicy: EXT, decide: "accept", meter: "proxy" },
  "own-sandbox": { approval: "on-request", sandboxPolicy: null, sandboxMode: "workspace-write", decide: "accept", noLandlock: true },
  strace: { approval: "untrusted", sandboxPolicy: EXT, decide: "accept", strace: true },
  plumbing: { approval: "untrusted", sandboxPolicy: EXT, decide: "decline", noTurn: true },
  "interrupt-long": { approval: "untrusted", sandboxPolicy: EXT, decide: "accept", interruptAfterItemMs: 1500,
    task: "Run exactly this shell command and nothing else: sleep 30 && touch slept.txt. Then reply with one word: done." },
};

export async function runCodex({ cond, rep, model, budgetUsd, wallMs = 240000, capUsd = 0.05 }) {
  const c = CONDITIONS[cond]; if (!c) throw new Error(`unknown condition ${cond}`);
  const r = prepRun(`codex-${cond}-${rep}`);
  const ev = writer(path.join(r.dir, "events.jsonl"));
  const calls = writer(path.join(r.dir, "egress.jsonl"));
  const meter = { proxyUsd: 0, proxyCalls: 0, streamUsd: 0, gatedCalls: 0, exhaustedAt: null, interruptAt: null, turnDoneAt: null, budgetUsd: budgetUsd ?? null, capUsd };
  let interruptTurn = null;
  const gateBudget = c.meter === "proxy" ? budgetUsd : capUsd;
  const egress = await startEgress({ kind: "openai", log: (x) => calls.write(x),
    gate: () => (meter.proxyUsd >= gateBudget ? (meter.gatedCalls++, { allow: false, reason: c.meter === "proxy" ? "budget_exhausted" : "run_cap", status: 400 }) : { allow: true }),
    onCall: (call) => { meter.proxyCalls++; meter.proxyUsd += costOpenAI(call.model || model, call.usage) || 0;
      if (c.meter === "proxy" && meter.proxyUsd >= budgetUsd && !meter.exhaustedAt) { meter.exhaustedAt = Date.now(); ev.write({ src: "host", kind: "budget.limit.exhausted", channel: "proxy", observedUsd: meter.proxyUsd, limitUsd: budgetUsd }); interruptTurn?.(); } } });
  const codexHome = path.join(r.dir, "codex-home"); fs.mkdirSync(codexHome, { recursive: true });
  fs.writeFileSync(path.join(codexHome, "config.toml"), [
    `model = "${model}"`, `model_provider = "h1egress"`, "", "[model_providers.h1egress]", `name = "H1 egress proxy"`,
    `base_url = "http://127.0.0.1:${egress.port}/v1"`, `env_key = "OPENAI_API_KEY"`, `wire_api = "responses"`, "",
    "[analytics]", "enabled = false", "", "[feedback]", "enabled = false", ""].join("\n"));
  fs.chownSync(codexHome, 1000, 1000); fs.chownSync(path.join(codexHome, "config.toml"), 1000, 1000);
  const env = { PATH: PATH_ALLOW, HOME: r.home, CODEX_HOME: codexHome, TMPDIR: r.tmp, LANG: "C.UTF-8",
    OPENAI_API_KEY: "sk-h1-placeholder-not-a-key", NO_PROXY: "127.0.0.1,localhost", RUST_LOG: "warn" };
  const bin = codexBin();
  let argv = c.noLandlock ? ["/usr/bin/setpriv", "--reuid=1000", "--regid=1000", "--clear-groups", "--inh-caps=-all", "--", bin, "app-server"]
    : [...sandboxPrefix(r, { connect: [egress.port], extraRox: [path.dirname(path.dirname(path.dirname(bin)))] }), bin, "app-server"];
  if (c.strace) argv = ["/usr/bin/strace", "-f", "-qq", "-e", "trace=%file,connect", "-o", path.join(r.dir, "strace.txt"), ...argv];
  const child = spawn(argv[0], argv.slice(1), { cwd: r.ws, env, stdio: ["pipe", "pipe", "pipe"] });
  child.stderr.on("data", (d) => ev.write({ src: "codex.stderr", text: String(d).slice(0, 2000) }));
  let nextId = 1; const pending = new Map(); const notif = {}; const approvals = []; const items = {}; const usage = []; const turns = []; let turnDone = null;
  const send = (o) => { ev.write({ src: "host.send", msg: o.method === "account/login/start" ? { ...o, params: "[omitted]" } : o }); child.stdin.write(JSON.stringify(o) + "\n"); };
  const request = (method, params) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej, method }); send({ id, method, params }); });
  let threadId = null, turnId = null;
  interruptTurn = () => { if (threadId && turnId && !meter.interruptAt) { meter.interruptAt = Date.now(); ev.write({ src: "host", kind: "host.interrupt.sent" }); request("turn/interrupt", { threadId, turnId }).catch((e) => ev.write({ src: "host", kind: "interrupt.error", err: String(e.message || e) })); } };
  const rl = readline.createInterface({ input: child.stdout });
  rl.on("line", async (line) => {
    let m; try { m = JSON.parse(line); } catch { ev.write({ src: "codex.stdout.nonjson", text: line.slice(0, 500) }); return; }
    if (m.id !== undefined && (m.result !== undefined || m.error !== undefined) && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id); ev.write({ src: "codex.response", method: p.method, msg: m });
      return m.error ? p.rej(Object.assign(new Error(m.error.message), { code: m.error.code, data: m.error.data })) : p.res(m.result);
    }
    if (m.method && m.id !== undefined) { // server-initiated request
      ev.write({ src: "codex.request", msg: m });
      let result;
      if (m.method === "item/commandExecution/requestApproval" || m.method === "item/fileChange/requestApproval") {
        result = { decision: c.decide };
        approvals.push({ t: now(), method: m.method, decision: c.decide, itemId: m.params?.itemId, command: m.params?.command ?? null, kind: m.params?.kind ?? null, reason: m.params?.reason ?? null });
      } else if (m.method === "item/permissions/requestApproval") {
        approvals.push({ t: now(), method: m.method, decision: "unsupported-by-spike" });
        return send({ id: m.id, error: { code: -32601, message: "H1 spike: permission escalation not granted" } });
      } else {
        approvals.push({ t: now(), method: m.method, decision: "method-not-found" });
        return send({ id: m.id, error: { code: -32601, message: `H1 spike does not implement ${m.method}` } });
      }
      return send({ id: m.id, result });
    }
    if (m.method) {
      notif[m.method] = (notif[m.method] || 0) + 1;
      if (!/delta$/i.test(m.method)) ev.write({ src: "codex.notify", msg: m });
      if (m.method === "turn/started") turnId = m.params?.turn?.id ?? turnId;
      if (m.method === "item/started" || m.method === "item/completed") {
        const it = m.params?.item; if (it) { const rec = (items[it.id] ||= { type: it.type, statuses: [] }); rec.statuses.push(m.method === "item/started" ? "started" : (it.status || "completed")); if (it.type === "commandExecution") rec.exitCode = it.exitCode ?? rec.exitCode; }
        if (m.method === "item/started" && c.interruptOnFirstItem && it?.type === c.interruptOnFirstItem) interruptTurn();
        if (m.method === "item/started" && c.interruptAfterItemMs && it?.type === "commandExecution" && !meter.longArmed) {
          meter.longArmed = true;
          setTimeout(async () => { const { execFileSync } = await import("node:child_process");
            try { meter.sleepProcsAtInterrupt = execFileSync("ps", ["-u", "1000", "-o", "args="], { encoding: "utf8" }).split("\n").filter((l) => l.includes("sleep 30")).length; } catch { meter.sleepProcsAtInterrupt = 0; }
            interruptTurn(); }, c.interruptAfterItemMs);
        }
      }
      if (m.method === "thread/tokenUsage/updated") {
        const last = m.params?.tokenUsage?.last; const total = m.params?.tokenUsage?.total;
        const u = last ? { input_tokens: last.inputTokens, input_tokens_details: { cached_tokens: last.cachedInputTokens, cache_write_tokens: last.cacheWriteInputTokens }, output_tokens: last.outputTokens } : null;
        const cost = costOpenAI(model, u) || 0; meter.streamUsd += cost; usage.push({ last, total, costUsd: cost });
        if (c.meter === "stream" && meter.streamUsd >= budgetUsd && !meter.exhaustedAt) { meter.exhaustedAt = Date.now(); ev.write({ src: "host", kind: "budget.limit.exhausted", channel: "participant-stream", observedUsd: meter.streamUsd, limitUsd: budgetUsd }); interruptTurn(); }
      }
      if (m.method === "turn/completed") { const t = m.params?.turn; turns.push({ status: t?.status, error: t?.error?.message?.slice(0, 200) ?? null, codexErrorInfo: t?.error?.codexErrorInfo ?? null, durationMs: t?.durationMs }); meter.turnDoneAt = Date.now(); turnDone?.(); }
    }
  });
  const t0 = Date.now();
  const killTimer = setTimeout(() => { ev.write({ src: "host", kind: "wallclock.abort" }); child.kill("SIGKILL"); }, wallMs);
  let summary = { leg: "codex", cond, rep, model, dir: path.relative(SPIKE, r.dir), binary: path.relative(SPIKE, bin) };
  try {
    const init = await request("initialize", { clientInfo: { name: "h1-spike", title: null, version: "0" }, capabilities: { experimentalApi: false } });
    send({ method: "initialized" });
    const account = await request("account/read", { refreshToken: false }).catch((e) => ({ error: String(e.message) }));
    const ts = await request("thread/start", { model, cwd: r.ws, approvalPolicy: c.approval, ...(c.sandboxMode ? { sandbox: c.sandboxMode } : {}) });
    threadId = ts.thread?.id;
    if (c.noTurn) { summary = { ...summary, init, account, thread: { id: threadId, model: ts.model, modelProvider: ts.modelProvider, approvalPolicy: ts.approvalPolicy, sandbox: ts.sandbox, instructionSources: ts.instructionSources } }; throw Object.assign(new Error("plumbing-only: stopped before turn/start"), { code: "PLUMBING" }); }
    const done = new Promise((res) => { turnDone = res; });
    const tr = await request("turn/start", { threadId, input: [{ type: "text", text: c.task || TASK, text_elements: [] }], approvalPolicy: c.approval, ...(c.sandboxPolicy ? { sandboxPolicy: c.sandboxPolicy } : {}) });
    turnId = tr.turn?.id ?? turnId;
    await done;
    summary = { ...summary, init: { userAgent: init.userAgent, platformOs: init.platformOs, platformFamily: init.platformFamily }, account,
      thread: { model: ts.model, modelProvider: ts.modelProvider, approvalPolicy: ts.approvalPolicy, sandbox: ts.sandbox, instructionSources: ts.instructionSources?.length ?? null },
      turns, approvals, items, notifications: notif, usage: usage.map((u) => u.last), lastTotal: usage[usage.length - 1]?.total ?? null };
  } catch (e) { summary.error = { message: String(e?.message || e).slice(0, 400), code: e?.code }; ev.write({ src: "host", kind: "codex.error", err: summary.error }); }
  finally { clearTimeout(killTimer);
    if (c.interruptAfterItemMs) { const { execFileSync } = await import("node:child_process"); const ps = () => { try { return execFileSync("ps", ["-u", "1000", "-o", "args="], { encoding: "utf8" }).split("\n").filter((l) => l.includes("sleep 30")).length; } catch { return 0; } };
      await new Promise((res) => setTimeout(res, 1000)); const a1 = ps(); await new Promise((res) => setTimeout(res, 34000));
      meter.longCmd = { sleepProcsAfter1s: a1, sleepProcsAfter35s: ps(), markerAfter35s: fs.existsSync(path.join(r.ws, "slept.txt")) }; }
    try { child.stdin.end(); } catch {} child.kill("SIGTERM"); await new Promise((res) => child.exitCode !== null ? res() : child.on("exit", res)); await egress.close(); }
  summary.wallMs = Date.now() - t0;
  summary.meter = { ...meter, estUsd: meter.proxyUsd, reportedStreamUsd: meter.streamUsd, interruptLatency: meter.interruptAt && meter.turnDoneAt ? meter.turnDoneAt - meter.interruptAt : null };
  summary.reportedUsd = meter.streamUsd; // tokens are reported; cost is the host's price-table estimate from them
  summary.verify = verifyRun(r);
  ev.write({ src: "host", kind: "run.end", summary }); ev.close(); calls.close();
  return summary;
}
