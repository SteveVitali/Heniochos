# ADR-190: The MAC masters, backup and restore, and the OQ-10 reading

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T50
- **Requirement ids:** REQ-SEC-435, REQ-PLAT-513, REQ-PLAT-312, REQ-PLAT-423 (shared decision SD-123; OQ-10)
- **Spec:** §8.2 (derived keys; backups); §3.4.2 as its 2026-11-12 erratum reads (X06: REQ-SEC-435's LV-04 MAC cell, code (d)); S4 §5.4–§5.5 and §5.7 (S4:939–:960, :980–:990); L5:273, :490; L6:322–:324, :659; §4.4 (the kits); ADR-101, ADR-140, ADR-189

## Context

SD-123 also gives this ticket the masters, with mint and verify. REQ-SEC-435 makes `grant-token` and `server-session` purpose-tagged masters in the keystore. Per-run `grant-token@1` roots and per-generation session keys derive from them by HKDF. Masters are never escrowed or exported, are wrapped under the KEK under `no-escrow`, and rotating one revokes everything derived from it. REQ-PLAT-513 asks for one custody mint and verify path with a fail-closed verification outage. REQ-PLAT-312 asks that a supported backup export exclude the masters and that a restore regenerate them.

L6:322 recommends that masters live in a root store separate from the exportable keys.db. The spec rows, as revised by O3, put them in the keystore, wrapped under the KEK, and the spec governs. OQ-10 (answered A) builds mint and verify with no C0 consumer.

## Decision

- **Masters.** Each master is a `keys` row of class `master`: subject the purpose, `scope_epoch` the master generation. It is wrapped under the KEK like any live row, so every ratchet re-wraps it. Custody creates one per purpose, generation 0, on first open (a T32 keys.db gains them then). The class rule refuses its release (`key_class_not_releasable`), and custody answers no export or root request (`custody_op_unknown`).
- **Derivation** (S4 §5.5). For `grant-token`, a run's root is `HKDF-SHA-256(M, salt = run id, info = "heniochos/grant-token@1/root/" ‖ master generation)`. For `server-session`, the key of a session generation is `HKDF(M, info = "heniochos/server-session/" ‖ generation)`. The tag is HMAC-SHA-256 under the derived key. Custody derives the key per call and zero-fills it, and the master too.
- **One mint and verify path.** `mac.mint(purpose, subject, data)` answers a `MacToken`: purpose, subject, master generation and tag, nothing else. `mac.verify(token, data)` answers `{ kind: 'verified' }` only on custody's verdict. A wrong purpose, subject or data refuses `mac_invalid`, a rotated or regenerated master refuses `master_rotated`, and any other answer refuses: an outage gives `custody_unavailable` and a malformed reply `custody_protocol`, so it never passes. `MAC_PURPOSES` is the closed set, and any other purpose refuses `mac_purpose_unknown`.
- **Rotation.** `mac.rotate(purpose)` writes generation g+1 and deletes every older master of that purpose under secure delete, then checkpoints. So every root, session key and token derived from the old master fails verification.
- **Backup export.** `backup.export(dest)` takes an absolute path outside both roots and never overwrites a file. It runs `VACUUM INTO` the destination, then, in that file, sets the rollback journal and secure delete, deletes every master row and runs `VACUUM`, so the file holds no master and never the KEK. The profile is `no-escrow`, and the masters are `excluded`.
- **Restore.** `backup.restore(file)` restores in place: it attaches the backup to the live database and, in one transaction, replaces the key rows with the backup's (masters excepted). It keeps the deletion journal, so a scope epoch with a receipt is never brought back. It regenerates both masters at a generation past every live one, so no token minted before the restore carries authority. A backup of a retired KEK epoch refuses `backup_epoch_retired`, because nothing in it unwraps without escrow. Restoring in place, rather than replacing the file, leaves other open connections consistent.
- **OQ-10, built with no consumer.** Mint, verify and rotation are built and tested at the custody and port seams. No C0 component consumes a MAC token. So REQ-SEC-435's LV-04 MAC cell is unscorable on LV-04 and never reported passed. Round-1 exit decides it, by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), as §3.4.2's erratum lists it beside the ten exit-decided rows (D-T50-3).
- **The kit.**
  - S3 runs T32's cases and T50's five port cases (`keystore.destroy`, `keystore.ratchet-copy`, `keystore.receipts`, `keystore.masters`, `keystore.backup-restore`), with the secret-path census added to `keystore.secrets`. Together they make REQ-PLAT-423's C0 custody tests.
  - S4 runs two-value effect tests for `dir`, `custodyDir`, `backup` and `provider`.
  - S6 runs one `lv08.*` scenario per port case through the live hook. Only the LV-08 leg supplies that hook (T107, T121), so a build context reports S6 not-run.

## Consequences

- A consumer of `grant-token@1` (C1) or of server sessions (U4, C1) verifies through custody only, and verification also checks the ledger's derivation and revocation records (REQ-SEC-436, C1).
- The masters' backup placement is explicit: in keys.db for live use, never in an export, and regenerated by every restore (L5:273). A raw machine backup that holds keys.db is escrow of the wrapped masters only together with the KEK, which is excluded.
- The in-process kit cases use one custody per port, so `keystore.receipts` shows `blocked` only over the custody child. The core-level fixture is `test/destroy.test.ts`.

## Alternatives considered

- **A separate master root store (L6:322).** It is superseded by REQ-SEC-435 as revised. A second store would also need its own ratchet and backup rules.
- **Verify by the current master only, without a generation in the token.** A rotated token would then refuse `mac_invalid`, the same as a forgery, so the typed reason `master_rotated` would be lost.
- **Restore by replacing the file.** It is unsafe with another connection open, as ADR-189 records.
- **Wire a consumer at C0 to score the LV-04 cell.** Out of scope under OQ-10 A.

## Revisit trigger

The first consumer of a MAC token lands (C1), or REQ-SEC-436's ledger-side derivation check is built. Or an escrow profile (C1) requires masters under a custody-only wrapping key, or round-1 exit decides REQ-SEC-435's cell.
