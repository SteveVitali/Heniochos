# Run-time insert T94m.1: fresh-context review record

Recorded 2026-12-03 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095m_T94m.1__custody-facts.md` is the custody facts on the composed build. It is the twentieth of T94's run-time inserts. Its chain row reads 95m and sits directly after T94m's 95m row. T94m.2 and T94m.3 follow it.

Its scope:
- **The custody kinds:** the five `keystore.*` kinds, stated in one additive `contracts` group in T94c's form, with their `kind-fields.json` entries and a `keystore` records module.
- **The custody recorder** over `keystore()` and every `scoped` port. It runs on its own serialized queue, so a fact is never recorded twice. Each fact commits before its call answers, and inside `destroy` before governance's `ledger.erasure.applied`, so a retry loses none. On a store in recovery hold it refuses every recorded operation until T94m.3's lane.

No production path the composition runs writes `keystore.restore.applied` until T94m.3 binds the restore ports. A host's own call of the `keystore()` field's restore, on a store not in hold, is recorded.

## How it came to be

- **The cut from T94m.** T94m's drafter re-priced T94m at 5643d99a at about 2,730, so ruling 2 for T94m cut the custody facts (D-T50-4) and D-T84-5's ports to this new insert, from T94m's notes § 11.4.
- **The first draft** was written at 5643d99a. Ruling 0 settled the held store's lane (form (b)), the T107 note, the size and the additive `contracts` change.
- **Round 1** reviewed that wider shape at a4cf3c4. Ruling 1 applied it: the recorder's own serialized queue (a security finding: a custody fact could be recorded twice under concurrent destroys), form (b) and the T107 note.
- **Ruling 2** was the pre-review revision at T94m's close (d69178a5), with the operator's answer on LV-08's two checks.
- **Ruling 3** cut deliverables 3 to 6 (the held store's lane, retention `authorize`, the restore ports and the test-only identity) to a new insert, T94m.3, before the final review. The landed overruns of T94l.1 (1.59 times) and T94m (1.78 times) put the whole past the budget. Their text is in the notes' § 13, "For T94m.3".
- **Ruling 4** applied round 2, the final round.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | a4cf3c4 (the wider shape) | REVISE (4 blocking, 5 advisory) | `2bd5d987` |
| 2 | `review-2.md` | d69178a5 | REVISE (2 blocking, 5 advisory), all exact text | `a8172fb5` |

- **Round 2's blocking findings:**
  - **Security, each fact once:** a destroy whose ratchet fails answers the refusal, not a receipt, and one ratchet completes every pending receipt. So `keystore.kek.rotated` is matched by its epochs alone, and no ratchet is recorded twice. The coordinator read the cited lines of `custody.ts` at d69178a5 before applying it.
  - **Records:** the T94n split's units are named by its second plan (ruling 2 for the split).
- **Round 2's advisory findings:**
  - a fact lost when custody applied an operation but its answer never arrived;
  - "no production path the composition runs", stated everywhere;
  - the re-pointing note on D-T84-5 covers `## Plan extensions` lines and PR bodies too;
  - two notes' citations completed.
- **The coordinator applied round 2's 19 replacements word for word.** Each old string occurred exactly once. Reversing every replacement, at its recorded position, gave back the pre-round-2 files byte for byte.
- **The committed contract** is the reviewed text with round 2 applied. It has no placeholder to fill.
- **Round 2's validator dry run:** 0 violations and 71 warnings. They are the 68 accepted lines, the insert's `reqindex` line for REQ-DX-110 (form A), and the two stubs' lines.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. The first read the wider shape, before the cut to T94m.3.
- `notes.md` is the drafter's reasoning through ruling 3, with its § 13, "For T94m.3", which holds deliverables 3 to 6 verbatim. Round 2 changed no line of it.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Git commands past the allowed forms:** the drafter ran read-only `diff --quiet`, `diff` patches, one `git grep` and one `cat-file`, listed in its notes § 11.10; round 1's reviewer ran three read-only commands past its forms. None wrote anything.
- **Round 2's reviewer** wrote two diff excerpts into its own scratch directory, deleted with it, and loaded the WebFetch tool's schema by mistake without calling it.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
