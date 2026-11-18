/**
 * `createKeystore` (SD-122; REQ-ARCH-930, REQ-SEC-434, -437, REQ-PLAT-517; S4 §5.7): the `Keystore`
 * port of one content writer, in either placement. The port holds only its writer's current scope's
 * data and MAC keys, and seals and opens in this process, so plaintext never reaches custody and no
 * other key does reach this process. A writer takes one scope at a time; any other holder obtains a
 * scope's keys only on a recorded content-release decision naming it. Secrets go in as bytes read from
 * a terminal prompt or stdin and never come back out. Construction only checks the configuration; the
 * first call opens custody, and every expected failure afterwards is a typed `Refusal`.
 */
import { type AmbientDeps, type CallOptions, type ContentRef, type Digest, type Refusal, type Result, abortable, ambient, callSignal, err, ok, refusal, requireSeams } from "@heniochos/contracts";
import type { ContentRelease, DestroyResult, ErasureScopeRef, Keystore, OpenResult, SealResult } from "@heniochos/contracts/authority";
import { type KeystoreConfig, MAX_SECRET_BYTES, PART, admitConfig, isContentRef, isEpoch, isScopeRef } from "./config.js";
import type { BackupExclusion, CustodyReport, CustodyRequest } from "./custody.js";
import { KEY_BYTES, SEALED_FORMAT, bytesDigest, isSealed, openContent, scopeSubject, sealContent, zeroize } from "./hierarchy.js";
import { type CustodyChannel, type Transport, channelTransport, isRefusal, localTransport } from "./ipc.js";

export interface KeystoreDeps extends AmbientDeps {
  /** The custody child's IPC channel; required when `custody` is `sidecar`. */
  readonly channel?: CustodyChannel;
}
/** A scope's data key (AES-256-GCM) and MAC key (HMAC-SHA-256). The holder never serializes them; `close` zero-fills both and ends the lease. */
export interface ScopeKeys {
  readonly scope: ErasureScopeRef;
  readonly epoch: number;
  readonly dek: Uint8Array;
  readonly mac: Uint8Array;
  close(): Promise<void>;
}
/** The writer's own scope, or a release to `recipient` under its content-release decision. */
export type ScopeKeyRequest =
  | { readonly scope: ErasureScopeRef; readonly epoch: number }
  | { readonly scope: ErasureScopeRef; readonly epoch: number; readonly recipient: string; readonly release?: ContentRelease };
export type ScopeKeysResult = { readonly kind: "released"; readonly keys: ScopeKeys } | Refusal;
/** The ledger and blob backup set to check: the paths it holds. */
export interface BackupSet {
  readonly files: readonly string[];
}
/** The keystore's secret store: values go in from a terminal prompt or stdin, as bytes, and no method returns one. */
export interface KeystoreSecrets {
  put(name: string, value: AsyncIterable<Uint8Array>, options?: CallOptions): Promise<{ readonly kind: "stored" } | Refusal>;
  has(name: string, options?: CallOptions): Promise<{ readonly kind: "present" | "absent" } | Refusal>;
  remove(name: string, options?: CallOptions): Promise<{ readonly kind: "removed" | "absent" } | Refusal>;
}
/** The `Keystore` port with the custody operations of this slice. */
export interface CustodyKeystore extends Keystore {
  /** The content writer this port serves. */
  readonly writer: string;
  scopeKeys(request: ScopeKeyRequest, options?: CallOptions): Promise<ScopeKeysResult>;
  readonly secrets: KeystoreSecrets;
  /** The custody record each run states: placement, provider per key class, escrow profile, KEK epoch, roots and the ledger-backup verdict. */
  custody(options?: CallOptions): Promise<CustodyReport | Refusal>;
  /** Checks that the backup set holds neither `keys.db` nor the KEK, by path, file identity and content; the report states the verdict from then on. */
  checkBackupSet(set: BackupSet, options?: CallOptions): Promise<BackupExclusion | Refusal>;
}
/** Durable evidence that content was encrypted before its first write: its opaque keyed ref and the ciphertext's digest, never the content's. */
export interface FirstWriteEvidence {
  readonly kind: "encrypted-from-first-write";
  readonly ref: ContentRef;
  readonly cipher: "aes-256-gcm";
  readonly format: typeof SEALED_FORMAT;
  readonly sealed: Digest;
}

