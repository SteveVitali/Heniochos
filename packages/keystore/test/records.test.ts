import "./no-network.js";
// T94m.1 deliverable 1 (D-T50-4; ADR-329): the five custody facts' drafts. Each names its committed
// body schema by id and file digest; each is drafted from the value an in-process keystore's own call
// returns under a temporary root, and validates against that schema with no path, key or tag in it;
// a value past a body's bound is refused `bounds_exceeded`, never cut, and a blocked receipt has no fact.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type JsonSchema, digest, normalizeSchema, unwrap, validator } from "@heniochos/contracts";
import {
  type DestructionReceipt,
  KEYSTORE_RECORD_SCHEMAS,
  backupExportedDraft,
  createKeystore,
  kekRotatedDraft,
  masterRotatedDraft,
  restoreAppliedDraft,
  scopeDestroyedDraft,
} from "@heniochos/keystore";
import { afterAll, describe, expect, it } from "vitest";
import { type Roots, freezeOf, scopeOf, tempRoots } from "./support.js";

const all: Roots[] = [];
afterAll(() => all.forEach((r) => r.remove()));
const committed = (kind: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../../contracts/schemas/keystore/${kind.split(".").slice(1).join("-")}.1.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as JsonSchema;
const valid = (kind: string, payload: unknown) =>
  ((n) => n.ok && validator(n.value)(payload).ok)(normalizeSchema(committed(kind)));
const KINDS = Object.keys(KEYSTORE_RECORD_SCHEMAS) as (keyof typeof KEYSTORE_RECORD_SCHEMAS)[];

describe("the five custody facts' drafts (D-T50-4)", () => {
  it("names each committed body schema by its id and its file's digest", () => {
    expect(KINDS).toHaveLength(5);
    for (const kind of KINDS) {
      expect(KEYSTORE_RECORD_SCHEMAS[kind]).toEqual({
        id: committed(kind).$id,
        digest: unwrap(digest(committed(kind)), "keystore"),
      });
    }
  });

  it("drafts each fact from custody's own answer, valid against its schema, with no path, key or tag", async () => {
    const r = ((x) => (all.push(x), x))(tempRoots("records"));
    const ks = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    const receipt = (await ks.destroyKeys(freezeOf(scopeOf("conv-r")))) as DestructionReceipt;
    const ratchet = await ks.ratchet();
    const rotated = await ks.mac.rotate("grant-token");
    const backup = join(r.root, "keys.backup");
    const exported = await ks.backup.export(backup);
    const restored = await ks.backup.restore(backup);
    if (!receipt.ratchet || ratchet.kind !== "ratcheted" || rotated.kind !== "rotated") {
      throw new Error("custody refused a fixture call");
    }
    if (exported.kind !== "exported" || restored.kind !== "restored") {
      throw new Error("custody refused the fixture's backup");
    }
    const drafts = [
      scopeDestroyedDraft(receipt, "principal-1"),
      kekRotatedDraft(receipt.ratchet, "erasure"),
      kekRotatedDraft(ratchet, "manual"),
      masterRotatedDraft(rotated),
      backupExportedDraft(exported),
      restoreAppliedDraft(restored),
    ].map((d) => (d.ok ? d.value : expect.fail(d.error.code)));
    for (const d of drafts) {
      expect(d.schema).toEqual(KEYSTORE_RECORD_SCHEMAS[d.kind as (typeof KINDS)[number]]);
      expect(valid(d.kind, d.payload), d.kind).toBe(true);
      expect(JSON.stringify(d.payload)).not.toContain(r.root);
    }
    expect(drafts.map((d) => d.kind)).toEqual([
      "keystore.scope.destroyed",
      "keystore.kek.rotated",
      "keystore.kek.rotated",
      "keystore.master.rotated",
      "keystore.backup.exported",
      "keystore.restore.applied",
    ]);
    expect(drafts[0]?.payload).toMatchObject({
      by: "principal-1",
      receipt: receipt.id,
      digest: receipt.digest,
      freeze: receipt.freeze,
      kekEpoch: receipt.kekEpoch,
    });
    const { from, to, liveKeys } = ratchet;
    expect(drafts[2]?.payload).toEqual({ from, to, cause: "manual", liveKeys });
    expect(drafts[5]?.payload).toMatchObject({
      generation: restored.generation,
      masters: "regenerated",
    });
    await ks.close();
  });

  it("refuses a value past a body's bound as bounds_exceeded, and a blocked receipt as erasure_not_applied", () => {
    const receipt = {
      kind: "receipt",
      id: "r-1",
      scope: scopeOf("conv-b"),
      epoch: 0,
      freeze: freezeOf(scopeOf("conv-b")).freeze,
      status: "applied",
      holders: 0,
      kekEpoch: 1,
      residuals: [],
      digest: `sha256:${"a".repeat(64)}`,
    } as DestructionReceipt;
    expect(scopeDestroyedDraft(receipt, "p").ok).toBe(true);
    for (const [d, path] of [
      [scopeDestroyedDraft(receipt, "p".repeat(129)), ["by"]],
      [scopeDestroyedDraft({ ...receipt, id: "has space" }, "p"), ["receipt", "id"]],
      [scopeDestroyedDraft({ ...receipt, kekEpoch: -1 }, "p"), ["receipt", "kekEpoch"]],
      [kekRotatedDraft({ from: 1, to: 2 ** 53, liveKeys: 0 }, "erasure"), ["ratchet", "to"]],
      [masterRotatedDraft({ purpose: "other" as never, generation: 1 }), ["rotated"]],
      [backupExportedDraft({ epoch: 1.5 }), ["exported", "epoch"]],
      [restoreAppliedDraft({ epoch: 1, generation: -1 }), ["restored", "generation"]],
    ] as const) {
      expect(d).toMatchObject({ ok: false, error: { code: "bounds_exceeded", path } });
    }
    expect(scopeDestroyedDraft({ ...receipt, status: "blocked" }, "p")).toMatchObject({
      ok: false,
      error: { code: "erasure_not_applied" },
    });
  });
});
