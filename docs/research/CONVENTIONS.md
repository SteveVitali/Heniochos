# Research & design note conventions

Every note under `docs/research/` (research) or `docs/design/` (design) follows this file. The format extends the `build-memory` research-CONVENTIONS template. A2 may propose additions (audit and spike protocol details) via a coordinator-applied amendment, recorded in the change log at the end of this file.

## 1. File naming and header

File: `<UNIT>_<slug>.md` (e.g. `P1_mastra_voltagent.md`), exactly the `output` path in `units.json`. Supporting material goes in a sibling directory `<UNIT>_artifacts/` (measurement sheets, extracted tables, small captures).

```
# <UNIT> — <title>

**Stream:** <letter> · **Kind:** research | design | convergence | gate
**Researched:** <date -u +%F>
**Author:** <agent / session id>
**Ledger rows covered:** <UNIT>
**Allocated REQ range:** REQ-<FAMILY>-<first> … REQ-<FAMILY>-<last>
**Pins:** <owner/repo@sha, spec revisions, doc versions consulted>
**Confidence overall:** high | medium | low — <why>
```

## 2. Finding format (required for every material claim)

```
### F<n> — <short claim>

**Claim:** <one sentence>
**Status:** VERIFIED | PARTIALLY VERIFIED | UNVERIFIED | CONTRADICTED | INACCESSIBLE
**Evidence class:** inspected-code | specification | official-docs | vendor-claim | paper | measured-spike | operator-statement | prior-program
**Evidence:** <owner/repo@sha:path#Lx-Ly | URL actually fetched | spike sheet path>, with what it showed
**Retrieved:** <date -u +%FT%TZ, at the read/fetch/measurement>
**Counter-evidence:** <the strongest disconfirming evidence found, or "none found after <search>">
**Implication for the spec:** <what the design must do>
**Outline delta:** CONFIRMS | CORRECTS | EXTENDS | CONTRADICTS <landscape §x | brief §x | OL-nnn> — <detail>
```

## 3. Design-note body (design / convergence units)

For each part owned (meta-plan §8):
- responsibility and boundary;
- alternatives considered;
- interfaces (TypeScript-flavoured pseudo-signatures, not code) with a **standalone-adoption story**;
- data model and ledger events;
- state transitions (Mermaid);
- producers and consumers;
- failure and recovery;
- authority/security obligations;
- resource expectations;
- acceptance criteria with acceptance layer (`engineered → fixture-verified → live-executed → public`);
- tier hypothesis (C0–C4) and build round;
- theses touched (T1–T10, each marked supports / weakens / refutes).

Diagrams use Mermaid; wireframes use ASCII.

## 4. Code-audit citations

- Pin every repo: `owner/repo@<40-char sha>` (record the clone path in the note's Pins line; clones live outside this repo).
- Cite as `owner/repo@<short-sha>:path/to/file.ts#L10-L42`. A claim about behaviour cites code. A claim about intent may cite docs, and must say so.
- Vertical slices: loop · context/compaction · tools/ACI · permissions/sandbox · persistence/events · extension surface · observability/eval hooks · multi-agent · protocols. Mark an unexamined slice `n/a(<reason>)`.
- Closed-source products are `docs-only`. Never infer internals beyond documentation (a circulated source snapshot is not an admissible source).

## 5. Spike evidence (Q-17)

- Code: `spikes/<UNIT>-<slug>/`, which is throwaway, never imported by product code, and deletable.
- Measurement sheet `<UNIT>_artifacts/spike-<slug>.md` records:
  - host/OS/arch and runtime versions;
  - exact commands;
  - inputs;
  - raw results (tables);
  - repetitions and variance;
  - cost per paid batch (`not measured` if unknown, never 0);
  - limitations.
- Paid legs need Q-24 `provided: yes` and a coordinator budget check. Above the Q-17 cap, or for any new account or plan, stop and ask.
- Secrets live only in environment variables. Never write keys, tokens or credentials to any file. Registers record `provided: yes/no`.

## 6. Required closing sections

```
## Open questions
<numbered; each names who can resolve it (operator → proposed §Q row; another unit → unit id)>

## Spec requirements emitted
- REQ-<FAMILY>-<n> — <requirement in one sentence> · acceptance layer · tier hypothesis · source finding F<n>
  (only ids inside the allocated range; these are *proposed* until synthesis dispositions them)

## Proposed register entries
<CSV fragments the coordinator merges; workers never edit registers directly>
- sources.csv: source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
- findings.csv: finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
- observation-obligations.csv: obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
- resource-log.csv: unit_id,category,amount,currency,measure_kind,source,recorded_at
```

## 7. Rules

1. **Nothing cited that was not read.** `UNVERIFIED` and `INACCESSIBLE` are honest outcomes, not gaps to paper over.
2. A note answers its unit's questions. It does not restate the spec, other notes or the landscape survey.
3. **Confidentiality.** Never name, path, quote or cite the proprietary prior project referenced in the brief. Generic lessons may be stated without attribution. Material from `local-only-docs/` may inform a claim, but a load-bearing claim also needs a public source or first-principles derivation.
4. Accepted notes are **frozen**. Corrections are dated addenda at the end (`## Addendum <date -u +%F> — <reason>`), never rewrites.
5. Workers write only their note, its `_artifacts/` and their WIP path. Shared state belongs to the coordinator.
6. Prefer primary sources (code, specifications, official docs) over third-party summaries. Third-party comparisons are discovery aids only.

## Change log
- 2026-10-20 — created with the meta-plan v0.1 (extends the build-memory research-CONVENTIONS template: evidence class, counter-evidence, pins, spike sheets, proposed register entries, confidentiality).
