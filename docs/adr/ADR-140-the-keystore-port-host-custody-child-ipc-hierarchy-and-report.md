# ADR-140: The keystore port host — custody child, IPC, key hierarchy and AAD, custody report

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T32
- **Requirement ids:** REQ-ARCH-930, REQ-SEC-429, REQ-SEC-432, REQ-SEC-433, REQ-SEC-434, REQ-SEC-437, REQ-SEC-708, REQ-PLAT-311, REQ-PLAT-517 (shared decision SD-122)
- **Spec:** §8.2 (custody process, macOS, backups, standalone adoption), §8.5 (REQ-PLAT-517 in `keystore`), §2.6 D2, §2.5 invariant 3, §13.4 (REQ-PLAT-311); S4 §5.1–§5.7 (S4:877–996), S4:314, S4:890; X3:1676; X3r1:489; L5:489; L6:663; S5:457

## Context

SD-122 asks for the host of contracts' `Keystore` port (`seal`, `open`, `destroy`, `close`, ADR-058): the custody module that runs inside the one custody and broker child process (S4:314, :890; T94 owns its entry point and T59 the broker module), an in-process standalone mode for adopters without that child (§8.2), the key hierarchy with its associated data, and the custody report. REQ-SEC-434 keeps captured-content encryption in the orchestrator's content writer, holding only the current scope's keys, while the KEK, other scopes' keys, secrets and masters live in custody. REQ-SEC-433 and -432, as O3 revised them, leave `kek-file` the only C0 provider and `no-escrow` the only C0 profile. REQ-PLAT-311 forbids inferring backup exclusion from location. The factory convention (REQ-DX-131) forbids reading the environment, and the plain-library check runs a kit's construction with no filesystem of its own.

## Decision

- **One dispatcher, two placements.** The custody core answers a closed set of requests (`keys`, `return`, `secret.put`, `secret.has`, `secret.remove`, `custody`, `backup.check`), and an unlisted one refuses `custody_op_unknown`. With `custody: 'in-process'` the port calls it directly. With `custody: 'sidecar'` it reaches it over the child's IPC channel (`deps.channel`, Node's `advanced` serialization), where `serveCustody(channel)` answers frames tagged `heniochos/keystore@1`, so T59's broker module can share the channel. The roots arrive in the client's first frame, never in argv or the environment. A call is bounded by `callTimeoutMs` (default 15 s). When the channel goes, every later call refuses `custody_unavailable` and every key the port held is zero-filled. The report records the placement.
- **The port seals and opens in the writer's process.** `createKeystore` gives one content writer the port. It takes its current scope's data and MAC keys once (a lease) and seals and opens locally, so plaintext never reaches custody and only those two keys reach the writer. Custody zero-fills its copy of a released pair once the frame is written. A client zero-fills a reply that arrives after its call timed out. `close` zero-fills every pair the port received.
- **`kek-file` and `keys.db`.** `config.dir` (0700) holds `keys.db`, a SQLite database of its own (`secure_delete=ON`, WAL). It has a header row (KEK epoch, provider, profile) and rows `(id, class, subject, scope_epoch, kek_epoch, wrapped, state, created)`. `config.custodyDir` (0700) holds `kek-<epoch>.key` (0600, 32 bytes, written with `O_EXCL` and fsynced), which is the only place the KEK is written. The two roots must lie apart and outside every `workloadRoots` entry. A root others can reach, a missing KEK, and a KEK with no header refuse with typed codes, and a KEK is never overwritten.
- **Hierarchy and associated data.** The KEK wraps each scope key and secret with AES-256-GCM, a random 96-bit nonce, and AAD that is the JCS of `{ domain, id, class, subject, epoch }` (the row id, class, subject and KEK epoch). A scope key's subject is the JCS of its store scope and erasure scope; its epoch is the erasure scope's epoch. HKDF-SHA-256 derives the data and MAC keys with a fixed salt and with the purpose, subject and epoch in `info`. Content is `0x01 ‖ nonce ‖ ciphertext ‖ tag` (`heniochos/keystore/sealed@1`) under the data key, with AAD the JCS of the `ContentRef`. The ref's digest is HMAC-SHA-256 of the plaintext under the MAC key (REQ-RUN-208's captured form).
- **Configuration refusals at construction, I/O at first use.** `createKeystore` validates and refuses: `custody_provider_not_admitted` (`macos-keychain`, the C1 providers, unknown names), `custody_class_restricted` (`env-import` cannot hold the KEK), `backup_profile_not_admitted` (`os-backup`, `recovery-key`, `kms`), `custody_root_overlap` and `custody_root_in_workload`. It touches no file. Relative roots resolve against the working directory at construction.
- **The custody report.** `CustodyReport` (a `keystore` type) has the placement, the provider per key class (`kek`, `scope-key`, `secret`, `master`, all `kek-file`), `escrow: 'no-escrow'`, the KEK epoch, the two roots as contracts' `ProtectedRoot` (platform exclusion `unobserved`), and `ledgerBackup`. That verdict is `unverified` until `checkBackupSet` checks a ledger and blob backup set by realpath containment, by file identity (device and inode) and by content digest (an identical copy). It is then `verified`, or `violated` with a count, and a listed path that cannot be read makes it `unverified` again.
- **First-write evidence.** `firstWriteEvidence(sealed)` gives `{ kind: 'encrypted-from-first-write', ref, cipher, format, sealed }`, where `sealed` is the ciphertext's `sha256`. It is opaque and keyed, and never a hash of the content.
- **`destroy`** refuses `destroy_not_supported` until T50.

## Consequences

- T33's content store calls `seal` and `open` with the conversation scope's current epoch. T50 adds destroy, the ratchet and its crash recovery by the header epoch, the MAC masters (class `master`, already refused for release), the REQ-SEC-430 read-back and checkpoints, and the kit's S4. T59 shares the channel. T94's entry point calls `serveCustody(process)` beside the broker module. T60 records the report inside `secrets.bindings.bound` and registers its schema in `contracts` then.
- The platform's own backup exclusion (Time Machine and the like) is not marked or observed here. The roots say `unobserved` until LV-08 HOST observes it (D-T11-3, D-T32-4).
- In the in-process mode the adopter's process also holds the KEK, as S4 §5.1 allows for standalone adopters. The report says so.

## Alternatives considered

- **Seal and open inside custody.** This would send plaintext to the custody process, against REQ-SEC-434's encryptor placement.
- **The custody report as a `contracts` schema now.** No C0 seam carries it yet, and its consumer, T60's `secrets.bindings.bound`, registers the run-header record. A schema now would fix a shape before its consumer exists.
- **`openKeystore` with I/O at construction.** The kit's construction and refusal stages would create files under paths the kit cannot own, and the contract names `createKeystore`.
- **One root for `keys.db` and the KEK.** A copy of the keystore directory would carry the KEK, which is escrow.

## Revisit trigger

T50 needs a header field or row state this schema lacks, or a ratchet that changes the KEK file's naming. Another trigger is a platform that proves backup exclusion by a marker the custody root must set, or a consumer that needs the custody report as a `contracts` record before T60.
