// T31 AC1, AC2, AC3 and AC9 at the fixture layer (REQ-PLAT-500, -502, -505, -508, REQ-HST-231; SD-110):
// bootstrap on a fixture host creates the local deployment, tenant and owner with explicit membership and
// a finite status set, and pairing is refused as C1; a public lookup needs an authenticated auth session
// and an admitted store first, and a foreign StoreId is refused the same way whether or not the foreign
// store or record exists (HOST-04l's two lookups: another home's store, and a store that does not exist);
// the principal-method registry is closed, and a run credential is refused on every principal-control
// namespace and the receipt path, so a fixture adapter holding one obtains none of REQ-HST-231's five
// powers. Every id is fictitious; nothing reads the OS user, a home path or the host name.
import { timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type RunRef, type StoreScope, check } from "@heniochos/contracts";
import {
  IDENTITY_KINDS,
  IDENTITY_STATUSES,
  PRINCIPAL_METHODS,
  type PrincipalRef,
  type TenantRef,
} from "@heniochos/contracts/authority";
import { ENGINE_METHODS, type EngineAuthority } from "@heniochos/contracts/engine";
import type { OperationRef } from "@heniochos/contracts/run";
import * as authority from "@heniochos/authority";
import {
  type LocalIdentity,
  type ResourceReader,
  type RunCredential,
  bootstrapLocalIdentity,
} from "@heniochos/authority";
import { describe, expect, expectTypeOf, it } from "vitest";

const SCHEMAS = new URL("../../contracts/schemas/identity/", import.meta.url);
const schema = (name: string) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`${name}.1.json`, SCHEMAS)), "utf8")) as object;
const valid = (name: string, v: unknown) => check(schema(name), JSON.parse(JSON.stringify(v))).ok;
const INSTALLATION = `sha256:${"a".repeat(64)}`;
/** A fixture host: in process, fictitious ids from a counter, a fixed installation digest and operator designation. */
const host = (home: string, over: Record<string, unknown> = {}) => {
  let n = 0;
  return {
    channel: "in-process",
    installation: INSTALLATION,
    operator: `operator-${home}`,
    ids: () => `${home}-id-${(n += 1)}`,
    ...over,
  } as authority.TrustedLocalHost;
};
/** An in-memory store reader that counts every call: runs by id, receipts by operation id. */
const reader =
  (runs: readonly string[], receipts: readonly string[], calls: string[]) =>
  (store: StoreScope): ResourceReader => ({
    run: async (r: RunRef) => (
      calls.push(`${store.store}:run:${r.run}`),
      runs.includes(r.run) ? { run: r.run, state: "running" } : undefined
    ),
    receipt: async (o: OperationRef) => (
      calls.push(`${store.store}:receipt:${o.id}`),
      receipts.includes(o.id) ? { operation: o.id, accepted: true } : undefined
    ),
  });
const home = (name: string, calls: string[]) => {
  const i = bootstrapLocalIdentity(host(name), {
    stores: [{ store: `${name}-store`, storeEpoch: 0 }],
    reader: reader(["run-1"], ["op-1"], calls),
  });
  if (!i.ok) {
    throw new Error(i.error.code);
  }
  return i.value;
};
const session = (i: LocalIdentity, ceiling?: readonly string[]) => {
  const s = i.openAuthSession(ceiling);
  if (!s.ok) {
    throw new Error(s.error.code);
  }
  return s.value;
};
const codeOf = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
const runCredential = (i: LocalIdentity): RunCredential => ({
  kind: "run",
  run: { scope: i.stores[0] as StoreScope, run: "run-1" } as RunRef,
});
const bytes = (v: unknown) => Buffer.from(JSON.stringify(v));
const sameBytes = (a: unknown, b: unknown) =>
  bytes(a).length === bytes(b).length && timingSafeEqual(bytes(a), bytes(b));

