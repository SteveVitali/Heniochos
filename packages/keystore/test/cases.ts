// The keystore kit's cases: T32's (its deliverable 6) and T50's, which make REQ-PLAT-423's C0 custody
// tests (first-write encryption, the secret-path census, the KEK ratchet with its copy and WAL scans,
// backup exclusion and the restore of masters). The port cases run over a keystore maker, so the
// package suite runs each of them in both placements (in-process here, the custody child in
// `sidecar.test.ts`) and the kit's S3 runs them in-process; the configuration refusals need no
// keystore. Each case opens its keystores under a fresh temporary root and removes it. Public entry
// points and Node built-ins only (S1); the crash points are the package suite's (`destroy.test.ts`).
import { chmodSync, cpSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type ContentRef, fakeCredential, refusal } from "@heniochos/contracts";
import {
  type CustodyKeystore,
  type CustodyReport,
  type DestructionReceipt,
  KEY_CLASSES,
  type KeystoreConfig,
  createKeystore,
  firstWriteEvidence,
} from "@heniochos/keystore";
import type { Scenario } from "@heniochos/testkit";
import {
  type Roots,
  dbFiles,
  filesUnder,
  freezeOf,
  holders,
  mastersOf,
  releaseFor,
  scopeOf,
  stream,
  tempRoots,
  text,
  wrappedOf,
} from "./support.js";

export type Check = { readonly name: string; readonly holds: boolean };
export type Make = (roots: Roots, config?: Partial<KeystoreConfig>) => CustodyKeystore;
export interface PortCase {
  readonly id: string;
  run(make: Make, placement: CustodyReport["placement"]): Promise<readonly Check[]>;
}
const code = (v: unknown): string | undefined =>
  (v as { kind?: string; code?: string } | null)?.kind === "refused"
    ? (v as { code: string }).code
    : undefined;
const zero = (b: Uint8Array) => b.every((x) => x === 0);
const A = scopeOf("conv-a");
const B = scopeOf("conv-b");

/** Runs `body` over fresh roots, closing every keystore it made and removing the roots. */
async function over(
  label: string,
  make: Make,
  body: (mk: (c?: Partial<KeystoreConfig>) => CustodyKeystore, roots: Roots) => Promise<Check[]>,
): Promise<Check[]> {
  const roots = tempRoots(label);
  const made: CustodyKeystore[] = [];
  try {
    return await body((c) => ((k) => (made.push(k), k))(make(roots, c)), roots);
  } finally {
    for (const k of made) {
      await k.close();
    }
    roots.remove();
  }
}

