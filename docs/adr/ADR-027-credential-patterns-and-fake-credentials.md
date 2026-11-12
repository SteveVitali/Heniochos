# ADR-027: The credential-pattern set, keyed-fingerprint matching and the fake-credential convention

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T3
- **Requirement ids:** SD-175, the shared decision for REQ-KRN-213, REQ-RUN-226, REQ-SEC-401, REQ-SEC-409 and REQ-KRN-514 (gaps MAP-F G-2, MAP-MC G2); supports T4's build scan
- **Spec:** the body rows of REQ-KRN-213, REQ-KRN-228 (as Amendment 1 revised it), REQ-RUN-226, REQ-SEC-401, REQ-SEC-409 and REQ-KRN-514; manifest § Decomposition decisions (functions in `contracts`) and § Phase gates & ownership notes

## Context

Five redaction or refusal sites and the build scan match credentials, so there must be one pattern set with one owner before every consumer (MAP-F G-2, MAP-MC G2). REQ-SEC-401 and -409 also match a registered secret by its keyed fingerprint. Tests across the build need credential-shaped values, and committing one, even a fake, would trip every secret scan.

## Decision

- **The set.** `credentialPatterns` is versioned data of public token shapes only (`heniochos/credential-patterns@1`, version 1): ECMAScript sources matched with the `u` flag. It covers Anthropic, OpenAI, OpenRouter, GitHub (classic and fine-grained), AWS access key ids, Google API keys, Slack, Stripe live keys, npm, E2B, PEM private-key headers, bearer authorization headers and JWTs. A new shape is a new version.
- **Matching.** `findCredentials(text, set?)` returns every span `{ pattern, start, end }` in text order, and never copies the match.
- **Keyed fingerprints.** `credentialFingerprint(key, value)` is `keyedDigest(key, { domain: "heniochos/credential-fingerprint@1", value })`, so the domain is separated from content digests under the same key. `matchFingerprint(value, { key, fingerprints })` returns the registered fingerprint or null, and always null without the key. Key provisioning is T60's.
- **The fixture convention.** No committed file holds a credential-shaped string, real or fake. A test builds one at run time with `fakeCredential(patternId, seed)`. That value is derived from the pattern itself, at its minimum lengths, filled from the characters of `FAKEfake0123456789` that the pattern allows, and deterministic per seed. A contracts test scans this package's source and test files with the set and expects nothing. The planning secrets sweep and T4's scan stay at zero hits.
- **Placement.** These are pure functions under the `contracts` row (ADR-028).

## Consequences

- Each consumer (T27, T33, T52, T60, T61) imports these, and none keeps its own list.
- A pattern's regular expression must stay inside the subset `fakeCredential` builds from: literals, escapes, classes, non-capturing alternation and counted quantifiers. A test fails for any pattern whose fake does not match it.

## Alternatives considered

- Committed fake tokens with an allowlist marker: every scan would need the allowlist, and one missed marker reads as a leak.
- Unkeyed hashes of secrets: an unkeyed SHA-256 of a low-entropy secret can be brute-forced.

## Revisit trigger

A consumer needs a shape outside the set or the generator's subset, or a provider changes its token format.
