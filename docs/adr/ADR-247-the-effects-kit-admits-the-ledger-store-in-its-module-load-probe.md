# ADR-247: The effects kit admits the ledger store in its module-load probe, and no other kit does

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T73
- **Requirement ids:** REQ-RUN-306, REQ-RUN-343, REQ-KRN-221; closes D-T28-3
- **Spec:** §5.2 (Standalone adoption; REQ-RUN-306, FND-O2-069's remap to CI-11a's kit stage S2); §2.3 (the kit rule); R3 §3.5; SD-080 (T8); SD-048 (T19)

## Context

CI-11a runs each part's kit in a fresh process and records every module it loads. S2's module-load probe (`tooling/kits/standalone.mjs`) refuses a kernel, a composer, a composition and any first-party package outside the part's graph closure (`undeclared-part-loaded`). `effects`' graph row has `contracts` alone, and SD-080 gives the effects and budget suites the ledger's stores as devDependencies, which are not graph edges. So T28's kit could not load `@heniochos/ledger`, and its ledger-backed cases ran only in the package suite (D-T28-3).

REQ-RUN-306 defines `effects`' standalone adoption as a hand-rolled loop that adopts `ledger` and `effects` together, and FND-O2-069 makes the part's kit stage S2 that adoption's evidence. R3 §3.5 says the gate cannot exist without a ledger. So an S2 that proves REQ-RUN-306 has to load the ledger, and the crash matrix (REQ-RUN-343) runs over its stores. D-T28-3 offered two routes: admit SD-080's stores in the probe, or run the ledger-backed cases through the kit's own harness. It preferred the harness if admitting the stores would loosen the probe for other kits.

## Decision

- `allowedPackages` admits a closed list of adoption stores per part, `ADOPTION_STORES`, which holds one entry: `effects` → `ledger`.
- A store is admitted only for a member whose manifest declares it as a devDependency, SD-080's form. A part without the devDependency is still refused `undeclared-part-loaded`.
- The probe is otherwise unchanged for `effects`: a kernel, a composer, a composition and every other undeclared part still fail S2. `budget`, which SD-080 also covers, is not admitted: its kit does not load the ledger, so admitting it would only loosen its probe.
- The effects kit then runs T28's ledger cases over the memory store and over SQLite in S3, the hand-rolled adoption in S2, and proves the `maxAttempts` knob in S4.

A tooling test holds the three readings: the admission for `effects` with its devDependency, the refusal without it, and the refusal for `budget` with the same devDependency.

## Consequences

- `krn-221.conformance-kits` reports `effects` passed, with its digest-bound conformance plan (REQ-PLAT-406) over the indexed example, `examples/effects/delivery.ts`.
- The S2 probe can no longer tell a stray `ledger` import in `effects`' kit from the adoption's. The part's source is still held by S0 (T8's graph rules) and by `surface.test.ts`, which allows `src` to import `@heniochos/contracts` alone.
- No other kit's probe changes.

## Alternatives considered

- **The kit's own harness**, loading the ledger only in child processes the probe does not watch. Rejected: S2 is defined as the adoption, which is ledger and effects together, so hiding the ledger from the probe would make S2 prove less than REQ-RUN-306 asks. The crash children do load the ledger in their own processes, because a SIGKILL must end the writer's process and not the one that recovers.
- **Admitting every SD-080 store for every part that declares one.** Rejected: it loosens `budget`'s probe for no case.
- **A graph edge `effects` → `ledger`.** Rejected: `package-graph.csv` is the spec artifact and has no such edge.

## Revisit trigger

Reopen when another part's spec row defines its standalone adoption as more than one part, when `budget`'s kit needs a ledger store, or when the package graph gains an `effects` → `ledger` edge.
