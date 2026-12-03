/**
 * The keystore's five custody facts (D-T50-4; S4 §5.3, §5.8; ADR-329): the drafts of
 * `keystore.scope.destroyed`, `keystore.kek.rotated`, `keystore.master.rotated`,
 * `keystore.backup.exported` and `keystore.restore.applied`, each under its committed body schema and
 * built from the value custody returns. A composition's recorder appends them on its store's custody
 * control stream before the call answers. Ids, digests, epochs and counts only: no draft carries a
 * path, a key, a secret or a MAC tag. A value past a body's bound is refused `bounds_exceeded`, so a
 * fact is never cut, and a blocked receipt, which destroyed nothing, is refused `erasure_not_applied`.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import type {
  KeystoreBackupExportedBody,
  KeystoreKekRotatedBody,
  KeystoreMasterRotatedBody,
  KeystoreRestoreAppliedBody,
  KeystoreScopeDestroyedBody,
} from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import { MAC_PURPOSES, type MacPurpose, isEpoch, isScopeRef } from "./config.js";
import type { DestructionReceipt, RatchetEvidence } from "./custody.js";

/** The five facts' committed body schemas, by id and the digest of each committed file (a test holds them equal). */
export const KEYSTORE_RECORD_SCHEMAS = Object.freeze({
  "keystore.scope.destroyed": Object.freeze({
    id: "heniochos/keystore/scope-destroyed@1",
    digest: "sha256:34eca5b117f9f22e4e808e93301ae5af5c3a401ef3930364838eea2fc096fd6c",
  }),
  "keystore.kek.rotated": Object.freeze({
    id: "heniochos/keystore/kek-rotated@1",
    digest: "sha256:d7c18470c8d2520cd60c89479a1eec888f3933aa813ca53a846b329b654cc5dd",
  }),
  "keystore.master.rotated": Object.freeze({
    id: "heniochos/keystore/master-rotated@1",
    digest: "sha256:579d24c945c360518e97a54cc85e696df1c8f522d017664c68b11c34b387ea42",
  }),
  "keystore.backup.exported": Object.freeze({
    id: "heniochos/keystore/backup-exported@1",
    digest: "sha256:48d5fdebc0196cbe21ba01cd77a13b977958ffc3c4e08a249d597c339dd06511",
  }),
  "keystore.restore.applied": Object.freeze({
    id: "heniochos/keystore/restore-applied@1",
    digest: "sha256:03c4560e4cea32c3a082deaf9c2e0ecc81ef0e9587bd78556d53ac6c7292d6e3",
  }),
} as const);
/** Why a ratchet ran: a destroy's, or one asked for on its own. */
export type RatchetCause = KeystoreKekRotatedBody["cause"];
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
type Kind = keyof typeof KEYSTORE_RECORD_SCHEMAS;

const past = (kind: Kind, path: readonly string[]): Result<EventDraft, Refusal> =>
  err(refusal("bounds_exceeded", `the value does not fit ${kind}'s committed body`, path));
const draft = (kind: Kind, payload: object): Result<EventDraft, Refusal> =>
  ok({
    kind,
    schema: { ...KEYSTORE_RECORD_SCHEMAS[kind] },
    payload,
  } as unknown as EventDraft);
/** The first member of `values` that is no safe, non-negative integer, if any. */
const notEpoch = (values: Readonly<Record<string, unknown>>) =>
  Object.keys(values).find((k) => !isEpoch(values[k]));
const isRecordRef = (v: unknown): boolean => {
  const r = v as { stream?: { kind?: unknown }; seq?: unknown; hash?: unknown } | null;
  return (
    typeof r?.stream?.kind === "string" &&
    isEpoch(r.seq) &&
    (r.seq as number) >= 1 &&
    typeof r.hash === "string" &&
    DIGEST.test(r.hash)
  );
};

