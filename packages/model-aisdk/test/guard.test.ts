// The no-live-calls guard holds (T44, here for the satellite): every model-aisdk test file imports it first, and each entry point
// it replaces throws instead of opening a connection.
import { NETWORK_BLOCKED } from "./no-network.js";
import { readFileSync, readdirSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { join } from "node:path";
import tls from "node:tls";
import { describe, expect, it } from "vitest";

describe("the no-network guard", () => {
  it("is imported first by every test file of the package", () => {
    const dir = import.meta.dirname;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".test.ts"))) {
      const first = readFileSync(join(dir, f), "utf8")
        .split("\n")
        .find((l) => l.startsWith("import "));
      expect(first, f).toMatch(/^import (?:\{ NETWORK_BLOCKED \} from )?"\.\/no-network\.js";$/u);
    }
  });
  it("makes the global fetch, node:http(s), net and tls connections throw", async () => {
    await expect(fetch("https://provider.test/")).rejects.toThrow(NETWORK_BLOCKED);
    for (const f of [
      () => http.request("http://provider.test/"),
      () => http.get("http://provider.test/"),
      () => https.request("https://provider.test/"),
      () => https.get("https://provider.test/"),
      () => net.connect(443, "provider.test"),
      () => net.createConnection(443, "provider.test"),
      () => tls.connect(443, "provider.test"),
    ]) {
      expect(f).toThrow(NETWORK_BLOCKED);
    }
  });
});
