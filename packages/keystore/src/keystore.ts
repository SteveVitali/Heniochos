/**
 * `createKeystore` (SD-122, SD-123; REQ-ARCH-930, REQ-SEC-430, -431, -434, -435, -437, REQ-PLAT-312, -513,
 * -517, -530; S4 §5.7): the `Keystore`
 * port of one content writer, in either placement. The port holds only its writer's current scope's
 * data and MAC keys, and seals and opens in this process, so plaintext never reaches custody and no
 * other key does reach this process. A writer takes one scope at a time; any other holder obtains a
 * scope's keys only on a recorded content-release decision naming it. Secrets go in as bytes read from
 * a terminal prompt or stdin and never come back out. Construction only checks the configuration; the
 * first call opens custody, and every expected failure afterwards is a typed `Refusal`. `destroyKeys`
 * destroys a scope epoch's key and ratchets the KEK, answering with its custody receipt; `destroy`, the
 * contracts port, answers with the all-holder and effective-key proof from the caller's evidence. MAC
 * mint and verify run in custody and fail closed; backups exclude the masters (ADR-189, ADR-190).
 */
import {
  type AmbientDeps,
  type CallOptions,
  type ContentRef,
  type Digest,
  type RecordRef,
  type Refusal,
  type Result,
  abortable,
  ambient,
  callSignal,
  err,
  ok,
  refusal,
  requireSeams,
} from "@heniochos/contracts";
import {
  type ContentRelease,
  type DestroyResult,
  type ErasureAppliedBody,
  type ErasureScopeRef,
  type KeyDestructionProof,
  type Keystore,
  type OpenResult,
  type ScopeFreeze,
  type SealResult,
  proofCoversFreeze,
} from "@heniochos/contracts/authority";
import {
  type KeystoreConfig,
  type MacPurpose,
  MAX_SECRET_BYTES,
  PART,
  admitConfig,
  isContentRef,
  isEpoch,
  isScopeRef,
} from "./config.js";
import type {
  BackupExclusion,
  CustodyReport,
  CustodyRequest,
  DestructionReceipt,
  RatchetEvidence,
} from "./custody.js";
import {
  KEY_BYTES,
  SEALED_FORMAT,
  bytesDigest,
  isSealed,
  openContent,
  scopeSubject,
  sealContent,
  zeroize,
} from "./hierarchy.js";
import {
  type CustodyChannel,
  type Transport,
  channelTransport,
  isRefusal,
  localTransport,
} from "./ipc.js";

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
  | {
      readonly scope: ErasureScopeRef;
      readonly epoch: number;
      readonly recipient: string;
      readonly release?: ContentRelease;
    };
