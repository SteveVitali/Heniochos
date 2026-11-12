# T50 — Destroy, ratchet, MAC roots; keystore kit

- **Sequence:** 51 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T23, T32
- **Run:** `implement-spec spec=docs/tickets/051_T50__destroy-ratchet-mac-roots-keystore-kit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1250 changed lines excl. generated/fixtures

## Goal

Complete the keystore's custody duties for C0 inside the custody module that T32 hosts. `destroy` uses secure delete, checkpointing and zero-fill. The KEK ratchet is crash-safe, so a pre-erasure copy cannot decrypt a destroyed scope. Destruction receipts are idempotent and their recovery distinguishes the completion states. Purpose-tagged MAC masters have mint and verify inside custody, never escrowed or exported, and a verification outage fails closed. Backup exports exclude the masters, and a restore regenerates their generations. The ticket also delivers the keystore conformance kit (S0–S4, with S6 on LV-08) and its docs page. Under OQ-10 the MAC mint and verify are built with no C0 consumer.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-PLAT-423](../2_canonical_spec.md#req-req-plat-423)
  - [§8.2](../2_canonical_spec.md#s8-2): [REQ-SEC-430](../2_canonical_spec.md#req-req-sec-430), [REQ-SEC-431](../2_canonical_spec.md#req-req-sec-431), [REQ-SEC-435](../2_canonical_spec.md#req-req-sec-435)
  - [§8.5](../2_canonical_spec.md#s8-5): [REQ-PLAT-513](../2_canonical_spec.md#req-req-plat-513), [REQ-PLAT-530](../2_canonical_spec.md#req-req-plat-530)
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-312](../2_canonical_spec.md#req-req-plat-312)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-108](../2_canonical_spec.md#req-req-scope-108)
- **Spec sections:** [§8.2](../2_canonical_spec.md#s8-2) section text above its table (custody, the KEK, destroy and ratchet, escrow profiles); [§2.6](../2_canonical_spec.md#s2-6) (the keystore as a separate database, excluded from ledger backups); [§2.5](../2_canonical_spec.md#s2-5) invariant 3 (encryption from the first write); [§3.4.2](../2_canonical_spec.md#s3-4-2), whose exit list carries REQ-SEC-435's LV-04 MAC cell (OQ-10, code d) beside the ten exit-decided rows since the 2026-11-12 erratum (`docs/2_canonical_spec_artifacts/a1-amendment-record.md` entry X06).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A1:692 (`docs/research/A1_inputs_and_obligations.md`)
  - L5:490 (`docs/design/L5_deployment_topologies.md`)
  - L6:659, :676 (`docs/design/L6_identity_auth.md`)
  - L7:817 (`docs/design/L7_test_strategy_ci.md`)
  - S4:1419, :1420, :1429 (`docs/design/S4_credentials_egress.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T19 (SD-048: the kit runner); T23 (SD-057: StoreScope and streams); T32 (SD-122: the custody child process, IPC, key hierarchy and AAD, custody report); T33 (first-write encryption under the erasure scope's key).

## In scope — deliverables

1. **Destroy.** The keystore file settings REQ-SEC-430 names; a scope's destroy removes its wrapped key, runs the checkpoint, and zero-fills the derived keys wherever they are held. (REQ-SEC-430)
2. **KEK ratchet.** Each erasure or batch ratchets the KEK: live rows re-wrapped under a new epoch, the old KEK deleted and zero-filled; crash recovery by the header epoch; a pre-erasure copy then cannot decrypt the destroyed scope. (REQ-SEC-431)
3. **Destruction receipts (SD-123).** Idempotent custody destruction receipts and ratchet evidence, with recovery distinguishing applied, blocked, escrow-pending and boundary-qualified completion; the extended `ledger.erasure.applied` fields. (REQ-PLAT-530)
4. **MAC roots (SD-123).** Purpose-tagged masters (`grant-token`, `server-session`) in the keystore, HKDF-derived per-run and per-generation keys, never escrowed or exported, wrapped under the KEK under `no-escrow`; one custody mint and verify path with purpose-separated roots and explicit backup placement; a verification outage fails closed; a master's rotation revoking everything derived from it, as REQ-SEC-435 states. Built with no C0 token consumer (OQ-10). (REQ-SEC-435, REQ-PLAT-513)
5. **Backups and restore.** Supported backup exports exclude the session and grant masters; a restore regenerates their generations so pre-restore tokens carry no authority. (REQ-PLAT-312)
6. **Retention and erasure clause map.** For REQ-SCOPE-108's clauses, the implementing ticket and evidence: content keyed apart from envelopes so it can be crypto-erased (T33, and this ticket's destroy), retention defaults (T84), redaction before export (T71). (REQ-SCOPE-108)
7. **Keystore kit and docs page.** The `keystore` kit at S0–S4 on T19's runner, with the S6 live-leg stage on LV-08, covering the custody tests REQ-PLAT-423 lists that are C0 (first-write encryption, secret-path census, ratchet, copy and WAL scans, backup exclusion, restore of masters); the docs page. (REQ-PLAT-423)

