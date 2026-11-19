import { NETWORK_BLOCKED, allowSocketDir } from "./no-network.js";
// T47 AC1 (REQ-SEC-417; D-T29-6): the egress host matcher agrees with T29's `contains` on testkit's
// shared host vectors, which `authority`'s scope suite runs too (ADR-183); and the no-network guard
// holds both halves (narrowed by T59, BM-TEST-01): every egress test file imports it first, a
// loopback or registered Unix-socket connection works, and every other connection and name lookup throws.
import dns from "node:dns";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tls from "node:tls";
import { canonicalHost, hostWithin, ruleHost } from "@heniochos/egress";
import { HOST_VECTORS } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";

const split = (e: string) => ({
  host: e.slice(0, e.lastIndexOf(":")),
  port: Number(e.slice(e.lastIndexOf(":") + 1)),
});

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
      const first = readFileSync(join(dir, f), "utf8")
        .split("\n")
        .find((l) => l.startsWith("import "));
      expect(first, f).toMatch(/^import (?:\{ [A-Za-z_, ]+ \} from )?"\.\/no-network\.js";$/u);
    }
  });
  it("makes every connection to a non-loopback target, and every name lookup, throw", async () => {
    expect(() => net.connect(443, "198.51.100.7")).toThrow(NETWORK_BLOCKED);
    expect(() => net.connect({ port: 443, host: "localhost" })).toThrow(NETWORK_BLOCKED);
    expect(() => net.createConnection({ path: "/var/run/elsewhere.sock" })).toThrow(
      NETWORK_BLOCKED,
    );
    expect(() => tls.connect(443, "api.example.com")).toThrow(NETWORK_BLOCKED);
    expect(() => http.request("http://api.example.com/")).toThrow(NETWORK_BLOCKED);
    expect(() => http.get({ hostname: "10.0.0.1", port: 80 })).toThrow(NETWORK_BLOCKED);
    expect(() => dns.lookup("api.example.com", () => undefined)).toThrow(NETWORK_BLOCKED);
    expect(() => dns.resolve4("api.example.com", () => undefined)).toThrow(NETWORK_BLOCKED);
    expect(() => dns.promises.lookup("api.example.com")).toThrow(NETWORK_BLOCKED);
    await expect(fetch("https://api.example.com/")).rejects.toThrow(NETWORK_BLOCKED);
  });
  it("lets a loopback connection and a Unix socket in a registered directory through", async () => {
    const dir = mkdtempSync(join(tmpdir(), "egress-guard-"));
    allowSocketDir(dir);
    const server = net.createServer((s) => s.end("ok"));
    try {
      for (const at of [{ port: 0, host: "127.0.0.1" }, { path: join(dir, "s.sock") }]) {
        await new Promise<void>((resolve) => server.listen(at, resolve));
        const a = server.address();
        const socket = typeof a === "string" ? net.connect(a) : net.connect(a!.port, "127.0.0.1");
        const text = await new Promise<string>((resolve, reject) => {
          let got = "";
          socket
            .on("data", (d) => (got += d.toString()))
            .on("end", () => resolve(got))
            .on("error", reject);
        });
        expect(text).toBe("ok");
        await new Promise((resolve) => server.close(resolve));
      }
    } finally {
      server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
