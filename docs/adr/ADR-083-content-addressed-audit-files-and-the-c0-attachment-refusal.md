# ADR-083: Content-addressed supply-chain audit files and the C0 attachment refusal

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T14
- **Requirement ids:** REQ-PLAT-233 (OQ-07 #1; gap MAP-PLAT G2)
- **Spec:** §13.2 REQ-PLAT-233; L3 §5.3 ("Authority/security"); OQ-07 #1 (manifest § Decomposition decisions); ADR-025

## Context

REQ-PLAT-233 persists supply-chain decisions as immutable audit references. It also encrypts confidential captured attachments from their first write, under a separate keystore. OQ-07 #1 ruled that at C0 the decisions are committed, content-addressed audit files written by the build tooling, and that a confidential attachment is refused. No `supply_chain.*` event enters the round-1 ledger.

## Decision

- **The files.** A record is persisted under `tooling/admission/audit/` as `<hex>.json`. The file holds the record's canonical JSON and one newline, and `sha256:<hex>` is the record's canonical digest (ADR-025, ADR-079).
- **`writeAudit`.**
  - It writes only a registered record type.
  - It writes each file once (exclusive create). An identical record already present is not rewritten, and a different file under the same name is refused.
  - It refuses non-I-JSON with the failing path.
- **The attachment refusal.** A record whose `attachments` include any classification other than `public` is refused, with `supply-chain/attachment-confidential` and that attachment's path, and nothing is written. A public attachment is recorded by digest only.
- **`readAuditStore`** finds:
  - an unaddressed file name;
  - a file whose bytes no longer hash to its name (`audit-file-rewritten`);
  - one that is not canonical;
  - one of an unregistered type;
  - one with a confidential attachment.
- **The LV-11 check.** `plat-233.audit-store` also validates each record against its schema with T2's one engine. It is `not-run` while the store is empty.
- **The first record.** This ticket commits the `candidate-closure@1` record of the current lock, written by `admit.mjs resolve --write`.

## Consequences

- An audit file is never edited. A correction is a new record, which may name the old one in `supersedes`, and a shape change is a new schema id.
- The bundles and admissions of the real lock are written by `admit.mjs collect --write` on the operator's runner (T106), then committed.
- First-write encryption under a separate keystore stays unbuilt at C0. A confidential capture cannot be persisted at all, rather than persisted in plaintext.

## Alternatives considered

- **Ledger events.** OQ-07 #1 keeps `supply_chain.*` out of the round-1 ledger.
- **Names from raw-file hashes.** They would not equal T3's content addresses.
- **Storing a confidential attachment in plaintext with a flag.** It would break REQ-PLAT-233's first-write rule.

## Revisit trigger

A keystore for build evidence exists (round 2), or a `supply_chain.*` event family is registered in the ledger.
