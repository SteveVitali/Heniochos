# Run-time insert T94m.3: fresh-context review record

Recorded 2026-12-03 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095m_T94m.3__retention-ports-and-held-store.md` is the held store's lane, retention `authorize` at C0, the restore ports and the test-only identity on the composed build. It is the twenty-second of T94's run-time inserts. Its chain row reads 95m and sits directly after T94m.2's 95m row. The T94n split's units follow it.

Its scope:
- **The held store's lane** (form (b), by ruling 0 for T94m.1, point 1). One narrow `ledger` change admits a restore's `keystore.restore.applied`, and only it, on the held store's own control stream. The release read after a lane commit is narrowed to the hold's own records, and a lane commit carries no `erase` and no blob. T94m.1's recorder refusal is narrowed for a restore only (ADR-329 decision 6).
- **Retention `authorize` at C0** (D-T84-5). It is bound over the engine's guarded identity. Production refuses every policy change, the recovery hold and its release before any record, since `PRINCIPAL_METHODS` registers no `data` namespace at C0. T94l's refusals are not flipped.
- **The restore ports** (D-T84-5). They are bound for a restored store given one optional `LiveCoreDeps` input. The restore's fact commits before the hold, through T94m.1's recorder.
- **The test-only identity.** T94l's `erasingIdentity` is extended to `data.policy`, in test support only, with a source-scan check that no `src/` or `child/` module imports `test/`.

LV-08's two checks that need a principal session for `data.policy` (the restore into a fresh installation, and the authorized finite override) are later-phase (C1) items by the operator's answer of 2026-12-02 (addendum 21, item 32). They are held on the new row D-T94m.3-1, opened at this insert.

## How it came to be

- **The cut from T94m.1.** Ruling 3 for T94m.1 cut these items from T94m.1 before its review, on the recalibrated prices; T94m.1's committed notes § 13 are the design base.
- **The first draft** was written at e2a9fc1e: about 843 lines at the old prices, about 1,433 at 1.7 times. Its conditional cut is the restore ports, to a new insert after T94m.3.
- **Round 1** reviewed it at e2a9fc1e. Ruling 1 applied it:
  - **Finding 1 (blocking, security).** After a lane commit, the release read took any record whose change is `recovery_release`, whatever its kind or stream. So once the lane admits a restore fact, one whose body carries that change would release the hold in memory. The read is narrowed to the records `releasedOnDisk` reads, and a lane commit refuses an `erase` or a blob, inside form (b)'s one `ledger` change.
  - **Finding 2 (blocking).** The records name exactly the operator's two checks.
  - **The T107 note** gains one sentence: AC3's two erase injections meet the same C0 refusal, and the coordinator carries them to the operator before GATE-G1.
- **Ruling 2** was the pre-review revision at T94m.2's close (3de371ee):
  - all 25 [T94m.1] and 5 [T94m.2] marks were replaced by landed names and lines, and every cite in a file T94m.1 or T94m.2 changed was re-cited;
  - the operator-decisions file was re-pinned;
  - the size was re-priced at about 873 old and 1,484 at 1.7 times, under the read budget, so no cut was taken;
  - one correction came from the landed code: T94m.1's held-store case restores over a stand-in, so its restore assertions change once the narrowing lets the restore through.
- **Ruling 3** applied round 2, the final round.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | e2a9fc1e | REVISE (2 blocking, 7 advisory) | `628d623b` |
| 2 | `review-2.md` | 3de371ee | REVISE (8 advisory), all exact text | `75b2c3fe` |

- **Round 2's findings** were all advisory:
  - two security points on the `ledger` case: its refusals now include the store's own system stream, a recovery stream and a migration commit, sent to the store's own `commit`. The release-read mutant is today's read, since a read that drops only the kind check or only the stream check is equivalent;
  - two stop-rule points: the input member's optional type export joins `reexports.test.ts`'s `ASSEMBLY` set, and the test support the restored-store world needs (the restored store's scope through `composed`, and T94m.1's held-store case's title and header) is listed in the seam;
  - three records points: note 5.2's refusal codes per flow, D-T50-4's "ends here" qualified for C0, and `sdk`'s version under the conditional cut;
  - one citation.

  The coordinator read the cited lines at 3de371ee before applying them.
- **The coordinator applied round 2's ten replacements word for word,** and one of its own: the Plan extensions line names the next planned insert (T94n), as the committed lines for T94m.1 and T94m.2 do. Each old string occurred exactly once. Reversing all eleven, last first, gave back the pre-round-2 files byte for byte.
- **The committed contract** is the reviewed text with round 2 applied. It has no placeholder to fill: its `<rule>`, `<reason>` and `<scratch>` are command forms.
- **Round 2's validator dry run:** 0 violations and 71 warnings. They are the 70 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 2; its § 11 is the pre-review revision. Round 2 changed no line of it.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Git commands past the allowed forms,** all read-only:
  - the drafter's first run: one `git rev-parse`;
  - its pre-review revision: two diffs that each named two paths, one `git diff --name-only -- docs`, and one read of its own transcript to recover its dry-run script (notes § 11.8);
  - round 2's reviewer: one `diff --stat` with a width flag.
- **Uncited rulings.** The drafter's first return cited three rulings and the first split plan from committed records without opening them, as its START did not pin them.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
