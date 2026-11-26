// The no-network guard (as the tools part's): every tools-mcp test file imports it
// first. It replaces the global `fetch` and the `node:http`, `node:https`, `node:net` and `node:tls` entry
// points that open a connection with functions that throw, so a test that reaches the network fails at
// once. Its stub servers are child processes on pipes, never sockets.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED =
  "a tools-mcp test reached the network; its MCP servers are local stdio stubs only";
const blocked = (): never => {
  throw new Error(NETWORK_BLOCKED);
};
const targets: readonly [object, string][] = [
  [http, "request"],
  [http, "get"],
  [https, "request"],
  [https, "get"],
  [net, "connect"],
  [net, "createConnection"],
  [tls, "connect"],
];
for (const [module, name] of targets) {
  Object.defineProperty(module, name, { value: blocked, configurable: true, writable: true });
}
globalThis.fetch = (async () => blocked()) as typeof fetch;
export const GUARDED = targets.map(([, name]) => name);
