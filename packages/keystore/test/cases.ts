// The keystore kit's T32 cases (deliverable 6), for T50's kit to take over: the port cases run over a
// keystore maker, so the package suite runs each of them in both placements (in-process here, the
// custody child in `sidecar.test.ts`) and the kit's S3 runs them in-process; the configuration
// refusals need no keystore. Each case opens its keystores under a fresh temporary root and removes
// it. Public entry points only (S1).
import { type ContentRef, fakeCredential, refusal } from "@heniochos/contracts";
import { type CustodyKeystore, type CustodyReport, KEY_CLASSES, type KeystoreConfig, createKeystore, firstWriteEvidence } from "@heniochos/keystore";
import type { Scenario } from "@heniochos/testkit";
import { type Roots, releaseFor, scopeOf, stream, tempRoots, text } from "./support.js";

export type Check = { readonly name: string; readonly holds: boolean };
export type Make = (roots: Roots, config?: Partial<KeystoreConfig>) => CustodyKeystore;
export interface PortCase {
  readonly id: string;
  run(make: Make, placement: CustodyReport["placement"]): Promise<readonly Check[]>;
}
const code = (v: unknown): string | undefined => (v as { kind?: string; code?: string } | null)?.kind === "refused" ? (v as { code: string }).code : undefined;
const zero = (b: Uint8Array) => b.every((x) => x === 0);
const A = scopeOf("conv-a");
const B = scopeOf("conv-b");

