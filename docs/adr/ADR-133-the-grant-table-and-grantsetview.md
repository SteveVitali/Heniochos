# ADR-133: The per-run grant table and `GrantSetView`

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T30
- **Requirement ids:** REQ-SEC-200, REQ-SEC-201 (shared decision SD-108)
- **Spec:** §8.0 (boundaries), §8.1; §2.5 invariant 2; S3 §3.5, §3.7 (S3:579–655), §3.10, §3.12, §4.7, §5.2–§5.4; S3:1455–1456

## Context

Only `authority` mints into a run's grant table, which lives outside model context and every sandbox-writable or repository surface, and a grant matches only once its ledger record exists. A grant set changes only by approval minting, derivation, self-narrowing and operator revocation, each recorded. `createAuthority` and `RunAuthority` are T49's, and the approval stages T57's and T58's. S3 §5.4 lets a run drop grants, but S3 §3.9's revocation causes have no value for a run's own drop.

## Decision

- **Internal module.** `src/grants.ts` is not re-exported from the package index. The index exports only the types `GrantSetView`, `Grant` (`contracts`' `QualifiedSourceGrant`, S3's grant, never a parallel type) and `ForbidRule`. T49 opens the table inside `createAuthority`; the package suite tests it from source.
- **`GrantSetView`** is a frozen snapshot of one version: `runId`, `version`, `digest`, `vocabularies`, `unmatched` and `floor`, with the reads `grants`, `forbids` and `matching`. `matching` returns the recorded, unexpired, non-exhausted grants that contain a requirement, less an `ask` grant an approval minted out of for it (the carve). `toJSON` gives the identity only, so a view serialised by accident carries no grant.
- **Recorded before effect.** `openGrantTable` records the bound set (version 1) and opens nothing if that fails. Each later change awaits the injected recorder's committed `RecordRef`, and on a rejection or a non-record it is refused `grant_unrecorded` with no state change. Changes are serialised.
- **The four ways, and nothing else.**
  - `mint`: within the matched `ask` grant, with the approval's committed `authority.approval.resolved` record, `run` or `standing` only.
  - `derive`: needs a permitted `spawn` grant. Each child grant lies in a parent grant at the strictest mode, linked by `parent`. A required uncovered request refuses, omitted kinds are never inherited, and an unattended child's default is `deny`.
  - `narrow`: drop, lower a permit to `ask`, or shrink within the grant; anything else is `narrowing_widens`.
  - `revoke`: with a cause, cascading to every grant derived from the revoked one.
- **`self-narrowing` joins `REVOCATION_CAUSES`.** It completes S3 §3.9's list so that a run's own drop is recorded. `revoke` refuses it as a cause; only `narrow` uses it.
- **Record shapes.** The recorder receives `GrantChange` facts. `revoked` carries T30's `heniochos/authority/grant-revoked@1` body (ADR-134). `bound` and `issued` carry the structural facts that T49 and T57 map to the adopted v4 `GrantsBoundBodyV4` and `GrantIssuedBody`.

## Consequences

- No other part, model output or tool output can reach a mutator: it would need the table instance, which only `authority` holds.
- Use consumption and expiry recording are T55's (`decide`), through `revoke` with `exhausted` or `expired`.
- Forbids added by narrowing (S3 §5.4) have no record kind among REQ-SEC-223's six, so `narrow` does not add forbids at C0.

## Alternatives considered

- **Exporting `openGrantTable`.** The kit could exercise it, but the package would then export a mutator, against AC5.
- **A `parent` link from a narrowed grant to its predecessor.** Revoking the predecessor would cascade to its own replacement.

## Revisit trigger

T49's `createAuthority` needs the table opened differently. Other triggers: T57 or T58 needs a carve over a non-path scope recorded in the v4 `AtomicGrantCarve`, or C1 narrowing adds forbids.
