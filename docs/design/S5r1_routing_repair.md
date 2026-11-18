# S5r1 — Append-only repair of unfinished injection-defense routing

**Stream:** S · **Kind:** review
**Researched:** 2026-10-27
**Author:** S5r1 fresh native worker, GPT-6 Astra / Extra High
**Ledger rows covered:** S5r1
**Allocated REQ range:** REQ-SEC-800 … REQ-SEC-899 (unused)
**Pins:** Local frozen S5 primary SHA-256 `9ad12288cac1f114ff41f692baa45ca71f41ffed72db8dd8545f8ce0fbed3c27`; all original artifact hashes in `S5r1_artifacts/frozen-s5-sha256.json`. Statistical paper arXiv 2503.01747v3, existing SRC-E2-003; no new repository or package pin.
**Confidence overall:** high for textual preservation and deterministic routing; no runtime defense evidence or new statistical coverage measurement.

## 1. Scope and acceptance boundary

This is a dated repair addendum to the frozen, still-unaccepted `docs/design/S5_injection_ifc.md`; it does not edit that note or its artifacts. The independent review at `docs/planning/reviews/2026-10-27_S5_acceptance_routing_failure.md` remains **8 PASS / 0 PARTIAL / 1 FAIL**. Only failed group9 (unfinished finding routing) is repaired here. Groups1–8 are not re-reviewed or re-scored, and no observation obligation is satisfied.

This review owns no new product part. Meta-plan section8 per-part interfaces, lifecycle, adoption, resource and tier/build-round design sections therefore do not apply. Existing defense contracts, requirements, tiers and execution gates remain with the original return and downstream owners. Q-41/Q-48 and the Q-6/Q-47 dependency rule are unchanged. The worker made no product code, installations, model/runtime defense experiments, Docker operations or paid calls; STOP-PAID remains in force.

The six full corrected inherited rows live only in `S5r1_artifacts/corrected-findings.csv`. They are deliberately absent from this note's Proposed register entries: the original proposals have not been merged. After independent acceptance of this addendum, the coordinator applies the original S5 proposals and then immediately overlays the six corrected copies, verifies actual routing, and separately verifies parent acceptance. This ordering preserves the original contributions and avoids overwriting the repair with a later original merge. No worker acceptance is implied.

## 2. Findings

### F1 — Complete historical rows remain open while downstream responsibilities remain

**Claim:** The six original `adapt` proposals suppress unfinished work under the actual routing helper; append-only corrections restore the prior statuses without discarding any contribution.
**Status:** VERIFIED for deterministic document routing; proposed merge remains unaccepted.
**Evidence class:** local-measurement; derivation.
**Evidence:** `docs/planning/tools/coordinator/rows.mjs` lines1–12 and `csv.mjs` define last-row selection and the token-boundary matcher. `S5r1_artifacts/routing-results.md` records the executed replay, exact claim/history assertions and complete route matrix; the original note and its findings mirror were read in full and compared. The failure review records group9 and the unchanged 8 PASS / 0 PARTIAL / 1 FAIL tally.
**Retrieved:** 2026-10-27T01:32:35Z (routing measurement); local-read details in `docs/planning/work/S5r1/progress.md`.
**Counter-evidence:** The submitted text already retained all prior claims and histories, and the other two defer rows remained discoverable. Neither fact repairs the six `adapt` rows because the helper tests disposition before landing text. The helper also matches accepted-unit historical tokens; it does not infer whether a responsibility is completed.
**Implication for the spec:** Preserve incomplete downstream obligations in dispatchable rows; a completed design contribution does not close execution, integration or a foreign co-owner's work. Apply the original proposal then the correction, never in reverse order.
**Outline delta:** CORRECTS the routing of OL-031 and OL-042 evidence; no change to their defense design or claimed maturity.

### F2 — Ordinary Wilson requires the declared binomial sampling unit

