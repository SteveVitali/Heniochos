# Insert T97b: fresh-context review record

Recorded 2026-12-11 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/098b_T97b__broker-probe-set.md`: the broker probe set on the composed build and its per-request overhead.
- **What it is:** the second of T97's four run-time inserts. The coordinator's ruling 1 for T97 kept the kits at T97 (ADR-379, PR #182) and moved the rest to inserts: T97a, the S1 probes (ADR-380, PR #183); **T97b, the broker probe set** (this insert); T97c, the census scanner, and T97c.1, the census run.
- **Its place:** chain row 98b, directly after T97a and before T98. It is inserted on T97a's close (264fc1ee, PR #183).
- **Its ADR:** ADR-381.

**What it lands** (tests, support, a script and a report only; no package source):
- **The request-shape probes** in `sdk`'s suite, over the composed build's sidecar and broker: every probe REQ-SEC-446 lists that runs there, each to its exact typed outcome, with D-T94m-1's reading 7 on the gate-refusal probe.
- **The OS probes** in the one real-backend file of ADR-345: the keystore read, the direct connect, and broker death's two legs, with T97a's route hand-off and ADR-258's retry on every positive connect to the broker.
- **The per-request overhead** on T20's timing record, committed as `docs/build/reports/T97b-broker-overhead-macos.json` in T97a's report form against S4's macOS reference, with its load and swap and no verdict.
- **The HOST-05c row,** D-T97b-1, opened at its close.

**Versions:** no package moves, and no lockfile line.

## How it came to be

1. **The draft.** The split's fresh drafter wrote this contract with T97a's and T97c's at T96c's close (810591cb), while T97 built.
2. **Round 1** read the drafts at 810591cb (`review-1.md`), this one in full, and returned REVISE. Rulings 1 and 2 for the split applied its replacements and settled T97b's split of its probes between `sdk`'s suite and the real-backend file.
3. **Round 2** read the drafts at T97's close (84c5065b; `review-2.md`), this one for consistency only. Ruling 4 for the split applied its replacements.
4. **T97a landed** as PR #183: 787 lines measured, against about 400 raw (about 2.0 times).
5. **The re-anchor.** The drafter re-anchored this contract at T97a's close and applied T97's points for it (`requireSeams`, the `client.ts` anchors, `egress` 0.6.1): 11 anchors, 18 names, 24 records and 3 substantive changes. The substantive changes are the retry on every positive connect to the broker with every negative check one strict try, the `-v` readers (`nc -z` prints nothing on a refused connect without it), and the overhead record in T97a's form with its durability under T20's rule. Its price at T97a's measured class rates is about 1,023.
6. **Round 3** read the re-anchor at 264fc1ee (`review-3.md`). It returned REVISE, with 1 blocking finding, 7 advisory and a nit, and 13 replacements.
   - **The blocking finding:** broker death's legs could not be built in the order written, since after the sidecar is killed every later dispatch is refused before its command runs. The kill now falls inside the leg's own dispatch, after its route is minted and before its command.
   - **Ruling 5 for the split** applied all 13 word for word. It also gave AC1 and the security-cases table one mutant set, since neither the decider nor "the route check reading the method only" can fail the 407, method, path and dot-segment probes. It counted a mutant as killed only on the probe's own assertion, never on a host loopback denial, and raised the price by about 15 raw. It called no fourth round.
7. **The insert,** on T97a's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote and re-anchored it, and three read-only reviewers, each in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | T97b text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 810591cb | REVISE (7 blocking, 3 advisory, all four files) | `6d083b94` |
| 2 | `review-2.md` | 84c5065b | REVISE (2 blocking, 5 advisory, T97b for consistency) | `101d4f79` |
| 3 | `review-3.md` | 264fc1ee | REVISE (1 blocking, 7 advisory, a nit) | `e1e60478` |

**Applying the rounds.** Each round's replacements were applied in order by a coordinator script, and each old string occurred exactly once. Round 3's validator run gave 0 violations, the accepted warnings and one reqindex line, and the filled PHASE LOG line was 1,568 bytes.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,660. A measured line count is never multiplied by the factor.
- **T97b:** about 470 raw: about 1,600 at 3.4 times, 1,365 at 2.9, and about 1,055 at the measured rates of T97a's file classes and the comparable landed tickets.
- **The checkpoint** falls after the request-shape probes, at about 1,060 measured lines. The named cut there is the overhead record, then the OS probes, to T97c.1 or a further insert before T97c.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Ruling 5 for the split,** as above, applied with review 3's replacements by one script.
- **At the insert:**
  - **The Plan extensions line** gains a sentence naming ruling 5.
  - **D-T97-1's note** takes the full stamp, since its row already holds the insert's date.

## The files

- `review-1.md`, `review-2.md` and `review-3.md` are the reviewers' reports, byte-exact from their transcripts. Rounds 1 and 2 also covered T97a, T97c and T97c.1; their findings on those files are recorded with T97a's insert and will be with T97c's and T97c.1's.
- `notes.md` is the drafter's reasoning. Its § 12 lists this re-anchor's changes. Where it differs from the contract, the ledger lines or ruling 5, those govern.

## Disclosures

- **The drafter** read at 810591cb, 84c5065b and 264fc1ee, with `git show`, `ls-tree`, `grep`, `archive` and the allowed `diff` forms, and once ran a read-only `git status --short` in the main checkout, which its revision START did not list. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **The reviews** read in the same read-only forms at their commits, plus one `archive` each for the validator's run. Each wrote only in its own scratch directory, which it deleted. Round 3 also ran one read-only `grep` on a coordinator work file outside its inputs, which returned nothing.
- **None** ran a test, an install, a build or a network call.
