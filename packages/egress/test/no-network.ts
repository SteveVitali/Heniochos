// The no-network guard (T47, as T44's for model): every egress test file imports it first. It replaces the global
// `fetch` and the `node:http`, `node:https`, `node:net` and `node:tls` entry points that open a
// connection with functions that throw, so a test that reaches the network fails at once. The egress
// suite is pure data; the broker and name resolution are T59's. `hosts.test.ts` holds both halves: every
// test file imports this module, and each replaced entry point throws.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED = "an egress test reached the network; egress tests use data and fakes only";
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
for (const [module, name] of targets) Object.defineProperty(module, name, { value: blocked, configurable: true, writable: true });
globalThis.fetch = (async () => blocked()) as typeof fetch;
export const GUARDED = targets.map(([, name]) => name);
