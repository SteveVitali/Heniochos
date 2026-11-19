// AC1 (spec §2.4 invariants 1 and 5; U1 C1): contracts imports with no side effects, performs no I/O
// and declares TypeBox as its one runtime dependency.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DIST, PACKAGE_DIR, fixture, runNode } from "./support/node.js";

const underDenial = (body: string) => {
  const r = runNode(
    `let error = null; try { ${body} } catch (e) { error = e.message; } console.log(JSON.stringify({ error, ...globalThis.__ambient.restore() }));`,
    { preload: fixture("deny-ambient.mjs") },
  );
  expect(r.status).toBe(0);
  return JSON.parse(r.stdout) as {
    error: string | null;
    touched: string[];
    added: string[];
    listeners: string[];
  };
};

describe("contracts at import", () => {
  it("imports with file, process, network, environment, clock, randomness and stdio access stubbed to throw, and touches none", () => {
    const schemas = new URL("schemas.js", DIST).href;
    expect(
      underDenial(
        `await import(${JSON.stringify(DIST)}); await import(${JSON.stringify(schemas)});`,
      ),
    ).toEqual({ error: null, touched: [], added: [], listeners: [] });
  });

  it("the stubs catch each kind of access (the harness is live)", () => {
    for (const [probe, label] of [
      ['(await import("node:fs")).readFileSync("package.json")', "fs.readFileSync"],
      ["process.env.HOME", "process.env"],
      ['await fetch("http://127.0.0.1:9")', "fetch"],
      ["Date.now()", "Date.now"],
      ["Math.random()", "Math.random"],
      ['process.stdout.write("x")', "process.stdout.write"],
    ] as const) {
      expect(underDenial(`${probe};`).touched).toEqual([label]);
    }
    expect(underDenial("globalThis.registered = 1;").added).toEqual(["registered"]);
  });

  it("declares TypeBox as its only runtime dependency", () => {
    const manifest = JSON.parse(readFileSync(`${PACKAGE_DIR}package.json`, "utf8")) as Record<
      string,
      unknown
    >;
    expect(Object.keys(manifest.dependencies as object)).toEqual(["typebox"]);
    for (const key of [
      "optionalDependencies",
      "peerDependencies",
      "bundleDependencies",
      "bundledDependencies",
    ]) {
      expect(manifest[key]).toBeUndefined();
    }
    expect(manifest.sideEffects).toBe(false);
  });
});
