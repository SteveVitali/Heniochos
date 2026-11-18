# ADR-184: The workspace manifest's C0 slice, its digest, its layers and the default exclusions

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T48
- **Requirement ids:** REQ-SEC-516, REQ-SEC-517 (its layering clause), REQ-SEC-518 (shared decision SD-092)
- **Spec:** §7.1 (REQ-SEC-516 to -518); Appendix D.2 (the two credential lists); S2 §5.3 (S2:672, the document), §5.5 (S2:714–715, rules 1 and 2), §5.8 (S2:755, the failure codes; S2:758, the repository layer), S2:769 (the C0 entry kinds); ADR-139 (the operator layer); ADR-178 (the credential lists and their one matcher); ADR-179 (narrow-only layering by scope)

## Context

SD-092 is this ticket's. REQ-SEC-516 asks for `heniochos/workspace-manifest@1` as a data-only, content-addressed document whose digest is part of the plan digest. REQ-SEC-517 lets definition and repository layers only narrow and exclude. REQ-SEC-518 applies both credential lists to every copy, compiles them into read forbids where a workspace is bound, and lets an excluded path in only through the operator layer's `workspace.include`, "which the floor forbids for unattended runs".

Two records disagree on who applies that last rule. ADR-139's Consequences say "T48 applies REQ-SEC-518's floor rule for unattended runs". This ticket's Out of scope names the floor that forbids it as T30's. Yet `floor@1`'s rules (`FLOOR_RULES`, packages/authority/src/floor.ts:25, and the kind map at grants.ts:112) hold no `workspace.include` rule. `workspace.include` is no capability a decision matches; it is an operator-layer setting (packages/authority/src/operator.ts:22), which T46 binds into the frozen admission as `OperatorBinding` (packages/sandbox/src/sandbox.ts:49). The run's mode reaches the sandbox through the contracts `DecisionContext` it already takes for the gate: `residency` is `attached` or `unattended`.

## Decision

- **Where the records live.** `WorkspaceManifest` and the `sandbox.workspace.materialized` body (`WorkspaceMaterializedBody`, `heniochos/workspace-materialized@1`) are `contracts/compute` TypeBox sources with committed schemas, as S2 §4.8 places the sandbox payloads. The plan's `bindings.sandbox.workspaceManifest` slot (packages/contracts/src/sources/compose.ts:155) carries the digest; no second slot is added. `contracts` moves 0.25.1 → 0.25.2, an addition, and no peer range moves. Two choices keep it an addition:
  - A blob and an archive are stored content, referenced by `ContentRef`. S2's `ArtifactRef` would add an internal declaration to the `./compute` report, which sizes as breaking. Both are refused at C0 anyway.
  - The two sources are registered after every other source (`workspaceSources`). Registered earlier, their member names reordered the printed members of an unrelated type (`InstructionItem` in `./harness`), which also sizes as breaking.
- **The document.** `loadWorkspaceManifest` checks the document by hand and freezes it. Its digest is the contracts canonical digest of the document. A test holds the loader to the committed schema: everything it accepts validates, and the shapes the schema refuses, it refuses too.
  - The schema spells every S2 entry kind, a base and a blob. C0 refuses a `git`, `worktree`, `archive` or `mount` entry, a base, a blob and the `git-tracked` selection with `feature_unavailable` (T31's code), each naming its member. These are the later slices of S2:769. The `git-tracked` selection reads the repository's index, so it comes with the git and worktree entries.
  - S2 §5.8's codes are used as spelled: `manifest_invalid` (an unknown key, which is how a typed mount's credential member is refused), `secret_in_manifest` (any credential-shaped string or key, by the contracts patterns), `path_escape`, `entry_unreachable` and `exclusion_conflict` (an entry its own exclusions name). `users` is C1 and so an unknown key.
  - At most 256 entries, so the materialised record, one digest per entry, has a derived bound of 19,425 bytes.
- **Layers** (`narrowWorkspace`). Definition and repository layers apply by scope, never by order, as ADR-179 has it. Each layer is a whole document checked against the base. It may drop entries, mark an entry read-only, drop environment names and add exclusions or restore-scope exclusions. Anything else refuses the layer with T30's `widening_layer` and the member's path: adding or changing an entry, lifting read-only, adding or changing a name, or changing the root. The result keeps an entry only where every layer keeps it, so the order of layers cannot matter.
- **Exclusions.** Every path a `local` entry brings in is matched against `heniochos/credential-files@1` (workspace-relative) and `heniochos/credential-stores@1` (the absolute host path), through `matchesCredentialList` only, and against the document's own exclusions. The document's exclusions use the credential list's own glob reading (`compile`), so there is one glob grammar. An excluded path is skipped and counted. Where a `local` entry is bound, the path becomes a read forbid (`exact` for a file, `subtree` for a directory), and `bindProfile` adds the forbids to the profile's read and write denials. Store patterns match only under an explicit `roots.home` and configured Heniochos roots.
- **`workspace.include`: the reading of the two records.** The rule is REQ-SEC-518's, and it is applied where the include takes effect: at materialisation, from the admission's bound operator layer and the decision context's residency. `floor@1` is not extended, because T30 owns its rules and an operator setting is not a capability. ADR-139's consequence stands, and the contract's "T30" names the floor the rule belongs to, not the code that applies it.
  - An entry that names an excluded path, without an operator-layer include that covers it, refuses `credential_path_forbidden` (T46's code).
  - In an unattended run, a bound operator layer with a non-empty `workspace.include` refuses the materialisation `forbidden` (the code part of the reserved `engine/forbidden`, as T31 reuses it), before any walk or proposal. The mode itself is what the floor forbids, so it is refused whether or not a path would use it.
  - In an attended run, a covered path is let in, counted in `included`, and nothing below it is excluded again.

## Consequences

- T49's compile writes the read forbids that `scanWorkspace` lists into each placement's profile, and T61 renders them into the generated profile. Until then `bindProfile` is the one compile.
- REC.2 receives two deviations from S2's sketch: the `ContentRef` references, and `select: 'git-tracked'` refused at C0.
- A later slice that serves `ArtifactRef`, git or worktree entries takes its own contracts bump.

## Alternatives considered

- **A `floor@1` rule for `workspace.include`.** This edits T30's closed rule set for something no decision matches. Rejected.
- **Validating at run time against the committed schema.** The schemas are not on the `contracts` export map, and parts check by hand under a schema test (as `egress` does). Rejected.
- **`ArtifactRef` as S2 spells it.** This makes `contracts` 0.26.0 and moves every peer range, for two members C0 refuses. Rejected.
- **Refusing only an include a path would use.** A configured mode then passes an unattended run whenever no excluded path happens to be present, which the floor's wording does not allow. Rejected.

## Revisit trigger

- T49 compiles workspace forbids differently.
- T30 or a later floor version gains a `workspace.include` rule.
- A later slice serves `ArtifactRef`, git or worktree entries.
- The type printer's member order changes for any other reason.
