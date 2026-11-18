# @heniochos/keystore

The keystore part holds the keys that encrypt captured content and the secrets a run uses. This first
slice is its custody core: `createKeystore`, the `Keystore` port of `@heniochos/contracts/authority`
for one content writer; the custody module `serveCustody`, which runs inside the one custody and broker
child process; an in-process standalone mode for adopters without that child; the C0 `kek-file`
provider over its own key database; the key hierarchy; the release rule; the custody report; and
first-write evidence. The one dependency is `@heniochos/contracts`. Destroy, the KEK ratchet, the MAC
masters, backup export and restore, and the full docs page come with a later slice.

This package contains no third-party proprietary material.

## Placements

`createKeystore(config, deps)` follows the construction convention: it checks the configuration and
refuses at once with a typed code, and does no I/O; the first call opens custody.

- `custody: 'in-process'` (the default) runs custody in the adopter's own process. The custody report
  records `placement: 'in-process'`.
- `custody: 'sidecar'` reaches the custody child over `deps.channel`, an IPC channel with Node's
  `advanced` serialization. In the child, `serveCustody(process)` answers every frame tagged
  `KEYSTORE_CHANNEL`, so the broker module can share the channel. The keystore's roots arrive as the
  client's first frame, never as an argument or an environment variable. A call custody does not
  answer within `callTimeoutMs` refuses `custody_unavailable`, and when the channel goes, every later
  call refuses and every key the port held is zero-filled.

Either way, the port seals and opens in the content writer's process with the data and MAC keys of the
one scope it writes, so custody never sees plaintext and no other key reaches the writer.

## The `kek-file` provider and `keys.db`

`config.dir` holds `keys.db`, a SQLite database of its own (never the ledger store), and
`config.custodyDir` holds the KEK, `kek-<epoch>.key`. Both directories are 0700 and their files 0600; a
root that others can reach refuses `custody_root_unprotected`. The two roots lie apart
(`custody_root_overlap`) and outside every `workloadRoots` entry (`custody_root_in_workload`). On first
use the keystore writes a header row (KEK epoch 0, `kek-file`, `no-escrow`) and the KEK; a KEK with no
header is never overwritten (`custody_state_conflict`), and a missing KEK refuses every call
(`custody_unavailable`).

Only `kek-file` is admitted. `macos-keychain` is refused `custody_provider_not_admitted`: the macOS
file-based login keychain is no custody provider. `secret-service`, `windows-dpapi` and `kms` are C1, and
`env-import` cannot hold the KEK (`custody_class_restricted`). The backup profile is `no-escrow`;
`os-backup` does not exist, and `recovery-key` and `kms` are C1 opt-ins, all refused
`backup_profile_not_admitted`. `CUSTODY_PROVIDERS`, `BACKUP_PROFILES` and `KEY_CLASSES` state the
vocabulary.

## The key hierarchy

The KEK (256 bits, by epoch) wraps each scope key and each secret with AES-256-GCM, a random 96-bit
nonce, and associated data binding the row id, class, subject and KEK epoch. HKDF-SHA-256 derives a
scope's data key and MAC key from its scope key, with the purpose, the scope and its epoch in `info`.
`seal` encrypts with the data key under AES-256-GCM, with the `ContentRef` as associated data, and the
ref's digest is HMAC-SHA-256 of the plaintext under the MAC key (`SEALED_FORMAT`). Opening checks the
tag and the keyed digest (`content_open_failed`, `content_digest_mismatch`). The KEK is written only to
its own file in the custody directory.

## Releasing keys

`scopeKeys({ scope, epoch })` gives the writer its current scope's data and MAC keys (`ScopeKeys`); its
`close` zero-fills both buffers and ends the lease. A writer holds one scope at a time
(`scope_not_current`), at that scope's current epoch only (`scope_epoch_not_current`). Any other holder
names itself as `recipient` and brings a `ContentRelease`: a recorded `plaintext:true` decision for that
recipient on an immutable selection whose digest pins its items, all in the requested scope and epoch.
Without one the request refuses `release_decision_required`, and with a wrong one
`release_recipient_mismatch`, `release_selection_mutable`, `release_selection_unpinned`,
`release_scope_mismatch` or `release_invalid`. The KEK, the scope keys themselves, secrets and masters
never leave custody (`key_class_not_releasable`), and custody answers a closed set of requests
(`custody_op_unknown`).

## Secrets

`secrets.put(name, value)` takes the value as a byte stream, such as `process.stdin` or a terminal
prompt's input, wraps it under the KEK and zero-fills what it read; nothing passes a secret as a
command-line argument. `secrets.has` and `secrets.remove` answer by name. No method returns a secret's
value.

## The custody report and first-write evidence

`custody()` gives the record each run states: the placement, the provider per key class, the escrow
profile, the KEK epoch, the two roots as `ProtectedRoot`s (the platform's own backup exclusion is
`unobserved` until a platform leg observes it) and `ledgerBackup`. That verdict is `unverified` until
`checkBackupSet({ files })` has checked a ledger and blob backup set by path, by file identity and by
content (an identical copy); then it is `verified`, or `violated` when the set holds `keys.db` or the
KEK in any of those ways. It is never inferred from where the files lie.

`firstWriteEvidence(sealed)` turns a sealed result into a durable record: the opaque keyed ref, the
cipher, the format and the ciphertext's `sha256` digest, never a hash of the content itself.

`destroy` refuses `destroy_not_supported` in this slice.
