# ADR-245: The ledger suite's closure over REQ-RUN-207, its runner independence and two append rules

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T72
- **Requirement ids:** REQ-RUN-207, REQ-POS-308; REQ-RUN-219 and REQ-RUN-222 (the cases); the LEDGER OPEN FINDING of 2026-11-16 on bodies that share sub-objects (T56a; ADR-207)
- **Spec:** §5.1; R2:965 (REQ-RUN-207), R2:977 (REQ-RUN-219), R2:982 (REQ-RUN-222); P3:1014 (REQ-POS-308)

## Context

REQ-RUN-207 lists the clauses every store passes. At T71's close the suite had cases for all but two of the C0 clauses: crypto-erasure had kit cases (T71) but no store case, and "no reference to an uncommitted blob after a takeover" was only half held. T33's case showed a writer that took over re-sends a blob its predecessor staged once it captures it again, but nothing stopped a group from naming that blob without capturing it, and the store then held a reference to bytes no commit wrote. T33 handed the append-time check to T72. REQ-POS-308 asks for a suite a third-party backend runs without the Heniochos test runner. Separately, the OPEN FINDING records that `validateDraft`'s later steps (the I-JSON check, the join-key walk, canonicalisation) walk a body as a tree, so a body built in process from shared objects costs work exponential in its depth.

## Decision

- **The resolution rule.** In the commit path, each keyed content reference whose origin is this store and whose erasure scope is the writing stream's own content scope must name a blob the group sends or the store already holds; otherwise the group is refused `ref_unresolved` with detail `content_unresolved`, writing nothing. A reference into another erasure scope (another conversation, a dataset copy, another store) is not the writer's capture and is left to the checker's `content-resolves` invariant (ADR-244).
- **The cases.** `sends-a-blob-until-a-commit-confirms-it` gains the takeover check: the new writer's reference to the blob only its predecessor staged is refused and sends nothing. A new case, `erases-a-scope-by-its-keys-and-ciphertext`, erases a closed run's conversation scope through `createGovernance(...).erase` on every store: the ciphertext is gone in the commit of `ledger.erasure.applied`, the references read `erased`, another scope's content still opens, and both chains verify. `testKeystore()`'s `destroy` now follows T50's evidence flow (forget the keys, let the recorder commit, then answer) in place of refusing.
- **The clause table.** `test/conformance.test.ts` maps each C0 clause to its case and, for each, breaks that clause's rule on a memory store (no fence comparison, intent keys forgotten, records read reversed, a body changed on read, `erase` ignored, blobs dropped) and requires the matching case to fail.
- **Runner independence.** `ledgerConformance` stays a plain async function. `test/packed.test.ts` packs `contracts` and `ledger` with the verified pnpm under a temporary HOME, extracts the tarballs into an empty `node_modules` with `typebox` linked from the workspace's installed copy, and runs the suite with plain Node (type stripping off) over `test/fixtures/hand-rolled-store.mjs`, an adapter written in JavaScript against the published contract. Every case holds; the same adapter forgetting intent keys fails the intent case.
- **The body bound (closes the finding).** Before any tree walk, `validateDraft` counts a body's values read as a tree, each shared object counted at every occurrence but measured once, and refuses `body_too_large` when the count passes the kind's cap (detail `body_too_large`) or the store's per-record limit, which the ledger now passes as `AppendContext.maxRecordBytes` (detail `record_over_limit`). A value takes at least one canonical byte, so no body the later byte check admits is refused. Every later step then walks at most that many values.

## Consequences

- No committed record names its own scope's content without the bytes, so a composed run's leg cannot reach that state; T94 must capture the plan artifact into the run's scope before `compose.plan.bound` names it there.
- The rule costs one blob lookup per own-scope reference not sent with its group; the NFT-2 benchmark (ADR-246) measures it inside each commit group.
- A third party's backend is held by the same suite as the two built-in stores; the tarball install links `typebox` rather than fetching it, because tickets make no network fetch.
- `ContentStaging` gains its `scope`, and `AppendContext` an optional `maxRecordBytes`; `ledger` moves to 0.12.0, breaking-sized, with no ranged dependent.

## Alternatives considered

- **Every keyed reference into this store must resolve at append.** That is stricter, but 109 effects tests and 13 ledger tests build fixture references into scopes no writer captures into, and the takeover hazard REQ-RUN-219 names lives in the writer's own scope; the checker still reports the wider property.
- **Refuse any body with a shared sub-object.** Producers routinely reuse one scope object in two references, so that would refuse correct bodies.
- **Make `checkIJson` and `canonicalize` memoise in `contracts`.** The canonical text of such a body is itself exponential in length, so only a bound before the walk makes the steps linear; it needs no `contracts` move.

## Revisit trigger

A composition needs to reference its own scope's content before committing its blob; a third party's store fails a case for a reason the suite cannot name; or a C1 store tier (Postgres) joins the suite with the server tier's idempotent-retry case.
