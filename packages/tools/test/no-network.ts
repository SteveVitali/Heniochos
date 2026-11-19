// The no-network guard (T54, as the kernel's, context's and instructions'): every tools test file imports it
// first. It replaces the global `fetch` and the `node:http`, `node:https`, `node:net` and `node:tls` entry
// points that open a connection with functions that throw, so a test that reaches the network fails at
// once. No MCP server is started or contacted; MCP servers are configured fixture records; `surface.test.ts` holds both halves.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED =
  "a tools test reached the network; tools tests use fakes, fixture definitions and configured fixture records only";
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
