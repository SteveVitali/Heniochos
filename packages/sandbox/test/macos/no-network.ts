// The no-network guard (as context's and the kernel's): every test file of the macOS backend imports it
// first. It replaces the global `fetch`, the resolver's queries (`dns.resolve`; `listen` itself looks a host up, so `lookup` stays) and the `node:http`, `node:https`, `node:net`
// and `node:tls` entry points that open a connection with functions that throw, so no test process dials
// anything. A test may still listen on loopback (`net.createServer`) for a sandboxed command to dial, and
// those commands dial only the loopback ports and socket paths the test opened; `surface.test.ts` holds it.
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED =
  "a macOS backend test reached the network from its own process; only sandboxed commands dial, and only loopback listeners the test opened";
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
  [dns, "resolve"],
];
for (const [module, name] of targets) {
  Object.defineProperty(module, name, { value: blocked, configurable: true, writable: true });
}
globalThis.fetch = (async () => blocked()) as typeof fetch;
export const GUARDED = targets.map(([, name]) => name);
