// T32 AC4, the hierarchy's unit tests (REQ-SEC-429): HKDF against RFC 5869's published vectors; a
// wrapped key unwraps only under its epoch's KEK and its place (row id, class, subject, KEK epoch);
// the data and MAC keys of one scope key differ and derive the same every time; sealed content opens
// only under its scope's keys and its own ref. Every key here is generated at run time.
import { describe, expect, it } from "vitest";
import {
  deriveScopeKeys,
  hkdf,
  newKey,
  openContent,
  scopeSubject,
  sealContent,
  unwrapKey,
  wrapKey,
} from "../src/hierarchy.js";
import { scopeOf, text } from "./support.js";

const bytes = (from: number, count: number) =>
  Uint8Array.from({ length: count }, (_, i) => from + i);
const eq = (a: Uint8Array | null, b: Uint8Array) =>
  a !== null && Buffer.from(a).equals(Buffer.from(b));

describe("HKDF-SHA-256 (RFC 5869)", () => {
  // Published test vectors, RFC 5869 Appendix A.1 (basic) and A.3 (zero-length salt and info). Not keys.
  it("derives the A.1 and A.3 output keying material", () => {
    const ikm = new Uint8Array(22).fill(0x0b);
    expect(hkdf(ikm, bytes(0x00, 13), bytes(0xf0, 10), 42).toString("hex")).toBe(
      "3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865",
    );
    expect(hkdf(ikm, new Uint8Array(0), new Uint8Array(0), 42).toString("hex")).toBe(
      "8da4e775a563c18f715f802a063c5a31b8a11f5c5ee1879ec3454e5f3c738d2d9d201395faa4b61a96c8",
    );
  });
});

describe("wrapped keys (AC4)", () => {
  it("unwrap only under the KEK of their epoch and at their own place", () => {
    const [kek, other, key] = [newKey(), newKey(), newKey()];
    const place = {
      id: "row-1",
      class: "scope-key",
      subject: scopeSubject(scopeOf("conv-a")),
      epoch: 3,
    };
    const wrapped = wrapKey(kek, place, key);
    expect(wrapped.byteLength).toBe(12 + 32 + 16);
    expect(eq(unwrapKey(kek, place, wrapped), key)).toBe(true);
    expect(unwrapKey(other, place, wrapped)).toBeNull();
    for (const moved of [
      { epoch: 4 },
      { id: "row-2" },
      { class: "secret" },
      { subject: scopeSubject(scopeOf("conv-b")) },
    ]) {
      expect(
        unwrapKey(kek, { ...place, ...moved }, wrapped),
        JSON.stringify(Object.keys(moved)),
      ).toBeNull();
    }
    expect(
      unwrapKey(
        kek,
        place,
        Uint8Array.from(wrapped, (b, i) => (i === 20 ? b ^ 1 : b)),
      ),
    ).toBeNull();
    expect(Buffer.from(wrapped).includes(key)).toBe(false);
  });
});

describe("derived keys (AC4)", () => {
  it("are distinct for data and MAC, the same on every derivation, and bound to scope, epoch and scope key", () => {
    const sk = newKey();
    const subject = scopeSubject(scopeOf("conv-a"));
    const one = deriveScopeKeys(sk, subject, 0);
    const two = deriveScopeKeys(sk, subject, 0);
    expect([one.dek.byteLength, one.mac.byteLength]).toEqual([32, 32]);
    expect(one.dek.equals(one.mac)).toBe(false);
    expect([one.dek.equals(two.dek), one.mac.equals(two.mac)]).toEqual([true, true]);
    for (const other of [
      deriveScopeKeys(sk, scopeSubject(scopeOf("conv-b")), 0),
      deriveScopeKeys(sk, subject, 1),
      deriveScopeKeys(newKey(), subject, 0),
    ]) {
      expect([other.dek.equals(one.dek), other.mac.equals(one.mac)]).toEqual([false, false]);
    }
    expect([one.dek.equals(sk), one.mac.equals(sk)]).toEqual([false, false]);
  });
});

describe("sealed content", () => {
  const scope = scopeOf("conv-a");
  const keys = deriveScopeKeys(newKey(), scopeSubject(scope), 0);
  const sealed = sealContent(keys, scope, 0, text("tool output"));

  it("opens under its scope's keys and ref only", () => {
    const opened = openContent(keys, sealed.ref, sealed.ciphertext);
    expect(opened.ok && Buffer.from(opened.value).toString()).toBe("tool output");
    const elsewhere = deriveScopeKeys(newKey(), scopeSubject(scope), 0);
    expect(openContent(elsewhere, sealed.ref, sealed.ciphertext)).toMatchObject({
      ok: false,
      error: { code: "content_open_failed" },
    });
    for (const moved of [
      { erasureScope: "conv-b" },
      { epoch: 1 },
      { byteLength: 12 },
      { origin: { ...scope.scope, store: "store-other" } },
    ]) {
      expect(
        openContent(keys, { ...sealed.ref, ...moved } as never, sealed.ciphertext),
      ).toMatchObject({ ok: false, error: { code: "content_open_failed" } });
    }
    expect(
      openContent(
        keys,
        sealed.ref,
        Uint8Array.from(sealed.ciphertext, (b, i) => (i === 0 ? 9 : b)),
      ),
    ).toMatchObject({ ok: false, error: { code: "content_format_unknown" } });
  });

  it("checks the plaintext against its keyed digest", () => {
    expect(sealed.ref.digest).toMatch(/^hmac-sha256:[0-9a-f]{64}$/u);
    expect(
      openContent({ dek: keys.dek, mac: newKey() }, sealed.ref, sealed.ciphertext),
    ).toMatchObject({ ok: false, error: { code: "content_digest_mismatch" } });
    const again = sealContent(keys, scope, 0, text("tool output"));
    expect([
      again.ref.digest === sealed.ref.digest,
      Buffer.from(again.ciphertext).equals(Buffer.from(sealed.ciphertext)),
    ]).toEqual([true, false]);
  });
});