/** Runs `body` over fresh roots, closing every keystore it made and removing the roots. */
async function over(label: string, make: Make, body: (mk: (c?: Partial<KeystoreConfig>) => CustodyKeystore) => Promise<Check[]>): Promise<Check[]> {
  const roots = tempRoots(label);
  const made: CustodyKeystore[] = [];
  try {
    return await body((c) => ((k) => (made.push(k), k))(make(roots, c)));
  } finally {
    for (const k of made) await k.close();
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
        if (sealed.kind !== "sealed") return [{ name: "sealed", holds: false }];
        const opened = await ks.open(sealed.ref, sealed.ciphertext);
        const flipped = Uint8Array.from(sealed.ciphertext, (b, i) => (i === sealed.ciphertext.length - 1 ? b ^ 1 : b));
        const moved = { ...sealed.ref, byteLength: sealed.ref.byteLength + 1 } as ContentRef;
        return [
          { name: "the ref is keyed and opaque", holds: sealed.ref.digest.startsWith("hmac-sha256:") && sealed.ref.digestDomain === "keyed-content@1" && !Buffer.from(sealed.ciphertext).includes(Buffer.from("captured")) },
          { name: "opens to the plaintext", holds: opened.kind === "opened" && Buffer.from(opened.plaintext).toString() === "captured tool output" },
          { name: "a changed byte does not open", holds: code(await ks.open(sealed.ref, flipped)) === "content_open_failed" },
          { name: "a changed ref does not open", holds: code(await ks.open(moved, sealed.ciphertext)) === "content_open_failed" },
          { name: "another scope is not this writer's", holds: code(await ks.seal(B, 0, text("x"))) === "scope_not_current" },
          { name: "destroy is a later slice", holds: code(await ks.destroy({} as never)) === "destroy_not_supported" },
          { name: "a malformed scope or ref is refused, not thrown", holds: code(await ks.seal({ scope: { storeEpoch: Number.NaN } } as never, 0, text("x"))) === "request_invalid" && code(await ks.open({ ...sealed.ref, epoch: -1 }, sealed.ciphertext)) === "content_ref_invalid" },
        ];
      }),
  },
  {
    id: "keystore.scope-keys",
    run: (make) =>
      over("keys", make, async (mk) => {
        const ks = mk();
        const r = await ks.scopeKeys({ scope: A, epoch: 0 });
        if (r.kind !== "released") return [{ name: "released", holds: false }];
        const { dek, mac } = r.keys;
        const distinct = dek.byteLength === 32 && mac.byteLength === 32 && !Buffer.from(dek).equals(Buffer.from(mac));
        const again = await mk().scopeKeys({ scope: A, epoch: 0 });
        const same = again.kind === "released" && Buffer.from(again.keys.dek).equals(Buffer.from(dek)) && Buffer.from(again.keys.mac).equals(Buffer.from(mac));
        if (again.kind === "released") await again.keys.close();
        await r.keys.close();
        return [
          { name: "the data and MAC keys are distinct 256-bit keys", holds: distinct },
          { name: "they derive the same for one scope key", holds: same },
          { name: "both are zero-filled after close", holds: zero(dek) && zero(mac) },
          { name: "a writer holds one scope at a time", holds: await (async () => { const w = mk(); await w.seal(A, 0, text("a")); return code(await w.scopeKeys({ scope: B, epoch: 0 })) === "scope_not_current"; })() },
          { name: "keys are released for writing at the current epoch only", holds: code(await mk().scopeKeys({ scope: A, epoch: 1 })) === "scope_epoch_not_current" },
        ];
      }),
  },
  {
    id: "keystore.release",
    run: (make) =>
      over("release", make, async (mk) => {
        const writer = mk();
        const sealed = await writer.seal(A, 0, text("for the reviewer"));
        if (sealed.kind !== "sealed") return [{ name: "sealed", holds: false }];
        const reader = mk();
        const ask = (release?: unknown, recipient = "reviewer-1", scope = A) => reader.scopeKeys({ scope, epoch: 0, recipient, ...(release === undefined ? {} : { release }) } as never);
        const ok = await ask(releaseFor("reviewer-1", [sealed.ref]));
        const opens = ok.kind === "released" && Buffer.from(ok.keys.dek).length === 32;
        if (ok.kind === "released") await ok.keys.close();
        return [
          { name: "no decision, no release", holds: code(await ask()) === "release_decision_required" },
          { name: "a decision for another recipient", holds: code(await ask(releaseFor("someone-else", [sealed.ref]))) === "release_recipient_mismatch" },
          { name: "a mutable selection", holds: code(await ask(releaseFor("reviewer-1", [sealed.ref], { selection: { kind: "mutable", items: [sealed.ref], digest: `sha256:${"0".repeat(64)}` } }))) === "release_selection_mutable" },
          { name: "a selection its digest does not pin", holds: code(await ask(releaseFor("reviewer-1", [sealed.ref], { selection: { kind: "immutable", items: [sealed.ref], digest: `sha256:${"0".repeat(64)}` } }))) === "release_selection_unpinned" },
          { name: "a selection outside the scope", holds: code(await ask(releaseFor("reviewer-1", [sealed.ref]), "reviewer-1", B)) === "release_scope_mismatch" },
          { name: "plaintext:false is no release", holds: code(await ask(releaseFor("reviewer-1", [sealed.ref], { plaintext: false }))) === "release_invalid" },
          { name: "the named recipient on an immutable selection", holds: opens },
        ];
      }),
  },
  {
    id: "keystore.secrets",
    run: (make) =>
      over("secrets", make, async (mk) => {
        const ks = mk();
        const secret = fakeCredential("anthropic-api-key", 32);
        const value = text(secret);
        const put = await ks.secrets.put("provider-key", stream(value.subarray(0, 8), value.subarray(8)));
        const results = [put, await ks.secrets.has("provider-key"), await ks.custody(), await ks.scopeKeys({ scope: A, epoch: 0 })];
        const leaked = results.some((r) => JSON.stringify(r, (_k, v: unknown) => (v instanceof Uint8Array ? Buffer.from(v).toString("latin1") : v)).includes(secret));
        for (const r of results) if ((r as { kind?: string }).kind === "released") await (r as { keys: { close(): Promise<void> } }).keys.close();
        return [
          { name: "stored from a byte stream", holds: put.kind === "stored" && (await ks.secrets.has("provider-key")).kind === "present" },
          { name: "no keystore result carries it", holds: !leaked },
          { name: "a string is no byte stream", holds: code(await ks.secrets.put("other", (async function* () { yield "text" as unknown as Uint8Array; })())) === "secret_value_invalid" },
          { name: "a name is an opaque identifier", holds: code(await ks.secrets.put("bad name", stream(value))) === "secret_name_invalid" },
          { name: "an empty value is no secret", holds: code(await ks.secrets.put("empty", stream())) === "secret_value_invalid" },
          { name: "removed", holds: (await ks.secrets.remove("provider-key")).kind === "removed" && (await ks.secrets.has("provider-key")).kind === "absent" },
        ];
      }),
  },
  {
    id: "keystore.custody-report",
    run: (make, placement) =>
      over("report", make, async (mk) => {
        const r = await mk().custody();
        if (code(r)) return [{ name: "reported", holds: false }];
        const report = r as CustodyReport;
        return [
          { name: "its placement", holds: report.placement === placement },
          { name: "the provider per key class", holds: KEY_CLASSES.every((c) => report.providers[c] === "kek-file") && Object.keys(report.providers).length === KEY_CLASSES.length },
          { name: "the escrow profile and the KEK epoch", holds: report.escrow === "no-escrow" && report.epoch === 0 },
          { name: "both roots, platform exclusion unobserved", holds: report.roots.map((x) => x.purpose).join() === "keystore,custody" && report.roots.every((x) => x.backup.excluded && x.backup.exclusion.kind === "unobserved") },
          { name: "ledger-backup exclusion unverified before a check", holds: report.ledgerBackup.kind === "unverified" },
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
          { name: "a sealed result gives the evidence record", holds: e.ok && e.value.kind === "encrypted-from-first-write" && e.value.cipher === "aes-256-gcm" && e.value.sealed.startsWith("sha256:") },
          { name: "a refusal gives none", holds: !firstWriteEvidence(refusal("x", "y")).ok },
        ];
      }),
  },
];

