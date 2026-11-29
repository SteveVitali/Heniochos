// The no-network guard (T94, as the kernel's (T51) and the model's (T44)): every new sdk test file imports it
// first. It replaces the global `fetch` and the `node:http`, `node:https`, `node:net` and `node:tls` entry
// points that open a connection with functions that throw, so a test that reaches the network fails at
// once. The sdk's model calls in tests replay synthetic exchanges through an injected fetch.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED =
  "an sdk test reached the network; sdk tests replay synthetic exchanges only";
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
