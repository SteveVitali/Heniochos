# ADR-036: The generated contract registry and exact-entry admission

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T5
- **Requirement ids:** REQ-ARCH-121 (SD-029)
- **Spec:** §4.1 (event and value spellings admitted only by exact registry entries); Appendix D.2 and D.3; hand-off §4.8 and its Amendment 1 addendum; A3:767, §7.3; X1 §11 (`ContractRegistry`), X1:747 (§14), X1:757 (domain-qualified reasons)

## Context

Writes are admitted only by exact registered entries. A namespace, wildcard or pattern never registers a method or event, and never confers authority. The registries are adopted CSVs (D.2). Amendment 1 adds `outcome.not-scorable-reason@1`, and D.3's five ledger spellings are admitted when round 1 generates the schemas. Later parts (T21, T30, T77, T86) admit against one generated source.

## Decision

- **Generation.** `tooling/registry/generate.mjs` (`pnpm registry`) reads only adopted sources and writes `packages/contracts/src/generated/registry.ts`. Every entry names its source row as `<path>:<line>`. The registry holds:
  - **Kinds.** X1's `event-registry.csv`, completed by X1r1's `canonical-event-registry.csv`; the census row wins and both rows are cited. D.3's five spellings, read from the spec's D.3 bullets. The kind table is described in ADR-037.
  - **Kind migrations.** `vocabulary-migrations.csv`'s 36 spellings, refused as kinds with their classification.
  - **Values.** All 193 rows of `reserved-values.csv` and the 18 of `reserved-values-amendment-1.csv`. Each keeps its declaring source and a qualifier, the note id (`K6`, `E3`, …), so the two `verifier_timeout` entries stay distinct. A domain's role is `reason` when its id names a reason, error or basis, `action` when it names an action, and otherwise `value`.
  - **Actions.** The `principal-action@X1` values, plus the migrations' `principal-action` rows.
  - **Methods.** The migrations' `principal-action` and `public-method` rows.
  - **Features.** No adopted CSV carries a feature, so the one reserved feature, `approvals/continuation@4`, is read from D.2's approval-vocabulary line.
  - **Prefixes.** The package-graph part ids and the registry's own kind prefixes.
- **Admission.** All admission is pure, and every refusal is a typed `Refusal` whose reason names the rule, never the input.
  - `admitKind`. Admits an exact kind-table entry or an adopter's own `_`-prefixed registration. Otherwise refuses with `wildcard`, `pattern`, the migration's classification (`legacy_shorthand`, `payload_path`, …), `namespace_only`, `kind_grammar`, `prefix_unregistered`, `extension_unregistered` or `unregistered`.
  - `admitValue`. A spelling that two notes declare needs its qualifier (`qualifier_required`).
  - `admitReason`, `admitAction`, `admitMethod` and `admitFeature`, on the same rules.
  - Admission is membership. Stream, durability and tier enforcement at append is T21's.
- **The naming rule** (`checkKindName`). The event-kind grammar of ADR-020, with three segments by convention. A first-party prefix is a part id or a registered domain prefix. `_` is reserved for extensions.
- **The gate.** LV-11 `arch-121.registry-drift` (and `pnpm registry:check`) fails when a committed module differs from a regeneration.

## Consequences

- Adding a spelling means changing an adopted source by the amendment protocol, never editing the generated module. A ticket that needs a new spelling stops and asks.
- D.3's spellings carry status `proposed-at-synthesis`, which records that this generation admitted them.
- The module is about 300 KB of source in `contracts`. That is the price of one in-package source that needs no file read at run time.

## Alternatives considered

- Reading the CSVs at run time. Rejected: `contracts` performs no I/O.
- An empty features registry. Rejected: D.2 reserves the feature, and an empty registry would refuse it.
- Admitting a namespace to save registrations. Rejected by D.2 and X1 §14.

## Revisit trigger

An adopted registry source changes by amendment, a later round adds a registry family (schemas, profiles), or a consumer needs a refusal code this list lacks.