describe("bootstrap through the trusted local host (AC1; REQ-PLAT-500, REQ-PLAT-508)", () => {
  it("creates the deployment, tenant, owner and local device, each a valid record that names what it is a member of", () => {
    const i = home("home-a", []);
    session(i);
    const records = i.records();
    expect(records.map((r) => r.kind)).toEqual([
      "deployment",
      "tenant",
      "principal",
      "device",
      "session",
    ]);
    for (const r of records) {
      expect(valid("record", r), r.kind).toBe(true);
    }
    const [dep, ten, pri, dev, ses] = records as unknown as Record<string, unknown>[];
    expect(ten?.deployment).toBe(dep?.id);
    expect(pri?.tenant).toEqual(i.tenant);
    expect(i.tenant).toEqual({ deployment: dep?.id, tenant: ten?.id });
    expect(i.owner).toEqual({ ...i.tenant, principal: pri?.id });
    expect([dev?.principal, ses?.principal]).toEqual([i.owner, i.owner]);
    expect([dev?.binding, ses?.device]).toEqual([INSTALLATION, dev?.id]);
    expect(
      records.every(
        (r) => (IDENTITY_STATUSES as readonly string[]).includes(r.status) && r.status === "active",
      ),
    ).toBe(true);
    expect(i.stores).toEqual([{ ...i.tenant, store: "home-a-store", storeEpoch: 0 }]);
    expect(valid("tenant-ref", i.tenant) && valid("principal-ref", i.owner)).toBe(true);
  });

  it("keeps the six kinds distinct opaque identities: branded types, content-free ids, explicit membership and a closed status set", () => {
    expect([...IDENTITY_KINDS]).toEqual([
      "deployment",
      "tenant",
      "principal",
      "device",
      "session",
      "delegation",
    ]);
    expectTypeOf<PrincipalRef["principal"]>().not.toEqualTypeOf<TenantRef["tenant"]>();
    expectTypeOf<TenantRef["tenant"]>().not.toEqualTypeOf<TenantRef["deployment"]>();
    const tenantOnly = (t: TenantRef["tenant"]) => t;
    const i = home("home-a", []);
    // @ts-expect-error a principal id is not a tenant id
    tenantOnly(i.owner.principal);
    const ids = i.records().map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((x) => /^home-a-id-\d+$/u.test(x))).toBe(true);
    const principal = {
      kind: "principal",
      id: "p-1",
      tenant: { deployment: "d-1", tenant: "t-1" },
      generation: 1,
      status: "active",
    };
    expect(valid("record", principal)).toBe(true);
    expect(valid("record", { ...principal, status: "suspended" })).toBe(false);
    expect(valid("record", { ...principal, tenant: undefined })).toBe(false);
    expect(valid("record", { ...principal, kind: "group" })).toBe(false);
    expect(
      valid("record", {
        kind: "delegation",
        id: "dl-1",
        principal: { ...principal.tenant, principal: "p-1" },
        delegate: { ...principal.tenant, principal: "p-2" },
        status: "active",
      }),
    ).toBe(true);
  });

  it("refuses an untrusted channel, a reused or malformed id and an operator id among the principals; pairing is C1", () => {
    const opts = { stores: [{ store: "s-1", storeEpoch: 0 }], reader: reader([], [], []) };
    expect(codeOf(bootstrapLocalIdentity(host("h", { channel: "network" }), opts))).toBe(
      "not_authenticated",
    );
    expect(codeOf(bootstrapLocalIdentity(host("h", { ids: () => "same-id" }), opts))).toBe(
      "config_invalid",
    );
    expect(codeOf(bootstrapLocalIdentity(host("h", { ids: () => "has a space" }), opts))).toBe(
      "config_invalid",
    );
    expect(codeOf(bootstrapLocalIdentity(host("h", { operator: "h-id-1" }), opts))).toBe(
      "config_invalid",
    );
    expect(codeOf(bootstrapLocalIdentity(host("h", { installation: "not-a-digest" }), opts))).toBe(
      "config_invalid",
    );
    expect(
      codeOf(
        bootstrapLocalIdentity(host("h"), {
          ...opts,
          stores: [
            { store: "s-1", storeEpoch: 0 },
            { store: "s-1", storeEpoch: 1 },
          ],
        }),
      ),
    ).toBe("config_invalid");
    expect(codeOf(bootstrapLocalIdentity(host("h"), { ...opts, stores: [] }))).toBe(
      "config_invalid",
    );
    let n = 0;
    const exhausted = bootstrapLocalIdentity(
      host("h", { ids: () => `h-id-${Math.min((n += 1), 4)}` }),
      opts,
    );
    expect(exhausted.ok && codeOf(exhausted.value.openAuthSession())).toBe("config_invalid");
    expect(codeOf(home("home-a", []).pair({ device: "laptop", ceiling: ["run.start"] }))).toBe(
      "feature_unavailable",
    );
  });
});

