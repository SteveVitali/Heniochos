# T69 — Built-in coding tools; tools kit

- **Sequence:** 70 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T52, T61, T68
- **Run:** `implement-spec spec=docs/tickets/070_T69__built-in-coding-tools-tools-kit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1240 changed lines excl. generated/fixtures

## Goal

Ship the C0 built-in coding tools over the injected `ExecHandle`: `read`, `write`, `edit`, `glob`, `grep`, `shell` and `submit`, with the exact-unique atomic edit and its image digests, the sandboxed shell with its environment allowlist and conservative read-only parser, the model-visible output budget with off-context handles, and timeouts whose stop kind follows from placement, an unacknowledged cooperative stop settling `unknown`. Assemble the `tools` conformance kit (S0–S4) and its docs page.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-102](../2_canonical_spec.md#req-req-arch-102)
  - [§9.3](../2_canonical_spec.md#s9-3): [REQ-KRN-419](../2_canonical_spec.md#req-req-krn-419), [REQ-KRN-420](../2_canonical_spec.md#req-req-krn-420), [REQ-KRN-421](../2_canonical_spec.md#req-req-krn-421), [REQ-KRN-422](../2_canonical_spec.md#req-req-krn-422), [REQ-KRN-427](../2_canonical_spec.md#req-req-krn-427), [REQ-KRN-428](../2_canonical_spec.md#req-req-krn-428), [REQ-KRN-430](../2_canonical_spec.md#req-req-krn-430)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-211](../2_canonical_spec.md#req-req-pos-211), [REQ-POS-705](../2_canonical_spec.md#req-req-pos-705)
- **Spec sections:** [§9.3](../2_canonical_spec.md#s9-3) section text above its table (the `tools` part and its C0 slice); [§4.1](../2_canonical_spec.md#s4-1) (the Compute-plane boundary); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-01m, INJ-05l and INJ-10l (the conditions AC9 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:748 (`docs/design/A3_ontology_seed.md`)
  - K3:1785, :1786, :1787, :1788, :1797, :1798, :1800 (`docs/design/K3_tools_aci.md`)
  - P2:927 (`docs/research/P2_deepseek_harness_cordis.md`)
  - P4r1:965 (`docs/research/P4r1_gemini_kilo_completion.md`)
  - K3-B timeouts, cancellation and results: K3:922–950; K3-D, the built-in tools: K3:1168–1298 (`docs/design/K3_tools_aci.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-211).