/** Construction refusals: the C0 provider and profile, and the roots' placement. */
async function configRefusals(): Promise<Check[]> {
  const base = { dir: "/var/empty/heniochos-t32/keys", custodyDir: "/var/empty/heniochos-t32/custody" };
  const refusedAs = (c: Partial<KeystoreConfig>) => {
    try {
      createKeystore({ ...base, ...c });
      return undefined;
    } catch (e) {
      return (e as { refusal?: { code?: string } }).refusal?.code;
    }
  };
  return [
    { name: "macos-keychain", holds: refusedAs({ provider: "macos-keychain" }) === "custody_provider_not_admitted" },
    { name: "a C1 provider", holds: ["secret-service", "windows-dpapi", "kms"].every((provider) => refusedAs({ provider }) === "custody_provider_not_admitted") },
    { name: "env-import cannot hold the KEK", holds: refusedAs({ provider: "env-import" }) === "custody_class_restricted" },
    { name: "os-backup", holds: refusedAs({ backup: "os-backup" }) === "backup_profile_not_admitted" },
    { name: "the C1 escrow profiles", holds: ["recovery-key", "kms"].every((backup) => refusedAs({ backup }) === "backup_profile_not_admitted") },
    { name: "overlapping roots", holds: refusedAs({ custodyDir: `${base.dir}/custody` }) === "custody_root_overlap" },
    { name: "a root inside a workload root", holds: refusedAs({ workloadRoots: ["/var/empty/heniochos-t32"] }) === "custody_root_in_workload" },
    { name: "the defaults construct", holds: refusedAs({}) === undefined },
  ];
}

const inProcess: Make = (roots, config = {}) => createKeystore({ dir: roots.dir, custodyDir: roots.custodyDir, ...config });
export const KEYSTORE_CASES: readonly Scenario[] = [
  ...PORT_CASES.map((c): Scenario => ({ id: c.id, run: () => c.run(inProcess, "in-process") })),
  { id: "keystore.config-refusals", run: configRefusals },
];