describe("authentication and an admitted store before every public lookup (AC2, AC9; REQ-PLAT-502, HOST-04l at fixture layer)", () => {
  it("refuses a lookup with no credential, a client-built copy of an auth session, or no store chosen", () => {
    const i = home("home-a", []);
    const s = session(i);
    expect(codeOf(i.scope(undefined, "home-a-store"))).toBe("not_authenticated");
    expect(codeOf(i.scope(JSON.parse(JSON.stringify(s)), "home-a-store"))).toBe(
      "not_authenticated",
    );
    expect(codeOf(i.scope({ ...s }, "home-a-store"))).toBe("not_authenticated");
    expect(codeOf(i.scope(s, undefined))).toBe("invalid_params");
    expect(codeOf(i.scope(s, "home-a-store"))).toBe("ok");
    const b = home("home-b", []);
    expect(codeOf(b.scope(s, "home-b-store"))).toBe("not_authenticated");
  });

  it("answers a foreign store's existing record, a store that does not exist and an absent run the same way, never looking the foreign ones up", async () => {
    const calls: string[] = [];
    const a = home("home-a", calls);
    const b = home("home-b", calls);
    const port = a.scope(session(a), "home-a-store");
    if (!port.ok) {
      throw new Error(port.error.code);
    }
    const foreign = { scope: b.stores[0], run: "run-1" } as RunRef;
    const missing = {
      scope: { ...(a.stores[0] as StoreScope), store: "no-such-store" },
      run: "run-1",
    } as RunRef;
    const absent = { scope: a.stores[0], run: "run-9" } as RunRef;
    const [f, m, x] = [
      await port.value.run(foreign),
      await port.value.run(missing),
      await port.value.run(absent),
    ];
    expect(f).toEqual({ kind: "not-visible" });
    expect(sameBytes(f, m) && sameBytes(f, x)).toBe(true);
    expect(calls).toEqual(["home-a-store:run:run-9"]);
    expect(await port.value.run({ scope: a.stores[0], run: "run-1" } as RunRef)).toEqual({
      kind: "visible",
      value: { run: "run-1", state: "running" },
    });
    const sa = session(a);
    const [toForeign, toMissing] = [a.scope(sa, "home-b-store"), a.scope(sa, "no-such-store")];
    expect(codeOf(toForeign)).toBe("not_found");
    expect(sameBytes(toForeign, toMissing)).toBe(true);
  });

  it("answers another principal's receipt and a receipt of another store not-visible, and the owner's own receipt visible", async () => {
    const calls: string[] = [];
    const a = home("home-a", calls);
    const port = a.scope(session(a), "home-a-store");
    if (!port.ok) {
      throw new Error(port.error.code);
    }
    const op = (principal: string, scope: StoreScope) =>
      ({ id: "op-1", scope, principal }) as unknown as OperationRef;
    const other = await port.value.receipt(op("someone-else", a.stores[0] as StoreScope));
    const elsewhere = await port.value.receipt(
      op(a.owner.principal, { ...(a.stores[0] as StoreScope), storeEpoch: 1 }),
    );
    expect(sameBytes(other, { kind: "not-visible" }) && sameBytes(elsewhere, other)).toBe(true);
    expect(calls).toEqual([]);
    expect(await port.value.receipt(op(a.owner.principal, a.stores[0] as StoreScope))).toEqual({
      kind: "visible",
      value: { operation: "op-1", accepted: true },
    });
  });
});

