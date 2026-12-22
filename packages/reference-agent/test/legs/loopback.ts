// LV-01's loopback-only guard (T101e; ADR-415), in `sdk`'s `test/loopback.ts` form: the job file
// (`test/lv01-job.test.ts`) imports it first, in place of `../no-network.js`. It replaces the
// `node:http`, `node:https`, `node:net` and `node:tls` entry points that open a connection with checked
// ones, and only a loopback IP literal may connect: a host name, `localhost` included, a Unix socket and
// every other address throw, and a DNS lookup of a name throws. Unlike `sdk`'s, the global `fetch` is
// kept and checked by its URL's host, since the job's transport is the saved global `fetch` (the
// engine's `fetch` binding): a request whose host is not a loopback IP literal is refused, unsent.
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";

export const NETWORK_BLOCKED =
  "an LV-01 job reached past loopback; only a loopback IP literal may be connected to";
const blocked = (): never => {
  throw new Error(NETWORK_BLOCKED);
};
const isLoopback = (host: unknown) =>
  typeof host === "string" &&
  (/^127(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/u.test(host) || host === "::1" || host === "[::1]");
type Options = Record<string, unknown>;
/** A `net`/`tls` connect call: `(port, host)` or `(options)`; a socket path or a missing host is refused. */
function socketTarget(args: readonly unknown[]): boolean {
  const [first, second] = args;
  if (typeof first === "number" || (typeof first === "string" && /^\d+$/u.test(first))) {
    return isLoopback(second);
  }
  const o = (typeof first === "object" && first !== null ? first : {}) as Options;
  return o.socket !== undefined || (o.path == null && isLoopback(o.host));
}
/** An `http`/`https` request: a URL or options, or one that brings its own checked connection. */
function requestTarget(args: readonly unknown[]): boolean {
  const [first, second] = args;
  const o = {
    ...(typeof first === "string" || first instanceof URL
      ? { hostname: new URL(first).hostname }
      : (first as Options)),
    ...(typeof second === "object" && second !== null ? (second as Options) : {}),
  };
  if (typeof o.createConnection === "function") {
    return true;
  }
  return o.socketPath === undefined && isLoopback(o.hostname ?? o.host);
}
const wrap = (module: object, name: string, allowed: (args: readonly unknown[]) => boolean) => {
  const original = (module as Record<string, (...args: unknown[]) => unknown>)[name]!;
  Object.defineProperty(module, name, {
    value: (...args: unknown[]) => (allowed(args) ? original.apply(module, args) : blocked()),
    configurable: true,
    writable: true,
  });
};
const TARGETS: readonly [object, string, (args: readonly unknown[]) => boolean][] = [
  [http, "request", requestTarget],
  [http, "get", requestTarget],
  [https, "request", requestTarget],
  [https, "get", requestTarget],
  [net, "connect", socketTarget],
  [net, "createConnection", socketTarget],
  [tls, "connect", socketTarget],
];
for (const [module, name, allowed] of TARGETS) {
  wrap(module, name, allowed);
}
// An IP literal is no name: `lookup` returns it without a resolver, and a listener's bind looks it up so.
for (const module of [dns, dns.promises]) {
  wrap(module, "lookup", (args) => net.isIP(String(args[0])) !== 0);
}
const saved = globalThis.fetch;
/** The host `fetch` is asked for: a `Request`'s URL, else the input read as one. */
const hostOf = (input: Parameters<typeof fetch>[0]) =>
  new URL(input instanceof Request ? input.url : String(input)).hostname;
globalThis.fetch = (async (input, init) =>
  isLoopback(hostOf(input)) ? saved(input, init) : blocked()) as typeof fetch;
export const GUARDED = [...TARGETS.map(([, name]) => name), "dns.lookup", "fetch"];