## Out of scope

- The custody child process, IPC and key hierarchy: T32. Content encryption at first write: T33. The broker module of the sidecar: T59.
- Ledger erasure, redaction and export: T71. The erase coordinator: T83. Retention defaults and the generation gate: T84.
- Any consumer of the MAC tokens (none at C0; OQ-10). Escrow profiles `recovery-key` and `kms` and CA teardown with escrow residuals (C1); the C1 slices of REQ-PLAT-312, -423, -513, -530, REQ-SCOPE-108 and REQ-SEC-435 (hand-off §5.1).
- The live closures: LV-08 (T107 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — The keystore file opens with the REQ-SEC-430 settings (pragma read-back test); after a destroy, a byte scan of `keys.db`, WAL and shm finds no copy of the scope's wrapped key, and the derived-key buffers held in memory are zero-filled (test hook). (REQ-SEC-430) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — After an erasure the KEK epoch advances and live rows decrypt under the new epoch; a copy of the keystore taken before the erasure cannot decrypt the destroyed scope; a crash injected at each ratchet step recovers by the header epoch with no key loss. (REQ-SEC-431) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Repeating a destruction returns the same receipt; recovery after a crash reports applied, blocked, escrow-pending or boundary-qualified correctly for one fixture each; `ledger.erasure.applied` carries the extended fields. (REQ-PLAT-530) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Masters exist per purpose and never leave custody (an export attempt is refused); derived keys differ by purpose and run; mint and verify run only inside custody; with custody unreachable, verify fails closed with a typed reason; after a master is rotated, every per-run root, per-generation key and token derived from the old master fails verification. (REQ-SEC-435, REQ-PLAT-513) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A supported backup export contains no master (byte scan); after restore, a token minted before the backup fails verification. (REQ-PLAT-312) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The PR records the REQ-SCOPE-108 clause map of deliverable 6; this ticket's clause (crypto-erasure of content keyed apart from envelopes) is tested by destroying a scope and showing its content no longer decrypts while the chain still verifies. (REQ-SCOPE-108) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The keystore kit passes S0–S4 on T19's runner, with each C0 custody test of REQ-PLAT-423 present; the S6 stage is wired for LV-08; the docs page exists. (REQ-PLAT-423) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the HOST rows REQ-PLAT-312, -423, -513, -530 on LV-08 at GATE-LIVE-0 and GATE-LIVE-1 (T107; T121), and REQ-SCOPE-108, REQ-SEC-430 and -431 on LV-08 at GATE-LIVE-1 (T121), each bound to the composed run's build and stores (SR-03). REQ-SEC-435 owes no LV-04 closure: its MAC cell is decided at round-1 exit and recorded unscorable on LV-04 (AC9). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — OQ-10 (answered A): no C0 component consumes a MAC token, so REQ-SEC-435's LV-04 MAC cell is unscorable on LV-04, never reported passed. [§3.4.2](../2_canonical_spec.md#s3-4-2), as its 2026-11-12 erratum reads (record entry X06), lists the cell beside the ten exit-decided rows (code d: no C0 consumer), and round-1 exit decides it by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)). The PR and the `BUILD_INDEX.md` row say so. (REQ-SEC-435) *(deterministic · layer: engineered)*
- [ ] AC10 — ADRs: SD-123, and the OQ-10 build-with-no-consumer reading. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-PLAT-312
REQ-PLAT-423
REQ-PLAT-513
REQ-PLAT-530
REQ-SCOPE-108
REQ-SEC-430
REQ-SEC-431
REQ-SEC-435

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (encryption from the first write; fail-closed verification), **one ledger identity** (the keystore is a separate database excluded from ledger backups), **secrets**, **library of parts** (`keystore` is standalone-required with its own kit), **live-first acceptance** (an unscorable cell is never passed), **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-123 destroy, ratchet, destruction receipt; masters with mac and verify; extended ledger.erasure.applied fields.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-048 (T19); SD-057 (T23); SD-122 (T32).
- **Anchors to re-confirm at build time:** S4:1419, :1420, :1429; L5:490; L6:659, :676; L7:817; A1:692.
- **Size:** at 1250 lines this ticket sits at the ceiling (the plan keeps AUTH-14 whole). If it overflows at build time the split is the coordinator's, through the plan.
- **Open questions and gaps:**
  - OQ-10 (answered A, no amendment; gap MAP-AUTH G1): the MAC mint and verify are built with no C0 consumer; the LV-04 cell is unscorable and decided at round-1 exit, as the §3.4.2 erratum lists it (AC9).
