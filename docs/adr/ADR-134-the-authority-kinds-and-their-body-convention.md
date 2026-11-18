# ADR-134: The authority event kinds and their body convention

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T30
- **Requirement ids:** REQ-SEC-223 (shared decision SD-109; hand-off D-T11-5)
- **Spec:** §8.1; §0.1 item 1 (the adopted v4 contract); Appendix D.2 (`authority.basis@1`); S3 §3.9 (S3:678–693), S3:1463

## Context

REQ-SEC-223 names six kinds: `authority.grants.bound`, `.decision.recorded`, `.approval.requested`, `.approval.resolved`, `.grant.issued` and `.grant.revoked`. They are durable with audit retention, their bodies carry structural fields, digests and a closed basis, and argument-derived scopes and previews are captured content by reference. Four of the six are `approval-continuation@4` overlays whose v4 body is their sole full body. That body is unbounded (`tooling/registry/bound.mjs` reports `bound: null` at its root), and its kind fields wait on D-T11-5. The other two have no overlay. A kind's fields are stated only with a bounded committed body (ADR-105).

## Decision

- **`authority`'s own bodies** for the two kinds with no overlay, as bounded `contracts` sources:
  - `heniochos/authority/approval-requested@1`: `approval`, `effect`, `approvalClass`, `deadline`, `preview` and `requirements` as `ContentRef`, `requirementDigest`, `argsDigest`, and `offeredScopes` from `APPROVAL_SCOPES`.
  - `heniochos/authority/grant-revoked@1`: `store`, `grant`, `cause` from `REVOCATION_CAUSES`, `cascade` (at most `GRANT_CASCADE_LIMIT`, 256), `version` and `grantSetDigest`.
- **Both are stated** in `kind-fields.json` with retention `audit`, tier C0 and no intent. Their content slots are `preview` and `requirements` for the request, and none for the revocation. `pnpm registry` derives `maxBodyBytes`: 2 707 and 34 300, both under the stores' 64 KiB record limit.
- **The four overlay kinds keep the v4 body.** `AUTHORITY_KINDS` records all six with audit retention, and their kind-table fields stay `unknown` until D-T11-5's owner bounds the v4 bodies. That owner states them with retention `audit` and the content slots their `ContentRef` members name.
- **The convention check.** `checkAuthorityBody(kind, body)` finds a `basis` anywhere that is not an `authority.basis@1` value (`body_basis_free_text`), and a declared slot holding anything but a `ContentRef` (`body_content_inline`). The committed schemas refuse both as well, and the ledger refuses inline slot content at append (`slot_inline`).
- **Drafts.** `approvalRequestedDraft` and `grantRevokedDraft` name each body by its committed schema id and digest (`AUTHORITY_EVENT_SCHEMAS`), which a test holds equal to the files.
- **Versions.** `contracts` goes to 0.13.1 and `authority` to 0.1.1: additions, which `pnpm semver` sizes as a patch-position bump in 0.x. No peer range moves.

## Consequences

- AC6's erasure check runs over the SQLite store in `packages/ledger` (`test/authority-erasure.test.ts`): `authority`'s graph edge is `contracts` only, and its manifest test fixes its devDependencies.
- REQ-SEC-223's retention and slot fields for the four overlay kinds are owed by D-T11-5's owner, not stated here.

## Alternatives considered

- **Bounding the v4 bodies here.** It needs bounds on the shared schema-id and reference shapes used across `contracts`, a breaking regeneration of the adopted schemas, and cardinalities only the approval stages know.
- **Bodies of this part's own for all six.** The adopted contract makes the v4 body the sole full body of four of them.

## Revisit trigger

D-T11-5's owner bounds the v4 bodies, or a producer (T49, T55, T57) needs a field these two bodies lack.
