import "./no-network.js";
// T94m.1 AC2 (deliverable 2; ADR-329): the recorder's queue, its refusals before custody and its order
// inside `destroy`, on the composed build over SQLite with T94a's sidecar. Each case names its stand-in:
// - custody's answers to two destroys at once, held until both arrive and then released together;
// - a scoped port, as custody's start hands it out (its role slots, captured as the port is made);
// - a restore over a stand-in port, whose `backup.restore` answers a fixed value with no custody restore;
// - the started store, whose descriptor reads `recoveryHold` while a case holds it;
// - the custody stream's commit, refused once while a case asks it to be.
// So two repeats at once record a destroy's facts once; every operation is refused before custody is
// called with no store started, and every one but a restore on a held store (T94m.3); and inside
// `destroy` the facts commit before governance's `ledger.erasure.applied`, a refused commit recording no
// erasure and its retry each fact once.
import { join } from "node:path";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import type * as KeystorePart from "@heniochos/keystore";
import type { CustodyKeystore, DestructionReceipt } from "@heniochos/keystore";
import type * as LedgerPart from "@heniochos/ledger";
import type * as SqlitePart from "@heniochos/ledger/sqlite";
import { describe, expect, it, vi } from "vitest";
import type * as Roles from "../dist/defaults/roles.js";
import {
  custodyState,
  evidenceOf,
  factsOf,
  frozen,
  ordered,
  started,
  tally,
} from "./custody-support.js";
import { engineWorld } from "./engine-support.js";
import { ROOTS, systemOf } from "./governance-support.js";
import { SCOPE, until } from "./live-support.js";

const t = vi.hoisted(() => ({
  slots: undefined as Roles.RoleSlots | undefined,
  /** Answers held until `n` arrive, then released together. */
  gate: undefined as
    { n: number; arrived: number; open: () => void; opened: Promise<void> } | undefined,
  restores: 0,
  hold: false,
  refuse: 0,
  opening: undefined as (() => void) | undefined,
}));
/** `x`, once every answer the gate waits for has arrived. */
async function held<X>(x: X): Promise<X> {
  const g = t.gate;
  if (g) {
    g.arrived += 1;
    if (g.arrived >= g.n) {
      g.open();
    }
    await g.opened;
  }
  return x;
}
vi.mock("../dist/defaults/roles.js", async (original) => {
  const m = await original<typeof Roles>();
  return {
    ...m,
    custodyPort: ((slots, take, deps) => (
      (t.slots = slots),
      m.custodyPort(slots, take, deps)
    )) as typeof m.custodyPort,
  };
});
vi.mock("@heniochos/keystore", async (original) => {
  const m = await original<typeof KeystorePart>();
  const createKeystore: typeof m.createKeystore = (config, deps) => {
    const p = m.createKeystore(config, deps);
    return Object.freeze({
      ...p,
      destroyKeys: async (f, o) => held(await p.destroyKeys(f, o)),
      destroy: (f, o) =>
        p.destroy(f, {
          ...o,
          ...(o?.evidence
            ? {
                evidence: {
                  ...o.evidence,
                  record: async (r: DestructionReceipt) => o.evidence?.record(await held(r)),
                },
              }
            : {}),
        } as never),
      backup: Object.freeze({
        ...p.backup,
        // The stand-in restore: a fixed answer, and no custody restore.
        restore: async () => (
          (t.restores += 1),
          { kind: "restored" as const, epoch: 0, generation: 7 }
        ),
      }),
    } satisfies CustodyKeystore);
  };
  return { ...m, createKeystore };
});
vi.mock("@heniochos/ledger/sqlite", async (original) => {
  const m = await original<typeof SqlitePart>();
  const openSqliteStore: typeof m.openSqliteStore = (config, deps) => {
    t.opening?.();
    const s = m.openSqliteStore(config, deps);
    return { ...s, describe: () => ({ ...s.describe(), recoveryHold: t.hold }) };
  };
  return { ...m, openSqliteStore };
});
vi.mock("@heniochos/ledger", async (original) => {
  const m = await original<typeof LedgerPart>();
  const scopeJournal: typeof m.scopeJournal = (ledger, context) => {
    const j = m.scopeJournal(ledger, context);
    return context.conversation !== "keystore-custody"
      ? j
      : {
          ...j,
          commit: async (groups, options) =>
            t.refuse > 0
              ? ((t.refuse -= 1),
                { ok: false, error: { at: 0, error: { code: "unavailable", cause: "test" } } })
              : j.commit(groups, options),
        };
  };
  return { ...m, scopeJournal };
});

const ERASE = { reason: "user_request", by: "principal-1", rootExclusion: ROOTS };
const scopeOf = (erasureScope: string) => ({ scope: SCOPE, erasureScope }) as ErasureScopeRef;
/** Opens a gate for the next `n` answers. */
function gate(n: number) {
  let open = () => undefined as void;
  const opened = new Promise<void>((resolve) => (open = resolve));
  t.gate = { n, arrived: 0, open, opened };
}