- **Earlier tickets:** T3 (SD-175: the credential-pattern set and the fake-credential fixture convention); T10 (SD-034: `ExecHandle` and capability-record types); T13 (SD-178, SD-180); T19 (SD-048: `StandaloneKit` and the stage runner); T29 (SD-105: the exec decomposition grammar and interpreter list); T33 (SD-062: the content store's refs and results); T37 (SD-068: the EffectGate); T46 (SD-090: `ExecHandle` and sandbox conventions); T52 (SD-132: the handle scheme); T54 (SD-135); T61 (the macOS sandbox backend); T68 (SD-136, SD-137, SD-138: intake, final output and concurrency).

## In scope — deliverables

1. **The built-in set over `ExecHandle`.** The seven C0 built-ins, every file and command tool executing through the injected `ExecHandle` under the default-on sandbox; no model-directed filesystem, shell or network effect run from Harness-plane code or the harness process. (REQ-ARCH-102, REQ-KRN-427)
2. **The edit contract.** Exact, unique-match `edit` with optional `replace_all` and an atomic multi-edit in which any failure writes nothing; pre-image and post-image digests on every file mutation so a re-execution is detected as applied or refused as a precondition failure; no addressing by line number. This also verifies REQ-POS-507's edit clause (stamped by T68). (REQ-KRN-428)
3. **`shell`.** One command per call under the sandbox, an environment allowlist, a hard timeout and the exit code as data; effect class `irreversible` unless T29's conservative parser proves an allowlisted read-only command; child processes given only the allowlisted environment; a workspace credential source such as a cwd `.env` never read as a credential source. (REQ-KRN-430, REQ-POS-211)
4. **Output budget and handles.** Output over the tool's model-visible budget kept once in the content store, the model seeing its head, its tail and a line with its handle and full size; media and files always by reference; `out:<n>` and `proc:<n>` handles as lineage-monotonic ordinals assigned from the ledger, printed where the model sees them, still resolving after a resume or a compaction and paged under the same budget; the bounded recap naming the stored artifact. This also verifies REQ-POS-507's spill clause. (REQ-KRN-421, REQ-KRN-422, REQ-POS-705)
5. **Timeouts and stop kind (SD-139).** Declared default and maximum timeouts, a model-supplied value clamped to the maximum, the stop kind derived from the tool's placement and never declared by the tool; a cooperative stop unacknowledged within the grace period settling the call `unknown` when its effect class is above `observe`, never re-dispatched. (REQ-KRN-419, REQ-KRN-420)
6. **The `tools` kit and docs page.** The kit's S0–S4 stages on T19's runner, with T68's intake, outcome, final-output and concurrency cases and this ticket's built-in cases; the part's docs page. (REQ-KRN-427, REQ-KRN-428)

## Out of scope

- The registry and surface compiler: T54. Intake, rejections, final output and concurrency: T68.
- The sandbox, its profiles and the macOS backend: T46, T61. The exec decomposition grammar: T29. The content store: T33.
- The `tools-mcp` client and its S2 kit stage: T82.
- Later slices: PTY sessions (REQ-KRN-430's C1 slice), web fetch and search, browser tools, code mode (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-03 (T102; T121), LV-05 (T104; T121), LV-10 (T105; T121).

## Acceptance criteria

- [ ] AC1 — With an `ExecHandle` spy injected, every file and command built-in routes through it; a static and runtime check finds no `node:fs`, `node:child_process` or network call from the built-ins' harness code; the C0 set is exactly the seven tools the row names. (REQ-ARCH-102, REQ-KRN-427) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — An `edit` whose old text occurs twice without `replace_all` fails and writes nothing; with `replace_all` it replaces every occurrence; an atomic multi-edit whose second edit fails leaves the file byte-identical; every mutation records pre- and post-image digests, and re-running the same edit is detected as applied or refused as a precondition failure; no edit form takes a line number. (REQ-KRN-428) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `shell` runs one command under the sandbox fake with only the allowlisted environment, stops at its hard timeout and returns the exit code as data; an allowlisted read-only command is classed below `irreversible` only when the parser proves it, and any unproven command is `irreversible`; with a workspace `.env` holding a fake credential (T3's convention), no value of it reaches a child environment or argv. The PR records the SR-11 superseded clause (REQ-POS-211's "off unless configured", superseded by REQ-SEC-409) with both ids. (REQ-KRN-430, REQ-POS-211) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Output over the default budget is stored once and shown as head, tail and one handle line with the full size; a media result is stored by reference; handles are lineage-monotonic, printed in the observation, resolve after a resume and after a compaction fixture, and page under the same budget. (REQ-KRN-421, REQ-KRN-422, REQ-POS-705) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A model-supplied timeout above the declared maximum is clamped; the stop kind follows the tool's placement (hard for `sandboxed-exec`) and a tool's own stop-kind claim is ignored; a cooperative stop left unacknowledged past the grace period settles `unknown` for an effect class above `observe`, and no second dispatch follows. (REQ-KRN-419, REQ-KRN-420) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The `tools` kit passes S0–S4 on T19's runner against the C0 built-ins and a hand-rolled tool, with no kernel import; the docs page exists and its snippets run against the kit's fixtures. (REQ-KRN-427, REQ-KRN-428) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — REQ-POS-507's edit and spill clauses (stamped by T68): AC2 and AC4 are recorded in this PR as their fixture evidence. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-421, -422, -427, -428, -430 and REQ-POS-705 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-ARCH-102 on LV-03 (T102; T121); REQ-POS-211 on LV-05 (T104; T121); REQ-KRN-419 and -420 on LV-10 (T105; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-428 on LV-01 by INJ-01m (a duplicate-match edit and a failing atomic multi-edit); REQ-POS-211 on LV-05 by INJ-05l (a workspace `.env` with a synthetic credential); REQ-KRN-419 on LV-10 by INJ-10l (a shell timeout above the declared maximum). AC2, AC3 and AC5 cover the same branches at fixture layer. The live condition itself is owed to T101, T104, T105 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-419, -428, REQ-POS-211) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADR: SD-139. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-102
REQ-KRN-419
REQ-KRN-420
REQ-KRN-421
REQ-KRN-422
REQ-KRN-427
REQ-KRN-428
REQ-KRN-430
REQ-POS-211
REQ-POS-705

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule: kit and docs page at the part's tier), **enforced safety by default** (every command in the default-on sandbox; fail-closed), **one ledger identity**, **live-first acceptance**, **secrets** (no credential value in an environment, argv or record), **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-139 Stop-kind derivation from placement (vocabulary in F-6b).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-034 (T10); SD-178, SD-180 (T13); SD-015 (T16); SD-048 (T19); SD-105 (T29); SD-062 (T33); SD-068 (T37); SD-090 (T46); SD-132 (T52); SD-135 (T54); SD-136, SD-137, SD-138 (T68).
- **Anchors to re-confirm at build time:** K3:1785–1788, :1797–1800 (the row anchors); K3:922–950; K3:1168–1298; A3:748; P2:927; P4r1:965.
- **Kit:** the `tools` kit (S0–S4) and docs page are this ticket's; T82 adds the `tools-mcp` S2 stage.
- **Size:** MAP-HAR R-SIZE names this candidate near the ceiling; its named fallback split is the built-ins against the output budget, timeouts and kit. The split stays the coordinator's.
- **Open questions and gaps:**
  - SR-11 (design governs): REQ-POS-211 against REQ-SEC-409 (AC3).
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-01m, INJ-05l and INJ-10l for this ticket's residual rows (AC9); nothing here is withheld.
