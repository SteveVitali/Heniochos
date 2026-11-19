/**
 * The canonical hashing core (REQ-DX-158; SD-025; ADR-025; U1 §3.5 and §5.5; R2 F14). Every part
 * that hashes calls these, so two implementations agree byte for byte:
 * - `canonicalize`: RFC 8785 (JCS) over I-JSON. Object members sorted by UTF-16 code units,
 *   ECMAScript number and string serialisation, no insignificant whitespace;
 * - `digest`: `sha256:` and the lower-case hex SHA-256 of the canonical UTF-8 bytes;
 * - `keyedDigest`: `hmac-sha256:` and the lower-case hex HMAC-SHA-256 of the same bytes under a key.
 * Each is pure, synchronous, deterministic and total. A value outside I-JSON, an integer past
 * 2^53 − 1 or a non-finite number among them, is refused with a typed `Refusal`, never rounded or
 * coerced. A large quantity is encoded as a string by its owner before hashing (T23).
 */
import { createHash, createHmac } from "node:crypto";
import { type Refusal, refusal } from "./errors.js";
import type { ContentDigest, Digest } from "./generated/types.js";
import { checkIJson } from "./json.js";
import { type Result, err, ok } from "./result.js";

/** The shortest key `keyedDigest` takes: the HMAC-SHA-256 block of entropy, 32 bytes. */
export const MIN_KEY_BYTES = 32;

function serialize(v: unknown): string {
  if (v === null || typeof v !== "object") {
    return JSON.stringify(v);
  } // string, finite number, boolean or null (checked)
  if (Array.isArray(v)) {
    return `[${v.map(serialize).join(",")}]`;
  }
  const o = v as Record<string, unknown>;
  // The default sort compares UTF-16 code units, as RFC 8785 §3.2.3 requires.
  return `{${Object.keys(o)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${serialize(o[k])}`)
    .join(",")}}`;
}

/** The RFC 8785 canonical JSON text of an I-JSON value, or the refusal of the first violation found. */
export function canonicalize(value: unknown): Result<string, Refusal> {
  try {
    const json = checkIJson(value);
    if (!json.ok) {
      const first = json.error[0] as (typeof json.error)[number];
      return err(refusal(first.code, first.message, first.path));
    }
    return ok(serialize(value));
  } catch (e) {
    if (e instanceof RangeError) {
      return err(refusal("too_deep", "the value nests too deeply to canonicalise"));
    }
    throw e;
  }
}

/** `sha256:<hex>` of the canonical form of `value`. */
export function digest(value: unknown): Result<Digest, Refusal> {
  const c = canonicalize(value);
  return c.ok
    ? ok(`sha256:${createHash("sha256").update(c.value, "utf8").digest("hex")}` as const)
    : c;
}

/** `hmac-sha256:<hex>` of the canonical form of `value` under `key`, at least `MIN_KEY_BYTES` long. */
export function keyedDigest(key: Uint8Array, value: unknown): Result<ContentDigest, Refusal> {
  if (!(key instanceof Uint8Array) || key.byteLength < MIN_KEY_BYTES) {
    return err(
      refusal("key_too_short", `a digest key is a Uint8Array of at least ${MIN_KEY_BYTES} bytes`),
    );
  }
  const c = canonicalize(value);
  return c.ok
    ? ok(`hmac-sha256:${createHmac("sha256", key).update(c.value, "utf8").digest("hex")}` as const)
    : c;
}
