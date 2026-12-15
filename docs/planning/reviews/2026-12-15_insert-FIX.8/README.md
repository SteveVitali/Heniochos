# Insert FIX.8: fresh-context review record

Recorded 2026-12-15 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/101f_FIX.8__eval-test-environment.md`, a fix the coordinator routed from T100a's finding (worker ruling 1 for T100a, point 2). It is not one of T100's run-time inserts.
- **The defect:** the eval path builds each subject's in-loop `TestCommandConfig` with no `environment`, so the test command's allowlist is empty and sandbox-exec starts the protected test with an empty environment. A TypeScript protected test in T100a's ruled form (`/usr/bin/env node --experimental-strip-types …`) finds no `node` and exits 127, which reads as a scored failure.
- **The fix:**
  - `sdk`'s `EvalRequest.testEnvironment?: { readonly PATH: string }`. It is checked before any subject starts and refused `test_environment_invalid`, echoing no value. `configOf` carries it into each subject's `TestCommandConfig.environment`.
  - With the slot unset, the landed config and its empty allowlist stand.
  - The check refuses a PATH segment that is not absolute and normal, one under the layout root or under any host `fs.write` grant (compared under the case fold), and a credential-shaped value.
  - Node's own directory is read through the host's own `fs.read` permit, by the policy's landed path, with no source change.
  - The verifier is unchanged.
  - No check is weakened, and no production default fills the slot.

**Its place:** chain row 101f, after T100e and before HUMAN-H2, so before T101. It was inserted on T100e's close (253a00e6).

**Its ADR:** ADR-400.

**The versions:** `sdk` 0.18.0 → 0.19.0. `reference-agent`'s `@heniochos/sdk` peer moves to `^0.19.0` with no bump of its own.

**What its close does:** it appends the LEDGER's CLOSED line for the in-loop test environment finding, which was added at T100a's close. It also opens D-FIX.8-1 (kind D, REC.2) for the readings it leaves:
- the test command's reading of a command that never starts;
- the host-specific digests once a PATH is given;
- the read root's reach to every placement;
- the one-key slot;
- the lexical subject-writable check.

## How it came to be

1. **T100a's worker found the defect** at its first return (TICKET-BLOCKED).
2. **Worker ruling 1 for T100a** settled the case form (point 1) and routed the gap to this fix, before T101 (point 2).
3. **The draft** (`drafter-return-1.md`, DRAFT-READY) wrote the contract at 4e7eac6c, T100a's insert.
4. **Review round 1** (`review-1.md`) read it there: REVISE, with 6 blocking and 8 advisory findings and 42 replacements.
   - **F1:** the subject-writable check looked at the layout root only, but host `fs.write` grants also reach the box's write allows. The check is extended to them.
   - **F2:** the comparisons ignored the case fold that case-insensitive APFS applies.
   - **F3:** the probe record holds the profile's digest, not its paths.
   - **F4:** the read root appears in plain form in every run's `authority.grants.bound`, so evidence writes it as `<node bin>`.
   - **F5:** the notes for T102 and T104 were missing.
   - **F6:** M7 could not show the check's order on the run-count leg, since `ask` answers before `startRun`. Its legs were corrected.
5. **Ruling 1 for FIX.8** (`ruling-1.txt`) accepted the review in full. Under the operator's standing delegation it decided the two operator points:
   - the check covers the host's `fs.write` grants;
   - no realpath reader in round 1 (D-FIX.8-1's reading 5).

   It ruled the review's six other points as drafted, and placed the note for T100b (the ledger lines' § 5.6) at T100b's own insert.
6. **The insert,** on T100e's close, re-anchored there.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote it, and one read-only reviewer, in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 4e7eac6c | REVISE (6 blocking, 8 advisory) | `b6cf4f2b` (draft) |

**The drafter's validator run** (one tree-mode run on a fresh archive of 4e7eac6c) gave 0 violations and 142 warnings: the 140 accepted lines, the insert's one reqindex line (REQ-EVAL-527) and the `nextTicket` line.

**The size,** priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,050 (600 read at 1.75). A measured line count is never multiplied by the factor.
- **FIX.8:** about 263 raw after review 1, about 894 at 3.4 times and 763 at 2.9.
- **The checkpoint** falls after the source, the eval-support options and AC4 (the real case): about 135 raw, about 459 at 3.4 times, with a stop past about 539 measured.
- **The named cut** is AC2's config leg and the `createTestCommand` capture, about 14 raw.

## The coordinator's edits

- **Review 1's 42 replacements,** applied by the coordinator's script under ruling 1 for FIX.8, giving the contract, ledger lines and notes as inserted.
- **At the insert:**
  - the chain row and the `## Plan extensions` line;
  - the PHASE LOG line and `nextTicket` FIX.8;
  - a "Re-anchored at T100e's close" block in the contract, which confirms the code anchors and versions there, gives `reference-agent`'s 0.9.0 and its peer line, the evidence rule on host paths and ADR-400, and carries the host-resource cap;
  - notes on the contracts of T101, T102, T103, T104, T105, T121 and REC.2.

  No `DEFERRALS.md` row changes.

## The files

- `review-1.md` is the reviewer's report, byte-exact from its transcript.
- `ruling-1.txt` is the coordinator's ruling 1 for FIX.8, byte-exact. Worker ruling 1 for T100a is cited in the contract by path and SHA256.
- `drafter-return-1.md` is the drafter's return, byte-exact.
- `notes.md` is the drafter's reasoning, with review 1's alignments. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 4e7eac6c. Its validator copy and its scratch directory were deleted, as its return states.
- **The reviewer** read at 4e7eac6c.
- **Neither** ran a test, an install, a build or a network call.
