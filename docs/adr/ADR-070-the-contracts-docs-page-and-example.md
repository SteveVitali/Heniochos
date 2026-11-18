# ADR-070: The `contracts` docs page and its compiled example

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T12
- **Requirement ids:** REQ-ARCH-100, REQ-ARCH-118 (the review records); the kit rule's docs page (§2.3)
- **Spec:** §2.1–§2.3, §4.1, §13.6; the hand-off's confidentiality rule (Q-61)

## Context

Every part ships a docs page and an adoption example. The docs tooling and page template are T113's (1b), and T8's index (ADR-049) holds one example row per C0 part.

## Decision

- **The page** is `packages/contracts/README.md`, so it ships in the package's tarball. It covers each subpath with its plane, the §4.1 seams and the rules the types encode, and its only confidentiality wording is the neutral phrase.
- **The example** is `examples/contracts/seams.ts`, the `contracts` row of `examples/index.csv`. It imports only public entry points. `docs.test.ts` compiles it and the page's snippet strictly against the built declarations. R9's runner reports it not-run until the bare loop lands (D-T8-3).
- **The pin conversion.** R9's fixtures assumed that no example had landed in the real index. They now copy each landed example as it is, in a commit of their own (BM-TEST-01).
- **The review records** for REQ-ARCH-100 and -118 are a graph test and `pr/T12.md`. The test checks that every §2.2 part has exactly one plane or layer, the same in the graph, and that each of A3's seven pillars names a part in the graph. The PR records the tables.

## Consequences

T113 plugs the page into its template and its census join. Each later part ticket fills its own index row the same way.

## Alternatives considered

A page under `docs/`. It would not ship with the package, and `docs/` holds the program's records.

## Revisit trigger

T113's template or the LV-13 docs checks need a different location or format.
