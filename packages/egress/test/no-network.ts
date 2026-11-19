// The no-network guard (T47; narrowed by T59 for the broker, BM-TEST-01): every egress test file imports it
// first, and every child a test forks imports it too. It replaces the global `fetch` and the
// `node:http`, `node:https`, `node:net` and `node:tls` entry points that open a connection with
// checked ones: only a loopback IP literal, a Unix socket inside a directory a test registered with
// `allowSocketDir`, or a TLS or HTTP layer over a connection already made that way may connect. Any
// other target, a host name such as `localhost` included, throws, and so does every `dns.lookup` of a
// name and every `dns.resolve*` (callback and promise forms): the broker's tests resolve names only through SD-190's
// resolver stub, which never calls DNS. `hosts.test.ts` holds both halves.
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED =
  "an egress test reached the network; egress tests use loopback and fakes only";
const blocked = (): never => {
  throw new Error(NETWORK_BLOCKED);
};
const dirs = new Set<string>();
/** Lets Unix sockets inside `dir` (a test's own temporary directory) connect. */
export const allowSocketDir = (dir: string): void =>
  void dirs.add(dir.endsWith("/") ? dir : `${dir}/`);
const loopback = (h: unknown) =>
  typeof h === "string" &&
  (/^127(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/u.test(h) || h === "::1" || h === "[::1]");
const socketAllowed = (p: unknown) =>
  typeof p === "string" && !p.includes("/../") && [...dirs].some((d) => p.startsWith(d));
type Opts = Record<string, unknown>;
/** Whether a `net`/`tls` connect call reaches only an allowed target: `(port[, host])`, `(path)` or `(options)`. */
function socketTarget(args: readonly unknown[]): boolean {
  const [a, b] = args;
  if (typeof a === "number" || (typeof a === "string" && /^\d+$/u.test(a))) {
    return loopback(typeof b === "string" ? b : "localhost");
  }
  if (typeof a === "string") {
    return socketAllowed(a);
  }
  const o = (a ?? {}) as Opts;
  if (o.socket !== undefined) {
    return true;
  }
  return typeof o.path === "string" ? socketAllowed(o.path) : loopback(o.host ?? "localhost");
}
/** Whether an `http`/`https` request reaches only an allowed target: a URL, options, or a delegated connection. */
function requestTarget(args: readonly unknown[]): boolean {
  const [a, b] = args;
  const o = {
    ...(typeof a === "string" || a instanceof URL
      ? { hostname: new URL(a).hostname }
      : (a as Opts)),
    ...(typeof b === "object" && b !== null && typeof b !== "function" ? (b as Opts) : {}),
  };
  if (typeof o.createConnection === "function") {
    return true;
  }
  return typeof o.socketPath === "string"
    ? socketAllowed(o.socketPath)
    : loopback(o.hostname ?? o.host ?? "localhost");
}
const wrap = (module: object, name: string, allowed: (args: readonly unknown[]) => boolean) => {
  const original = (module as Record<string, (...args: unknown[]) => unknown>)[name]!;
  Object.defineProperty(module, name, {
    value: (...args: unknown[]) => (allowed(args) ? original.apply(module, args) : blocked()),
    configurable: true,
    writable: true,
  });
};
const targets: readonly [object, string, (args: readonly unknown[]) => boolean][] = [
  [http, "request", requestTarget],
  [http, "get", requestTarget],
  [https, "request", requestTarget],
  [https, "get", requestTarget],
  [net, "connect", socketTarget],
  [net, "createConnection", socketTarget],
  [tls, "connect", socketTarget],
];
for (const [module, name, allowed] of targets) {
  wrap(module, name, allowed);
}
// An IP literal is not a name: `lookup` returns it without a resolver (a listener's bind looks its address up so).
const RESOLVERS = /^(?:lookup|lookupService|resolve[A-Za-z0-9]*|reverse)$/u;
for (const module of [dns, dns.promises]) {
  for (const name of Object.keys(module).filter((n) => RESOLVERS.test(n))) {
    if (name === "lookup") {
      wrap(module, name, (args) => net.isIP(String(args[0])) !== 0);
    } else {
      Object.defineProperty(module, name, { value: blocked, configurable: true, writable: true });
    }
  }
}
globalThis.fetch = (async () => blocked()) as typeof fetch;
export const GUARDED = [...targets.map(([, name]) => name), "dns.lookup", "dns.resolve*", "fetch"];
