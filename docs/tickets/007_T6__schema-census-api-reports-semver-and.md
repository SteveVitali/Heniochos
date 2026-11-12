# T6 — Schema census, API reports, semver and release gates

- **Sequence:** 7 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T3
- **Run:** `implement-spec spec=docs/tickets/007_T6__schema-census-api-reports-semver-and.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures

## Goal

Put the public-API stability machinery in place before any part ships an entry point: the declaration census and the rule for what may enter `contracts`, per-subpath and per-entry API reports, independent semantic versioning with a breaking-change classifier that gates every report change, versioned schema ids independent of package versions, the deprecation record with its generated registry and lint, the Node-line drop rule, and the release-gate framework that later tickets arm (drift, public-only examples, duplicate error brands, abort cleanup, untrusted-schema execution). All of it runs as CI checks in T1's LV-11 entry point.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-PLAT-411](../2_canonical_spec.md#req-req-plat-411)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-325](../2_canonical_spec.md#req-req-pos-325)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-113](../2_canonical_spec.md#req-req-dx-113), [REQ-DX-123](../2_canonical_spec.md#req-req-dx-123), [REQ-DX-160](../2_canonical_spec.md#req-req-dx-160), [REQ-DX-161](../2_canonical_spec.md#req-req-dx-161), [REQ-DX-163](../2_canonical_spec.md#req-req-dx-163), [REQ-DX-164](../2_canonical_spec.md#req-req-dx-164), [REQ-DX-167](../2_canonical_spec.md#req-req-dx-167), [REQ-DX-168](../2_canonical_spec.md#req-req-dx-168)
- **Spec sections:** [§12.6](../2_canonical_spec.md#s12-6) section text above its table; [§4.4](../2_canonical_spec.md#s4-4) section text (the testkit release gates); [§9.6](../2_canonical_spec.md#s9-6), REQ-POS-325's row only.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L7:805 (`docs/design/L7_test_strategy_ci.md`)
  - P3:1031 (`docs/research/P3_pi_openclaw.md`)
  - U1:1369, :1375, :1413, :1414, :1416, :1417, :1420, :1421 (`docs/design/U1_sdk_packages.md`)
  - U1:879–947, Part U1-D versioning and deprecation of the public API (`docs/design/U1_sdk_packages.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-002 LV-11 entry point and check registry, SD-004); T2 (SD-146 error brand, SD-147, SD-148, SD-152 the warn-once deprecation emitter, SD-153 identifier grammars); T3 (SD-024 schema pipeline and drift gate, SD-026, and the subpath list it fixed).

## In scope — deliverables

1. **Declaration census and the `contracts` entry rule (SD-158).** One declaration site per contract type, with a CI census that fails when a name `contracts` exports is declared again in any package; the entry rule (two packages with no dependency between them share it in a seam, payload, document or process-boundary message); a separate API report per `contracts` subpath. (REQ-DX-123, REQ-DX-113)
2. **API reports and semver (SD-155).** A committed API report per public entry point; independent semantic versioning per package; a breaking-change classifier covering every case REQ-DX-161 lists; a CI gate that fails when a report changes without a recorded bump of at least the implied size; the stability policy every part's public seam package follows. (REQ-DX-167, REQ-DX-160, REQ-DX-161, REQ-POS-325)
3. **Schema-id versioning (SD-157).** Record and document schemas with their own versioned ids independent of package versions, a schema major running beside its predecessor, the document `apiVersion` retirement cycle, and ledger kinds never migrated. (REQ-DX-164)
4. **Deprecations (SD-156).** The deprecation record fields, a generated registry, emission through T2's warn-once emitter, removal only in a major on or after the record's date, and a lint for a missing field or a past-due symbol. (REQ-DX-163)
5. **Node-line drop rule.** REQ-DX-168's rule on when a supported Node line may leave (end of life, in a major) and what adding a runtime's conformance costs (a minor), encoded in the classifier and reviewed. (REQ-DX-168)
6. **Release-gate framework.** The five release-gate families REQ-PLAT-411 lists (generated-artifact drift; examples on public exports only; duplicate error brands; cleanup on abort; untrusted-schema execution), each a registered check that arms as the packages it covers land; the C1 transport-extension slice is excluded. (REQ-PLAT-411)

