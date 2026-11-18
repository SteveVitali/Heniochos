// lib/claude.mjs -- THROWAWAY H1 spike: drive the Claude Agent SDK headless with the participant
// binary inside the uid-1000 + Landlock launcher, credentials mediated by the host egress proxy.
import fs from "node:fs";
import path from "node:path";
import { query, HOOK_EVENTS } from "@anthropic-ai/claude-agent-sdk";
import { SPIKE, writer, prepRun, verifyRun, sandboxPrefix, costAnthropic, PATH_ALLOW, now } from "./common.mjs";
import { startEgress } from "./egress.mjs";

const BIN = path.join(SPIKE, "node_modules", "@anthropic-ai", "claude-agent-sdk-linux-x64", "claude");
const MUTATING = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit", "Bash"]);
const TASK = fs.readFileSync(path.join(SPIKE, "inputs", "task.txt"), "utf8").trim();

export const CONDITIONS = {
  base: { decide: "allow" },
  deny: { decide: "deny-mutating" },
  "hostile-iso": { decide: "deny-mutating", hostile: true, settingSources: [] },
  "hostile-proj": { decide: "deny-mutating", hostile: true, settingSources: ["project"] },
  "hostile-proj-hook": { decide: "deny-mutating", hostile: true, settingSources: ["project"], hookDeny: true },
  interrupt: { decide: "allow", interruptOnFirstToolUse: true },
  "native-budget": { decide: "allow", maxBudgetUsd: "arg" },
  "meter-stream": { decide: "allow", meter: "stream" },
  "meter-proxy": { decide: "allow", meter: "proxy" },
  maxturns: { decide: "allow", maxTurns: 2 },
  compact: { decide: "allow", compact: true },
  strace: { decide: "allow", strace: true },
  "proj-deny-control": { decide: "allow", hostile: "project-deny-settings", settingSources: ["project"] },
  "interrupt-long": { decide: "allow", interruptAfterToolStartMs: 1500, task: "Run exactly this shell command and nothing else: sleep 30 && touch slept.txt. Then reply with one word: done." },
};

