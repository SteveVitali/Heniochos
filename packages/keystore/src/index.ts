/**
 * `@heniochos/keystore`, C0 slice (SD-122; REQ-ARCH-930, REQ-SEC-429, -432, -433, -434, -437, -708,
 * REQ-PLAT-311, -517; S4 §5): the `Keystore` port host. `createKeystore` gives one content writer
 * the port, with custody in the custody child (`serveCustody`, the custody module of the one custody
 * and broker child process) or in its own process; the `kek-file` provider over its own `keys.db`;
 * the KEK, wrapped scope keys and HKDF data and MAC keys; the release rule; the custody report; and
 * first-write evidence. Destroy, the KEK ratchet and the MAC masters come with a later slice.
 */
export { BACKUP_PROFILES, type BackupProfile, CUSTODY_PROVIDERS, type CustodyProvider, KEY_CLASSES, type KeyClass, type KeystoreConfig, MAX_SECRET_BYTES } from "./config.js";
export type { BackupExclusion, CustodyReport } from "./custody.js";
export { SEALED_FORMAT } from "./hierarchy.js";
export { type CustodyChannel, type CustodyServer, KEYSTORE_CHANNEL, serveCustody } from "./ipc.js";
export {
  type BackupSet,
  type CustodyKeystore,
  type FirstWriteEvidence,
  type KeystoreDeps,
  type KeystoreSecrets,
  type ScopeKeyRequest,
  type ScopeKeys,
  type ScopeKeysResult,
  createKeystore,
  firstWriteEvidence,
} from "./keystore.js";
