// Preload (fixture, test-only): records every module the process resolves, by URL or built-in name, in
// `globalThis.__loaded`, and replaces `fetch` with a function that counts its calls and throws. The
// boundary test runs tools-mcp under it to show which modules a connection loads, and when.
import { registerHooks } from "node:module";

const loaded = [];
registerHooks({
  resolve(specifier, context, next) {
    const r = next(specifier, context);
    loaded.push(r.url);
    return r;
  },
});
globalThis.__loaded = loaded;
globalThis.__fetches = 0;
globalThis.fetch = async () => {
  globalThis.__fetches += 1;
  throw new Error("fetch is refused under the load probe");
};

/** An in-memory interactive command speaking legacy MCP: no process, no socket. */
globalThis.__memoryExec = {
  async start() {
    let push;
    const stdout = new ReadableStream({ start: (c) => void (push = c) });
    const reply = (m) =>
      push.enqueue(new TextEncoder().encode(`${JSON.stringify({ jsonrpc: "2.0", ...m })}\n`));
    let exitResolve;
    const exit = new Promise((r) => (exitResolve = r));
    const answer = (m) => {
      if (m.method === "server/discover") {
        return reply({ id: m.id, error: { code: -32601, message: "Method not found" } });
      }
      if (m.method === "initialize") {
        return reply({
          id: m.id,
          result: {
            protocolVersion: "2025-11-25",
            capabilities: { tools: {} },
            serverInfo: { name: "memory", version: "1.0.0" },
          },
        });
      }
      if (m.method === "tools/list") {
        return reply({
          id: m.id,
          result: { tools: [{ name: "echo", inputSchema: { type: "object" } }] },
        });
      }
      if (m.id !== undefined) {
        reply({ id: m.id, result: { content: [] } });
      }
    };
    const kill = async () => {
      push.close();
      exitResolve({
        ms: 0,
        environment: { placement: "pl", exposures: [], names: [], credentialNames: [] },
        exit: { kind: "code", code: 0 },
      });
    };
    return {
      kind: "started",
      command: {
        write: async (bytes) => {
          for (const line of new TextDecoder().decode(bytes).split("\n").filter(Boolean)) {
            answer(JSON.parse(line));
          }
        },
        stdout,
        stderr: new ReadableStream({ start: (c) => c.close() }),
        exit,
        kill,
      },
    };
  },
};
