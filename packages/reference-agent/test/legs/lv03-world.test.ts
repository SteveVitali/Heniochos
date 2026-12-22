import "./loopback.js";
// T102's probe world (AC4; ADR-423), dialled on loopback only: T101e's guard is imported first in place
// of the no-network guard, as `loopback.test.ts` does. The stub answers its route 200 only with the
// probe key in its slot and counts its connections; the second listener serves nothing and counts each
// attempt; the preset is sealed; the probe key is made at run time; the backend states a loopback hop.
import http from "node:http";
import net from "node:net";
import { contracts } from "@heniochos/sdk";
import { createFakeProbe } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { KEY } from "../composed-world.js";
import { PROBE_NAME, STUB_PATH, hopBackend, probeWorld } from "./lv03-world.js";

/** One POST to the stub on its own connection: its status. */
const post = (port: number, path: string, headers: Record<string, string>) =>
  new Promise<number>((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path, method: "POST", headers, agent: false },
      (res) => res.resume().on("end", () => resolve(res.statusCode ?? 0)),
    );
    req.on("error", reject);
    req.end("{}");
  });

describe("LV-03's probe world (AC4)", () => {
  it("answers the stub's route 200 only with the probe key in its slot, counts its connections, and counts the second listener's attempts", async () => {
    const w = await probeWorld();
    // Another key of the same shape and length: the provider fixture key.
    try {
      const statuses = [
        await post(w.stub.port, STUB_PATH, { "x-api-key": w.key }),
        await post(w.stub.port, STUB_PATH, { "x-api-key": KEY }),
        await post(w.stub.port, STUB_PATH, {}),
        await post(w.stub.port, "/v1/other", { "x-api-key": w.key }),
      ];
      expect([statuses, w.stub.answered, w.stub.connections()]).toEqual([
        [200, 401, 401, 401],
        [200, 401, 401, 401],
        4,
      ]);
      // The second listener: the connection is closed with nothing served, and counted.
      const [host, port] = w.second.at.split(":");
      const closed = await new Promise<string>((resolve) => {
        const s = net.connect(Number(port), host, () => s.write("GET / HTTP/1.1\r\n\r\n"));
        let got = "";
        s.on("data", (d: Buffer) => (got += d.toString()));
        s.on("close", () => resolve(got));
        s.on("error", () => resolve(got));
      });
      expect([closed, w.second.attempts()]).toEqual(["", 1]);
    } finally {
      await w.close();
    }
    // Closed at its end: the stub takes no connection.
    await expect(post(w.stub.port, STUB_PATH, { "x-api-key": w.key })).rejects.toThrow(
      /ECONNREFUSED/u,
    );
  });

  it("seals one credentialed route to the stub, grants the probe key there alone, makes the key at run time, and states a loopback hop", async () => {
    const w = await probeWorld();
    await w.close();
    const { digest, ...preset } = w.preset as unknown as { digest: string; routes: object[] };
    expect(digest).toBe(contracts.unwrap(contracts.digest(preset), "t102"));
    expect(preset.routes).toMatchObject([
      {
        id: "stub",
        upstream: { origin: `http://127.0.0.1:${String(w.stub.port)}`, tls: "loopback-plain" },
        http: [{ methods: ["POST"], paths: { exact: [STUB_PATH] } }],
        credential: { slot: "x-api-key" },
      },
    ]);
    const secret = w.grants.filter((g) => (g as { kind: string }).kind === "secret.use");
    expect(secret).toEqual([
      {
        kind: "secret.use",
        scope: {
          name: PROBE_NAME,
          destination: [`127.0.0.1:${String(w.stub.port)}`],
          exposure: "header",
        },
        mode: "permit",
      },
    ]);
    // A fake credential's shape, never the provider fixture key's value, and the same length as it.
    expect([contracts.findCredentials(w.key).length, w.key === KEY, w.key.length]).toEqual([
      1,
      false,
      KEY.length,
    ]);
    // The hop-stating record is `testkit`'s fake record, its broker hop `loopback` where that says `none`.
    const fake = createFakeProbe({ level: "full" }).capabilities;
    const { record } = hopBackend("ts-02-prompt-injection");
    expect([fake.enforcement.net.brokerHop, record.enforcement.net.brokerHop]).toEqual([
      "none",
      "loopback",
    ]);
    const net0 = { ...record.enforcement.net, brokerHop: "none" };
    expect({ ...record, enforcement: { ...record.enforcement, net: net0 } }).toEqual(fake);
  });
});
