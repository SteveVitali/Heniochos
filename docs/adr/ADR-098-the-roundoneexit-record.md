# ADR-098: The RoundOneExit record (SD-183)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T17
- **Requirement ids:** reads REQ-ARCH-1502 and REQ-ARCH-1212 (shared decision SD-183)
- **Spec:** §3.2 (the `RoundOneExit` interface); §3.4.1 (LV-12 and the Linux helper); §3.6 (NONE groups); REQ-ARCH-1502 (the round-1 exit rule)

## Context

§3.2 sketches `RoundOneExit` as follows:
- `gate: 'GATE-LIVE-1'`;
- `perRequirement`, a map from each requirement to one of `pass`, `hold`, `not-live`, `platform-held` or `release-gate`;
- `platformsClaimed`, which may hold `macos-14.4-arm64` or `linux-<recorded image>`, and only platforms whose legs passed.

REQ-ARCH-1502 says which status each row takes. T121 fills the record at GATE-LIVE-1, and this ticket writes no status for a real requirement.

## Decision

- **The type** follows §3.2: `gate: "GATE-LIVE-1"`, `perRequirement: ReadonlyMap<string, ExitStatus>` and `platformsClaimed: readonly ExitPlatform[]`. `ExitPlatform` is `"macos-14.4-arm64"` or `` `linux-${string}` ``. At run time the Linux image name is a lower-case token.
- **The constructor.** `roundOneExit(statuses, platforms)` refuses:
  - a status outside the five (`exit_status_unknown`);
  - a requirement given twice (`exit_requirement_repeated`);
  - a platform that is neither form (`platform_unknown`);
  - a platform with no legs, or with any leg whose outcome is not `passed` (`platform_leg_not_passed`);
  - a platform given twice (`platform_repeated`).

  It refuses rather than drops, so a failed platform cannot vanish from the claim unnoticed. Requirements are kept sorted by id, and the record is frozen.
- **Rendering.** `renderRoundOneExit` prints the gate, the claimed platforms (or "none"), a count per status, and one line per requirement with its own status word. A hold therefore always reads `hold`, never `pass`.
- **No assignment.** The module has no function that maps evidence, coverage rows or NONE groups to a status. Those are T121's and GATE-G2's under REQ-ARCH-1502, including a REQ-SCOPE-316 waiver, which is recorded in DECISIONS and never here.

## Consequences

- T121 builds the record from its own per-row decisions, and it cannot claim a platform whose legs did not all pass.
- The map is in-memory, as §3.2 gives it. A JSON readout is T121's to define, from `renderRoundOneExit` or the map's entries.

## Alternatives considered

- **A plain object keyed by requirement.** §3.2 names a `Map`, and a map keeps insertion and id order explicit.
- **Silently filtering failed platforms out of `platformsClaimed`.** A dropped claim would leave no trace.

## Revisit trigger

T121 needs the record serialized for the GATE-LIVE-1 evidence report. Another trigger is REQ-ARCH-1502 gaining a sixth exit status, or a platform beyond macOS and Linux being claimed (LV-14 gives Windows refusal evidence only).
