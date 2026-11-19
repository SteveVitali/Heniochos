// T50 AC1, AC2, AC3 and AC6's keystore half over the custody core (REQ-SEC-430, -431, REQ-PLAT-530,
// REQ-SCOPE-108): keys.db's settings read back, and a planted table refused; the WAL truncated after a
// destroy; a pre-erasure copy that no KEK in custody unwraps (the old KEK, held only by this test,
// does: the copy is intact); a crash injected at every destroy and ratchet step, recovered by the
// header epoch with no key lost; the receipt's four completions after a restart; the
// `ledger.erasure.applied` body against its committed schema; and the contracts `destroy` proof from
// the caller's evidence. Every root is a fresh temporary directory removed in teardown; key bytes are
// compared, never printed.
import { copyFileSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  type JsonSchema,
  type RecordRef,
  kindTable,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import { proofCoversFreeze } from "@heniochos/contracts/authority";
import { type DestructionReceipt, createKeystore, erasureAppliedBody } from "@heniochos/keystore";
import { afterAll, describe, expect, it } from "vitest";
import { CUSTODY_STEPS, type Custody, type CustodyStep, openCustody } from "../src/custody.js";
import { openContent, scopeSubject, sealContent, unwrapKey } from "../src/hierarchy.js";
import { type Roots, freezeOf, rowsOf, scopeOf, tempRoots, text } from "./support.js";

const all: Roots[] = [];
afterAll(() => {
  for (const r of all) {
    r.remove();
  }
});
const roots = (label: string) => ((r) => (all.push(r), r))(tempRoots(label));
const config = (r: Roots) => ({
  dir: r.dir,
  custodyDir: r.custodyDir,
  provider: "kek-file",
  backup: "no-escrow",
});
const [A, B] = [scopeOf("conv-a"), scopeOf("conv-b")];
const schema = (path: string) =>
  ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(
    normalizeSchema(
      JSON.parse(
        readFileSync(new URL(`../../contracts/schemas/${path}`, import.meta.url), "utf8"),
      ) as JsonSchema,
    ),
  );
const keysOf = (core: Custody, scope = A, writer = "w-1") =>
  core.handle({ op: "keys", class: "scope-key", scope, epoch: 0, writer, create: true }) as {
    lease: string;
    dek: Uint8Array;
    mac: Uint8Array;
    code?: string;
  };
const kekFiles = (r: Roots) => readdirSync(r.custodyDir).sort();
const db = (r: Roots) => join(r.dir, "keys.db");

describe("keys.db's settings (AC1; REQ-SEC-430)", () => {
  it("are read back on custody's own connection, and a table not its own refuses the open", () => {
    const r = roots("settings");
    const core = openCustody(config(r), {}, "in-process");
    expect(core.handle({ op: "settings" })).toEqual({
      kind: "settings",
      secureDelete: 1,
      journalMode: "wal",
      foreignTables: 0,
    });
    core.close();
    const raw = new DatabaseSync(db(r));
    raw.exec("CREATE TABLE notes_fts_content (id INTEGER PRIMARY KEY, c0 TEXT)");
    raw.close();
    expect(() => openCustody(config(r), {}, "in-process")).toThrow(
      expect.objectContaining({
        refusal: expect.objectContaining({ code: "keystore_settings_unenforced" }) as unknown,
      }),
    );
  });
});

describe("destroy and the ratchet (AC1, AC2; REQ-SEC-430, -431)", () => {
  it("truncates the WAL, re-wraps every live row under the next epoch, and leaves a pre-erasure copy no KEK in custody unwraps", () => {
    const r = roots("ratchet");
    const core = openCustody(config(r), {}, "in-process");
    for (const s of [A, B]) {
      core.handle({ op: "return", lease: keysOf(core, s, `w-${s.erasureScope}`).lease });
    }
    const kek0 = readFileSync(join(r.custodyDir, "kek-0.key"));
    expect(core.handle({ op: "ratchet" })).toEqual({
      kind: "ratcheted",
      from: 0,
      to: 1,
      liveKeys: 4,
    });
    const kek1 = readFileSync(join(r.custodyDir, "kek-1.key"));
    copyFileSync(db(r), join(r.root, "copy.db"));
    const retired: boolean[] = [];
    core.close();
    const hooked = openCustody(config(r), {}, "in-process", {
      step: (_at, old) => void (old && retired.push(old.every((b) => b === 0))),
    });
    const receipt = hooked.handle({ op: "destroy", freeze: freezeOf(A) }) as DestructionReceipt;
    expect(receipt).toMatchObject({
      status: "escrow-pending",
      kekEpoch: 1,
      ratchet: { from: 1, to: 2, liveKeys: 3 },
    });
    expect([statSync(`${db(r)}-wal`).size, kekFiles(r), retired]).toEqual([
      0,
      ["kek-2.key"],
      [true],
    ]);
    const kek2 = readFileSync(join(r.custodyDir, "kek-2.key"));
    const live = rowsOf(db(r), "SELECT id, class, subject, kek_epoch, wrapped FROM keys");
    expect(live.map((x) => x.kek_epoch)).toEqual([2, 2, 2]);
    expect(
      live.every(
        (x) =>
          unwrapKey(
            kek2,
            {
              id: String(x.id),
              class: String(x.class),
              subject: String(x.subject),
              epoch: 2,
            },
            x.wrapped as Uint8Array,
          ) !== null,
      ),
    ).toBe(true);
    const [row] = rowsOf(
      join(r.root, "copy.db"),
      "SELECT id, wrapped FROM keys WHERE class = 'scope-key' AND subject = ?",
      scopeSubject(A),
    );
    const place = {
      id: String(row?.id),
      class: "scope-key",
      subject: scopeSubject(A),
      epoch: 1,
    };
    expect(
      readdirSync(r.custodyDir).map((f) =>
        unwrapKey(readFileSync(join(r.custodyDir, f)), place, row?.wrapped as Uint8Array),
      ),
    ).toEqual([null]);
    expect([
      unwrapKey(kek1, place, row?.wrapped as Uint8Array)?.byteLength,
      unwrapKey(kek0, place, row?.wrapped as Uint8Array),
    ]).toEqual([32, null]);
    hooked.close();
  });

  it("stops a ratchet whose live row does not unwrap, refused and rolled back, with no key re-wrapped", () => {
    const r = roots("ratchet-stop");
    const core = openCustody(config(r), {}, "in-process");
    core.handle({ op: "return", lease: keysOf(core, A, "w-stop").lease });
    core.close();
    const raw = new DatabaseSync(db(r));
    raw.exec("UPDATE keys SET wrapped = zeroblob(length(wrapped))");
    raw.close();
    const reopened = openCustody(config(r), {}, "in-process");
    expect(reopened.handle({ op: "ratchet" })).toMatchObject({ code: "key_unwrap_failed" });
    const epochs = rowsOf(db(r), "SELECT kek_epoch FROM keys").map((x) => x.kek_epoch);
    expect([epochs.length > 0, epochs.every((e) => e === 0)]).toEqual([true, true]);
    reopened.close();
  });
});

describe("a crash at each destroy and ratchet step (AC2, AC3; REQ-SEC-431, REQ-PLAT-530)", () => {
  for (const step of CUSTODY_STEPS) {
    it(`at ${step} recovers by the header epoch with no key lost`, () => {
      const r = roots(`crash-${step}`);
      const first = openCustody(config(r), {}, "in-process");
      const b = keysOf(first, B, "w-b");
      const sealed = sealContent(b, B, 0, text("live content"));
      first.handle({ op: "return", lease: b.lease });
      first.handle({ op: "return", lease: keysOf(first, A, "w-a").lease });
      first.handle({ op: "secret.put", name: "provider-key", value: text("synthetic-secret-t50") });
      first.close();
      const dying = openCustody(config(r), {}, "in-process", {
        step: (at: CustodyStep) => {
          if (at === step) {
            throw new Error(`crash at ${at}`);
          }
        },
      });
      expect(dying.handle({ op: "destroy", freeze: freezeOf(A) })).toMatchObject({
        code: "custody_failed",
      });
      dying.close();
      const committed = CUSTODY_STEPS.indexOf(step) >= CUSTODY_STEPS.indexOf("ratchet.committed");
      const next = openCustody(config(r), {}, "in-process");
      const epoch = committed ? 1 : 0;
      expect(kekFiles(r)).toEqual([`kek-${epoch}.key`]);
      const kek = readFileSync(join(r.custodyDir, `kek-${epoch}.key`));
      const live = rowsOf(db(r), "SELECT id, class, subject, kek_epoch, wrapped FROM keys");
      expect([
        live.length,
        live.every(
          (x) =>
            x.kek_epoch === epoch &&
            unwrapKey(
              kek,
              {
                id: String(x.id),
                class: String(x.class),
                subject: String(x.subject),
                epoch,
              },
              x.wrapped as Uint8Array,
            ) !== null,
        ),
      ]).toEqual([4, true]);
      const reread = keysOf(next, B, "w-b2");
      expect(openContent(reread, sealed.ref, sealed.ciphertext).ok).toBe(true);
      expect(keysOf(next, A, "w-a2")).toMatchObject({ code: "scope_destroyed" });
      expect(next.handle({ op: "receipt", freeze: freezeOf(A) })).toMatchObject(
        committed
          ? { status: "escrow-pending", ratchet: { from: 0, to: 1 } }
          : { status: "applied", residuals: ["ratchet-pending"] },
      );
      const repeat = next.handle({ op: "destroy", freeze: freezeOf(A) }) as DestructionReceipt;
      expect([repeat.status, repeat.ratchet?.to, kekFiles(r)]).toEqual([
        "escrow-pending",
        1,
        ["kek-1.key"],
      ]);
      next.close();
    });
  }
  it("before the destroy commits, nothing was destroyed: the key unwraps and no receipt exists", () => {
    const r = roots("crash-before");
    const first = openCustody(config(r), {}, "in-process");
    const a = keysOf(first, A, "w-a");
    first.handle({ op: "return", lease: a.lease });
    first.close();
    const ids = {
      next: () => {
        throw new Error("crash before the destroy commits");
      },
    };
    const dying = openCustody(config(r), { ids }, "in-process");
    expect(dying.handle({ op: "destroy", freeze: freezeOf(A) })).toMatchObject({
      code: "custody_failed",
    });
    dying.close();
    const next = openCustody(config(r), {}, "in-process");
    expect([
      next.handle({ op: "receipt", freeze: freezeOf(A) }),
      Buffer.from(keysOf(next, A, "w-a2").dek).equals(Buffer.from(a.dek)),
    ]).toEqual([expect.objectContaining({ code: "receipt_absent" }), true]);
    next.close();
  });
});

describe("the receipt's completions after a restart (AC3; REQ-PLAT-530)", () => {
  it("reads blocked, then applied by the same receipt, escrow pending until the backup set is verified, then boundary-qualified", () => {
    const r = roots("states");
    const core = openCustody(config(r), {}, "in-process");
    keysOf(core, A, "w-held");
    const blocked = core.handle({ op: "destroy", freeze: freezeOf(A) }) as DestructionReceipt;
    expect(blocked).toMatchObject({ status: "blocked", holders: 1, residuals: [] });
    expect(keysOf(core, A, "w-new")).toMatchObject({ code: "scope_frozen" });
    core.close();
    const restarted = openCustody(config(r), {}, "in-process");
    expect(restarted.handle({ op: "receipt", freeze: freezeOf(A) })).toEqual(blocked);
    const applied = restarted.handle({ op: "destroy", freeze: freezeOf(A) }) as DestructionReceipt;
    expect(applied).toMatchObject({
      id: blocked.id,
      status: "escrow-pending",
      holders: 0,
      residuals: ["ledger-backup-unverified", "platform-exclusion-unobserved"],
    });
    writeFileSync(join(r.root, "ledger.db"), "ledger stand-in");
    expect(
      restarted.handle({
        op: "backup.check",
        files: [join(r.root, "ledger.db"), join(r.custodyDir, "kek-1.key")],
      }),
    ).toMatchObject({ kind: "violated" });
    expect(restarted.handle({ op: "receipt", freeze: freezeOf(A) })).toMatchObject({
      status: "escrow-pending",
      residuals: ["ledger-backup-violated", "platform-exclusion-unobserved"],
    });
    restarted.handle({ op: "backup.check", files: [join(r.root, "ledger.db")] });
    const qualified = restarted.handle({
      op: "receipt",
      freeze: freezeOf(A),
    }) as DestructionReceipt;
    expect(qualified).toMatchObject({
      status: "boundary-qualified",
      residuals: ["platform-exclusion-unobserved"],
      digest: applied.digest,
    });
    restarted.close();
  });
});

describe("the ledger.erasure.applied body (AC3; REQ-PLAT-530)", () => {
  it("carries the extended fields, valid against the committed schema of a stated kind; a blocked receipt has none", async () => {
    const r = roots("body");
    const ks = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    await ks.seal(A, 0, text("x"));
    const receipt = (await ks.destroyKeys(freezeOf(A))) as DestructionReceipt;
    await ks.close();
    const body = erasureAppliedBody(receipt, { reason: "principal_request", by: "principal-t50" });
    expect(body.ok && body.value).toMatchObject({
      state: "applied",
      escrowPending: true,
      kekEpoch: 1,
      completion: "escrow-pending",
      receipt: receipt.digest,
      counts: { keys: 1 },
      ratchet: { from: 0, to: 1 },
    });
    const valid = schema("ledger/erasure-applied.1.json");
    expect(body.ok && valid(body.value).ok).toBe(true);
    const done = erasureAppliedBody(
      { ...receipt, status: "boundary-qualified", residuals: [] },
      { reason: "retention_expired", by: "principal-t50" },
    );
    expect(
      done.ok && [
        done.value.state,
        done.value.completion,
        done.value.escrowPending,
        valid(done.value).ok,
      ],
    ).toEqual(["complete", "complete", false, true]);
    expect(
      erasureAppliedBody({ ...receipt, status: "blocked" }, { reason: "x", by: "p" }),
    ).toMatchObject({ ok: false, error: { code: "erasure_not_applied" } });
    expect(kindTable.find((k) => k.kind === "ledger.erasure.applied")).toMatchObject({
      versions: [1],
      streams: ["control"],
      retention: "audit",
      tier: "C0",
      maxBodyBytes: expect.any(Number) as unknown,
    });
  });
});

describe("the contracts destroy and its proof (SD-123)", () => {
  it("destroys nothing without evidence, and answers the all-holder and effective-key proof with it", async () => {
    const r = roots("proof");
    const ks = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    await ks.seal(A, 0, text("x"));
    const ref = (seq: number): RecordRef =>
      ({
        stream: { kind: "run", ref: { scope: A.scope, run: "run-t50" } },
        seq,
        hash: `sha256:${"c".repeat(64)}`,
      }) as RecordRef;
    const freeze = freezeOf(A, 0, ["holder-1"]);
    const recorded: DestructionReceipt[] = [];
    const evidence = {
      holders: [{ holder: "holder-1", stopped: ref(3), released: ref(4) }],
      rootExclusion: { observed: true, evidence: [ref(5)] },
      record: async (receipt: DestructionReceipt) => (recorded.push(receipt), ref(6)),
    } as never;
    expect(await ks.destroy(freeze)).toMatchObject({ code: "destruction_evidence_required" });
    expect(
      await ks.destroy(freeze, {
        evidence: {
          ...(evidence as object),
          rootExclusion: { observed: false, evidence: [] },
        } as never,
      }),
    ).toMatchObject({ code: "root_exclusion_unobserved" });
    expect(
      await ks.destroy(freeze, { evidence: { ...(evidence as object), holders: [] } as never }),
    ).toMatchObject({ code: "destruction_holders_unproven" });
    expect(await ks.receipt(freeze)).toMatchObject({ code: "receipt_absent" });
    const done = await ks.destroy(freeze, { evidence });
    await ks.close();
    expect(done.kind).toBe("destroyed");
    if (done.kind !== "destroyed") {
      return;
    }
    expect([
      proofCoversFreeze(freeze, done.proof),
      done.proof.effectiveKeys.map((k) => k.path),
      recorded.length,
      recorded[0]?.status,
    ]).toEqual([true, ["scope-key", "wrapping-key"], 1, "escrow-pending"]);
    expect(schema("key-destruction-proof.1.json")(done.proof).ok).toBe(true);
  });
});
