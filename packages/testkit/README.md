# @heniochos/testkit

Execution evidence and the per-part conformance kits every Heniochos part runs against. This page
grows with the package; the conformance-kit sections join it as the kits land.

## Evidence

The evidence module is the one vocabulary that kits, live legs and gate reports use. Its rule is
that no result can be promoted, merged or silently dropped.

**Cells and reports.** An `EvidenceCell` is execution evidence: what ran and how. Each cell binds
its subject, definition, `runtimeDigest`, fixture and oracle digests, its target, `Mode`, layer and
enforcement, and every attempt with its clocks, `RedactedCommand` records and artifact digests. An
`EvidenceReport` holds the cells of one subject. A documentation example binding refers to a cell by
its id, and a cell has no field that points back. No report type has a completeness flag: a finite
set of cells is evidence of those cells only.

**Validation.** `validateReport(report, { scheduled })` rejects any of the following:
- a result that lacks a binding, or carries one in the wrong shape;
- an unknown field;
- two cells with one id, or a scheduled cell missing from the report;
- a dropped or renumbered attempt;
- a passed attempt with no artifacts;
- a recorded or synthetic mode (`pure`, `simulated`, `transport-replay`) that claims a live or public layer;
- a command that still holds a credential.

Each issue names its rule and path, never the value.

**Outcomes.** Each attempt is `passed`, `failed` or `not-run`. A not-run attempt also gives its
`NotRun` class, one of these, and a reason code:
- `blocked`: a prerequisite or authority is missing;
- `unavailable`: a resource is absent;
- `skipped`: deliberately not run.

An observation that ran but could not be scored is missing data. It is a not-run `unavailable`
attempt with the reason `not-scorable` (`NOT_SCORABLE`), and the fold lists it apart, never as a
pass or a failure.

`foldReport` keeps failed, blocked, unavailable and skipped distinct. It returns `passed` only when
at least one required cell ran and every required cell passed. A report with no cells folds to
`skipped`.

**Reruns, flakes and quarantine.** `rerunCell` appends a new attempt that names the attempt it
reruns. It draws on an explicit `RerunBudget` and refuses once that budget is spent. A failed attempt
keeps its cell failed whatever a rerun shows. `quarantineCell` takes one failed cell out of required
acceptance, with a dated, expiring `QuarantineRecord` and a complete `FlakeRecord`. It refuses a safety
failure with `quarantine_safety_failure`. A safety failure is the cell's declared safety property;
a failure in a recorded or synthetic mode counts as a deterministic mismatch.

**Retention and export.** `redactCommand` replaces credential text with its pattern id, keeps
environment names only and keeps the output as its digest. `retain` keeps redacted commands, raw
samples and encrypted content up to a declared byte cap per kind, and refuses beyond the cap with
`artifact_budget`. A kind with no declared cap retains nothing. `exportArtifacts` emits only
artifacts marked `authorized-safe` and refuses every other one by digest.

**Coverage and obligations.** `parseRequirementIndex` reads an index in the spec's Appendix A form.
`joinCoverage` gives each C0 row its fixture cell, the owning part's kit in its round. It also gives
the row either a live cell (leg, kind, gates, named cells and binding) or, for a NONE row, its
statement that no live leg can observe it. Every gap is reported. A routed `ObligationRecord` keeps
its original required evidence. It stays open until a readout of that same evidence is attached, at
the required layer or above and actually run.

**Round-one exit.** `roundOneExit` builds the `RoundOneExit` record for GATE-LIVE-1. Each requirement
gets one of `pass`, `hold`, `not-live`, `platform-held` or `release-gate`. `platformsClaimed` lists only
platforms whose legs all passed. `renderRoundOneExit` prints each status as itself, so a hold always
reads `hold`.
