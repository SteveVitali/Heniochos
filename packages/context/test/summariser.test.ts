import "./no-network.js";
// T76a at the fixture layer: the summariser's kit cases hold by name (AC1 to AC5), and their modules
// meet CI-11a's S1 rule: the part only by name, with contracts, testkit, test/ modules and built-ins.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SUMMARISER_CASES } from "./summariser.js";

const TEST = fileURLToPath(new URL(".", import.meta.url));
function closure(file: string, seen = new Map<string, readonly string[]>()) {
  if (!seen.has(file)) {
    const text = readFileSync(file, "utf8");
    const specs = [...text.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/gu)].map((m) => m[1] ?? "");
    seen.set(file, specs);
    for (const s of specs.filter((x) => x.startsWith("."))) {
      closure(resolve(dirname(file), s).replace(/\.js$/u, ".ts"), seen);
    }
  }
  return seen;
}

describe("the context kit's T76a cases", () => {
  it("names each case once", () => {
    expect(new Set(SUMMARISER_CASES.map((c) => c.id)).size).toBe(SUMMARISER_CASES.length);
  });
  for (const c of SUMMARISER_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
  it("imports the part only by name, with contracts, testkit, test/ modules and node: built-ins (S1)", () => {
    for (const start of ["summariser.ts", "summariser-adopter.ts"]) {
      for (const [file, specs] of closure(resolve(TEST, start))) {
        expect(file.startsWith(TEST), file).toBe(true);
        for (const s of specs) {
          const isInside = s.startsWith(".") && resolve(dirname(file), s).startsWith(TEST);
          const isAllowed =
            /^(?:node:[a-z/]+|@heniochos\/(?:context|testkit|contracts(?:\/[a-z]+)?))$/u;
          expect(isInside || isAllowed.test(s), `${file}: ${s}`).toBe(true);
        }
      }
    }
  });
});
