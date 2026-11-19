// Preload (fixture): every file, process, network, environment, clock, randomness and stdio access
// records itself and throws, so that a module imported under it is shown to do none of them at
// import. The script that imports calls globalThis.__ambient.restore() before printing its report.
import child from "node:child_process";
import dgram from "node:dgram";
import dns from "node:dns";
import fs from "node:fs";
import fsp from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import net from "node:net";
import tls from "node:tls";

const touched = [];
const undo = [];
// Node itself (its module loader resolving imports, say) calls the public modules too; only calls
// made directly by user-land code are denied.
const fromNode = () => /\(node:|at node:/.test((new Error().stack ?? "").split("\n")[3] ?? "");
const deny = (label, original) =>
  function denied(...args) {
    if (original && fromNode()) {
      return original.apply(this, args);
    }
    touched.push(label);
    throw new Error(`ambient access denied: ${label}`);
  };
const replace = (obj, key, label, value) => {
  const saved = Object.getOwnPropertyDescriptor(obj, key);
  Object.defineProperty(obj, key, {
    configurable: true,
    writable: true,
    value: value ?? deny(label, saved?.value),
  });
  undo.push(() => (saved ? Object.defineProperty(obj, key, saved) : delete obj[key]));
};
for (const [mod, name] of [
  [fs, "fs"],
  [fsp, "fs/promises"],
  [child, "child_process"],
  [net, "net"],
  [tls, "tls"],
  [http, "http"],
  [https, "https"],
  [dns, "dns"],
  [dgram, "dgram"],
]) {
  for (const key of Object.keys(mod)) {
    if (typeof mod[key] === "function" && !/^[A-Z]/.test(key)) {
      replace(mod, key, `${name}.${key}`);
    }
  }
}
syncBuiltinESMExports();
for (const key of ["fetch", "WebSocket", "EventSource"]) {
  if (key in globalThis) {
    replace(globalThis, key, key);
  }
}
const env = Object.getOwnPropertyDescriptor(process, "env");
Object.defineProperty(process, "env", {
  configurable: true,
  get: deny("process.env", () => env.value),
});
undo.push(() => Object.defineProperty(process, "env", env));
replace(Date, "now", "Date.now");
replace(
  globalThis,
  "Date",
  "Date",
  new Proxy(Date, {
    construct: (target, args) =>
      args.length === 0 ? deny("new Date()")() : Reflect.construct(target, args),
  }),
);
replace(performance, "now", "performance.now");
replace(Math, "random", "Math.random");
replace(crypto, "getRandomValues", "crypto.getRandomValues");
replace(crypto, "randomUUID", "crypto.randomUUID");
replace(process.stdout, "write", "process.stdout.write");
replace(process.stderr, "write", "process.stderr.write");
replace(process, "emitWarning", "process.emitWarning");

const globalsBefore = Reflect.ownKeys(globalThis);
const listenersBefore = process.eventNames();
globalThis.__ambient = {
  restore() {
    const added = Reflect.ownKeys(globalThis)
      .filter((k) => !globalsBefore.includes(k) && k !== "__ambient")
      .map(String);
    const listeners = process
      .eventNames()
      .filter((n) => !listenersBefore.includes(n))
      .map(String);
    for (const u of undo.reverse()) {
      u();
    }
    syncBuiltinESMExports();
    return { touched, added, listeners };
  },
};
