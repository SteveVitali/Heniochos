# ADR-369: The reference agent's `contracts` peer, and every package's `contracts` edge in T8's graph gate

- **Status:** Accepted
- **Date:** 2026-12-09
- **Ticket:** T95
- **Requirement ids:** REQ-DX-300 (spec :4097), stamped whole at this ticket with ADR-367 and ADR-368; this ADR records the package's dependency declaration.
- **Spec:** REQ-DX-102 (spec :4465: "Every package depends on `contracts`; a part depends on another part's package only through an implementation edge listed in the package graph"); REQ-DX-108 (spec :4470: "Every package declares `contracts` … as a peer dependency at a caret range of the major, so an install holds one copy"); package-graph.csv row 47. Amends ADR-367 decision 1 and its fourth alternative, ADR-047's R0, and ADR-048's list of edges allowed beyond the graph. Cites ADR-016 (the peer check).
- **Consumers:** T95a to T95c and T96, which add to this package's manifest; the `server` composition's ticket, whose row also lists `sdk` only; REC.2, for decision 4.

## Context

The final gate's first run failed on both Node lines in one tooling file. `contracts-peers.test.mjs` found `contracts-peer-missing` at `packages/reference-agent/package.json`, in its clean-tree case and in its composed-build case. ADR-016's check asks every graph-row package except `contracts` for a caret peer on `contracts`, as REQ-DX-108 states. Row 47 lists one edge, `sdk`, and the package declared only that (ADR-367 decision 1). T8's R0 admitted a declared edge only where the graph lists it, apart from three non-graph exceptions (ADR-048). So the `contracts` peer that REQ-DX-108 asks of every package gave `r0.edge-not-in-graph` on row 47. R7 already lets a composition's row and manifest leave `contracts` out (ADR-047), and every other composition's row lists it. Only row 47 and `server`'s, which has no package yet, do not.

## Decision

1. **The peer.** The reference agent declares `@heniochos/contracts` as a peer at `^0.35.0` (`contracts` is at 0.35.8, and 0.35 is its compatibility unit under ADR-052), with a `workspace:*` dev link, beside `sdk`'s. Its source still imports `@heniochos/sdk` only, and AC1's scan is unchanged. The peer is a declaration: an install holds one `contracts` copy, and that copy types every value the reference agent passes through `sdk`'s namespaces. It declares no other part. This amends ADR-367 decision 1 ("one edge `sdk`") and the `contracts` clause of its fourth alternative.
2. **The gate.** `edgeRules` (`tooling/graph/isolation.mjs`) reads REQ-DX-102's first clause as an edge of every package. It admits `@heniochos/contracts` from any package but `contracts` itself, whether the row lists it or not. The edge counts as a graph edge for the cycle check, and `contracts` depends on nothing, so no cycle can pass through it. Every other edge between parts still needs its graph edge: a `kernel` peer declared on row 47 still gives `r0.edge-not-in-graph` at its declaration. R2, R3, R5 and R7 are unchanged. This amends ADR-047's R0. ADR-048's list of edges allowed beyond the graph now has four entries: `contracts` from every package, `testkit` as a dev edge, SD-080's ledger stores, and a part's own native helper.
3. **The tests.** The graph test's fixture reference agent now declares `contracts` and `sdk` and passes. The real package passes the per-package rules and `contracts-peers.test.mjs`. In the mutant, the admission is removed from `edgeRules`. Then the fixture case gives `r0.edge-not-in-graph` at the `contracts` peer, and the real package fails with the same code.
4. **For REC.2 (D-T95-3).** package-graph.csv's row 47 (`reference-agent`) and its `server` row list `sdk` only, while REQ-DX-102 and REQ-DX-108 name `contracts` for every package. The graph file is a pinned spec artifact and is not edited here. REC.2 decides whether those rows gain `contracts` explicitly, or whether R0's reading in decision 2 stands as the rule.

## Consequences

- The lockfile's importer for the package gains the `contracts` link, and `tooling/release-age/lock-times.json`'s `lockfileSha256` is refreshed again.
- A composition whose row leaves `contracts` implicit meets REQ-DX-108 with no gate change. `server` is the next one.
- A package can no longer get `r0.edge-not-in-graph` for `contracts`. The other rules on that edge still apply, and R2 still refuses any edge out of `contracts`.

## Alternatives considered

- **Exempt compositions from the peer check.** Rejected: REQ-DX-108 and ADR-016 name every package. Without the peer, a composition's install could hold a second `contracts` copy beside its parts'.
- **Add `contracts` to row 47.** Rejected: the graph file is pinned, and editing it is REC.2's (decision 4).
- **Admit the edge but not count it.** Rejected: it is a real runtime peer edge. Counting it keeps the cycle check's input whole, at no cost, because `contracts` has no edges.

## Revisit trigger

Reopen this decision when REC.2 rules on decision 4, when REQ-DX-102's first clause changes, or when a package needs `contracts` in any field but `peerDependencies` and `devDependencies`, which ADR-016 forbids.
