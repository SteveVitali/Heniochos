import "./loopback.js";
// T94a AC1 and AC3 (SD-182; ADR-297; REQ-SEC-418; S4 §3.1, §4.6, §5.1): the custody and broker sidecar.
// - **One child, both ports.** The starter forks one child, which the keystore port and the broker
//   client are both given; a starter that forks a child per module fails the check.
// - **The secret path.** The broker reads secrets inside the child: a value put through the keystore
//   port resolves with custody `keystore`, the starter's imported value with custody `env-import`, and
//   a name never put does not resolve. One request reaches a loopback stub with the value in its slot
//   only, and no frame or draft this process receives carries a value. With the entry's secret source
//   removed, `bind` records `secret_unavailable`.
// - **Failing closed.** Killing the child fails both ports closed, with no fallback.
// - **One run's broker at a time.** Two brokers connect in turn over the one child; an entry that
//   serves one broker module only never answers the second.
// - **The lifeline.** Closing the channel from this side ends the child.
// Every root is a per-test temporary directory, and every credential is a fake one. Each child is
// forked by its own test and killed only by it, by its own handle or pid.
import { type ChildProcess, fork, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serialize } from "node:v8";
import {
  type ContentRef,
  type RunRef,
  type StoreScope,
  fakeCredential,
} from "@heniochos/contracts";
import type { EgressPolicy, ErasureScopeRef } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type BrokerChannel,
  type EgressBrokerHandle,
  brokeredHandle,
  compileBindings,
  connectBroker,
} from "@heniochos/egress";
import { type CustodyChannel, KEYSTORE_CHANNEL, createKeystore } from "@heniochos/keystore";
import { type CustodySidecar, startCustodySidecar } from "@heniochos/sdk";
import { afterEach, describe, expect, it } from "vitest";

const ENTRY = fileURLToPath(new URL("../child/sidecar.mjs", import.meta.url));
const MUTANT = fileURLToPath(new URL("./fixtures/mutant-sidecar.child.mjs", import.meta.url));
const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t94a",
  storeEpoch: 0,
} as StoreScope;
const H = (c: string) => c.repeat(64);
const CONTENT = {
  origin: SCOPE,
  erasureScope: "conv-1",
  epoch: 1,
  digest: `hmac-sha256:${H("1")}`,
  digestDomain: "keyed-content@1",
  byteLength: 3,
} as unknown as ContentRef;
const PROVIDER = fakeCredential("anthropic-api-key", 194);
const IMPORTED = fakeCredential("anthropic-api-key", 195);
type Channel = CustodyChannel & BrokerChannel;

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) {
    await cleanup();
  }
});
const exited = (c: ChildProcess) =>
  new Promise<void>((resolve) =>
    c.exitCode !== null || c.signalCode !== null ? resolve() : c.once("exit", () => resolve()),
  );
