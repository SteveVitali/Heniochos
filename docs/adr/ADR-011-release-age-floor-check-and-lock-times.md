# ADR-011: The release-age floor check and the recorded lock times

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-PLAT-105
- **Spec:** §13.1 (REQ-PLAT-105: `minimumReleaseAge: 10080`, lockfile changes resolved under it, exceptions only through a named exclude list); §13.2 (the Q-47 exception)

## Context

pnpm enforces the floor when it resolves, but a committed lockfile can still carry a version that was younger than the floor when it was locked (a hand edit, or a resolution made with the setting off). The CI check has to judge that offline.

## Decision

- `pnpm-workspace.yaml` sets `minimumReleaseAge: 10080` and an empty `minimumReleaseAgeExclude`.
- The check fails when the floor is absent or below 10080 minutes. It also fails an exclude entry that is not an exact `name@version` (a bare name, a pattern or a version union is an unnamed exception), and an exact entry without a complete review record in `tooling/release-age/exceptions.json`. A floor setting placed in the root `.npmrc` or the manifest's `pnpm` field also fails.
- `node tooling/release-age/record-lock-times.mjs` (network: `npm view <name> time`, npm's cache in the checkout) writes `tooling/release-age/lock-times.json`, a generated file. It holds the lockfile's sha256, the resolution instant and each locked version's registry publish instant. The check fails when that record is absent or stale (another lockfile hash). It also fails each locked version whose instant is unknown, later than the resolution, or less than 10080 minutes before it, unless the version is excluded and reviewed for that exact lockfile integrity.

## Consequences

Every lockfile change must be followed by `pnpm lock-times`. The instants are the registry's unauthenticated `time` field; T14 adds the authenticated publish-instant age, and the Q-47 records themselves are T14's.

## Alternatives considered

- Judging against the check's own clock: a version admitted inside the floor would pass a week later.
- Querying the registry during the check: LV-11 checks are offline and deterministic.

## Revisit trigger

T14 lands authenticated publish instants, or pnpm records publish times in the lockfile.
