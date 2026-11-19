// The no-live-calls guard (T44; a copy for the satellite, T45): every model-aisdk test file imports it first. It replaces the global
// `fetch` and the `node:http`, `node:https`, `node:net` and `node:tls` entry points that open a
// connection with functions that throw, so a test that reaches past its injected fake transport
// fails at once instead of calling a provider. A test in `guard.test.ts` holds both halves: every
// test file imports this module, and each replaced entry point throws.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED = "a model test reached the network; inject a fake fetch";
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
