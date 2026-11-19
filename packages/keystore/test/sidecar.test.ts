// T32 AC1, AC4, AC5 and AC6 over the custody child (REQ-ARCH-930, REQ-SEC-429, -434, -437,
// REQ-PLAT-517): the port cases again in the sidecar placement; the run fixture's inbound frames hold
// exactly its scope's data and MAC keys, recomputed from the temporary roots, and custody never sees
// plaintext; no frame carries a stored secret and raw requests for the KEK, a secret or a master are
// refused; a fixture run's keys.db, ledger store, events, export, log and workspace hold no KEK; a
// command-line fixture takes a secret on stdin and no process's argv carries it; custody's loss or
// silence fails closed, MAC verification included (T50 AC4). Teardown kills every child and removes every root.
import {
  type ChildProcess,
  type Serializable,
  execFileSync,
  fork,
  spawn,
} from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { serialize } from "node:v8";
import { fakeCredential } from "@heniochos/contracts";
import {
  type CustodyChannel,
  KEYSTORE_CHANNEL,
  type KeystoreConfig,
  createKeystore,
  firstWriteEvidence,
  serveCustody,
} from "@heniochos/keystore";
import { afterAll, describe, expect, it } from "vitest";
import { deriveScopeKeys, scopeSubject, unwrapKey } from "../src/hierarchy.js";
import { type Make, PORT_CASES } from "./cases.js";
import {
  type Roots,
  byteArrays,
  filesUnder,
  holders,
  holds,
  scopeOf,
  stream,
  tempRoots,
  text,
} from "./support.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const CUSTODY = join(HERE, "fixtures", "custody.child.mjs");
const CLI = join(HERE, "fixtures", "put-secret.child.mjs");
const children: ChildProcess[] = [];
const pids: number[] = [];
const all: Roots[] = [];
afterAll(() => {
  for (const c of children) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill("SIGKILL");
    }
  }
  for (const pid of pids) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // already gone
    }
  }
  for (const r of all) {
    r.remove();
  }
});
const roots = (label: string) => ((r) => (all.push(r), r))(tempRoots(label));
const A = scopeOf("conv-a");
const B = scopeOf("conv-b");
const eq = (a: Uint8Array | null | undefined, b: Uint8Array) =>
  a instanceof Uint8Array && Buffer.from(a).equals(Buffer.from(b));
const keystoreFrame = (
  m: unknown,
): m is { channel: string; id: string; request?: { op: string }; result?: unknown } =>
  (m as { channel?: unknown } | null)?.channel === KEYSTORE_CHANNEL;

