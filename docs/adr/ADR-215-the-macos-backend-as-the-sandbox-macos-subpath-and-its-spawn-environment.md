# ADR-215: The macOS backend is the `sandbox` package's `./macos` subpath, and its spawn environment (SD-095)

- **Status:** Accepted
- **Date:** 2026-11-18
- **Ticket:** T61
- **Requirement ids:** REQ-POS-613, REQ-SEC-100, REQ-SEC-108, REQ-SEC-408, REQ-SEC-409; related: REQ-DX-100, REQ-SEC-412, REQ-ARCH-1104, REQ-SEC-110
- **Spec:** §7.1 (the `sandbox` part's round-1 posture, Q-41, Q-43); §7.2 (REQ-SEC-408, -409, -412); REQ-DX-100 (§13); `package-graph.csv` rows 16, 17 and 56; T46's ADR-176 and ADR-177; T10's ADR-054 and ADR-055

## Context

T61 builds the default-on macOS backend. The package graph has three rows for the part:
- `sandbox` (row 16), the core;
- `sandbox-local` (row 17), a satellite whose third-party-runtime reason is "platform helper binaries (optionalDependencies)", described as the "default-on local OS backend with the native helper (L1 REQ-PLAT-107 to -109)";
- `sandbox-linux` (row 56), the Heniochos-built Rust launcher, "optional dependency of sandbox-local".

T46 (ADR-176) put `SandboxProvider` in `sandbox` and named T61's macOS backend as one implementation of it.

REQ-DX-100 says a satellite exists only to isolate a third-party runtime dependency, a native binary or a vendor SDK, and "code needing only a runtime built-in sits behind a subpath export of the core package". T8's gate holds that rule (`satellite-without-reason`). The macOS backend ships no native binary, has no third-party dependency, and uses only Node's built-ins and the system's `/usr/bin/sandbox-exec`.

The first gate of this run had the backend as a new `packages/sandbox-local` member, and the gate refused it on that rule. The satellite's only reason, the Linux helper's binaries, lands with T108.

The backend also owns how a spawned command's environment is built (SD-095). REQ-SEC-108 and REQ-SEC-408 require an explicit allowlist with recorded names, never the parent's environment. REQ-SEC-409 refuses a value that equals a bound secret or matches a credential pattern, "unless that secret has a `process-env` exposure grant". REQ-SEC-412 places that weaker mode at C1, and refuses every export at C0.

## Decision

1. **Placement.** The backend is `@heniochos/sandbox/macos`, a subpath export of the core package (`packages/sandbox/src/macos/`), as REQ-DX-100 asks for code that needs only runtime built-ins.
   - `sandbox` moves 0.4.0 → 0.4.1. `pnpm semver` sizes an added entry point as additive, and no package has a version range on `sandbox`.
   - The subpath imports only `contracts`, the core's own credential, provider, refusal and support modules, and Node's built-ins. No graph edge or dependency is added, and the lockfile is unchanged.
   - The `sandbox-local` satellite stays the graph's home for the Linux backend and its native helper (T108, T109), and gains its reason then.
   - The core's top-level modules still spawn nothing. T46's boundary test reads `src/*.ts` and still holds them to that.
2. **One spawning module.** Only `src/macos/spawn.ts` imports `node:child_process`. It starts `/usr/bin/sandbox-exec` (every command and the probe's no-op), and `/bin/ps` (the fence's read of the process table), each by a fixed absolute path, with `shell: false`. A command's argv follows `--`. A static test reads the source and fails seven named mutations.
3. **The environment** (`buildEnvironment`):
   - The command gets the request's allowlist merged with its placement's `PlacementCredentials.env` (T60's placeholders). A name in both is refused `env_name_conflict`. A non-portable name, or another placement's credentials, is refused `invalid_params`.
   - Every value is checked: one that matches a bound secret by the run's keyed fingerprint (`matchFingerprint`, given through `deps.fingerprints`) is refused `secret_in_environment`; one that matches a credential pattern is refused `credential_pattern_in_environment`. Refusals name variables only.
   - No code path honours an exposure grant. The value checks run first, whatever exposures the request names. A request that names any exposure is then refused `feature_unavailable`. The record's `exposures` is always empty.
   - `ExecCompletion.environment` records the allowlist's names and the credential names.
4. **Imported secrets.** `takeImportedSecrets(names, environment)` removes them from the orchestrator's environment and returns their values for the broker's `env-import` custody. The backend's `importedSecrets` names them. A command is refused `secret_in_environment` while any is still present.
5. **The core's guard.** `spawnGuard` is T10's hook over the same check, for `createSandbox`'s `deps.guard`. With it wired, the core's own fallback, which admits an exposed name, is not reached.
6. **Host facts and the support entry.** `macosFacts` reads the product version and build from the system version file, plus the kernel release and the architecture. `supportEntry` reads the host's entry from T46's `supportStatement`, never by hand: `macos-14.4-arm64` is claimed or pending by LV-03, and any other release is `declared-unverified` (`macos-<major>`). `checkHelper` trusts the helper only as a root-owned, executable regular file that no one else can write. A missing or untrusted helper is a startup warning, a `helper_missing` probe, and an `enforcement_unavailable` refusal before each command.

## Consequences

- The part's kit stays `packages/sandbox/test/kit.ts`. The backend's kit cases (`test/macos/cases.ts`, `LOCAL_CASES`) wait for T97's compute kit (D-T46-8).
- If T108 lands `sandbox-local` with the Linux backend, it decides whether the macOS backend moves there beside it. That would be a breaking move of this subpath, so the ticket records it in its own ADR.
- `examples/sandbox/standalone.ts` keeps its emulated backend. Its comment already says a real adopter passes this backend.
- REQ-SEC-409's exception is unreachable at C0 by construction. A later ticket that places the C1 `process-env` mode replaces the `feature_unavailable` refusal with a recorded, granted path; that is a deviation from the row's text for REC.2.
- The fingerprint key and fingerprints are injected per command (`deps.fingerprints`). T94's composition binds them to the broker client's `fingerprints` (T59, T60). Until then a bound secret is caught only when the composition supplies them; pattern matching works without them.

## Alternatives considered

- **A new `sandbox-local` member now.** Tried first. T8's gate refused it as `satellite-without-reason` (REQ-DX-100): the satellite's reason, the Linux helper's binaries, does not exist until T108.
- **Admitting a native helper for `sandbox-local` with no artifact, or relaxing the satellite rule.** Rejected: either would misstate what the package ships, or weaken a T8 rule outside this ticket's scope.
- **Honouring an exposure grant behind a flag.** Rejected: REQ-SEC-412 refuses every export at C0, and the contract says no code path for the exception is built.
- **Scrubbing the parent's environment.** Rejected by REQ-SEC-408's text: never a pattern-scrubbed copy.

## Revisit trigger

A ticket placing the `process-env` weaker mode (C1); T108 landing `sandbox-local` with the Linux helper (the macOS backend's home is reopened then); or a macOS major on which `/usr/bin/sandbox-exec` changes path or ownership (OBS-S1-003).
