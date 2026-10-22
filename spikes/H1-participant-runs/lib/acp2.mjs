// lib/acp2.mjs -- THROWAWAY H1 spike: a raw JSON-RPC ACP v2 (draft, schema-v2.0.0-alpha.9) client leg against
// claude-agent-acp started with CLAUDE_AGENT_ACP_EXPERIMENTAL_V2=1, same box and egress broker as lib/acp.mjs.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import readline from "node:readline";
import { SPIKE, writer, prepRun, verifyRun, sandboxPrefix, costAnthropic, PATH_ALLOW, now } from "./common.mjs";
import { startEgress } from "./egress.mjs";

const AGENT = path.join(SPIKE, "node_modules", "@agentclientprotocol", "claude-agent-acp", "dist", "index.js");
const TASK = fs.readFileSync(path.join(SPIKE, "inputs", "task.txt"), "utf8").trim();
export const CONDITIONS = { base: { decide: "allow" }, deny: { decide: "deny" } };

export async function runAcp2({ cond, rep, model, wallMs = 240000, perRunCapUsd = 0.05 }) {
  const c = CONDITIONS[cond]; if (!c) throw new Error(`unknown condition ${cond}`);
  const r = prepRun(`acp2-${cond}-${rep}`);
  const ev = writer(path.join(r.dir, "events.jsonl"));
  const calls = writer(path.join(r.dir, "egress.jsonl"));
  const meter = { proxyUsd: 0, proxyCalls: 0, promptAckAt: null, idleAt: null };
  const egress = await startEgress({ kind: "anthropic", log: (x) => calls.write(x),
    onCall: (call) => { meter.proxyCalls++; meter.proxyUsd += costAnthropic(call.model, call.usage) || 0; } });
  const env = { PATH: PATH_ALLOW, HOME: r.home, CLAUDE_CONFIG_DIR: r.config, TMPDIR: r.tmp, LANG: "C.UTF-8",
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${egress.port}`, ANTHROPIC_API_KEY: "sk-ant-h1-placeholder",
    DISABLE_AUTOUPDATER: "1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1", DISABLE_TELEMETRY: "1", DISABLE_ERROR_REPORTING: "1",
    NO_PROXY: "127.0.0.1,localhost", CLAUDE_AGENT_ACP_EXPERIMENTAL_V2: "1" };
  const argv = [...sandboxPrefix(r, { connect: [egress.port] }), "/opt/node22/bin/node", AGENT];
  const child = spawn(argv[0], argv.slice(1), { cwd: r.ws, env, stdio: ["pipe", "pipe", "pipe"] });
  child.stderr.on("data", (d) => ev.write({ src: "agent.stderr", text: String(d).slice(0, 2000) }));
  let nextId = 1; const pending = new Map(); const updates = {}; const states = []; const perms = []; const toolCalls = {};
  let idleResolve = null; let sessionId = null;
  const send = (o) => { ev.write({ src: "host.send", msg: o }); child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...o }) + "\n"); };
  const request = (method, params) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej, method }); send({ id, method, params }); });
  readline.createInterface({ input: child.stdout }).on("line", (line) => {
    let m; try { m = JSON.parse(line); } catch { ev.write({ src: "agent.stdout.nonjson", text: line.slice(0, 300) }); return; }
    if (m.id !== undefined && !m.method && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); ev.write({ src: "acp2.response", method: p.method, msg: m }); return m.error ? p.rej(Object.assign(new Error(m.error.message), { code: m.error.code })) : p.res(m.result); }
    if (m.method === "session/request_permission" && m.id !== undefined) {
      const allow = c.decide === "allow"; const opts = m.params?.options || [];
      const o = opts.find((x) => x.kind === (allow ? "allow_once" : "reject_once")) || opts.find((x) => String(x.kind).startsWith(allow ? "allow" : "reject"));
      perms.push({ t: now(), title: m.params?.title, subjectKeys: Object.keys(m.params?.subject || {}), options: opts.map((x) => `${x.optionId}:${x.kind}`), chose: o?.optionId ?? "cancelled" });
      ev.write({ src: "acp2.requestPermission", msg: m });
      return send({ id: m.id, result: { outcome: o ? { outcome: "selected", optionId: o.optionId } : { outcome: "cancelled" } } });
    }
    if (m.method && m.id !== undefined) { ev.write({ src: "acp2.request.unhandled", msg: m }); return send({ id: m.id, error: { code: -32601, message: "not implemented by H1 spike" } }); }
    if (m.method === "session/update") {
      const u = m.params?.update || {}; const k = u.sessionUpdate; updates[k] = (updates[k] || 0) + 1;
      if (!/chunk$/.test(k || "")) ev.write({ src: "acp2.update", update: u });
      if (k === "state_update") { states.push({ t: now(), state: u.state, stopReason: u.stopReason ?? null }); if (u.state === "idle" && (u.stopReason || states.some((s) => s.state === "running"))) { meter.idleAt = Date.now(); idleResolve?.(); } }
      if (k === "tool_call" || k === "tool_call_update") { const id = u.toolCallId || u.id; const tc = (toolCalls[id] ||= { kind: u.kind, statuses: [] }); if (u.status) tc.statuses.push(u.status); if (u.kind) tc.kind = u.kind; }
    }
  });
  const t0 = Date.now();
  const killTimer = setTimeout(() => { ev.write({ src: "host", kind: "wallclock.abort" }); child.kill("SIGKILL"); idleResolve?.(); }, wallMs);
  let summary = { leg: "acp2", cond, rep, model, dir: path.relative(SPIKE, r.dir) };
  try {
    const init = await request("initialize", { protocolVersion: 2, info: { name: "h1-spike", version: "0" }, capabilities: {} });
    if (init.protocolVersion !== 2) throw Object.assign(new Error(`agent answered protocolVersion ${init.protocolVersion}`), { code: "NEGOTIATION" });
    const ns = await request("session/new", { cwd: r.ws, mcpServers: [], _meta: { claudeCode: { options: { settingSources: [], allowDangerouslySkipPermissions: false, model, maxBudgetUsd: perRunCapUsd, maxTurns: 25 } } } });
    sessionId = ns.sessionId;
    const idle = new Promise((res) => { idleResolve = res; });
    const pr = await request("session/prompt", { sessionId, prompt: [{ type: "text", text: TASK }] });
    meter.promptAckAt = Date.now();
    await idle;
    summary = { ...summary, init: { protocolVersion: init.protocolVersion, info: init.info, capabilityKeys: Object.keys(init.capabilities || {}) }, promptAck: pr, ackBeforeIdleMs: meter.idleAt - meter.promptAckAt, states, updates, perms, toolCalls };
  } catch (e) { summary.error = { message: String(e?.message || e).slice(0, 400), code: e?.code }; ev.write({ src: "host", kind: "acp2.error", err: summary.error }); }
  finally { clearTimeout(killTimer); try { child.stdin.end(); } catch {} setTimeout(() => child.kill("SIGTERM"), 500); await new Promise((res) => child.exitCode !== null ? res() : child.on("exit", res)); await egress.close(); }
  summary.wallMs = Date.now() - t0; summary.meter = meter; summary.verify = verifyRun(r);
  ev.write({ src: "host", kind: "run.end", summary }); ev.close(); calls.close();
  return summary;
}
