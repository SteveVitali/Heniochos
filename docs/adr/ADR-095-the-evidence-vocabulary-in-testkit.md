# ADR-095: The evidence vocabulary in testkit (SD-043)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T17
- **Requirement ids:** REQ-ARCH-225, REQ-PLAT-400, REQ-PLAT-402, REQ-PLAT-416, REQ-PLAT-424 (shared decision SD-043)
- **Spec:** §4.4 (testkit; the L7-A anchors L7:89–153); L7:794, :796, :810, :818 and L7 §6.5; X1:899; §3.4.1 (the not-scorable cell rule); ADR-026 (`heniochos/testkit/evidence-outcome@1`); ADR-041 (the `contracts` entry rule); ADR-045 (testkit's graph row)

## Context

Every kit, live leg and gate report needs one evidence vocabulary in which no result can be promoted, merged or silently dropped. L7 §3.1 sketches it: `EvidenceCell`, `EvidenceReport`, `Mode`, `NotRun`, `RedactedCommand` and `validateReport`. Three facts constrain where and how it lands:
- T3 already registered the cell outcome, `EvidenceOutcome` (`passed`, `failed`, `not-run`), in `contracts` as a REQ-ARCH-218 pair member. Owners extend such members and never add a parallel set.
- ADR-041's entry rule admits a type to `contracts` only when two packages with no dependency between them use it.
- `testkit`'s graph row admits no third-party runtime dependency, so it cannot load TypeBox (ADR-045).

## Decision

- **The home is `testkit`.** Every user of these types is a part's kit, the gate tooling, or a `docs` example binding. Each part takes `testkit` as a devDependency, the tooling reads the built package, and `docs` is a label with no package. So no two independent packages share the types, and nothing enters `contracts`. The vocabulary is TypeScript types plus a hand-written `validateReport`, with no schema source. A report is an external verification artifact, never a ledger payload or a product event (L7 §3.2), so ADR-050's committed-schema rule does not apply, and neither does the registration of ADR-056 and ADR-062.
- **Reuse.** Outcomes are `contracts`' `EvidenceOutcome`, unchanged. From `contracts` the vocabulary also takes `Digest`, `Instant`, `Issue`, `Result`, `Refusal`, `digest`, `canonicalize` and `findCredentials`, the one credential-pattern set (SD-175).
- **Cell bindings (REQ-PLAT-400).** Each cell carries:
  - `subjectDigest`, `definitionDigest`, `runtimeDigest`, `fixtureDigest` and `oracleDigest`;
  - `target`, `mode`, `layer` and `enforcement`;
  - its attempts, each with `clocks`, `commands` and `artifacts`.

  The fixture digest is required on every cell, a live one included, where it names the case inputs; REQ-PLAT-400 binds it to every result. L7's `implementationDigest` is named `subjectDigest`, REQ-PLAT-400's word. It must equal the report's subject. L7's `Layer` is named `EvidenceLayer`, so it is not confused with `package-graph.csv`'s `layer` column.
- **`validateReport` rejects:**
  - a missing binding (`binding_missing`) or a misshapen one (`binding_invalid`);
  - an unknown field (`unknown_field`), so no cell can point back at a docs binding and no report can carry a completeness flag;
  - a repeated cell id (`duplicate_cell`) and a scheduled cell with no result (`scheduled_cell_missing`);
  - attempts not numbered 1…n (`attempt_sequence_broken`) and a rerun that names no earlier attempt (`rerun_parent_invalid`);
  - a passed attempt with no artifacts;
  - a recorded or synthetic mode (`pure`, `simulated`, `transport-replay`) that claims `live-executed` or `public` (`layer_exceeds_mode`);
  - a command that still holds a credential.

  Issues name their rule and path, never a value (REQ-DX-127).
- **Non-passes (REQ-PLAT-402).** A not-run attempt names its `NotRun` class and a reason code in T1's grammar (ADR-096):
  - `blocked`: a prerequisite or authority is missing;
  - `unavailable`: a resource is absent;
  - `skipped`: deliberately not run.

  A cell is `failed` if any attempt failed, else `passed` if one passed, else its last not-run class. `foldReport` counts the five statuses apart, lists every non-pass, and yields `passed` only when at least one required cell ran and all of them passed. An empty report folds to `skipped`.
- **Not-scorable (§3.4.1; CONVENTIONS §9.2).** An observation that ran but could not be scored is missing data. It is a not-run `unavailable` attempt with reason `not-scorable` (`NOT_SCORABLE`, T5's kind name), and any other class is refused. The fold lists such cells in `notScorable`, never as a pass or a failure. Whether a cell was designed not-scorable, and so holds no row, is the leg's decision (T100, T121).
- **Quarantine, flakes and safety (REQ-PLAT-416; L7 §6.5).** L7 lists seven safety failures. A cell's `safety` names the one it guards, and any failure in a recorded or synthetic mode is a `deterministic-mismatch`.
  - `quarantineCell` refuses a safety failure (`quarantine_safety_failure`).
  - It also refuses a record without both dates (`quarantine_date_missing`), an expired one, an incomplete `FlakeRecord` (owner, symptom, failures out of runs, tracking, resolution) and a cell that did not fail.
  - A quarantine only removes a cell from the required set. The cell's failure is still counted and listed.
- **Reruns.** `rerunCell` appends attempt n+1 with `rerunOf`, keeps every earlier attempt object, and spends one unit of an explicit `RerunBudget` (`limit`, `spent`). It refuses when the budget is spent or invalid. There is no default budget.
- **Retention and export (REQ-PLAT-424; L7 §3.3).**
  - `redactCommand` replaces credential text with `[redacted:<pattern>]`, keeps environment names only (an assignment is refused) and keeps the output as its digest.
  - `retain` holds descriptors of redacted commands, raw samples and encrypted content up to a declared byte cap per kind. It refuses beyond the cap with L7's `artifact_budget`, and refuses a kind with no cap.
  - `exportArtifacts` emits only artifacts marked `authorized-safe` and refuses each other one by digest.
- **Version.** `testkit` goes from 0.0.0 to 0.1.0. Additions need only a patch-position bump in 0.x (ADR-040). 0.1.0 opens the first compatibility unit, because a caret on a 0.0.z version pins a single release (ADR-052).

## Consequences

- The LV-11 check-result record, live legs (T100), the stage runner (T19) and the gate reports (T106, T121) all speak one vocabulary. T1's record is lifted into it, not rewritten (ADR-096).
- A part that needs a field the cell lacks extends this vocabulary in `testkit` under a version bump. An unknown field is never silently accepted.
- Retention is descriptor-level. Byte storage and encryption at first capture stay with the content store and keystore owners.

## Alternatives considered

- **TypeBox sources with committed schemas in `testkit`.** This needs a third-party runtime dependency that `testkit`'s graph row refuses. It also gives no per-binding codes.
- **Types in `contracts`.** No independent pair of packages uses them, so the entry rule would refuse them.
- **A fourth outcome or a `not-scorable` not-run class.** That forks T3's closed sum and REQ-PLAT-402's three not-run kinds.
- **A pass after a passing rerun of a failure.** L7 §6.5 says a rerun never replaces the original result.

## Revisit trigger

A leg ticket needs a binding the cell lacks, or T19's `ConformanceReport` needs a field per stage. Another trigger is X3 or L6 reconciling retention caps and custody before release (L7 §3.3).
