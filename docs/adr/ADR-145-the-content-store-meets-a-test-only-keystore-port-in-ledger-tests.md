# ADR-145: The content store's tests seal through a test-only `Keystore` port, not T32's custody

- **Status:** Accepted
- **Date:** 2026-11-14
- **Ticket:** T33
- **Requirement ids:** REQ-RUN-220, REQ-RUN-207 (shared decisions SD-060, SD-122; graph rules SD-080, ADR-047, ADR-048)
- **Spec:** §5.1; §2.4 (the package graph); `package-graph.csv` (`ledger`: `contracts`)

## Context

The content store seals through the `Keystore` port, and T32's `keystore` part implements it. `ledger`'s graph row admits `contracts` only, so `ledger` never imports `keystore` and receives a port by injection. The tests then need a port. There are two precedents:
- **T28's ledger devDependency** (D-T28-3). A kit's module-load probe admits graph edges only, and ADR-048's store exception (SD-080) admits only the `effects` and `budget` suites' devDependency on a ledger store. Any other store devDependency is `r0.edge-not-in-graph`.
- **T30's erasure test** lives in `packages/ledger/test/` because `authority`'s devDependencies cannot host a ledger store. It seals nothing, and uses a stub content writer.

So neither `ledger → keystore` nor `keystore → ledger` can be a devDependency without a new graph exception. The shared store suite (`ledgerConformance`) runs from `ledger`'s source and from its kit, where only graph edges load.

## Decision

- **A test-only port in `ledger`.** `testKeystore()` (`src/test-keystore.ts`, exported for the suite, the kit and adopters' tests) implements contracts' `Keystore` port.
  - **Keys.** Each scope and epoch gets an AES-256-GCM data key and an HMAC-SHA-256 MAC key. Both are generated at first use from the platform's random source as non-extractable WebCrypto keys and held in memory only. Nothing is persisted or printable, so there is no temporary key directory to delete.
  - **Seals.** They follow T32's sealed format (a version byte, a random 96-bit nonce, then the ciphertext and tag). The `ContentRef` is the associated data, so a ref moved to another scope or digest fails authentication.
  - **Switching off.** `available = false` makes every call refuse `keystore_unavailable`.
  - **Production.** It is never a production port. Its doc comment says so, and nothing in `ledger` constructs it outside tests and the suite.
- **The suite's content cases** (`seals-captured-content-from-its-first-write`, `sends-a-blob-until-a-commit-confirms-it`) seal through it, on every store that runs `ledgerConformance`, both stores included.
- **T32's real port meets the content store** on the composed run: T94 composes custody before the store and engine, and LV-01 runs there. The content store relies only on the port's contract, `seal` → `{ ref, ciphertext }` and `open(ref, ciphertext)` authenticating the ref. T32's own suite proves that contract for its port (`packages/keystore/test`).

## Consequences

- Every store, including C1's Postgres store, runs the content cases with no keystore package and no key files.
- The test port is pure WebCrypto, with no `node:` import, so it stays within the ledger entry's built-in rule (only `ledger/sqlite` loads a built-in).
- A defect specific to the pairing of T32's custody with the ledger shows only on the composed run. AC5's "through the Keystore port" is met at the port contract, and the composed pairing is owed with LV-01 (D-T33-1).

## Alternatives considered

- **A `ledger → keystore` devDependency**, or a `keystore → ledger` one. Both are outside SD-080, and both fail the graph gate without a new ADR-048 exception. The kit could not load either.
- **A test in `tooling/`.** The tooling suite is not a part's suite, and it would hide a cross-part pairing from both kits.
- **A fake in `testkit`.** The suite runs from `ledger`'s source, which cannot import its own devDependency. A `testkit` bump is breaking in 0.x (KIT_VERSION), for no gain.

## Revisit trigger

- The graph gains a test-only edge column.
- A part's suite is admitted to load both `ledger` and `keystore`.
- T94's composed run lands, at which point its pairing test supersedes the need for this fake beyond the conformance suite.