export const PORT_CASES: readonly PortCase[] = [
  {
    id: "keystore.seal-open",
    run: (make) =>
      over("seal", make, async (mk) => {
        const ks = mk();
        const sealed = await ks.seal(A, 0, text("captured tool output"));
        if (sealed.kind !== "sealed") {
          return [{ name: "sealed", holds: false }];
        }
        const opened = await ks.open(sealed.ref, sealed.ciphertext);
        const flipped = Uint8Array.from(sealed.ciphertext, (b, i) =>
          i === sealed.ciphertext.length - 1 ? b ^ 1 : b,
        );
        const moved = { ...sealed.ref, byteLength: sealed.ref.byteLength + 1 } as ContentRef;
        return [
          {
            name: "the ref is keyed and opaque",
            holds:
              sealed.ref.digest.startsWith("hmac-sha256:") &&
              sealed.ref.digestDomain === "keyed-content@1" &&
              !Buffer.from(sealed.ciphertext).includes(Buffer.from("captured")),
          },
          {
            name: "opens to the plaintext",
            holds:
              opened.kind === "opened" &&
              Buffer.from(opened.plaintext).toString() === "captured tool output",
          },
          {
            name: "a changed byte does not open",
            holds: code(await ks.open(sealed.ref, flipped)) === "content_open_failed",
          },
          {
            name: "a changed ref does not open",
            holds: code(await ks.open(moved, sealed.ciphertext)) === "content_open_failed",
          },
          {
            name: "another scope is not this writer's",
            holds: code(await ks.seal(B, 0, text("x"))) === "scope_not_current",
          },
          {
            name: "destroy without evidence destroys nothing",
            holds: code(await ks.destroy({} as never)) === "destruction_evidence_required",
          },
          {
            name: "a malformed scope or ref is refused, not thrown",
            holds:
              code(await ks.seal({ scope: { storeEpoch: Number.NaN } } as never, 0, text("x"))) ===
                "request_invalid" &&
              code(await ks.open({ ...sealed.ref, epoch: -1 }, sealed.ciphertext)) ===
                "content_ref_invalid",
          },
        ];
      }),
  },
  {
    id: "keystore.scope-keys",
    run: (make) =>
      over("keys", make, async (mk) => {
        const ks = mk();
        const r = await ks.scopeKeys({ scope: A, epoch: 0 });
        if (r.kind !== "released") {
          return [{ name: "released", holds: false }];
        }
        const { dek, mac } = r.keys;
        const distinct =
          dek.byteLength === 32 &&
          mac.byteLength === 32 &&
          !Buffer.from(dek).equals(Buffer.from(mac));
        const again = await mk().scopeKeys({ scope: A, epoch: 0 });
        const same =
          again.kind === "released" &&
          Buffer.from(again.keys.dek).equals(Buffer.from(dek)) &&
          Buffer.from(again.keys.mac).equals(Buffer.from(mac));
        if (again.kind === "released") {
          await again.keys.close();
        }
        await r.keys.close();
        return [
          { name: "the data and MAC keys are distinct 256-bit keys", holds: distinct },
          { name: "they derive the same for one scope key", holds: same },
          { name: "both are zero-filled after close", holds: zero(dek) && zero(mac) },
          {
            name: "a writer holds one scope at a time",
            holds: await (async () => {
              const w = mk();
              await w.seal(A, 0, text("a"));
              return code(await w.scopeKeys({ scope: B, epoch: 0 })) === "scope_not_current";
            })(),
          },
          {
            name: "keys are released for writing at the current epoch only",
            holds: code(await mk().scopeKeys({ scope: A, epoch: 1 })) === "scope_epoch_not_current",
          },
        ];
      }),
  },
  {
    id: "keystore.release",
    run: (make) =>
      over("release", make, async (mk) => {
        const writer = mk();
        const sealed = await writer.seal(A, 0, text("for the reviewer"));
        if (sealed.kind !== "sealed") {
          return [{ name: "sealed", holds: false }];
        }
        const reader = mk();
        const ask = (release?: unknown, recipient = "reviewer-1", scope = A) =>
          reader.scopeKeys({
            scope,
            epoch: 0,
            recipient,
            ...(release === undefined ? {} : { release }),
          } as never);
        const ok = await ask(releaseFor("reviewer-1", [sealed.ref]));
        const opens = ok.kind === "released" && Buffer.from(ok.keys.dek).length === 32;
        if (ok.kind === "released") {
          await ok.keys.close();
        }
        return [
          {
            name: "no decision, no release",
            holds: code(await ask()) === "release_decision_required",
          },
          {
            name: "a decision for another recipient",
            holds:
              code(await ask(releaseFor("someone-else", [sealed.ref]))) ===
              "release_recipient_mismatch",
          },
          {
            name: "a mutable selection",
            holds:
              code(
                await ask(
                  releaseFor("reviewer-1", [sealed.ref], {
                    selection: {
                      kind: "mutable",
                      items: [sealed.ref],
                      digest: `sha256:${"0".repeat(64)}`,
                    },
                  }),
                ),
              ) === "release_selection_mutable",
          },
          {
            name: "a selection its digest does not pin",
            holds:
              code(
                await ask(
                  releaseFor("reviewer-1", [sealed.ref], {
                    selection: {
                      kind: "immutable",
                      items: [sealed.ref],
                      digest: `sha256:${"0".repeat(64)}`,
                    },
                  }),
                ),
              ) === "release_selection_unpinned",
          },
          {
            name: "a selection outside the scope",
            holds:
              code(await ask(releaseFor("reviewer-1", [sealed.ref]), "reviewer-1", B)) ===
              "release_scope_mismatch",
          },
          {
            name: "plaintext:false is no release",
            holds:
              code(await ask(releaseFor("reviewer-1", [sealed.ref], { plaintext: false }))) ===
              "release_invalid",
          },
          { name: "the named recipient on an immutable selection", holds: opens },
        ];
      }),
  },
  {
    id: "keystore.secrets",
    run: (make) =>
      over("secrets", make, async (mk, roots) => {
        const ks = mk();
        const secret = fakeCredential("anthropic-api-key", 32);
        const value = text(secret);
        const put = await ks.secrets.put(
          "provider-key",
          stream(value.subarray(0, 8), value.subarray(8)),
        );
        const results = [
          put,
          await ks.secrets.has("provider-key"),
          await ks.custody(),
          await ks.scopeKeys({ scope: A, epoch: 0 }),
        ];
        const leaked = results.some((r) =>
          JSON.stringify(r, (_k, v: unknown) =>
            v instanceof Uint8Array ? Buffer.from(v).toString("latin1") : v,
          ).includes(secret),
        );
        for (const r of results) {
          if ((r as { kind?: string }).kind === "released") {
            await (r as { keys: { close(): Promise<void> } }).keys.close();
          }
        }
        return [
          {
            name: "stored from a byte stream",
            holds:
              put.kind === "stored" && (await ks.secrets.has("provider-key")).kind === "present",
          },
          { name: "no keystore result carries it", holds: !leaked },
          {
            name: "a string is no byte stream",
            holds:
              code(
                await ks.secrets.put(
                  "other",
                  (async function* () {
                    yield "text" as unknown as Uint8Array;
                  })(),
                ),
              ) === "secret_value_invalid",
          },
          {
            name: "a name is an opaque identifier",
            holds: code(await ks.secrets.put("bad name", stream(value))) === "secret_name_invalid",
          },
          {
            name: "an empty value is no secret",
            holds: code(await ks.secrets.put("empty", stream())) === "secret_value_invalid",
          },
          {
            name: "removed",
            holds:
              (await ks.secrets.remove("provider-key")).kind === "removed" &&
              (await ks.secrets.has("provider-key")).kind === "absent",
          },
          {
            name: "the secret-path census: no keystore or custody file holds it",
            holds:
              holders([...dbFiles(roots.dir), ...filesUnder(roots.custodyDir)], [text(secret)])
                .length === 0,
          },
        ];
      }),
  },
  {
    id: "keystore.custody-report",
    run: (make, placement) =>
      over("report", make, async (mk) => {
        const r = await mk().custody();
        if (code(r)) {
          return [{ name: "reported", holds: false }];
        }
        const report = r as CustodyReport;
        return [
          { name: "its placement", holds: report.placement === placement },
          {
            name: "the provider per key class",
            holds:
              KEY_CLASSES.every((c) => report.providers[c] === "kek-file") &&
              Object.keys(report.providers).length === KEY_CLASSES.length,
          },
          {
            name: "the escrow profile and the KEK epoch",
            holds: report.escrow === "no-escrow" && report.epoch === 0,
          },
          {
            name: "both roots, platform exclusion unobserved",
            holds:
              report.roots.map((x) => x.purpose).join() === "keystore,custody" &&
              report.roots.every(
                (x) => x.backup.excluded && x.backup.exclusion.kind === "unobserved",
              ),
          },
          {
            name: "ledger-backup exclusion unverified before a check",
            holds: report.ledgerBackup.kind === "unverified",
          },
        ];
      }),
  },
  {
    id: "keystore.first-write-evidence",
    run: (make) =>
      over("evidence", make, async (mk) => {
        const sealed = await mk().seal(A, 0, text("first write"));
        const e = firstWriteEvidence(sealed);
        return [
          {
            name: "a sealed result gives the evidence record",
            holds:
              e.ok &&
              e.value.kind === "encrypted-from-first-write" &&
              e.value.cipher === "aes-256-gcm" &&
              e.value.sealed.startsWith("sha256:"),
          },
          { name: "a refusal gives none", holds: !firstWriteEvidence(refusal("x", "y")).ok },
        ];
      }),
  },
  {
    id: "keystore.destroy",
    run: (make) =>
      over("destroy", make, async (mk, roots) => {
        const [ks, other] = [mk(), mk()];
        const [a, b] = [
          await ks.seal(A, 0, text("erasable content")),
          await other.seal(B, 0, text("live content")),
        ];
        const held = await ks.scopeKeys({ scope: A, epoch: 0 });
        if (a.kind !== "sealed" || b.kind !== "sealed" || held.kind !== "released") {
          return [{ name: "sealed", holds: false }];
        }
        const wrapped = wrappedOf(roots.dir, "conv-a");
        const r = (await ks.destroyKeys(freezeOf(A))) as DestructionReceipt;
        const again = await ks.destroyKeys(freezeOf(A));
        await other.close();
        const report = (await mk().custody()) as CustodyReport;
        return [
          {
            name: "the wrapped key is gone from keys.db, its WAL and its shm",
            holds: wrapped.length === 1 && holders(dbFiles(roots.dir), wrapped).length === 0,
          },
          {
            name: "the port's derived keys are zero-filled",
            holds: zero(held.keys.dek) && zero(held.keys.mac),
          },
          {
            name: "applied and ratcheted, escrow pending until a backup set is checked",
            holds:
              r.status === "escrow-pending" &&
              r.ratchet?.from === 0 &&
              r.ratchet.to === 1 &&
              r.residuals.join() === "ledger-backup-unverified,platform-exclusion-unobserved",
          },
          {
            name: "a repeat returns the same receipt",
            holds: JSON.stringify(again) === JSON.stringify(r),
          },
          {
            name: "its content no longer decrypts, and nothing is sealed in it again",
            holds:
              code(await mk().open(a.ref, a.ciphertext)) === "scope_destroyed" &&
              code(await mk().seal(A, 0, text("x"))) === "scope_destroyed",
          },
          {
            name: "live rows decrypt under the new KEK epoch",
            holds: (await mk().open(b.ref, b.ciphertext)).kind === "opened" && report.epoch === 1,
          },
        ];
      }),
  },
  {
    id: "keystore.ratchet-copy",
    run: (make) =>
      over("copy", make, async (mk, roots) => {
        const ks = mk();
        const a = await ks.seal(A, 0, text("before the erasure"));
        await ks.close();
        const copy = join(roots.root, "copy");
        cpSync(roots.dir, copy, { recursive: true });
        chmodSync(copy, 0o700);
        const kek0 = readFileSync(join(roots.custodyDir, "kek-0.key"));
        const r = (await mk().destroyKeys(freezeOf(A))) as DestructionReceipt;
        // The copy opens under a custody of its own, in this process, with the same custody root.
        const overCopy = createKeystore({ dir: copy, custodyDir: roots.custodyDir });
        const fromCopy = a.kind === "sealed" ? await overCopy.open(a.ref, a.ciphertext) : undefined;
        await overCopy.close();
        return [
          { name: "the KEK epoch advanced", holds: r.ratchet?.to === 1 },
          {
            name: "the old KEK is deleted from custody",
            holds:
              readdirSync(roots.custodyDir).join() === "kek-1.key" &&
              holders([...filesUnder(roots.root)], [kek0]).length === 0,
          },
          {
            name: "a keystore over the pre-erasure copy cannot decrypt the destroyed scope",
            holds: code(fromCopy) === "custody_unavailable",
          },
          {
            name: "nor can the copy be restored",
            holds:
              code(await mk().backup.restore(join(copy, "keys.db"))) === "backup_epoch_retired",
          },
        ];
      }),
  },
  {
    id: "keystore.receipts",
    // Holders are counted per custody: the custody child serves every port over its roots, while in-process
    // each port is its own custody, so there the blocked receipt is the package suite's (`destroy.test.ts`).
    run: (make, placement) =>
      over("receipts", make, async (mk, roots) => {
        const [writer, eraser] = [mk(), mk()];
        await writer.seal(A, 0, text("held"));
        if (placement === "in-process") {
          await writer.close();
        }
        const blocked = (await eraser.destroyKeys(freezeOf(A))) as DestructionReceipt;
        await writer.close();
        const applied = (await eraser.destroyKeys(freezeOf(A))) as DestructionReceipt;
        writeFileSync(join(roots.root, "ledger.db"), "ciphertext stand-in");
        const verified = await eraser.checkBackupSet({ files: [join(roots.root, "ledger.db")] });
        const qualified = (await eraser.receipt(freezeOf(A))) as DestructionReceipt;
        return [
          {
            name: "blocked while a writer its custody serves holds the scope's keys",
            holds:
              placement === "in-process"
                ? blocked.id === applied.id
                : blocked.status === "blocked" &&
                  blocked.holders === 1 &&
                  blocked.key === undefined,
          },
          {
            name: "applied by the same receipt once the holder is gone",
            holds:
              applied.id === blocked.id &&
              applied.status === "escrow-pending" &&
              applied.holders === 0 &&
              typeof applied.key === "string",
          },
          {
            name: "boundary-qualified once the ledger backup set is verified",
            holds:
              (verified as { kind?: string }).kind === "verified" &&
              qualified.status === "boundary-qualified" &&
              qualified.residuals.join() === "platform-exclusion-unobserved" &&
              qualified.digest === applied.digest,
          },
          {
            name: "no receipt for a scope never destroyed",
            holds: code(await eraser.receipt(freezeOf(B))) === "receipt_absent",
          },
        ];
      }),
  },
  {
    id: "keystore.masters",
    run: (make) =>
      over("masters", make, async (mk) => {
        const ks = mk();
        const data = text("grant-token@1 body");
        const minted = await Promise.all([
          ks.mac.mint("grant-token", "run-1", data),
          ks.mac.mint("grant-token", "run-2", data),
          ks.mac.mint("server-session", "run-1", data),
        ]);
        const tokens = minted.flatMap((m) => (m.kind === "minted" ? [m.token] : []));
        if (tokens.length !== 3) {
          return [{ name: "minted", holds: false }];
        }
        const [g1, g2, s1] = tokens as [(typeof tokens)[0], (typeof tokens)[0], (typeof tokens)[0]];
        const verifies = async (t: typeof g1, d = data) =>
          (await ks.mac.verify(t, d)).kind === "verified";
        const rotated = await ks.mac.rotate("grant-token");
        const fresh = await mk().mac.mint("grant-token", "run-1", data);
        return [
          {
            name: "tags differ by run and by purpose",
            holds: new Set(tokens.map((t) => Buffer.from(t.tag).toString("hex"))).size === 3,
          },
          {
            name: "each verifies for its own purpose, subject and data only",
            holds:
              (
                await Promise.all([
                  verifies(s1),
                  verifies({ ...g1, purpose: "server-session" }),
                  verifies({ ...g1, subject: "run-2" }),
                  verifies(g1, text("other")),
                ])
              ).join() === "true,false,false,false",
          },
          {
            name: "rotating a master revokes every token it derived",
            holds:
              rotated.kind === "rotated" &&
              rotated.generation === 1 &&
              code(await ks.mac.verify(g1, data)) === "master_rotated" &&
              code(await ks.mac.verify(g2, data)) === "master_rotated",
          },
          {
            name: "the new generation mints a different root, and the other purpose is untouched",
            holds:
              fresh.kind === "minted" &&
              !Buffer.from(fresh.token.tag).equals(Buffer.from(g1.tag)) &&
              (await verifies(fresh.token)) &&
              (await verifies(s1)),
          },
          {
            name: "rotating the server-session master revokes its per-generation keys' tokens",
            holds:
              (await ks.mac.rotate("server-session")).kind === "rotated" &&
              code(await ks.mac.verify(s1, data)) === "master_rotated",
          },
          {
            name: "an unknown purpose is refused",
            holds:
              code(await ks.mac.mint("copy-manifest" as never, "run-1", data)) ===
              "mac_purpose_unknown",
          },
        ];
      }),
  },
  {
    id: "keystore.backup-restore",
    run: (make) =>
      over("backup", make, async (mk, roots) => {
        const ks = mk();
        const sealed = await ks.seal(A, 0, text("restored content"));
        const token = await ks.mac.mint("server-session", "gen-1", text("session"));
        await ks.close();
        const dest = join(roots.root, "keys-backup.db");
        const masters = mastersOf(join(roots.dir, "keys.db"));
        const kek = readFileSync(join(roots.custodyDir, "kek-0.key"));
        const exported = await mk().backup.export(dest);
        const restored = await mk().backup.restore(dest);
        const after = mk();
        return [
          {
            name: "the export holds no master and no KEK",
            holds:
              exported.kind === "exported" &&
              exported.masters === "excluded" &&
              masters.length === 2 &&
              holders([dest], [...masters, kek]).length === 0 &&
              (statSync(dest).mode & 0o777) === 0o600,
          },
          {
            name: "an export never overwrites a file",
            holds: code(await mk().backup.export(dest)) === "backup_destination_exists",
          },
          {
            name: "the restore regenerates the masters at a new generation",
            holds:
              restored.kind === "restored" &&
              restored.generation === 1 &&
              mastersOf(join(roots.dir, "keys.db")).length === 2,
          },
          {
            name: "a token minted before the backup carries no authority",
            holds:
              token.kind === "minted" &&
              code(await after.mac.verify(token.token, text("session"))) === "master_rotated",
          },
          {
            name: "the restored content still opens",
            holds:
              sealed.kind === "sealed" &&
              (await after.open(sealed.ref, sealed.ciphertext)).kind === "opened",
          },
        ];
      }),
  },
];

