# ADR-084: Provenance expectations and registry signatures, as supply readings in the same bundle

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T15
- **Requirement ids:** REQ-PLAT-211, REQ-PLAT-212 (signatures); SD-011 and SD-012 consumed
- **Spec:** §13.2 (REQ-PLAT-211, -212); L3 §4.3 ("Provenance", "Signatures and feeds") and §5.2; S6:979 (REQ-SEC-306); ADR-080, ADR-081, ADR-082

## Context

REQ-PLAT-211 requires verified expected provenance, or a reviewed exact-artifact absence waiver, for every direct dependency, and a human re-consent for a downgrade. REQ-PLAT-212 verifies registry signatures where the policy requires them. T14 built the bundle, the wrapper and the one evaluator (ADR-080, ADR-081). ADR-080 says T15 adds provenance, signature and feed evidence to the same bundle. But its `evidence` list holds publish readings only.

## Decision

- **Supply readings in the same bundle.** `distribution-evidence@1`'s `evidence` list may also hold four reading kinds: `provenance-reading@1`, `signature-reading@1`, `registry-keys@1` and `feed-snapshot@1`. The id is kept because no `@1` bundle has been persisted, so no committed record changes meaning. This amends ADR-080's rule that a shape change takes a new id.
  - T14's release-age assessment reads `publish-reading@1` items only.
  - An evidence item of any other schema is refused (`bundle-unrecognised`; ADR-086).
- **The supply layer.** `tooling/admission/supply.mjs` materializes T11 `verification-evidence@1` items of the kinds `provenance`, `signature`, `malware` and `vulnerability`, plus a `review` item per applied record, at the bundle's instant.
  - T14's `admit` evaluates them with the release-age items in the one `evaluate` call and records them in the same `dependency-admission@1`: reasons, `reviewRefs` and the decision.
  - The layer applies when the caller forces it (`supply: true`: T15's checks and the release gate) or when the bundle carries supply readings.
  - Stale or unavailable supply evidence holds, as T14's does.
  - The materializer covers the whole closure, so the policy's `required` list stays `["release-age"]`.
- **Provenance (REQ-PLAT-211).** Expectations are fixed at first admission (S6 REQ-SEC-306).
  - **The expectations record.** `provenance-expectations@1` gives, per direct dependency, the `repository`, `workflow` (path) and `builder` it was fixed with, or `null` when it was admitted under an absence waiver. The bundle's T14 `expectationsDigest` names the record in force, and the wrapper refuses a mismatch (`expectations-mismatch`).
  - **Each direct dependency** (every non-link importer or config pin) needs a statement that verifies. It verifies when its basis is accepted, its predicate type is the policy's, its subject digest is the locked integrity, and every identity field is present. Otherwise:
    - a statement that does not verify is `provenance-unverified`, and no waiver covers it;
    - a changed field, or a missing statement where one was fixed, is `provenance-downgrade` until a `provenance-reconsent@1` names the exact artifact, the expectations it departs from and exactly those changes, with a human interactive review;
    - no statement needs T14's `provenance-absence@1` for the exact name, version and digest (SD-012).
  - **Transitive dependencies** carry no provenance item, because the policy does not require it (REQ-SEC-307). Their absence stays explicit in the bundle's readings and is never a pass.
  - **The admission output.** It returns the next expectations record, which `collect --write` persists with the bundle.
- **Basis at C0.** A provenance statement is read over TLS from the pinned registry origin and bound to the locked digest (`origin-tls`, as ADR-081 accepts for instants). The registry verifies the Sigstore bundle at publish. This tooling does not verify the Fulcio chain or the Rekor inclusion against pinned roots. `transparency-log` is accepted when a collector supplies it. **Deviation for REC.2.**
- **Signatures (REQ-PLAT-212).** The policy requires them for the `npm` ecosystem, which includes the pnpm tarball. An artifact passes only with a signature that meets all of these:
  - it is over `<name>@<version>:<integrity>`, with the integrity in its SRI form;
  - its key's id is pinned in the trusted policy's `supply.signatures.trustedKeys`;
  - the served key's DER bytes hash to that id;
  - the key is unexpired at the artifact's publish instant.

  Otherwise the result is `signature-missing`, `signature-invalid` or `signature-digest-mismatch`. Toolchain archives keep T14's checksum binding.
- **The pinned key.** It is npm's published registry key id, converted from its base64 form to a hex digest. The id was recalled, not read in this ticket. T106's live leg confirms that the served key hashes to it, and a mismatch fails closed.
- **Collectors.** `collectSupply` reuses the packuments T14's collector already read (a new `onDocument` hook) and adds three reads: the keys endpoint, one attestations document per direct dependency, and the feed (ADR-085). It runs only under `ADMISSION_LIVE=1`.

## Consequences

- The real lock's first live admission (T106) fixes expectations for its direct dependencies. Each one published without provenance needs a human absence waiver committed to the audit store before it is admitted.
- A source, workflow-path or builder change in a later version needs a human re-consent. A tag or ref change does not.
- Every policy change re-pins `TRUSTED_POLICY_DIGEST` in `admit.mjs`.

## Alternatives considered

- **A `distribution-evidence@2`.** T14's gate and wrapper would carry two bundle ids for no persisted difference.
- **A companion supply record beside the bundle.** The admission's `bundleDigest` would then not bind the supply evidence.
- **Trusting a collector's `verified` flag for signatures.** A committed bundle could then claim a signature it does not carry. The wrapper re-verifies every signature itself.
- **Building a Sigstore verifier now.** It needs the Fulcio and Rekor roots pinned from a source this ticket cannot read offline.

## Revisit trigger

npm rotates its registry key, or T106 finds that the served key does not hash to its id. Other triggers: a collector verifies Sigstore bundles against pinned roots (`transparency-log`); or the operator requires transitive provenance for a scope (REQ-SEC-307).
