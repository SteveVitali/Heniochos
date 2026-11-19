/**
 * The key hierarchy (SD-122; REQ-SEC-429; S4 §5.2): a 256-bit KEK per epoch, held by the custody
 * provider; scope keys and secrets wrapped under it; a data key and a MAC key derived from one scope
 * key by HKDF-SHA-256. Every wrap and every seal is AES-256-GCM with a random 96-bit nonce and
 * associated data that binds the bytes to their place: a wrapped key to its row id, class, subject and
 * KEK epoch, and sealed content to its `ContentRef`. Bytes moved to another row, scope or epoch fail
 * authentication. Pure over `node:crypto`; nothing here logs or serializes a key.
 */
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import {
  type ContentRef,
  type Digest,
  type Refusal,
  type Result,
  canonicalize,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";

/** Every key of the hierarchy is 256 bits. */
export const KEY_BYTES = 32;
const NONCE_BYTES = 12;
const TAG_BYTES = 16;
/** The sealed-content format: a version byte, the nonce, the ciphertext and the GCM tag. */
export const SEALED_FORMAT = "heniochos/keystore/sealed@1";
const SEALED_VERSION = 1;
const DOMAIN = {
  wrap: "heniochos/keystore/wrap@1",
  content: "heniochos/keystore/content@1",
  salt: "heniochos/keystore/scope-key@1",
  data: "heniochos/keystore/data-key@1",
  mac: "heniochos/keystore/mac-key@1",
} as const;

const utf8 = (s: string): Buffer => Buffer.from(s, "utf8");
const jcs = (v: unknown): Buffer => {
  const c = canonicalize(v);
  if (!c.ok) {
    throw new TypeError("associated data is not canonical JSON");
  }
  return utf8(c.value);
};
/** Zero-fills each buffer in place. */
export const zeroize = (...buffers: readonly Uint8Array[]): void => {
  for (const b of buffers) {
    b.fill(0);
  }
};
/** RFC 5869 HKDF over SHA-256. */
export const hkdf = (ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number): Buffer =>
  Buffer.from(hkdfSync("sha256", ikm, salt, info, length));
/** A fresh 256-bit key. */
export const newKey = (): Buffer => randomBytes(KEY_BYTES);

/** Where a wrapped key lives: its row, class and subject, and the KEK epoch it is wrapped under. */
export interface WrapPlace {
  readonly id: string;
  readonly class: string;
  readonly subject: string;
  readonly epoch: number;
}

function gcm(key: Uint8Array, aad: Uint8Array, plaintext: Uint8Array): Buffer {
  const nonce = randomBytes(NONCE_BYTES);
  const c = createCipheriv("aes-256-gcm", key, nonce, { authTagLength: TAG_BYTES }).setAAD(aad);
  return Buffer.concat([nonce, c.update(plaintext), c.final(), c.getAuthTag()]);
}
function ungcm(key: Uint8Array, aad: Uint8Array, sealed: Uint8Array): Buffer | null {
  if (sealed.byteLength < NONCE_BYTES + TAG_BYTES) {
    return null;
  }
  const b = Buffer.from(sealed.buffer, sealed.byteOffset, sealed.byteLength);
  try {
    const d = createDecipheriv("aes-256-gcm", key, b.subarray(0, NONCE_BYTES), {
      authTagLength: TAG_BYTES,
    }).setAAD(aad);
    d.setAuthTag(b.subarray(b.byteLength - TAG_BYTES));
    return Buffer.concat([d.update(b.subarray(NONCE_BYTES, b.byteLength - TAG_BYTES)), d.final()]);
  } catch {
    return null;
  }
}

/** `key` wrapped under the KEK, bound to its place. */
export const wrapKey = (kek: Uint8Array, place: WrapPlace, key: Uint8Array): Buffer =>
  gcm(kek, jcs({ domain: DOMAIN.wrap, ...place }), key);
/** The key wrapped at `place`, or null when the KEK, the place or the bytes differ from the wrap's. */
export const unwrapKey = (kek: Uint8Array, place: WrapPlace, wrapped: Uint8Array): Buffer | null =>
  ungcm(kek, jcs({ domain: DOMAIN.wrap, ...place }), wrapped);

/** The subject string of one scope key: its store scope and erasure scope, as canonical JSON. */
export const scopeSubject = (scope: ErasureScopeRef): string =>
  jcs({ scope: scope.scope, erasureScope: scope.erasureScope }).toString("utf8");

/** The data key (AES-256-GCM) and MAC key (HMAC-SHA-256) of one scope key: distinct, and the same on every derivation. */
export function deriveScopeKeys(
  scopeKey: Uint8Array,
  subject: string,
  epoch: number,
): { readonly dek: Buffer; readonly mac: Buffer } {
  const salt = utf8(DOMAIN.salt);
  const info = (purpose: string) => utf8(`${purpose}\u0000${subject}\u0000${epoch}`);
  return {
    dek: hkdf(scopeKey, salt, info(DOMAIN.data), KEY_BYTES),
    mac: hkdf(scopeKey, salt, info(DOMAIN.mac), KEY_BYTES),
  };
}

/**
 * The MAC key a master derives (S4 §5.5): for `grant-token`, a run's `grant-token@1` root, salted by the
 * run id with the master's generation in `info`; for `server-session`, the key of one session generation.
 * Only custody calls it, and its caller zero-fills the key.
 */
export function macKey(
  master: Uint8Array,
  purpose: "grant-token" | "server-session",
  subject: string,
  generation: number,
): Buffer {
  return purpose === "grant-token"
    ? hkdf(master, utf8(subject), utf8(`heniochos/grant-token@1/root/${generation}`), KEY_BYTES)
    : hkdf(master, new Uint8Array(0), utf8(`heniochos/server-session/${subject}`), KEY_BYTES);
}
/** HMAC-SHA-256 of `data` under the derived key, which is zero-filled before this returns. */
export function macTag(
  master: Uint8Array,
  purpose: "grant-token" | "server-session",
  subject: string,
  generation: number,
  data: Uint8Array,
): Buffer {
  const key = macKey(master, purpose, subject, generation);
  try {
    return createHmac("sha256", key).update(data).digest();
  } finally {
    zeroize(key);
  }
}

/** The keyed content digest of `plaintext` under a scope's MAC key (REQ-RUN-208): never an unkeyed hash. */
export const contentDigest = (mac: Uint8Array, plaintext: Uint8Array): ContentRef["digest"] =>
  `hmac-sha256:${createHmac("sha256", mac).update(plaintext).digest("hex")}`;
/** `sha256:` over raw bytes (REQ-RUN-208). */
export const bytesDigest = (bytes: Uint8Array): Digest =>
  `sha256:${createHash("sha256").update(bytes).digest("hex")}`;

/** Seals `plaintext` under a scope's data key; the ref, digest and length included, is the associated data. */
export function sealContent(
  keys: { readonly dek: Uint8Array; readonly mac: Uint8Array },
  scope: ErasureScopeRef,
  epoch: number,
  plaintext: Uint8Array,
): { readonly ref: ContentRef; readonly ciphertext: Uint8Array } {
  const ref = {
    origin: scope.scope,
    erasureScope: scope.erasureScope,
    epoch,
    digest: contentDigest(keys.mac, plaintext),
    digestDomain: "keyed-content@1",
    byteLength: plaintext.byteLength,
  } as ContentRef;
  return {
    ref,
    ciphertext: Buffer.concat([
      Buffer.of(SEALED_VERSION),
      gcm(keys.dek, jcs({ domain: DOMAIN.content, ref }), plaintext),
    ]),
  };
}

/** The plaintext sealed under `ref`, or a refusal when the bytes, the key or the ref differ from the seal's. */
export function openContent(
  keys: { readonly dek: Uint8Array; readonly mac: Uint8Array },
  ref: ContentRef,
  ciphertext: Uint8Array,
): Result<Uint8Array, Refusal> {
  if (ciphertext[0] !== SEALED_VERSION) {
    return err(refusal("content_format_unknown", `the bytes are not ${SEALED_FORMAT}`));
  }
  const plaintext = ungcm(keys.dek, jcs({ domain: DOMAIN.content, ref }), ciphertext.subarray(1));
  if (!plaintext) {
    return err(
      refusal(
        "content_open_failed",
        "the ciphertext does not authenticate under this scope's data key and ref",
      ),
    );
  }
  const expected = utf8(contentDigest(keys.mac, plaintext));
  if (
    plaintext.byteLength !== ref.byteLength ||
    expected.byteLength !== ref.digest.length ||
    !timingSafeEqual(expected, utf8(ref.digest))
  ) {
    zeroize(plaintext);
    return err(
      refusal(
        "content_digest_mismatch",
        "the plaintext's keyed digest or length differs from its ref",
      ),
    );
  }
  return ok(plaintext);
}

/** Whether `bytes` is in the sealed format, by its version byte and its least length. */
export const isSealed = (bytes: Uint8Array): boolean =>
  bytes.byteLength >= 1 + NONCE_BYTES + TAG_BYTES && bytes[0] === SEALED_VERSION;
