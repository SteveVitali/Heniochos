# T4 — Confidentiality and secrets checks

- **Sequence:** 5 of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T3
- **Run:** `implement-spec spec=docs/tickets/005_T4__confidentiality-and-secrets-checks.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures

## Goal

Replace the program's interim confidentiality and secrets sweeps with the build's own checks, registered in T1's LV-11 entry point and runnable before every commit and push: the REQ-SCOPE-103 local term sweep over every surface it lists, the REQ-SCOPE-104 location-only overlap scan against the withheld corpus with an in-memory index, the REQ-ARCH-1504 term-list digest and prefix check with its path and location exemptions, and the build secret scan over T3's credential-pattern set with the `provided: yes/no` record rule. Every test runs on synthetic term lists, synthetic corpora and fake credentials; the build context never opens the real ones.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-ARCH-1504](../2_canonical_spec.md#req-req-arch-1504), [REQ-SCOPE-102](../2_canonical_spec.md#req-req-scope-102), [REQ-SCOPE-103](../2_canonical_spec.md#req-req-scope-103), [REQ-SCOPE-104](../2_canonical_spec.md#req-req-scope-104), [REQ-SCOPE-107](../2_canonical_spec.md#req-req-scope-107)
- **Spec sections:** [§13.5](../2_canonical_spec.md#s13-5) (the confidentiality bullet: the sweep, wording by audience, identifier names); [§13.7](../2_canonical_spec.md#s13-7) section text above the table; [Appendix B.4](../2_canonical_spec.md#appx-b4) (the three pre-Q-60 records exempt by location, by path and line only).
- **Hand-off:** `docs/decomposition-prompt.md` [§4.5](../decomposition-prompt.md#inv-confidentiality) (all five items) and [§4.7](../decomposition-prompt.md#inv-secrets).
- **Interim tools this ticket supersedes** (read their interfaces, not any term list): `docs/planning/tools/confidentiality-sweep.sh`, `docs/planning/tools/secrets-sweep.mjs`.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A1:686, :687, :688, :691 (`docs/research/A1_inputs_and_obligations.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` for the OQ-16 answer.
- **Earlier tickets:** T1 (SD-001; SD-002 the LV-11 entry point and check-result record; SD-003 the scanner; SD-173 the location-only finding format); T3 (SD-024 schema pattern; SD-026 identity types; SD-175 the credential-pattern set and fake-credential convention).

## In scope — deliverables

1. **Term-list loading contract (SD-007).** Read the gitignored term list from `CONF_TERMS` or the default path without copying it anywhere; fail closed on a missing or empty list or a loaded term count below the declared floor, the floor and the corpus path both supplied by the operator through the environment (OQ-16 A). (REQ-SCOPE-103)
2. **The local confidentiality sweep.** One sweep with a pre-commit mode (staged diff) and a pre-push mode, covering contents, paths, commit messages, refs and the staged diff, plus the surfaces a working-tree scan cannot see: host-bound text swept through stdin before posting, `npm pack` output before any publish, tracked archive members expanded in memory, and merge commits; reporting locations only; registered in LV-11 and never a hosted-CI job. It is the mechanism that enforces the REQ-SCOPE-102 invariant. (REQ-SCOPE-103, REQ-SCOPE-102)
3. **Location-only overlap scan.** A scan comparing tracked files with the withheld corpus for the three overlap kinds REQ-SCOPE-104 names, whose index lives only in memory on the operator's checkout (no tracked or committed copy) and which sends nothing anywhere; run on each round's LV-11 at GATE-LIVE-1, with the release-gate review as backstop. (REQ-SCOPE-104)
4. **Term-list digest check (SD-008).** A local, location-only check that no tracked file holds the current term list's SHA-256 digest or any prefix of 8 or more hex characters of it, apart from the exempt line by path and the three exempt records by location that REQ-ARCH-1504 names; the digest is computed in memory and never printed or stored. (REQ-ARCH-1504)
5. **Build secret scan (SD-009).** A secret-pattern scan over tracked files and commits, locally and in the LV-11 pipeline, built on T3's credential-pattern set, and the rule that records hold only `provided: yes/no`. (REQ-SCOPE-107)

## Out of scope

- The credential-pattern data, matching and fake-credential convention: T3 (consumed).
- Redaction and refusal of credential values at runtime sites: T27, T33, T52, T60, T61.
- Changing the manifest's operating rules to name the new tools: the coordinator, when this ticket lands (hand-off §4.5 item 2).
- Opening, creating or editing `local-only-docs/`, a term list or the withheld corpus, and running `docs/planning/tools/hash-local-inputs.sh`: never, in any ticket.
- Editing the exempt frozen records: never (the publication-time purge decision is HUMAN-H11).
- The live runs: LV-11 at GATE-LIVE-0 (T106) and GATE-LIVE-1 (T121), on the operator's local runner.

## Acceptance criteria

- [ ] AC1 — With a synthetic term list, the sweep fails closed when `CONF_TERMS` points at a missing file, an empty file, or a list whose term count is below a synthetic floor, and never writes the list's contents, digest or byte length to any output or file. (REQ-SCOPE-103) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Seeded with a synthetic term in each surface (file content, path, commit message, ref name, staged diff, stdin text, a packed tarball member, a tracked archive member, a merge commit), the sweep reports each hit by location only and exits non-zero; the clean fixture repository passes. (REQ-SCOPE-103, REQ-SCOPE-102) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The sweep is registered in T1's LV-11 entry point and in no hosted-CI workflow; a check fails if a hosted workflow invokes it. (REQ-SCOPE-103) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — With a synthetic corpus, the overlap scan reports a copied identifier, a copied constant and a long copied word sequence by location only; after the run no tracked or committed path holds the index, and the scan makes no network call (asserted). (REQ-SCOPE-104) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — With a synthetic term list, the digest check finds the full digest and an 8-hex prefix planted in tracked fixture files, ignores a 7-hex prefix, honours one exemption by path and line and three by location, and prints neither the digest nor a prefix. (REQ-ARCH-1504) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The secret scan flags every fake credential from T3's convention planted in a tracked file and in a commit message, passes a negative corpus, and its own report says only `provided: yes/no` for any credential name. (REQ-SCOPE-107) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the CI rows on LV-11, run on the operator's local runner over the composed build: REQ-SCOPE-102, -103, -107 and REQ-ARCH-1504 at GATE-LIVE-0 (T106) and GATE-LIVE-1 (T121); REQ-SCOPE-104 at GATE-LIVE-1 (T121), with the release-gate review as its backstop. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — A-AC co-location: REQ-SCOPE-102's clauses (every artifact kind it lists) map to sweep surfaces in AC2, recorded as a table in the PR; REQ-SCOPE-107 is met by AC6. *(agentic · layer: engineered)*
- [ ] AC9 — ADRs: one per owned shared decision below; the interim-tool replacement and how the pre-commit and pre-push commands are invoked from a build worktree. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1504
REQ-SCOPE-102
REQ-SCOPE-103
REQ-SCOPE-104
REQ-SCOPE-107

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **confidentiality** (all five items, including the off-limits paths and the no-term-list-digest rule), **secrets**, **live-first acceptance**, **out of scope** (no hosted-CI confidentiality sweep), and the **public-API conventions** (T2) and **graph rules** (T8) as they land.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-007 the term-list loading contract; SD-008 the REQ-ARCH-1504 exemption list by path and by line; SD-009 the build secret-scan wiring and the `provided: yes/no` record rule.
- **Shared decisions consumed:** SD-001, SD-002, SD-003, SD-173 (T1); SD-024, SD-026, SD-175 (T3).
- **Anchors to re-confirm at build time:** A1:686–691; the Appendix B.4 path-and-line list (it names lines, so re-check them at build time without opening any term list).
- **Open questions and gaps:**
  - OQ-16 (answered, A): the operator supplies the term count and the corpus path through the environment when the sweep runs; no digest is ever recorded. Gaps MAP-PLAT G6 and G15 are settled by it.
  - Gap MAP-PLAT G7 (class 2): this ticket wires the build scan over T3's single pattern set; `secrets-sweep.mjs` stays the interim tool until it lands.
  - A-AC co-location: REQ-SCOPE-102 rides its twin REQ-SCOPE-103; REQ-SCOPE-107 has no design twin and is the only requirement for the build secret scan.
