# O4 — Readiness audit against meta-plan §11

**Stream:** O · **Kind:** review (readiness gate)
**Researched:** 2026-11-11
**Author:** O4 unit worker, Claude Code general-purpose subagent a4683e0963399ad79 (explicit opus/xhigh, verified by the coordinator before START)
**Ledger rows covered:** O4
**Allocated REQ range:** none (the dispatch allocates no block; O4 emits no requirement)
**Pins:** spec `docs/2_canonical_spec.md` SHA256 `f289b9c31fc9cb9dd6e16a65ddfc1e5a74a52b40286ee94b8ea74881e6b3e9b1` (after O3r1); repository HEAD `2485e6d`; blind coverage matrix `docs/planning/work/O4/blind/` (coverage-brief.csv `7e608509…`, coverage-ol.csv `32ea16a4…`, coverage-report.md `ce089345…`, all re-hashed equal at START). The full list of inputs and outputs with digests is in `READINESS_REPORT_artifacts/final-manifest.json`.
**Confidence overall:** high for the mechanical items (every count is reproduced by a kept script, and the internal peer re-derived five of them with its own code), medium for the semantic samples (41 requirement ids, 27 evidence claims, 48 contradiction rulings probed, not every row read in full).

All checks ran locally and read-only: phase 1 from 2026-11-11T00:28:45Z to 01:10Z, and phase 2 (the peer's issues and the coordinator's direction) from 01:35:59Z to the freeze. The scripts are kept in `docs/planning/work/O4/gen/` and their outputs in [`READINESS_REPORT_artifacts/checks/`](READINESS_REPORT_artifacts/checks/). A STOP-PAID file was present, and no paid call, network access, install or Docker use took place. `hash-local-inputs.sh` was not run.

## Summary verdict

<a id="verdict"></a>
**NOT READY.** Ten of the eleven items pass. Item 8 fails on two blocking findings:

- **FND-O4-001 (blocker), register state.** 188 open or deferred register rows name no real later owner and time, under the strict reading the coordinator adopted after the peer's I1. They are 178 findings and 10 obligations:
  - 153 findings name only done units;
  - 20 findings name no owner;
  - 5 findings name only the coordinator;
  - 10 obligations name only done units.

  FND-P10-004, FND-P12-004 and FND-P12-006 count as stale because they name only settled rulings. 174 of the 178 findings are cited nowhere in the spec, so they never reached O1's routing, and 75 are major. 150 of the 178 name REQ ids that all exist in the spec, so most closures are mechanical. The list is [`stale-register-rows.csv`](READINESS_REPORT_artifacts/stale-register-rows.csv). The fix is **O4r1**'s register-closure sweep, before O5.
- **FND-O4-002 (blocker), an unswept contradiction ruling.** `package-graph.csv` is the normative implementation graph. It still places `fleet` and `shared-state` at C3, against CR-34 ("C1 local, C2 remote"), REQ-ARCH-219, §2.2 and 68 C1 requirement rows. It places `scheduler` at C2, against §2.2's C1 deadline waker, §3.9's round 2a and 11 C1 rows. The fix is a text-only correction of three cells by **O4r1**, followed by a re-run of the graph and DAG checks.

Neither blocker touches round 1's content. Both belong to **O4r1** ("Repair the readiness blockers before ratification"), which the coordinator adds after O4's acceptance and runs before O5. Its acceptance review re-runs items 4, 5, 8 and 9. Two open operator questions remain, as the dispatch requires: the round-1 size trigger **O2-Q4** and the C0 live-path qualification **O1-Q1**. This audit does not settle either.

| # | Item | Verdict | Blocking | Non-blocking findings |
|---|---|---|---|---|
| 1 | OL obligations and unit closure | PASS | — | FND-O4-009 (trace units column) |
| 2 | Requirement records | PASS | — | FND-O4-006 |
| 3 | The live core | PASS | — | none new; O1-Q1 and O2-Q4 open at O5 |
| 4 | Parts | PASS | — | FND-O4-003, FND-O4-007 |
| 5 | Tier and build-round DAG | PASS | — | (FND-O4-002 is an item 8 defect: the tier cells create no upward edge) |
| 6 | Versions and policy | PASS | — | FND-O4-012 |
| 7 | Theses and hypotheses | PASS | — | — |
| 8 | Contradictions and locators | **FAIL** | FND-O4-001, FND-O4-002 | FND-O4-004, -005, -010, -013 |
| 9 | Confidentiality | PASS | — | FND-O4-011, FND-O4-014 |
| 10 | Evidence classes | PASS | — | — |
| 11 | Blind coverage | PASS | — | FND-O4-008, FND-O4-009, FND-O4-015 |

## 1. OL obligations and unit closure

<a id="item-1"></a>
**Method.** `gen/m1-ol-units.mjs` ([output](READINESS_REPORT_artifacts/checks/m1-ol-units.txt)) and an anchor walk (`gen/olwalk.mjs`) over `docs/OUTLINE_TRACE.md`, `units.json`, the ledger, `dispatch.csv` and `scope-exclusions.csv`. `plan.mjs check` and the build-memory `--planning` validator ran read-only, with the report written into the WIP.

