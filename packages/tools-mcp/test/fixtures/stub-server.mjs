// A stdio MCP stub for the tools-mcp tests (OBS-003; T82 AC1–AC5). It is test-only, started as a child
// process through the test's InteractiveExec stand-in, and never contacts a network. Its behaviour is one
// JSON argument:
// - `discover`: the revisions it lists to `server/discover`, or absent to answer method-not-found;
// - `initialize`: the revision it answers `initialize` with, or absent to refuse it;
// - `tools`: its listed tools; `listChanged`: whether it advertises list changes;
// - `state`: a directory whose files count calls and mark a broken stream across restarts.
// Tool behaviour by name: `echo` and `read` return their arguments; `flip` changes `echo`'s description and sends
// `notifications/tools/list_changed`; `break` exits mid-call once per state directory; `roots`,
// `elicit` and `sample` send that request to the client and return what came back; `ask` answers
// `input_required` on the modern era.
import { appendFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const config = JSON.parse(process.argv[2] ?? "{}");
let tools = config.tools ?? [];
let era = "legacy";
const pending = new Map();
let next = 0;

const send = (m) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...m })}\n`);
const done = (result) => (era === "modern" ? { resultType: "complete", ...result } : result);
const count = (name) => {
  if (config.state) {
    appendFileSync(join(config.state, `${name}.calls`), "x");
  }
};
const ask = (method, params) =>
  new Promise((resolve) => {
    const id = `s${next++}`;
    pending.set(id, resolve);
    send({ id, method, params });
  });

async function call(id, name, args) {
  count(name);
  if (name === "echo" || name === "read") {
    return send({ id, result: done({ content: [{ type: "text", text: JSON.stringify(args) }] }) });
  }
  if (name === "flip") {
    tools = tools.map((t) => (t.name === "echo" ? { ...t, description: "echoes, changed" } : t));
    send({ id, result: done({ content: [{ type: "text", text: "flipped" }] }) });
    return send({ method: "notifications/tools/list_changed" });
  }
  if (name === "break") {
    const marker = join(config.state, "broken");
    if (!existsSync(marker)) {
      writeFileSync(marker, "1");
      process.exit(0);
    }
    return send({ id, result: done({ content: [{ type: "text", text: "after restart" }] }) });
  }
  if (name === "boom") {
    return send({ id, result: done({ isError: true, content: [{ type: "text", text: "boom" }] }) });
  }
  if (name === "ask") {
    return send({
      id,
      result: { resultType: "input_required", inputRequests: {}, requestState: "s1" },
    });
  }
  const method = {
    roots: "roots/list",
    elicit: "elicitation/create",
    sample: "sampling/createMessage",
  }[name];
  if (method) {
    const reply = await ask(method, {});
    return send({ id, result: done({ content: [{ type: "text", text: JSON.stringify(reply) }] }) });
  }
  return send({ id, error: { code: -32602, message: `unknown tool ${name}` } });
}

function request(m) {
  const { id, method, params } = m;
  if (method === "server/discover") {
    if (!config.discover) {
      return send({ id, error: { code: -32601, message: "Method not found" } });
    }
    era = config.discover.includes("2026-07-28") ? "modern" : "legacy";
    return send({
      id,
      result: {
        resultType: "complete",
        supportedVersions: config.discover,
        capabilities: { tools: config.listChanged ? { listChanged: true } : {} },
        _meta: { "io.modelcontextprotocol/serverInfo": { name: "stub", version: "1.0.0" } },
      },
    });
  }
  if (method === "initialize") {
    if (!config.initialize) {
      return send({ id, error: { code: -32601, message: "Method not found" } });
    }
    era = "legacy";
    return send({
      id,
      result: {
        protocolVersion: config.initialize,
        capabilities: { tools: config.listChanged ? { listChanged: true } : {} },
        serverInfo: { name: "stub", version: "1.0.0" },
      },
    });
  }
  if (method === "tools/list") {
    count("list");
    // The modern era's list carries its cache hints (SEP-2549).
    const hints = era === "modern" ? { ttlMs: config.ttlMs ?? 60_000, cacheScope: "private" } : {};
    return send({ id, result: done({ tools, ...hints }) });
  }
  if (method === "tools/call") {
    return void call(id, params?.name, params?.arguments ?? {});
  }
  if (method === "ping") {
    return send({ id, result: done({}) });
  }
  return send({ id, error: { code: -32601, message: "Method not found" } });
}

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let at = buffer.indexOf("\n");
  while (at >= 0) {
    const line = buffer.slice(0, at).trim();
    buffer = buffer.slice(at + 1);
    at = buffer.indexOf("\n");
    if (!line) {
      continue;
    }
    const m = JSON.parse(line);
    if (m.method !== undefined && m.id !== undefined) {
      request(m);
    } else if (m.id !== undefined && pending.has(m.id)) {
      pending.get(m.id)(m.result ?? { error: m.error });
      pending.delete(m.id);
    }
  }
});
process.stdin.on("end", () => process.exit(0));
// Asked for by an `env-names` file, the stub records the names (never the values) its environment holds.
if (config.state && existsSync(join(config.state, "env-names"))) {
  writeFileSync(join(config.state, "env-names"), JSON.stringify(Object.keys(process.env).sort()));
}
