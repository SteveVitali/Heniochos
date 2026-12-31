// T105e's own denial for the packed `bin` over the production composition (ADR-462), in T96b's form
// (`headless-denial.mjs`, which T105's P7 pins and nothing here changes). The `bin`'s child loads it by
// `--import` before any other module, so the `bin` binds this module's `fetch` as its model transport:
// - **Network.** `http`, `https`, `net`, `tls` and `dns` are patched: every attempt throws and is recorded.
//   `fetch` never sends. A request beyond loopback is recorded as an attempt and rejected; one to the
//   composition's own broker is kept on the host in one of two forms (T105's P7): held until its signal
//   aborts it, or, where the URL's query has `exchange`, answered from the recorded exchange (T44's) in
//   the file it names.
// - **Processes.** Only the target manifest's helpers pass: the sidecar's fork, and `/usr/bin/sandbox-exec`
//   by its exact path. With `fence=ps` in the query, which a resuming process alone is given (FIX.25),
//   `/bin/ps` passes too, by its exact path: the fence of a run that had recorded a placement reads the
//   process table. Each start is recorded; every other one is recorded with its program and refused.
// - **The record** is written as one `denial:` line on stderr as the process exits: names and counts only.
import childProcess from "node:child_process";
import dns from "node:dns";
import { readFileSync, realpathSync, writeSync } from "node:fs";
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
const asked = new URL(import.meta.url).searchParams;
if (asked.get("fence") === "ps") {
  HELPERS.set("/bin/ps", "/bin/ps");
}
const file = asked.get("exchange");
const exchange = file === null ? undefined : JSON.parse(readFileSync(file, "utf8"));
const LOOPBACK = ["127.0.0.1", "[::1]", "localhost"];

const record = { attempts: [], model: [], started: [], refused: [] };
process.on("exit", () => writeSync(2, `denial: ${JSON.stringify(record)}\n`));
const denied = (api) => Object.assign(new Error(`denied: ${api}`), { code: "ERR_T105E_DENIED" });

/** Replaces each named function of `target` by one that records the attempt and throws. */
function block(target, prefix, names) {
  for (const name of names) {
    if (typeof target[name] === "function") {
      target[name] = function blocked() {
        record.attempts.push(`${prefix}.${name}`);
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

/** The recorded exchange's response, its chunks streamed as the provider's. */
function answered() {
  const { status, headers, chunks } = exchange.response;
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      chunks.forEach((c) => controller.enqueue(encoder.encode(c)));
      controller.close();
    },
  });
  return new Response(body, { status, headers });
}
/** A request that waits until its signal aborts it. */
const held = (signal) =>
  new Promise((_resolve, reject) => {
    const stop = () => reject(signal.reason);
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) {
      stop();
    }
  });
globalThis.fetch = function onHost(input, init) {
  const { hostname } = new URL(input instanceof Request ? input.url : String(input));
  if (!LOOPBACK.includes(hostname)) {
    record.attempts.push("fetch");
    return Promise.reject(denied("fetch"));
  }
  const form = exchange === undefined ? "held" : "answered";
  record.model.push(form);
  return form === "held" ? held(init?.signal) : Promise.resolve(answered());
};

for (const api of ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]) {
  const original = childProcess[api];
  childProcess[api] = function recorded(first, ...rest) {
    const program = first instanceof URL ? fileURLToPath(first) : String(first);
    const helper = HELPERS.get(program);
    if (helper === undefined) {
      // A system tool by its name; any other program only as such, so no host path is written.
      record.refused.push(
        `${api} ${/^\/(?:usr\/)?bin\/[a-z-]+$/u.test(program) ? program : "other"}`,
      );
      throw denied(`child_process.${api}`);
    }
    record.started.push(`${api} ${helper}`);
    return original.call(this, first, ...rest);
  };
}
syncBuiltinESMExports();
