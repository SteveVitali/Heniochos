# T32 — Keystore custody module of the sidecar

- **Sequence:** 33 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T19
- **Run:** `implement-spec spec=docs/tickets/033_T32__keystore-custody-module-of-the-sidecar.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1180 changed lines excl. generated/fixtures

## Goal

Build the `keystore` part's custody core: `createKeystore`, the custody module of the one custody+broker sidecar child process (S4:890) together with an in-process standalone mode for adopters, the C0 `kek-file` provider over its own protected key database (`keys.db`, separate from the ledger store and excluded from its backups), the key hierarchy from KEK to wrapped scope keys to HKDF-derived data and MAC keys with AAD, `scopeKeys` releasing only the current scope's keys to the orchestrator's content writer and only on the content-release decision, the per-run custody report, the no-secret-in-argv rule, and the encrypted-from-first-write evidence the legs read.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-930](../2_canonical_spec.md#req-req-arch-930)
  - [§8.2](../2_canonical_spec.md#s8-2): [REQ-SEC-429](../2_canonical_spec.md#req-req-sec-429), [REQ-SEC-432](../2_canonical_spec.md#req-req-sec-432), [REQ-SEC-433](../2_canonical_spec.md#req-req-sec-433), [REQ-SEC-434](../2_canonical_spec.md#req-req-sec-434), [REQ-SEC-437](../2_canonical_spec.md#req-req-sec-437), [REQ-SEC-708](../2_canonical_spec.md#req-req-sec-708)
  - [§8.5](../2_canonical_spec.md#s8-5): [REQ-PLAT-517](../2_canonical_spec.md#req-req-plat-517)
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-311](../2_canonical_spec.md#req-req-plat-311)
- **Spec sections:** [§8.2](../2_canonical_spec.md#s8-2) section text above its table (responsibility, standalone adoption, tiers, normative anchors); [§8.5](../2_canonical_spec.md#s8-5) section text above its table; [§2.6](../2_canonical_spec.md#s2-6) (D2: the keystore is a separate database excluded from ledger backups); [§2.5](../2_canonical_spec.md#s2-5) invariant 3 (encryption from the first write); [§13.4](../2_canonical_spec.md#s13-4), REQ-PLAT-311's row.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L5:489 (`docs/design/L5_deployment_topologies.md`)
  - L6:663 (`docs/design/L6_identity_auth.md`)
  - S4:941, :1418, :1421, :1427, :1428, :1431 (`docs/design/S4_credentials_egress.md`)
  - S5:457 (`docs/design/S5_injection_ifc.md`)
  - X3:1676 (`docs/design/X3_architecture_and_g2_readout.md`)
  - X3r1:489 (`docs/design/X3r1_readout_repair.md`)
  - S4 Part S4-C key custody, S4:877 onward (§5.1 responsibility and boundary; §5.2 the key hierarchy); S4:314 and :890 (one custody+broker sidecar) (`docs/design/S4_credentials_egress.md`)
- **Hand-off:** [§4.7](../decomposition-prompt.md#inv-secrets) (secrets never in argv, logs or tracked files).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T3 (SD-025 `keyedDigest`; fake-credential fixtures); T10 (SD-176 the spawn-environment contract the custody child is launched under); T11 (SD-036 content, erasure and `Keystore` port types; SD-181 the content-release decision); T16 (SD-015); T18 (SD-047 bare loop and fakes); T19 (the kit runner for the keystore kit cases).

## In scope — deliverables

1. **Package, factory and modes (SD-122).** The `keystore` package (its own package, Q22-7a A) with `createKeystore` behind the `Keystore` port; the custody module that runs inside the one custody+broker sidecar child process, reached over IPC, and an in-process standalone mode for adopters without the sidecar; keys living only in the keystore and custody process, a run process holding only its own scope's data key. (REQ-ARCH-930)
2. **`kek-file` custody and backup profile.** The C0 custody provider `kek-file`: the dedicated protected key database (`keys.db`), excluded from ledger and blob backups, recording the epoch for the KEK ratchet; no `macos-keychain` provider and no `os-backup` profile; the backup profile recorded as `no-escrow` with the KEK excluded from backups; each run recording the provider per key class, the escrow profile and the epoch; keys and custody roots placed outside workload access, with verified backup exclusion reported as such and never inferred from location. (REQ-SEC-433, REQ-SEC-432, REQ-PLAT-311)
3. **Key hierarchy.** The three-level hierarchy REQ-SEC-429 fixes (per-epoch KEK held in custody, then wrapped scope keys, then HKDF data and MAC keys), with AAD binding; secrets and `no-escrow` masters wrapped under the KEK; the KEK kept out of all six places REQ-SEC-429 lists (the keystore file and ledger store among them). (REQ-SEC-429)
4. **`scopeKeys` and release.** The orchestrator's content writer receives only the current scope's data and MAC keys, as buffers zero-filled on close; the KEK, other scopes' keys, secrets and masters stay in custody; key release only on the content-release decision type (recipient-bound `plaintext:true` on an immutable selection); runtime secrets kept out of identity APIs, with provider-custody class restrictions applied. (REQ-SEC-434, REQ-PLAT-517)
5. **Custody report, argv rule and first-write evidence.** A per-run custody report; no secret value passed as a command-line argument by any keystore path (secrets enter by terminal prompt or stdin); encrypted-from-first-write evidence and opaque references in durable metadata, with no raw canaries, secrets or low-entropy content hashes. (REQ-SEC-437, REQ-SEC-708)
6. **Keystore kit cases** for the above, for T50's keystore kit.

## Out of scope

- Destroy and secure delete, the crash-safe KEK ratchet operation, destruction receipts, purpose-tagged masters with MAC mint and verify, and the keystore kit S0–S4 with its docs page: T50.
- The content store and AES-256-GCM first-write encryption through this port: T33. The broker module of the sidecar: T59. The sidecar entry point and the composition invariant (gap MAP-MC G7): T94. Labels and content release decisions at runtime: T70.
- C1 slices: `recovery-key` and `kms` escrow and `escrowPending` erasure semantics, the `secret-service`, `windows-dpapi` and `kms` providers, the `process-env` residual disclosure (REQ-PLAT-517), and REQ-PLAT-311's other topologies.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-05 (T104; T121), LV-08 HOST (T107 at GATE-LIVE-0 model-free; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — `createKeystore` follows the factory convention; the custody module answers over IPC when run as a child process, and the in-process standalone mode passes the same port tests; a run-process fixture holds only its own scope data key (memory inspection of the fixture's key handles). (REQ-ARCH-930) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `keys.db` is a separate database file; a backup-set fixture of the ledger and blob stores excludes it, and the custody report states verified exclusion only after checking the backup set, reporting unverified rather than inferring it from the path. (REQ-SEC-433, REQ-PLAT-311) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Selecting `macos-keychain` or `os-backup` is refused with a typed reason; the default profile is `no-escrow`; the run record carries the provider per key class, the escrow profile and the epoch. (REQ-SEC-433, REQ-SEC-432) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Hierarchy tests: a wrapped scope key unwraps only under its epoch's KEK and its AAD; HKDF-derived data and MAC keys differ and are deterministic for one scope key; a scan of `keys.db`, the ledger store, emitted events, exports, logs and sandbox-readable paths in a fixture run finds no KEK bytes. (REQ-SEC-429) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `scopeKeys` returns only the current scope's data and MAC keys, and their buffers are zero-filled after close; a request for another scope's key, the KEK, a secret or a master is refused; key release without a content-release decision, or with one for a different recipient or a mutable selection, is refused; no identity API returns a runtime secret. (REQ-SEC-434, REQ-PLAT-517) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — An argv scan of every process the keystore path spawns in a fixture run shows no secret value (T3's fake credentials); secrets enter through stdin. (REQ-SEC-437) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Durable metadata from a fixture capture carries encrypted-from-first-write evidence and opaque references only; a scan finds no canary, secret or low-entropy content hash in it. (REQ-SEC-708) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-708 on LV-01 (T101, three cases; T121, all cases); REQ-ARCH-930, REQ-PLAT-517, REQ-SEC-434 and -437 on LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-PLAT-311 on LV-08 HOST at GATE-LIVE-0 (T107) and GATE-LIVE-1 (T121), and REQ-SEC-429, -432 and -433 on LV-08 HOST at GATE-LIVE-1 (T121), each bound to the composed run's build and stores. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADR: SD-122 (the keystore port host: custody child process, IPC, key hierarchy and AAD, custody report), including the in-process standalone mode. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-930
REQ-PLAT-311
REQ-PLAT-517
REQ-SEC-429
REQ-SEC-432
REQ-SEC-433
REQ-SEC-434
REQ-SEC-437
REQ-SEC-708

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (the keystore is a separate database, excluded from ledger backups), **enforced safety by default** (encryption from the first write; plaintext release only on a recorded decision), **secrets** (never in argv, logs or tracked files), **library of parts** (`keystore` standalone-required, adoptable without the kernel), **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (recorded in an ADR): SD-122 the keystore port host.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-025, SD-026 (T3); SD-176 (T10); SD-036, SD-181 (T11); SD-015 (T16); SD-047 (T18).
- **Anchors to re-confirm at build time:** S4:1418–1431, S4:314, :890, :941 and :965; S4 Part S4-C; X3:1676; L5:489; L6:663; S5:457; X3r1:489.
- **Open questions and gaps:**
  - Gaps MAP-MC G1 and MAP-AUTH R9 (settled by the adopted contracts S4:314 and :890 with REQ-SEC-418, -400 and -434): one custody+broker sidecar child process; this ticket and T59 are its modules, and T94 owns the entry point.
  - Gap MAP-MC G7 (class 2): a composition invariant; this ticket and T59 hold their halves, verified in T94.
  - Gap MAP-AUTH R4 (settled): the revised rows remove `macos-keychain` and `os-backup` at C0.
  - No open question touches this ticket.