**Claim:** Ordinary Wilson intervals are limited to declared independent Bernoulli units under their binomial sampling assumptions; pooled adaptive attempts and fractional case means require a justified case-aware method before confirmatory coverage claims.
**Status:** VERIFIED as source scope and design derivation; replacement method unresolved.
**Evidence class:** paper; derivation.
**Evidence:** [Bowyer, Aitchison and Ivanova, version3](https://arxiv.org/html/2503.01747v3), sections3.1–3.2 and AppendixA.2 (existing SRC-E2-003), states the IID Bernoulli setup for Wilson and distinguishes clustered outcomes. Its clustered simulation does not establish a universal method for Heniochos campaigns. `docs/design/E2_experiment_engine.md` sections5.1/5.3 make the case the cluster and average replicates within it, while section5.5's general per-cell Wilson recommendation lacks that qualification. The frozen `docs/design/S5_injection_ifc.md` section7.3 already states the bounded qualification.
**Retrieved:** primary fetch 2026-10-27T01:21:54Z; targeted section3.2/AppendixA.2 read 2026-10-27T01:22:05Z; local reads recorded in progress.md.
**Counter-evidence:** One prespecified binary campaign outcome per independent case can meet the intended Bernoulli unit, provided the sampling assumptions hold. Thus Wilson is not rejected universally; fixed-horizon case-level aggregation is necessary but does not by itself establish those assumptions.
**Implication for the spec:** X1 preserves the unit/estimand vocabulary; X3 accepts an explicitly justified case-aware interval construction before confirmatory coverage claims; X4 uses it only within its accepted population, dependence and missingness assumptions; O1 carries the limitation into synthesis. Until then, report affected rates/counts descriptively without nominal coverage claims. No universal replacement is selected, experiment run or coverage result inferred here.
**Outline delta:** CORRECTS the OL-031/OL-042 evidence pathway without adding a product part or new requirement.

The derivation is bounded: an average of two binary case replicates can equal one half, so the case statistic is not a Bernoulli observation. Treating the two attempts as two independent units instead ignores their shared case and any adaptive feedback. A prespecified binary campaign endpoint changes the estimand; it is not a silent replacement for the mean-of-replicates estimand. X3 must match the accepted interval to the declared estimand and actual dependence structure. E2's separate paired-difference procedure is not replaced by this qualification.

## 3. Complete inherited-row disposition

This is a non-register summary. The six complete corrected copies are in `S5r1_artifacts/corrected-findings.csv`; copying only this table would lose mandatory histories. Verification of inherited claims means exact textual preservation against both current prior rows and the frozen proposals, not a fresh defense-source review. Retained historical citations preserve provenance and do not assert that this repair re-executed or re-audited the original evidence.

| Finding | Prior → original → repaired | Resolution anchor | Unresolved downstream duties retained |
|---|---|---|---|
| FND-S3-010 | open → adapt → open | F1; corrected-findings.csv; original F2/sections4–6 | X3 engine/conformance; X4 utility/effect evidence; historical substrate landings retained |
| FND-S3-011 | open → adapt → open | F1; corrected-findings.csv; original F3/sections4–5 | X1 vocabulary; X3 closed-path admission/integration; X4 utility/effect evidence; original claim and appended qualifications both retained |
| FND-S3-012 | defer → adapt → defer | F1; corrected-findings.csv; original F5/section6 | X3 preset integration; X4 utility; complete prior owner and landed child-preset history retained |
| FND-S3-016 | open → defer → defer | F1; original full proposal retained without a correction copy | X2 scenario S-e; X3 path integration; X4 enforcement/residual fixtures; all landed monitor/oracle history retained |
| FND-S6-004 | open → adapt → open | F1; corrected-findings.csv; original sections3/4/6 | **K5 foreign configuration imports**; X1 provenance; X3 loaded-context integration; X4 boundaries |
| FND-W1-008 | open → adapt → open | F1; corrected-findings.csv; original sections4.2/6 | X3 join integration; X4 isolation/boundary evidence; complete typed-child history retained |
| FND-S2-002 | open → defer → defer | F1; original full proposal retained without a correction copy | X1 weaker-mode vocabulary; X3 path integration; X4 enforcement; all approval/verification-design history retained |
| FND-I1-008 | open → adapt → open | F1; corrected-findings.csv; original sections4.2/6.2/7 | X1 signal vocabulary; X3 integration; X4 invariants/signals; original verification history retained |

All six correction rows retain `finding_id`, `unit_id`, `severity` and `claim_or_contract` exactly. Every prior rationale/landing/evidence string is a prefix of the original proposed string, and every complete submitted string is a prefix of the correction. Only disposition is restored; repair rationale, landing and evidence are appended. No named prior responsibility or source qualification is shortened. Original Fides wording remains historical; its submitted qualification also remains intact.

K5, X1, X2, X3, X4 and O1 were all open at the recorded ledger read. No new assignment is made to an accepted unit. Existing accepted-unit tokens remain as historical landings, because stripping them would erase the record. The source and repair units are still under review; mentions of their note paths do not assign new defense work to them.

## 4. Reproducible routing and acceptance handoff

`S5r1_artifacts/check-routing.mjs` is a small unit-specific read-only checker, not product code or general tooling. It has no write, network, child-process, environment or secret-reading operation. It executes the actual `rows.mjs` body in a VM supplied only with in-memory CSV loaders, the existing pure helpers and an inert output collector. At each stage it compares selection against the helper-equivalent predicate for every unit in the saved ledger status snapshot. It additionally asserts the manually enumerated unresolved downstream routes for all fifteen original proposals, so the expected result is not merely copied from the same matcher.

The replay is **current prior snapshot → all fifteen original S5 proposals → six complete correction copies**. `--check-current` verifies that the saved eight inherited rows still equal the current register's last rows before application. After shared registers change, the no-flag replay remains reproducible from the saved snapshot. Neither invocation mutates registers. The durable sheet and JSON contain exact IDs, input fingerprints, all-unit selection, and the timestamp.

| Downstream unit | Current inherited rows | After original proposals | After six corrections |
|---|---:|---:|---:|
| K5 | 1 | 0 | 1 |
| X1 | 2 | 5 | 8 |
| X2 | 1 | 1 | 1 |
| X3 | 2 | 9 | 15 |
| X4 | 2 | 8 | 14 |
| O1 | 0 | 4 | 4 |

Counts after the original proposal include its seven new findings; this explains why the totals can rise while six inherited rows disappear. Unrelated existing register rows are excluded from this bounded table. Every unresolved landing has an explicit expected row list in `S5r1_artifacts/routing-results.md`. O1's four original routes survive unchanged; K5's lost route is restored. The two uncorrected defer rows stay visible at both overlay stages.

**Acceptance layers:** engineered — the correction and statistical qualification; fixture-verified — deterministic local row preservation, helper routing and frozen-file checks only; live-executed — none for any defense or statistical method; public — no new security or coverage claim. The original three observation proposals remain open. The coordinator must obtain fresh independent review of this addendum, then apply original proposals followed immediately by corrections and inspect actual dispatch views before closing the parent. The existing failed review remains in history even if a later review passes.

## 5. Validation record

The required command outcomes, final measured replay count and source-read bounds are recorded in `S5r1_artifacts/validation.md` and `docs/planning/work/S5r1/progress.md`. The six inherited rows are an application artifact, not normal Proposed register entries; their header and complete-field preservation are validated separately by the checker. Only the two new owned findings below enter normal proposal merging.

## Question coverage

| # | Unit question or acceptance item | Answered in | Status |
|---|---|---|---|
| Q1 | Which six adapt rows hide work; exact statuses and co-owners | F1; section3; complete corrected CSV | answered |
| Q2 | Preserve claims and complete submitted history while restoring every route including K5 | sections3–4; routing-results.md/JSON; checker | answered by local document measurement |
| Q3 | Wilson versus clustered adaptive case outcomes | F2; FND-S5r1-002 | answered as bounded qualification; method decision stays with X3 |
| D1 | Repair addendum, six rows and reproducible before/after replay | This note; corrected-findings.csv; checker and result sheet | answered |
| A1 | Frozen primary/artifacts and no shared-state edits | Hash manifest; read-only checker; write scope in progress.md | answered; original primary and seven artifacts preserved |
| A2 | Six statuses restored; every original claim/history retained; other two defer rows routed | section3; exact-field assertions and route matrices | answered |
| A3 | Every unresolved downstream landing after original-then-correction overlay | section4; fifteen-row expected route matrix including K5 | answered |
| A4 | No runtime defense evidence or completed observation; preserve failed-review tally | sections1/4; original review; open-observation assertion | answered |
| A5 | Closing sections, sources, evidence layers, register checks; no product requirement | F1/F2; validation sheet; sections below | answered |

## What I did not examine

| Not examined or executed | Disposition |
|---|---|
| New defense implementations, original paper results or groups1–8 independently re-reviewed | Out of scope of group9 repair; the original independent review and its failed overall tally remain historical. X3/X4 retain their evidence duties. |
| A replacement case-aware interval, proof of coverage or a statistical simulation | Deferred to X3 for a justified method before confirmatory use, with X4 execution and O1 wording; FND-S5r1-002 remains defer. |
| Any model call, paid leg, runtime defense experiment, install or Docker operation | Out of scope and unauthorized under STOP-PAID; original observation proposals stay open. |
| Actual shared-register overlay and resulting real dispatch output | Coordinator-only acceptance step after fresh independent review; FND-S5r1-001 retains downstream visibility review. Only in-memory replay was executed. |
| Unrelated register claims or a full predecessor-history reread | Out of scope; their rows are not modified or dispositioned. Current CSV width checks do not evaluate their substance. |

## Open questions

1. **X3:** which case-aware interval construction is justified for each clustered/adaptive rate estimand, with explicit sampling, dependence and missingness assumptions? Resolve before confirmatory coverage claims; X1 fixes unit vocabulary, X4 uses only the accepted method, and O1 preserves descriptive-only limits until then (FND-S5r1-002).
2. **X1/X3/X4/O1:** retain and consume the repaired outstanding routes during convergence and synthesis; parent closure still requires coordinator post-merge verification after this addendum's independent review (FND-S5r1-001). No operator decision is required by this bounded repair.

## Spec requirements emitted

None. REQ-SEC-800–899 remains unused. This unit corrects register routing and qualifies an existing statistical recommendation; it owns no new product part and needs no new product requirement. Original requirements and execution gates remain unchanged.

## Proposed register entries

These are ordinary owned proposals only. **Do not add the six inherited corrections to this section or merge them before the original return.** Their separate artifact is applied immediately after the original proposals by the coordinator under section1's ordering. No duplicate SRC-E2-003 row and no new observation obligation are proposed.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-S5r1-001,S5r1,major,Unfinished co-owner responsibilities must remain discoverable after the original injection-defense proposals are followed by the six complete append-only routing corrections,defer,F1 and sections1-4; deterministic replay restores six open/defer statuses and retains full submitted histories; original review remains 8 PASS / 0 PARTIAL / 1 FAIL; independent repair review and coordinator actual routing verification still required,X1 vocabulary convergence; X3 integration routing; X4 evidence routing; O1 synthesis trace,docs/design/S5r1_routing_repair.md sections1-4; docs/design/S5r1_artifacts/corrected-findings.csv; docs/design/S5r1_artifacts/routing-results.md
FND-S5r1-002,S5r1,major,Ordinary Wilson intervals are limited to declared independent Bernoulli units under binomial sampling assumptions; pooled adaptive attempts and fractional case means require a justified case-aware interval method accepted by X3 before confirmatory coverage claims,defer,F2 qualifies broad per-cell Wilson wording without selecting a universal replacement; affected rates and counts remain descriptive without nominal coverage claims until method admission; no new experiment or coverage measurement,X1 unit and estimand vocabulary; X3 case-aware interval method admission; X4 accepted analysis plan and evidence; O1 statistical claim limits,docs/design/S5r1_routing_repair.md#f2; docs/design/E2_experiment_engine.md sections5.1/5.3/5.5; docs/design/S5_injection_ifc.md section7.3; SRC-E2-003 https://arxiv.org/html/2503.01747v3 sections3.1-3.2/AppendixA.2
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S5r1,elapsed_minutes,11.43,,actual,Worker wall clock from first heartbeat 2026-10-27T01:21:09Z through final routing/check record 2026-10-27T01:32:35Z; document/source reads and routing checks only,2026-10-27T01:32:35Z
S5r1,inference_usd,,USD,not-measured,Worker session inference unmetered; blank is unknown; zero external paid model calls and no paid runtime experiment; STOP-PAID retained,2026-10-27T01:32:35Z
```
