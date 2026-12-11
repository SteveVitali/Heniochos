// T96b AC3's network denial, in T95c's `denial.mjs` form: the headless child loads it by `--import`,
// before any other module. T95c's denial names the helpers by their path in its packed box; this
// child runs the package's built entry from the worktree, so each helper the target manifest names is
// known by its realpath there, the path `sdk` forks it from.
// - **Network.** `http`, `https`, `net`, `tls`, `dns` and `fetch` are patched: every attempt is blocked
//   (it throws, or `fetch` rejects, with `ERR_T96B_DENIED`) and recorded.
// - **Processes.** `child_process` is patched: each process started is recorded with its pid, and only
//   a named helper (the sidecar's fork) is passed.
// - **Named imports** see the patches through `syncBuiltinESMExports()`.
// The record is `globalThis[Symbol.for("heniochos.t96b.denial")]`: `{ attempts, processes }`.
import childProcess from "node:child_process";
import dns from "node:dns";
import { realpathSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import net from "node:net";
import tls from "node:tls";
import { fileURLToPath } from "node:url";
// The built target manifest, by a literal specifier: the module imports nothing.
import { TARGET_DECLARATION } from "../../dist/target-manifest.js";

const modules = new URL("../../node_modules/", import.meta.url);
const HELPERS = new Map(
  TARGET_DECLARATION.helpers.map(({ helper }) => [
    helper.startsWith("/") ? helper : realpathSync(fileURLToPath(new URL(helper, modules))),
    helper,
  ]),
);

const record = { attempts: [], processes: [] };
globalThis[Symbol.for("heniochos.t96b.denial")] = record;
const denied = (api) => Object.assign(new Error(`denied: ${api}`), { code: "ERR_T96B_DENIED" });

/** Replaces each named function of `target` by one that records the attempt and throws. */
function block(target, prefix, names) {
  for (const name of names) {
    if (typeof target[name] === "function") {
      target[name] = function blocked() {
        record.attempts.push({ api: `${prefix}.${name}` });
        throw denied(`${prefix}.${name}`);
      };
    }
  }
}
block(http, "http", ["request", "get"]);
block(https, "https", ["request", "get"]);
block(net, "net", ["connect", "createConnection"]);
block(net.Socket.prototype, "net.Socket", ["connect"]);
block(tls, "tls", ["connect"]);
const LOOKUPS = ["lookup", "lookupService", "resolve", "resolve4", "resolve6", "resolveAny"];
block(dns, "dns", LOOKUPS);
block(dns.promises, "dns.promises", LOOKUPS);
globalThis.fetch = function blockedFetch() {
  record.attempts.push({ api: "fetch" });
  return Promise.reject(denied("fetch"));
};

for (const api of ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]) {
  const original = childProcess[api];
  childProcess[api] = function recorded(first, ...rest) {
    const file = first instanceof URL ? fileURLToPath(first) : String(first);
    const helper = HELPERS.get(file) ?? null;
    const entry = { api, helper, pid: null };
    record.processes.push(entry);
    if (helper === null) {
      throw denied(`child_process.${api}`);
    }
    const child = original.call(this, first, ...rest);
    entry.pid = typeof child?.pid === "number" ? child.pid : null;
    return child;
  };
}
syncBuiltinESMExports();
