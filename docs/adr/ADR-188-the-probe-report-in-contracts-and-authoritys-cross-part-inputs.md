# ADR-188: The probe report in contracts, and how authority takes its other cross-part inputs

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T49
- **Requirement ids:** REQ-SEC-216, REQ-SEC-240, REQ-SEC-438, REQ-SEC-205 (shared decisions SD-090, SD-113)
- **Spec:** §2.4 and `package-graph.csv` row 20 (`authority` deps `contracts;documents@C1`); §7.1 (the probe); S3 §3.7 (S3:630, `probe?: () => Promise<EnforcementProbe>`); ADR-047, ADR-048, ADR-176, ADR-181, ADR-183, ADR-184

## Context

`authority` imports only `contracts` at run time, and a devDependency on `sandbox`, `egress` or `keystore` is refused `r0.edge-not-in-graph`. Admission needs four things those parts own:

- the sandbox probe's report (T46 declared `ProbeReport`, `PROBE_DIMENSIONS` and `PREREQUISITES` in `sandbox`);
- the egress presets and the egress half of the check (`egress`);
- the bound workspace's read forbids (`sandbox`'s `scanWorkspace`);
- the keystore, custody and secrets roots (`keystore`).

The v4 bound body refers to the probe by `ImmutableRef`, a registered schema plus a digest, and no schema existed for the probe. T47 and T48 each kept agreement across a missing edge without a new edge kind.

## Decision

- **The probe report moves into `contracts/compute`.** `heniochos/probe-report@1` and `heniochos/dimension-probe@1` are registered last, so the printed member order of earlier types holds. `PROBE_DIMENSIONS`, `PREREQUISITES` and the new `CUSTODY_TARGETS` are compute vocabularies. The shape is T46's, and it gains one optional member, `custody`, that states each REQ-SEC-438 target `unreachable` or `reachable`. `sandbox` re-exports all of them unchanged in meaning, and its `checkProbe` is untouched. A report without `custody` still type-checks for `sandbox`, and `authority` refuses it (ADR-187).
- **The backend reaches admission as data and a function.** `authority`'s `EnforcementBackend` is `{ capabilities: SandboxCapabilities; probe(profile: SandboxProfile): Promise<ProbeReport> }`, over `contracts` types only. A `SandboxProvider` satisfies it, so the kernel (T64) passes the provider itself.
- **Egress (D-T47-3).** The compile emits `heniochos/egress-policy@1` from `contracts`. The composition binds egress preset documents to a placement as data (`PlacementInput.presets`, already narrowed with egress's `narrowPreset`), and `authority` checks each digest against its body. The egress half of the check is the injected `EgressCheck`. Its issue shape is egress's `EgressIssue` without the mode, so the composition passes `(p) => checkEnforceability(p, report)` with no mapping. `authority` never imports `egress`.
- **Workspace forbids (D-T48-4).** `PlacementInput.forbids` takes `scanWorkspace(..., { bind: true }).forbids` as data, path and match, and the compile adds each to the profile's read and write denials. That is the same result `bindProfile` gives, which T61 renders.
- **Custody roots.** `AuthorityConfig.roots` takes the host's configured `heniochos/protected-root@1` records (a `contracts` type). Custody and keystore are required, and none is ever a guessed or home-directory default. `keystore`'s `checkRoots` stays the keystore's own check.
- **Agreement without an edge.** Each part's suite is held to the `contracts` type: `sandbox`'s fakes and example build the same `ProbeReport` type, and `authority`'s fakes build it too. They first meet on T64's kernel binding and T94's composed run.

## Consequences

- `contracts` sizes as breaking (it moves to 0.26.0, with ADR-186's `RunHeader` member), the new types being additive. `sandbox` sizes as breaking and moves to 0.3.0: its re-exported `ProbeReport` now prints as the generated type, and its re-exported `PROBE_DIMENSIONS` as the `contracts` declaration. No part depends on `sandbox` yet.
- The graph gains no edge and no rule. The dev-edge readings queued for REC.2 are unchanged.
- T61's probe must fill `custody` (D-T49-4). The type allows its absence, so the gap is a refusal at admission, never a silent pass.

## Alternatives considered

- **An `authority`-declared `EnforcementProbe` the composition maps** (S3:630). That is a second shape for one report, and its `ImmutableRef` would name no registered schema.
- **A devDependency on `sandbox` or `egress` with a new edge rule.** The rule is "prefer no new edge kind", and the shared `contracts` type serves.
- **Reading `custody` from the report's free-form `facts`.** A typed refusal needs a typed member.

## Revisit trigger

- T61 or the Linux helper probes a target that the seven `CUSTODY_TARGETS` do not name.
- `sandbox` grows a second probe shape.
- A part's probe report needs a member `contracts` does not carry.
