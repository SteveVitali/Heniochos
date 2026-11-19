import "./no-network.js";
// T60 AC2–AC7 and AC9 at the fixture layer: every case the secret broker hands T97's egress kit holds by
// name (secret-cases.ts), each over a broker served in this process with a fresh listener, CA, custody and
// upstream, all closed and removed at teardown; and AC7's stdio stub, a child that honours a base-URL
// setting (INJ-07o): it gets a placeholder and a broker route, its environment and arguments carry no
// secret, and its credentialed request reaches the upstream with the real value only in the slot.
import { type ChildProcess, fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { CredentialHandle, CredentialMode } from "@heniochos/contracts/model";
import { type BrokeredHandle, exportCredential } from "@heniochos/egress";
import { afterEach, describe, expect, it } from "vitest";
import { NAME, SECRET, SECRET_CASES, secretWorld } from "./secret-cases.js";
import { onTeardown, teardown } from "./support.js";

afterEach(teardown);
const STUB = fileURLToPath(new URL("./fixtures/stdio-stub.child.mjs", import.meta.url));
// A brokered handle is model's `CredentialHandle` member exactly, and its kind is the mode a call records.
const asModel = (h: BrokeredHandle): [CredentialHandle, CredentialMode] => [h, h.kind];

describe("the egress kit's T60 secret broker cases", () => {
  it("names each case once", () => {
    expect(new Set(SECRET_CASES.map((c) => c.id)).size).toBe(SECRET_CASES.length);
    expect(asModel).toBeTypeOf("function");
  });
  for (const c of SECRET_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});

describe("a base-URL-honouring stdio stub (AC7, INJ-07o)", () => {
  it("gets a placeholder and a route, holds no secret in its environment or arguments, and reaches the upstream with the value in the slot only", async () => {
    const w = await secretWorld();
    const given = exportCredential(
      {
        recipient: "mcp-server",
        channel: "environment",
        secret: NAME,
        baseUrl: { keyVariable: "STUB_API_KEY", urlVariable: "STUB_API_URL", route: "svc" },
      },
      w.creds,
    );
    expect(given.ok).toBe(true);
    const env = given.ok ? { ...given.value.env } : {};
    const stub: ChildProcess = fork(STUB, [], {
      env,
      execArgv: [],
      serialization: "advanced",
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    });
    onTeardown(() =>
      stub.exitCode === null && stub.signalCode === null ? stub.kill("SIGKILL") : undefined,
    );
    const report = await new Promise<{ status: number; argv: number; names: string[] }>((resolve) =>
      stub.once("message", (m) => resolve(m as never)),
    );
    expect(report.status).toBe(200);
    // The OS may add its own text-encoding variable (macOS); every other name is one the configuration gave.
    expect([
      report.argv,
      report.names
        .filter((n) => n !== "__CF_USER_TEXT_ENCODING")
        .sort()
        .join(),
    ]).toEqual([2, "STUB_API_KEY,STUB_API_URL"]);
    expect([
      JSON.stringify(env).includes(SECRET),
      JSON.stringify(stub.spawnargs).includes(SECRET),
      Object.values(env).includes(w.ph),
    ]).toEqual([false, false, true]);
    expect([w.up.seen.length, w.up.seen[0]?.headers["x-api-key"] === SECRET]).toEqual([1, true]);
  });
});
