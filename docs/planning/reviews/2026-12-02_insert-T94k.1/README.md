# Run-time insert T94k.1: fresh-context review record

Recorded 2026-12-02 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095k_T94k.1__trust-and-mcp.md` is the composed run's trust and MCP, with the kernel's late admission. It is the fourteenth of T94's run-time inserts. Its chain row reads 95k and sits directly after T94k's 95k row. T94k.2 and T94k.3 follow it.

Its scope:
- **The late admission:** one optional `KernelAdmission` member, awaited once per fresh run after `openTurn`, whose refusal ends the run `refused/<cause>`.
- **Trust on the composed run:** the admission journal under producer `trust`, the reader, the resolver, the install check and the store check.
- **MCP on the composed run:**
  - each stdio server in its own admitted placement, started as one decided effect;
  - the broker's `mint` at the start and `revoke` before the run's terminal;
  - the servers' tools on the surface before the first request;
  - each call through the connection;
  - a required server's failure refusing the run, and a resume naming a required server refused until the reconnection lands.
- **Host safety, the seam, and the records.**

## How it came to be

- **The split.** T94k was first drafted at 7e1c450 as skills, MCP and trust. Round 1 reviewed it then.
- **Ruling 2 for T94k** gave T94k the instruction set and the census, and made this draft T94k.1.
- **Ruling 4 for T94k.1:** re-sized at dc38632, the draft was over the read budget. So skills and the static prefix moved on to a new insert, T94k.2, and cut 1's `inspect` views, strict warning and byte scan stayed T94n's. The moved designs went to this record's `notes.md`, not the contract, in T94j.1's form.
- **Ruling 5 for T94k.1** applied round 2:
  - an `mcp-stdio` placement compiles no egress, so no `secret.use` grant binds over it;
  - `revoke` comes before the terminal;
  - the resumed run's MCP reconnection moved to T94n;
  - the plan's trust binding moved to T94o.

  Re-priced on round 2's evidence, the drafter then moved MCP list changes to T94k.2 (cut 6).
- **Ruling 6 for T94k.1** was the pre-review revision at T94k's close (15ba663, PR #133). It re-cited the draft against ADR-319, and dropped the notes that only repeated T94k's insert routing.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Three read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 7e1c450 | REVISE (3 blocking, 6 advisory), as T94k | `a8de77e2` |
| 2 | `review-2.md` | dc38632 | REVISE (3 blocking, 6 advisory) | `885b917c` |
| 3 | `review-3.md` | 15ba663 | REVISE (3 blocking, 8 advisory), all exact text | `a700a6b8` |

- **Round 3's blocking findings:**
  - a broken stream's refused restart answers `remote_protocol_error`, not `provider_unavailable`;
  - one cite still read dc38632's `host.ts`;
  - the PHASE LOG line named a D-T67-3 note that the revision had dropped.
- **Round 3's advisory findings:**
  - the size's source factor;
  - the letter map in the drafters' notes;
  - AC11's receiving inserts;
  - `revoke`'s point in `sdk`: it exists, with its two traps marked;
  - a minted placement with no connection;
  - the move list;
  - notes § 13's AC2 clause;
  - D-T94-1's receivers.
- **The coordinator applied round 3's 18 replacements word for word.** Each old string occurred exactly once. Reversing every replacement, at its recorded position, gave back the pre-round-3 files byte for byte. Two of them, N:R16 and N:R17, are in `notes.md` § 13, the plan trust binding's design for T94o.
- **The committed contract** is the reviewed text with round 3 applied. It has no placeholder to fill.
- **Round 3's validator dry run:** 0 violations and 62 warnings. They are the 61 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md`, `review-2.md` and `review-3.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through its revision under ruling 6, with round 3's two notes replacements. Its sections are carried into later inserts' drafting:
  - § 11, "For T94k.2: skills and the static prefix", with cut 6 at § 11.8;
  - § 12, "For T94n: cut 1", with cut 4;
  - § 13, "For T94o: the plan's trust binding".

## Disclosures

- **Temp files.** The drafter and every reviewer put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Oversized output.** The harness saved the drafter's and each reviewer's oversized output to the coordinator session's tool-results folder.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
