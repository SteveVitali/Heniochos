/**
 * `@heniochos/keystore`, C0 (SD-122, SD-123; REQ-ARCH-930, REQ-SEC-429 to -435, -437, -708, REQ-PLAT-311,
 * -312, -513, -517, -530; S4 §5): the `Keystore` port host. `createKeystore` gives one content writer
 * the port, with custody in the custody child (`serveCustody`, the custody module of the one custody
 * and broker child process) or in its own process; the `kek-file` provider over its own `keys.db`;
 * the KEK, wrapped scope keys and HKDF data and MAC keys; the release rule; the custody report;
 * first-write evidence; destroy with the KEK ratchet and its crash recovery; destruction receipts and
 * the `ledger.erasure.applied` body; the purpose-tagged MAC masters with mint and verify in custody;
 * and the backup export and restore that regenerate the masters. In the custody and broker child, the
 * broker module reads a bound secret through `custodySecretSource` and `holdImportedSecrets` (T94a).
 * It drafts the five custody facts, which a composition's recorder appends before a call answers (T94m.1).
 */
export {
  BACKUP_PROFILES,
  type BackupProfile,
  CUSTODY_PROVIDERS,
  type CustodyProvider,
  KEY_CLASSES,
  type KeyClass,
  type KeystoreConfig,
  MAC_PURPOSES,
  MAX_MAC_BYTES,
  MAX_SECRET_BYTES,
  type MacPurpose,
} from "./config.js";
export {
  type BackupExclusion,
  type CustodyReport,
  type DestructionReceipt,
  type ErasureResidual,
  RECEIPT_STATUSES,
  type RatchetEvidence,
  type ReceiptStatus,
} from "./custody.js";
export { SEALED_FORMAT } from "./hierarchy.js";
export {
  KEYSTORE_RECORD_SCHEMAS,
  type RatchetCause,
  backupExportedDraft,
  kekRotatedDraft,
  masterRotatedDraft,
  restoreAppliedDraft,
  scopeDestroyedDraft,
} from "./records.js";
export { type CustodyChannel, type CustodyServer, KEYSTORE_CHANNEL, serveCustody } from "./ipc.js";
export {
  type CustodySecretSource,
  type ImportedSecrets,
  type SecretRead,
  custodySecretSource,
  holdImportedSecrets,
} from "./sidecar.js";
export {
  type BackupSet,
  type CustodyKeystore,
  type DestroyOptions,
  type DestructionEvidence,
  type FirstWriteEvidence,
  type KeystoreBackup,
  type KeystoreDeps,
  type KeystoreMac,
  type KeystoreSecrets,
  type MacToken,
  type ScopeKeyRequest,
  type ScopeKeys,
  type ScopeKeysResult,
  createKeystore,
  erasureAppliedBody,
  firstWriteEvidence,
} from "./keystore.js";
