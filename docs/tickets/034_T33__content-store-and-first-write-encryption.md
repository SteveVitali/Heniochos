# T33 — Content store and first-write encryption

- **Sequence:** 34 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T24, T27, T32
- **Run:** `implement-spec spec=docs/tickets/034_T33__content-store-and-first-write-encryption.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1170 changed lines excl. generated/fixtures

## Goal

Build the ledger's content store: `ArtifactRef` and `ContentResult`, the per-kind inline cap with metadata-only event bodies, structural versus captured content classes with their digest forms, AES-256-GCM encryption of captured content under its erasure scope's data key from the first write (through the `Keystore` port hosted by T32), request bodies as ordered chunks plus a manifest whose digest is the request digest, blob dedupe only on digests a committed append confirmed, and the capture-time credential redactor seam. Under Amendment 1 (A-18), REQ-RUN-210's reasoning clause is a later slice; the row closes on its other clauses.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-RUN-108](../2_canonical_spec.md#req-req-run-108), [REQ-RUN-208](../2_canonical_spec.md#req-req-run-208), [REQ-RUN-210](../2_canonical_spec.md#req-req-run-210), [REQ-RUN-218](../2_canonical_spec.md#req-req-run-218), [REQ-RUN-219](../2_canonical_spec.md#req-req-run-219), [REQ-RUN-220](../2_canonical_spec.md#req-req-run-220), [REQ-RUN-221](../2_canonical_spec.md#req-req-run-221), [REQ-RUN-224](../2_canonical_spec.md#req-req-run-224), [REQ-RUN-226](../2_canonical_spec.md#req-req-run-226), [REQ-RUN-229](../2_canonical_spec.md#req-req-run-229)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-320](../2_canonical_spec.md#req-req-scope-320)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) section text above its table; [§2.5](../2_canonical_spec.md#s2-5) invariant 3 (encryption from the first write).
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R43b/R43a (REQ-RUN-210), item A-18 (OQ-20).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - R2:966, :968, :976, :977, :980, :981, :984, :986, :989 (`docs/design/R2_ledger_design.md`)
  - R1:847 (`docs/research/R1_ledger_prior_art.md`)
  - A4:587 (`docs/research/A4_prior_program_lessons.md`)
  - R2:637–681 (the content store and the `Keystore` port)
- **Hand-off:** `docs/decomposition-prompt.md` [§4.9](../decomposition-prompt.md#settled-wording) (REQ-RUN-220's open-question wording is settled by Q-48: encrypted from the first write, never plaintext).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-SCOPE-320).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026, `canonicalize` and `digest`; SD-175 the credential-pattern set and fake-credential fixtures); T11 (SD-036 content, erasure and `Keystore` port types); T16 (SD-015); T21 (SD-055 the kind registry's content slots and body cap); T23 (SD-057, SD-060); T24 (the SQLite store, which this ticket writes beside); T32 (SD-122 the custody child process hosting the `Keystore` port).

## In scope — deliverables

1. **The content model (SD-062).** `ArtifactRef`, `ContentResult` and `ContentInput`; the structural and captured classes, structural artifacts addressed by plain `sha256` and unencrypted, an unknown class treated as captured; the erasure-scope choice, with the conversation as default, child runs inheriting it, and copying datasets and exports as their own scopes with provenance links; the blob format; `hmac-sha256:` digests of captured content under the scope's MAC key and `sha256:<hex>` over JCS otherwise, with large integers and non-finite numbers encoded as strings first. (REQ-RUN-208, REQ-RUN-221, REQ-RUN-224)
2. **Inline cap and metadata-only bodies.** The per-kind cap from T21's registry (default 16 KiB); payloads above it stored as content-addressed artifacts and referenced, with any persistence truncation recording original size and hash; captured content always in the content store whatever its size, and an inline append refused `content_inline`; the persistence policy excluding secret values and raw streaming deltas. (REQ-RUN-108, REQ-RUN-210, REQ-SCOPE-320)
3. **First-write encryption.** Captured content encrypted with AES-256-GCM under its erasure scope's data key through the `Keystore` port before it reaches any store, with no plaintext path (Q-48). (REQ-RUN-220)
4. **The request manifest (SD-063).** `request-manifest@1`: ordered message-level chunks plus a manifest under the conversation's scope, the manifest digest being the request digest on `model.call.requested`, a body rebuilt from it byte-identical. (REQ-RUN-218)
5. **Digest-confirmed dedupe.** A blob skipped only when a committed append confirmed its digest; digests of a refused or failed group discarded with it; a takeover writer starting from the committed set. (REQ-RUN-219)
6. **The capture-time redactor (SD-064).** A redactor seam over content before it is written, with T3's credential patterns (SD-175) at C0 and one loss entry per replacement, never storing the original. (REQ-RUN-226)
7. **Reasoning continuation storage (NONE · later).** Continuation data held as conversation-scope content under the `replay` retention class for as long as its run or conversation can continue; built and fixture-tested, with no round-1 leg exercising it. (REQ-RUN-229)
8. **Ledger kit cases** for the above, added to T23's harness.

## Out of scope

- Key custody, the key hierarchy and AAD: T32. Destroy, ratchet and the MAC roots, with the keystore kit: T50.
- Erase, redact, export and restore: T71 (consumes SD-062 and SD-064). The secret broker, `FingerprintKey` provisioning and the broker scrub: T60 (consumes SD-064). Rendering the model request: T44 (consumes SD-063). The ledger invariant checker and the byte scan: T72.
- Later slices: REQ-RUN-210's reasoning clause (C1, Amendment 1, A-18); configurable PII detectors (REQ-RUN-226's C1 slice); principal keys wrapping conversation keys (REQ-RUN-221's C1 slice).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), LV-02 (T103; T121), LV-05 (T104; T121), LV-08 (T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — A structural artifact gets a plain `sha256:` address and is stored unencrypted; captured content gets an `hmac-sha256:` digest under its scope's MAC key; an artifact of unknown class is treated as captured; a child run inherits its parent's conversation scope; an exported copy has its own scope with a provenance link to the source scope. (REQ-RUN-208, REQ-RUN-224, REQ-RUN-221) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Digest vectors: an integer above 2^53 − 1 and each non-finite number are encoded as strings before hashing; every digest is written `sha256:<lowercase hex>` and equals T3's `digest` on the same value. (REQ-RUN-208) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A payload above its kind's cap is stored as an artifact and referenced by hash, and a truncated persistence records the original size and hash; an append carrying any captured content inline, at any size, is refused `content_inline`. REQ-RUN-210's reasoning clause is Amendment 1's later slice (A-18) and is neither built nor claimed here; the row closes on its other clauses. (REQ-RUN-108, REQ-RUN-210) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The persistence policy refuses an append carrying a fake-credential fixture value or a raw streaming delta, and stores a large payload by content address. The PR records the SR-11 superseded clause (REQ-SCOPE-320 against REQ-RUN-210; the design is stricter) with both ids. (REQ-SCOPE-320) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — After a fixture run, a scan of the store files and blob directory finds no plaintext of any captured fixture content; each captured blob decrypts only with its scope's data key through the `Keystore` port; with the port unavailable, capture is refused, never written in plaintext. (REQ-RUN-220) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A request body rebuilt from its manifest is byte-identical to the rendered request; the digest on `model.call.requested` equals the manifest digest; every chunk is under the conversation's scope. (REQ-RUN-218) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — A writer re-sends a blob unless a committed append confirmed its digest; after a refused group the blob is sent again; a writer that takes over starts from the committed set. (REQ-RUN-219) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Fixture content holding a fake credential is replaced before it is written, with one loss entry per replacement, and the scan finds no original. No PII detector exists. (REQ-RUN-226) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — NONE · later row: fixture continuation data is stored as content in the conversation scope with retention class `replay` and kept while its run can continue; the row is listed as not live-verified and goes live in the round that exercises reasoning output. (REQ-RUN-229) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-RUN-108, -208, -210, -218, -220 and -224 and REQ-SCOPE-320 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), REQ-RUN-220 a spine row whose LV-01 byte scan is T72's; REQ-RUN-219 on LV-02 (T103; T121); REQ-RUN-226 on LV-05 (T104; T121); the HOST row REQ-RUN-221 on LV-08 at GATE-LIVE-1 (T121), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADRs: SD-062, SD-063 and SD-064. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-RUN-108
REQ-RUN-208
REQ-RUN-210
REQ-RUN-218
REQ-RUN-219
REQ-RUN-220
REQ-RUN-221
REQ-RUN-224
REQ-RUN-226
REQ-RUN-229
REQ-SCOPE-320

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (encryption from the first write; never plaintext), **one ledger identity** (content referenced from one record; state durable before visible), **secrets** (no secret value persisted), **library of parts**, **live-first acceptance**, **reserved strings** (`content_inline` and the registered kinds only), **precedence and the settled-wording table** (Q-48 for REQ-RUN-220); and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-062 `ArtifactRef`, `ContentResult`, `ContentInput`, content class, erasure-scope choice, blob format, `hmac-sha256` digest (consumers T34, T37, T42, T44, T52, T69, T71); SD-063 `request-manifest@1`: the request digest is the manifest digest (consumers T41, T44); SD-064 Redactor seam and loss-record shape (consumers T60, T71).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-036 (T11); SD-015 (T16); SD-055 (T21); SD-057, SD-060 (T23); SD-122 (T32).
- **Anchors to re-confirm at build time:** R2:966–989 (the row anchors); R2:637–681; R1:847; A4:587.
- **Open questions and gaps:**
  - Gap MAP-MC R4 (class 3): answered by OQ-20 and written as Amendment 1 item A-18 (R43): REQ-RUN-210's reasoning clause is later (AC3); nothing is withheld.
  - Gaps MAP-F G-2 and MAP-MC G2 (class 2): T3 owns the credential-pattern set and the fake-credential fixtures; this ticket consumes them (SD-175).
  - Gap MAP-RUN G-1 (class 2): `canonicalize` refuses raw values, so the ledger encodes large integers and non-finite numbers before hashing; T23 records the layering.
  - Gap MAP-MC R7 (class 2): T60 owns the credential rule and its verifier; this ticket carries the redactor hook (SD-064).
  - SR-11 (design governs): REQ-SCOPE-320 against REQ-RUN-210 (AC4).
