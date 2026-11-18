# T53 — Instruction manifest

- **Sequence:** 54 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T33
- **Run:** `implement-spec spec=docs/tickets/054_T53__instruction-manifest.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1190 changed lines excl. generated/fixtures

## Goal

Build the `instructions` part's core: the ordered instruction manifest bound into the source configuration and every run, scope selection by explicit root, action and every concrete target with ambiguity refused, repository instructions kept as labelled encrypted untrusted content, only pre-bound versions revealed during a run, versions resolved at compile and recorded without re-resolution on resume, prompt accounting by source and version with over-budget required context refused, and AGENTS.md nearest-file precedence recorded in the ledger. Under OQ-03 item 4, REQ-SCOPE-309 governs: every static asset's token budget is enforced by a test, and an iteration and token cap inconsistent with static prefix times maximum iterations is refused, which T67's REQ-KRN-509 applies at assembly (Amendment 1, A-09).

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-POS-1406](../2_canonical_spec.md#req-req-pos-1406)
  - [§9.2](../2_canonical_spec.md#s9-2): [REQ-KRN-701](../2_canonical_spec.md#req-req-krn-701), [REQ-KRN-702](../2_canonical_spec.md#req-req-krn-702), [REQ-KRN-703](../2_canonical_spec.md#req-req-krn-703), [REQ-KRN-704](../2_canonical_spec.md#req-req-krn-704), [REQ-KRN-705](../2_canonical_spec.md#req-req-krn-705), [REQ-KRN-713](../2_canonical_spec.md#req-req-krn-713), [REQ-KRN-719](../2_canonical_spec.md#req-req-krn-719), [REQ-KRN-733](../2_canonical_spec.md#req-req-krn-733), [REQ-KRN-734](../2_canonical_spec.md#req-req-krn-734), [REQ-SEC-328](../2_canonical_spec.md#req-req-sec-328)
  - [§13.6](../2_canonical_spec.md#s13-6): [REQ-DX-616](../2_canonical_spec.md#req-req-dx-616)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-206](../2_canonical_spec.md#req-req-scope-206), [REQ-SCOPE-309](../2_canonical_spec.md#req-req-scope-309)
- **Spec sections:** [§9.2](../2_canonical_spec.md#s9-2) section text above its table (the `instructions` part; AGENTS.md at C0); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` condition INJ-07s; REQ-KRN-509's row in [§9.1](../2_canonical_spec.md#s9-1) as amended (A-09: refuse, never warn), read only for the hand-off to T67.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R32b/R32a (REQ-KRN-509), item A-09 (OQ-03 item 4), whose ADR T67 owns.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K5:565, :566, :567, :568, :569, :577, :583, :597, :598 (`docs/design/K5_instructions_skills_memory.md`)
  - U6:596 (`docs/design/U6_docs_onboarding.md`)
  - P12:718 (`docs/research/P12_positioning_and_g1_readout.md`)
  - A2:493 (`docs/research/A2_evidence_audit_spike_protocols.md`)
  - A4:576 (`docs/research/A4_prior_program_lessons.md`)
  - S6:1009 (`docs/design/S6_supply_chain_trust.md`)
  - K5 Part A ordered instructions and path-scoped rules (K5:122), §3.2 interfaces and deterministic scope (K5:130), and §7 prompt budgets (K5:477)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the OQ-03 answer).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T12 (SD-040 component model types, SD-134 the instruction-manifest item type); T13 (SD-038 the label type and joins); T16 (SD-015); T27 (SD-053 the knob declaration and the YAML parse seam); T32 (SD-122 the `Keystore` port host, through T33's content store).

## In scope — deliverables

1. **The ordered manifest.** An instruction manifest of exact version and content references, scope, trust, byte counts and explicit truncation or exclusion state, bound into the source configuration and every run; prompts, skills and definitions referenced by content hash from ledger events; working context and procedural skills kept as distinct owners sharing ledger, content and provenance references, with no memory owner at C0. (REQ-KRN-701, REQ-POS-1406, REQ-KRN-713)
2. **Scope selection.** Scope chosen by explicit filesystem root, action and every concrete target (both rename endpoints included) in deterministic order; root, symlink, case and race ambiguity, and incomplete opaque-operation scope, refused rather than claimed covered; AGENTS.md nearest-file precedence with explicit user instructions overriding, and the loaded files recorded in the run ledger. (REQ-KRN-702, REQ-KRN-703, REQ-SCOPE-206)
3. **Untrusted, labelled, encrypted content.** Repository instructions and context files stored as labelled encrypted content through T33, loaded as untrusted input with provenance whatever the workspace decision, guidance precedence kept apart from principal authority and enforced policy (T13's labels); Agent Skills and docs treated as inert untrusted instructions with lineage, never capabilities. (REQ-KRN-704, REQ-SEC-328, REQ-DX-616)
4. **Version binding.** Only pre-bound versions revealed during a run, changed or newly unbound guidance recorded as pending-next-run, revoked content suppressed at once; every loaded prompt, skill catalogue and memory snapshot version resolved at compile, included in the source configuration and plan identity, recorded on each run and never re-resolved from the channel on resume. (REQ-KRN-705, REQ-KRN-719)
5. **Prompt accounting and budgets.** Prompt bytes and tokens accounted by source, version, tier and load stage with count method and residuals, hard limits admitted only from supported full-request bounds; over-budget required context refused and optional exclusions deterministic, never silent truncation; every static instruction asset's declared token budget enforced by a test, with progressive disclosure for procedural detail; the one static-prefix × max-iterations consistency helper (SD-198), refusing iteration and token caps inconsistent with static prefix times maximum iterations and exported for T67's REQ-KRN-509 refusal to call at assembly (A-09). (REQ-KRN-733, REQ-KRN-734, REQ-SCOPE-309)
6. **Instructions kit cases** for the above, for T81's instructions kit.

## Out of scope

- C0 extension trust rules and the `trust.admission.*` writer: T80 (A-13's ADR). Agent Skills and the instructions kit: T81. The `tools-mcp` client: T82.
- The context assembler and assembly budgets, notices and REQ-KRN-509's refusal at assembly: T66, T67 (A-09's ADR is T67's); T67 calls this ticket's helper (SD-198) and implements no second check.
- Later slices: episodic search and durable document memory (REQ-KRN-713's C1 slice); REQ-KRN-719's and -734's C1 slices; content-addressed versioned artifacts beyond C0 (REQ-POS-1406, C1); REQ-DX-616's C1 slice.
- The live closures: LV-07 (T117, 1b, at GATE-LIVE-1), LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — A compiled fixture run's manifest lists every instruction with exact version and content reference, scope, trust, byte count and truncation or exclusion state, and the same manifest digest appears in the source configuration and the run; ledger events reference prompts and skills only by hash. No memory owner exists at C0, and working context and skills are separate owners. (REQ-KRN-701, REQ-POS-1406, REQ-KRN-713) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Scope vectors: a rename selects rules from both endpoints; the order is deterministic; a symlink escape, a case-folding collision, a race between selection and read, and an opaque operation with incomplete scope are each refused with a typed reason. A nearer AGENTS.md overrides a farther one, an explicit user instruction overrides both, and the run ledger records the files loaded. (REQ-KRN-702, REQ-KRN-703, REQ-SCOPE-206) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Repository instructions are stored encrypted and labelled untrusted (a byte scan finds no plaintext); a trusted-workspace decision does not change their trust label; guidance in them never alters an authority decision or policy outcome; a skill or doc is never granted a capability. (REQ-KRN-704, REQ-SEC-328, REQ-DX-616) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — An AGENTS.md edited mid-run is not revealed to that run and is recorded pending-next-run; revoked guidance disappears from the next request; after a resume the recorded prompt, skill-catalogue and memory-snapshot versions are those resolved at compile, with no channel lookup. (REQ-KRN-705, REQ-KRN-719) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Accounting records bytes and tokens by source, version, tier and load stage with the count method; a hard limit is admitted only where a full-request bound is supported; required context over budget is refused, and optional exclusions are identical across reruns. Each static asset has a budget test that fails when the asset grows past it; a cap configuration inconsistent with static prefix times maximum iterations is refused by the SD-198 helper, never warned, and the helper is exported as the single implementation (a census finds no second one). The PR records that T67's REQ-KRN-509 refusal calls this helper (A-09). (REQ-KRN-733, REQ-KRN-734, REQ-SCOPE-309) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-616, REQ-KRN-701, -702, -703, -704, -705, -713, -719 and -733, REQ-POS-1406, REQ-SCOPE-206, -309 and REQ-SEC-328 on LV-07 at GATE-LIVE-1 (T117, 1b), REQ-KRN-705 under INJ-07b; REQ-KRN-734 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1). REQ-DX-616, REQ-KRN-702, -703, -704, -705, -719, -733 and -734 are spine rows. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-719 on LV-07 by INJ-07s (a resume after the mid-run AGENTS.md edit, the compile-time versions unchanged and nothing re-resolved). AC4 covers it at fixture layer. The live condition itself is owed to T117 and recorded by this contract's leg-closure record AC. (REQ-KRN-719) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — ADRs: SD-198 (the static-prefix × max-iterations consistency helper, which T67 calls); the PR records the OQ-03 item 4 reading (REQ-SCOPE-309 governs; the refusal is A-09's, ADR in T67). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-616
REQ-KRN-701
REQ-KRN-702
REQ-KRN-703
REQ-KRN-704
REQ-KRN-705
REQ-KRN-713
REQ-KRN-719
REQ-KRN-733
REQ-KRN-734
REQ-POS-1406
REQ-SCOPE-206
REQ-SCOPE-309
REQ-SEC-328

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (prose and repository guidance never confer authority; encryption from the first write), **one ledger identity** (versions recorded on the run), **library of parts**, **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-198 the static-prefix × max-iterations consistency helper (REQ-SCOPE-309; REQ-KRN-509 as amended, A-09; consumer T67).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-040, SD-134 (T12); SD-038 (T13); SD-015 (T16); SD-053 (T27); SD-122 (T32).
- **Anchors to re-confirm at build time:** K5:565–598 (the row anchors); K5 Part A, §3.2 and §7; U6:596; P12:718; A2:493; A4:576; S6:1009.
- **Open questions and gaps:**
  - OQ-03 (answered, accept all five): item 4 is written as Amendment 1 item A-09 (R32) on REQ-KRN-509; REQ-SCOPE-309 governs, and this ticket supplies the one consistency helper, SD-198 (AC5). Nothing is withheld.
  - OQ-02 (answered, Mixed): REQ-KRN-719's LV-07 residual cell is now defined by INJ-07s (AC7); it is no longer unscorable.
  - Gap MAP-HAR R-713 (class 2): only the C0 slice, with no memory owners (AC1).