const tick = () => new Promise((resolve) => setImmediate(resolve));
/** The children of `pid` now, less the `ps` that lists them. */
function childrenOf(pid: number): number[] {
  const ps = spawnSync("/bin/ps", ["-A", "-o", "pid=,ppid="], { encoding: "utf8" });
  return ps.stdout
    .trim()
    .split("\n")
    .map((line) => line.trim().split(/\s+/u).map(Number))
    .filter(([child, parent]) => parent === pid && child !== ps.pid)
    .map(([child]) => child as number);
}
function tempRoot(): string {
  const root = mkdtempSync(join(tmpdir(), "heniochos-t94a-sidecar-"));
  cleanups.push(() => rmSync(root, { recursive: true, force: true }));
  return root;
}
/** A child this test forks itself, under the spawn-environment options, killed at teardown if alive. */
function forked(path: string): ChildProcess {
  const child = fork(path, [], {
    env: {},
    execArgv: [],
    serialization: "advanced",
    stdio: ["ignore", "ignore", "ignore", "ipc"],
  });
  cleanups.push(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGKILL");
    }
    await exited(child);
  });
  return child;
}
/** The keystore port of one content writer over `channel`, with custody's roots under `root`. */
function keystoreOn(channel: CustodyChannel, root: string) {
  const port = createKeystore(
    { dir: join(root, "keys"), custodyDir: join(root, "custody"), custody: "sidecar" },
    { channel },
  );
  cleanups.push(() => port.close());
  return port;
}
/** The started sidecar, its keystore port, and every frame this process received from it. */
async function rig() {
  const root = tempRoot();
  const started = await startCustodySidecar({
    imported: new Map([["IMPORTED_API_KEY", IMPORTED]]),
  });
  if (!started.ok) {
    throw new Error(started.error.code);
  }
  const sidecar: CustodySidecar = started.value;
  let isGone = false;
  void sidecar.lost.then(() => (isGone = true));
  cleanups.push(async () => {
    if (!isGone) {
      process.kill(sidecar.pid, "SIGKILL");
    }
    await sidecar.lost;
  });
  const frames: unknown[] = [];
  sidecar.channel.on("message", (m: unknown) => void frames.push(m));
  return { root, sidecar, frames, keystore: keystoreOn(sidecar.channel, root) };
}
async function connect(channel: Channel, drafts: EventDraft[] = []): Promise<EgressBrokerHandle> {
  const r = await connectBroker(
    channel,
    {},
    {
      append: async (d) => void drafts.push(...d),
      keyed: async () => `hmac-sha256:${H("0")}`,
      content: async () => CONTENT,
      // A stand-in decider: it permits a permitted route's credential consult with its binding (T94n.4).
      decider: {
        decide: async (facts) => ({
          verdict: "permit",
          ...(facts.credential ? { binding: facts.credential.binding } : {}),
        }),
      },
    },
  );
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
}
/** A loopback stub that answers 200 only when its slot holds `expected`, recording each slot it saw. */
async function stub(expected: string) {
  const seen: string[] = [];
  const server = http.createServer((req, res) =>
    req.resume().on("end", () => {
      const slot = String(req.headers["x-api-key"]);
      seen.push(slot);
      res.writeHead(slot === expected ? 200 : 401).end();
    }),
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  cleanups.push(
    () => new Promise((resolve) => (server.closeAllConnections(), server.close(resolve))),
  );
  return { port: (server.address() as net.AddressInfo).port, seen };
}
const policyFor = (port: number) =>
  ({
    schema: "heniochos/egress-policy@1",
    placement: "pl-1",
    grantSet: `sha256:${H("0")}`,
    version: 1,
    default: "deny",
    destinations: [],
    routes: [
      {
        id: "svc",
        from: { grant: "grant-svc" },
        upstream: { origin: `http://127.0.0.1:${port}`, tls: "loopback-plain" },
        verdict: "permit",
        http: [{ methods: ["POST"], paths: { exact: ["/v1/messages"] }, query: "none" }],
        credential: { slot: "x-api-key" },
      },
    ],
    addresses: { literals: ["127.0.0.1"] },
    presets: [],
  }) as unknown as EgressPolicy;
/** The one grant's compiled binding of secret `name` to the stub, and the policy naming it. */
function bindingTo(port: number, name: string) {
  const compiled = compileBindings(
    [
      {
        id: "grant-1",
        secret: { name, class: "provider-key" },
        destination: [`127.0.0.1:${port}`],
        exposure: "header",
      },
    ],
    policyFor(port),
  );
  if (!compiled.ok) {
    throw new Error(compiled.error.code);
  }
  return compiled.value;
}
const post = (url: string, headers: Readonly<Record<string, string>>) =>
  new Promise<number>((resolve, reject) => {
    const req = http.request(`${url}/v1/messages`, { method: "POST", headers }, (res) =>
      res.resume().on("end", () => resolve(res.statusCode ?? 0)),
    );
    req.on("error", reject);
    req.end("{}");
  });
const refusedAt = (port: number) =>
  new Promise((resolve) =>
    net
      .connect(port, "127.0.0.1")
      .on("error", (e: NodeJS.ErrnoException) => resolve(e.code))
      .on("connect", () => resolve("connected")),
  );
const payloads = (drafts: readonly EventDraft[], kind: string) =>
  drafts.filter((d) => d.kind === kind).map((d) => (d as unknown as { payload: unknown }).payload);
const outcomes = (drafts: readonly EventDraft[]) =>
  payloads(drafts, "secrets.bindings.bound").flatMap((p) =>
    (p as { bindings: { outcome: string; custody?: string }[] }).bindings.map((b) => [
      b.outcome,
      b.custody,
    ]),
  );
async function* chunks(value: string): AsyncIterable<Uint8Array> {
  yield new TextEncoder().encode(value);
}
const portOf = (handle: EgressBrokerHandle) =>
  handle.endpoint.kind === "loopback" ? handle.endpoint.port : 0;

/** What breaks "one child answers both ports": the children forked, the custody placement, and the pid each port reaches. */
function oneChildFailures(facts: {
  readonly forked: readonly number[];
  readonly placement: unknown;
  readonly custodyPid: number | undefined;
  readonly brokerPid: number;
}): string[] {
  const out: string[] = [];
  if (facts.forked.length !== 1) {
    out.push(`${facts.forked.length} children were forked`);
  }
  if (facts.placement !== "sidecar") {
    out.push("custody is not in the sidecar");
  }
  if (facts.custodyPid !== facts.brokerPid || facts.forked[0] !== facts.brokerPid) {
    out.push("the keystore port and the broker client reach different children");
  }
  return out;
}

describe("one child answers both ports (T94a AC1)", () => {
  it("forks one child, which the keystore port and the broker client are both given", async () => {
    const before = childrenOf(process.pid);
    const r = await rig();
    const forkedNow = childrenOf(process.pid).filter((p) => !before.includes(p));
    const handle = await connect(r.sidecar.channel);
    const report = await r.keystore.custody();
    expect(
      oneChildFailures({
        forked: forkedNow,
        placement: (report as { placement?: unknown }).placement,
        custodyPid: r.sidecar.pid,
        brokerPid: handle.pid,
      }),
    ).toEqual([]);
    await handle.close();
  });

  it("fails the check on a starter that forks one child per module", async () => {
    const root = tempRoot();
    const before = childrenOf(process.pid);
    const [custody, broker] = [forked(ENTRY), forked(ENTRY)];
    const forkedNow = childrenOf(process.pid).filter((p) => !before.includes(p));
    const report = await keystoreOn(custody as unknown as Channel, root).custody();
    const handle = await connect(broker as unknown as Channel);
    expect(
      oneChildFailures({
        forked: forkedNow,
        placement: (report as { placement?: unknown }).placement,
        custodyPid: custody.pid,
        brokerPid: handle.pid,
      }),
    ).toEqual([
      "2 children were forked",
      "the keystore port and the broker client reach different children",
    ]);
  });
});

describe("the broker reads secrets inside the child (T94a AC3; D-T59-5's hosting half)", () => {
  it("resolves custody's and the env-import values, refuses a name never put, and fills only the slot", async () => {
    const r = await rig();
    const upstream = await stub(PROVIDER);
    const drafts: EventDraft[] = [];
    const handle = await connect(r.sidecar.channel, drafts);
    expect(await r.keystore.secrets.put("PROVIDER_API_KEY", chunks(PROVIDER))).toEqual({
      kind: "stored",
    });
    const loaded = await handle.load(
      { id: "pl-1", origin: 1 },
      bindingTo(upstream.port, "PROVIDER_API_KEY").policy,
    );
    expect(loaded.ok).toBe(true);
    const results = [];
    for (const name of ["NEVER_PUT", "IMPORTED_API_KEY", "PROVIDER_API_KEY"]) {
      results.push(await handle.bind(bindingTo(upstream.port, name).bindings));
    }
    expect(results).toMatchObject([
      { ok: false, error: { code: "secret_unavailable" } },
      { ok: true },
      { ok: true },
    ]);
    expect(outcomes(drafts)).toEqual([
      ["secret_unavailable", undefined],
      ["resolved", "env-import"],
      ["resolved", "keystore"],
    ]);

    const minted = await handle.mint({
      id: "pl-1",
      run: { scope: SCOPE, run: "run-1" } as unknown as RunRef,
      origin: 1,
      expiresAt: "2030-01-01T00:00:00.000Z",
    });
    if (!minted.ok) {
      throw new Error(minted.error.code);
    }
    const model = brokeredHandle(minted.value, "svc");
    if (!model.ok) {
      throw new Error(model.error.code);
    }
    expect(await post(model.value.baseUrl, model.value.headers)).toBe(200);
    expect(upstream.seen).toEqual([PROVIDER]);
    await handle.flush();
    for (const value of [PROVIDER, IMPORTED]) {
      expect(serialize([r.frames, drafts]).includes(Buffer.from(value)), "a value came back").toBe(
        false,
      );
    }
    await handle.close();
  });

  it("keeps custody's frame dispatcher without a secret read", async () => {
    const r = await rig();
    expect(await r.keystore.secrets.put("PROVIDER_API_KEY", chunks(PROVIDER))).toEqual({
      kind: "stored",
    });
    const answer = new Promise((resolve) =>
      r.sidecar.channel.on("message", (m: unknown) => {
        const frame = m as { channel?: string; id?: string; result?: unknown };
        if (frame.channel === KEYSTORE_CHANNEL && frame.id === "raw-read") {
          resolve(frame.result);
        }
      }),
    );
    r.sidecar.channel.send({
      channel: KEYSTORE_CHANNEL,
      id: "raw-read",
      request: { op: "secret.read", name: "PROVIDER_API_KEY" },
    });
    expect(await answer).toMatchObject({ kind: "refused", code: "custody_op_unknown" });
  });

  it("records secret_unavailable on an entry with its secret source removed, and the stub gets no value", async () => {
    const root = tempRoot();
    const child = forked(MUTANT) as unknown as Channel;
    expect(await keystoreOn(child, root).secrets.put("PROVIDER_API_KEY", chunks(PROVIDER))).toEqual(
      { kind: "stored" },
    );
    const upstream = await stub(PROVIDER);
    const drafts: EventDraft[] = [];
    const handle = await connect(child, drafts);
    const binding = bindingTo(upstream.port, "PROVIDER_API_KEY");
    expect((await handle.load({ id: "pl-1", origin: 1 }, binding.policy)).ok).toBe(true);
    expect(await handle.bind(binding.bindings)).toMatchObject({
      ok: false,
      error: { code: "secret_unavailable" },
    });
    expect(outcomes(drafts)).toEqual([["secret_unavailable", undefined]]);
    const base = handle.routeBase("pl-1", "svc");
    expect(base.ok && (await post(base.value, {}))).toBe(401);
    expect(upstream.seen).not.toContain(PROVIDER);
  });
});

describe("killing the child fails both ports closed (T94a AC1; REQ-SEC-418)", () => {
  it("refuses custody and zero-fills its keys, leaves the broker unavailable and the listener closed, with no fallback", async () => {
    const r = await rig();
    const upstream = await stub(PROVIDER);
    const drafts: EventDraft[] = [];
    const handle = await connect(r.sidecar.channel, drafts);
    const policy = bindingTo(upstream.port, "PROVIDER_API_KEY").policy;
    expect((await handle.load({ id: "pl-1", origin: 1 }, policy)).ok).toBe(true);
    const base = handle.routeBase("pl-1", "svc");
    const keys = await r.keystore.scopeKeys({
      scope: { scope: SCOPE, erasureScope: "conv-1" } as ErasureScopeRef,
      epoch: 0,
    });
    if (!base.ok || keys.kind !== "released") {
      throw new Error("not set up");
    }

    process.kill(r.sidecar.pid, "SIGKILL");
    await r.sidecar.lost;
    await tick();

    expect([keys.keys.dek.every((b) => b === 0), keys.keys.mac.every((b) => b === 0)]).toEqual([
      true,
      true,
    ]);
    expect(await r.keystore.custody()).toMatchObject({ code: "custody_unavailable" });
    expect(handle.state()).toBe("unavailable");
    expect(handle.routeBase("pl-1", "svc")).toMatchObject({
      ok: false,
      error: { code: "egress_unavailable" },
    });
    expect(await handle.load({ id: "pl-1" }, { ...policy, version: 2 })).toMatchObject({
      ok: false,
      error: { code: "egress_unavailable" },
    });
    expect(await refusedAt(portOf(handle))).toBe("ECONNREFUSED");
    await expect(post(base.value, {})).rejects.toMatchObject({ code: "ECONNREFUSED" });
    expect(upstream.seen).toEqual([]);
    expect(
      payloads(drafts, "egress.broker.lifecycle").map((p) => (p as { state: string }).state),
    ).toEqual(["started", "ready", "crashed"]);
  });
});

describe("one run's broker at a time, and the lifeline (T94a AC1)", () => {
  it("serves two brokers in turn over the one child, with custody open and its pid unchanged", async () => {
    const r = await rig();
    const first = await connect(r.sidecar.channel);
    await first.close();
    const second = await connect(r.sidecar.channel);
    expect([first.pid, second.pid]).toEqual([r.sidecar.pid, r.sidecar.pid]);
    expect(portOf(second)).toBeGreaterThan(0);
    expect(await r.keystore.custody()).toMatchObject({ placement: "sidecar" });
    await second.close();
  });

  it("never answers a second broker on an entry that serves one broker module only", async () => {
    const child = forked(MUTANT) as unknown as Channel;
    await (await connect(child)).close();
    const second = connectBroker(
      child,
      {},
      { append: async () => undefined, keyed: async () => `hmac-sha256:${H("0")}` },
    );
    // The test's bound on the second connect: the real entry answers it at once (the case above).
    const bound = new Promise((resolve) => setTimeout(() => resolve("unanswered"), 3_000).unref());
    expect(await Promise.race([second.then(() => "answered"), bound])).toBe("unanswered");
  });

  it("ends the child, with both modules closed, when this side closes the channel", async () => {
    const r = await rig();
    const handle = await connect(r.sidecar.channel);
    expect(await r.keystore.custody()).toMatchObject({ placement: "sidecar" });
    const code = new Promise((resolve) =>
      (r.sidecar.channel as unknown as ChildProcess).once("exit", (c) => resolve(c)),
    );
    await r.sidecar.stop();
    await tick();
    expect(await code).toBe(0);
    expect(childrenOf(process.pid)).not.toContain(r.sidecar.pid);
    expect(await r.keystore.custody()).toMatchObject({ code: "custody_unavailable" });
    expect(handle.state()).toBe("unavailable");
    expect(await refusedAt(portOf(handle))).toBe("ECONNREFUSED");
  });
});
