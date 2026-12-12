# Insert FIX.5: fresh-context review record

Recorded 2026-12-12 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/100a_FIX.5__minted-route-environment.md`. It gives a sandboxed command in a composed run its broker route by environment.
- **What it is:** a fix the coordinator routed under the operator's delegation, not one of T99's run-time inserts.
  - The LEDGER's OPEN FINDING of 2026-12-11 recorded that no composed path gives a sandboxed command its broker route.
  - `mint` answered `env` `{}`, the spawn environment is the allowlist and `credentials.env` only, and `exportCredential` has no composed caller. So T97a, T97b and T97c.1 handed the route over at each real case's wrap, test-only (ADR-380).
  - A read-only diagnosis placed the gap in landed `egress` code. The coordinator's ruling 1 on the finding routed it as option A, in `egress` only.
- **The fix:**
  - **What `mint` builds:** an environment for a placement whose loaded policy permits or asks, holding run capabilities only:
    - `HTTPS_PROXY` with the route token at the broker's loopback listener;
    - each permitted or asked route's base URL, as `HENIOCHOS_ROUTE_<N>_BASE_URL`;
    - each bound route's placeholder, as `HENIOCHOS_ROUTE_<N>_KEY`.
  - **A name clash** is refused `config_invalid` before anything is recorded or pushed.
  - **A placement denied the network** gets `{}`.
  - **The landed real cases** move to the product path, and the test-side hand-over is retired.
- **Unchanged:** no check is relaxed and no fallback is added. The fingerprint and pattern checks, `env_name_conflict`, the broker's gates and the token's revocation stay as they are.
- **Its place:** chain row 100a, directly after T99 and before T100 (ruling 2 on the finding). It is inserted on T99's close (c738b996, PR #190) and must land before T100, whose AC6 dry runs then use the product path, and before T101.
- **Its ADR:** ADR-388.
- **Its close appends two LEDGER lines:**
  - the 2026-12-11 finding's CLOSED line;
  - a line on FIX.4's 2026-12-12 watched finding (T97b's death case), which FIX.5 converts. That finding stays OPEN until a recurrence's printed curl lines name its reading.

**Versions:** `egress` 0.6.1 → 0.6.2, a patch. `sdk`'s peer range `^0.6.0` holds it. No other package and no lockfile line moves.

## How it came to be

1. **The read-only diagnosis** (`BUILD/returns/broker-route-diag-1.md`, a gitignored work file, read at ff77e98a) placed the gap in `mint`. **Ruling 1 on the finding** chose option A, in `egress` only, with no `contracts` change.
2. **The draft,** by a fresh drafter at ff77e98a (FIX.4's insert on T98a's close). An addition to its START asked that failing curl legs print their lines, masked, and that it analyse port reuse in T97b's death case. FIX.4's final gate run 1 had stopped on that case.
3. **Review round 1** read the draft at ff77e98a: REVISE, 7 blocking findings and 5 advisory, with 31 replacements.
   - **The blocking findings:**
     - AC4's before-leg target;
     - M10's re-place leg;
     - AC6's POST taking `retried`;
     - the census's nested calls and MCP servers;
     - testkit's `openJobChildren`;
     - the pattern check's odds, about 1 in 750,000;
     - REQ-SEC-424's owner, T59.
   - **Ruling 1 for FIX.5** accepted the review in full and settled the drafter's six review points as drafted.
4. **Ruling 2 on the finding** moved FIX.5 after T99, to row 100a, with ADR-388, so that FIX.4 and T99 landed first.
5. **T99 landed** (PR #190). The drafter re-anchored the contract at its close (c738b996). It made 45 changes: 2 anchor, 15 name, 27 record and 1 substantive.
   - **The substantive change:** deliverable 6 and AC11 gain the close's line on FIX.4's watched finding.
   - **Why no second round ran:** the coordinator's revision START asked for that line, and it is a LEDGER record at the close. No AC case, mutant, path or code changes.
6. **The insert,** on T99's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote and re-anchored it, and one read-only reviewer, in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | ff77e98a | REVISE (7 blocking, 5 advisory) | `863d667f` |

**The re-anchor's validator run** gave 0 violations, the 132 accepted warnings and FIX.5's two reqindex lines (REQ-SEC-400 and REQ-SEC-428, which the index assigns to T60). The filled PHASE LOG line is 1,816 bytes.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,050. A measured line count is never multiplied by the factor.
- **FIX.5:** about 328 raw (40 source, 133 fixture cases, 155 real cases written or removed): about 1,045 at 3.4 times, 896 at 2.9, and about 737 at the measured rates by file class (FIX.4's 1.5 for source, 2.5 for cases).
- **The checkpoint** falls after the source and fixture cases (173 raw, about 588 at 3.4), with a stop past about 591 measured lines. The named cut there is AC6's credential-less legs, about 26 raw.

## The coordinator's edits

- **Review 1's 31 replacements,** applied in full before the re-anchor (ruling 1 for FIX.5).
- **The re-anchor's place:** the file name, row 100a, ADR-388, the Plan extensions line naming T100, and the close's line on FIX.4's watched finding (the revision START).
- **At the insert:** no `DEFERRALS.md` row changes. FIX.5's rows and notes come at its close. Its one note on a row that already holds the insert's date, D-T97c.1-1, takes the full stamp.

## The files

- `review-1.md` is the reviewer's report, byte-exact from its transcript.
- `ruling-1.txt` is the coordinator's ruling 1 for FIX.5, byte-exact. The rulings on the finding are cited by path and SHA256 in the contract and the Plan extensions line.
- `notes.md` is the drafter's reasoning. § 11 lists the re-anchor's changes. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at ff77e98a and c738b996 with `git show`, `ls-tree`, a path-limited `grep`, `archive` and the allowed `diff` forms. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **The review** and **the diagnosis** read in the same read-only forms, at ff77e98a. Each wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
