// The no-network guard (T51, as T44's for model and T47's for egress): every kernel test file imports it
// first. It replaces the global `fetch` and the `node:http`, `node:https`, `node:net` and `node:tls` entry
// points that open a connection with functions that throw, so a test that reaches the network fails at
// once. The kernel's model, ledger and guard in tests are stand-ins; `surface.test.ts` holds both halves.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED =
  "a kernel test reached the network; kernel tests use fakes and stand-ins only";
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
