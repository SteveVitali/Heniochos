/**
 * Content, erasure and custody records (SD-036, SD-181, SD-193; ADR-058, ADR-060, ADR-061; spec
 * §2.5 invariant 3; X1 §7; REQ-ARCH-210, -211), C0 slice. Captured content is T3's keyed, scoped
 * `ContentRef`; its erasure scope and epoch name the key. A freeze is irreversible for its epoch;
 * erasure needs a proof for every holder and every effective key; a redaction under a shared key is
 * partial; protected roots are excluded from backups; release to a non-run recipient needs a
 * recorded `plaintext:true` decision on an immutable selection. The cross-custody copy candidates
 * never rewrite an original event hash. `SandboxProfile` is the backend-neutral profile every
 * sandbox backend and the authority compiler share. Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { CREDENTIAL_LISTS, WEAKER_MODES } from "../authority/vocabulary.js";
import {
  contentDigest,
  contentRef,
  digest,
  head,
  id,
  immutableRef,
  instant,
  literals,
  object,
  recordRef,
  safeUInt,
  scope,
} from "./identity.js";
import { reason } from "./outcomes.js";
import { operationRef, stopEvidence } from "./run.js";

const text = (maxLength = 256) => Type.String({ minLength: 1, maxLength });
const evidence = () => Type.Array(recordRef(), { minItems: 1 });
const absolutePath = () =>
  Type.String({ minLength: 1, maxLength: 4096, pattern: "^/[^\\u0000]*$" });

/** One erasure domain: a store's erasure scope, whose epochs name its keys. */
const erasureScopeRef = ($id?: string) =>
  object({ scope: scope(), erasureScope: id("erasure-scope") }, $id);
/**
 * X1's `ScopeFreeze`: the epoch frozen and every holder, registered copy and in-flight reservation
 * it must quiesce. A freeze is irreversible for its epoch (`freezeAdvances`): no state unfreezes it.
 */
const scopeFreeze = ($id?: string) =>
  object(
    {
      scope: scope(),
      erasureScope: id("erasure-scope"),
      epoch: safeUInt(),
      freeze: recordRef(),
      holders: Type.Array(id("key-holder"), { uniqueItems: true }),
      registeredCopies: Type.Array(id("copy"), { uniqueItems: true }),
      inFlightReservations: Type.Array(id("copy"), { uniqueItems: true }),
    },
    $id,
  );
/**
 * The all-holder and effective-key proof: per holder, its observed stop and its key release; per
 * effective unwrap path, its destruction; and the observed root-key exclusion. A holder without both
 * proofs, or a key path without its destruction, is no proof.
 */
const keyDestructionProof = ($id?: string) =>
  object(
    {
      freeze: recordRef(),
      scope: scope(),
      erasureScope: id("erasure-scope"),
      epoch: safeUInt(),
      holders: Type.Array(
        object({ holder: id("key-holder"), stopped: recordRef(), released: recordRef() }),
        { minItems: 1 },
      ),
      effectiveKeys: Type.Array(
        object({
          key: id("key"),
          path: literals(["scope-key", "wrapping-key", "root-key"] as const),
          destroyed: recordRef(),
        }),
        { minItems: 1 },
      ),
      rootExclusion: object({ observed: Type.Literal(true), evidence: evidence() }),
    },
    $id,
  );
/** X1's `ErasureStatus`: `applied`, cleanup, escrow and completeness are separate facts, and no phase is unfrozen. */
export const ErasureStatusSchema = object(
  {
    freeze: scopeFreeze(),
    phase: literals(["frozen", "quiescing", "blocked", "applied", "cleanup", "complete"] as const),
    stopped: Type.Array(stopEvidence()),
    destroyedKeys: Type.Array(recordRef()),
    ciphertextCleanup: Type.Array(recordRef()),
    escrow: literals(["none-verified", "pending", "unknown"] as const),
    residual: Type.Array(
      object({ kind: text(), evidence: Type.Array(recordRef()), reason: reason() }),
    ),
  },
  "heniochos/erasure-status@1",
);
/**
 * A redaction's claim. Under a key shared with other items it is partial: current access denied,
 * best-effort ciphertext cleanup and a stated residual. Only an item keyed independently from its
 * first write can claim erasure, and then with its destruction proof.
 */
