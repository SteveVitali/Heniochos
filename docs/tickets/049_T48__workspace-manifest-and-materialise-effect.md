# T48 — Workspace manifest and materialise effect

- **Sequence:** 49 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T46
- **Run:** `implement-spec spec=docs/tickets/049_T48__workspace-manifest-and-materialise-effect.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 480 changed lines excl. generated/fixtures

## Goal

Ship the C0 slice of `heniochos/workspace-manifest@1`: directory, file and local entries, with a content-addressed digest that enters the plan digest. Add the idempotent `workspace.materialize` effect, keyed by manifest digest and session and recording per-entry and tree digests, and never let a partially materialised workspace be used. Apply the default credential exclusions to every copy, so including an excluded path needs the operator-layer `workspace.include` mode that the floor forbids for unattended runs.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§7.1](../2_canonical_spec.md#s7-1): [REQ-SEC-516](../2_canonical_spec.md#req-req-sec-516), [REQ-SEC-517](../2_canonical_spec.md#req-req-sec-517), [REQ-SEC-518](../2_canonical_spec.md#req-req-sec-518)
- **Spec sections:** [§7.1](../2_canonical_spec.md#s7-1) section text above its table (workspaces and the C0 read default); [Appendix D.2](../2_canonical_spec.md#appx-d) (`heniochos/credential-files@1`, `heniochos/credential-stores@1`).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - S2:1121, :1122, :1123 (`docs/design/S2_remote_sandbox_manifest.md`)
  - S2:769, the C0 entry-kind slice (directory, file and local; git, worktree and archive later, so refused at C0)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T3 (SD-175: credential patterns and the fake-credential fixtures); T10 (SD-034: `ExecHandle`); T11 (SD-193: `SandboxProfile`); T46 (the `ExecHandle` seam, the credential lists as data, narrow-only layering, the crash seam SD-189); T37 (the EffectGate the materialise effect runs through).

## In scope — deliverables

1. **The manifest, C0 slice (SD-092).** `heniochos/workspace-manifest@1` as a data-only, content-addressed document with the fields REQ-SEC-516 lists, for directory, file and local entries; other entry kinds refused with a typed reason at C0; its digest an input of the plan digest. (REQ-SEC-516)
2. **`workspace.materialize`.** One idempotent effect keyed by manifest digest and session, through the EffectGate, recording per-entry and tree digests; a partially materialised workspace never used; manifests from definition or repository layers only narrowing and excluding. (REQ-SEC-517)
3. **Default exclusions.** REQ-SEC-518's default exclusions (T46's credential lists) on every copy into a workspace, and as read forbids where the workspace is bind-materialised; the operator-layer `workspace.include` mode as the only way to include an excluded path, refused for unattended runs. (REQ-SEC-518)
4. Sandbox kit cases for the manifest and the effect.

## Out of scope

- The `ExecHandle` seam, the credential lists and narrow-only layering: T46. The macOS backend and its read forbids in the generated profile: T61.
- The floor that forbids `workspace.include` unattended: T30. Compiling authority into per-placement profiles: T49.
- Later slices: git, worktree and archive entries, mounts beyond the local slice, and restore scopes beyond C0 (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T103; T121).

## Acceptance criteria

- [ ] AC1 — A manifest validates against the generated schema; its digest changes with each field and is an input of the plan digest (two plans differing only in the manifest have different digests); a non-C0 entry kind is refused with a typed reason. (REQ-SEC-516) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Materialising the same manifest in the same session twice performs one effect; per-entry and tree digests are recorded; after a kill between marker and settle, the resumed session never uses the partial tree (it re-materialises or refuses per the recorded plan); a repository-layer manifest that widens is refused. (REQ-SEC-517) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A seeded fake credential file and store path are excluded from a local copy; in a bind-materialised workspace they compile into read forbids; an include request without `workspace.include` is refused, and with it on an unattended run it is refused by the floor. (REQ-SEC-518) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-516 and -518 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-SEC-517 on LV-02 (T103; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC5 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-517 is observed on LV-02 by INJ-02m (a kill after the materialise marker and before its settle, then resume), through the SD-189 seam at this ticket's effect. AC2 covers the same branch at fixture layer. The live condition itself is owed to T103 and T121 and recorded by this contract's leg-closure record AC. (REQ-SEC-517) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR: SD-092. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-SEC-516
REQ-SEC-517
REQ-SEC-518

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (the credential lists and the C0 read default), **secrets** (fixtures use fake credentials only), **one ledger identity** (materialise is one effect), **reserved strings** (`heniochos/workspace-manifest@1` exactly), **live-first acceptance**, **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-092 workspace-manifest@1 C0 slice, workspace.materialize effect, default exclusions.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-034 (T10); SD-193 (T11); SD-015 (T16).
- **Anchors to re-confirm at build time:** S2:1121–1123; S2:769 (the C0 entry kinds).
- **Open questions and gaps:**
  - Gap MAP-MC R6 (class 1): the type order holds; T10 and T11 precede this ticket.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-02m for REQ-SEC-517 (AC5); nothing in this ticket is withheld.
