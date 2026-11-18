# ADR-060: The content-release decision type

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T11
- **Requirement ids:** REQ-ARCH-210 (context; shared decision SD-181)
- **Spec:** §2.5 invariant 3; §2.8 (content read, export and disclosure); X1 §7 (`DisclosurePlan`, X1:446–448, :464–466)

## Context

Release to a non-run recipient happens only through an explicit recorded `plaintext:true` decision on an immutable selection (§2.5 invariant 3). The decision is a principal action with a recipient-bound decision (§2.8). T32, T70, T71, T79 and T96 consume one type for it.

## Decision

`ContentRelease` (`heniochos/content-release@1`) has these members:
- `plaintext: true`;
- exactly one bound `recipient`;
- an immutable `selection`, with at least one `ContentRef` and the selection's digest;
- its purpose and principal;
- the recorded decision, with `retainUntil` and `byteCap`.

Without a recipient, with more than one, without an immutable selection, or with `plaintext` false, it fails validation. Current read authorization stays a separate record.

## Consequences

The disclosure port, its delegated inspection credential and its rendering of unavailable states are later tickets' (T70, T71). They carry this record, not a second one.

## Alternatives considered

X1's `DisclosurePlan` as the release type. It is a plan with two decision references, not the recorded decision, and it has no `plaintext` member.

## Revisit trigger

A consumer needs several recipients per release, a revocable release, or a delegated inspection credential in the record.
