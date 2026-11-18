# ADR-055: The spawn-environment contract's type part and `PlacementCredentials`

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T10
- **Requirement ids:** REQ-SEC-108, REQ-SEC-408, REQ-SEC-409 (context; their legs are T61's and T60's) (shared decision SD-176)
- **Spec:** §7.1; S4 §3.3–§3.5 (S4:332–400), F18 (S4:246–255)

## Context

Three spawners must agree on the same environment rule: the sandbox spawns commands, the broker spawns participants and MCP servers, and the keystore launches its custody child.
- **REQ-SEC-408.** A spawned placement gets an explicit allowlist with recorded names, never the parent's environment or a pattern-scrubbed copy.
- **REQ-SEC-108.** Declared credentials are denied, or replaced by per-placement placeholders.
- **REQ-SEC-409.** A spawn whose environment holds a bound secret (by the broker's per-run keyed fingerprint) or a credential pattern is refused, unless a `process-env` exposure grant admits it.

S4 §3.5 gives the broker's `PlacementCredentials`. T10 declares the types; the allowlist runtime is T46's and T61's, the broker's placeholder format and types are T60's, and the custody spawn is T32's.

## Decision

- **`SpawnEnvironment`** (`heniochos/spawn-environment@1`) is everything a spawner may put in a command's environment:
  - `allowlist`, a record from portable variable names to values;
  - optionally the placement's `credentials`;
  - `exposures`, the names a `process-env` exposure grant admits, each with its grant.

  No member inherits the parent's environment or scrubs it by pattern.
- **The merge point.** It is `credentials.env`, merged after the allowlist. A name in both refuses with `env_name_conflict`; nothing is overridden. The guard runs over the merged result.
- **The guard hook.** `SpawnGuard` is `(env, context) => SpawnGuardVerdict`. It is synchronous and pure, and takes the run, the placement and the exposures.
  - The implementation is built with the broker's per-run fingerprint key and T3's credential patterns, and it never holds a secret.
  - The verdict `admitted` carries the record. `refused` carries `secret_in_environment`, `credential_pattern_in_environment` or `env_name_conflict` with the offending names.
  - A verdict names variables, never values.
- **What is recorded.** `SpawnEnvironmentRecord` holds the placement, the allowlisted names, the credential names and the exposures, and no values. Each `ExecCompletion` carries the one its command ran with.
- **`PlacementCredentials`** (`heniochos/placement-credentials@1`) follows S4 §3.5:
  - the placement, the run and the optional effect ordinal;
  - the `routeToken`;
  - routes, each with a base URL and its placeholder headers;
  - an `env` of proxy URLs and placeholders only;
  - `expiresAt`.

  Route tokens and placeholders are run capabilities: a branded string, bounded and printable. Their format (`heniochos-ph-` plus base32) is T60's, so the schema states no pattern for it. None of these types has a member for a provider secret: credential types carry references, never values.

## Consequences

- T61 implements the merge and the guard for macOS, and T46 for the sandbox core. T60 mints `PlacementCredentials` and supplies the fingerprint key. T32 launches custody under the same contract. T82 and T98 spawn under it too.
- A placeholder or route token that fails T60's format is not refused by these schemas. T60 tightens the schema body under the same id, which ADR-040 sizes as a minor change.
- The environment values in a `SpawnEnvironment` cross a process boundary; they are never ledger content. Only the record's names are.

## Alternatives considered

- **A pure `mergeSpawnEnvironment` function in `contracts`.** That is the runtime the contract assigns to T46 and T61.
- **Recording values beside names.** An allowlisted value can be a placeholder or a path that leaks context; REQ-SEC-408 records names.
- **Name patterns for the allowlist (`*_PROXY`).** Pattern scrubbing is the failure S4 F18 measured.

## Revisit trigger

T60 fixes the placeholder and route-token format. Other triggers: a spawner needs an environment source the record lacks; or REQ-SEC-409's exposure grants gain a scope beyond one placement.
