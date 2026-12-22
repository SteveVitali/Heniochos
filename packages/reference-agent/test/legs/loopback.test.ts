import "./loopback.js";
// T101e's AC2 for the loopback-only guard (ADR-415): a non-loopback literal, a host name, a Unix socket,
// a name's lookup and a `fetch` past loopback are each refused before anything is sent, and a `fetch` to
// the test's own listener on 127.0.0.1 is answered. Every refused address is reserved (TEST-NET-1, the
// `.invalid` names), so a guard that admitted one would still reach no host past loopback.
import dns from "node:dns";
import http from "node:http";
import net from "node:net";
import { describe, expect, it } from "vitest";
import { GUARDED, NETWORK_BLOCKED } from "./loopback.js";

describe("LV-01's loopback-only guard (T101e, AC2)", () => {
  it("refuses a non-loopback literal, a host name, a Unix socket and a name's lookup", () => {
    expect(() => net.connect(443, "192.0.2.1")).toThrow(NETWORK_BLOCKED);
    expect(() => net.connect({ host: "localhost", port: 9 })).toThrow(NETWORK_BLOCKED);
    expect(() => http.get("http://lv01.invalid/")).toThrow(NETWORK_BLOCKED);
    expect(() => net.connect({ path: "/nonexistent/lv01.sock" })).toThrow(NETWORK_BLOCKED);
    expect(() => dns.lookup("lv01.invalid", () => undefined)).toThrow(NETWORK_BLOCKED);
    expect(GUARDED).toEqual([
      "request",
      "get",
      "request",
      "get",
      "connect",
      "createConnection",
      "connect",
      "dns.lookup",
      "fetch",
    ]);
  });

  it("refuses a fetch past loopback unsent, by its URL's host, and admits one to 127.0.0.1", async () => {
    let hits = 0;
    const server = http.createServer((_, res) => {
      hits += 1;
      res.end("ok");
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as net.AddressInfo;
    try {
      const past = [
        "http://192.0.2.1/v1/messages",
        "https://lv01.invalid/",
        new Request(`http://localhost:${String(port)}/`),
      ];
      for (const input of past) {
        // The guard's own error, never `fetch failed` from a connection the guard stopped later.
        await expect(fetch(input)).rejects.toThrow(new Error(NETWORK_BLOCKED));
      }
      const answered = await fetch(`http://127.0.0.1:${String(port)}/`);
      expect([answered.status, await answered.text(), hits]).toEqual([200, "ok", 1]);
    } finally {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
