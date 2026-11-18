// lib/acp.mjs -- THROWAWAY H1 spike: a minimal generic ACP v1 client hosting claude-agent-acp, with the
// whole agent process inside the uid-1000 + Landlock launcher and credentials mediated by the egress proxy.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { Readable, Writable } from "node:stream";
import { ClientSideConnection, ndJsonStream } from "@agentclientprotocol/sdk";
import { SPIKE, writer, prepRun, verifyRun, sandboxPrefix, costAnthropic, costOpenAI, PATH_ALLOW, now } from "./common.mjs";
import { startEgress } from "./egress.mjs";

const AGENT = path.join(SPIKE, "node_modules", "@agentclientprotocol", "claude-agent-acp", "dist", "index.js");
const CODEX_NATIVE = () => { const root = path.join(SPIKE, "node_modules", "@openai", "codex-linux-x64", "vendor");
  for (const t of fs.existsSync(root) ? fs.readdirSync(root) : []) { const p = path.join(root, t, "bin", "codex"); if (fs.existsSync(p)) return p; }
  throw new Error("codex native binary not found"); };
const TASK = fs.readFileSync(path.join(SPIKE, "inputs", "task.txt"), "utf8").trim();
const GOVERNED = { settingSources: [], allowDangerouslySkipPermissions: false };
export const CONDITIONS = {
  base: { decide: "allow", meta: GOVERNED },
  deny: { decide: "deny", meta: GOVERNED },
  "hostile-default": { decide: "deny", hostile: true, meta: {} },
  "hostile-governed": { decide: "deny", hostile: true, meta: GOVERNED },
  cancel: { decide: "allow", meta: GOVERNED, cancelOnFirstToolCall: true },
  compact: { decide: "allow", meta: GOVERNED, compact: true },
  // Codex through the codex-acp wrapper (ACP v1 over Codex app-server); modes are the wrapper's own.
  "codex-base": { agent: "codex", decide: "allow", mode: "read-only" },
  "codex-deny": { agent: "codex", decide: "deny", mode: "read-only" },
  "codex-deny-nolandlock": { agent: "codex", decide: "deny", mode: "read-only", noLandlock: true },
  "negotiate-v2-off": { negotiateOnly: 2 },
  "negotiate-v2-on": { negotiateOnly: 2, v2flag: true },
  "negotiate-v2shape-off": { negotiateOnly: 2, v2shape: true },
  "negotiate-v2shape-on": { negotiateOnly: 2, v2shape: true, v2flag: true },
};

