import "./no-network.js";
// T59 AC1 and AC8 over the broker child (REQ-SEC-106, REQ-SEC-418, REQ-SEC-521): the broker module runs
// in a child process forked under the spawn-environment contract (an empty environment, no argument,
// frames only), which loads the same no-network guard; the run's listener is that child's, never this
// process's; killing it leaves the placement with no network, the client refusing `egress_unavailable`
// and the fake upstream seeing nothing more; losing the IPC lifeline stops it; and neither the code
// nor the running broker places it in a sandbox. Teardown kills every child and closes every listener.
import { type ChildProcess, fork, spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import net from "node:net";
import { fileURLToPath } from "node:url";
import type { EventDraft } from "@heniochos/contracts/run";
import { type BrokerChannel, connectBroker, upstreamFaultHop } from "@heniochos/egress";
import { afterEach, describe, expect, it } from "vitest";
import { httpRoute, keyed, onTeardown, policy, route, teardown } from "./support.js";

const CHILD = fileURLToPath(new URL("./fixtures/broker.child.mjs", import.meta.url));
afterEach(teardown);
const exited = (c: ChildProcess) =>
  new Promise<void>((resolve) =>
    c.exitCode !== null || c.signalCode !== null ? resolve() : c.once("exit", () => resolve()),
  );
const out = (cmd: string, args: string[]) =>
  spawnSync(cmd, args, { encoding: "utf8" }).stdout.trim();

async function brokered() {
  const hop = await upstreamFaultHop();
  onTeardown(() => hop.close());
  const child = fork(CHILD, [], {
    env: {},
    execArgv: [],
    serialization: "advanced",
    stdio: ["ignore", "ignore", "ignore", "ipc"],
  });
  onTeardown(() =>
    child.exitCode === null && child.signalCode === null ? child.kill("SIGKILL") : undefined,
  );
  const drafts: EventDraft[] = [];
  const r = await connectBroker(
    child as unknown as BrokerChannel,
    {},
    { append: async (d) => void drafts.push(...d), keyed: async (t) => keyed(t) },
  );
  if (!r.ok) {
    throw new Error(r.error.reason);
  }
  const handle = r.value;
  const loaded = await handle.load(
    { id: "pl-1", origin: 1 },
    policy({
      placement: "pl-1",
      routes: [httpRoute("local", `http://127.0.0.1:${hop.endpoint.port}`)],
      addresses: { literals: ["127.0.0.1"] },
    }),
  );
  const base = handle.routeBase("pl-1", "local");
  if (!loaded.ok || !base.ok) {
    throw new Error("the placement did not load");
  }
  const port = handle.endpoint.kind === "loopback" ? handle.endpoint.port : 0;
  return { child, handle, hop, drafts, base: base.value, port };
}

describe("the broker child (AC1, REQ-SEC-106, REQ-SEC-418)", () => {
  it("runs the broker in the child: its listener is the child's, the child is this process's, and the child loads the guard", async () => {
    const b = await brokered();
    const forwarded = await route(b.base, "/v1/items");
    expect([forwarded.status, b.hop.received.length]).toEqual([200, 1]);
    expect(b.handle.pid).toBe(b.child.pid);
    expect(b.handle.pid).not.toBe(process.pid);
    expect(Number(out("ps", ["-o", "ppid=", "-p", String(b.child.pid)]))).toBe(process.pid);
    expect(
      out("lsof", [
        "-nP",
        "-a",
        "-p",
        String(b.child.pid),
        `-iTCP:${b.port}`,
        "-sTCP:LISTEN",
        "-t",
      ]),
    ).toBe(String(b.child.pid));
    expect(
      out("lsof", [
        "-nP",
        "-a",
        "-p",
        String(process.pid),
        `-iTCP:${b.port}`,
        "-sTCP:LISTEN",
        "-t",
      ]),
    ).toBe("");
    const probe = new Promise((resolve) =>
      b.child.on("message", (m: { probe?: string }) => m?.probe && resolve(m)),
    );
    b.child.send({ probe: "network" });
    expect(await probe).toEqual({
      probe: "network",
      connect: true,
      lookup: true,
      argv: 2,
      execArgv: 0,
    });
  });
  it("killing it leaves no network: model routes fail with a typed transport error, and the upstream sees nothing", async () => {
    const b = await brokered();
    b.child.kill("SIGKILL");
    await exited(b.child);
    await new Promise((resolve) => setImmediate(resolve));
    expect(b.handle.state()).toBe("unavailable");
    expect(b.handle.routeBase("pl-1", "local")).toMatchObject({
      ok: false,
      error: { code: "egress_unavailable" },
    });
    expect(
      await b.handle.load({ id: "pl-1" }, policy({ placement: "pl-1", version: 2 })),
    ).toMatchObject({ ok: false, error: { code: "egress_unavailable" } });
    await expect(route(b.base, "/v1/items")).rejects.toMatchObject({ code: "ECONNREFUSED" });
    expect(b.hop.received.length).toBe(0);
    expect(
      b.drafts
        .filter((d) => d.kind === "egress.broker.lifecycle")
        .map((d) => (d as unknown as { payload: { state: string } }).payload.state),
    ).toEqual(["started", "ready", "crashed"]);
  });
  it("stops when its IPC lifeline goes, closing the listener", async () => {
    const b = await brokered();
    b.child.disconnect();
    await exited(b.child);
    expect(b.child.exitCode).toBe(0);
    const refused = await new Promise((resolve) =>
      net
        .connect(b.port, "127.0.0.1")
        .on("error", (e: NodeJS.ErrnoException) => resolve(e.code))
        .on("connect", () => resolve("connected")),
    );
    expect(refused).toBe("ECONNREFUSED");
  });
});

describe("no authority-bearing component in a sandbox: the broker's half (AC8, REQ-SEC-521)", () => {
  it("statically: egress creates one process, the broker child, by a plain fork with no wrapper or sandbox", () => {
    const src = new URL("../src/", import.meta.url);
    const text = [
      ...readdirSync(src).map((f) => readFileSync(new URL(f, src), "utf8")),
      readFileSync(new URL("../child/broker-child.mjs", import.meta.url), "utf8"),
    ].join("\n");
    expect(
      text.match(/(?<![.\w])(?:fork|spawn|spawnSync|exec|execSync|execFile|execFileSync)\(/gu),
    ).toEqual(["fork("]);
    expect(text).toMatch(
      /fork\(\s*new URL\(\s*"\.\.\/child\/broker-child\.mjs",\s*import\.meta\.url\s*\),\s*\[\],\s*\{\s*env:\s*\{\},\s*execArgv:\s*\[\]/u,
    );
    expect(text).not.toMatch(/sandbox-exec|@heniochos\/sandbox|SandboxProfile/u);
  });
  it("at run time: the broker child runs the plain Node binary under the orchestrator, with no sandbox launcher in its ancestry", async () => {
    const b = await brokered();
    const args = out("ps", ["-o", "args=", "-p", String(b.child.pid)]);
    expect(args.startsWith(process.execPath)).toBe(true);
    for (const pid of [b.child.pid!, process.pid]) {
      expect(out("ps", ["-o", "args=", "-p", String(pid)])).not.toMatch(
        /sandbox-exec|bwrap|sandbox-linux/u,
      );
    }
  });
});
