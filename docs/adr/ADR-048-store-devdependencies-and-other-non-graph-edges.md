# ADR-048: Ledger stores as devDependencies of the effects and budget suites are not graph edges, nor are two other declared edges

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T8
- **Requirement ids:** REQ-PLAT-410, REQ-ARCH-916, REQ-DX-102, REQ-DX-104, REQ-DX-109 (SD-080; gap MAP-RUN G-7)
- **Spec:** §2.4 (the normative graph; invariants 4, 6 and 7); `package-graph.csv` (`testkit`: "a devDependency of every part"; `sandbox-linux`: "optional dependency of sandbox-local"); REQ-DX-104 (`devDependencies` are checked)

## Context

The gate applies the graph to every dependency field, `devDependencies` included (REQ-DX-104). Three kinds of declared edge are legitimate, but `package-graph.csv` does not list them as edges:
- The effects and budget suites need a real ledger store in their tests. `effects` receives `RunWriter`, `LedgerReader` and `RunLease` as seams (U1 P4), so its graph row lists `contracts` only. Gap MAP-RUN G-7 (class 2) asks for these store devDependencies to be excluded from graph edges.
- `testkit` is "a devDependency of every part", by its graph row's notes.
- The Linux helper is an "optional dependency of sandbox-local", by its row, while `sandbox-local`'s `deps` are `sandbox;contracts`. REQ-DX-109 asks for native helpers as per-platform optional dependencies.

## Decision

- **SD-080, the store exception.** A `devDependencies` entry from `effects` or `budget` to a ledger store package (`ledger`, which holds the memory store and the `node:sqlite` subpath, or `ledger-postgres` from C1) is allowed. It is not a graph edge: it is left out of R1's cycle check, the shared-package rule and the edge count. The tier rules still apply to it, so a C0 suite cannot reach a C1 store. The exception covers those two suites only. Any other part's store devDependency is `r0.edge-not-in-graph`, as is a runtime (non-dev) dependency from them on a store.
- **The testkit edge.** A `devDependencies` entry on `testkit` is allowed from every package except `contracts` and `testkit` itself. ADR-045 keeps `contracts → testkit` out, because it is a cycle. That edge counts as a graph edge for R1, so the cycle is still caught.
- **The native-helper edge.** An `optionalDependencies` entry on a native-helper package of the same part is allowed. A native-helper package is one T7's admission record lists (ADR-046). The edge counts for R1. Declared in `dependencies` or `peerDependencies`, it fails (`native-helper-not-optional`). A helper package must also declare `os` and `cpu`.

## Consequences

- The effects kit (T73) and the budget suites (T43 consumes SD-080) can test against a real store without bending the graph, and the graph stays the implementation graph.
- Each exception is a named rule in `isolation.mjs` (`edgeRules`), not a list of allowed edges, so the gate refuses a fourth kind until an ADR adds it.
- REQ-DX-109's digest check before first use stays T108's.

## Alternatives considered

- **Add the store edges to the graph.** That would amend a frozen spec artifact, and it would make `effects` look like it depends on `ledger` at run time, which P4 forbids.
- **Ignore `devDependencies` in the gate.** REQ-DX-104 requires them checked, and the `contracts → testkit` cycle is visible only there.
- **Allow every part a store devDependency.** That goes beyond SD-080's named suites; a part that needs it can propose its own ADR.

## Revisit trigger

- Another part's suite needs a ledger store, or `effects` or `budget` needs a store at run time.
- A second native-helper package lands (T108's `sandbox-linux` first).
- The graph gains a test-only edge column.
