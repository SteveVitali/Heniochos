// T95c AC2's network denial (REQ-DX-328's "no first-run download"; ADR-373): the packed box's first
// run loads it by `--import`, before any other module. It is this ticket's own: T95's `no-network.ts`
// guards fewer modules, and only in a test file that imports it.
// - **Network.** `http`, `https`, `net`, `tls`, `dns` and `fetch` are patched: every attempt is blocked
//   (it throws, or `fetch` rejects, with `ERR_T95C_DENIED`) and recorded.
// - **Processes.** `child_process` is patched: each process started is recorded, and only a helper the
//   packed target manifest names is passed. The composition's start forks `sdk`'s sidecar, which
//   gets an empty environment and no `execArgv`, so no denial reaches it, and its egress stays the
//   broker's.
// - **Named imports.** Having patched the modules, it calls `syncBuiltinESMExports()`, since `sdk`
//   imports builtins by name (`import { fork } from "node:child_process"`), and a named import sees a
//   patched builtin only after that call.
// The record is `globalThis[Symbol.for("heniochos.t95c.denial")]`: `{ attempts, processes }`.
import childProcess from "node:child_process";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import net from "node:net";
import tls from "node:tls";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
// The target manifest from the box, by its file: the module imports nothing, so loading it here loads
// nothing else before the patches.
const { TARGET_DECLARATION } = await import(
  new URL("./node_modules/@heniochos/reference-agent/dist/target-manifest.js", import.meta.url).href
);
/** Each helper the manifest names, by the path it runs from in the box. */
const HELPERS = new Map(
  TARGET_DECLARATION.helpers.map(({ helper }) => [
    helper.startsWith("/") ? helper : here(`./node_modules/${helper}`),
    helper,
  ]),
);

const record = { attempts: [], processes: [] };
globalThis[Symbol.for("heniochos.t95c.denial")] = record;
const denied = (api) => Object.assign(new Error(`denied: ${api}`), { code: "ERR_T95C_DENIED" });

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

/** The file a process call starts: a module path for `fork`, else the command. */
const fileOf = (api, first) => {
  const file = first instanceof URL ? fileURLToPath(first) : String(first);
  return api.startsWith("exec") && !api.startsWith("execFile") ? file.split(" ")[0] : file;
};
for (const api of ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]) {
  const original = childProcess[api];
  childProcess[api] = function recorded(first, ...rest) {
    const helper = HELPERS.get(fileOf(api, first)) ?? null;
    const entry = { api, helper };
    record.processes.push(entry);
    if (helper === null) {
      throw denied(`child_process.${api}`);
    }
    const child = original.call(this, first, ...rest);
    if (child && typeof child.pid === "number") {
      entry.child = child;
    }
    return child;
  };
}
syncBuiltinESMExports();
