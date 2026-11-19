// T50 AC4 and AC5 over the custody core (REQ-SEC-435, REQ-PLAT-513, -312): one master per purpose,
// wrapped under the KEK and re-wrapped by the ratchet; derived keys that differ by purpose, run and
// generation; a mint whose answer carries the tag and nothing a master derives; raw requests for a
// master refused; a rotation that deletes the old master's row; and a restore that keeps the deletion
// journal and regenerates the masters. Every key is generated at run time; bytes are compared only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, afterAll } from "vitest";
import { type Custody, openCustody } from "../src/custody.js";
import { macKey, newKey, unwrapKey } from "../src/hierarchy.js";
import {
  type Roots,
  byteArrays,
  dbFiles,
  freezeOf,
  holders,
  holds,
  mastersOf,
  rowsOf,
  scopeOf,
  tempRoots,
  text,
} from "./support.js";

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
const A = scopeOf("conv-a");
const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
/** The masters' plaintext, unwrapped by the test from keys.db and the KEK file (never printed). */
function masterKeys(r: Roots, epoch = 0): Map<string, Buffer> {
  const kek = readFileSync(join(r.custodyDir, `kek-${epoch}.key`));
  const rows = rowsOf(
    join(r.dir, "keys.db"),
    "SELECT id, subject, kek_epoch, wrapped FROM keys WHERE class = 'master'",
  );
  return new Map(
    rows.map((x) => [
      String(x.subject),
      unwrapKey(
        kek,
        {
          id: String(x.id),
          class: "master",
          subject: String(x.subject),
          epoch: Number(x.kek_epoch),
        },
        x.wrapped as Uint8Array,
      ) as Buffer,
    ]),
  );
}
const mint = (core: Custody, purpose: string, subject: string, data = text("token body")) =>
  core.handle({ op: "mac.mint", purpose, subject, data }) as {
    generation: number;
    tag: Uint8Array;
    code?: string;
  };

describe("derived MAC keys (AC4; REQ-SEC-435)", () => {
  it("differ by purpose, run and generation, and equal none of their inputs", () => {
    const m = newKey();
    const keys = [
      macKey(m, "grant-token", "run-1", 0),
      macKey(m, "grant-token", "run-2", 0),
      macKey(m, "server-session", "run-1", 0),
      macKey(m, "grant-token", "run-1", 1),
    ];
    expect(new Set([...keys, m].map(hex)).size).toBe(5);
    expect(macKey(m, "grant-token", "run-1", 0).equals(keys[0] as Buffer)).toBe(true);
  });
});

describe("the masters in custody (AC4; REQ-SEC-435, REQ-PLAT-513)", () => {
  it("exist per purpose under the KEK, never leave custody, and a rotation deletes the old master", () => {
    const r = roots("masters");
    const core = openCustody(config(r), {}, "in-process");
    const masters = masterKeys(r);
    expect([...masters.keys()].sort()).toEqual(["grant-token", "server-session"]);
    const answer = mint(core, "grant-token", "run-1");
    const derived = macKey(masters.get("grant-token") as Buffer, "grant-token", "run-1", 0);
    expect(byteArrays(answer).map(hex)).toEqual([hex(answer.tag)]);
    expect([...masters.values(), derived].some((k) => holds(answer.tag, k))).toBe(false);
    for (const op of [
      { op: "keys", class: "master", scope: A, epoch: 0, writer: "w-1" },
      { op: "master.export", purpose: "grant-token" },
      { op: "mac.root", purpose: "grant-token", subject: "run-1" },
    ]) {
      expect(core.handle(op), op.op).toMatchObject({
        code: op.op === "keys" ? "key_class_not_releasable" : "custody_op_unknown",
      });
    }
    expect(core.handle({ op: "ratchet" })).toMatchObject({ liveKeys: 2 });
    expect(masterKeys(r, 1)).toEqual(masters);
    const old = rowsOf(
      join(r.dir, "keys.db"),
      "SELECT wrapped FROM keys WHERE class = 'master' AND subject = 'grant-token'",
    ).map((x) => x.wrapped as Uint8Array);
    expect(core.handle({ op: "master.rotate", purpose: "grant-token" })).toEqual({
      kind: "rotated",
      purpose: "grant-token",
      generation: 1,
    });
    const now = rowsOf(
      join(r.dir, "keys.db"),
      "SELECT subject, scope_epoch FROM keys WHERE class = 'master' ORDER BY subject",
    );
    expect(now.map((x) => [x.subject, x.scope_epoch])).toEqual([
      ["grant-token", 1],
      ["server-session", 0],
    ]);
    expect([old.length, holders(dbFiles(r.dir), old)]).toEqual([1, []]);
    expect(
      core.handle({
        op: "mac.verify",
        purpose: "grant-token",
        subject: "run-1",
        data: text("token body"),
        generation: 0,
        tag: answer.tag,
      }),
    ).toMatchObject({ code: "master_rotated" });
    core.close();
  });
});

describe("backup export and restore (AC5; REQ-PLAT-312)", () => {
  it("restores the rows a backup holds, keeps the deletion journal, and regenerates both masters", () => {
    const r = roots("restore");
    const first = openCustody(config(r), {}, "in-process");
    const a = first.handle({
      op: "keys",
      class: "scope-key",
      scope: A,
      epoch: 0,
      writer: "w-a",
      create: true,
    }) as { lease: string };
    first.handle({ op: "return", lease: a.lease });
    const token = mint(first, "server-session", "gen-1");
    const dest = join(r.root, "backup.db");
    expect(first.handle({ op: "backup.export", dest })).toEqual({
      kind: "exported",
      epoch: 0,
      masters: "excluded",
    });
    expect([
      rowsOf(dest, "SELECT class FROM keys").map((x) => x.class),
      holders([dest], [...masterKeys(r).values(), ...mastersOf(join(r.dir, "keys.db"))]),
    ]).toEqual([["scope-key"], []]);
    expect(first.handle({ op: "backup.export", dest: join(r.dir, "inside.db") })).toMatchObject({
      code: "backup_destination_invalid",
    });
    first.close();
    // A crash after the destroy commits leaves its ratchet pending, so the backup's epoch is still current.
    const dying = openCustody(config(r), {}, "in-process", {
      step: (at) => {
        if (at === "destroy.committed") {
          throw new Error("crash");
        }
      },
    });
    dying.handle({ op: "destroy", freeze: freezeOf(A) });
    dying.close();
    const next = openCustody(config(r), {}, "in-process");
    expect(next.handle({ op: "backup.restore", file: dest })).toEqual({
      kind: "restored",
      epoch: 0,
      generation: 1,
    });
    expect(
      rowsOf(join(r.dir, "keys.db"), "SELECT class, scope_epoch FROM keys ORDER BY class").map(
        (x) => [x.class, x.scope_epoch],
      ),
    ).toEqual([
      ["master", 1],
      ["master", 1],
    ]);
    expect(
      next.handle({
        op: "keys",
        class: "scope-key",
        scope: A,
        epoch: 0,
        writer: "w-a2",
        create: true,
      }),
    ).toMatchObject({ code: "scope_destroyed" });
    expect(
      next.handle({
        op: "mac.verify",
        purpose: "server-session",
        subject: "gen-1",
        data: text("token body"),
        generation: token.generation,
        tag: token.tag,
      }),
    ).toMatchObject({ code: "master_rotated" });
    expect(next.handle({ op: "backup.restore", file: join(r.root, "absent.db") })).toMatchObject({
      code: "backup_unreadable",
    });
    next.close();
  });
});
