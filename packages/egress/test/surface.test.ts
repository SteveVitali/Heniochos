import "./no-network.js";
// T47's static boundary (graph rules; REQ-SEC-415): `egress` imports only `contracts` and its own
// modules, opens no socket, resolves no name and reads no environment (the broker is T59's), and its
// docs page names what the C0 slice serves and refuses.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SRC = new URL("../src/", import.meta.url);
const sources = readdirSync(SRC).filter((f) => f.endsWith(".ts")).map((f) => ({ f, text: readFileSync(new URL(f, SRC), "utf8") }));
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:"'`])\/\/.*$/gmu, "$1");

describe("the egress part's static boundary", () => {
  it("imports only contracts and its own modules, and touches no network, resolver or environment", () => {
    expect(sources.length).toBeGreaterThan(5);
    for (const { f, text } of sources) {
      const c = code(text);
      for (const m of c.matchAll(/from\s+"([^"]+)"/gu)) expect(m[1], f).toMatch(/^(?:\.\/[a-z-]+\.js|@heniochos\/contracts(?:\/(?:authority|compute))?)$/u);
      expect(c, f).not.toMatch(/node:|\bfetch\s*\(|process\.|\bimport\s*\(/u);
    }
  });
  it("has its docs page", () => {
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
    for (const s of ["heniochos/egress-policy@1", "egress.basis@1", "registry-readonly", "code-host-readonly", "feature_unavailable", "unenforceable_bound", "HOST_VECTORS", "T59"]) expect(readme, s).toContain(s);
  });
});
