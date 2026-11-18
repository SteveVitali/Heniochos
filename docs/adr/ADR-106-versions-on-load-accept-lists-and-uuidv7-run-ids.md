# ADR-106: Versions on load, accept-lists for persisted schemas, and UUIDv7 run and conversation ids

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T21
- **Requirement ids:** REQ-RUN-104, REQ-POS-606, REQ-RUN-200
- **Spec:** §5.1; R2 §3.3 (`RunId`, `ConversationId`, `specVersion`), §3.5 (identity), §3.8 (a reader meeting a newer version); P6:769

## Context

REQ-RUN-104 asks for three things: a per-kind schema version on every event, the spec version on `ledger.run.created`, and readers that decode every older version permanently and refuse a newer one with a typed error. REQ-POS-606 asks every persisted schema to carry a version, an explicit accept-list on load and a typed refusal. Resumable state blobs must be projections of the ledger, never the system of record. REQ-RUN-200 gives runs and conversations UUIDv7 ids at creation, from an injected source in this ticket's contract.

## Decision

- **An event's version** is its schema id's major (`heniochos/<name>@<major>`, `schemaVersion`). There is no separate per-event field, because `schema` already names it.
- **`decodeEvent(event, registry)`** admits the kind (`kind_undecodable` otherwise) and accepts any version the kind registers. It returns the stored event itself, with its version and loaded kind: nothing is copied, upcast or rewritten. The refusals are:
  - `version_missing`: the event names no version;
  - `version_newer`: the version is above the newest the kind registers;
  - `version_unsupported`: an unlisted version below it.

  For `ledger.run.created`, the body's `specVersion` must be one of `SPEC_VERSIONS` (`heniochos/ledger@1`). A newer one is `spec_version_newer`, and a missing one `spec_version_missing`.
- **`admitPersisted(id, accept)`** admits a persisted schema id only from the explicit list. An id without a version is `version_missing`, a newer major of an accepted name `version_newer`, and anything else `not_accepted`.
- **`admitStateBlob(blob, accept)`** admits resumable state only from an accepted schema, and only when it names the committed ledger head it projects (run, `seq` from 1, hash). Otherwise it is `state_not_a_projection`.
- **`uuidv7({ clock, random })`** is an `IdSource`. It builds a UUIDv7 from 48 bits of the clock's milliseconds and 74 random bits, with the version and variant set. A clock or random value out of range breaks the seam's contract (`ContractViolation`).
- **`runIds(ids)`** mints run and conversation ids from the injected source and refuses any id that is not a UUIDv7. `isUuidV7` checks the canonical lowercase form.

## Consequences

- Upcasting, a view of an old version in a newer shape, is the owner's, declared in its `api/policy.json` `upcasters`. It never touches stored events. Today every stated kind has one version.
- T23's `createRun` mints through `runIds`. Validation at append checks the id grammar, not UUIDv7, because the store minted the run's id (ADR-104).
- **The C0 slice of REQ-POS-606.** The accept-list and the projection check are the ledger's. Projections and their persisted forms are T38's.

## Alternatives considered

- **A `schemaVersion` member beside `schema`.** It would be a second statement of the same fact.
- **Migrating stored events on read or write.** REQ-RUN-104 forbids it.
- **`crypto.randomUUID`.** It is version 4, with no time order and no injected clock.

## Revisit trigger

- A kind registers a second version, and its first upcaster lands.
- The ledger spec version moves to `heniochos/ledger@2`.
- RFC 9562 monotonicity within a millisecond becomes a requirement.
