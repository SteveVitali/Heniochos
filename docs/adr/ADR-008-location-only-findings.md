# ADR-008: Location-only findings in the check-result record

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** shared decision SD-173; consumed by the location-only reporting of REQ-SCOPE-103 and REQ-SCOPE-104 (T4's rows)
- **Spec:** §13.5 (the term sweep and the overlap scan report locations only); §13.7

## Context

Later checks, among them T4's confidentiality sweep, overlap scan and term-list digest check, must never copy what they matched into a record or a log.

## Decision

A finding is exactly `{ rule, code, path, line, column }`. `rule` is a requirement id (`REQ-…`) or a shared-decision id (`SD-…`); `code` is a lower-case token; `path` is a repository-relative path or an artifact file name; `line` and `column` are positive integers or null. The entry point's `locationOnly` drops every other field, and a malformed finding becomes `SD-173 malformed-finding`. A check that throws is recorded by type and throw site only, and the console line carries no error message, since a message may quote matched text.

## Consequences

A finding never explains itself in prose; its code and location are the whole message. Checks put structured facts (versions, digests, statuses) in `details`, never matched content.

## Alternatives considered

- Free-text messages: they could carry matched text.
- Hashing matched text: a digest of a short term is guessable, the risk REQ-ARCH-1504 names for term lists.

## Revisit trigger

T4's sweep needs a field this format lacks, such as a surface kind (commit message, ref name).