**Evidence.**
- **The trace.** It holds 115 OL ids, none duplicated: 99 discharged and 16 process, with none open or de-scoped.
  - Every row has exactly one spec anchor, and all 115 resolve (0 unresolved).
  - Appendix F lists the same 115 ids with the same statuses (0 mismatches).
  - Every OL has at least one unit in `units.json`, and every unit OL exists in the trace.
- **The anchor walk.** All 115 anchors land on a section or requirement that carries the obligation (`READINESS_REPORT_artifacts/coverage-reconciled.csv`, column `anchor_or_finding`).
  - The weakest anchor is OL-053's, at §15.1. That section states the negotiation rule, and the per-protocol rows live in the parts (item 6).
- **The process rows O4 discharges.**
  - OL-015 and OL-072: the term grep and the sweep are clean (item 9).
  - OL-016: `plan.mjs check` reports 93 units, 93 ledger rows, 62 Q rows and 115 OL ids, with 0 violations and 0 warnings. `check-build-memory --planning` reports no violations ([output](READINESS_REPORT_artifacts/checks/plan-check.txt)).
  - OL-020 and OL-078: the brief's header declares a paraphrase, and DECISIONS records selected option text or paraphrase (Q-16).
  - OL-021: `budget-status.mjs` reports USD 0.7166 logged against the USD 150 cap, with the reserve at 58.99 against its floor of 40 ([output](READINESS_REPORT_artifacts/checks/budget-status.txt)).
  - OL-022: among the 110 dispatch rows after the Q-18 addendum, at most 2 started-to-last-heartbeat windows overlap. This is an upper bound on live workers.
  - OL-075: `A1_artifacts/load-bearing-claims.csv` has 57 rows. 55 are owned by done units, and LB-56 and LB-57 are context-only by their own text.
  - OL-080: the secrets sweep reports 0 hits.
- **The units.** 93 units: the 86 non-O units are all `done`, with tracked outputs. The 90 done units, O1 to O3r1 included, all have `accepted` as their last dispatch outcome. O4 is in progress, and O5 and O6 are open. `scope-exclusions.csv` has 0 rows, and DECISIONS has no `scope-exclusion:` line.

**Verdict: PASS.** The trace's units column lags the program: it omits P12r1 and the repair units, and it over-lists and under-lists some units (FND-O4-009). Coverage still holds at the anchors.

## 2. Requirement records

<a id="item-2"></a>
**Method.** `gen/m2-reqs.mjs` ([output](READINESS_REPORT_artifacts/checks/m2-reqs.txt)) parses all 2,333 Appendix A rows, every body requirement row and every `requirement-map.csv` last row. It also re-derives the emitted-id inventory independently, by parsing every accepted note's "Spec requirements emitted" sections, including multi-line bullets and addenda. A hand sample of 41 ids follows.

**Evidence (mechanical, all ids).**
- **Id sets.** Appendix A, the body and the map each hold 2,333 ids, with equal sets. There are no duplicates, every id matches `REQ-[A-Z]+-[0-9]+`, and the map shows 0 field differences.
- **Fields.** Every row has all nine Appendix A fields:
  - a section link that resolves to its own body anchor;
  - a non-empty hook;
  - a tier, with a round consistent with it;
  - a layer from the four-value ladder;
  - a disposition: adopted 2,204, revised 128, or merged 1 (REQ-ARCH-907 into REQ-ARCH-1000);
  - a reason.
- **Tiers.** C0 953 · C1 1,043 · C2 270 · C3 27 · spec 40. The §0.2 family-by-tier table matches cell for cell. Layers: engineered 177, fixture-verified 1,223, live-executed 888, public 45.
- **Owners.** 2,125 rows name one of the 40 parts. 208 rows name a cross-cutting label: `platform` 150, `spec-process` 31 and `docs` 27, defined at §2.11 (line 747) and §3.2 (line 828).
- **Inventory.** 2,324 ids are emitted by 86 non-O notes. Nine repair notes emit none: P12r1, S5r1, U6r1, U6r2 and X1r1–X1r5. O1 adds 4 and O3 adds 5, so the inventory equals Appendix A exactly.
- **Compound legs.** All 2,197 note-emitted adopted rows equal their note's text as word sequences. 2,179 are byte-normalized equal. 18 equal the note once its sub-bullet legs are joined: REQ-OBS-106, -113, -118, -123, -126; REQ-POS-217, -410, -421, -701, -703, -710, -716, -718, -719; REQ-SEC-204, -410, -413, -417. So no adopted row drops a leg.
- **Citations.** Every body citation `Unit:line` lands on the note line that carries the id (0 misses).
- **Revised rows.** For each of the 129 revised or merged rows, the generator measured how much of the note's wording the revised text keeps. The median is 0.97. The eight lowest were hand-read (below).

**Evidence (hand sample, 41 ids).**
- **The eight lowest revised rows** (REQ-POS-305, REQ-HST-219, REQ-ARCH-1003, REQ-KRN-226, REQ-SEC-108, REQ-KRN-113, REQ-POS-328, REQ-RUN-508). Each revision cites its ruling or finding: FND-O2-001, Q22-5 A, Q-22, RV-02, REQ-SEC-404/-405, CR-16, G1-4 and ADR-08. No leg is dropped without a stated reason.
- **33 systematic picks** (every 71st row; list in `work/O4/phase2.md`). All have a fitting section, hook, owner and layer, with two exceptions:
  - REQ-ARCH-926 ("generated tests are not trusted oracles") is a cross-cutting X3 rule owned by `contracts`, a weak fit.
  - REQ-OBS-331's hook reads "source source", as do 84 Appendix A hooks in all (FND-O4-006).
