import { NETWORK_BLOCKED } from "./no-network.js";
// T47 AC1 (REQ-SEC-417; D-T29-6): the egress host matcher agrees with T29's `contains` on testkit's
// shared host vectors, which `authority`'s scope suite runs too (ADR-183); and the no-network guard
// holds: every egress test file imports it first, and each replaced entry point throws.
import { readFileSync, readdirSync } from "node:fs";
import net from "node:net";
import { join } from "node:path";
import { canonicalHost, hostWithin, ruleHost } from "@heniochos/egress";
import { HOST_VECTORS } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";

const split = (e: string) => ({ host: e.slice(0, e.lastIndexOf(":")), port: Number(e.slice(e.lastIndexOf(":") + 1)) });

describe("host semantics", () => {
  it("agree with authority's contains on the shared host vectors, an IP literal by its own grant", () => {
    expect(HOST_VECTORS.length).toBeGreaterThan(10);
    for (const { grant, request, within } of HOST_VECTORS) {
      const g = split(grant);
      const literals = canonicalHost(g.host)?.kind === "ip" ? [g.host] : [];
      expect(ruleHost(g.host), grant).not.toBeNull();
      expect(hostWithin(g, split(request), literals), `${grant} ⊇ ${request}`).toBe(within);
    }
  });
  it("never match an IP literal its grant does not name", () => {
    expect(hostWithin(split("10.0.0.1:443"), split("10.0.0.1:443"), [])).toBe(false);
  });
});

describe("the no-network guard", () => {
  it("is imported first by every test file of the package", () => {
    const dir = import.meta.dirname;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".test.ts"))) {
      const first = readFileSync(join(dir, f), "utf8").split("\n").find((l) => l.startsWith("import "));
      expect(first, f).toMatch(/^import (?:\{ NETWORK_BLOCKED \} from )?"\.\/no-network\.js";$/u);
    }
  });
  it("makes connections throw", async () => {
    expect(() => net.connect(443, "198.51.100.7")).toThrow(NETWORK_BLOCKED);
    await expect(fetch("https://api.example.com/")).rejects.toThrow(NETWORK_BLOCKED);
  });
});