/** The evidence record of one sealed result; anything but a sealed result is refused. */
export function firstWriteEvidence(result: SealResult): Result<FirstWriteEvidence, Refusal> {
  if (result.kind !== "sealed" || !isSealed(result.ciphertext)) return err(refusal("evidence_without_seal", "first-write evidence is made from a sealed result only"));
  return ok(Object.freeze({ kind: "encrypted-from-first-write", ref: result.ref, cipher: "aes-256-gcm", format: SEALED_FORMAT, sealed: bytesDigest(result.ciphertext) }));
}

/**
 * The keystore port of one content writer (REQ-DX-131): `custody: 'in-process'` opens custody here on
 * the first call; `custody: 'sidecar'` reaches the custody child over `deps.channel`. Refuses at
 * construction with the code of the first rule the configuration breaks.
 */
export function createKeystore(config: KeystoreConfig, deps: KeystoreDeps = {}): CustodyKeystore {
  const c = admitConfig(config);
  if (c.custody === "sidecar") requireSeams(PART, deps, ["channel"]);
  const { ids } = ambient(deps);
  const writer = c.writer ?? ids.next();
  let held: { readonly subject: string; readonly epoch: number; readonly keys: Promise<ScopeKeys | Refusal> } | undefined;
  let closed = false;
  /** Every key pair released to this port and not yet closed: zero-filled when custody goes or the port closes. */
  const live = new Set<Uint8Array>();
  const dropAll = () => {
    held = undefined;
    zeroize(...live);
    live.clear();
  };
  const transport: Transport = c.custody === "sidecar" ? channelTransport(deps.channel as CustodyChannel, c, c.callTimeoutMs ?? 15_000, () => ids.next(), dropAll) : localTransport(c, deps);
  const call = (request: CustodyRequest): Promise<unknown> => (closed ? Promise.resolve(refusal("keystore_closed", "the keystore is closed")) : transport.call(request));
  const run = <T>(work: () => Promise<T>, options?: CallOptions): Promise<T> => abortable(work(), callSignal(options));

  async function release(request: ScopeKeyRequest, create: boolean): Promise<ScopeKeysResult> {
    const { scope, epoch } = request;
    if (!isScopeRef(scope) || !isEpoch(epoch)) return refusal("request_invalid", "a key request names one erasure scope and its epoch");
    const who = "recipient" in request ? { recipient: request.recipient, release: request.release } : { writer, create };
    const r = (await call({ op: "keys", class: "scope-key", scope, epoch, ...who })) as { kind?: unknown; lease?: unknown; dek?: unknown; mac?: unknown };
    if (isRefusal(r)) return r;
    const { dek, mac, lease } = r;
    if (r.kind !== "released" || !(dek instanceof Uint8Array) || !(mac instanceof Uint8Array) || dek.byteLength !== KEY_BYTES || mac.byteLength !== KEY_BYTES) return refusal("custody_protocol", "custody answered a key request with no key pair");
    let done = false;
    live.add(dek).add(mac);
    const close = async () => {
      if (done) return;
      done = true;
      zeroize(dek, mac);
      live.delete(dek);
      live.delete(mac);
      await transport.call({ op: "return", lease });
    };
    return { kind: "released", keys: Object.freeze({ scope: { scope: scope.scope, erasureScope: scope.erasureScope }, epoch, dek, mac, close }) };
  }
  /** The writer's keys for `scope` at `epoch`: the held pair, or one new lease when it holds none; another scope is refused. */
  async function writerKeys(scope: ErasureScopeRef, epoch: number, create: boolean): Promise<ScopeKeys | Refusal> {
    if (!isScopeRef(scope) || !isEpoch(epoch)) return refusal("request_invalid", "a seal names one erasure scope and its epoch");
    const subject = scopeSubject(scope);
    if (held) return held.subject === subject && held.epoch === epoch ? held.keys : refusal("scope_not_current", "this content writer holds the keys of its one current scope", ["scope"]);
    const mine = { subject, epoch, keys: release({ scope, epoch }, create).then((r) => (isRefusal(r) ? r : r.keys)) };
    held = mine;
    const keys = await mine.keys;
    if (isRefusal(keys) && held === mine) held = undefined;
    return keys;
  }

  const secrets: KeystoreSecrets = {
    put: (name, value, options) =>
      run(async () => {
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
          for await (const chunk of value) {
            if (!(chunk instanceof Uint8Array)) return refusal("secret_value_invalid", "a secret arrives as bytes from a terminal prompt or stdin", ["value"]);
            chunks.push(chunk);
            if ((size += chunk.byteLength) > MAX_SECRET_BYTES) return refusal("secret_value_invalid", `a secret value is 1 to ${MAX_SECRET_BYTES} bytes`, ["value"]);
          }
          const bytes = Buffer.concat(chunks);
          try {
            return (await call({ op: "secret.put", name, value: bytes })) as { readonly kind: "stored" } | Refusal;
          } finally {
            zeroize(bytes);
          }
        } finally {
          zeroize(...chunks);
        }
      }, options),
    has: (name, options) => run(async () => (await call({ op: "secret.has", name })) as { readonly kind: "present" | "absent" } | Refusal, options),
    remove: (name, options) => run(async () => (await call({ op: "secret.remove", name })) as { readonly kind: "removed" | "absent" } | Refusal, options),
  };

  const keystore: CustodyKeystore = {
    writer,
    seal: (scope, epoch, plaintext, options) =>
      run(async (): Promise<SealResult> => {
        if (!(plaintext instanceof Uint8Array)) return refusal("request_invalid", "captured content is sealed as bytes", ["plaintext"]);
        const keys = await writerKeys(scope, epoch, true);
        if (isRefusal(keys)) return keys;
        const sealed = sealContent(keys, scope, epoch, plaintext);
        return { kind: "sealed", ref: sealed.ref, ciphertext: sealed.ciphertext };
      }, options),
    open: (ref, ciphertext, options) =>
      run(async (): Promise<OpenResult> => {
        if (!isContentRef(ref) || !(ciphertext instanceof Uint8Array)) return refusal("content_ref_invalid", "a keyed content ref and its sealed bytes are opened");
        const keys = await writerKeys({ scope: ref.origin, erasureScope: ref.erasureScope }, ref.epoch, false);
        if (isRefusal(keys)) return keys;
        const opened = openContent(keys, ref, ciphertext);
        return opened.ok ? { kind: "opened", plaintext: opened.value } : opened.error;
      }, options),
    destroy: async (): Promise<DestroyResult> => refusal("destroy_not_supported", "destroy, the KEK ratchet and destruction proofs come with a later slice of the keystore"),
    scopeKeys: (request, options) => run(() => release(request, true), options),
    secrets,
    custody: (options) => run(async () => (await call({ op: "custody" })) as CustodyReport | Refusal, options),
    checkBackupSet: (set, options) => run(async () => (await call({ op: "backup.check", files: [...(set?.files ?? [])] })) as BackupExclusion | Refusal, options),
    async close() {
      if (closed) return;
      const keys = await held?.keys;
      held = undefined;
      if (keys && !isRefusal(keys)) await keys.close();
      closed = true;
      dropAll();
      transport.close();
    },
  };
  return Object.freeze(keystore);
}
