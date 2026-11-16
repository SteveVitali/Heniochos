# ADR-199: Scope selection, trust and version binding over injected seams

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T53
- **Requirement ids:** REQ-KRN-702, REQ-KRN-703, REQ-KRN-704, REQ-KRN-705, REQ-KRN-719, REQ-SEC-328, REQ-DX-616, REQ-SCOPE-206
- **Spec:** §9.2; K5 §3.1–§3.4 (K5:124–188) and K5:566–569, :583; S6:1009; U6:596; A2:493; ADR-178 (path normalisation), ADR-183, ADR-188, ADR-196 (no-new-edge agreements)

## Context

`instructions`' graph row (package-graph.csv row 30, `standalone-next-tier`) has `contracts` as its only dependency, so it cannot import `ledger`, `keystore`, `documents-yaml`, `model` or `authority`. Scope selection must refuse root, link, case and race ambiguity and incomplete opaque scope rather than claim coverage (REQ-KRN-703). Repository instructions must be stored encrypted and labelled untrusted whatever the workspace decision (REQ-KRN-704, REQ-SEC-328). Only pre-bound versions are revealed, and a resume never re-resolves a channel (REQ-KRN-705, -719).

## Decision

1. **The file port.** `InstructionFiles` has three methods: `root`, `list` (one directory, in byte order, never following a link; a link reports whether its target stays inside the root) and `read`. `read` opens with `O_NOFOLLOW`, compares the open file's device, inode, size and modification time with the identity the listing saw, and refuses `source_changed` on any difference. `nodeFiles` is the Node adapter. Tests inject the selection-to-read race through this port: a wrapper swaps the file, then calls the real `read`. No test sleeps.
2. **Selection and refusals.**
   - Each root is inventoried breadth first for files named exactly `AGENTS.md`. Directories named `.git`, and nested repositories, are never traversed.
   - Two entries that fold equal (NFKC, then lower case), or an `AGENTS.md` case variant, refuse `path_ambiguous`.
   - An `AGENTS.md` link refuses `path_escape` when its target leaves the root, and `path_ambiguous` when it stays inside. No link is followed at C0.
   - Every action target resolves segment by segment through the same port. A case alias, a link or a file used as a directory refuses as above, and `..`, `.` or empty segments refuse `path_escape`.
   - Overlapping or repeated roots, and a target naming no selected root, refuse `root_ambiguous`. An opaque execute with no bounded scope refuses `instruction_scope_unknown`.
   - Depth and entry caps refuse `bounds_exceeded`, never truncate.

   Reused codes: `path_escape` (sandbox), `estimate_not_hard` (budget), `content_ref_invalid` (context), `digest_mismatch` (effects), `seam_missing` (kernel) and `budget_insufficient` (K2 §4; ADR-200).
3. **Precedence.** Sources are ordered by source rank (repository 0, principal 1), then depth, then set order. In the set, roots come in selection order and their files are in depth then path byte order. A later rank overrides an earlier one for the targets it covers. A rename covers both endpoints, a multi-file action each file, an execute its cwd, its targets and, when opaque, everything below its bound.
4. **Trust and encryption.** Every path, scope base, body and label is captured through the injected `ContentPort` (typed by `ContentInput` and `ContentResult`) as keyed content, and any other digest domain is refused. A repository entry's integrity is `untrusted` whatever the workspace decision. The decision is recorded on the set and nowhere else. `forAction` joins the integrities of the sources it selects with `joinIntegrity`, so guidance joined with principal guidance stays untrusted. No record has an authority member: precedence orders guidance and never reaches a decision or a policy.
5. **Binding.**
   - `revealInstruction` reads only a bound, included and unsuppressed source's recorded bytes, never the disk.
   - `observeChanges` re-inventories and drafts `instruction.change_observed` for each changed, added or removed file, with the pending notice, and leaves the bound set unchanged.
   - `suppressInstruction` withdraws a source at once. A suppressed required source refuses `required_instruction_unavailable` for the actions it governs.
   - `resumeInstructions` reads the run's `instruction.*` records through `LedgerReader`, then the stored set through the content port, and checks it against the recorded digest. Its version bindings are those resolved at compile. It takes no file port and no channel resolver.
6. **How the tests drive each seam.**
   - The ledger is testkit's fake ledger, behind a rig that admits drafts as a real store does: a stated kind, the committed schema, the cap, and content only in declared slots.
   - The content store seals every blob with AES-256-GCM and keyed HMAC digests.
   - Channels are a resolver that counts its calls.
   - Tokens come from a fixture counter labelled `heuristic`.
   - Files are real directories in per-test temporary trees, deleted at teardown.
   - `ledger`'s own `validateDraft` admits the five drafts (ADR-198).
7. **The AC3 byte scan.** At the fixture layer, a scan over the committed events and the sealed store at rest finds no instruction text or path. The scan over the real `ledger` content store, sealed through the real `keystore`, is owed: T94's composed run checks it first, and LV-07 COMPOSED at T117 is its live leg (DEFERRALS D-T53-3).
8. **YAML is not used.** `AGENTS.md` carries no frontmatter at C0, so T27's `YamlParser` seam is not needed. Skills' frontmatter is T81's.

## Consequences

- A repository with a link named `AGENTS.md`, or a case-variant name, refuses to compile until the operator removes the ambiguity. That is the conservative reading of "refuse rather than claim".
- `forAction` lists the target's ancestor directories through the port on every call, so a target added mid-run is checked against the disk as it is now. Its guidance stays the bound set's.
- The ordering and exclusions are pure functions of the selection, the tree and the content store's keyed digests, so reruns over one store give the same set and records.

## Alternatives considered

- **Following contained links.** K5 allows a link only to a separately selected contained root. With no such selection at C0, refusing is the faithful slice.
- **A sleep-based race test.** It is flaky under load and proves nothing deterministic. The port is the seam.
- **A `ledger` or `keystore` dev edge for the byte scan.** It is refused as `r0.edge-not-in-graph`, and T47 to T52 kept every cross-part agreement without one.

## Revisit trigger

T81 adds skill sources to the set, a contained-root link selection is specified, or T94's composed run or LV-07 shows a byte-scan or ordering difference from the fixture layer.
