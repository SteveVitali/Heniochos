// T32 AC2, AC3, AC4, AC5 and AC7 over in-process custody (REQ-SEC-429, -432, -433, -434, -708,
// REQ-PLAT-311, -517): the kek-file provider's files and modes, `keys.db` apart from a fixture ledger
// store and the backup-set verdict, the header and report, the KEK's absence from every file but its
// own, the class rule on raw requests, and the durable metadata of a fixture capture. Every root is a
// fresh temporary directory removed in teardown; keys are compared, never printed.
import {
  chmodSync,
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { fakeCredential } from "@heniochos/contracts";
import { type CustodyReport, createKeystore, firstWriteEvidence } from "@heniochos/keystore";
import { afterAll, describe, expect, it } from "vitest";
import { openCustody } from "../src/custody.js";
import { newKey, scopeSubject, unwrapKey } from "../src/hierarchy.js";
import { type Roots, filesUnder, holders, scopeOf, stream, tempRoots, text } from "./support.js";

const all: Roots[] = [];
afterAll(() => {
  for (const r of all) {
    r.remove();
  }
});
const roots = (label: string) => ((r) => (all.push(r), r))(tempRoots(label));
const A = scopeOf("conv-a");
const sha256hex = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

describe("the kek-file provider and keys.db (AC2, AC3, AC4)", () => {
  it("keeps the KEK in a 0600 file of the 0700 custody directory and every wrapped key in its own database", async () => {
    const r = roots("files");
    const ks = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    const sealed = await ks.seal(A, 0, text("content"));
    expect(
      (await ks.secrets.put("provider-key", stream(text(fakeCredential("openai-api-key", 3)))))
        .kind,
    ).toBe("stored");
    expect(sealed.kind).toBe("sealed");
    const kekFile = join(r.custodyDir, "kek-0.key");
    expect([
      statSync(r.dir).mode & 0o777,
      statSync(r.custodyDir).mode & 0o777,
      statSync(kekFile).mode & 0o777,
      statSync(join(r.dir, "keys.db")).mode & 0o777,
    ]).toEqual([0o700, 0o700, 0o600, 0o600]);
    const kek = readFileSync(kekFile);
    expect(kek.byteLength).toBe(32);
    const db = new DatabaseSync(join(r.dir, "keys.db"), { readOnly: true });
    try {
      expect(db.prepare("SELECT epoch, provider, profile FROM header").get()).toEqual({
        epoch: 0,
        provider: "kek-file",
        profile: "no-escrow",
      });
      const rows = db
        .prepare(
          "SELECT id, class, subject, scope_epoch, kek_epoch, wrapped FROM keys ORDER BY class",
        )
        .all();
      expect(rows.map((x) => [x.class, x.kek_epoch])).toEqual([
        ["master", 0],
        ["master", 0],
        ["scope-key", 0],
        ["secret", 0],
      ]);
      const row = rows[2] as Record<string, unknown>;
      const place = {
        id: String(row.id),
        class: "scope-key",
        subject: scopeSubject(A),
        epoch: 0,
      };
      expect(row.subject).toBe(scopeSubject(A));
      expect(unwrapKey(kek, place, row.wrapped as Uint8Array)?.byteLength).toBe(32);
      expect(unwrapKey(newKey(), place, row.wrapped as Uint8Array)).toBeNull();
      expect(unwrapKey(kek, { ...place, epoch: 1 }, row.wrapped as Uint8Array)).toBeNull();
    } finally {
      db.close();
    }
    await ks.close();
    expect(holders(filesUnder(r.dir), [kek])).toEqual([]);
    expect(holders([kekFile], [kek])).toEqual([kekFile]);
  });

  it("refuses with a typed reason when the KEK is gone, a KEK would be overwritten or a root is open to others", async () => {
    const r = roots("lost");
    const first = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    expect((await first.custody()) as CustodyReport).toMatchObject({ epoch: 0 });
    await first.close();
    rmSync(join(r.custodyDir, "kek-0.key"));
    const lost = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    expect(await lost.seal(A, 0, text("x"))).toMatchObject({
      kind: "refused",
      code: "custody_unavailable",
    });
    await lost.close();
    rmSync(r.dir, { recursive: true });
    writeFileSync(join(r.custodyDir, "kek-0.key"), new Uint8Array(32), { mode: 0o600 });
    const planted = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    expect(await planted.custody()).toMatchObject({
      kind: "refused",
      code: "custody_state_conflict",
    });
    await planted.close();
    const open = roots("open");
    mkdirSync(open.dir, { mode: 0o700 });
    chmodSync(open.dir, 0o755);
    const ks = createKeystore({ dir: open.dir, custodyDir: open.custodyDir });
    expect(await ks.custody()).toMatchObject({ kind: "refused", code: "custody_root_unprotected" });
    await ks.close();
  });
});

describe("roots outside workload access (REQ-PLAT-311)", () => {
  it("refuses at open a root a workload reaches through a symbolic link, which the paths alone do not show", async () => {
    const r = roots("workload");
    mkdirSync(r.root, { recursive: true });
    const link = join(r.root, "..", `${r.root.split("/").pop() ?? "x"}-workspace`);
    symlinkSync(r.root, link);
    try {
      const ks = createKeystore({ dir: r.dir, custodyDir: r.custodyDir, workloadRoots: [link] });
      expect(await ks.custody()).toMatchObject({
        kind: "refused",
        code: "custody_root_in_workload",
      });
      await ks.close();
    } finally {
      rmSync(link);
    }
  });
});

describe("the backup-set verdict (AC2; REQ-PLAT-311)", () => {
  it("is unverified until a set is checked, verified for the ledger and blob set, and violated by keys.db or the KEK in any form", async () => {
    const r = roots("backup");
    const ledger = join(r.root, "ledger");
    mkdirSync(join(ledger, "blobs"), { recursive: true });
    const store = new DatabaseSync(join(ledger, "store.db"));
    store.exec(
      "CREATE TABLE events (seq INTEGER PRIMARY KEY, body TEXT NOT NULL); INSERT INTO events (body) VALUES ('{}');",
    );
    store.close();
    writeFileSync(join(ledger, "blobs", "blob-1"), "ciphertext stand-in");
    const ks = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    const report = (await ks.custody()) as CustodyReport;
    expect(report.ledgerBackup).toEqual({ kind: "unverified" });
    expect(
      existsSync(join(r.dir, "keys.db")) && join(r.dir, "keys.db") !== join(ledger, "store.db"),
    ).toBe(true);
    const set = filesUnder(ledger);
    expect(await ks.checkBackupSet({ files: set })).toMatchObject({
      kind: "verified",
      files: set.length,
    });
    expect(((await ks.custody()) as CustodyReport).ledgerBackup).toMatchObject({
      kind: "verified",
      files: set.length,
    });
    const kek = join(r.custodyDir, "kek-0.key");
    symlinkSync(join(r.dir, "keys.db"), join(ledger, "keys-link.db"));
    linkSync(kek, join(ledger, "blobs", "blob-2"));
    copyFileSync(kek, join(r.root, "kek-copy"));
    for (const [why, extra] of [
      ["by path", join(r.dir, "keys.db")],
      ["by a symlink", join(ledger, "keys-link.db")],
      ["by a hard link", join(ledger, "blobs", "blob-2")],
      ["by a copy", join(r.root, "kek-copy")],
      ["by a directory", r.root],
    ] as const) {
      expect(await ks.checkBackupSet({ files: [...set, extra] }), why).toMatchObject({
        kind: "violated",
        included: 1,
      });
    }
    expect(((await ks.custody()) as CustodyReport).ledgerBackup.kind).toBe("violated");
    expect(await ks.checkBackupSet({ files: [join(ledger, "absent")] })).toEqual({
      kind: "unverified",
    });
    await ks.close();
  });
});

describe("the class rule on raw requests (AC5)", () => {
  it("never releases the KEK, a secret or a master, and answers only its closed set of requests", () => {
    const r = roots("raw");
    const core = openCustody(
      { dir: r.dir, custodyDir: r.custodyDir, provider: "kek-file", backup: "no-escrow" },
      {},
      "in-process",
    );
    try {
      expect(
        core.handle({
          op: "secret.put",
          name: "provider-key",
          value: text(fakeCredential("github-token", 5)),
        }),
      ).toEqual({ kind: "stored" });
      for (const cls of ["kek", "secret", "master", undefined]) {
        expect(
          core.handle({ op: "keys", class: cls, scope: A, epoch: 0, writer: "w-1", create: true }),
          String(cls),
        ).toMatchObject({ code: "key_class_not_releasable" });
      }
      for (const op of ["secret.get", "kek", "export", "unwrap"]) {
        expect(core.handle({ op, name: "provider-key" }), op).toMatchObject({
          code: "custody_op_unknown",
        });
      }
      expect(core.handle({ op: "keys", class: "scope-key", scope: A, epoch: 0 })).toMatchObject({
        code: "request_invalid",
      });
      expect(
        core.handle({
          op: "keys",
          class: "scope-key",
          scope: A,
          epoch: 0,
          writer: "w-1",
          recipient: "r-1",
        }),
      ).toMatchObject({ code: "request_invalid" });
    } finally {
      core.close();
    }
    expect(core.handle({ op: "custody" })).toMatchObject({ code: "custody_unavailable" });
  });
});

describe("two processes sharing keys.db (REQ-ARCH-930)", () => {
  it("converge on one scope key when both make the scope's first write", () => {
    const r = roots("race");
    const config = {
      dir: r.dir,
      custodyDir: r.custodyDir,
      provider: "kek-file",
      backup: "no-escrow",
    };
    const other = openCustody(config, {}, "in-process");
    let n = 0;
    // The other process's first write lands between this core's lookup and its insert.
    const ids = {
      next: () =>
        n++ === 0
          ? (other.handle({
              op: "keys",
              class: "scope-key",
              scope: A,
              epoch: 0,
              writer: "w-2",
              create: true,
            }),
            "row-mine")
          : `id-${n}`,
    };
    const mine = openCustody(config, { ids }, "in-process");
    try {
      const a = mine.handle({
        op: "keys",
        class: "scope-key",
        scope: A,
        epoch: 0,
        writer: "w-1",
        create: true,
      }) as { dek: Uint8Array };
      const b = other.handle({
        op: "keys",
        class: "scope-key",
        scope: A,
        epoch: 0,
        writer: "w-3",
        create: true,
      }) as { dek: Uint8Array };
      expect(Buffer.from(a.dek).equals(Buffer.from(b.dek))).toBe(true);
    } finally {
      mine.close();
      other.close();
    }
  });
});

describe("durable metadata of a fixture capture (AC7; REQ-SEC-708)", () => {
  it("carries first-write evidence and opaque refs, with no canary, secret or unkeyed content hash in any form", async () => {
    const r = roots("capture");
    const ks = createKeystore({ dir: r.dir, custodyDir: r.custodyDir });
    const canary = `canary-${sha256hex(newKey()).slice(0, 24)}`;
    const secret = fakeCredential("anthropic-api-key", 11);
    const contents = [
      text(`the tool printed ${canary}`),
      text(`the model echoed ${secret}`),
      text(canary),
      text(secret),
    ];
    const metadata = [];
    for (const c of contents) {
      const evidence = firstWriteEvidence(await ks.seal(A, 0, c));
      expect(evidence.ok).toBe(true);
      if (evidence.ok) {
        metadata.push(evidence.value);
      }
    }
    await ks.close();
    const file = join(r.root, "metadata.json");
    writeFileSync(file, JSON.stringify(metadata));
    expect(
      metadata.every(
        (m) =>
          m.kind === "encrypted-from-first-write" &&
          m.ref.digest.startsWith("hmac-sha256:") &&
          m.cipher === "aes-256-gcm",
      ),
    ).toBe(true);
    const unkeyed = contents.map((c) => createHash("sha256").update(c).digest());
    expect(holders([file], [text(canary), text(secret), ...unkeyed])).toEqual([]);
    const control = join(r.root, "control.json");
    writeFileSync(
      control,
      JSON.stringify({
        leaked: sha256hex(contents[0] as Uint8Array),
        canary: Buffer.from(canary).toString("base64"),
      }),
    );
    expect(holders([control], [unkeyed[0] as Uint8Array])).toEqual([control]);
    expect(holders([control], [text(canary)])).toEqual([control]);
  });
});
