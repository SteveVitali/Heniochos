# @heniochos/keystore

The keystore part holds the keys that encrypt captured content, the secrets a run uses and the masters
its MAC tokens derive from. It provides:
- `createKeystore`, the `Keystore` port of `@heniochos/contracts/authority` for one content writer;
- the custody module `serveCustody`, which runs inside the one custody and broker child process, and an
  in-process standalone mode for adopters without that child;
- the C0 `kek-file` provider over its own key database, the key hierarchy and the release rule;
- the custody report and first-write evidence;
- destroy with the KEK ratchet, its crash recovery and its destruction receipts;
- the purpose-tagged MAC masters, with mint and verify in custody;
- a backup export without the masters, and a restore that regenerates them.

The one dependency is `@heniochos/contracts`.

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

Inside the custody and broker child, the broker module reads a bound secret in that process only, and
no frame carries the value back:
- `custodySecretSource(server)` reads a secret stored through `secrets.put` from the custody module
  `server` this process serves. No custody request reaches it. Before the keystore client's first frame
  opens custody, it refuses `custody_locked`.
- `holdImportedSecrets(channel)` holds the values a composition imports from its environment at broker
  start, which read with custody `env-import`, a lower-assurance development source. It zero-fills them
  when the channel goes.

Each read hands back a fresh copy, which the broker owns and zero-fills.

## The custody report and first-write evidence

`custody()` gives the record each run states: the placement, the provider per key class, the escrow
profile, the KEK epoch, the two roots as `ProtectedRoot`s (the platform's own backup exclusion is
`unobserved` until a platform leg observes it) and `ledgerBackup`. That verdict is `unverified` until
`checkBackupSet({ files })` has checked a ledger and blob backup set by path, by file identity and by
content (an identical copy); then it is `verified`, or `violated` when the set holds `keys.db` or the
KEK in any of those ways. It is never inferred from where the files lie.

`firstWriteEvidence(sealed)` turns a sealed result into a durable record: the opaque keyed ref, the
cipher, the format and the ciphertext's `sha256` digest, never a hash of the content itself.

## Destroy and the KEK ratchet

`keys.db` opens with `secure_delete=ON` and in WAL mode, and custody reads both settings back on its own
connection. A table that is not the keystore's own, such as an FTS shadow table, refuses the open
`keystore_settings_unenforced`.

`destroyKeys(freeze)` takes a contracts `ScopeFreeze` and works in this order:
1. The port first zero-fills its own copies of the scope epoch's data and MAC keys and ends their
   leases.
2. Custody deletes the wrapped scope key and records the destruction receipt in the same transaction,
   then checkpoints with `wal_checkpoint(TRUNCATE)`.
3. Custody ratchets the KEK. It writes `kek-<e+1>.pending` inside the write lock, then re-wraps every
   live row (scope keys, secrets and masters) and moves the header to epoch e+1 in one transaction. It
   promotes the pending KEK, then overwrites, unlinks and zero-fills the old KEK.

After that, a copy of `keys.db` taken before the erasure needs a KEK that exists nowhere. Reading or
sealing in the scope epoch again refuses `scope_destroyed`.

A crash at any step recovers by the header epoch when custody next opens. A pending KEK of the header's
epoch was committed, so it is promoted. One of the next epoch's was never committed, so it is retired,
as is any older KEK. A committed KEK newer than the header is never touched, and no live key is lost.
`ratchet()` runs one ratchet on its own.

In the custody child, a destroy is `blocked` while another holder still holds the scope's keys, and a
new release for the scope then refuses `scope_frozen`. Holders are counted per custody, and in the
in-process mode each port is its own custody. The erase coordinator's freeze and quiescence stop the
other holders first.

## Destruction receipts

The receipt (`DestructionReceipt`) is fixed by the first call for a scope epoch, so a repeat returns
the same receipt. A repeat also completes a ratchet that a crash interrupted. `receipt(freeze)` reads it
after a restart. Its `status` is one of `RECEIPT_STATUSES`:
- `blocked`: a holder held the keys, and nothing was destroyed.
- `applied`: the key is destroyed, and the ratchet is still pending.
- `escrow-pending`: the ratchet is done, but the last ledger-backup check is `unverified` or
  `violated`, so an old KEK may be reachable outside custody.
- `boundary-qualified`: the backup set is verified, but the platform's own exclusion of the roots is
  unobserved, so completion holds for the custody boundary only.

`residuals` names what still withholds `complete`, and `digest` covers the destruction facts.
`erasureAppliedBody(receipt, { reason, by })` gives the `ledger.erasure.applied` body that the ledger
appends. It carries S4's `state`, `escrowPending` and `kekEpoch`, and REQ-PLAT-530's completion,
receipt digest, ratchet epochs and residuals. A blocked receipt has none (`erasure_not_applied`).

`destroy(freeze, { evidence })` is the contracts port. It answers with the all-holder and
effective-key proof, built from the caller's `DestructionEvidence`: each holder's stop and release
records, the observed root exclusion, and a recorder that commits the receipt. Without evidence it
destroys nothing and refuses `destruction_evidence_required`. It also refuses
`root_exclusion_unobserved`, `destruction_holders_unproven`, `scope_in_use` and `ratchet_pending`.

## MAC masters

`keys.db` holds one master per purpose in `MAC_PURPOSES` (`grant-token`, `server-session`). Each is
wrapped under the KEK, re-wrapped by every ratchet, and never released, escrowed or exported.
`mac.mint(purpose, subject, data)` derives the key in custody and returns only a `MacToken`: the
purpose, the subject, the master generation and the HMAC-SHA-256 tag. For `grant-token` the key is
the subject run's root, and for `server-session` it is the key of the generation the subject names.

`mac.verify(token, data)` answers `verified` only when custody verifies the tag. A wrong purpose,
subject or data refuses `mac_invalid`, a rotated master refuses `master_rotated`, and an unreachable
custody refuses `custody_unavailable`: verification fails closed. `mac.rotate(purpose)` makes a new
generation and deletes the old master, which revokes every root, key and token it derived. No C0
component consumes these tokens yet.

## Backup and restore

The backup profile is `no-escrow`. `backup.export(dest)` writes a copy of `keys.db` to an absolute
path outside both roots. The copy has the masters deleted under secure delete and is rebuilt, and it
never holds the KEK. The export refuses `backup_destination_invalid` and `backup_destination_exists`.

`backup.restore(file)` restores the backup's rows inside the live database. A scope epoch with a
destruction receipt is never brought back. Both masters are regenerated at a new generation, so no
token minted before the restore carries authority. A backup from a KEK epoch the ratchet has since
retired cannot be restored (`backup_epoch_retired`), because nothing in it unwraps.

## Conformance kit

`test/kit.ts` runs on the testkit runner. S2 is the bare-loop adoption. S3 runs every case: T32's port
cases and REQ-PLAT-423's C0 custody tests (first-write encryption, the secret-path census, the
ratchet with its copy and WAL scans, backup exclusion and the restore of masters). S4 runs a two-value
effect test for each root and each C0 refusal knob. S6 is wired for the LV-08 leg on the operator's
host. Without that leg's live hook, S6 is not-run, never a pass.
