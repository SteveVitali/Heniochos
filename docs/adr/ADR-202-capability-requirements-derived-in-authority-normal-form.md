# ADR-202: Capability requirements derived in `authority`'s normal form, held by shared vectors

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T54
- **Requirement ids:** REQ-KRN-403 (shared decisions SD-135, consumed SD-104; consumers T55, T68, T69, T82)
- **Spec:** §9.3; K3 §3.5 (K3:660–683) and K3:1767; S3 §3.3–§3.4 (through T29's ADR-129); hand-off §4.8–§4.9 (`capability@2` governs); ADR-129, ADR-183

## Context

REQ-KRN-403 asks for requirements from the closed capability vocabulary, as kind plus structured scope, derived by a pure, total function of the validated arguments, and empty only for `pure` tools. The row names `capability@1`, and the precedence rule makes `capability@2` govern. AC3 asks that the scopes agree with T29's `contains` on a shared vector set. `tools` imports `contracts` only, so it cannot call `authority`'s `normalizeCapability` or `contains`. A requirement whose scope is not in `authority`'s normal form would still be judged, but by a reading `tools` never tested: a `..` segment, an upper-case host or an unsorted list is refused by `normalizeCapability`, or contained in less than the call needs.

## Decision

- **Builders in the normal form.** `fsRead(root, paths)` and `fsWrite(root, paths, mode)` resolve each path under the absolute workspace root. A relative path is the root's, `.` and empty segments drop, and `..` folds. The result is a sorted, unique `include` with an empty `except`. A path with `*` or NUL is no `capability@2` path and is refused `scope_invalid`. `netFetch(hosts, methods)` takes exact `host:port` names, lower-cased, sorted and unique, and methods upper-cased. IP literals and wildcards belong to grants, never to a call. `mcpCall(server, tool)` names the configured server and the listed tool, `admitted: false` at C0. Each builder throws a `RefusedError` with `scope_invalid` on an argument no scope can state.
- **The function is total.** `requirementsFor(tool, args)` returns `Result<readonly CapabilityRequirement[], Refusal>` and never throws.
  - An MCP tool's list is its own `mcp.call`; any other tool runs its declared `requires`.
  - A builder's refusal comes back as it is; any other throw is `requirements_underived`.
  - A kind outside `CAPABILITY_KINDS` is refused `capability_kind_unknown` (`authority`'s code), so a `capability@1` spelling such as `exec.unsandboxed` never passes.
  - A scope that is not structured data is refused `scope_invalid`.
  - The list is sorted and unique by canonical form, and a non-`pure` tool's empty list is refused `requirements_empty`.
  - `pure` tools may return an empty list.
- **Shared vectors, no edge** (ADR-183's pattern). testkit 0.5.0's `CAPABILITY_VECTORS` (15 entries) each carry what a builder is given (`derive`), the requirement it states, a grant and `within`. `tools`' suite holds each builder's output equal to `requirement` (packages/tools/test/vectors.test.ts and the kit case `tools/requirements-agree-with-contains-vectors`). `authority`'s suite holds that `normalizeCapability(requirement)` returns it unchanged and that `contains(grant, requirement)` is `within` (packages/authority/test/scopes.test.ts). The entries cover:
  - a workspace subtree, a `..` escape, duplicate and dotted spellings, one-level `*`, a sibling prefix and an `except`;
  - write modes;
  - host case, a port mismatch, a wildcard never holding its own domain, and a method outside the grant;
  - an MCP server mismatch, and an admitted-server grant against an unadmitted call.

  Add an entry there, never in one suite only.
- **The property test** (AC3). Over 400 calls generated from a seed (paths with `..`, `.`, spaces and deep segments, shell argv, submit and a package tool), the function returns the same list twice. Every requirement validates against the committed `heniochos/capability-requirement@1`, and the list is empty exactly for the `pure` tool.

## Consequences

- T69's built-ins state their requirements with these builders, so their scopes meet `authority`'s `contains` as the vectors fix them. The shell tool's `exec` requirement (`commands` from T29's grammar) is T69's; D-T29-2 stays with T102.
- A tool whose argument names a path the grammar cannot state is refused before any decision, never widened. Widening would break K3 §3.5 rule 2.
- testkit moved to 0.5.0: `KIT_VERSION` is part of its signature, so any testkit bump sizes as breaking (T19).

## Alternatives considered

- **Shipping raw argument paths and letting `authority` normalize.** `normalizeCapability` refuses `..` and would not resolve relative paths against a root it does not know; the call would be refused or misread.
- **A `tools` → `authority` dev edge to call `contains` in `tools`' suite.** Refused as `r0.edge-not-in-graph`, and it would test agreement only on one side.

## Revisit trigger

Reopen when `capability@3` is admitted (`net.listen`, selector-fill), when `authority` changes a scope's normal form or `contains`, or when admitted MCP mappings (C1) add kinds to an MCP tool's requirements.