- **Hooks at C1 and later** are generic ("conformance kit in round N plus its round live leg"). They are acceptable, because those legs are planned in their own rounds.

**Verdict: PASS.** Label inconsistencies are recorded as FND-O4-006 (note, O6): the spec-tier rows are owned by `contracts` 5, `platform` 10 and `spec-process` 25; `platform` and `docs` overlap; REQ-ARCH-1500 to -1503 read "new" in the body against "adopted" in Appendix A; and 84 Appendix A hooks read "source source".

## 3. The live core

<a id="item-3"></a>
**Method.** I read §3.1–§3.11 and B.4, and re-derived the C0 paths and the spine from the Appendix A hooks, including from X4's `req-placement.csv` `x4_spine` column.

**Evidence.**
- **Specified.**
  - **C0 paths.** All 953 C0 rows carry a round-1 path: COMPOSED 647, HOST 74, CI 170, NONE 62. NONE splits into review 13, property 12, later 16 and release 21. These match §3.5–§3.6 and `c0-paths-o3.txt`.
  - **By leg:** LV-01 221, LV-02 97, LV-03 43, LV-04 83, LV-05 44, LV-06 39, LV-07 53, LV-08 30, LV-09 30, LV-10 59, LV-11 161, LV-12 15, LV-13 28, and none 50.
  - **The spine.** It is 178 rows, 154 live-layer and 24 fixed-ruling, split 118 / 44 / 5 / 11, reproduced independently. The five LV-12-only rows are REQ-PLAT-108, REQ-PLAT-224, REQ-SEC-103, REQ-SEC-900 and REQ-SEC-902.
  - **The exit rule** is REQ-ARCH-1502.
- **Budgeted.** Q-57 caps the round at USD 162 at list price: 532 run-equivalents, plus the Q-58 runner lines at USD 0.69. §3.8 carries the release conditions.
- **Small.** Q-56 ruled one spine-first round with a recorded fallback. **Open operator question O2-Q4 (not settled here):** by X4's method the sizing is 87 · 78 · 60 with spec-process rows counted, and 86 · 77 · 59 without them; behaviourally it is 101 · 90 · 69, or 100 · 89 · 68 without them. The conservative band exceeds "about 85" either way (§3.2; `o3r1-sizing.txt`). REQ-SCOPE-315, a spec-tier row, therefore stays held on O2-Q4.
- **Live path for every C0 row.** 891 of the 953 C0 rows have one. The 62 NONE rows close at their own layer and are listed as not live-verified (SR-03). They are an enumerated qualification of Q-19, already routed to the operator as **O1-Q1**. FND-O1-007 named O4 for this item, and its superseding row routes it to O5.

**Verdict: PASS.** The plan is specified and budgeted. The two qualifications, O1-Q1 and O2-Q4, are open operator questions for O5, not defects.

## 4. Parts

<a id="item-4"></a>
**Method.** `gen/m4-parts.mjs` ([output](READINESS_REPORT_artifacts/checks/m4-parts.txt)) walks the 40 parts of §2.2, and `gen/m5-dag.mjs` ([output](READINESS_REPORT_artifacts/checks/m5-dag.txt)) checks `package-graph.csv`.

**Evidence.**
- **Adoption paragraphs.** All 40 part sections carry a "Standalone adoption" paragraph. Twenty-three of them are O3's additions (FND-O2-026), which close O1's qualification (c).
- **Smallest adopters.** §2.3 names the smallest kernel-free adopter of each of the 13 standalone-required parts. LV-09 adopts six of them live.
- **Contract-anchor lists.** 37 parts carry a "Normative contract anchors" list into their owning notes. `documents`, `keystore` and `strategies` carry none (FND-O4-007).
- **Package graph.** `package-graph.csv` has 55 packages and 108 edges. A Kahn order covers 55 of 55, so it is acyclic, and no dependency sits at a later tier, `@Cn` qualifiers included.
- **Missing satellites.** It has no row for `trace-otel` or `engine-client`, which §2.4 invariant 4 names (FND-O4-003).

**Verdict: PASS**, with two minor findings for the repair unit.

## 5. The tier and build-round DAG

<a id="item-5"></a>
**Method.** `gen/m5-dag.mjs` rebuilt the part-slice DAG three ways. The node set was the same in all three: X3's slices plus every populated part and tier pair from Appendix A. The edge sets were:
- O3's hand-kept list, parsed as text from `work/O3/gen/dag-o3.mjs` and never executed;
- `package-graph.csv`'s part-level edges, honouring the `@Cn` qualifiers;
- their union.

