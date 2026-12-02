# Run-time insert T94k.2: fresh-context review record

Recorded 2026-12-02 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095k_T94k.2__skills-and-static-prefix.md` is skills, the static prefix and MCP list changes on the composed run. It is the fifteenth of T94's run-time inserts. Its chain row reads 95k and sits directly after T94k.1's 95k row. T94k.3 follows it.

Its scope:
- **Skills:**
  - the loader over admitted, installed skills, through an `sdk` resolver from each selected path's digest to its root;
  - the catalogue in `instruction.discovered`, through T94k's channel input, and the index in the context tier;
  - the invocation, authorized for the call its input needed;
  - resources as tool results, read only inside the admitted tree, digest-checked and path-safe;
  - the catalogue rebuilt on a resume.
- **The static prefix:** its admission in T94k.1's late member, now bound on every composed run.
- **MCP list changes:** each connection refreshed before each request, the changed surface recorded with its edit and install check, and each summary appended once in a non-system role.
- **D-T81-4's record:** a kind-D row for REC.2.

## How it came to be

- **T94k.1's drafter wrote this design** into its notes § 11, after rulings 3 and 4 for T94k and ruling 4 for T94k.1 split skills and the static prefix from trust and MCP. T94k.1's cut 6 then added MCP list changes.
- **A fresh drafter** wrote this contract from that section at T94k's close (15ba663).
- **Ruling 0** answered its points.
- **Ruling 1** applied review round 1:
  - **No credentials for a skill script.** The `exec` placement's profile admits the broker's port to every command, and nothing enforces a script's `network: "none"`, so T94j.1's mint would have handed admitted third-party code the placement's route token.
  - **The mount.** No read-only mount of a skill's tree was shown inside `sdk`, so the drafter cut script execution to a later insert with an `authority` change. `skill.script` is on no surface until then.
  - **The budget notice** went to T94o.
- **Ruling 2** moved the `instructions` export with the scripts, so this ticket changes only `sdk`. It also set the resource read's three conditions.
- **Ruling 3** was the pre-review revision at T94k.1's close (3470521, PR #134), against ADR-320 and ADR-321.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | c728943 | REVISE (5 blocking, 6 advisory) | `a643f40e` |
| 2 | `review-2.md` | 3470521 | REVISE (2 blocking, 6 advisory), all exact text | `4aba281e` |

- **Round 2's blocking findings:**
  - the static prefix's ceilings map `input_tokens` as the envelope enforces it, never `total_tokens` in its place, so a `default@1` run admits as before;
  - an MCP server's summary is appended in a non-system role, since it is the server's untrusted text.
- **Round 2's advisory findings:**
  - an invocation is acted on once;
  - a resumed run's skill call answers `unknown_tool`;
  - the selection's form;
  - a rejected refresh leaves the last surface;
  - two notes on the moved script clause, one of them on T94k.1's own contract.
- **The coordinator applied round 2's 10 replacements word for word.** Each old string occurred exactly once. Reversing every replacement, at its recorded position, gave back the pre-round-2 files byte for byte.
- **The committed contract** is the reviewed text with round 2 applied. It has no placeholder to fill.
- **The coordinator's own note:** a dependency note on T95, as T94k's and T94k.1's inserts each gave one.
- **Round 2's validator dry run:** 0 violations and 63 warnings. They are the 62 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through its revision under ruling 3. Two of its sections are carried into later inserts' drafting:
  - § 13, the script insert's design: skill script execution, the mount, the mint exclusion and the `instructions` export, for a later insert with an `authority` change;
  - § 14, the budget notice, for T94o.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Oversized output.** The harness saved the drafter's and each reviewer's oversized output to the coordinator session's tool-results folder.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
