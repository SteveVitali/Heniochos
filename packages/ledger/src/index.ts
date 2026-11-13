/**
 * `@heniochos/ledger`, C0 slice (spec §5.1; R2 §3): the runtime that decides what may be appended.
 * The kind registry over T5's generated kind table (SD-055), envelope and identity validation with
 * the `AppendError` union (SD-056), the C0 taxonomy, versions on load and the UUIDv7 ids of runs and
 * conversations. The store, commit groups and the reader are T23's. Nothing runs at import.
 */
export { type KindLoadRefusal, type KindRegistry, type KindRegistryOptions, type LoadedKind, type Retention, type Tier, extensionOwner, loadKindRegistry } from "./registry.js";
export { type Family, mustAudit, taxonomyOf } from "./taxonomy.js";
export { type AdmittedDraft, type AppendContext, CONTENT_FIELDS, PROVIDER_ID_FIELDS, checkJoinKeys, checkMetadataBody, schemaVersion, validateDraft, validateGroup } from "./append.js";
export { type DecodedEvent, SPEC_VERSIONS, type StateBlob, admitPersisted, admitStateBlob, decodeEvent } from "./versions.js";
export { isUuidV7, runIds, uuidv7 } from "./ids.js";
export { type ValidatingSinkConfig, type ValidatingSinkDeps, createValidatingSink } from "./sink.js";