export type ScopeKeysResult = { readonly kind: "released"; readonly keys: ScopeKeys } | Refusal;
/** The ledger and blob backup set to check: the paths it holds. */
export interface BackupSet {
  readonly files: readonly string[];
}
/** The keystore's secret store: values go in from a terminal prompt or stdin, as bytes, and no method returns one. */
export interface KeystoreSecrets {
  put(
    name: string,
    value: AsyncIterable<Uint8Array>,
    options?: CallOptions,
  ): Promise<{ readonly kind: "stored" } | Refusal>;
  has(
    name: string,
    options?: CallOptions,
  ): Promise<{ readonly kind: "present" | "absent" } | Refusal>;
  remove(
    name: string,
    options?: CallOptions,
  ): Promise<{ readonly kind: "removed" | "absent" } | Refusal>;
}
/** A MAC minted in custody: its purpose, subject and master generation, and the tag; the root or session key never leaves custody. */
export interface MacToken {
  readonly purpose: MacPurpose;
  readonly subject: string;
  readonly generation: number;
  readonly tag: Uint8Array;
}
/** Mint and verify in custody (REQ-SEC-435, REQ-PLAT-513): `verify` answers `verified` only when custody verified the tag; every other answer, an outage included, is a refusal. */
export interface KeystoreMac {
  mint(
    purpose: MacPurpose,
    subject: string,
    data: Uint8Array,
    options?: CallOptions,
  ): Promise<{ readonly kind: "minted"; readonly token: MacToken } | Refusal>;
  verify(
    token: MacToken,
    data: Uint8Array,
    options?: CallOptions,
  ): Promise<{ readonly kind: "verified" } | Refusal>;
  /** A new master generation for `purpose`, which revokes every root, key and token the old one derived. */
  rotate(
    purpose: MacPurpose,
    options?: CallOptions,
  ): Promise<
    | { readonly kind: "rotated"; readonly purpose: MacPurpose; readonly generation: number }
    | Refusal
  >;
}
/** The `no-escrow` backup (REQ-PLAT-312): an export of keys.db without the masters, and a restore that regenerates them. */
export interface KeystoreBackup {
  readonly profile: "no-escrow";
  export(
    dest: string,
    options?: CallOptions,
  ): Promise<
    { readonly kind: "exported"; readonly epoch: number; readonly masters: "excluded" } | Refusal
  >;
  restore(
    file: string,
    options?: CallOptions,
  ): Promise<
    { readonly kind: "restored"; readonly epoch: number; readonly generation: number } | Refusal
  >;
}
/** What the erase coordinator brings for the proof: each holder's stop and release records, the observed root exclusion, and a recorder that commits the receipt and returns its record. */
export interface DestructionEvidence {
  readonly holders: KeyDestructionProof["holders"];
  readonly rootExclusion: KeyDestructionProof["rootExclusion"];
  record(receipt: DestructionReceipt): Promise<RecordRef | Refusal>;
}
export interface DestroyOptions extends CallOptions {
  readonly evidence?: DestructionEvidence;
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
  /** Destroys the freeze's scope epoch (blocked while another holder holds its keys) and ratchets the KEK; idempotent, so a repeat returns the same receipt. */
  destroyKeys(freeze: ScopeFreeze, options?: CallOptions): Promise<DestructionReceipt | Refusal>;
  /** The scope epoch's receipt as it reads now (recovery after a crash). */
  receipt(freeze: ScopeFreeze, options?: CallOptions): Promise<DestructionReceipt | Refusal>;
  /** Ratchets the KEK once (a scheduled or manual ratchet; every destroy ratchets on its own). */
  ratchet(
    options?: CallOptions,
  ): Promise<({ readonly kind: "ratcheted" } & RatchetEvidence) | Refusal>;
  /** The contracts port: the proof once the destruction is applied and ratcheted, from `options.evidence`; without evidence it refuses and destroys nothing. */
  destroy(freeze: ScopeFreeze, options?: DestroyOptions): Promise<DestroyResult>;
  readonly mac: KeystoreMac;
  readonly backup: KeystoreBackup;
}
/** Durable evidence that content was encrypted before its first write: its opaque keyed ref and the ciphertext's digest, never the content's. */
export interface FirstWriteEvidence {
  readonly kind: "encrypted-from-first-write";
  readonly ref: ContentRef;
  readonly cipher: "aes-256-gcm";
  readonly format: typeof SEALED_FORMAT;
  readonly sealed: Digest;
}

/**
 * The `ledger.erasure.applied` body of one applied destruction (REQ-PLAT-530; S4 §5.8): the ledger
 * appends it; a blocked destruction applied nothing and has none. `complete` only when nothing is
 * residual, which custody alone never shows.
 */
export function erasureAppliedBody(
  receipt: DestructionReceipt,
  record: { readonly reason: string; readonly by: string },
): Result<ErasureAppliedBody, Refusal> {
  if (receipt.status === "blocked") {
    return err(
      refusal(
        "erasure_not_applied",
        "a blocked destruction applied nothing, so it has no ledger.erasure.applied record",
      ),
    );
  }
  const complete = receipt.residuals.length === 0 && receipt.ratchet !== undefined;
  const body = {
    scope: receipt.scope,
    epoch: receipt.epoch,
    reason: record.reason,
    by: record.by,
    counts: { keys: receipt.key === undefined ? 0 : 1 },
    state: complete ? "complete" : "applied",
    escrowPending: receipt.status === "escrow-pending",
    kekEpoch: receipt.ratchet?.to ?? receipt.kekEpoch ?? 0,
    completion: complete ? "complete" : receipt.status,
    receipt: receipt.digest,
    ...(receipt.ratchet ? { ratchet: receipt.ratchet } : {}),
    residuals: receipt.residuals,
  };
  return ok(Object.freeze(body) as ErasureAppliedBody);
}

/** The evidence record of one sealed result; anything but a sealed result is refused. */
export function firstWriteEvidence(result: SealResult): Result<FirstWriteEvidence, Refusal> {
  if (result.kind !== "sealed" || !isSealed(result.ciphertext)) {
    return err(
      refusal("evidence_without_seal", "first-write evidence is made from a sealed result only"),
    );
  }
  return ok(
    Object.freeze({
      kind: "encrypted-from-first-write",
      ref: result.ref,
      cipher: "aes-256-gcm",
      format: SEALED_FORMAT,
      sealed: bytesDigest(result.ciphertext),
    }),
  );
}

