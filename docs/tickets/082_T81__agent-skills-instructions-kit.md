# T81 — Agent Skills; instructions kit

- **Sequence:** 82 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T53, T61, T80
- **Run:** `implement-spec spec=docs/tickets/082_T81__agent-skills-instructions-kit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1190 changed lines excl. generated/fixtures

## Goal

Ship Agent Skills in the `instructions` part on top of T80's trust rules and T53's instruction manifest: frontmatter validation against the pinned Agent Skills commit, qualified identity bound to an admitted immutable directory version, progressive disclosure with labelled deliveries, invocation provenance, `allowed-tools` as requests, bounded resource resolution inside the immutable root, the permission recheck at every disclosure and effect boundary, and skill scripts as per-call `sandboxed-exec` effects. Close the part with its conformance matrix, the `instructions` kit (S0–S4) and its docs page, with claims qualified by evidence layer.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.2](../2_canonical_spec.md#s9-2): [REQ-KRN-700](../2_canonical_spec.md#req-req-krn-700), [REQ-KRN-706](../2_canonical_spec.md#req-req-krn-706), [REQ-KRN-707](../2_canonical_spec.md#req-req-krn-707), [REQ-KRN-708](../2_canonical_spec.md#req-req-krn-708), [REQ-KRN-709](../2_canonical_spec.md#req-req-krn-709), [REQ-KRN-710](../2_canonical_spec.md#req-req-krn-710), [REQ-KRN-711](../2_canonical_spec.md#req-req-krn-711), [REQ-KRN-712](../2_canonical_spec.md#req-req-krn-712), [REQ-KRN-735](../2_canonical_spec.md#req-req-krn-735), [REQ-KRN-736](../2_canonical_spec.md#req-req-krn-736), [REQ-SEC-321](../2_canonical_spec.md#req-req-sec-321)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-205](../2_canonical_spec.md#req-req-scope-205)
- **Spec sections:** [§9.2](../2_canonical_spec.md#s9-2) section text above its table (the `instructions` part, its kit and its C0 slice); [§8.3](../2_canonical_spec.md#s8-3), the Tiers paragraph as amended (the instructions loader writes the admission facts, A-13).
- **Pins:** `docs/research/A2_artifacts/standards-pins.csv`, the Agent Skills row (the pinned specification commit and its frontmatter lines).
- **Leg amendment:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`, the LV-07 row for INJ-07l (spec [§3.4.2](../2_canonical_spec.md#s3-4-2)).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A2:492 (`docs/research/A2_evidence_audit_spike_protocols.md`)
  - K5:564, :570, :571, :572, :573, :574, :575, :576, :599, :600 (`docs/design/K5_instructions_skills_memory.md`)
  - S6:1001 (`docs/design/S6_supply_chain_trust.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T12 (SD-134: the instruction-manifest and skills-index item type); T19 (SD-048: `StandaloneKit` and the stage runner); T27 (SD-053: the knob validator and the YAML parse seam, filled by `documents-yaml`); T53 (the instruction manifest and pre-bound reveal); T61 (the macOS sandbox backend that runs `sandboxed-exec`); T80 (SD-142: `admission@1`, the tree digest and the C0 `trust.*` emission).

## In scope — deliverables

1. **Frontmatter and identity.** The per-field YAML, name, description, licence, compatibility, metadata and tool-request constraints applied without coercion or repair, validated against the pinned Agent Skills commit (name, description and directory match), with `allowed-tools` advisory; every skill identified by a qualified logical name and its admitted immutable directory version, refusing ambiguous names and changed resource bytes. (REQ-KRN-707, REQ-KRN-708, REQ-SCOPE-205)
2. **Admitted skill directory and disclosure.** The skill admitted and recorded as a content-addressed directory (through T80's admission records), its body entering context only as labelled untrusted third-party text with provenance; complete selected metadata at start-up, full bodies at activation and bounded resources on demand, each delivery labelled and attributed. (REQ-SEC-321, REQ-KRN-709)
3. **Invocation and authority.** Authenticated explicit invocation kept distinct from model proposals and untrusted text mentions, with triggers conferring no authority; `allowed-tools` and imported capability lists solely requests, each script or effect needing current authority, exact admission, the sandbox and budget, and scripts run only as per-call `sandboxed-exec` effects. (REQ-KRN-710, REQ-KRN-711, REQ-SEC-321)
4. **Resources and recheck.** Resource reads resolved inside the immutable root with bounded traversal, external, ambiguous or cyclic reads refused unless separately authorized; compile-time artifact identity kept while current permissions and source generations are rechecked at every disclosure and effect boundary, including resumed and derived content; C0 slice. (REQ-KRN-712, REQ-KRN-735)
5. **Kit, conformance matrix and docs page.** The `instructions` kit (S0–S4, including T80's trust cases) with the independently adoptable instruction and skill parts behind explicit minimal ports and no forced model or remote-memory dependency; a revisioned Agent Skills conformance matrix separating normative prose, reference validator behaviour and native stricter choices; the docs page, with each claim qualified by its evidence layer and with public standalone examples and residual matrices. (REQ-KRN-700, REQ-KRN-706, REQ-KRN-736)

## Out of scope

- Extension digests, the load-time recheck, admission records, inert repository resources and `trust.*` emission: T80. The instruction manifest, scope selection and pre-bound reveal: T53. The MCP client: T82. The macOS sandbox backend: T61.
- Memory hierarchy, imports and migration (REQ-KRN-714 to -732) and learned memory: later rounds; the C1 trust admission package and store; the C1 and C2 slices of REQ-KRN-700, -735 and -736; REQ-SEC-321's C1 slice (hand-off §5.1).
- The live closures: LV-07 (T117, 1b); LV-13 (T119, 1b); LV-11 at GATE-LIVE-1 (T121).

## Acceptance criteria

- [ ] AC1 — Frontmatter fixtures with each field out of its constraint are refused with a typed reason naming the field, and none is coerced or repaired (input bytes and the refusal are both recorded); validation reads the pinned Agent Skills commit, a name that does not match its directory is refused, and an `allowed-tools` entry grants nothing. (REQ-KRN-707, REQ-SCOPE-205) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Two skills sharing a logical name in reach are refused as ambiguous; a skill resolves to its qualified name and admitted directory version, and a changed resource byte after admission is refused. (REQ-KRN-708) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — At start-up the context holds the selected skills' complete metadata and no body; activation adds the full body; a resource arrives only on request and within its bound; every delivery carries its label, provenance and attribution, and the body enters as untrusted third-party text. (REQ-KRN-709, REQ-SEC-321) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A model proposal and a text mention of a skill's name or trigger phrase activate nothing and confer no authority; only the authenticated explicit invocation activates it. A skill script runs only as a `sandboxed-exec` effect decided per call, and is refused without current authority, exact admission, the sandbox or budget, whatever its `allowed-tools` says. (REQ-KRN-710, REQ-KRN-711, REQ-SEC-321) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Resource reads escaping the immutable root, ambiguous or cyclic, or over the traversal bound are refused unless separately authorized; after a permission or source-generation change, the next disclosure or effect boundary rechecks and refuses, including on resumed and derived content, while the compile-time identity stays recorded. (REQ-KRN-712, REQ-KRN-735) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The `instructions` kit passes S0–S4 on T19's runner, including T80's cases, with no kernel, model or remote-memory import (T8's graph check); a hand-rolled adopter uses the instruction and skill parts through their minimal ports. (REQ-KRN-700) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The conformance matrix is published with the docs page, revisioned, and separates normative prose, reference validator behaviour and native stricter choices; every claim on the page names its evidence layer, and the standalone examples and residual matrices are present and run against the kit's fixtures. (REQ-KRN-706, REQ-KRN-736) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-707, -708, -709, -711 and -712, REQ-SCOPE-205 and REQ-SEC-321 on LV-07 (T117, 1b); REQ-KRN-735 on LV-07's CELL-07c (T117, 1b); REQ-KRN-710 on LV-07 under its Amendment 1 condition INJ-07l (T117, 1b); the CI rows REQ-KRN-706 and -736 on LV-13 against the packed tarballs (T119, 1b); the CI row REQ-KRN-700 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-700
REQ-KRN-706
REQ-KRN-707
REQ-KRN-708
REQ-KRN-709
REQ-KRN-710
REQ-KRN-711
REQ-KRN-712
REQ-KRN-735
REQ-KRN-736
REQ-SCOPE-205
REQ-SEC-321

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule; the part adopts without the kernel), **enforced safety by default** (scripts sandboxed per call; current authority at every boundary; a request is never a grant), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-134 (T12); SD-015 (T16); SD-048 (T19); SD-053 (T27); SD-142 (T80).
- **Anchors to re-confirm at build time:** K5:564, :570–576, :599, :600, S6:1001, A2:492 (the row anchors); the Agent Skills pin row in `standards-pins.csv` at the round's release-fact reads (hand-off §8.1).
- **Kit:** the `instructions` kit (S0–S4) and its docs page are this ticket's (MAP-HAR HAR-19).
- **Open questions and gaps:**
  - OQ-08 (answered; A-13): the instructions loader writes the admission facts at C0; this ticket consumes T80's emission and adds no writer.
  - OQ-02 (answered Mixed; A-07): INJ-07l defines REQ-KRN-710's LV-07 condition (AC8).
  - Gap MAP-HAR R-SIZE does not name this ticket; at 1,190 lines it is near the ceiling, and the map names no fallback seam for it. A split, if needed, is the coordinator's.

> Amended 2026-11-26: split at deliverable 5 by the coordinator's ruling 1 for T81 of 2026-11-25 on this ticket's plan check, which sized it at about 2,400 changed lines raw, about 3,360 with the build's 40% margin, against its 1,190-line budget read at 1.75 times (about 2,085). Both are gitignored work files, cited by name and SHA256: `2026-11-25-T81-ruling-1.txt` (`ea5cc14112795f169d8f070056bffe60b02d0d72c96c8cf0abb05989fda1da13`) and `T81-plan-check.md` (`bf3e224a1b9c298005b55a618e98119edccdb4e4920e7cb10c2fdea78a0627e6`). The run-time insert T81a, at chain row 82a of `00_MANIFEST.md` (`082a_T81a__instructions-kit-matrix-and-docs-page.md`; see that manifest's `## Plan extensions` line of 2026-11-26T06:58:49Z), takes from this contract: deliverable 5, the `instructions` kit, the conformance matrix and the docs page (REQ-KRN-700, REQ-KRN-706, REQ-KRN-736); AC6 and AC7; and AC8's CI rows, REQ-KRN-706 and -736 on LV-13 against the packed tarballs (T119, 1b) and REQ-KRN-700 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1). Where the Goal, § Cross-cutting invariants and Notes name this ticket as the source of the `instructions` kit, its conformance matrix or its docs page (the Goal's last sentence; the kit rule under **library of parts**; Notes' Kit line), read T81a, and § Out of scope's LV-13 and LV-11 closures are T81a's rows. The three ids go with those ACs: T81a stamps them, and the generated index keeps them at this ticket. This ticket keeps deliverables 1 to 4, AC1 to AC5, AC8's LV-07 rows (REQ-KRN-707, -708, -709, -711 and -712, REQ-SCOPE-205 and REQ-SEC-321 on LV-07; REQ-KRN-735 on CELL-07c; REQ-KRN-710 under INJ-07l), the universal phase-gate AC, and the constructor, refusal codes, exports, fixture YAML parser and stand-ins, and it stamps the other nine ids (ruling 1, seam item 3). By the ruling's seam, this ticket writes its new case modules kit-ready (exported case arrays that import `@heniochos/instructions` by name and read no files at run time, with fixture bytes as TypeScript data modules) and names them and their exports in its ADR. It leaves T53's `test/cases.ts` and T80's `test/trust-cases.ts` for T81a to move, and writes no example. By the ruling's points, it states no `skill.*` kind and records the registry's owner gap for REC.2 (point 2), and its ADR records the stricter ASCII name reading as a native stricter choice for T81a's matrix, citing the pin's lines (point 4). The size budget stays 1190.
