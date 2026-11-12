# ADR-043: Schema-id versioning and the apiVersion retirement cycle

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T6
- **Requirement ids:** REQ-DX-164 (shared decision SD-157)
- **Spec:** §12.6 REQ-DX-164; U1 V5 (U1:879–947); REQ-KRN-208 (document `apiVersion`s, C1); ADR-023 (T3's pipeline: one file per id and major)

## Context

Record and document schemas carry their own versioned ids, independent of package versions. A schema major runs beside the previous one. Document `apiVersion`s retire on a one-year cycle. Ledger kinds are never migrated: readers keep upcasters forever, and writers move to a new major only in a new run.

## Decision

- **Ids.** T3's grammar `heniochos/<name>@<major>` maps to `schemas/<name>.<major>.json`. Nothing in the id or the file name reads the package version, and a test bumps a package version and finds the package report's schema map unchanged. `parseSchemaId` lives in `tooling/api/versioning.mjs`.
- **A major beside its predecessor (`dx-164.schema-versions`).** `<name>@<n>` with n > 1 needs `<name>@<n-1>` registered in the workspace (`schema-predecessor-missing`). The classifier (ADR-040) sizes removing a major, or replacing it, as a major.
- **Ledger kinds never migrated.** A package's `api/policy.json` `migrations` may name a document `apiVersion` (`{ apiVersion, to }`). A migration whose subject is a kind (`{ kind, from, to }`) is refused (`ledger-kind-migration`), and any other subject is `migration-subject-unknown`. A payload version change is read from the kind table's `versions`. It needs an upcaster in some package's `upcasters` (`{ kind, from, to }`), or it is a major. Removing an upcaster is a major.
- **`apiVersion` retirement.** A policy record `{ apiVersion, deprecated: <YYYY-MM-DD>, supersededBy }` retires one year after `deprecated`, by calendar with the day clamped (`apiVersionRetirement`). The package report holds the computed `retires`. Dropping an `apiVersion` before that date is an unconditional violation (`api-version-retired-early`); after it, the drop is a major.

## Consequences

- The document loader (C1, REQ-KRN-208) and T21's kind loader read the same records. No document or versioned kind exists yet, so the rules are fixture-verified.
- The kind table states `versions` as `unknown` for every kind until D-T5-4 is closed. The payload-version rule compares only stated versions.

## Alternatives considered

- Retiring a schema major along with its package major: it ties schema ids to package versions, which V5 forbids.
- Allowing ledger-kind migrations with an audit record: R2 §7.5 rules them out.

## Revisit trigger

The documents loader lands (C1), or D-T5-4's producing tickets state kind versions.