export const RedactionSchema = Type.Union(
  [
    object({
      keying: Type.Literal("shared"),
      claim: Type.Literal("partial"),
      item: contentRef(),
      accessDenied: recordRef(),
      cleanup: literals(["best-effort", "none"] as const),
      residual: Type.Array(reason(), { minItems: 1 }),
    }),
    object({
      keying: Type.Literal("independent"),
      claim: Type.Literal("erased"),
      item: contentRef(),
      independentFromFirstWrite: recordRef(),
      proof: keyDestructionProof(),
    }),
  ],
  { $id: "heniochos/redaction@1" },
);
/** A keystore, custody or secrets root. It always carries the backup-exclusion marker; whether the platform's exclusion was observed is stated, never assumed. */
export const ProtectedRootSchema = object(
  {
    root: absolutePath(),
    purpose: literals(["keystore", "custody", "secrets"] as const),
    backup: object({
      excluded: Type.Literal(true),
      exclusion: Type.Union([
        object({ kind: Type.Literal("observed"), evidence: evidence() }),
        object({ kind: Type.Literal("unobserved") }),
      ]),
    }),
  },
  "heniochos/protected-root@1",
);
/** The content-release decision (SD-181): an explicit recorded `plaintext:true`, bound to one recipient, on an immutable selection. */
export const ContentReleaseSchema = object(
  {
    plaintext: Type.Literal(true),
    recipient: id("recipient"),
    selection: object({
      kind: Type.Literal("immutable"),
      items: Type.Array(contentRef(), { minItems: 1 }),
      digest: digest(),
    }),
    purpose: text(),
    principal: id("principal"),
    decision: recordRef(),
    retainUntil: instant(),
    byteCap: safeUInt(),
  },
  "heniochos/content-release@1",
);

// ---- Cross-custody copy candidates (REQ-ARCH-211; X1 §7; the Q22/X3 choice stays gated) ----

const copyReservation = ($id?: string) =>
  object(
    {
      id: id("copy"),
      source: contentRef(),
      sourceEpoch: safeUInt(),
      destination: object({ scope: scope(), erasureScope: id("erasure-scope"), epoch: safeUInt() }),
      operation: operationRef(),
      authorization: recordRef(),
      purpose: text(),
      recipient: id("recipient"),
      expiresAt: instant(),
    },
    $id,
  );
/**
 * The fresh-target-key candidate (X1's `CopyManifest`, the equality record of REQ-ARCH-211, named
 * `CopyAlias` because the glossary admits no bare "manifest"): an authenticated alias from the
 * original reference to the target, with the equality verified under the trusted copier as protected
 * attestations. The source head is authenticated as it is; nothing here can replace an original event hash.
 */
export const CopyAliasSchema = object(
  {
    reservation: copyReservation(),
    target: contentRef(),
    verification: object({
      sourcePlaintextDigest: contentRef(),
      targetPlaintextDigest: contentRef(),
      equal: Type.Literal(true),
      verifier: immutableRef(),
      evidence: recordRef(),
    }),
    authenticatedBy: recordRef(),
    sourceHead: head(),
    targetVisible: recordRef(),
  },
  "heniochos/copy-alias@1",
);
/**
 * The other candidate: rewrapping the same scope key, only inside one declared erasure domain with
 * its shared copy inventory. The domain is stated once, so a rewrap across two domains has no form,
 * and the keyed digest is kept unchanged.
 */
export const SameKeyRewrapSchema = object(
  {
    domain: object({ erasureScope: id("erasure-scope"), epoch: safeUInt() }),
    source: scope(),
    target: scope(),
    digest: contentDigest(),
    byteLength: safeUInt(),
    inventory: recordRef(),
    authorization: recordRef(),
  },
  "heniochos/same-key-rewrap@1",
);

// ---- SandboxProfile (SD-193) ----

const pathRule = () =>
  object({ path: absolutePath(), match: literals(["exact", "subtree"] as const) });
/**
 * One placement's compiled sandbox profile, stamped with the grant-set digest it was compiled from.
 * Every member but the identity is optional, and an absent member is its deny value: no `net` is no
 * network, no `fs.write` no writes. Paths are absolute and resolved; the credential lists are named,
 * and each backend expands them. It names no backend: each backend compiles it to its own form.
 */
export const SandboxProfileSchema = object(
  {
    placement: id("placement"),
    grantSet: digest(),
    fs: Type.Optional(
      object({
        read: Type.Optional(
          object({
            allow: Type.Array(pathRule()),
            deny: Type.Array(pathRule()),
            unmatched: literals(["deny", "ask"] as const),
          }),
        ),
        write: Type.Optional(
          object({ allow: Type.Array(pathRule()), deny: Type.Array(pathRule()) }),
        ),
        forbid: Type.Array(literals(CREDENTIAL_LISTS), { uniqueItems: true }),
      }),
    ),
    net: Type.Optional(
      Type.Union([
        object({ mode: Type.Literal("none") }),
        object({
          mode: Type.Literal("broker"),
          endpoints: Type.Array(
            Type.Union([
              object({
                kind: Type.Literal("loopback"),
                host: literals(["127.0.0.1", "::1"] as const),
                port: Type.Integer({ minimum: 1, maximum: 65535 }),
              }),
              object({ kind: Type.Literal("unix"), path: absolutePath() }),
            ]),
            {
              minItems: 1,
            },
          ),
        }),
      ]),
    ),
    extensions: Type.Optional(
      Type.Array(
        object({
          authorization: recordRef(),
          mode: literals(WEAKER_MODES),
          paths: Type.Optional(Type.Array(pathRule())),
          socket: Type.Optional(absolutePath()),
        }),
      ),
    ),
  },
  "heniochos/sandbox-profile@1",
);