/** A custody child under the spawn-environment contract: an empty environment, no argument, and its output kept as its log. */
function custodyChild(): { readonly child: ChildProcess; readonly log: () => string } {
  const child = fork(CUSTODY, [], {
    env: {},
    execArgv: [],
    serialization: "advanced",
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });
  children.push(child);
  let log = "";
  child.stdout?.on("data", (d: Buffer) => (log += d.toString()));
  child.stderr?.on("data", (d: Buffer) => (log += d.toString()));
  return { child, log: () => log };
}
/** The child's channel with every frame recorded each way. */
function recorded(child: ChildProcess) {
  const sent: unknown[] = [];
  const received: unknown[] = [];
  child.on("message", (m) => received.push(m));
  const channel: CustodyChannel = {
    send: (m: unknown, cb?: (e: Error | null) => void) => (
      sent.push(m),
      child.send(m as Serializable, cb)
    ),
    on: (event: string, listener: (...args: unknown[]) => void) => child.on(event, listener),
    off: (event: string, listener: (...args: unknown[]) => void) => child.off(event, listener),
  };
  return { channel, sent, received };
}
/** Settles once process `pid` is gone (bounded at 5 s). */
async function gone(pid: number): Promise<void> {
  for (let i = 0; i < 100; i++) {
    try {
      process.kill(pid, 0);
    } catch {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}
const exited = (c: ChildProcess) =>
  new Promise<void>((resolve) =>
    c.exitCode !== null || c.signalCode !== null ? resolve() : c.once("exit", () => resolve()),
  );
/** One raw frame and its answer. */
function raw(child: ChildProcess, request: Record<string, unknown>): Promise<unknown> {
  const id = `raw-${Math.random().toString(16).slice(2)}`;
  return new Promise((resolve) => {
    const on = (m: unknown) => {
      if (keystoreFrame(m) && m.id === id) {
        resolve((child.off("message", on), m.result));
      }
    };
    child.on("message", on);
    child.send({ channel: KEYSTORE_CHANNEL, id, request } as Serializable);
  });
}
const sidecar = (
  r: Roots,
  child: CustodyChannel | ChildProcess,
  config: Partial<KeystoreConfig> = {},
) =>
  createKeystore(
    { dir: r.dir, custodyDir: r.custodyDir, custody: "sidecar", ...config },
    { channel: child as CustodyChannel },
  );

describe("the port cases over a custody child (AC1)", () => {
  const byRoot = new Map<string, ChildProcess>();
  const make: Make = (r, config) => {
    const child = byRoot.get(r.root) ?? custodyChild().child;
    byRoot.set(r.root, child);
    return sidecar(r, child, config);
  };
  for (const c of PORT_CASES) {
    it(
      c.id,
      async () => {
        const checks = await c.run(make, "sidecar");
        expect(checks.filter((x) => !x.holds).map((x) => x.name)).toEqual([]);
      },
      30_000,
    );
  }
});

describe("the run process's key handles (AC1, AC5; REQ-ARCH-930, REQ-SEC-434)", () => {
  it("receive exactly the run's scope data and MAC keys, and custody never sees the plaintext", async () => {
    const r = roots("handles");
    const other = custodyChild().child;
    const b = sidecar(r, other);
    expect((await b.seal(B, 0, text("another conversation"))).kind).toBe("sealed");
    await b.close();
    other.kill("SIGKILL");
    const { child } = custodyChild();
    const rec = recorded(child);
    const ks = sidecar(r, rec.channel);
    const plaintext = "captured in conversation a";
    const sealed = await ks.seal(A, 0, text(plaintext));
    if (sealed.kind !== "sealed") {
      throw new Error("not sealed");
    }
    expect((await ks.open(sealed.ref, sealed.ciphertext)).kind).toBe("opened");
    const kek = readFileSync(join(r.custodyDir, "kek-0.key"));
    const db = new DatabaseSync(join(r.dir, "keys.db"), { readOnly: true });
    const scopeKey = (s: typeof A) => {
      const row = db
        .prepare("SELECT id, wrapped FROM keys WHERE class = 'scope-key' AND subject = ?")
        .get(scopeSubject(s)) as Record<string, unknown>;
      return unwrapKey(
        kek,
        { id: String(row.id), class: "scope-key", subject: scopeSubject(s), epoch: 0 },
        row.wrapped as Uint8Array,
      ) as Buffer;
    };
    const [skA, skB] = [scopeKey(A), scopeKey(B)];
    db.close();
    const [a, bk] = [
      deriveScopeKeys(skA, scopeSubject(A), 0),
      deriveScopeKeys(skB, scopeSubject(B), 0),
    ];
    const inbound = rec.received.filter(keystoreFrame).flatMap((m) => byteArrays(m));
    expect(inbound.map((x) => [eq(x, a.dek), eq(x, a.mac)])).toEqual([
      [true, false],
      [false, true],
    ]);
    for (const forbidden of [kek, skA, skB, bk.dek, bk.mac]) {
      expect(inbound.some((x) => eq(x, forbidden))).toBe(false);
    }
    expect(rec.sent.filter(keystoreFrame).map((m) => m.request?.op)).toEqual(["open", "keys"]);
    expect(rec.sent.some((m) => holds(serialize(m), text(plaintext)))).toBe(false);
    await ks.close();
    expect(inbound.every((x) => x.every((v) => v === 0))).toBe(true);
  }, 30_000);

  it("carry no stored secret back, and custody refuses the KEK, a secret, a master and an unlisted request (REQ-PLAT-517)", async () => {
    const r = roots("frames");
    const { child } = custodyChild();
    const rec = recorded(child);
    const ks = sidecar(r, rec.channel);
    const secret = text(fakeCredential("github-token", 21));
    expect(
      await ks.secrets.put("code-host-token", stream(secret.slice(0, 10), secret.slice(10))),
    ).toEqual({ kind: "stored" });
    const results = [
      await ks.secrets.has("code-host-token"),
      await ks.custody(),
      await ks.seal(A, 0, text("x")),
      await ks.checkBackupSet({ files: [] }),
      await ks.secrets.remove("nothing"),
    ];
    for (const cls of ["kek", "secret", "master"]) {
      expect(
        await raw(child, {
          op: "keys",
          class: cls,
          scope: A,
          epoch: 0,
          writer: "w-raw",
          create: true,
        }),
        cls,
      ).toMatchObject({ code: "key_class_not_releasable" });
    }
    for (const op of ["secret.get", "unwrap", "export"]) {
      expect(await raw(child, { op, name: "code-host-token" }), op).toMatchObject({
        code: "custody_op_unknown",
      });
    }
    expect([...rec.received, ...results].some((m) => holds(serialize(m), secret))).toBe(false);
    await ks.close();
  }, 30_000);
});

describe("a fixture run's files (AC4; REQ-SEC-429)", () => {
  it("hold no form of the KEK: keys.db, the ledger store, events, the export, the log and the workspace", async () => {
    const r = roots("scan");
    const [ledger, workspace] = [join(r.root, "ledger"), join(r.root, "workspace")];
    mkdirSync(ledger);
    mkdirSync(workspace);
    const { child, log } = custodyChild();
    const ks = sidecar(r, child, { workloadRoots: [workspace] });
    const records: unknown[] = [];
    const store = new DatabaseSync(join(ledger, "store.db"));
    store.exec(
      "CREATE TABLE events (seq INTEGER PRIMARY KEY, body TEXT NOT NULL); CREATE TABLE blobs (digest TEXT PRIMARY KEY, bytes BLOB NOT NULL);",
    );
    for (const [i, output] of [
      "ls printed three files",
      "the test run passed",
      "a diff of two lines",
    ].entries()) {
      const sealed = await ks.seal(A, 0, text(output));
      const evidence = firstWriteEvidence(sealed);
      if (sealed.kind !== "sealed" || !evidence.ok) {
        throw new Error("not sealed");
      }
      records.push(evidence.value);
      store.prepare("INSERT INTO events (body) VALUES (?)").run(JSON.stringify(evidence.value));
      store
        .prepare("INSERT INTO blobs VALUES (?, ?)")
        .run(evidence.value.sealed, sealed.ciphertext);
      writeFileSync(join(workspace, `output-${i}.txt`), output);
    }
    expect(
      (await ks.secrets.put("provider-key", stream(text(fakeCredential("anthropic-api-key", 9)))))
        .kind,
    ).toBe("stored");
    const report = await ks.custody();
    records.push(report);
    store.prepare("INSERT INTO events (body) VALUES (?)").run(JSON.stringify(report));
    store.close();
    writeFileSync(join(r.root, "events.jsonl"), records.map((x) => JSON.stringify(x)).join("\n"));
    writeFileSync(join(r.root, "export.json"), JSON.stringify({ records }));
    await ks.close();
    child.kill("SIGTERM");
    await exited(child);
    writeFileSync(join(r.root, "custody.log"), log());
    const kekFile = join(r.custodyDir, "kek-0.key");
    const kek = readFileSync(kekFile);
    const scanned = [
      ...filesUnder(r.dir),
      ...filesUnder(ledger),
      join(r.root, "events.jsonl"),
      join(r.root, "export.json"),
      join(r.root, "custody.log"),
      ...filesUnder(workspace),
    ];
    expect(scanned.length).toBeGreaterThanOrEqual(8);
    expect(holders(scanned, [kek])).toEqual([]);
    expect(holders([kekFile], [kek])).toEqual([kekFile]);
  }, 30_000);
});

describe("secrets enter through stdin, never argv (AC6; REQ-SEC-437)", () => {
  it("a command-line fixture stores a secret read from stdin, and neither process's argv carries it", async () => {
    const r = roots("argv");
    const secret = fakeCredential("anthropic-api-key", 37);
    const cli = spawn(process.execPath, [CLI, r.dir, r.custodyDir, "provider-key"], {
      env: {},
      stdio: ["pipe", "pipe", "pipe"],
    });
    children.push(cli);
    cli.stdin?.end(Buffer.from(secret));
    const line = await new Promise<string>((resolve) =>
      createInterface({ input: cli.stdout as NodeJS.ReadableStream }).once("line", resolve),
    );
    const out = JSON.parse(line) as { put: string; has: string; pids: number[] };
    pids.push(...out.pids);
    expect([out.put, out.has, out.pids.length]).toEqual(["stored", "present", 2]);
    for (const pid of out.pids) {
      const argv = execFileSync("ps", ["-o", "args=", "-p", String(pid)], { encoding: "utf8" });
      expect(argv).toContain(".child.mjs");
      expect(argv.includes(secret)).toBe(false);
    }
    cli.kill("SIGKILL");
    await exited(cli);
    await gone(out.pids[1] as number);
    expect(holders(filesUnder(r.root), [text(secret)])).toEqual([]);
  }, 30_000);

  it("the custody child's own argv names its script only, and the keystore's source spawns nothing", () => {
    const { child } = custodyChild();
    const reply = new Promise<{ argv: string[]; execArgv: string[] }>((resolve) =>
      child.on(
        "message",
        (m) =>
          (m as { probe?: string }).probe === "argv" &&
          resolve(m as { argv: string[]; execArgv: string[] }),
      ),
    );
    child.send({ probe: "argv" });
    const src = join(HERE, "..", "src");
    for (const f of filesUnder(src)) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(
        /node:child_process|\bspawn\(|\bexecFile|\/usr\/bin\/security/u,
      );
    }
    return reply.then((m) =>
      expect([m.argv.length, m.argv[1]?.endsWith("custody.child.mjs"), m.execArgv]).toEqual([
        2,
        true,
        [],
      ]),
    );
  }, 30_000);
});

describe("the custody module's own copies (REQ-SEC-434)", () => {
  it("zero-fills a released key pair once its frame is written, and a secret once it is wrapped", async () => {
    const r = roots("copies");
    const listeners: Record<string, (m?: unknown) => void> = {};
    const replies: { result: { dek?: Uint8Array; mac?: Uint8Array } }[] = [];
    const channel: CustodyChannel = {
      send: (m: unknown, cb?: (e: Error | null) => void) => (
        replies.push(m as never),
        cb?.(null),
        true
      ),
      on: (event: string, l: (...args: unknown[]) => void) =>
        void (listeners[event] = l as (m?: unknown) => void),
      off: () => undefined,
    };
    const server = serveCustody(channel);
    const frame = (id: string, request: Record<string, unknown>) =>
      listeners.message?.({ channel: KEYSTORE_CHANNEL, id, request });
    frame("1", {
      op: "open",
      config: { dir: r.dir, custodyDir: r.custodyDir, custody: "sidecar" },
    });
    const value = text(fakeCredential("npm-token", 4));
    frame("2", { op: "secret.put", name: "registry-token", value });
    frame("3", { op: "keys", class: "scope-key", scope: A, epoch: 0, writer: "w-1", create: true });
    expect(replies.map((m) => (m.result as { kind?: string }).kind)).toEqual([
      "opened",
      "stored",
      "released",
    ]);
    const released = replies[2]?.result as { dek: Uint8Array; mac: Uint8Array };
    expect([
      released.dek.byteLength,
      released.dek.every((v) => v === 0),
      released.mac.every((v) => v === 0),
      value.every((v) => v === 0),
    ]).toEqual([32, true, true, true]);
    listeners.disconnect?.();
    await server.closed;
  });
});

describe("custody's loss or silence fails closed", () => {
  it("refuses every later call and zero-fills the keys the port held once the child is gone", async () => {
    const r = roots("gone");
    const { child } = custodyChild();
    const ks = sidecar(r, child);
    const keys = await ks.scopeKeys({ scope: A, epoch: 0 });
    const minted = await ks.mac.mint("grant-token", "run-1", text("grant"));
    if (keys.kind !== "released" || minted.kind !== "minted") {
      throw new Error("not released");
    }
    expect(await ks.mac.verify(minted.token, text("grant"))).toEqual({ kind: "verified" });
    child.kill("SIGKILL");
    await exited(child);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect([keys.keys.dek.every((v) => v === 0), keys.keys.mac.every((v) => v === 0)]).toEqual([
      true,
      true,
    ]);
    expect(await ks.seal(A, 0, text("after"))).toMatchObject({
      kind: "refused",
      code: "custody_unavailable",
    });
    expect(await ks.custody()).toMatchObject({ kind: "refused", code: "custody_unavailable" });
    // T50 AC4 (REQ-PLAT-513): with custody unreachable, a token that verified before fails closed with a typed reason.
    expect(await ks.mac.verify(minted.token, text("grant"))).toMatchObject({
      kind: "refused",
      code: "custody_unavailable",
    });
    await ks.close();
  }, 30_000);

  it("refuses a call custody does not answer in time, and zero-fills a reply that arrives later", async () => {
    const r = roots("silent");
    let listener: ((m: unknown) => void) | undefined;
    const late: Uint8Array[] = [];
    const channel: CustodyChannel = {
      send: (m: unknown) => {
        const f = m as { id: string; request: { op: string } };
        const reply =
          f.request.op === "open"
            ? { kind: "opened" }
            : {
                kind: "released",
                lease: "l-1",
                dek: new Uint8Array(32).fill(7),
                mac: new Uint8Array(32).fill(9),
              };
        if (f.request.op === "keys") {
          late.push((reply as { dek: Uint8Array }).dek, (reply as { mac: Uint8Array }).mac);
        }
        setTimeout(
          () => listener?.({ channel: KEYSTORE_CHANNEL, id: f.id, result: reply }),
          f.request.op === "open" ? 0 : 120,
        );
        return true;
      },
      on: (event: string, l: (...args: unknown[]) => void) =>
        event === "message" ? (listener = l as (m: unknown) => void) : undefined,
      off: () => undefined,
    };
    const ks = sidecar(r, channel, { callTimeoutMs: 40 });
    expect(await ks.seal(A, 0, text("x"))).toMatchObject({
      kind: "refused",
      code: "custody_unavailable",
    });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(late.length).toBe(2);
    expect(late.every((b) => b.every((v) => v === 0))).toBe(true);
    await ks.close();
  }, 30_000);
});
