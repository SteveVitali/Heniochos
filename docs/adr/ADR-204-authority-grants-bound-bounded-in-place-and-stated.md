# ADR-204: `authority.grants.bound`, the v4 body bounded in place and stated

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T55
- **Requirement ids:** REQ-SEC-223 (via D-T30-4 and D-T11-5; the coordinator's assignment of the `authority.grants.bound` OPEN FINDING); REQ-SEC-202
- **Spec:** §8.1; §0.1 item 1 (the adopted v4 contract); S3 §3.9 (S3:684); S7 §3.4 (S7:273, the policy document's engineering bounds); approval-event-overlays.csv:11; ADR-057, ADR-105, ADR-134, ADR-186

## Context

T49's `admit` puts `authority.grants.bound` in every run's header group. Its sole full body is the adopted `heniochos/approval-continuation/grants-bound-body-v4@1`, which bounded none of its arrays (`policyDigests`, `presets`, `admissionOutcomes`, `standingImports`). Its inline capability scopes, schema ids and component references were unbounded too. So its `maxBodyBytes` stayed `unknown`, and a real store refused the header group (the OPEN FINDING, owner T55). The body has no reference to a record of its own group, so, unlike the decision body (ADR-203), it can be written as adopted. It needs only bounds, each with a cited basis.

## Decision

1. **The v4 body, bounded in place** (`GRANTS_BOUND_LIMITS`, `src/sources/approval.ts`). Its types are unchanged.
   - `policyDigests` holds at most 5: one per layer `resolvePolicy` keeps, which are operator, user, definition and repository in a fixed order, plus the operator layer's digest that admission appends (ADR-139).
   - `presets` holds at most 256, S7:273's "256 entries per set". T56's presets reopen it.
   - `admissionOutcomes` holds at most 4,096. There is one outcome per definition-layer request, and S7:273 allows 4,096 rules per document. `POLICY_LIMITS.maxEntries` is the parser's equal bound on any list.
   - `standingImports` holds none, the producer's C0 cardinality: admission records no standing import until a standing grant can be issued (T58).
   - Each inline request scope takes `SCOPE_BOUNDS`: a path, host, name, argv-alternative or argv-pattern set at most 256 (S7:273), an argv pattern at most 1,024 positions (T29's `EXEC_LIMITS.maxWords`: a longer prefix never matches a decomposed command), and a schema id or component reference at most 256 characters (T52's precedent). `capabilityOf` and `byKind` take the bounds only where a record holds a scope inline. `capability-requirement@1` and every other use are unchanged.
   - The probe and preset references bound their schema id at 256 characters.
2. **Both kinds are stated** in `tooling/registry/kind-fields.json`, with retention `audit`, tier C0 and no intent kind. Neither body has a top-level `ContentRef` member, so neither has a content slot. `pnpm registry` derives `maxBodyBytes`: 43,336 for `authority.decision.recorded`, and 6,756,277,874,677,127 for `authority.grants.bound`, a safe integer. `ADMISSION_SCHEMAS`' grants-bound digest moves to the bounded file.
3. **The bound reader resolves the factored form.** `tooling/registry/bound.mjs` read only `#/` pointers. The approval schemas are factored (ADR-057), and their `$ref` is the bare name of a `$defs` member with that `$id`, an embedded resource in JSON Schema 2020-12. The reader now resolves that form, and a test covers it, including a missing and a recursive reference. Before this change no factored schema could be stated.

## Consequences

- **The finding's first half is closed.** A real store loads the kind with no fixture entry: `packages/ledger/test/header.test.ts` now runs on the generated table, and the ledger's stated-drafts fixture appends a grants-bound body.
- **The maximum is large.** The grants-bound maximum is the product of cited per-array bounds (4,096 requests, each holding up to 256 argv patterns of 1,024 positions with 256 alternatives of 4,096 characters). It is far above the stores' 65,536-byte record limit, which stays the effective bound on a real body. A header too large for one record is refused at append, so the run is not admitted (fail closed). A C0 cap sized to one record would need per-string caps below `capability@2`'s, with no source for them.
- **Admission does not check the bounds.** `admit` does not refuse a resolution past the per-array bounds before it records. The stores check only the derived size and their record limit.
- **A second blocker, recorded for the coordinator.** The ledger refuses a header whose definition-layer request scope has a `paths` or `cwd` member, with `content_field_inline`. That is REQ-RUN-223's name-based `CONTENT_FIELDS` rule in `packages/ledger/src/append.ts`. The adopted v4 body holds the request scope inline, so a run whose definition layer requests `fs.*` or `exec` still cannot be admitted on a real store.
  - A request with no such member (`net.fetch`, for one) appends.
  - The fixture uses one, with a comment naming the finding.
  - Resolving it needs a ruling: policy-derived scopes held as content, or the rule reading policy data apart from run content. It is not this ticket's to make, and it stays open until that ruling.
- `contracts` 0.26.6: schemas edited under their ids, which is minor-sized. No type or peer range moves.

## Alternatives considered

- **Bounds sized to one record.** No source caps a path or argv token below 4,096 characters, and inventing one would refuse valid definitions.
- **Revising the v4 body to hold the request scope by `ContentRef`.** That is a revision of an adopted record, which this ticket may not make.
- **Leaving `bound.mjs` as it was and inlining the factored schema.** The committed v4 schemas are factored by ADR-057, and inlining would size them past the test-time limits T10 recorded.

## Revisit trigger

- T56 lands presets.
- T57 or T58 issues standing grants, which `standingImports` would then hold.
- A C0 definition needs more than 4,096 requests, or a set over 256 entries.
- The coordinator rules on the content-field conflict.