**Evidence.**
- **All three are acyclic.** Hand-kept: 95 nodes and 207 edges, reproducing `dag-check-o3.txt`. Package graph: 95 nodes and 188 edges. Union: 95 nodes and 257 edges. Each has 0 edges to a later tier and 0 dependencies without an admissible slice.
- **The reconciliation the O3 caution asked for.** The hand-kept list is §2.4's seam graph (X3 §3), not the normative implementation graph.
  - 39 part edges are common.
  - 30 are hand-kept only: for example `effects>ledger`, `hosting>sandbox` and `kernel>effects`.
  - 32 are package-graph only: mostly `>contracts` edges, plus `sdk>…` and `compose>documents`.
  - Each extension still depends only on C0 or on earlier tiers, through `contracts` or a declared seam.
- **Tier cells.** Four parts have requirements that start before their first package tier. `identity` is declared at §8.5. `fleet`, `shared-state` and `scheduler` are FND-O4-002; their stale cells add no upward edge.

**Verdict: PASS.**

## 6. Versions and policy

<a id="item-6"></a>
**Evidence.**
- **Pins.** `standards-pins.csv` gives the revision, status, locator and negotiation rule for MCP, ACP, A2A, AG-UI, OTel GenAI, Agent Skills, AGENTS.md, the Open Agent Spec, A2UI and the Codex app-server.
  - §15.1 states the negotiation rule: a preferred revision, accepted older revisions, peer detection, a typed refusal, a recorded negotiated revision, and drafts behind a flag.
  - The part rows carry it: REQ-KRN-434 (MCP `auto|legacy|2026-07-28`, refusing on failure), REQ-POS-105 and REQ-POS-1002 (every protocol adapter), REQ-DX-263 (AG-UI 1.0, with 1.1 behind negotiation and a flag), REQ-ORC-420 (A2A), and §11.1's OTel re-pin.
  - Agent Skills and AGENTS.md are unversioned file formats, stated per field at §9.2 line 2643.
- **Policy as CI.** The dependency and licence rules map to checks.
  - REQ-PLAT-201 is an explicit licence allowlist: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause and ISC are allowed automatically, and other OSI terms get a scoped review.
  - REQ-DX-510, -511 and -513 (age floor, the Q-47 exception, lifecycle scripts) and REQ-ARCH-1105 and -1110 are all on LV-11 CI.
  - REQ-PLAT-232 is the spike-exclusion check.
- **Landscape delta.** The front matter records O1's delta: 2026-11-10T14:48:47Z–14:52:19Z, 171 of 205 rows moved, all dispositioned. REQ-SCOPE-207 asks for a delta "immediately before ratification", and no unit is assigned to repeat it (FND-O4-012, O5).

**Verdict: PASS.**

## 7. Theses and hypotheses

<a id="item-7"></a>
**Evidence.**
- **Theses (§16.1).** Each of T1 to T10 is marked, cites its evidence and names what is still untested:
  - supported: T1 (projection form), T2 (bounded impact), T4, T5 and T6;
  - supported as a design, with value untested until C2: T3;
  - supported, conditional: T7;
  - weakened: T8, T9 and T10.
- **Hypotheses (§16.2).** Each of Q-1 to Q-15 gives its current form and the unit that tested it, and is marked ready for O5. Q-15 is marked ready with OBS-L4-002 (trademark review) open.

**Verdict: PASS.**

## 8. Contradictions and locators

<a id="item-8"></a>
**Method.** I re-swept the contradiction register (B.3) and the synthesis rulings (B.2), resolved every locator and id, rechecked the counts wherever they recur, classified the register state in memory, audited the 40 spec-tier rows, and ran the lint and B.4 checks O4 owns. The working notes are `work/O4/phase3.md`.

**Contradiction re-sweep** (O3 caution; FND-O2-007).
- **Probes.** I probed all 48 CR rows (CR-01 to CR-48) over the spec body. The losing sides of CR-06, CR-10, CR-16, CR-19, CR-24 and CR-25 are absent. The winning sides of CR-01, -03, -04, -05, -11, -13, -14, -20, -35, -36, -38 and -48 are present.
- **FND-O2-007.** Its named residues are folded: REQ-KRN-422, REQ-HST-142, REQ-HST-161, REQ-POS-1008, REQ-ORC-138, REQ-RUN-112, REQ-RUN-501 and REQ-KRN-225.
- **SR rows.** Spot checks of SR-03, SR-05, SR-10, SR-15, SR-19 and SR-21 are consistent.
- **Two residues remain.**
  - CR-34 and ADR-24 in `package-graph.csv` (**FND-O4-002, blocker**).
  - Appendix H's pi row reads "host (RPC/SDK)", against REQ-POS-328 as revised under G1-4 (FND-O4-010).

**Locators.**
- `check-citations.mjs docs/2_canonical_spec.md` reports 0 unique citations and 0 failures, run with `protocol.allow=never` so that no lazy fetch could occur ([output](READINESS_REPORT_artifacts/checks/m8-check-citations.txt)).
- All 4,340 relative links resolve, including line ranges and anchors (0 broken; [output](READINESS_REPORT_artifacts/checks/m8-links.txt)).
- Every REQ, FND, OBS, ADR, CR and SR id cited anywhere in the spec resolves: 10,094 citations, with only the reservation notes REQ-KRN-559 and -599 unresolved, which §0.2 explains ([output](READINESS_REPORT_artifacts/checks/m8-prose-ids.txt)).
- O3's normative prose without an id, in §12.1, §12.3, §13.3, §13.5, §1.3 and §9.7, spans 19 lines, and every id it cites exists. The eight lines that cite only an FND-O2 row are adoption stories or note-anchor lists, not new rules.

