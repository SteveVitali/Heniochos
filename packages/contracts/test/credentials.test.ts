// AC9 (SD-175; ADR-027): the credential-pattern set is versioned data; the matcher flags every
// fake-credential fixture and nothing in a negative corpus; keyed-fingerprint matching finds a
// registered fingerprint with the key and nothing without it. Every fixture is built at run time
// by `fakeCredential` (the convention), so no committed file holds a credential-shaped string.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ContractViolation,
  type JsonSchema,
  credentialFingerprint,
  credentialPatterns,
  fakeCredential,
  findCredentials,
  matchFingerprint,
  validator,
} from "../src/index.js";
import { CredentialPatternSetSchema } from "../src/schemas.js";
import { PACKAGE_DIR } from "./support/node.js";

const ids = credentialPatterns.patterns.map((p) => p.id);
const key = new Uint8Array(32).map((_, i) => i * 7);

// Near misses: token-like but short, wrong-alphabet or prefix-only text, and ordinary prose and code.
const NEGATIVE = [
  "sk-ant-short",
  "sk-proj-",
  "sk-or-v1-NOTHEXNOTHEXNOTHEXNOTHEXNOTHEXNOTHEX",
  "ghp_tooShort123",
  "github_pat_short",
  "AKIA1234",
  "akiaabcdefghijklmnop",
  "AIza-short",
  "xoxb-",
  "sk_test_0000000000000000000000000000",
  "npm_install",
  "e2b_short",
  "BEGIN PUBLIC KEY",
  "Authorization: Basic dXNlcjpwYXNz",
  "eyJhbGciOiJIUzI1NiJ9",
  "the key rotates every 30 days; store a secretRef, never the value",
  "const token = process.env.API_TOKEN ?? '';",
  "sha256:0000000000000000000000000000000000000000000000000000000000000000",
];

describe("the credential-pattern set and its matching (SD-175)", () => {
  it("is versioned data that validates against heniochos/credential-patterns@1, with unique pattern ids", () => {
    expect(
      validator(CredentialPatternSetSchema as unknown as JsonSchema)(credentialPatterns).ok,
    ).toBe(true);
    expect(
      Number.isSafeInteger(credentialPatterns.version) && credentialPatterns.version >= 1,
    ).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      Object.isFrozen(credentialPatterns) && Object.isFrozen(credentialPatterns.patterns[0]),
    ).toBe(true);
    for (const p of credentialPatterns.patterns) {
      expect(() => new RegExp(p.pattern, "u")).not.toThrow();
    }
  });

  it("flags every fake-credential fixture with its own pattern, on its own and inside text", () => {
    for (const id of ids) {
      for (const seed of [0, 1, 7]) {
        const fake = fakeCredential(id, seed);
        expect(fake).toBe(fakeCredential(id, seed));
        expect(
          findCredentials(fake).map((s) => s.pattern),
          id,
        ).toContain(id);
        const text = `before ${fake} after`;
        const own = findCredentials(text).find((s) => s.pattern === id);
        expect(own && text.slice(own.start, own.end)).toBe(fake);
      }
    }
    expect(() => fakeCredential("no-such-pattern")).toThrow(ContractViolation);
    expect(() => fakeCredential(ids[0] as string, -1)).toThrow(ContractViolation);
  });

  it("flags nothing in the negative corpus", () => {
    for (const text of NEGATIVE) {
      expect(findCredentials(text), text).toEqual([]);
    }
  });

  it("finds a registered keyed fingerprint with the key, and nothing without it or under another key", () => {
    const secret = fakeCredential("anthropic-api-key", 3);
    const registered = credentialFingerprint(key, secret);
    if (!registered.ok) {
      throw new Error("fingerprint refused");
    }
    expect(registered.value).toMatch(/^hmac-sha256:[0-9a-f]{64}$/u);
    expect(registered.value).not.toContain(secret);
    expect(matchFingerprint(secret, { key, fingerprints: [registered.value] })).toBe(
      registered.value,
    );
    expect(matchFingerprint(`${secret}x`, { key, fingerprints: [registered.value] })).toBeNull();
    expect(matchFingerprint(secret, { fingerprints: [registered.value] })).toBeNull();
    expect(
      matchFingerprint(secret, { key: undefined, fingerprints: [registered.value] }),
    ).toBeNull();
    expect(
      matchFingerprint(secret, { key: key.map((b) => b ^ 1), fingerprints: [registered.value] }),
    ).toBeNull();
    expect(credentialFingerprint(new Uint8Array(8), secret)).toEqual({
      ok: false,
      error: expect.objectContaining({ code: "key_too_short" }) as unknown,
    });
  });

  it("the fixture convention holds: no source or test file of this package contains a credential-shaped string", () => {
    for (const dir of ["src", "test"]) {
      for (const f of readdirSync(`${PACKAGE_DIR}${dir}`, {
        recursive: true,
        encoding: "utf8",
      }).filter((f) => /\.(ts|mjs|json)$/u.test(f))) {
        expect(
          findCredentials(readFileSync(`${PACKAGE_DIR}${dir}/${f}`, "utf8")),
          `${dir}/${f}`,
        ).toEqual([]);
      }
    }
  });
});
