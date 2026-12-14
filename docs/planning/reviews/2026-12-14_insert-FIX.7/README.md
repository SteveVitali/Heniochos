# Insert FIX.7: fresh-context review record

Recorded 2026-12-14 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/100e_FIX.7__scripted-response-slot.md`, a fix the coordinator routed from T100's seam check (ruling 2 for T100, point 2, as ruling 1 for FIX.7 amends it). It is not one of T100's run-time inserts.
- **The defect:** SD-188's scripted responses compose on the composed run only as a transport-level answer over `LiveCoreDeps.fetch`, which no run record names. The gate condition G0-01t is among them. Even the part-level `scripted_response` warning reaches no record: the kernel buffers stream events, and the sdk recorder reads the start's warnings only for `strict`.
- **The fix:**
  - `sdk`'s `ModelRouteRequest.wrapper`, a test-only composed slot carried by `ComposedRunSeams.model` to every start, resume, sweep, retry and eval subject, with `createModelClient` as its default;
  - `model`'s opt-in `scriptModelClient(…, { adapter: "scripted" })`, under which each scripted call's `model.call.requested.adapter` names the script, per call and attempt, in the run's own record.

  No check, record kind, schema or `contracts` type changes, and no production path binds either.
- **The tests:**
  - the slot used, compared with the transport form;
  - unused and default;
  - resume and sweep;
  - retry;
  - the eval subject;
  - a static scan that no production tree names the slot or the script;
  - the model option;
  - six mutants.

**Its place:** chain row 100e, after FIX.6 and before T100, inserted on FIX.6's close (8eda3519, PR #194).

**Its ADR:** ADR-392. T100's split rows keep ADR-393 to ADR-399.

**The versions:**
- `model` 0.8.0 → 0.9.0, with `WIRE_VERSION` following;
- `sdk` 0.17.6 → 0.18.0;
- the peer ranges move: `sdk`'s and `model-aisdk`'s on `model` to `^0.9.0`, and `reference-agent`'s on `sdk` to `^0.18.0`.

**What its close does:**
- appends the LEDGER's CLOSED line for SD-188's half of the injection-seam finding;
- opens D-FIX.7-1 (kind D, REC.2) for every `seam-finding`, and offers the additive `contracts` option there, which is the operator's:
  - INJ-05a;
  - INJ-02g, INJ-10f and INJ-10u;
  - INJ-01u, INJ-10g and INJ-10t;
  - INJ-02p, INJ-10s and INJ-01a;
  - INJ-06b and INJ-09e, at GATE-LIVE-1.

## How it came to be

1. **T100's split** checked each GATE-LIVE-0 condition's injection seam on the composed run, and found SD-188's and SD-190's composed seams missing (F2, F3) and three more slots absent (F1, F4, F5).
2. **Ruling 2 for T100** (point 2) routed the seams to this fix.
3. **The first draft** returned blocked: the premise that the part-level script's warning is recorded does not hold, and every relevant schema is closed.
4. **Ruling 1 for FIX.7** (`ruling-1.txt`) settled it:
   - option D, the recorded adapter identity, with no `contracts` change;
   - the hold, re-issue and timing wrappers named in the leg data;
   - SD-190 not built in round 1, because it would supersede ADR-211;
   - F1, F4 and F5 out;
   - one kind-D row for REC.2.
5. **The re-draft** wrote the contract, at 8eda3519.
6. **Review round 1** read it at 8eda3519: REVISE, 4 blocking and 5 advisory findings, with 28 replacements.
   - **The blocking findings:**
     - AC1's comparison could not pass (the usage digests chain to each record's hash);
     - the alternative export was sized wrongly (any `model` bump moves `WIRE_VERSION`);
     - five scripted conditions were missing;
     - the static scan missed a namespace-import path.
   - **Ruling 2 for FIX.7** (`ruling-2.txt`) accepted it in full.
7. **The insert,** on FIX.6's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote it, and one read-only reviewer, in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 8eda3519 | REVISE (4 blocking, 5 advisory) | `b055e59f` (draft) |

**The review's validator run** (full placement) gave 0 violations: the 139 accepted warnings and the insert's one reqindex line (REQ-ARCH-1301, indexed `deferred(spec)`). The filled PHASE LOG line is 1,684 bytes.

**The size,** priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,050 (600 read at 1.75). A measured line count is never multiplied by the factor.
- **FIX.7:** about 273 raw, about 928 at 3.4 times, and 526 to 674 at the measured rates by file class.
- **The checkpoint** falls after the source, the helpers and AC1, with a stop past about 407 measured lines. Past about 900 in all, the named cut (AC5, the eval subject) moves to T100.

## The coordinator's edits

- **Review 1's 28 replacements,** then the coordinator's own, by `BUILD/inserts/FIX.7-apply-review-1.py` (ruling 2 for FIX.7):
  - the ruling cited;
  - `model`'s new type named `ScriptModelOptions`;
  - a README hint.
- **At the insert:**
  - the chain row and the `## Plan extensions` line;
  - the PHASE LOG line and `nextTicket` FIX.7;
  - the LEDGER's OPEN FINDINGS line on the injection seams;
  - notes on the contracts of T100, T101, T102, T104, T121, REC.2, T103 and T105.

  No `DEFERRALS.md` row changes.

## The files

- `review-1.md` is the reviewer's report, byte-exact from its transcript.
- `ruling-1.txt` and `ruling-2.txt` are the coordinator's rulings 1 and 2 for FIX.7, byte-exact. Ruling 2 for T100 is cited in the contract by path and SHA256.
- `drafter-return-1.md` (the block) and `drafter-return-2.md` are the drafter's returns, byte-exact.
- `notes.md` is the drafter's reasoning, with review 1's alignments. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 8eda3519 only, with `git show`, `ls-tree`, a path-limited `grep` and `archive`, plus two read-only `git cat-file` calls outside its START's forms. It wrote only its three files in its output directory, plus its own scratch directory, which it deleted.
- **The reviewer** read at 8eda3519 only, in the same read-only forms, plus one read-only `git cat-file -e`, which it disclosed. It wrote only in its own scratch directory, which it deleted.
- **Neither** ran a test, an install, a build or a network call.
