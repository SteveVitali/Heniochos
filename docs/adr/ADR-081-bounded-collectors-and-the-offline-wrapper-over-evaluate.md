# ADR-081: Bounded collectors and the offline wrapper over `evaluate`, at an authenticated instant

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T14
- **Requirement ids:** REQ-PLAT-219, REQ-PLAT-218, REQ-PLAT-207, REQ-ARCH-1105, REQ-DX-510, REQ-PLAT-208, REQ-PLAT-615 (shared decision SD-011)
- **Spec:** §13.2; §15.2 REQ-ARCH-1105 and risk R-15; L3 F3, F10, §4.3 ("Seven full days", "Resolver defense") and §5.2; S6 §7.4; ADR-011, ADR-059

## Context

The age of an artifact must come from an authenticated publication or upload instant. That instant is taken at an explicit admission instant, and decisions must be reproducible. The network side and the evaluation must therefore be separate. T1's floor check (ADR-011) judges the lock against the registry's unauthenticated `time` field, and names T14 as the ticket that adds authenticated ages.

## Decision

- **Collectors** (`tooling/admission/collectors.mjs`) are bounded and read-only:
  - only HTTPS `GET` or `HEAD`, to the pinned origins (the npm registry, nodejs.org and static.rust-lang.org);
  - no credentials and no redirects;
  - at most 512 requests per closure, 64 MiB per response (refused up front on a declared length) and a 30 s timeout;
  - nothing written.
- **What a collector reads.**
  - For npm, one packument per name. It gives the version's `dist.integrity`, its `time` entry, `time.created` and `time.modified`, and the newer stable versions with their instants.
  - For a Node or Rust archive, the published checksum (which binds the digest) and the archive's `Last-Modified`.
- **The reading.** Each reading records its basis, its origin, the sha256 of the raw response and the collection instant. A failure is a typed reading (`absent`, `unavailable` or `over-bound`), never an error body.
- **Authenticated, at C0.** The policy accepts two bases:
  - `origin-tls`: the instant came from the policy's pinned origin over verified TLS, bound to the lock's integrity, with the raw response's digest kept;
  - `transparency-log`: a transparency-log or attestation instant, which T15's provenance work may collect.

  Any other basis is `publish-instant-unauthenticated`. T1's `lock-times.json` stays the input of pnpm's own floor check only.
- **The wrapper** (`tooling/admission/evaluate.mjs`) is pure. It reads no clock, network, file, environment or randomness, as a test asserts under ambient denial.
  - It refuses a bundle with unknown or missing fields, an invalid instant, a policy of the wrong scope, a policy whose digest is not the trusted one, a bundle collected for another policy, a policy whose identity does not bind its rules, and a distribution floor below 604800 s.
  - Then, per artifact, at the bundle's `evaluatedAt`, it fails closed. The cases are a missing instant, an unknown instant, an unauthenticated basis, a reading for another digest, a reading collected after the instant, and a future instant.
  - Readings that disagree by more than `instantToleranceSeconds` (300) are `publish-instant-conflicting`. So is a version instant before the packument's `created` or after its `modified`.
  - Otherwise the youngest reading governs. The artifact passes only when `evaluatedAt − publishedAt ≥ 604800 s`, and `floorClearsAt` is recorded either way.
  - A newer stable version still inside the floor is reported in `newerInFloor` and never adopted.
  - An unavailable registry is an operational `hold`, never an admit.
- **The evaluator.** `evaluate(evidence, policy)` acts on each non-pass item by the policy's `onFail` for its kind: `reject` (the default), `consent` or `record`. Each subject needs every `required` kind.
  - `admitDistribution` takes the project policy only, and `admitExtension` the operator's only. The same evidence can then give different verdicts under the two owners, as REQ-PLAT-218 wants.
- **The trusted policy.** It is `tooling/admission/policy/distribution.json`, and its digest is pinned as `TRUSTED_POLICY_DIGEST` in `admit.mjs`, apart from the file.
- **Where the gate runs.**
  - `node tooling/admission/admit.mjs gate` evaluates the frozen lock's closure against the latest committed bundle for exactly that closure. It fails closed when there is none, whatever pnpm's exclude list would allow.
  - The LV-11 check `plat-207.release-age` collects live only when `ADMISSION_LIVE=1`, which is set on the operator's runner only. Otherwise it evaluates the committed bundle. It is `not-run` (`evidence-not-collected`) when there is no bundle, so a build context's LV-11 never reaches the network.

## Consequences

- The release-age gate closes on LV-11 with live reads at T106 (GATE-LIVE-0) and T121 (GATE-LIVE-1). Until then the real lock has no committed bundle, and the check is not-run, never a pass.
- Every lockfile change needs a fresh collection before the gate admits it. ADR-011's check is unchanged.
- T112's release collection runs the same gate before a release. That is the "before release" half of REQ-PLAT-208.
- Toolchain archives report no newer in-floor versions, because their origins publish no version index the collector reads. T1's installer keeps its own floor check.

## Alternatives considered

- **The registry's `time` field without a digest binding.** A packument could then vouch for an artifact other than the locked one.
- **The oldest of several readings.** The younger reading is the conservative one.
- **Reading the clock in the wrapper.** It would break reproducibility (L3 F10).

## Revisit trigger

T15 collects transparency-log instants; npm offers a signed publish time; or a collector bound proves too small for the real closure on the runner.
