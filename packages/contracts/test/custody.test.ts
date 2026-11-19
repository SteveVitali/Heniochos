// AC6, AC7, AC8 (REQ-ARCH-210, REQ-ARCH-211; SD-036, SD-181, SD-193; ADR-058, ADR-060, ADR-061):
// the freeze epoch never moves backward, erasure needs every holder and effective key, a shared-key
// redaction is partial, protected roots carry the backup-exclusion marker, a release needs a bound
// recipient and an immutable selection; the copy candidates admit no second erasure domain and no
// hash-chain rewrite; and `SandboxProfile` names no backend.
import { describe, expect, it } from "vitest";
import {
  type KeyDestructionProof,
  type ScopeFreeze,
  freezeAdvances,
  proofCoversFreeze,
} from "../src/authority/index.js";
import { check } from "../src/index.js";
import { approvalSources } from "../src/sources/approval.js";
import { authoritySources } from "../src/sources/authority.js";
import {
  ContentReleaseSchema,
  CopyAliasSchema,
  ErasureStatusSchema,
  KeyDestructionProofSchema,
  ProtectedRootSchema,
  RedactionSchema,
  SameKeyRewrapSchema,
  SandboxProfileSchema,
  ScopeFreezeSchema,
  custodySources,
} from "../src/sources/custody.js";
import { H, immutableRef, recordRef, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const content = {
  origin: scope,
  erasureScope: "es-1",
  epoch: 3,
  digest: `hmac-sha256:${"a".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 12,
};
const reason = { code: "shared_key", schema: { id: "heniochos/reason@1", digest: H("e") } };
const freeze = {
  scope,
  erasureScope: "es-1",
  epoch: 3,
  freeze: recordRef,
  holders: ["kh-1", "kh-2"],
  registeredCopies: [],
  inFlightReservations: [],
} as unknown as ScopeFreeze;
const proof = {
  freeze: recordRef,
  scope,
  erasureScope: "es-1",
  epoch: 3,
  holders: [
    { holder: "kh-1", stopped: recordRef, released: recordRef },
    { holder: "kh-2", stopped: recordRef, released: recordRef },
  ],
  effectiveKeys: [{ key: "key-1", path: "scope-key", destroyed: recordRef }],
  rootExclusion: { observed: true, evidence: [recordRef] },
} as unknown as KeyDestructionProof;
const without = <T extends object>(value: T, key: keyof T) =>
  Object.fromEntries(Object.entries(value).filter(([k]) => k !== key));

describe("content and erasure (AC6; REQ-ARCH-210)", () => {
  it("a freeze epoch cannot move backward: the guard admits only a strictly later epoch, and no status is unfrozen", () => {
    expect(valid(ScopeFreezeSchema, freeze)).toBe(true);
    expect(valid(ScopeFreezeSchema, without(freeze, "epoch"))).toBe(false);
    expect(freezeAdvances(undefined, freeze)).toBe(true);
    expect(freezeAdvances(freeze, { ...freeze, epoch: 4 })).toBe(true);
    expect(freezeAdvances(freeze, { ...freeze, epoch: 3 })).toBe(false);
    expect(freezeAdvances(freeze, { ...freeze, epoch: 2 })).toBe(false);
    expect(
      freezeAdvances(freeze, { ...freeze, erasureScope: "es-2", epoch: 4 } as ScopeFreeze),
    ).toBe(false);
    expect(
      freezeAdvances(freeze, {
        ...freeze,
        scope: { ...scope, store: "store-2" },
        epoch: 4,
      } as ScopeFreeze),
    ).toBe(false);
    const status = {
      freeze,
      phase: "frozen",
      stopped: [],
      destroyedKeys: [],
      ciphertextCleanup: [],
      escrow: "unknown",
      residual: [],
    };
    expect(valid(ErasureStatusSchema, status)).toBe(true);
    for (const phase of ["active", "unfrozen", "thawed"]) {
      expect(valid(ErasureStatusSchema, { ...status, phase }), phase).toBe(false);
    }
  });

  it("the proof shape requires every holder's stop and key release, every key path's destruction and the observed root exclusion", () => {
    expect(valid(KeyDestructionProofSchema, proof)).toBe(true);
    expect(proofCoversFreeze(freeze, proof)).toBe(true);
    expect(proofCoversFreeze(freeze, { ...proof, holders: proof.holders.slice(0, 1) })).toBe(false);
    expect(proofCoversFreeze(freeze, { ...proof, epoch: 2 })).toBe(false);
    expect(
      valid(KeyDestructionProofSchema, {
        ...proof,
        holders: [{ holder: "kh-1", stopped: recordRef }],
      }),
    ).toBe(false);
    expect(valid(KeyDestructionProofSchema, { ...proof, holders: [] })).toBe(false);
    expect(valid(KeyDestructionProofSchema, { ...proof, effectiveKeys: [] })).toBe(false);
    expect(
      valid(KeyDestructionProofSchema, {
        ...proof,
        rootExclusion: { observed: false, evidence: [recordRef] },
      }),
    ).toBe(false);
  });

  it("a redaction under a shared key is typed partial; only an independently keyed item claims erasure, with its proof", () => {
    const shared = {
      keying: "shared",
      claim: "partial",
      item: content,
      accessDenied: recordRef,
      cleanup: "best-effort",
      residual: [reason],
    };
    expect(valid(RedactionSchema, shared)).toBe(true);
    expect(valid(RedactionSchema, { ...shared, claim: "erased" })).toBe(false);
    expect(valid(RedactionSchema, { ...shared, residual: [] })).toBe(false);
    const independent = {
      keying: "independent",
      claim: "erased",
      item: content,
      independentFromFirstWrite: recordRef,
      proof,
    };
    expect(valid(RedactionSchema, independent)).toBe(true);
    expect(valid(RedactionSchema, without(independent, "proof"))).toBe(false);
  });

  it("protected roots carry the backup-exclusion marker, and its observation is stated", () => {
    const root = {
      root: "/Users/dev/.heniochos/keystore",
      purpose: "keystore",
      backup: { excluded: true, exclusion: { kind: "unobserved" } },
    };
    expect(valid(ProtectedRootSchema, root)).toBe(true);
    expect(
      valid(ProtectedRootSchema, {
        ...root,
        backup: { excluded: true, exclusion: { kind: "observed", evidence: [recordRef] } },
      }),
    ).toBe(true);
    expect(
      valid(ProtectedRootSchema, { ...root, backup: { exclusion: { kind: "unobserved" } } }),
    ).toBe(false);
    expect(
      valid(ProtectedRootSchema, {
        ...root,
        backup: { excluded: false, exclusion: { kind: "unobserved" } },
      }),
    ).toBe(false);
    expect(
      valid(ProtectedRootSchema, {
        ...root,
        backup: { excluded: true, exclusion: { kind: "observed", evidence: [] } },
      }),
    ).toBe(false);
  });

  it("a content release is an explicit plaintext:true bound to one recipient, on an immutable selection (SD-181)", () => {
    const release = {
      plaintext: true,
      recipient: "recipient-1",
      selection: { kind: "immutable", items: [content], digest: H("1") },
      purpose: "export",
      principal: "principal-1",
      decision: recordRef,
      retainUntil: "2026-12-01T00:00:00Z",
      byteCap: 4096,
    };
    expect(valid(ContentReleaseSchema, release)).toBe(true);
    expect(valid(ContentReleaseSchema, without(release, "recipient"))).toBe(false);
    expect(
      valid(ContentReleaseSchema, { ...release, recipient: ["recipient-1", "recipient-2"] }),
    ).toBe(false);
    expect(valid(ContentReleaseSchema, { ...release, plaintext: false })).toBe(false);
    expect(valid(ContentReleaseSchema, without(release, "selection"))).toBe(false);
    expect(
      valid(ContentReleaseSchema, {
        ...release,
        selection: { kind: "live", items: [content], digest: H("1") },
      }),
    ).toBe(false);
    expect(
      valid(ContentReleaseSchema, {
        ...release,
        selection: { kind: "immutable", items: [], digest: H("1") },
      }),
    ).toBe(false);
  });
});

describe("the cross-custody copy candidates (AC7; REQ-ARCH-211, C0 slice)", () => {
  const reservation = {
    id: "copy-1",
    source: content,
    sourceEpoch: 3,
    destination: { scope: { ...scope, store: "store-2" }, erasureScope: "es-9", epoch: 0 },
    operation: { scope, principal: "principal-1", id: "op-1" },
    authorization: recordRef,
    purpose: "fork",
    recipient: "recipient-1",
    expiresAt: "2026-12-01T00:00:00Z",
  };
  const alias = {
    reservation,
    target: { ...content, origin: { ...scope, store: "store-2" }, erasureScope: "es-9", epoch: 0 },
    verification: {
      sourcePlaintextDigest: content,
      targetPlaintextDigest: content,
      equal: true,
      verifier: immutableRef,
      evidence: recordRef,
    },
    authenticatedBy: recordRef,
    sourceHead: { kind: "committed", seq: 9, hash: H("9") },
    targetVisible: recordRef,
  };

  it("the authenticated alias keeps the authenticated source head and has no member that replaces an original hash", () => {
    expect(valid(CopyAliasSchema, alias)).toBe(true);
    expect(
      valid(CopyAliasSchema, { ...alias, verification: { ...alias.verification, equal: false } }),
    ).toBe(false);
    expect(
      valid(CopyAliasSchema, {
        ...alias,
        rewrittenHead: { kind: "committed", seq: 9, hash: H("8") },
      }),
    ).toBe(false);
    expect(
      valid(CopyAliasSchema, { ...alias, sourceHead: { ...alias.sourceHead, replaces: H("7") } }),
    ).toBe(false);
  });

  it("a same-key rewrap states one erasure domain; a rewrap across two domains has no form", () => {
    const rewrap = {
      domain: { erasureScope: "es-1", epoch: 3 },
      source: scope,
      target: { ...scope, store: "store-2" },
      digest: content.digest,
      byteLength: 12,
      inventory: recordRef,
      authorization: recordRef,
    };
    expect(valid(SameKeyRewrapSchema, rewrap)).toBe(true);
    expect(
      valid(SameKeyRewrapSchema, { ...rewrap, targetDomain: { erasureScope: "es-9", epoch: 0 } }),
    ).toBe(false);
    expect(
      valid(SameKeyRewrapSchema, {
        ...rewrap,
        domain: [
          { erasureScope: "es-1", epoch: 3 },
          { erasureScope: "es-9", epoch: 0 },
        ],
      }),
    ).toBe(false);
    expect(
      valid(SameKeyRewrapSchema, {
        ...rewrap,
        source: content,
        target: { ...content, erasureScope: "es-9" },
      }),
    ).toBe(false);
  });

  it("no authority, approval or custody record has a member that rewrites or replaces a hash chain", () => {
    const keys = new Set<string>();
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) {
        node.forEach(walk);
      } else if (node !== null && typeof node === "object") {
        const properties = (node as { properties?: Record<string, unknown> }).properties;
        if (properties) {
          for (const k of Object.keys(properties)) {
            keys.add(k);
          }
        }
        Object.values(node).forEach(walk);
      }
    };
    walk(
      JSON.parse(JSON.stringify({ ...authoritySources, ...approvalSources, ...custodySources })),
    );
    expect(keys.size).toBeGreaterThan(100);
    expect([...keys].filter((k) => /rewrit|replac|rehash|newHash/i.test(k))).toEqual([]);
  });
});

describe("SandboxProfile (AC8; SD-193)", () => {
  const rule = (path: string, match = "subtree") => ({ path, match });
  const macos = {
    placement: "placement-1",
    grantSet: H("5"),
    fs: {
      read: {
        allow: [rule("/Users/dev/proj"), rule("/usr/lib"), rule("/System/Library")],
        deny: [rule("/Users/dev/Library/Keychains")],
        unmatched: "ask",
      },
      write: {
        allow: [rule("/Users/dev/proj"), rule("/private/var/folders/x1/T/heniochos-run-1")],
        deny: [rule("/Users/dev/proj/.git/hooks")],
      },
      forbid: ["heniochos/credential-stores@1", "heniochos/credential-files@1"],
    },
    net: { mode: "broker", endpoints: [{ kind: "loopback", host: "127.0.0.1", port: 41000 }] },
  };
  const linux = {
    placement: "placement-2",
    grantSet: H("6"),
    fs: {
      read: {
        allow: [rule("/home/dev/proj"), rule("/usr"), rule("/etc/ssl/certs")],
        deny: [rule("/home/dev/.local/share/keyrings")],
        unmatched: "deny",
      },
      write: { allow: [rule("/home/dev/proj"), rule("/tmp/heniochos-run-2")], deny: [] },
      forbid: ["heniochos/credential-stores@1", "heniochos/credential-files@1"],
    },
    net: {
      mode: "broker",
      endpoints: [{ kind: "unix", path: "/run/user/1000/heniochos/broker.sock" }],
    },
    extensions: [{ authorization: recordRef, mode: "unix-socket", socket: "/run/user/1000/bus" }],
  };

  it("a macOS-shaped and a Linux-shaped profile both validate; an absent member is its deny value", () => {
    expect(valid(SandboxProfileSchema, macos)).toBe(true);
    expect(valid(SandboxProfileSchema, linux)).toBe(true);
    expect(valid(SandboxProfileSchema, { placement: "placement-3", grantSet: H("7") })).toBe(true);
    expect(
      valid(SandboxProfileSchema, {
        ...macos,
        net: { mode: "broker", endpoints: [{ kind: "loopback", host: "0.0.0.0", port: 41000 }] },
      }),
    ).toBe(false);
    expect(
      valid(SandboxProfileSchema, {
        ...macos,
        fs: { ...macos.fs, read: { ...macos.fs.read, allow: [rule("proj")] } },
      }),
    ).toBe(false);
  });

  it("the shape names no backend: no backend-specific member, value or profile language", () => {
    const text = JSON.stringify(SandboxProfileSchema);
    expect(text).not.toMatch(
      /seatbelt|sbpl|sandbox-exec|bwrap|bubblewrap|landlock|seccomp|apparmor|selinux|gvisor|firecracker|darwin|macos|linux|docker/i,
    );
    expect(valid(SandboxProfileSchema, { ...macos, sbpl: "(version 1)" })).toBe(false);
    expect(valid(SandboxProfileSchema, { ...linux, backend: "bubblewrap" })).toBe(false);
  });
});
