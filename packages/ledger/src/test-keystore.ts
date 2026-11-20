/**
 * A test-only `Keystore` port (ADR-145): what the store conformance suite's content cases, the
 * ledger kit and the ledger's own tests seal through. `ledger`'s graph row admits no edge to the
 * `keystore` part, so the content store meets the port, never T32's custody, and a composed run (T94)
 * injects T32's port. Each scope and epoch gets an AES-256-GCM data key and an HMAC-SHA-256 MAC key,
 * generated at first use from the platform's random source as non-extractable WebCrypto keys and held
 * in memory only: nothing is persisted or printable. Seals follow T32's sealed format (a version
 * byte, a random 96-bit nonce, the ciphertext and tag) with the ref as associated data. `destroy`
 * follows T50's evidence flow: it forgets the scope epoch's keys and answers only after the erase
 * coordinator's recorder has committed the receipt (the suite's erasure case). Never for production use.
 */
import { type ContentRef, canonicalize, refusal } from "@heniochos/contracts";
import type {
  ErasureScopeRef,
  Keystore,
  OpenResult,
  SealResult,
} from "@heniochos/contracts/authority";

/** The test port: `available` false makes every call refuse `keystore_unavailable`; `seals` counts the seals made. */
export interface TestKeystore extends Keystore {
  available: boolean;
  readonly seals: number;
}

type Key = Parameters<typeof crypto.subtle.sign>[1];
const enc = (v: unknown) => new TextEncoder().encode((canonicalize(v) as { value: string }).value);
const hex = (b: ArrayBuffer) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");

/** A fresh test-only port with no keys yet. */
export function testKeystore(): TestKeystore {
  const keys = new Map<string, Promise<{ readonly dek: Key; readonly mac: Key }>>();
  const subject = (scope: ErasureScopeRef, epoch: number) =>
    (
      canonicalize({ scope: scope.scope, erasureScope: scope.erasureScope, epoch }) as {
        value: string;
      }
    ).value;
  const keysOf = (scope: ErasureScopeRef, epoch: number, create: boolean) => {
    const k = subject(scope, epoch);
    if (!keys.has(k) && create) {
      keys.set(
        k,
        Promise.all([
          crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
            "encrypt",
            "decrypt",
          ]),
          crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256", length: 256 }, false, [
            "sign",
          ]),
        ]).then(([dek, mac]) => ({ dek, mac })),
      );
    }
    return keys.get(k);
  };
  const off = () => refusal("keystore_unavailable", "the test keystore is unavailable");
  const port: TestKeystore = {
    available: true,
    seals: 0,
    async seal(scope, epoch, plaintext): Promise<SealResult> {
      if (!port.available) {
        return off();
      }
      const k = await (keysOf(scope, epoch, true) as Promise<{ dek: Key; mac: Key }>);
      const ref = {
        origin: scope.scope,
        erasureScope: scope.erasureScope,
        epoch,
        digest: `hmac-sha256:${hex(await crypto.subtle.sign("HMAC", k.mac, plaintext))}`,
        digestDomain: "keyed-content@1",
        byteLength: plaintext.byteLength,
      } as ContentRef;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const sealed = new Uint8Array(
        await crypto.subtle.encrypt(
          {
            name: "AES-GCM",
            iv,
            additionalData: enc({ domain: "heniochos/keystore/content@1", ref }),
          },
          k.dek,
          plaintext,
        ),
      );
      (port as { seals: number }).seals += 1;
      return { kind: "sealed", ref, ciphertext: Uint8Array.from([1, ...iv, ...sealed]) };
    },
    async open(ref, ciphertext): Promise<OpenResult> {
      if (!port.available) {
        return off();
      }
      const k = await keysOf(
        { scope: ref.origin, erasureScope: ref.erasureScope } as ErasureScopeRef,
        ref.epoch,
        false,
      );
      if (ciphertext[0] !== 1 || !k) {
        return refusal(
          "content_open_failed",
          "the ciphertext does not authenticate under this scope's data key and ref",
        );
      }
      try {
        const plaintext = new Uint8Array(
          await crypto.subtle.decrypt(
            {
              name: "AES-GCM",
              iv: ciphertext.subarray(1, 13),
              additionalData: enc({ domain: "heniochos/keystore/content@1", ref }),
            },
            k.dek,
            ciphertext.subarray(13),
          ),
        );
        const mac = `hmac-sha256:${hex(await crypto.subtle.sign("HMAC", k.mac, plaintext))}`;
        return mac === ref.digest && plaintext.byteLength === ref.byteLength
          ? { kind: "opened", plaintext }
          : refusal(
              "content_digest_mismatch",
              "the plaintext's keyed digest or length differs from its ref",
            );
      } catch {
        return refusal(
          "content_open_failed",
          "the ciphertext does not authenticate under this scope's data key and ref",
        );
      }
    },
    // T50's evidence flow: the keys go, the erase coordinator's recorder commits the receipt, and only then is the proof returned.
    async destroy(freeze, options) {
      const evidence = (
        options as
          { evidence?: { record(receipt: unknown): Promise<{ kind?: string }> } } | undefined
      )?.evidence;
      if (!evidence) {
        return refusal("destruction_evidence_required", "a destroy answers only with its proof");
      }
      const scope = { scope: freeze.scope, erasureScope: freeze.erasureScope } as ErasureScopeRef;
      keys.delete(subject(scope, freeze.epoch));
      const recorded = await evidence.record({ scope, epoch: freeze.epoch });
      return recorded.kind === "refused"
        ? (recorded as Awaited<ReturnType<Keystore["destroy"]>>)
        : ({ kind: "destroyed", proof: { freeze: freeze.freeze } } as unknown as Awaited<
            ReturnType<Keystore["destroy"]>
          >);
    },
    close: async () => undefined,
  };
  return port;
}
