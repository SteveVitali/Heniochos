# ADR-052: Before 1.0 the `contracts` compatibility unit is the minor, for the runtime check and the peer ranges

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T10
- **Requirement ids:** REQ-DX-108 (reading of ADR-016 under ADR-040; closes D-T6-2's work)
- **Spec:** §12.6 (REQ-DX-108); U1 V7; DECISIONS Q-23, the 0.x reading addendum (2026-11-12T20:17:16Z)

## Context

REQ-DX-108 says a part refuses a `contracts` it is incompatible with. ADR-016 keyed both halves of that rule on the semver major:
- the runtime check, `CONTRACTS_MAJOR` and `requireContractsMajor`;
- the peer ranges (`^0`), checked by `dx-108.contracts-peers`.

The semver major stays 0 through 0.x. ADR-040 makes the minor the breaking position in 0.x (U1 V7). So an older part built against `contracts` 0.y would not refuse a breaking 0.(y+1). That is deferral D-T6-2 and ADR-016's own revisit trigger.

T10 makes the first breaking `contracts` change, 0.0.1 → 0.1.0. The operator ruled at its dispatch: "Minor counts in 0.x (Recommended)". The ruling is recorded in DECISIONS and in the LEDGER GATE DECISIONS row of 2026-11-12T20:17:16Z.

## Decision

- **The compatibility unit.** Before 1.0 it is `0.y`, the minor. From 1.0 it is `M`, the major. This is what ADR-016's "major" means from now on; the spec text is unchanged.
- **The runtime check.**
  - `CONTRACTS_MAJOR` is the unit string of this package: `"0.1"` at 0.1.x. A test holds it equal to the unit of `package.json`'s version.
  - `requireContractsMajor(part, builtAgainst: string)` takes the version or unit the part was compiled against, written into the part as a literal (`"0.1"` or `"0.1.0"`). It throws `RefusedError` with `contracts/version_mismatch` unless the two units are equal.
  - A bare `0`, a number, a range or a malformed value refuses. None of them can tell one breaking 0.x line from another.
  - The name stays, so an old part still finds the check. Its argument type changes from a number to a string. That change is part of this breaking 0.1.0 bump.
- **The peer ranges.** `dx-108.contracts-peers` (`isCaretCompatible(range, version)` in `tooling/peers/contracts-major.mjs`) requires a caret range that covers the target's version and exactly its unit:
  - **from 1.0:** `^M`, `^M.x`, `^M.x.x`, `^M.m` or `^M.m.p`, at or below the version;
  - **in 0.y with y ≥ 1:** `^0.y`, `^0.y.x` or `^0.y.p` with p at or below the patch. `^0.1.0` is the form the ruling names, and `testkit` now peers at it;
  - **in 0.0.z:** `^0.0` or `^0.0.x` only. A caret on a 0.0 patch pins one release, which is narrower than the unit;
  - **never:** `^0` or `^0.x`. Each spans every 0.x line.

  The same rule applies to a satellite's peer on its core package. That keeps the one function and the one reading, and no satellite exists yet.
- **Ownership.** D-T6-2 makes the ticket that performs the first minor-position bump its owner. So this scope reach into T2's check and T6's handoff is the row's own rule, not scope creep.

## Consequences

- From `contracts` 0.1.0, every part ticket peers `contracts` at `^0.1.0`. Its factory calls `requireContractsMajor(PART, "0.1")`, the literal of the line it was built against.
- Every later breaking bump of `contracts` (0.(y+1)) breaks every part's literal and peer range on purpose. The parts refuse until they are rebuilt and re-declared.
- The runtime check compares units, not patches. A part built against 0.1.3 that uses an addition missing from 0.1.0 is stopped by its peer range (`^0.1.3`), not at run time.
- For a package at 1.0 or above, a range whose lower bound exceeds the installed version now fails. ADR-016's regex accepted it.
- D-T6-2, D-T3-4 and D-T9-6 were opened on 2026-11-12. Their status flips wait for a later-dated note by the coordinator.

## Alternatives considered

- **Keep the semver major until 1.0.** A breaking 0.(y+1) would then load into a part built for 0.y. That is the defect D-T6-2 records.
- **A second constant (`CONTRACTS_MINOR`) beside a numeric major.** Two values for one rule, and an old part's numeric argument still could not name its line.
- **`^0.y.p` exact pins.** A patch-position addition would then force every part to re-pin, though ADR-040 sizes such additions as compatible.

## Revisit trigger

`contracts` reaches 1.0.0, and the unit becomes the major. Other triggers: T111's changesets take over the version source; a satellite's graph row adds a core edge; or the runtime check needs a built-against value derived by the build rather than a literal.