const base = {
  dir: "/var/empty/heniochos-t32/keys",
  custodyDir: "/var/empty/heniochos-t32/custody",
};
/** The code construction refuses `c` with over fictitious roots (construction does no I/O), or undefined when it constructs. */
export const refusedAs = (c: Partial<KeystoreConfig>): string | undefined => {
  try {
    createKeystore({ ...base, ...c });
    return undefined;
  } catch (e) {
    return (e as { refusal?: { code?: string } }).refusal?.code;
  }
};
/** Construction refusals: the C0 provider and profile, and the roots' placement. */
async function configRefusals(): Promise<Check[]> {
  return [
    {
      name: "macos-keychain",
      holds: refusedAs({ provider: "macos-keychain" }) === "custody_provider_not_admitted",
    },
    {
      name: "a C1 provider",
      holds: ["secret-service", "windows-dpapi", "kms"].every(
        (provider) => refusedAs({ provider }) === "custody_provider_not_admitted",
      ),
    },
    {
      name: "env-import cannot hold the KEK",
      holds: refusedAs({ provider: "env-import" }) === "custody_class_restricted",
    },
    {
      name: "os-backup",
      holds: refusedAs({ backup: "os-backup" }) === "backup_profile_not_admitted",
    },
    {
      name: "the C1 escrow profiles",
      holds: ["recovery-key", "kms"].every(
        (backup) => refusedAs({ backup }) === "backup_profile_not_admitted",
      ),
    },
    {
      name: "overlapping roots",
      holds: refusedAs({ custodyDir: `${base.dir}/custody` }) === "custody_root_overlap",
    },
    {
      name: "a root inside a workload root",
      holds:
        refusedAs({ workloadRoots: ["/var/empty/heniochos-t32"] }) === "custody_root_in_workload",
    },
    { name: "the defaults construct", holds: refusedAs({}) === undefined },
  ];
}

export const inProcess: Make = (roots, config = {}) =>
  createKeystore({ dir: roots.dir, custodyDir: roots.custodyDir, ...config });
export const KEYSTORE_CASES: readonly Scenario[] = [
  ...PORT_CASES.map((c): Scenario => ({ id: c.id, run: () => c.run(inProcess, "in-process") })),
  { id: "keystore.config-refusals", run: configRefusals },
];
