import { GUARDED } from "./no-network.js";
// T69 AC1 (REQ-ARCH-102, REQ-KRN-427): no built-in reads or writes the host filesystem, spawns a
// process or opens a connection from the harness process. Statically, the built-ins' modules and
// their compiled form import nothing but contracts and their own siblings, and name no ambient
// process, fetch or dynamic import. At runtime, every function of node:fs, node:fs/promises and
// node:child_process is wrapped to record its use while all seven built-ins run, with the network
// guard armed; nothing is recorded, and every file and command went through the ExecHandle spy.
import cp from "node:child_process";
import fs, { readFileSync } from "node:fs";
import fsp from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BUILTIN_TOOLS } from "@heniochos/tools";
import { PERMIT, builtins, spyExec } from "./coding-support.js";

const MODULES = ["coding", "files", "shell", "spill", "stop"];
const read = (p: string) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const CALLS: readonly [string, Record<string, unknown>][] = [
  ["read", { path: "a.txt" }],
  ["write", { path: "b.txt", content: "b" }],
  ["edit", { path: "a.txt", edits: [{ old_text: "a", new_text: "z" }] }],
  ["glob", { pattern: "*.txt" }],
  ["grep", { pattern: "a" }],
  ["shell", { command: "ls" }],
  ["submit", { answer: "done" }],
];

describe("the built-ins' harness boundary", () => {
  it("imports only contracts and its siblings, and names no ambient process, fetch or dynamic import", () => {
    for (const m of MODULES) {
      for (const file of [read(`../src/${m}.ts`), read(`../dist/${m}.js`)]) {
        const text = file.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gmu, "");
        const specs = [...text.matchAll(/from "([^"]+)"/gu)].map((x) => x[1]);
        expect(
          specs.every((s) =>
            /^(?:@heniochos\/contracts(?:\/[a-z]+)?|\.\/[a-z]+\.js)$/u.test(s ?? ""),
          ),
          m,
        ).toBe(true);
        expect(text, m).not.toMatch(/\bprocess\.|\bfetch\(|\brequire\(|\bimport\(/u);
      }
    }
  });

  it("touches no host filesystem, process or network while all seven run", async () => {
    expect(GUARDED).toEqual(expect.arrayContaining(["request", "connect"]));
    const touched: string[] = [];
    const saved: [Record<string, unknown>, string, unknown][] = [];
    for (const [name, mod] of [
      ["fs", fs],
      ["fs/promises", fsp],
      ["child_process", cp],
    ] as [string, Record<string, unknown>][]) {
      for (const key of Object.keys(mod).filter((k) => /^[a-z]/u.test(k))) {
        const fn = mod[key];
        if (typeof fn === "function") {
          saved.push([mod, key, fn]);
          mod[key] = (...args: unknown[]) => {
            touched.push(`${name}.${key}`);
            return (fn as (...a: unknown[]) => unknown).apply(mod, args);
          };
        }
      }
    }
    syncBuiltinESMExports();
    // The control: a named import is caught too, so the empty record below is not a blind spot.
    read("./boundary.test.ts");
    const control = touched.splice(0).includes("fs.readFileSync");
    const b = builtins();
    const s = spyExec({ "a.txt": "a\n" });
    const kinds: string[] = [];
    try {
      for (const [tool, args] of CALLS) {
        kinds.push(
          (
            await b.coding.run(
              { tool, args: args as never },
              { exec: s.exec, authorization: PERMIT.authorization },
            )
          ).kind,
        );
      }
    } finally {
      for (const [mod, key, fn] of saved) {
        mod[key] = fn;
      }
      syncBuiltinESMExports();
    }
    expect([control, touched]).toEqual([true, []]);
    expect(CALLS.map(([t]) => t)).toEqual([...BUILTIN_TOOLS]);
    expect(kinds).toEqual(CALLS.map(() => "result"));
    expect(s.seen.map((x) => x.method)).toEqual([
      "readFile",
      "readFile",
      "writeFile",
      "readFile",
      "writeFile",
      "exec",
      "exec",
      "exec",
    ]);
  });
});
