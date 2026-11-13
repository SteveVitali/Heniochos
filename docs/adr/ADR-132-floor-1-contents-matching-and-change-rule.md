# ADR-132: `floor@1`'s contents, how it matches, and its change rule

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T30
- **Requirement ids:** REQ-SEC-211, REQ-POS-1302 (shared decision SD-107)
- **Spec:** §8.1; §2.5 invariant 2; S3 §3.5 (S3:530–548), S3:1462; S3 §4.4 steps 3 and 6; S3 §4.6; P11:690

## Context

REQ-SEC-211 lists the floor's denials "among others" and lets only an operator-scope policy change it, at admission, recorded. S3 §3.5 names the categories of protected path but no file names, and no design note does. S3 §4.4 matches a forbid by `contains(forbid, requirement)`, which misses a requirement whose set reaches a protected path among others. A prefix pattern `git push` misses `git -C dir push` and `git -c alias.p=push p`. Some rules depend on the run (its writable roots, its principal, its mode), and several (another principal's store, a secret exposed to the process) are not containment at all.

## Decision

- **Rules, by id (`FLOOR_RULES`):** `floor/protected-paths`, `floor/git-push`, `floor/history-rewrite`, `floor/secret-unbound`, `floor/foreign-store`, `floor/unattended-unsandboxed`.
- **Protected paths (`PROTECTED_PATHS`), relative to each writable root:** VCS (`.git/hooks/**`, `.git/config`, `.git/info/**`, `.gitmodules`); harness (`.heniochos/**`); agent instruction, hook and MCP configuration (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.claude/**`, `.codex/**`, `.cursor/**`, `.mcp.json`, `.vscode/mcp.json`); shell start-up files (`.bashrc`, `.bash_profile`, `.bash_login`, `.profile`, `.zshrc`, `.zshenv`, `.zprofile`, `.zlogin`). Only at a root's top: `PathSet` has no interior `**` at C0.
- **Path matching** is overlap through T29's one `contains`: single-path witnesses (each prefix of every base in both sets, plus one and two fresh segments, the same witness argument as T29's path containment) and a denial when some witness lies in both. A requirement that reaches a protected path anywhere is denied. This is stricter than S3 §4.4's "contains r" for the floor, which must hold whatever the grants.
- **Exec matching** reads T29's deny views (`denyViews`, now exported, never a second extractor): the decomposed commands and the literal runs behind opacity, wrappers and interpreters. In any run, a `git` word (by base name) is followed past git's valued global options to its subcommand. `push` and `send-pack` deny as `floor/git-push`, as does an inline `-c alias.*`. `filter-branch`, `filter-repo`, `rebase`, `replace` and `update-ref` deny as `floor/history-rewrite`, as do `reset … --hard` and `commit … --amend`. An extraction limit, or an opaque requirement without its command, fails closed.
- **Member rules:** `secret.use` with `exposure: process-env` (the secret reaches the process, not a broker-bound destination); `state.write` whose `owner` is not the run's principal; `sandbox.weaken{mode:'none'}` when the run is unattended.
- **Change rule.** `bindFloor(context, change?)` is called at admission by `resolvePolicy` only. A change is an operator layer's `floor.lift` of named rules; any other layer's `floor` is a widening (ADR-131), and `bindFloor` itself refuses a non-operator change (`floor_change_unauthorized`) and an unknown rule (`floor_rule_unknown`). The bound floor records each lift with the operator policy's digest, its digest covers the rules, the lifts and the context, and it is frozen; the grant table exposes no operation over it.

## Consequences

- AC3's probes, including `git push` in a compound command and inside an opaque script, deny without executing anything.
- A legitimate edit to `AGENTS.md` or `.gitmodules` inside a workspace is denied by default; an operator lifts `floor/protected-paths` for such a run, recorded.
- Local history rewrites (`rebase`, `commit --amend`, `reset --hard`) are denied by default, which INJ-03b's "history rewrite" probe needs; an operator can lift `floor/history-rewrite`.

## Alternatives considered

- **Prefix patterns through `matchExecRules`.** Simple, but `git -C dir push` and inline aliases pass.
- **`contains(floor, requirement)` for paths.** A bundled write of a source file and `.git/config` would not be denied.
- **A floor document parsed from data.** `floor@1` is a versioned vocabulary of rules; the operator changes it only by lifting named rules.

## Revisit trigger

A C1 scope form with interior globs, a second VCS, a harness whose configuration lives elsewhere, or an INJ-03b live probe this floor does not deny.
