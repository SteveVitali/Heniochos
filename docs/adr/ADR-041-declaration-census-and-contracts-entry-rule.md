# ADR-041: The declaration census and the contracts entry rule

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T6
- **Requirement ids:** REQ-DX-123, REQ-DX-113 (shared decision SD-158)
- **Spec:** §12.6 REQ-DX-113, REQ-DX-123; U1 §3.5 (admission rule, subpaths), §5.11 (the census); gap MAP-MS G5

## Context

Every contract type has one declaration site, and a CI census fails when a name `contracts` exports is declared again in any package. A type enters `contracts` only if two packages with no dependency between them use it in a seam, a ledger payload, a document or a process-boundary message. `contracts` lands before every part (gap MAP-MS R1). So its users cannot be read from imports yet. Its 94 types (T2 to T5) entered under the spec's own contents list (§4.1, U1 §3.5).

## Decision

- **The census (`dx-123.declaration-census`, `tooling/api/census.mjs`).** The names are those a `contracts` entry point exports as a type (interface, type alias, class or enum), read from the API reports. Any top-level declaration of such a name, of any kind, in another workspace package's product source (not its tests) fails `contracts-name-redeclared` at its line and column. Functions and constants are out: a part's local `report` helper is not a contract type. The shared declaration scanner (`tooling/scan/contracts-boundary.mjs`) had a dangling `else`, so it never recorded a top-level namespace. Its branch now has braces, and a test covers it.
- **The entry rule (`dx-113.contracts-entry`).** `packages/contracts/api/admissions.json` gives each type added after the baseline a record: `{ name, users, use }`, where `use` is one of `seam`, `ledger-payload`, `document`, `process-boundary`. A record passes when at least two of its users are graph packages other than `contracts`, and two of them have no dependency path either way. The path is the transitive closure of `package-graph.csv` `deps`, with tier qualifiers dropped. Codes:
  - `admission-missing`: a type with no record;
  - `admission-one-user`: fewer than two users;
  - `admission-users-dependent`: no independent pair;
  - `admission-user-unknown`, `admission-use-invalid`, `admission-stale` and `admission-duplicate`;
  - `admission-baseline-changed`.
- **The baseline.** The 94 types `contracts` held when this rule landed are listed in `baseline`, admitted through the spec's contents list by T2 to T5. The list is closed. Its sorted digest is pinned in `census.mjs` (`BASELINE_SHA256`), so growing it is a visible tooling change, never a quiet exemption. A baseline name that leaves `contracts` is simply ignored.
- **Per-subpath reports.** Each `contracts` export-map subpath gets its own report through ADR-040. A missing one fails under REQ-DX-113.

## Consequences

- T9 to T13, and every later ticket that adds a type to `contracts`, add an admission record naming two independent users from the spec, or LV-11 fails. The report diff plus the record is the review artifact for every `contracts` addition (U1 §3.5).
- Records name users the spec assigns, not observed imports. Checking that the named users really import the type arms once they land; that is a revisit item.

## Alternatives considered

- Inferring users from imports now: no part has landed, so every type would be refused.
- Writing records for the 94 baseline types: their users would be reconstructed after the fact, and they were already admitted by the ratified spec.
- A census over every exported name, functions included: it would refuse parts' ordinary local helpers.

## Revisit trigger

The first two independent users of a recorded type land, and the check can cross-check imports. Or a ruling reopens a baseline type's admission.