describe("the closed principal-method registry and run credentials (AC3; REQ-PLAT-505, REQ-HST-231)", () => {
  /** L6 §3.3's principal-control namespaces a run credential is rejected for. */
  const NAMESPACES = ["runs", "approvals", "content", "definitions", "server", "trust", "identity"];

  it("admits only a registered namespace with an action it registers, within the auth session's ceiling", () => {
    const i = home("home-a", []);
    const s = session(i);
    expect(i.authorize(s, { method: "runs.start", action: "run.start" })).toEqual({
      ok: true,
      value: {
        subject: i.owner,
        session: s.session,
        generation: 1,
        method: "runs.start",
        action: "run.start",
      },
    });
    expect(codeOf(i.authorize(s, { method: "approvals/answer", action: "approval.answer" }))).toBe(
      "ok",
    );
    for (const [method, action] of [
      ["definitions.put", "definition.write"],
      ["runs.start", "approval.answer"],
      ["proxy.forward", "run.control"],
      ["constructor.call", "run.start"],
      ["runs", "run.start"],
      ["runs.start", "run.anything"],
    ]) {
      expect(
        codeOf(i.authorize(s, { method: method as string, action: action as string })),
        method,
      ).toBe("method_not_found");
    }
    const viewer = session(i, ["run.observe"]);
    expect([
      codeOf(i.authorize(viewer, { method: "runs.get", action: "run.observe" })),
      codeOf(i.authorize(viewer, { method: "runs.start", action: "run.start" })),
    ]).toEqual(["ok", "forbidden"]);
    expect(codeOf(i.openAuthSession(["server.admin"]))).toBe("invalid_params");
    expect(Object.values(PRINCIPAL_METHODS).flat().sort()).toEqual([...s.ceiling].sort());
  });

  it("refuses a run credential on every principal-control namespace and the receipt path", () => {
    const i = home("home-a", []);
    const run = runCredential(i);
    for (const ns of NAMESPACES) {
      for (const action of ["run.start", "approval.answer", "content.read", "server.admin"]) {
        expect(codeOf(i.authorize(run, { method: `${ns}.call`, action })), `${ns} ${action}`).toBe(
          "forbidden",
        );
      }
    }
    expect(codeOf(i.scope(run, "home-a-store"))).toBe("forbidden");
  });

  it("gives a fixture adapter holding the run credential none of the five powers: principal control, approval answer, grant, generic proxy, child-run start", () => {
    const i = home("home-a", []);
    /** A hosted adapter: it holds the run's credential and reaches only the principal boundary and the package's public surface. */
    const adapter = {
      credential: runCredential(i),
      call: (method: string, action: string) => i.authorize(adapter.credential, { method, action }),
    };
    const powers = {
      "principal control": ["runs.cancel", "run.control"],
      "approval answer": ["approvals.answer", "approval.answer"],
      grant: ["approvals.answer", "grant.revoke"],
      "generic proxy": ["proxy.forward", "server.admin"],
      "child-run start": ["runs.start", "run.start"],
    } as const;
    for (const [power, [method, action]] of Object.entries(powers)) {
      expect(codeOf(adapter.call(method, action)), power).toBe("forbidden");
    }
    expect(codeOf(adapter.call("receipts.get", "run.observe"))).toBe("forbidden");
    expect(
      Object.keys(authority).filter((k) =>
        /mint|derive|issue|opengrant|granttable|proxy|spawn/iu.test(k),
      ),
    ).toEqual([]);
    expect(
      codeOf(i.authorize(session(i), { method: "proxy.forward", action: "server.admin" })),
    ).toBe("method_not_found");
  });
});

// T77 (REQ-DX-244; SD-141): the local identity is the engine router's authority. Every registered
// engine method's action is admitted by the closed principal-method registry for a full ceiling, and an
// auth session's ceiling caps what it may ask.
describe("the engine router's authority", () => {
  it("fits the engine's authority seam and admits every registered method's action", () => {
    const i = home("engine", []);
    expectTypeOf(i).toExtend<EngineAuthority>();
    const full = session(i);
    for (const m of ENGINE_METHODS.filter((x) => x.action !== "none")) {
      const r = i.authorize(full, { method: m.name, action: m.action });
      expect(r.ok && r.value.subject, m.name).toEqual(i.owner);
    }
  });
  it("caps a session at its ceiling", () => {
    const i = home("capped", []);
    const s = i.openAuthSession(["run.observe"]);
    if (!s.ok) {
      throw new Error(s.error.code);
    }
    expect(i.authorize(s.value, { method: "runs/get", action: "run.observe" }).ok).toBe(true);
    expect(codeOf(i.authorize(s.value, { method: "runs/send", action: "run.control" }))).toBe(
      "forbidden",
    );
  });
});