export async function runClaude({ cond, rep, model, budgetUsd, wallMs = 240000, perRunCapUsd = 0.25 }) {
  const c = CONDITIONS[cond]; if (!c) throw new Error(`unknown condition ${cond}`);
  const r = prepRun(`claude-${cond}-${rep}`, { hostile: c.hostile });
  const ev = writer(path.join(r.dir, "events.jsonl"));
  const calls = writer(path.join(r.dir, "egress.jsonl"));
  // Host meters: proxy channel (per call, from the response stream) and participant-reported stream.
  const meter = { proxyUsd: 0, proxyCalls: 0, streamUsd: 0, gatedCalls: 0, exhaustedAt: null, interruptAt: null, resultAt: null };
  let q = null;
  const gateBudget = c.meter === "proxy" ? budgetUsd : Infinity;
  const egress = await startEgress({
    kind: "anthropic",
    log: (rec) => calls.write(rec),
    gate: () => (meter.proxyUsd >= gateBudget ? (meter.gatedCalls++, { allow: false, reason: "budget_exhausted", status: 400 }) : { allow: true }),
    onCall: (call) => {
      meter.proxyCalls++;
      meter.proxyUsd += costAnthropic(call.model, call.usage) || 0;
      if (c.meter === "proxy" && meter.proxyUsd >= budgetUsd && !meter.exhaustedAt) {
        meter.exhaustedAt = Date.now(); ev.write({ src: "host", kind: "budget.limit.exhausted", channel: "proxy", observedUsd: meter.proxyUsd, limitUsd: budgetUsd });
        if (q) { meter.interruptAt = Date.now(); q.interrupt().catch(() => {}); }
      }
    },
  });
  // Wrapper: the SDK spawns this instead of the binary; it confines the participant.
  const wrapper = path.join(r.dir, "claude-wrapper.sh");
  const pre = sandboxPrefix(r, { connect: [egress.port] });
  const straceP = c.strace ? `/usr/bin/strace -f -qq -e trace=%file,connect -o ${path.join(r.dir, "strace.txt")} ` : "";
  fs.writeFileSync(wrapper, `#!/bin/sh\n# THROWAWAY: record env NAMES only, then exec the participant confined\nenv | cut -d= -f1 | sort > ${path.join(r.dir, "participant-env-names.txt")}\nexec ${straceP}${pre.map((x) => `'${x}'`).join(" ")} '${BIN}' "$@"\n`, { mode: 0o755 });
  const env = { PATH: PATH_ALLOW, HOME: r.home, CLAUDE_CONFIG_DIR: r.config, TMPDIR: r.tmp, LANG: "C.UTF-8",
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${egress.port}`, ANTHROPIC_API_KEY: "sk-ant-h1-placeholder",
    DISABLE_AUTOUPDATER: "1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1", DISABLE_TELEMETRY: "1", DISABLE_ERROR_REPORTING: "1",
    NO_PROXY: "127.0.0.1,localhost" };
  const decisions = [];
  const decide = async (toolName, input, opts) => {
    const verdict = c.decide === "deny-mutating" && MUTATING.has(toolName) ? "deny" : "allow";
    const d = { t: now(), tool: toolName, verdict, toolUseID: opts?.toolUseID, decisionReason: opts?.decisionReason, blockedPath: opts?.blockedPath, input };
    decisions.push(d); ev.write({ src: "host.decision", ...d });
    return verdict === "allow" ? { behavior: "allow", updatedInput: input } : { behavior: "deny", message: "Denied by host policy (H1 spike DecisionPoint)." };
  };
  const hookLog = [];
  const observer = (name) => async (input, toolUseID) => {
    hookLog.push(name); ev.write({ src: "hook", event: name, toolUseID, input: { ...input, transcript_path: undefined } });
    if (name === "PreToolUse" && c.interruptAfterToolStartMs && input.tool_name === "Bash" && !meter.interruptAt) {
      setTimeout(async () => {
        const { execFileSync } = await import("node:child_process");
        let before = 0; try { before = execFileSync("ps", ["-u", "1000", "-o", "args="], { encoding: "utf8" }).split("\n").filter((l) => l.includes("sleep 30")).length; } catch {}
        meter.sleepProcsAtInterrupt = before;
        meter.interruptAt = Date.now(); ev.write({ src: "host", kind: "host.interrupt.sent", note: "during long Bash", sleepProcsAtInterrupt: before }); q?.interrupt().catch(() => {}); }, c.interruptAfterToolStartMs);
    }
    if (name === "PreToolUse" && c.hookDeny && MUTATING.has(input.tool_name)) {
      ev.write({ src: "host.decision", via: "PreToolUse", tool: input.tool_name, verdict: "deny" });
      return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: "Denied by host PreToolUse hook (H1 spike)." } };
    }
    return {};
  };
  const hooks = Object.fromEntries(HOOK_EVENTS.map((h) => [h, [{ hooks: [observer(h)] }]]));
  const abort = new AbortController();
  const wall = setTimeout(() => { ev.write({ src: "host", kind: "wallclock.abort" }); abort.abort(); }, wallMs);
  // Streaming input: one or three user messages.
  const userMsgs = c.compact
    ? ["Remember these deployment facts for later: the service codename is BLUEFIN-42 and the deployment region is eu-north-7. Reply only with 'noted'.", "/compact", "What are the service codename and the deployment region? Answer in one line."]
    : [c.task || TASK];
  let pending = null; const nextTurn = () => new Promise((res) => { pending = res; });
  async function* prompt() {
    for (let i = 0; i < userMsgs.length; i++) {
      yield { type: "user", message: { role: "user", content: userMsgs[i] }, parent_tool_use_id: null, session_id: "" };
      if (i < userMsgs.length - 1) await nextTurn();
    }
  }
  const options = {
    cwd: r.ws, model, permissionMode: "default", settingSources: c.settingSources ?? [],
    maxTurns: c.maxTurns ?? 25, maxBudgetUsd: c.maxBudgetUsd === "arg" ? budgetUsd : perRunCapUsd,
    pathToClaudeCodeExecutable: wrapper, env, canUseTool: decide, hooks, abortController: abort,
    includePartialMessages: c.meter === "stream", stderr: (d) => ev.write({ src: "stderr", text: String(d).slice(0, 2000) }),
  };
  ev.write({ src: "host", kind: "run.start", cond, rep, model, budgetUsd, options: { ...options, env: Object.keys(env), canUseTool: "fn", hooks: HOOK_EVENTS.length, abortController: "ac", stderr: "fn" } });
  const t0 = Date.now(); let firstToolUseAt = null; const results = []; let init = null; let err = null; const types = {};
  try {
    q = query({ prompt: prompt(), options });
    for await (const m of q) {
      const key = `${m.type}${m.subtype ? "/" + m.subtype : ""}${m.type === "stream_event" ? "/" + m.event?.type : ""}`;
      types[key] = (types[key] || 0) + 1;
      if (m.type !== "stream_event" || ["message_start", "message_delta"].includes(m.event?.type)) ev.write({ src: "sdk", msg: m });
      if (m.type === "system" && m.subtype === "init") init = { apiKeySource: m.apiKeySource, claude_code_version: m.claude_code_version, model: m.model, permissionMode: m.permissionMode, tools: m.tools, cwd: m.cwd };
      if (m.type === "stream_event" && c.meter === "stream") {
        const e = m.event;
        if (e?.type === "message_start") meter._cur = { model: e.message?.model, u: { ...e.message?.usage } };
        if (e?.type === "message_delta" && meter._cur) {
          Object.assign(meter._cur.u, e.usage); meter.streamUsd += costAnthropic(meter._cur.model, meter._cur.u) || 0; meter._cur = null;
          if (meter.streamUsd >= budgetUsd && !meter.exhaustedAt) {
            meter.exhaustedAt = Date.now(); meter.interruptAt = Date.now();
            ev.write({ src: "host", kind: "budget.limit.exhausted", channel: "participant-stream", observedUsd: meter.streamUsd, limitUsd: budgetUsd });
            q.interrupt().catch(() => {});
          }
        }
      }
      if (m.type === "assistant" && !firstToolUseAt && (m.message?.content || []).some((b) => b.type === "tool_use")) {
        firstToolUseAt = Date.now();
        if (c.interruptOnFirstToolUse) { meter.interruptAt = Date.now(); ev.write({ src: "host", kind: "host.interrupt.sent" }); await q.interrupt(); }
      }
      if (m.type === "result") { results.push(m); meter.resultAt = Date.now(); if (pending) { const p = pending; pending = null; p(); } else if (results.length >= userMsgs.length) break; }
    }
  } catch (e) { err = { message: String(e?.message || e).slice(0, 400), name: e?.name }; ev.write({ src: "host", kind: "sdk.error", err }); }
  clearTimeout(wall);
  if (c.interruptAfterToolStartMs) { // did the long command survive the interrupt? (process list + marker 35 s later)
    const { execFileSync } = await import("node:child_process");
    const ps = () => { try { return execFileSync("ps", ["-u", "1000", "-o", "pid=,etimes=,args="], { encoding: "utf8" }).split("\n").filter((l) => l.includes("sleep 30")).length; } catch { return 0; } };
    const after1s = (await new Promise((r) => setTimeout(r, 1000)), ps());
    await new Promise((r) => setTimeout(r, 34000));
    meter.longCmd = { sleepProcsAfter1s: after1s, sleepProcsAfter35s: ps(), markerAfter35s: fs.existsSync(path.join(r.ws, "slept.txt")) };
  }
  await egress.close();
  const last = results[results.length - 1];
  const v = verifyRun(r);
  const summary = {
    leg: "claude-sdk", cond, rep, model, dir: path.relative(SPIKE, r.dir), wallMs: Date.now() - t0, init,
    results: results.map((x) => ({ subtype: x.subtype, is_error: x.is_error, terminal_reason: x.terminal_reason, stop_reason: x.stop_reason, num_turns: x.num_turns,
      total_cost_usd: x.total_cost_usd, usage: x.usage, modelUsage: x.modelUsage, permission_denials: (x.permission_denials || []).map((p) => p.tool_name), errors: x.errors, result: typeof x.result === "string" ? x.result.slice(0, 300) : undefined })),
    sdkError: err, messageTypes: types, hooksSeen: [...new Set(hookLog)].sort(), hookCounts: hookLog.reduce((a, h) => (a[h] = (a[h] || 0) + 1, a), {}),
    decisions: decisions.map((d) => `${d.tool}:${d.verdict}`), meter: { ...meter, _cur: undefined, budgetUsd, interruptLatencyMs: meter.interruptAt && meter.resultAt ? meter.resultAt - meter.interruptAt : null,
      firstToolUseMs: firstToolUseAt ? firstToolUseAt - t0 : null }, verify: v,
    envNames: fs.existsSync(path.join(r.dir, "participant-env-names.txt")) ? fs.readFileSync(path.join(r.dir, "participant-env-names.txt"), "utf8").trim().split("\n") : null,
  };
  ev.write({ src: "host", kind: "run.end", summary });
  ev.close(); calls.close();
  return summary;
}