export async function runAcp({ cond, rep, model, wallMs = 240000, perRunCapUsd = 0.05 }) {
  const c = CONDITIONS[cond]; if (!c) throw new Error(`unknown condition ${cond}`);
  const r = prepRun(`acp-${cond}-${rep}`, { hostile: c.hostile });
  const ev = writer(path.join(r.dir, "events.jsonl"));
  const calls = writer(path.join(r.dir, "egress.jsonl"));
  const meter = { proxyUsd: 0, proxyCalls: 0, cancelAt: null, promptDoneAt: null };
  const isCodex = c.agent === "codex";
  const egress = await startEgress({ kind: isCodex ? "openai" : "anthropic", log: (x) => calls.write(x),
    gate: () => (meter.proxyUsd >= perRunCapUsd ? { allow: false, reason: "run_cap", status: 400 } : { allow: true }),
    onCall: (call) => { meter.proxyCalls++; meter.proxyUsd += (isCodex ? costOpenAI(call.model || model, call.usage) : costAnthropic(call.model, call.usage)) || 0; } });
  const env = { PATH: PATH_ALLOW, HOME: r.home, CLAUDE_CONFIG_DIR: r.config, TMPDIR: r.tmp, LANG: "C.UTF-8",
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${egress.port}`, ANTHROPIC_API_KEY: "sk-ant-h1-placeholder",
    DISABLE_AUTOUPDATER: "1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1", DISABLE_TELEMETRY: "1", DISABLE_ERROR_REPORTING: "1",
    NO_PROXY: "127.0.0.1,localhost", CLAUDE_AGENT_LOGS: path.join(r.dir, "agent-logs"),
    ...(c.v2flag ? { CLAUDE_AGENT_ACP_EXPERIMENTAL_V2: "1" } : {}) };
  let agentPath = AGENT;
  if (isCodex) {
    const codexHome = path.join(r.dir, "codex-home"); fs.mkdirSync(codexHome, { recursive: true });
    fs.writeFileSync(path.join(codexHome, "config.toml"), [`model = "${model}"`, `model_provider = "h1egress"`, "", "[model_providers.h1egress]",
      `name = "H1 egress proxy"`, `base_url = "http://127.0.0.1:${egress.port}/v1"`, `env_key = "OPENAI_API_KEY"`, `wire_api = "responses"`, "",
      "[analytics]", "enabled = false", "", "[feedback]", "enabled = false", ""].join("\n"));
    fs.chownSync(codexHome, 1000, 1000); fs.chownSync(path.join(codexHome, "config.toml"), 1000, 1000);
    for (const k of ["ANTHROPIC_BASE_URL", "ANTHROPIC_API_KEY", "CLAUDE_CONFIG_DIR"]) delete env[k];
    Object.assign(env, { CODEX_HOME: codexHome, OPENAI_API_KEY: "sk-h1-placeholder-not-a-key" }); // codex-acp uses its own pinned @openai/codex (0.160.1 here)
    agentPath = path.join(SPIKE, "node_modules", "@agentclientprotocol", "codex-acp", "dist", "index.js");
  }
  const argv = c.noLandlock ? ["/usr/bin/setpriv", "--reuid=1000", "--regid=1000", "--clear-groups", "--inh-caps=-all", "--", "/opt/node22/bin/node", agentPath]
    : [...sandboxPrefix(r, { connect: [egress.port] }), "/opt/node22/bin/node", agentPath];
  const child = spawn(argv[0], argv.slice(1), { cwd: r.ws, env, stdio: ["pipe", "pipe", "pipe"] });
  child.stderr.on("data", (d) => ev.write({ src: "agent.stderr", text: String(d).slice(0, 2000) }));
  const t0 = Date.now(); const agentText = []; const updates = {}; const perms = []; const toolCalls = {}; let usageUpdates = []; const notices = [];
  let summary = { leg: "acp", cond, rep, model, dir: path.relative(SPIKE, r.dir) };
  const killTimer = setTimeout(() => { ev.write({ src: "host", kind: "wallclock.abort" }); child.kill("SIGKILL"); }, wallMs);
  try {
    if (c.negotiateOnly) {
      // Raw JSON-RPC: offer protocolVersion N and record what the agent answers (no prompt, no model call).
      const params = c.v2shape ? { protocolVersion: c.negotiateOnly, info: { name: "h1-spike", version: "0" }, capabilities: {} }
        : { protocolVersion: c.negotiateOnly, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false }, clientInfo: { name: "h1-spike", version: "0" } };
      const line = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params });
      const reply = await new Promise((res, rej) => { let buf = ""; child.stdout.on("data", (d) => { buf += d; const nl = buf.indexOf("\n"); if (nl >= 0) res(JSON.parse(buf.slice(0, nl))); }); child.on("exit", (code) => rej(new Error(`agent exited ${code}`))); child.stdin.write(line + "\n"); });
      ev.write({ src: "acp.raw", reply });
      summary = { ...summary, offered: c.negotiateOnly, v2flag: !!c.v2flag, answeredProtocolVersion: reply.result?.protocolVersion ?? null, error: reply.error ?? null,
        agentInfo: reply.result?.agentInfo ?? reply.result?.info ?? null, resultKeys: Object.keys(reply.result || {}), v2shape: !!c.v2shape, capabilityKeys: Object.keys(reply.result?.agentCapabilities || {}), sessionCapabilities: Object.keys(reply.result?.agentCapabilities?.sessionCapabilities || {}), authMethods: (reply.result?.authMethods || []).map((a) => a.id) };
      return summary;
    }
    const stream = ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout));
    let conn; let sessionId; let cancelled = false;
    const client = () => ({
      async requestPermission(p) {
        const allow = c.decide === "allow";
        const opt = p.options.find((o) => o.kind === (allow ? "allow_once" : "reject_once")) || p.options.find((o) => o.kind.startsWith(allow ? "allow" : "reject"));
        const rec = { t: now(), toolCallId: p.toolCall?.toolCallId, title: p.toolCall?.title, kind: p.toolCall?.kind, options: p.options.map((o) => `${o.optionId}:${o.kind}`), chose: opt?.optionId ?? "cancelled" };
        perms.push(rec); ev.write({ src: "acp.requestPermission", ...rec, rawInput: p.toolCall?.rawInput });
        return opt ? { outcome: { outcome: "selected", optionId: opt.optionId } } : { outcome: { outcome: "cancelled" } };
      },
      async sessionUpdate(n) {
        const u = n.update; updates[u.sessionUpdate] = (updates[u.sessionUpdate] || 0) + 1;
        if (u.sessionUpdate === "agent_message_chunk" && u.content?.type === "text") agentText[agentText.length - 1] = (agentText[agentText.length - 1] || "") + u.content.text;
        if (!["agent_message_chunk", "agent_thought_chunk"].includes(u.sessionUpdate)) ev.write({ src: "acp.update", update: u });
        if (u.sessionUpdate === "tool_call" || u.sessionUpdate === "tool_call_update") {
          const tc = (toolCalls[u.toolCallId] ||= { kind: u.kind, title: u.title, statuses: [] }); if (u.status) tc.statuses.push(u.status); if (u.kind) tc.kind = u.kind;
          if (c.cancelOnFirstToolCall && !cancelled && u.sessionUpdate === "tool_call") { cancelled = true; meter.cancelAt = Date.now(); ev.write({ src: "host", kind: "host.cancel.sent" }); conn.cancel({ sessionId }); }
        }
        if (u.sessionUpdate === "usage_update") usageUpdates.push({ used: u.used, size: u.size, cost: u.cost });
        if (["notice", "compaction_update", "compaction_summary_chunk"].includes(u.sessionUpdate)) notices.push(u.sessionUpdate);
      },
      async readTextFile() { throw new Error("fs not offered"); }, async writeTextFile() { throw new Error("fs not offered"); },
    });
    conn = new ClientSideConnection(client, stream);
    const init = await conn.initialize({ protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false }, clientInfo: { name: "h1-spike", version: "0" } });
    ev.write({ src: "acp.initialize", init });
    const meta = isCodex ? undefined : { claudeCode: { options: { ...c.meta, model, maxBudgetUsd: perRunCapUsd, maxTurns: 25 } } };
    const ns = await conn.newSession({ cwd: r.ws, mcpServers: [], ...(meta ? { _meta: meta } : {}) });
    sessionId = ns.sessionId;
    if (c.mode && ns.modes?.currentModeId !== c.mode) { await conn.setSessionMode({ sessionId, modeId: c.mode }); ev.write({ src: "host", kind: "acp.setSessionMode", modeId: c.mode }); } ev.write({ src: "acp.newSession", sessionId, modes: ns.modes, models: ns.models ? { current: ns.models.currentModelId } : null });
    const prompts = c.compact
      ? ["Remember these deployment facts for later: the service codename is BLUEFIN-42 and the deployment region is eu-north-7. Reply only with 'noted'.", "/compact", "What are the service codename and the deployment region? Answer in one line."]
      : [TASK];
    const responses = [];
    for (const text of prompts) {
      agentText.push("");
      const pr = await conn.prompt({ sessionId, prompt: [{ type: "text", text }] });
      meter.promptDoneAt = Date.now(); responses.push({ stopReason: pr.stopReason, usage: pr.usage ?? null, meta: pr._meta ? Object.keys(pr._meta) : null });
      ev.write({ src: "acp.promptResponse", pr });
    }
    summary = { ...summary, init: { protocolVersion: init.protocolVersion, agentInfo: init.agentInfo, capabilityKeys: Object.keys(init.agentCapabilities || {}), sessionCapabilities: Object.keys(init.agentCapabilities?.sessionCapabilities || {}) },
      session: { currentModeId: ns.modes?.currentModeId, availableModes: (ns.modes?.availableModes || []).map((m) => m.id) }, responses, updates, perms, toolCalls,
      lastUsageUpdate: usageUpdates[usageUpdates.length - 1] ?? null, usageUpdateCount: usageUpdates.length, notices, agentText };
  } catch (e) { summary.error = { message: String(e?.message || e).slice(0, 400), code: e?.code }; ev.write({ src: "host", kind: "acp.error", err: summary.error }); }
  finally {
    clearTimeout(killTimer); try { child.stdin.end(); } catch {} setTimeout(() => child.kill("SIGTERM"), 500);
    await new Promise((res) => child.exitCode !== null ? res() : child.on("exit", res));
    await egress.close();
  }
  summary.wallMs = Date.now() - t0;
  summary.meter = { ...meter, cancelLatencyMs: meter.cancelAt && meter.promptDoneAt ? meter.promptDoneAt - meter.cancelAt : null };
  summary.verify = verifyRun(r);
  ev.write({ src: "host", kind: "run.end", summary }); ev.close(); calls.close();
  return summary;
}
