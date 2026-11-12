# ADR-022: The contracts subpath list and the home of every seam type

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T3
- **Requirement ids:** REQ-ARCH-113 (gap MAP-MS G5)
- **Spec:** §2.2 (the `contracts` row: `run`, `engine`, `compute`, `compose`, `authority`); §4.1 (responsibility and boundary; the seam interfaces); §2.4 invariant 1; U1 §3.5 (U1:333–357, a normative anchor of §4.1)

## Context

§2.2 and §4.1 name five plane subpaths. U1 §3.5's subpath table, one of §4.1's normative anchors, also lists `model`, `harness`, `coordination` and `measurement`, and gives no `engine` row. The spec itself places `contracts/harness` (REQ-DX-156) and `contracts/engine` (REQ-DX-200, REQ-DX-250). Later tickets (T9 to T11 and on) add the seam types, so the list and the rule that holds them in `contracts` have to exist first (gap MAP-MS G5).

## Decision

- **The list.** `contractsSubpaths`, exported from the root: `.`, `./run`, `./engine`, `./compute`, `./compose`, `./authority` (§2.2), then `./model`, `./harness`, `./coordination` and `./measurement` (U1 §3.5). It is the union of the two sources, because the spec places types in both sets.
- **Entry points.** A subpath enters the export map, built from `src/<name>/index.ts` (ADR-012), with the first type its owning ticket lands there. No subpath module exists before it has a type.
- **Seam homes.** `seamTypeHomes` maps each cross-plane seam type to its subpath: §4.1's ten (`EventSink`, `LedgerReader`, `EffectGate`, `ModelClient`, `ExecHandle`, `DecisionPoint`, `BudgetMeter`, `Participant`, `Spawner`, `Scorer`), U1 §3.5 and §5.5's `RunWriter`, `Ledger`, `RunLease`, `ComputeFence` and `SandboxLauncher`, §2.2's `Keystore` port (`contracts/authority`), and `StorageConnection` at the root (ADR-026).
- **The check.** `arch-113.contracts-boundary` (LV-11; `tooling/scan/contracts-boundary.mjs`) reads both lists from the built `contracts`. It fails when a seam name is declared at the top level of another workspace package's product source, or in `contracts` outside its home subpath. It also fails when `contracts` imports anything but its own modules, `typebox`, `typebox/*` and `node:crypto`, and when the export map names an unlisted subpath.

## Consequences

- A ticket that adds a seam type adds its home here and declares it there. A part implements a seam (`class SqliteLedger implements Ledger`) and never redeclares one.
- The I/O rule is an allowlist, so a new import in `contracts` is a reviewed change to this ADR's list.
- T6 gives each subpath its API report.

## Alternatives considered

- §2.2's five only: that would leave no home for `ModelClient`, `Participant`, `Spawner` or `Scorer`, which §4.1 lists as seam interfaces.
- U1's table only: `engine` is the spec's own (REQ-DX-200).
- A denylist of I/O modules: it misses whatever it does not name.

## Revisit trigger

A ticket needs a seam type with no home on the list, or a subpath the list does not name. Or `contracts` needs a built-in other than `node:crypto`.
