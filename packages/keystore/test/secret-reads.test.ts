import "./no-network.js";
// T94a deliverable 1 (SD-182; ADR-297; S4 §3.1, §3.3): the custody and broker child's two secret reads,
// over a custody module served on an in-process channel. Custody's read answers a secret `secret.put`
// stored with a fresh copy and custody `keystore`, refuses `custody_locked` before the first frame
// opens custody, and is no custody request, so a frame asking for it is refused. The env-import holder
// answers its names with fresh copies and custody `env-import`, and zero-fills them when the channel
// goes. Every root is a per-test temporary directory, removed after; the values are fake credentials.
import { fakeCredential } from "@heniochos/contracts";
import {
  type CustodyChannel,
  KEYSTORE_CHANNEL,
  custodySecretSource,
  holdImportedSecrets,
  serveCustody,
} from "@heniochos/keystore";
import { afterAll, describe, expect, it, vi } from "vitest";
import { type Roots, tempRoots, text } from "./support.js";

const all: Roots[] = [];
afterAll(() => {
  for (const r of all) {
    r.remove();
  }
});
const REF = { name: "PROVIDER_API_KEY", class: "provider-key" } as const;

/** A custody module on an in-process channel, with each reply and a way to fire the channel's events. */
function served() {
  const roots = tempRoots("reads");
  all.push(roots);
  const listeners: Record<string, ((m?: unknown) => void)[]> = {};
  const replies: { id: string; result: Record<string, unknown> }[] = [];
  const channel: CustodyChannel = {
    send: (m: unknown, cb?: (e: Error | null) => void) => (replies.push(m as never), cb?.(null)),
    on: (event: string, l: (...args: unknown[]) => void) =>
      void (listeners[event] ??= []).push(l as (m?: unknown) => void),
    off: (event: string, l: (...args: unknown[]) => void) =>
      void (listeners[event] = (listeners[event] ?? []).filter((x) => x !== l)),
  };
  const fire = (event: string, m?: unknown) => {
    for (const l of listeners[event] ?? []) {
      l(m);
    }
  };
  const frame = (id: string, request: Record<string, unknown>) =>
    fire("message", { channel: KEYSTORE_CHANNEL, id, request });
  const open = () =>
    frame("open", {
      op: "open",
      config: { dir: roots.dir, custodyDir: roots.custodyDir, custody: "sidecar" },
    });
  return { channel, server: serveCustody(channel), fire, frame, open, replies };
}

describe("custody's in-process read (T94a deliverable 1)", () => {
  it("answers a stored secret with a fresh copy and custody keystore, each read its own", async () => {
    const s = served();
    const source = custodySecretSource(s.server);
    s.open();
    const value = fakeCredential("anthropic-api-key", 94);
    s.frame("put", { op: "secret.put", name: REF.name, value: text(value) });
    const [first, second] = [await source.resolve(REF), await source.resolve(REF)];
    if (!("value" in first) || !("value" in second)) {
      throw new Error("not resolved");
    }
    expect([first.custody, Buffer.from(first.value).toString()]).toEqual(["keystore", value]);
    first.value.fill(0);
    expect(Buffer.from(second.value).toString()).toBe(value);
    expect(await source.resolve({ name: "NEVER_PUT", class: "provider-key" })).toMatchObject({
      kind: "refused",
      code: "secret_unavailable",
    });
    s.server.close();
  });

  it("refuses custody_locked before the first frame opens custody, and custody_unavailable once it closed", async () => {
    const s = served();
    const source = custodySecretSource(s.server);
    expect(await source.resolve(REF)).toMatchObject({ code: "custody_locked" });
    s.open();
    s.fire("disconnect");
    await s.server.closed;
    expect(await source.resolve(REF)).toMatchObject({ code: "custody_unavailable" });
  });

  it("is no custody request: a frame asking for a secret's value is refused, and no reply carries it", async () => {
    const s = served();
    custodySecretSource(s.server);
    s.open();
    const value = fakeCredential("npm-token", 94);
    s.frame("put", { op: "secret.put", name: REF.name, value: text(value) });
    for (const op of ["read", "secret.read", "secret.get", "resolve"]) {
      s.frame(op, { op, name: REF.name });
    }
    const refused = s.replies.slice(2).map((m) => m.result.code);
    expect(refused).toEqual(Array(4).fill("custody_op_unknown"));
    expect(JSON.stringify(s.replies)).not.toContain(value);
    s.server.close();
  });

  it("is refused for a custody module this process does not serve", () => {
    expect(() =>
      custodySecretSource({ closed: Promise.resolve(), close: () => undefined }),
    ).toThrow(expect.objectContaining({ code: "keystore/config_invalid" }));
  });
});

describe("the env-import holder (T94a deliverable 1; T94a ruling 2)", () => {
  it("answers its names with fresh copies and custody env-import, and zero-fills the caller's bytes", async () => {
    const s = served();
    const holder = holdImportedSecrets(s.channel);
    const given = text(fakeCredential("anthropic-api-key", 95));
    const expected = Buffer.from(given).toString();
    expect(holder.put(REF.name, given)).toEqual({ kind: "stored" });
    expect(given.every((b) => b === 0)).toBe(true);
    const read = await holder.resolve(REF);
    if (!("value" in read)) {
      throw new Error("not resolved");
    }
    expect([read.custody, Buffer.from(read.value).toString(), holder.has(REF.name)]).toEqual([
      "env-import",
      expected,
      true,
    ]);
    read.value.fill(0);
    expect(await holder.resolve(REF)).toMatchObject({ custody: "env-import" });
    expect(await holder.resolve({ name: "NOT_IMPORTED", class: "provider-key" })).toMatchObject({
      code: "secret_unavailable",
    });
  });

  it("refuses a name a secret reference cannot carry and an empty value", () => {
    const holder = holdImportedSecrets(served().channel);
    expect([
      holder.put("lower-case", text("x")),
      holder.put(REF.name, new Uint8Array()),
    ]).toMatchObject([{ code: "secret_name_invalid" }, { code: "secret_value_invalid" }]);
  });

  it("zero-fills what it holds when the channel goes, and holds nothing after", () => {
    const s = served();
    const holder = holdImportedSecrets(s.channel);
    // Watch the holder store its own copy of the value, to see that copy zero-filled at the disconnect.
    const stores = vi.spyOn(Map.prototype, "set");
    holder.put(REF.name, text(fakeCredential("anthropic-api-key", 96)));
    const internal = stores.mock.calls
      .map(([, v]) => v as unknown)
      .filter((v): v is Uint8Array => v instanceof Uint8Array);
    stores.mockRestore();
    expect(internal.map((v) => v.some((b) => b !== 0))).toEqual([true]);
    s.fire("disconnect");
    expect(internal.map((v) => v.every((b) => b === 0))).toEqual([true]);
    expect([holder.has(REF.name), holder.put(REF.name, text("y"))]).toMatchObject([
      false,
      { code: "custody_unavailable" },
    ]);
  });
});