export const ErasureScopeRefSchema = erasureScopeRef("heniochos/erasure-scope-ref@1");
export const ScopeFreezeSchema = scopeFreeze("heniochos/scope-freeze@1");
export const KeyDestructionProofSchema = keyDestructionProof("heniochos/key-destruction-proof@1");
export const CopyReservationSchema = copyReservation("heniochos/copy-reservation@1");

export const custodySources = {
  ErasureScopeRef: ErasureScopeRefSchema,
  ScopeFreeze: ScopeFreezeSchema,
  KeyDestructionProof: KeyDestructionProofSchema,
  ErasureStatus: ErasureStatusSchema,
  Redaction: RedactionSchema,
  ProtectedRoot: ProtectedRootSchema,
  ContentRelease: ContentReleaseSchema,
  CopyReservation: CopyReservationSchema,
  CopyAlias: CopyAliasSchema,
  SameKeyRewrap: SameKeyRewrapSchema,
  SandboxProfile: SandboxProfileSchema,
} as const;

// ---- The keystore's custody facts (D-T50-4; S4 §5.3, §5.8; T94m.1; ADR-329) ----

/**
 * `keystore.scope.destroyed` (S4 §5.3 step 2; §5.8: scope, epoch, `by`): one scope epoch's key
 * destroyed in custody, from its destruction receipt. `by` is the principal of the freeze record the
 * receipt names; the receipt by its id and digest, the keys it destroyed (0 or 1) and the KEK epoch
 * current at the destruction. Ids, digests and counts only, never a path, a key or a MAC tag.
 */
export const KeystoreScopeDestroyedBodySchema = object(
  {
    scope: erasureScopeRef(),
    epoch: safeUInt(),
    by: id("principal"),
    freeze: recordRef(),
    receipt: id("receipt"),
    digest: digest(),
    keys: Type.Integer({ minimum: 0, maximum: 1 }),
    kekEpoch: safeUInt(),
  },
  "heniochos/keystore/scope-destroyed@1",
);
/**
 * `keystore.kek.rotated` (S4 §5.3 step 3.5; §5.8: from, to, cause, live-key count): one KEK ratchet,
 * from its evidence. `cause` is `erasure` for a destroy's ratchet and `manual` for a ratchet asked for
 * on its own (the C0 port has no scheduler).
 */
export const KeystoreKekRotatedBodySchema = object(
  {
    from: safeUInt(),
    to: safeUInt(),
    cause: literals(["erasure", "manual"] as const),
    liveKeys: safeUInt(),
  },
  "heniochos/keystore/kek-rotated@1",
);
/** `keystore.master.rotated` (S4 §5.5, §5.8: purpose, new generation): one MAC master rotated in custody. */
export const KeystoreMasterRotatedBodySchema = object(
  {
    purpose: literals(["grant-token", "server-session"] as const),
    generation: safeUInt(),
  },
  "heniochos/keystore/master-rotated@1",
);
/**
 * `keystore.backup.exported` (S4 §5.4, §5.8: profile, epoch, destination class): one `no-escrow`
 * backup of the key database at the KEK epoch, without the masters. The destination is its class,
 * never a path.
 */
export const KeystoreBackupExportedBodySchema = object(
  {
    profile: Type.Literal("no-escrow"),
    epoch: safeUInt(),
    destination: Type.Literal("local-file"),
    masters: Type.Literal("excluded"),
  },
  "heniochos/keystore/backup-exported@1",
);
/**
 * `keystore.restore.applied` (S4 §5.4, §5.8: profile, epoch, masters regenerated): one restore of a
 * `no-escrow` backup at the KEK epoch, with the masters regenerated at a new generation. The source is
 * its class, never a path.
 */
export const KeystoreRestoreAppliedBodySchema = object(
  {
    profile: Type.Literal("no-escrow"),
    epoch: safeUInt(),
    source: Type.Literal("local-file"),
    generation: safeUInt(),
    masters: Type.Literal("regenerated"),
  },
  "heniochos/keystore/restore-applied@1",
);
/** The five custody facts, registered after every other source so that no earlier type's printed form changes. */
export const keystoreRecordSources = {
  KeystoreScopeDestroyedBody: KeystoreScopeDestroyedBodySchema,
  KeystoreKekRotatedBody: KeystoreKekRotatedBodySchema,
  KeystoreMasterRotatedBody: KeystoreMasterRotatedBodySchema,
  KeystoreBackupExportedBody: KeystoreBackupExportedBodySchema,
  KeystoreRestoreAppliedBody: KeystoreRestoreAppliedBodySchema,
} as const;