/**
 * The keystore port of one content writer (REQ-DX-131): `custody: 'in-process'` opens custody here on
 * the first call; `custody: 'sidecar'` reaches the custody child over `deps.channel`. Refuses at
 * construction with the code of the first rule the configuration breaks.
 */
export function createKeystore(config: KeystoreConfig, deps: KeystoreDeps = {}): CustodyKeystore {
  const c = admitConfig(config);
  if (c.custody === "sidecar") {
    requireSeams(PART, deps, ["channel"]);
  }
  const { ids } = ambient(deps);
  const writer = c.writer ?? ids.next();
  let held:
    | {
        readonly subject: string;
        readonly epoch: number;
        readonly keys: Promise<ScopeKeys | Refusal>;
      }
    | undefined;
  let closed = false;
  /** Every key pair released to this port and not yet closed, by scope epoch: zero-filled when custody goes, the port closes or its scope is destroyed. */
  const live = new Map<
    object,
    {
      readonly subject: string;
      readonly epoch: number;
      readonly dek: Uint8Array;
      readonly mac: Uint8Array;
      close(): Promise<void>;
    }
  >();
  const dropAll = () => {
    held = undefined;
    for (const k of live.values()) {
      zeroize(k.dek, k.mac);
    }
    live.clear();
  };
  const transport: Transport =
    c.custody === "sidecar"
      ? channelTransport(
          deps.channel as CustodyChannel,
          c,
          c.callTimeoutMs ?? 15_000,
          () => ids.next(),
          dropAll,
        )
      : localTransport(c, deps);
  const call = (request: CustodyRequest): Promise<unknown> =>
    closed
      ? Promise.resolve(refusal("keystore_closed", "the keystore is closed"))
      : transport.call(request);
  const run = <T>(work: () => Promise<T>, options?: CallOptions): Promise<T> =>
    abortable(work(), callSignal(options));

  async function release(request: ScopeKeyRequest, create: boolean): Promise<ScopeKeysResult> {
    const { scope, epoch } = request;
    if (!isScopeRef(scope) || !isEpoch(epoch)) {
      return refusal("request_invalid", "a key request names one erasure scope and its epoch");
    }
    const who =
      "recipient" in request
        ? { recipient: request.recipient, release: request.release }
        : { writer, create };
    const r = (await call({ op: "keys", class: "scope-key", scope, epoch, ...who })) as {
      kind?: unknown;
      lease?: unknown;
      dek?: unknown;
      mac?: unknown;
    };
    if (isRefusal(r)) {
      return r;
    }
    const { dek, mac, lease } = r;
    if (
      r.kind !== "released" ||
      !(dek instanceof Uint8Array) ||
      !(mac instanceof Uint8Array) ||
      dek.byteLength !== KEY_BYTES ||
      mac.byteLength !== KEY_BYTES
    ) {
      return refusal("custody_protocol", "custody answered a key request with no key pair");
    }
    let done = false;
    const entry = {};
    const close = async () => {
      if (done) {
        return;
      }
      done = true;
      zeroize(dek, mac);
      live.delete(entry);
      await transport.call({ op: "return", lease });
    };
    live.set(entry, { subject: scopeSubject(scope), epoch, dek, mac, close });
    return {
      kind: "released",
      keys: Object.freeze({
        scope: { scope: scope.scope, erasureScope: scope.erasureScope },
        epoch,
        dek,
        mac,
        close,
      }),
    };
  }
  /** The writer's keys for `scope` at `epoch`: the held pair, or one new lease when it holds none; another scope is refused. */
  async function writerKeys(
    scope: ErasureScopeRef,
    epoch: number,
    create: boolean,
  ): Promise<ScopeKeys | Refusal> {
    if (!isScopeRef(scope) || !isEpoch(epoch)) {
      return refusal("request_invalid", "a seal names one erasure scope and its epoch");
    }
    const subject = scopeSubject(scope);
    if (held) {
      return held.subject === subject && held.epoch === epoch
        ? held.keys
        : refusal(
            "scope_not_current",
            "this content writer holds the keys of its one current scope",
            ["scope"],
          );
    }
    const mine = {
      subject,
      epoch,
      keys: release({ scope, epoch }, create).then((r) => (isRefusal(r) ? r : r.keys)),
    };
    held = mine;
    const keys = await mine.keys;
    if (isRefusal(keys) && held === mine) {
      held = undefined;
    }
    return keys;
  }

  const secrets: KeystoreSecrets = {
    put: (name, value, options) =>
      run(async () => {
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
          for await (const chunk of value) {
            if (!(chunk instanceof Uint8Array)) {
              return refusal(
                "secret_value_invalid",
                "a secret arrives as bytes from a terminal prompt or stdin",
                ["value"],
              );
            }
            chunks.push(chunk);
            if ((size += chunk.byteLength) > MAX_SECRET_BYTES) {
              return refusal(
                "secret_value_invalid",
                `a secret value is 1 to ${MAX_SECRET_BYTES} bytes`,
                ["value"],
              );
            }
          }
          const bytes = Buffer.concat(chunks);
          try {
            return (await call({ op: "secret.put", name, value: bytes })) as
              { readonly kind: "stored" } | Refusal;
          } finally {
            zeroize(bytes);
          }
        } finally {
          zeroize(...chunks);
        }
      }, options),
    has: (name, options) =>
      run(
        async () =>
          (await call({ op: "secret.has", name })) as
            { readonly kind: "present" | "absent" } | Refusal,
        options,
      ),
    remove: (name, options) =>
      run(
        async () =>
          (await call({ op: "secret.remove", name })) as
            { readonly kind: "removed" | "absent" } | Refusal,
        options,
      ),
  };

  const keystore: CustodyKeystore = {
    writer,
    seal: (scope, epoch, plaintext, options) =>
      run(async (): Promise<SealResult> => {
        if (!(plaintext instanceof Uint8Array)) {
          return refusal("request_invalid", "captured content is sealed as bytes", ["plaintext"]);
        }
        const keys = await writerKeys(scope, epoch, true);
        if (isRefusal(keys)) {
          return keys;
        }
        const sealed = sealContent(keys, scope, epoch, plaintext);
        return { kind: "sealed", ref: sealed.ref, ciphertext: sealed.ciphertext };
      }, options),
    open: (ref, ciphertext, options) =>
      run(async (): Promise<OpenResult> => {
        if (!isContentRef(ref) || !(ciphertext instanceof Uint8Array)) {
          return refusal(
            "content_ref_invalid",
            "a keyed content ref and its sealed bytes are opened",
          );
        }
        const keys = await writerKeys(
          { scope: ref.origin, erasureScope: ref.erasureScope },
          ref.epoch,
          false,
        );
        if (isRefusal(keys)) {
          return keys;
        }
        const opened = openContent(keys, ref, ciphertext);
        return opened.ok ? { kind: "opened", plaintext: opened.value } : opened.error;
      }, options),
    destroyKeys: (freeze, options) =>
      run(async () => {
        if (
          !isScopeRef({ scope: freeze?.scope, erasureScope: freeze?.erasureScope }) ||
          !isEpoch(freeze?.epoch)
        ) {
          return refusal("request_invalid", "a destroy names a scope freeze", ["freeze"]);
        }
        // This port's own copies of the scope's keys go first: zero-filled, and their leases returned.
        const subject = scopeSubject({
          scope: freeze.scope,
          erasureScope: freeze.erasureScope,
        } as ErasureScopeRef);
        const mine = held?.subject === subject && held.epoch === freeze.epoch ? held : undefined;
        if (mine) {
          held = undefined;
          await mine.keys;
        }
        for (const k of [...live.values()]) {
          if (k.subject === subject && k.epoch === freeze.epoch) {
            await k.close();
          }
        }
        return (await call({ op: "destroy", freeze })) as DestructionReceipt | Refusal;
      }, options),
    receipt: (freeze, options) =>
      run(
        async () => (await call({ op: "receipt", freeze })) as DestructionReceipt | Refusal,
        options,
      ),
    ratchet: (options) =>
      run(
        async () =>
          (await call({ op: "ratchet" })) as
            ({ readonly kind: "ratcheted" } & RatchetEvidence) | Refusal,
        options,
      ),
    destroy: (freeze, options) =>
      run(async (): Promise<DestroyResult> => {
        const ev = options?.evidence;
        if (!ev) {
          return refusal(
            "destruction_evidence_required",
            "destroy answers with the all-holder and effective-key proof, so it needs each holder's stop and release records, the observed root exclusion and a recorder; destroyKeys destroys without them",
          );
        }
        if (ev.rootExclusion?.observed !== true) {
          return refusal(
            "root_exclusion_unobserved",
            "the proof needs the observed backup exclusion of the custody roots",
            ["evidence", "rootExclusion"],
          );
        }
        const frame = {
          freeze: freeze.freeze,
          scope: freeze.scope,
          erasureScope: freeze.erasureScope,
          epoch: freeze.epoch,
          holders: ev.holders,
          rootExclusion: ev.rootExclusion,
        };
        if (
          !proofCoversFreeze(freeze, {
            ...frame,
            effectiveKeys: [],
          } as unknown as KeyDestructionProof)
        ) {
          return refusal(
            "destruction_holders_unproven",
            "the evidence proves a stop and a release for every holder the freeze inventoried",
            ["evidence", "holders"],
          );
        }
        const r = await keystore.destroyKeys(freeze, options);
        if (isRefusal(r)) {
          return r;
        }
        if (r.status === "blocked") {
          return refusal("scope_in_use", "a holder still holds the scope's keys", [
            "freeze",
            "holders",
          ]);
        }
        if (!r.ratchet) {
          return refusal(
            "ratchet_pending",
            "the KEK ratchet has not completed, so a pre-erasure copy can still be unwrapped",
          );
        }
        const recorded = await ev.record(r);
        if (isRefusal(recorded)) {
          return recorded;
        }
        const effectiveKeys = [
          ...(r.key === undefined ? [] : [{ key: r.key, path: "scope-key", destroyed: recorded }]),
          { key: `kek-${r.ratchet.from}`, path: "wrapping-key", destroyed: recorded },
        ];
        return {
          kind: "destroyed",
          proof: Object.freeze({ ...frame, effectiveKeys }) as unknown as KeyDestructionProof,
        };
      }, options),
    mac: {
      mint: (purpose, subject, data, options) =>
        run(async () => {
          const r = (await call({ op: "mac.mint", purpose, subject, data })) as {
            kind?: unknown;
            generation?: unknown;
            tag?: unknown;
          };
          if (isRefusal(r)) {
            return r;
          }
          if (r.kind !== "minted" || !isEpoch(r.generation) || !(r.tag instanceof Uint8Array)) {
            return refusal("custody_protocol", "custody answered a mint with no tag");
          }
          return {
            kind: "minted",
            token: Object.freeze({ purpose, subject, generation: r.generation, tag: r.tag }),
          };
        }, options),
      verify: (token, data, options) =>
        run(async () => {
          const r = await call({
            op: "mac.verify",
            purpose: token?.purpose,
            subject: token?.subject,
            generation: token?.generation,
            tag: token?.tag,
            data,
          });
          if (isRefusal(r)) {
            return r;
          }
          return (r as { kind?: unknown }).kind === "verified"
            ? { kind: "verified" }
            : refusal(
                "custody_protocol",
                "custody answered a verification with no verdict, so it fails closed",
              );
        }, options),
      rotate: (purpose, options) =>
        run(
          async () =>
            (await call({ op: "master.rotate", purpose })) as
              | {
                  readonly kind: "rotated";
                  readonly purpose: MacPurpose;
                  readonly generation: number;
                }
              | Refusal,
          options,
        ),
    },
    backup: {
      profile: "no-escrow",
      export: (dest, options) =>
        run(
          async () =>
            (await call({ op: "backup.export", dest })) as
              | { readonly kind: "exported"; readonly epoch: number; readonly masters: "excluded" }
              | Refusal,
          options,
        ),
      restore: (file, options) =>
        run(async () => {
          const r = (await call({ op: "backup.restore", file })) as
            | { readonly kind: "restored"; readonly epoch: number; readonly generation: number }
            | Refusal;
          // Every lease custody gave out ended with the restore.
          if (!isRefusal(r)) {
            dropAll();
          }
          return r;
        }, options),
    },
    scopeKeys: (request, options) => run(() => release(request, true), options),
    secrets,
    custody: (options) =>
      run(async () => (await call({ op: "custody" })) as CustodyReport | Refusal, options),
    checkBackupSet: (set, options) =>
      run(
        async () =>
          (await call({ op: "backup.check", files: [...(set?.files ?? [])] })) as
            BackupExclusion | Refusal,
        options,
      ),
    async close() {
      if (closed) {
        return;
      }
      const keys = await held?.keys;
      held = undefined;
      if (keys && !isRefusal(keys)) {
        await keys.close();
      }
      closed = true;
      dropAll();
      transport.close();
    },
  };
  return Object.freeze(keystore);
}
