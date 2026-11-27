// Preload (fixture): every file-system, environment, home-directory and clock access records itself and
// throws, so a module imported under it, and a supervisor constructed under it, are shown to make none.
// The script calls globalThis.__ambient.restore() before printing its report.
import fs from "node:fs";
import fsp from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import os from "node:os";

const touched = [];
const undo = [];
// Node's own module loader reads files too; only calls made directly by user-land code are denied.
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
  [os, "os"],
]) {
  for (const key of Object.keys(mod)) {
    if (typeof mod[key] === "function" && !/^[A-Z]/.test(key)) {
      replace(mod, key, `${name}.${key}`);
    }
  }
}
syncBuiltinESMExports();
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
globalThis.__ambient = {
  restore() {
    for (const u of undo.reverse()) {
      u();
    }
    syncBuiltinESMExports();
    return { touched };
  },
};