**Accept and adapt rows folded.**
- O3's acceptance replayed all 673 edits.
- O4 spot-checked FND-O2-007, -026, -028, -029, -036, -071, -106 and -117 at their anchors.
- FND-O2-028's fold is incomplete on the tier cells and the two satellites (FND-O4-002, FND-O4-003).

**Counts** ([output](READINESS_REPORT_artifacts/checks/m8-counts.txt)). These all agree with Appendix A:
- the 46 per-section count lines;
- the reserved-id table's 86 blocks, which agree with the dispatch allocations;
- the map's tiers;
- 953 = 920 + 26 + 7.

These disagree (FND-O4-004):
- R-01 at §15.2 (line 4849) still says 946;
- §3.9 says 1,044 for round 2 (1,043) and 272 for round 3 (270);
- the reserved-id table lacks O3's REQ-ARCH-1500–1599 block;
- §0.2 line 130 says "Eight repair notes emit none" and omits P12r1, which makes nine.

**Register state** ([output](READINESS_REPORT_artifacts/checks/m8-registers.txt)).
- **The reading** (strict, after the peer's I1). A unit token counts only if it names a done unit or O4–O6. A Q-ruling counts as a later owner only if it is the pending Q-23; a settled ruling names no owner.
- **Findings.** 5,931 rows hold 1,250 ids. 593 are open or deferred, and none is a blocker or critical. Of those:
  - 415 name a later owner (O5, O6, a build round or the operator) in their active clause;
  - 153 name only done units;
  - 20 name no owner;
  - 5 name only the coordinator.
- **Obligations.** 1,125 rows hold 248 ids. 177 are open or carried: 167 name a later owner, and 10 name only done units.
- **The 188 stale rows** (90 minor, 75 major, 12 info and 1 note, plus the 10 obligations) are **FND-O4-001, blocker**. Only one stale major, FND-P12-004, names no REQ id.
- **Rows naming O4.** 408 findings and 8 obligations name O4 as an active owner, almost all "O4 (readiness)". `current-register-proposals.md` routes all 408 findings and 7 of the obligations onward, with every prior field as an exact prefix; the only exceptions are the two obligation status cells (OBS-A4-002 and OBS-A3-003 become satisfied). FND-A1-008's onward owner is O4r1 only. OBS-007 is routed in this report only (item 9).

**Spec-tier rows** (40, whose hooks name the O4 audit).
- **Met at spec level:** REQ-ARCH-231, -914, -915, -1001, -1002, -1003, -1004, -1100, -1107, -1200, -1201, -1202, -1208, -1209, -1210, -1212, -1300, -1301, -1304, -1305, -1306, -1502; REQ-HST-249; REQ-POS-120, -1400, -1402 (scoped to Q-59's reads), -1403; REQ-SCOPE-100, -101, -105, -112, -113, -208, -316, -317.
- **Held:**
  - REQ-SCOPE-315 on O2-Q4;
  - REQ-SCOPE-207 on FND-O4-012;
  - REQ-ARCH-1000 on FND-O4-002 and FND-O4-010;
  - REQ-ARCH-1109, whose register is complete but whose R-01 count is stale (FND-O4-004);
  - REQ-ARCH-907, merged into REQ-ARCH-1000.

**Checks O4 owns.**
- **The glossary lint** (REQ-ARCH-109; OBS-A3-003; [output](READINESS_REPORT_artifacts/checks/lint-glossary.txt)). The spec does not pass (FND-O4-005).
  - **Scope.** All 2,333 requirement sentences, plus the non-row lines of §0–§16 for the strict rules, with code spans and citations stripped.
  - **Hits.** Strict banned forms give 32 hits in 31 requirement rows: arm 12, artefact 13 (including 6 C0 rows), bare control or execution plane 5 and thread 2. REQ-IMP-127 hits twice.
  - **Non-row lines.** "Arm" appears at spec lines 893, 911, 2186 and 3630, and "artefact" at 2557, 3845 and 4672. Four control or execution plane lines (351, 3259, 3405 and 4866) need a reading.
  - **Not mechanized.** The rules for turn, step, capability, workflow, eval harness, orchestration, task, profile, the planning ledger, unqualified T and H ids, Lab and the notation.
  - **Severity.** The readout discharges OBS-A3-003's readiness block: the lint now exists and its result is recorded. The failures are wording, with no semantic contradiction, and REQ-ARCH-109's binding check is the LV-11 CI gate in round 1. So FND-O4-005 is minor, not blocking.
- **The B.4 lint** (FND-X3r1-002; [output](READINESS_REPORT_artifacts/checks/lint-b4.txt)). Four of B.4's five decision rows record no option-by-ruling sweep (FND-O4-013, O5).
- **OBS-S7-001.** No LangChain HITL dependence entered the spec. LangChain has 5 mentions, all of them survey, obligation or disposition rows.

**Verdict: FAIL**, on the blockers FND-O4-001 and FND-O4-002.

## 9. Confidentiality

<a id="item-9"></a>
**Evidence** ([output](READINESS_REPORT_artifacts/checks/m9-confidentiality.txt)).
- **Term grep.** `grep -rinf local-only-docs/confidentiality-terms.txt $(git ls-files)` over 2,023 tracked files printed **0 hit lines**. Only locations were captured.
- **Sweeps.** `confidentiality-sweep.sh` reports clean, with 50 terms over contents, paths, commit messages and refs. The secrets sweep reports 0 hits over 2,023 files and 4 environment values.
- **Local-only support.** The spec cites no `local-only-docs/` path.
  - A4 §5 restates the withheld-corpus lessons, F17 to F23, and each carries an official-docs, paper or first-principles class.
  - A4 §2.1's re-derivation column is filled for P-01 to P-12, so OBS-A4-002 is satisfied.
  - T10 is marked on Heniochos's own evidence.
- **Prior-program records.** 15 note findings carry prior-program as their only evidence class, once "first principles" and "public sources" count as non-local support (A4 F8 and F20 drop out; peer I7) ([output](READINESS_REPORT_artifacts/checks/m9-localonly.txt)). Eight A4-derived scope rows rest, in A4's lessons register, on those records. Each is also backed by an operator ruling or a first-principles rule. Whether those prior-program repositories are public at the cited SHAs cannot be checked offline (FND-O4-011; OBS-004, routed to O5).
- **OBS-007** needs `hash-local-inputs.sh`, which this dispatch forbids. Its onward route is O5: the operator chooses a location-only comparison kept outside committed files, or closes it as moot. No superseding row is proposed, because the current OBS-007 row carries a digest prefix of a local-only file, which a prefix-keeping row would copy after Q-60.
- **Digest prefixes in tracked records (FND-O4-014, minor).** A location-only check ([output](READINESS_REPORT_artifacts/checks/digest-prefix-check.txt)) finds three pre-Q-60 tracked records that carry a 16-hex prefix of the local-only term list's digest: `docs/planning/DECISIONS.md:199` (Q-25), `docs/research/A1_inputs_and_obligations.md:81` (§1.2) and the OBS-007 row at `docs/planning/registers/observation-obligations.csv:25`.
  - REQ-ARCH-1504 exempts only A1 line 41, and LV-11 checks only the full digest.
  - O4r1 lists these locations in the B.4 publication-time purge information item, and extends LV-11's location-only check to digest prefixes of 8 or more hex characters. The purge decision is O5's.
  - No file O4 writes contains any such prefix. The check printed no digest or prefix.

**Verdict: PASS.** No load-bearing claim was found that rests solely on `local-only-docs/`.

## 10. Evidence classes

<a id="item-10"></a>
**Method.** I sampled 27 claims across the tiers: §1.3's four legs, the conjunction test and the per-tier status table (6); §1.1 at line 328; line 363; line 1071 (Linux conditional); REQ-ARCH-1203; NFT-1 to NFT-6 (6); the REQ-RUN ledger target at line 1486; REQ-SEC-113's S1 reference of about 10 ms at line 2051; the T1, T2, T3, T7, T9 and T10 marks (6); the provider fixtures at line 984; Q-15's trademark row; and §14.2's planning-target rule.

**Evidence.**
- Every performance value is a "planning target", each with its measured basis or "provisional" (§14.2).
- Platform claims are scoped to measured hosts (macOS 14.4; Linux only if LV-12 passes).
- Novelty claims are stated as falsifiable legs with their closest incumbents.
- The four-layer ladder separates target layers from what a round-1 path reaches (SR-22).
- No adoption or performance claim is presented as established.

**Verdict: PASS.**

## 11. Blind coverage (Q-28)

<a id="item-11"></a>
**Method.** The blind matrix is read-only to O4, and its hashes were verified. `gen/m11-blind.mjs` parses the notes' Question coverage tables and their "What I did not examine" sections. `gen/m11-reconcile.mjs` writes [`coverage-reconciled.csv`](READINESS_REPORT_artifacts/coverage-reconciled.csv): 178 rows covering 115 OL rows, 36 brief asks and every report item, anomaly, gap and open question.

**Evidence.**
- **The blind result.** Brief asks: 32 full, 3 partial (BR-19, BR-27, BR-28) and 1 none (BR-01). OL rows: 107 covered, 8 covered-weak and 0 uncovered.
- **The notes.** 84 notes carry Question coverage tables, with 812 rows:
  - 665 answered;
  - 47 partial, each with its reason or route in the status cell;
  - 4 not answered, each dispositioned in its own cell (S1r1 Q5 to X4; S7's Kilo start-up leg; X3 Q4 answered at G2; X5 Q12 routed per row);
  - 96 with non-standard labels.

  A1 to A4 predate Q-28 and carry no table.
- **Reconciliation.** 91 rows are consistent, 78 are resolved with an anchor and 9 are findings. BR-27 resolves at the landscape header (lines 1 and 28). BR-28 and RPT-G2 route to FND-O4-015 (note, O5), because the dispatch allows no "out of scope" disposition (peer I8).
- **The eight covered-weak OLs** resolve at REQ-SCOPE-113, the dispatch register, §15.1, REQ-SCOPE-112, the landscape-then-meta-plan order, REQ-KRN-107 and §1.5. OL-104 is the exception (FND-O4-008).
- **The clause gaps** resolve as follows:
  - LangChain: Appendix H H.2.
  - MetaHarness: A1:85 and A4:83.
  - OL-112: REQ-RUN-335.
  - OL-113: §11.3.
  - OL-117: REQ-SCOPE-309 and REQ-KRN-512.
  - OL-102: §9.2.
  - OL-096: REQ-KRN-434.
  - OL-079: REQ-PLAT-232.
  - OL-078: Q-16's convention.
- **G4.** The non-goals are not explicitly ratified (FND-O4-008, O5).
- **Units column.** The anomalies in §3.A–B and item 10 are units-column defects (FND-O4-009).

**Verdict: PASS.** Every mismatch is dispositioned.

## Findings register

<a id="findings"></a>
Rows: `READINESS_REPORT_artifacts/current-register-proposals.md`. **O4r1** is the repair unit the coordinator adds after O4's acceptance ("Repair the readiness blockers before ratification"). It owns FND-O4-001, FND-O4-002 and the repair-unit part of FND-O4-014. "Repair unit" elsewhere means a text-only correction unit proposed to the coordinator before O5. No accepted unit gets work.

| Id | Severity | Claim (short) | Owner (landing) |
|---|---|---|---|
| FND-O4-001 | **blocker** | 188 open or deferred rows (178 findings, 10 obligations) name no real later owner and time | O4r1: register-closure sweep |
| FND-O4-002 | **blocker** | `package-graph.csv` tiers fleet C3, shared-state C3 and scheduler C2 contradict CR-34, §2.2, §3.9 and their C1 rows | O4r1: text-only correction, then re-run the graph and DAG checks |
| FND-O4-003 | minor | `trace-otel` and `engine-client` are missing from `package-graph.csv` | repair unit |
| FND-O4-004 | minor | Stale counts: R-01 946; §3.9 1,044 and 272; no O3 block in the §0.2 table; line 130 omits P12r1 | repair unit |
| FND-O4-005 | minor | REQ-ARCH-109's lint fails: 32 hits in 31 rows, plus 7 non-row lines | repair unit (or a baseline O6 carries) |
| FND-O4-006 | note | Owner and disposition labels inconsistent (spec-tier owners, platform and docs, "new" against "adopted", "source source" in 84 hooks) | O6 |
| FND-O4-007 | minor | `documents`, `keystore` and `strategies` lack contract-anchor lists | repair unit |
| FND-O4-008 | minor | Landscape non-goals de-scoped without an explicit operator row | O5 |
| FND-O4-009 | note | OUTLINE_TRACE units column at its seeding state | repair unit (with O4r1's FND-O4-001 sweep) |
| FND-O4-010 | minor | Appendix H's pi row against REQ-POS-328 as revised | repair unit |
| FND-O4-011 | note | Eight A4-derived rows rest on prior-program records whose public status is unconfirmed offline | O5 |
| FND-O4-012 | note | REQ-SCOPE-207's pre-ratification delta has no owner | O5 |
| FND-O4-013 | minor | Four B.4 decision rows lack an option-by-ruling sweep (REQ-ARCH-1002) | O5 |
| FND-O4-014 | minor | Three pre-Q-60 tracked records carry a 16-hex prefix of the term list's digest (location only: DECISIONS.md:199, A1:81, observation-obligations.csv:25) | O4r1: B.4 purge-list item and LV-11 prefix check; O5: the purge decision |
| FND-O4-015 | note | Two historical pre-planning details (the Zed review, the second-pass model) are recorded nowhere | O5 |

## Open questions for O5

<a id="o5"></a>
1. **O2-Q4, the round-1 size trigger.** Operator. The bounded facts are in item 3, and O4 does not settle it.
2. **O1-Q1, the C0 live-path qualification.** Operator. It covers the 62 NONE rows and the HOST and CI binding (SR-03).
3. **O1-Q4 (953 or 934), O2-Q7a (C1 Harbor backend) and O2-Q7b (Linux development loop).** Operator. Each should first be given its option-by-ruling sweep (FND-O4-013).
4. **Ratification of the §1.5 non-goals** (FND-O4-008). Operator.
5. **The prior-program pins behind the eight A4-derived rows** (FND-O4-011; OBS-004). Operator.
6. **OBS-007, which needs the hash tool.** Operator: a location-only comparison kept outside committed files, or close it as moot. No register row is proposed for it (FND-O4-014).
7. **The publication-time purge decision** for the locations in FND-O4-014. Operator.
8. **The historical pre-planning details** (FND-O4-015). Operator.
9. **The pre-ratification landscape delta** (FND-O4-012). Coordinator at O5.
10. **O4r1 and the text corrections.** Coordinator, before O5. O4r1 takes the two blockers and FND-O4-014's repair part; a text correction takes the other repair-unit findings. Afterwards, a confirmation pass re-runs `gen/m5-dag.mjs`, `gen/m8-registers.mjs`, `gen/m8-counts.mjs` and `gen/digest-prefix-check.mjs`.

## Peer review and phase-2 resolutions

<a id="peer"></a>
**The peer.** A fresh read-only internal peer returned **PASS 4 / PARTIAL 2 / FAIL 0**. It confirmed both blockers as real, blocking and correctly sized. Its report is saved byte-exact at `docs/planning/work/O4/peer/O4-peer-report-verbatim-2026-11-11.md`, and the coordinator's direction (2026-11-11) is binding.

**Dispositions.**
- **I1** (strict reading of FND-O4-001): **resolved.** The token filter now recognises done units such as P11, P12 and T1, and settled rulings no longer count as owners. The counts are 178 findings and 10 obligations, 188 rows (item 8; `stale-register-rows.csv`).
- **I2** (mostly mechanical closure): **resolved.** FND-O4-001 now says that 150 of the 178 name REQ ids that exist in the spec. Its landing adds "a text repair, or an O5 row" for content that did not land.
- **I3** (lint scope): **resolved.** The scope, the count of 32 hits in 31 rows, the 7 non-row lines and the unmechanized rules are stated, and the repair's scope is widened (FND-O4-005).
- **I4** (lint severity): **resolved.** Item 8 gives the reading: the readout discharges OBS-A3-003's block, and the LV-11 gate is binding.
- **I5** (line 130): **resolved.** Added to FND-O4-004.
- **I6** ("source source"): **resolved.** FND-O4-006 now states 84 hooks.
- **I7** (local-only recount): **resolved.** The screen counts first-principles and public-source classes, so the recount is 15 (item 9; `m9-localonly.txt`).
- **I8** (blind "out of scope" rows): **resolved.** BR-27 resolves at the landscape header. BR-28 and RPT-G2 route to FND-O4-015 (note, O5).
- **I9** (prefix exceptions): **resolved.** The two status cells and FND-A1-008's O4r1-only onward owner are stated here and in the proposals header.
- **I10** (OBS-007), widened by the coordinator: **resolved.** The OBS-007 superseding row is removed, so 7 obligation rows remain. The O5 route is in item 9 only. FND-O4-014 records the three pre-Q-60 locations by path and line. The location-only check finds no prefix in any file O4 writes.

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Audit the spec against the meta-plan §11 readiness checklist, including confidentiality and the live-verified core | Items 1–11; summary verdict | answered |

## What I did not examine

- **Full reading of every row.** I did not read every requirement row, CR ruling, SR row or accept and adapt row in full; I sampled 41 ids, 27 claims, 48 CR probes and 8 fold anchors. *Disposition:* deferred to the O4 internal peer (`work/O4/peer-request.md`); O6 owns the exhaustive A-AC pass (FND-O2-001).
- **Prior-program repositories.** I did not check whether they are public at their cited SHAs, because that needs the network. *Disposition:* observation obligation OBS-004, re-owned to O5 (FND-O4-011).
- **`hash-local-inputs.sh` and OBS-007.** Not run, by dispatch rule. *Disposition:* OBS-007 re-owned to O5.
- **Candidate glossary forms and unmechanized rules.** The lint lists bare *agent*, *session*, *runtime*, *envelope* and *manifest* without adjudicating them. It does not mechanize turn, step, capability, workflow, eval harness, orchestration, task, profile, the planning ledger, unqualified T and H ids, Lab or the notation. *Disposition:* carried with FND-O4-005.
- **"What I did not examine" sections in the notes.** O4's keyword screen leaves 37 sections whose items are worded without a routing keyword. They were accepted at each unit's acceptance and were not re-adjudicated. *Disposition:* out of scope, because acceptance owns them.
- **The 408 routed findings that name O4.** Each was checked mechanically for a named later owner, but not read for content. *Disposition:* their onward owners, as routed.

## Open questions

1. O2-Q4, O1-Q1, O1-Q4, O2-Q7a and O2-Q7b: the operator, at O5 (above).
2. Whether the repair unit revises the 31 lint rows and 7 lines or records them as a baseline (FND-O4-005): the coordinator.
3. Whether OUTLINE_TRACE's units column is refreshed before it freezes at O5 (FND-O4-009): the coordinator.

## Spec requirements emitted

None. O4 has no allocated range.

## Proposed register entries

All proposed rows are in [`READINESS_REPORT_artifacts/current-register-proposals.md`](READINESS_REPORT_artifacts/current-register-proposals.md). Their CSV headers equal the registers'. The file is checked with `csvcheck.mjs` (exit 0), `landcheck.mjs` (1 false positive: "O1-Q1" and "O2-Q4" read as unit ids) and O4's own prefix check (415 superseding rows, 0 violations). The only field that is not prefix-kept is the obligation `status` cell of OBS-A4-002 and OBS-A3-003.
- **sources.csv:** none.
- **findings.csv:** 15 new rows (FND-O4-001 to -015), plus 408 superseding rows that route every open or deferred finding naming O4 onward. Their dispositions and severities are unchanged.
- **observation-obligations.csv:** 7 superseding rows. OBS-A4-002 and OBS-A3-003 become satisfied. OBS-002, -003, -004, -S7-001 and -S7-004 stay open with onward owners. OBS-007 gets no row (FND-O4-014), and its O5 route is in item 9.
- **resource-log.csv:** 1 elapsed_minutes row.
