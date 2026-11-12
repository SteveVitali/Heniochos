# ADR-061: The backend-neutral `SandboxProfile` shape

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T11
- **Requirement ids:** none indexed (shared decision SD-193; gap MAP-MC R6)
- **Spec:** §2.8 (shell and file writes under the default-on sandbox); §8.0 (the OS sandbox is the boundary); Appendix D.2 (the credential lists)

## Context

T49 compiles one profile per placement from the grant set, and every absent field compiles to its deny value. T61 (macOS) and T108 (Linux) turn it into their backends' forms, and T46, T48 and T56 read it. Each needs one shape that names no backend.

## Decision

`SandboxProfile` (`heniochos/sandbox-profile@1`) has these members:
- the placement, and the grant-set digest it was compiled from;
- `fs.read`: allow and deny path rules, and `unmatched: deny | ask`;
- `fs.write`: allow and deny;
- `fs.forbid`: the two credential lists, by name;
- `net`: `none`, or `broker` with loopback or unix-socket endpoints only;
- `extensions`: per-authorization weakenings, each a `sandbox.weaker-mode@1` value with its authorization.

Every member but the identity is optional, and an absent member is its deny value. Paths are absolute and already resolved, and each backend expands the named lists. No member, value or profile language names a backend.

## Consequences

- A macOS-shaped and a Linux-shaped fixture both validate.
- Process and environment controls stay with the spawn-environment contract (ADR-055) and the capability record (ADR-054).

## Alternatives considered

A backend-specific union (an SBPL text or a helper argv). It would tie the authority compiler to backends, against REQ-ARCH-114's separation.

## Revisit trigger

A backend needs a dimension the shape lacks: read-only binds, device nodes, inbound ports (`net.listen`, C1) or a per-path ask on writes. Another trigger is T49's compile showing a rule that cannot be expressed backend-neutrally.
