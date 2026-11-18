# ADR-138: REQ-PLAT-508 at C0 is local bootstrap through the trusted host; pairing is C1 (OQ-19 #3)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T31
- **Requirement ids:** REQ-PLAT-508, REQ-PLAT-500
- **Spec:** §8.5 (REQ-PLAT-508: "C0 · 1; later: later slice(s) at C1 as stated in the source note"); L6 §4.1 (L6:243–268), L6:654; manifest § Decomposition decisions, OQ-19 (#2 and #3 "confirmed as read and recorded as ADRs by their tickets")

## Context

REQ-PLAT-508 reads: "Bootstrap through the trusted local host and use finite one-use possession-bound pairing with explicit issuer review, rate limits and idempotent issuance." L6 §4.1 places the bootstrap at C0 and the team install, the bootstrap capability and paired device enrolment at C1. The decomposition read the row's C0 slice as the local bootstrap alone (gap MAP-AUTH R13). The operator confirmed that reading under OQ-19 ("Amend #1, confirm #2-3"), with this ticket's ADR as its record.

## Decision

- **The C0 slice of REQ-PLAT-508 is the local bootstrap.** `bootstrapLocalIdentity` runs only over a `TrustedLocalHost` whose channel is `in-process` or `trusted-stdio`. Any other channel is refused `not_authenticated`, so no network "first caller becomes the owner" path exists. It creates one deployment, one tenant, the owner principal and the local host's device. Their ids are opaque and fresh, and the device carries the host's installation digest as its integrity binding (L6 §4.1's "integrity-protected binding to the current OS account/service installation").
- **Nothing is read from the machine.** The host supplies every id and the installation digest. The identity reads no account name, home path or host name, so test fixtures use fictitious ids.
- **Pairing is C1.** `pair` is refused `feature_unavailable`. The one-use possession-bound enrolment, issuer review, rate limits and idempotent issuance belong to REQ-PLAT-508's C1 slice. So do the C1 team install's ten-minute bootstrap capability.
- **Authentication at C0 is possession in process.** Only the trusted host holds the `LocalIdentity`, and only the auth sessions it opens authenticate. A remote opaque proof is C1.

## Consequences

- The reference agent and the sdk (T94, T95) bootstrap the local identity in their composition and hand auth sessions to their clients. They never hand over the `LocalIdentity`.
- The C1 team server replaces `pair`'s refusal with L6's enrolment port, and the `device` records gain enrolled-key bindings.
- REQ-PLAT-508's live leg (LV-04, GATE-LIVE-1) observes the C0 slice only.

## Alternatives considered

- **Building a minimal pairing at C0.** It is the C1 slice, and no round-1 leg observes it.
- **Deriving the owner from the OS account.** That would put personal details into identity records and fixtures, against the confidentiality and secrets invariants.

## Revisit trigger

The C1 team server ticket, or a round-1 leg that observes a pairing branch.
