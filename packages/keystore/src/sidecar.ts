/**
 * The secret reads of the custody and broker child (SD-182; ADR-297; S4 §3.1, §3.3, §5.6): the broker
 * module reads a bound secret inside that process and returns no value over its IPC channel. Two
 * holders answer it, each in the shape of the broker's injected secret source, over `contracts` types:
 * - `custodySecretSource` reads a secret `secrets.put` stored, from the custody module this process
 *   serves. It is no custody request, so no frame can ask for it; before the keystore client's first
 *   frame opens custody it refuses `custody_locked`.
 * - `holdImportedSecrets` holds the values a composition imports from its environment at broker start
 *   (custody `env-import`, a lower-assurance development source, S4 §3.3), in this process only, and
 *   zero-fills them when the channel goes.
 * Each read hands back a fresh copy, which its caller owns and zero-fills.
 */
import { type Refusal, RefusedError, refusal } from "@heniochos/contracts";
import { SECRET_NAME_PATTERN, type SecretRef } from "@heniochos/contracts/compute";
import { MAX_SECRET_BYTES, PART } from "./config.js";
import { zeroize } from "./hierarchy.js";
import { type CustodyChannel, type CustodyServer, servedCustody } from "./ipc.js";

/** One read of a bound secret: a fresh copy of its value and the custody it came from, or why not. */
export type SecretRead<C extends string> =
  { readonly value: Uint8Array; readonly custody: C } | Refusal;
/** Custody's read of stored secrets, for the broker module in the process that serves custody. */
export interface CustodySecretSource {
  resolve(secret: SecretRef): Promise<SecretRead<"keystore">>;
}
/** The env-import values held in this process: taken in once, read as copies, never sent back. */
export interface ImportedSecrets {
  /** Holds `value` under `name`, replacing (and zero-filling) an earlier one; the caller's bytes are zero-filled. */
  put(name: string, value: Uint8Array): { readonly kind: "stored" } | Refusal;
  has(name: string): boolean;
  resolve(secret: SecretRef): Promise<SecretRead<"env-import">>;
}

const NAME = new RegExp(SECRET_NAME_PATTERN, "u");
const isRefusal = (v: unknown): v is Refusal => (v as Refusal | null)?.kind === "refused";
const unavailable = () => refusal("secret_unavailable", "no secret of this name is held");

/**
 * Custody's in-process read for the custody module `server`, which this process serves. Refuses at
 * construction, `config_invalid`, a server this process does not serve: the read never crosses a frame.
 */
export function custodySecretSource(server: CustodyServer): CustodySecretSource {
  if (servedCustody(server) === undefined) {
    throw new RefusedError(
      PART,
      refusal("config_invalid", "custody's read answers only where this process serves custody", [
        "server",
      ]),
    );
  }
  return Object.freeze({
    resolve: async (secret: SecretRef) => {
      const custody = servedCustody(server);
      if (!custody) {
        return refusal(
          "custody_locked",
          "custody is not open yet: the keystore client's first frame opens it",
        );
      }
      const read = custody.read(secret?.name);
      if (isRefusal(read)) {
        return read;
      }
      const value = new Uint8Array(read);
      zeroize(read);
      return { value, custody: "keystore" as const };
    },
  });
}

/** The env-import holder on `channel`, the child's own IPC endpoint: what it holds is zero-filled once the channel goes. */
export function holdImportedSecrets(channel: CustodyChannel): ImportedSecrets {
  const held = new Map<string, Uint8Array>();
  let gone = false;
  const clear = () => {
    gone = true;
    for (const value of held.values()) {
      zeroize(value);
    }
    held.clear();
    channel.off("disconnect", clear);
  };
  channel.on("disconnect", clear);
  return Object.freeze({
    put(name: string, value: Uint8Array) {
      if (gone) {
        return refusal("custody_unavailable", "the channel is gone, so nothing more is held");
      }
      if (typeof name !== "string" || !NAME.test(name)) {
        return refusal(
          "secret_name_invalid",
          "an imported secret takes a secret's reference name",
          ["name"],
        );
      }
      const isValue =
        value instanceof Uint8Array && value.byteLength > 0 && value.byteLength <= MAX_SECRET_BYTES;
      if (!isValue) {
        return refusal("secret_value_invalid", `a secret value is 1 to ${MAX_SECRET_BYTES} bytes`, [
          "value",
        ]);
      }
      const earlier = held.get(name);
      if (earlier) {
        zeroize(earlier);
      }
      held.set(name, new Uint8Array(value));
      zeroize(value);
      return { kind: "stored" as const };
    },
    has: (name: string) => held.has(name),
    resolve: async (secret: SecretRef) => {
      const value = held.get(secret?.name);
      return value
        ? { value: new Uint8Array(value), custody: "env-import" as const }
        : unavailable();
    },
  });
}
