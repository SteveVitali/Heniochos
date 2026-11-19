/**
 * The idempotency key's input and exclusion rule (REQ-RUN-320, REQ-RUN-321; SD-067; ADR-127; R3
 * §4.4) over T9's pure `idempotencyKey` (SD-032): no second derivation. The input is exactly
 * `{ runId, effect }`, so the key is the same across every attempt, writer, takeover and recovery of
 * one effect; a provider call id, an attempt number, a fence or any other member is refused by name.
 */
import {
  type ContentDigest,
  type Digest,
  type Refusal,
  type Result,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import { type EffectDelivery, idempotencyKey } from "@heniochos/contracts/run";

/** The only members a key input holds. */
export const KEY_INPUT_MEMBERS = ["runId", "effect"] as const;
/** What a key is derived from: one effect of one run. */
export interface KeyInput {
  readonly runId: string;
  readonly effect: number;
}
const ARGS_DIGEST = /^hmac-sha256:[0-9a-f]{64}$/u;

/**
 * The default idempotency key, `sha256(JCS({ runId, effect }))`, through T9's `idempotencyKey`. Every
 * member besides `runId` and `effect` is refused `key_input_excluded` with its path, so a call id,
 * attempt or fence can never enter a key.
 */
export function effectKey(input: KeyInput): Result<Digest, Refusal> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return err(refusal("key_input_invalid", "a key input is an object { runId, effect }", []));
  }
  const extra = Reflect.ownKeys(input).find(
    (k) => typeof k !== "string" || !(KEY_INPUT_MEMBERS as readonly string[]).includes(k),
  );
  if (extra !== undefined) {
    return err(
      refusal(
        "key_input_excluded",
        "a key is derived from the run id and the effect ordinal only; call ids, attempts and fences never enter it",
        [String(extra)],
      ),
    );
  }
  return idempotencyKey(input.runId, input.effect);
}

/** A key bound to the intent's argument digest: what an intent records and every dispatch is checked against. */
export type KeyBinding = Pick<EffectDelivery, "key" | "argsDigest">;

/** The key of `input`, bound to `argsDigest` (a keyed content digest, `hmac-sha256:`). */
export function bindKey(input: KeyInput, argsDigest: ContentDigest): Result<KeyBinding, Refusal> {
  if (typeof argsDigest !== "string" || !ARGS_DIGEST.test(argsDigest)) {
    return err(
      refusal(
        "args_digest_invalid",
        "an argument digest is a keyed content digest, hmac-sha256:<64 hex>",
        ["argsDigest"],
      ),
    );
  }
  const key = effectKey(input);
  return key.ok ? ok(Object.freeze({ key: key.value, argsDigest })) : key;
}

/**
 * A dispatch's check against the recorded binding: the key re-derived from the presented effect must
 * be the recorded key, and the presented arguments must have the recorded digest. A key reused with
 * other arguments is refused `key_args_mismatch` (R3 §4.4: reusing a key with different parameters
 * is an error).
 */
export function checkKeyBinding(
  recorded: KeyBinding,
  presented: KeyInput & { readonly argsDigest: ContentDigest },
): Result<KeyBinding, Refusal> {
  const now = bindKey({ runId: presented.runId, effect: presented.effect }, presented.argsDigest);
  if (!now.ok) {
    return now;
  }
  if (now.value.key !== recorded.key) {
    return err(
      refusal("key_mismatch", "the presented effect derives another key than the recorded one", [
        "key",
      ]),
    );
  }
  if (now.value.argsDigest !== recorded.argsDigest) {
    return err(
      refusal(
        "key_args_mismatch",
        "the key is bound to the intent's argument digest, and the presented arguments differ",
        ["argsDigest"],
      ),
    );
  }
  return ok(recorded);
}
