import "./no-network.js";
// T47's static boundary (graph rules; REQ-SEC-415), narrowed by T59 (BM-TEST-01): `egress` imports only
// `contracts` and its own modules; T47's policy modules open no socket, resolve no name and touch no
// `node:` module, and the broker's modules use `node:` built-ins only (Q-46); no module reads the
// environment or imports dynamically; and its docs page names what the C0 slice serves and refuses.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SRC = new URL("../src/", import.meta.url);
const sources = readdirSync(SRC)
  .filter((f) => f.endsWith(".ts"))
  .map((f) => ({ f, text: readFileSync(new URL(f, SRC), "utf8") }));
/** T47's policy modules: pure data and functions, no socket, resolver or `node:` module. */
const POLICY_MODULES = [
  "endpoints.ts",
  "enforce.ts",
  "hosts.ts",
  "index.ts",
  "policy.ts",
  "presets.ts",
  "refusals.ts",
];
const code = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:"'`])\/\/.*$/gmu, "$1");

describe("the egress part's static boundary", () => {
  it("imports only contracts, its own modules and, in the broker's modules, node: built-ins, and reads no environment", () => {
    expect(sources.length).toBeGreaterThan(5);
    for (const { f, text } of sources) {
      const c = code(text);
      const policy = POLICY_MODULES.includes(f);
      for (const m of c.matchAll(/from\s+"([^"]+)"/gu)) {
        expect(m[1], f).toMatch(
          policy
            ? /^(?:\.\/[a-z-]+\.js|@heniochos\/contracts(?:\/(?:authority|compute))?)$/u
            : /^(?:\.\/[a-z-]+\.js|@heniochos\/contracts(?:\/(?:authority|compute|run))?|node:[a-z_/]+)$/u,
        );
      }
      expect(c, f).not.toMatch(
        policy
          ? /node:|\bfetch\s*\(|process\.|\bimport\s*\(/u
          : /\bfetch\s*\(|process\.env|\bimport\s*\(/u,
      );
    }
  });
  it("has its docs page", () => {
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
    for (const s of [
      "heniochos/egress-policy@1",
      "egress.basis@1",
      "registry-readonly",
      "code-host-readonly",
      "feature_unavailable",
      "unenforceable_bound",
      "HOST_VECTORS",
      "T59",
    ]) {
      expect(readme, s).toContain(s);
    }
  });
});