## Out of scope

- The schema source, generation and drift gate itself: T3 (consumed; this ticket gates on it).
- The package-graph, naming, export and example rules: T8.
- Tested trains, changesets, train notes and the SDK re-export check: T111 (1b). Release evidence: T112 (1b).
- Each part's own API report content: each part ticket, through this framework.
- REQ-PLAT-411's C1 transport-extension slice.
- The live closure: LV-11 over the composed build (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — Declaring again, in a fixture package, a name `contracts` exports fails the census; a type used by one package only, or by two packages with a dependency between them, is refused entry to `contracts` by the entry-rule check. (REQ-DX-123, REQ-DX-113) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Each `contracts` subpath has its own committed API report, and so does every public entry point; removing a subpath report fails CI. (REQ-DX-113, REQ-DX-167) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The classifier marks each REQ-DX-161 case as breaking (one fixture per case: a removed closed-vocabulary value, a removed event kind, a schema-id major change, a payload version change without an upcaster, a loosened safety default, a removed satellite, a moved entry point); a report change with a smaller recorded bump fails the gate, and a matching bump passes. (REQ-DX-161, REQ-DX-160, REQ-DX-167, REQ-POS-325) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A schema major bump keeps the previous major loadable beside it; a package version bump leaves schema ids unchanged; a ledger kind migration is refused by a check; the `apiVersion` retirement date is computed from the record. (REQ-DX-164) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The deprecation lint fails on each missing field, on a removal date less than six months after the deprecating release, and on a past-due symbol still present; the registry regenerates byte-identically; the code is emitted once per process. (REQ-DX-163) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Review AC: the classifier treats dropping a Node LTS line before its end of life, or outside a major, as breaking, and adding a runtime's conformance as a minor; the PR records the review. REQ-DX-168 is listed as not live-verified. *(agentic · layer: engineered)*
- [ ] AC7 — Each release gate REQ-PLAT-411 names is a registered check with a passing and a failing fixture (a drifted generated file, a non-public import in an example, two error brands for one code, a stream left open after abort, an untrusted schema reaching a code generator); a gate whose packages have not landed reports not-run with its reason, never a pass. (REQ-PLAT-411) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the CI rows (REQ-DX-113, REQ-DX-123, REQ-DX-160, REQ-DX-161, REQ-DX-163, REQ-DX-164, REQ-DX-167, REQ-PLAT-411, REQ-POS-325) on LV-11 over the composed build (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1). REQ-DX-168 owes no leg: it closes at its engineered review (AC6) and the release gate. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADRs: the release-gate framework and how each gate arms (gap MAP-F R-10); and one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-113
REQ-DX-123
REQ-DX-160
REQ-DX-161
REQ-DX-163
REQ-DX-164
REQ-DX-167
REQ-DX-168
REQ-PLAT-411
REQ-POS-325

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (compositions use public exports only, with dated deprecation), **reserved strings** (removing a registered value is breaking), **live-first acceptance**, **out of scope** (no publication), **precedence and the settled-wording table**; and the **public-API conventions** (T2).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-155 API report format, version-bump rule and breaking-change classifier; SD-156 deprecation record fields, generated registry and lint; SD-157 schema-id versioning and `apiVersion` retirement; SD-158 the declaration census.
- **Shared decisions consumed:** SD-001, SD-002, SD-004 (T1); SD-146, SD-147, SD-148, SD-152, SD-153 (T2); SD-024, SD-026 (T3).
- **Anchors to re-confirm at build time:** U1:1369–1421 and Part U1-D; L7:805; P3:1031.
- **Open questions and gaps:**
  - Gap MAP-F R-10 (class 2): this ticket wires the framework and each gate arms as its packages land; ADR.
  - Gap MAP-MS G5 (class 2): T3 fixed the subpath list; this ticket gives each subpath its API report.
  - Gap MAP-MS R1 (class 2, ordering): T2 and T6 land before every part ticket.
  - A-AC co-location: REQ-POS-325 rides the API-report and semver deliverable (twin REQ-DX-167); no conflicting clause was found.
  - No open question touches this ticket.