/** `keystore.scope.destroyed`'s draft over an applied destruction receipt and the principal its freeze record names. */
export function scopeDestroyedDraft(
  receipt: DestructionReceipt,
  by: string,
): Result<EventDraft, Refusal> {
  const kind = "keystore.scope.destroyed";
  if (receipt.status === "blocked") {
    return err(
      refusal("erasure_not_applied", "a blocked destruction destroyed nothing, so it has no fact"),
    );
  }
  if (!isScopeRef(receipt.scope) || !isRecordRef(receipt.freeze)) {
    return past(kind, ["receipt", isScopeRef(receipt.scope) ? "freeze" : "scope"]);
  }
  const bad = notEpoch({ epoch: receipt.epoch, kekEpoch: receipt.kekEpoch });
  if (bad) {
    return past(kind, ["receipt", bad]);
  }
  if (!ID.test(receipt.id) || !DIGEST.test(receipt.digest)) {
    return past(kind, ["receipt", "id"]);
  }
  if (!ID.test(by)) {
    return past(kind, ["by"]);
  }
  const body: KeystoreScopeDestroyedBody = {
    scope: { scope: receipt.scope.scope, erasureScope: receipt.scope.erasureScope },
    epoch: receipt.epoch,
    by: by as KeystoreScopeDestroyedBody["by"],
    freeze: receipt.freeze,
    receipt: receipt.id as KeystoreScopeDestroyedBody["receipt"],
    digest: receipt.digest,
    keys: receipt.key === undefined ? 0 : 1,
    kekEpoch: receipt.kekEpoch as number,
  };
  return draft(kind, body);
}

/** `keystore.kek.rotated`'s draft over one ratchet's evidence. */
export function kekRotatedDraft(
  ratchet: RatchetEvidence,
  cause: RatchetCause,
): Result<EventDraft, Refusal> {
  const kind = "keystore.kek.rotated";
  const bad = notEpoch({ from: ratchet.from, to: ratchet.to, liveKeys: ratchet.liveKeys });
  if (bad || (cause !== "erasure" && cause !== "manual")) {
    return past(kind, ["ratchet", bad ?? "cause"]);
  }
  const body: KeystoreKekRotatedBody = {
    from: ratchet.from,
    to: ratchet.to,
    cause,
    liveKeys: ratchet.liveKeys,
  };
  return draft(kind, body);
}

/** `keystore.master.rotated`'s draft over a rotation's answer. */
export function masterRotatedDraft(rotated: {
  readonly purpose: MacPurpose;
  readonly generation: number;
}): Result<EventDraft, Refusal> {
  const kind = "keystore.master.rotated";
  if (!MAC_PURPOSES.includes(rotated.purpose) || !isEpoch(rotated.generation)) {
    return past(kind, ["rotated"]);
  }
  const body: KeystoreMasterRotatedBody = {
    purpose: rotated.purpose,
    generation: rotated.generation,
  };
  return draft(kind, body);
}

/** `keystore.backup.exported`'s draft over an export's answer: its KEK epoch; the destination is a class, never its path. */
export function backupExportedDraft(exported: {
  readonly epoch: number;
}): Result<EventDraft, Refusal> {
  const kind = "keystore.backup.exported";
  if (!isEpoch(exported.epoch)) {
    return past(kind, ["exported", "epoch"]);
  }
  const body: KeystoreBackupExportedBody = {
    profile: "no-escrow",
    epoch: exported.epoch,
    destination: "local-file",
    masters: "excluded",
  };
  return draft(kind, body);
}

/** `keystore.restore.applied`'s draft over a restore's answer: its KEK epoch and the regenerated masters' generation. */
export function restoreAppliedDraft(restored: {
  readonly epoch: number;
  readonly generation: number;
}): Result<EventDraft, Refusal> {
  const kind = "keystore.restore.applied";
  const bad = notEpoch({ epoch: restored.epoch, generation: restored.generation });
  if (bad) {
    return past(kind, ["restored", bad]);
  }
  const body: KeystoreRestoreAppliedBody = {
    profile: "no-escrow",
    epoch: restored.epoch,
    source: "local-file",
    generation: restored.generation,
    masters: "regenerated",
  };
  return draft(kind, body);
}
