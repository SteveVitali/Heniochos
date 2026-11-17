# ADR-213: SD-101 — FingerprintKey provisioning and the broker's reflection scrub

- **Status:** Accepted
- **Date:** 2026-11-17
- **Ticket:** T60
- **Requirement ids:** REQ-SEC-401, REQ-SEC-402, REQ-SEC-406, REQ-SEC-447 (shared decision SD-101; consumes SD-175, SD-201)
- **Spec:** §7.2; S4 §3.4 rule 5, §3.5 (`fingerprint(run): FingerprintKey`), §3.9, §3.12; F-1 (matching is the contracts part's)

## Context

REQ-SEC-401 refuses at compile a field that matches a registered secret's keyed fingerprint. The matching (`credentialFingerprint`, `matchFingerprint`, `FINGERPRINT_DOMAIN`) and the credential patterns are already in `contracts` (T3), and `compose`'s `toPlan` runs every `CredentialCheck` the host plugs in beside its one pattern refusal (T27, SD-201). Only the broker holds the values, and T59's broker child holds no MAC key. REQ-SEC-406 asks for every injected value in a response's headers and body to be replaced while streaming, counted, and the binding revoked after three reflections in a run.

## Decision

1. **Provisioning.** The run's `FingerprintKey` is 32 random bytes minted on the orchestrator's side, once per broker handle, by `fingerprints(secrets)`. The key travels to the broker in one `fingerprint` frame; the broker reads each named value, takes T3's `credentialFingerprint`, zero-fills the value and its copy of the key before it answers, and returns the fingerprints only. The broker keeps no keyed state, so T59's rule that the child holds no MAC key stands. The orchestrator holds the key and the fingerprints as `RegisteredFingerprints`: a per-run key, not a long-lived secret or a scope key (REQ-SEC-402). The value becomes a JavaScript string for the digest, which cannot be zeroed; S4 §3.12 states that residual.
2. **The check.** `fingerprintCheck(registered)` is `{ id: FINGERPRINT_DOMAIN, matches }` over `matchFingerprint`, compose's `CredentialCheck` shape taken structurally (no edge). It is the keyed-fingerprint half; the pattern half stays T27's single refusal, and the secret broker calls no pattern matching. compose's suite drives `toPlan` with a stand-in of this exact shape and a spy on `credentialIssues`.
3. **The scrub.** A credentialed request asks its upstream for `accept-encoding: identity`; a response that is still encoded cannot be scrubbed and is not delivered (`upstream_unreachable`). Response headers are scrubbed whole; the body passes `createScrubber`, which replaces every occurrence with `[heniochos:scrubbed]` and holds back `length − 1` bytes so an occurrence across a chunk boundary is caught; `content-length` is dropped. Each reflecting response increments the binding's run count; the third revokes the binding, after which its placeholder is `placeholder_misplaced`.
4. **Records.** `secrets.reflection.scrubbed` per location class with occurrences (`response-header`, `response-body`), numbered by the decided record's `seq`, carries the reflection ordinal (at most 3) and `bindingRevoked` on the third; `egress.request.decided` carries the binding and the total count. `process-output` is the C1 scan's.

## Consequences

- A compile can refuse a registered secret's value only after the composition has asked the broker for fingerprints; T94 orders that before `toPlan` and passes the check (D-T59-5).
- The revocation is the broker's; authority's `authority.grant.revoked{cause:'reflection'}` is the composition's to record (T94).
- An upstream that ignores `identity` loses its credentialed responses rather than leaking a reflection.

## Alternatives considered

- **A broker-held fingerprint key.** It would give the child keyed state for the run; the orchestrator needs the key anyway to check values at compile and spawn.
- **A digest without a key.** An unkeyed hash of a secret is a guessable verifier; T3's design refuses it.
- **Decompressing encoded responses to scrub them.** More code on the hot path for a case the identity request already avoids.

## Revisit trigger

C1's `process-env` output scan, an adapter that needs compressed credentialed responses, or a measured need to keep the fingerprint key in custody.
