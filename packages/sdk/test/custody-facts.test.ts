import "./no-network.js";
// T94m.1 AC2 (deliverable 2; D-T50-4; ADR-329), on the composed build over SQLite with T94a's sidecar
// and the real keystore: through the `keystore()` port, a destroy by `destroyKeys` and by `destroy`
// with T83's evidence, a ratchet, a master rotation and a backup export each commit their fact on the
// store's custody stream before the call answers; each body is valid and holds no path, key or secret;
// a destroy's two facts are recorded once, a repeat recording nothing more; and a refused call records
// nothing, a destroy naming a freeze record the store does not hold being refused before custody.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { RecordRef } from "@heniochos/contracts";
import type { ScopeFreeze } from "@heniochos/contracts/authority";
import type { DestructionReceipt } from "@heniochos/keystore";
import { describe, expect, it } from "vitest";
import {
  custodyState,
  evidenceOf,
  factsOf,
  formsOf,
  frozen,
  kekFiles,
  ordered,
  started,
  tally,
  valid,
} from "./custody-support.js";
import { engineWorld } from "./engine-support.js";

const kindOf = (a: unknown) => (a as { kind?: string }).kind;

describe("the custody facts through the keystore() port (AC2)", () => {
  it("commits each operation's fact before it answers, each body valid, with no path, key or secret", async () => {
    const e = await engineWorld("cf-order");
    const { keystore } = started(e.k);
    const [a, b] = [await frozen(e.k, "conv-a"), await frozen(e.k, "conv-b")];
    const backup = join(e.k.w.root, "keys.backup");
    const calls: (() => Promise<unknown>)[] = [
      () => keystore.destroyKeys(a),
      () => keystore.destroy(b, { evidence: evidenceOf() }),
      () => keystore.ratchet(),
      () => keystore.mac.rotate("grant-token"),
      () => keystore.backup.export(backup),
    ];
    for (const call of calls) {
      const { answer, order } = await ordered(e.k, call);
      expect(kindOf(answer)).not.toBe("refused");
      expect(order).toEqual(["commit", "answer"]);
    }
    const facts = await factsOf(e.k);
    expect(tally(facts)).toEqual({
      "keystore.scope.destroyed": 2,
      "keystore.kek.rotated": 3,
      "keystore.master.rotated": 1,
      "keystore.backup.exported": 1,
    });
    // `by` is the freeze record's principal, and the freeze is the record governance committed.
    expect(facts[0]?.payload).toMatchObject({
      scope: { erasureScope: "conv-a" },
      by: "principal-1",
    });
    expect((facts[0]?.payload as { freeze: RecordRef }).freeze).toEqual(a.freeze);
    expect(facts.map((f) => f.kind === "keystore.kek.rotated" && f.payload)).toContainEqual(
      expect.objectContaining({ cause: "manual" }),
    );
    expect(facts.filter((f) => !valid(f)).map((f) => f.kind)).toEqual([]);
    const text = JSON.stringify(facts.map((f) => f.payload));
    expect(text).not.toContain(e.k.w.root);
    const keks = kekFiles(e.k.w.root);
    expect(keks.length).toBeGreaterThan(0);
    expect(keks.flatMap(formsOf).filter((f) => text.includes(f))).toEqual([]);
  });

  it("records a destroy's two facts once each, by destroyKeys and by destroy, and a repeat records nothing more", async () => {
    const e = await engineWorld("cf-once");
    const { keystore } = started(e.k);
    const [a, b] = [await frozen(e.k, "conv-a"), await frozen(e.k, "conv-b")];
    const first = (await keystore.destroyKeys(a)) as DestructionReceipt;
    expect(await keystore.destroyKeys(a)).toEqual(first);
    const proofs = [
      await keystore.destroy(b, { evidence: evidenceOf() }),
      await keystore.destroy(b, { evidence: evidenceOf() }),
    ];
    expect(proofs.map(kindOf)).toEqual(["destroyed", "destroyed"]);
    const facts = await factsOf(e.k);
    expect(tally(facts)).toEqual({ "keystore.scope.destroyed": 2, "keystore.kek.rotated": 2 });
    const destroyed = facts.flatMap((f) =>
      f.kind === "keystore.scope.destroyed" ? [f.payload as { receipt: string }] : [],
    );
    expect(destroyed[0]).toMatchObject({ receipt: first.id, digest: first.digest });
    expect(new Set(destroyed.map((d) => d.receipt)).size).toBe(2);
    const ratchets = facts.flatMap((f) =>
      f.kind === "keystore.kek.rotated" ? [f.payload as { from: number; to: number }] : [],
    );
    expect(ratchets[0]).toMatchObject({ ...first.ratchet, cause: "erasure" });
    expect(new Set(ratchets.map((r) => `${r.from}:${r.to}`)).size).toBe(2);
  });

  it("records nothing for a refused call, and refuses a freeze record the store does not hold before custody", async () => {
    const e = await engineWorld("cf-refused");
    const { keystore } = started(e.k);
    const a = await frozen(e.k, "conv-a");
    const before = await custodyState(keystore);
    expect(await keystore.destroy(a)).toMatchObject({ code: "destruction_evidence_required" });
    const taken = join(e.k.w.root, "taken.backup");
    writeFileSync(taken, "not a backup");
    expect(await keystore.backup.export(taken)).toMatchObject({
      code: "backup_destination_exists",
    });
    const unheld = { ...a, freeze: { ...a.freeze, seq: a.freeze.seq + 40 } } as ScopeFreeze;
    expect(await keystore.destroyKeys(unheld)).toMatchObject({ code: "freeze_unrecorded" });
    expect(await keystore.destroy(unheld, { evidence: evidenceOf() })).toMatchObject({
      code: "freeze_unrecorded",
    });
    // Custody was never asked: no receipt for the scope epoch, and the KEK epoch is where it was.
    expect(await keystore.receipt(a)).toMatchObject({ code: "receipt_absent" });
    expect(await custodyState(keystore)).toEqual(before);
    expect(await factsOf(e.k)).toEqual([]);
  });
});