describe("the recorder's queue, refusals and order (AC2)", () => {
  it("records a destroy's facts once when two repeats answer at once, by destroyKeys and by destroy", async () => {
    const e = await engineWorld("cr-race");
    const { keystore } = started(e.k);
    const [a, b] = [await frozen(e.k, "conv-a"), await frozen(e.k, "conv-b")];
    gate(2);
    const [x, y] = await Promise.all([keystore.destroyKeys(a), keystore.destroyKeys(a)]);
    expect((x as DestructionReceipt).id).toBe((y as DestructionReceipt).id);
    gate(2);
    const both = await Promise.all([
      keystore.destroy(b, { evidence: evidenceOf() }),
      keystore.destroy(b, { evidence: evidenceOf() }),
    ]);
    t.gate = undefined;
    expect(both.map((r) => r.kind)).toEqual(["destroyed", "destroyed"]);
    expect(tally(await factsOf(e.k))).toEqual({
      "keystore.scope.destroyed": 2,
      "keystore.kek.rotated": 2,
    });
  });

  it("commits a ratchet and a destroy through a scoped port before each answers", async () => {
    const e = await engineWorld("cr-scoped");
    // The quiesce retires the scope's port, so the port is taken after it.
    const f = await frozen(e.k, "conv-s");
    const port = t.slots?.custody?.scoped(scopeOf("conv-s")) as CustodyKeystore;
    expect(port).not.toBe(started(e.k).keystore);
    const calls: (() => Promise<{ readonly kind: string }>)[] = [
      () => port.ratchet(),
      () => port.destroy(f, { evidence: evidenceOf() }),
    ];
    for (const call of calls) {
      const { answer, order } = await ordered(e.k, call);
      expect(answer.kind, JSON.stringify(answer)).not.toBe("refused");
      expect(order).toEqual(["commit", "answer"]);
    }
    expect(tally(await factsOf(e.k))).toEqual({
      "keystore.kek.rotated": 2,
      "keystore.scope.destroyed": 1,
    });
  });

  it("records the restore's fact over the stand-in port before it answers, with no custody restore", async () => {
    const e = await engineWorld("cr-restore");
    const { keystore } = started(e.k);
    const { answer, order } = await ordered(e.k, () =>
      keystore.backup.restore(join(e.k.w.root, "none")),
    );
    expect([answer, order, t.restores]).toEqual([
      { kind: "restored", epoch: 0, generation: 7 },
      ["commit", "answer"],
      1,
    ]);
    expect((await factsOf(e.k)).map((f) => [f.kind, f.payload])).toEqual([
      [
        "keystore.restore.applied",
        {
          profile: "no-escrow",
          epoch: 0,
          source: "local-file",
          generation: 7,
          masters: "regenerated",
        },
      ],
    ]);
  });

  it("refuses an operation before the store role starts, before custody is called", async () => {
    const asked: Promise<unknown>[] = [];
    t.opening = () => {
      const port = t.slots?.custody?.keystore as CustodyKeystore;
      asked.push(port.ratchet(), port.mac.rotate("grant-token"));
    };
    try {
      const e = await engineWorld("cr-unstarted");
      await until(() => asked.length === 2);
      expect((await Promise.all(asked)).map((r) => (r as { code?: string }).code)).toEqual([
        "store_unavailable",
        "store_unavailable",
      ]);
      // Custody never ratcheted: the KEK epoch is the start's, 0, and no fact was recorded.
      expect((await custodyState(started(e.k).keystore)).epoch).toBe(0);
      expect(await factsOf(e.k)).toEqual([]);
    } finally {
      t.opening = undefined;
    }
  });

  it("refuses each of the four other operations on a held store before custody is called, and passes the restore (T94m.3)", async () => {
    const e = await engineWorld("cr-held");
    const { keystore } = started(e.k);
    const f = await frozen(e.k, "conv-h");
    const [before, restores] = [await custodyState(keystore), t.restores];
    t.hold = true;
    try {
      const answers = await Promise.all([
        keystore.destroyKeys(f),
        keystore.destroy(f, { evidence: evidenceOf() }),
        keystore.ratchet(),
        keystore.mac.rotate("grant-token"),
        keystore.backup.export(join(e.k.w.root, "held.backup")),
        keystore.backup.restore(join(e.k.w.root, "held.backup")),
      ]);
      expect(
        answers.map((r) => (r as { code?: string }).code ?? (r as { kind: string }).kind),
      ).toEqual([...Array<string>(5).fill("recovery_hold"), "restored"]);
    } finally {
      t.hold = false;
    }
    // The stand-in's restore ran once, and its fact committed: the store under the descriptor is not held.
    expect([await custodyState(keystore), t.restores]).toEqual([before, restores + 1]);
    expect(await keystore.receipt(f)).toMatchObject({ code: "receipt_absent" });
    expect((await factsOf(e.k)).map((x) => x.kind)).toEqual(["keystore.restore.applied"]);
  });

  it("inside destroy, a refused commit records no erasure, and the erase's retry records each fact once", async () => {
    const e = await engineWorld("cr-inside");
    const { governance } = started(e.k);
    const erase = () => governance.erase({ ...ERASE, scope: scopeOf("conv-i") });
    t.refuse = 1;
    const refused = await erase();
    expect(!refused.ok && refused.error.code).toBe("custody_unrecorded");
    expect((await systemOf(e.k)).map((x) => x.kind)).toEqual(["data.erase.frozen"]);
    expect(await factsOf(e.k)).toEqual([]);
    const { answer, order } = await ordered(e.k, erase);
    expect(answer.ok && answer.value.kind).toBe("erased");
    expect(order).toEqual(["commit", "answer"]);
    expect((await systemOf(e.k)).map((x) => x.kind)).toEqual([
      "data.erase.frozen",
      "ledger.erasure.applied",
    ]);
    expect(tally(await factsOf(e.k))).toEqual({
      "keystore.scope.destroyed": 1,
      "keystore.kek.rotated": 1,
    });
  });
});
