# ADR-216: The macOS SBPL profile generator (SD-096)

- **Status:** Accepted
- **Date:** 2026-11-18
- **Ticket:** T61
- **Requirement ids:** REQ-SEC-100, REQ-SEC-102, REQ-SEC-104, REQ-PLAT-314; the mechanism of REQ-POS-408 (Amendment 1, A-08) and REQ-POS-1306 (A-11), which T64 owns; related: REQ-SEC-438, REQ-SEC-110
- **Spec:** §7.1; S1:512, :514, :516 and F8, F19, F22; S3:1261 (the C0 `fs.read` preset); Appendix D.2 (the credential lists); T49's ADR-187 (`CompiledAuthority`) and ADR-188; T48's ADR-184 (D-T48-4)

## Context

Seatbelt profiles are written in SBPL. T49's compile already turns a grant-set version into one backend-neutral `heniochos/sandbox-profile@1` per placement. That profile carries the workspace and grant read and write allows, and the write denials: REQ-SEC-104's protected set, expanded under each writable root from `floor@1`, plus the bound workspace's forbids. An absent member compiles to deny. The backend has to render that profile into a form Seatbelt enforces, without deciding policy again.

On the named host (macOS 14.4, 23E214), experiments in the scratch directory showed:
- a later rule overrides an earlier one (a write deny after a write allow holds);
- a read through another letter case or a workspace link lands on the canonical path;
- a setuid binary does not run in the box;
- `(remote ip "localhost:<port>")` and `(remote unix-socket (path-literal …))` admit only what they name;
- `git commit` succeeds while writes to `.git/hooks` and `.git/config` are denied;
- `realpath` needs metadata reads on every ancestor of a system path.

## Decision

`renderProfile(profile, { roots, runTemp, variant })` emits, in order:
1. `(version 1)`, `(deny default)`, `(import "system.sb")`, process exec and fork, and signals and process inspection only within the same sandbox.
2. **Reads:** the system read-only paths (`SYSTEM_READ_PATHS`), the profile's read allows and the run temp. An unmatched read is denied whether the profile says `ask` or `deny`, since a box has no approval channel. Metadata reads are allowed on the ancestors of every allowed root.
3. **Writes:** the profile's write allows and the run temp. The `read-only-workspace` variant drops the profile's write allows and keeps the run temp.
4. **Network:** an outbound rule per loopback endpoint's port and per granted Unix-socket path. There is none for an absent `net` member, so absent is deny.
5. **Denials, last, so they win:**
   - the profile's read and write denials;
   - both credential lists, each pattern as a case-insensitive expression with `compile`'s reading. The home list is rendered against `roots.home`; the workspace list under every root the box may read or write;
   - the Heniochos custody, keystore and secrets directories, the admission records and the backend's own state (REQ-PLAT-314);
   - `system.sb`'s one socket allowance, so that only granted socket paths are reachable;
   - the keychain mach services.

The renderer refuses:
- a path it cannot quote (`invalid_params`, `config_invalid`);
- any weaker-mode extension (`presence_verifier_not_admitted`);
- a protected root inside a root the box may read or write (`config_invalid`). So no admission state lives inside a workspace or profile.

The backend first maps every rule path to its canonical form, resolving the existing prefix through links. A denial on a non-canonical path would otherwise never match. The admitted profile's digest is unchanged. The handle's own reads and writes apply the same reading through `matchesCredentialList`; a read outside the preset is refused `unauthorized` at `["read", "ask"]`, the typed deny of an ask with no channel (INJ-03h, AC9).

## Consequences

- The generator holds no policy of its own beyond the box's fixed facts: the system read-only paths, the protected roots and the keychain services. REQ-SEC-104's set reaches it only through T49's compile, so an operator lift of `floor/protected-paths` (ADR-132) also lifts it here. T64 reads the variant from the run's mode.
- Both lists agree with `matchesCredentialList`: the kit case asserts the matcher lists each seeded path and the box denies each one.
- Matching is case-insensitive in the rendered expressions too, so a case-sensitive volume does not open a store under another spelling.
- Unix-socket endpoints render. But this backend's record claims a `loopback` broker hop, so the core's `checkProfile` refuses a profile carrying one (REQ-POS-811) until a record claims a Unix hop. The generator is exercised directly for them.
- `system.sb` is Apple's and can change with a macOS major. OBS-S1-003's re-check at each major re-runs these kit cases.

## Alternatives considered

- **Writing a base profile without `system.sb`.** Rejected for now: the S1 spike measured `system.sb` on this host, and a hand-listed set of mach services and sysctls has no recorded source.
- **`(require-not …)` filters inside each allow instead of later denials.** Equivalent on this host, but harder to read. The order of the denials is pinned by the kit cases.
- **Running the handle's file reads and writes in the box as well.** Deferred: it would double the cost of each call, and the decision point mediates those built-ins already.

## Revisit trigger

A macOS major (OBS-S1-003); a change in `system.sb` that a kit case catches; a backend record claiming a Unix broker hop; or T64's mode wiring needing a variant beyond `read-only-workspace`.
