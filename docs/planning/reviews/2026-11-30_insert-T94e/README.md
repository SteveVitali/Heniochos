# Run-time insert T94e: fresh-context review record

Recorded 2026-11-30 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095e_T94e__spend-and-secret-bindings.md` is the fifth of the run-time inserts that split T94 (`sdk`, `LiveCoreComposition` and the sidecar entry). Its scope is everything the composed run binds before its first model call:
- the guard's journal and funding, the admission bound and the tariff, and the validator's budget admission;
- each run's secret broker with its admission-time deps, the model placement's `load` and `mint`, and the bindings' records;
- D-T69-5's spill revision (`effects.effect.settled` revision 2), which replaces T94d's `spill_unrecorded` refusal;
- the durable home of a permitted call's preview (`effects.effect.intended` revision 2, through new exports);
- the model route and its credential handle, built inside the run once the model `mint` commits.

## The split and the decisions

- **Ruling 0:**
  - The broker's run-time gates left this insert for a new insert, T94j (the lease gate, the decider, `mint` and `revoke`, the reflection revocation).
  - D-T36-6's joint commit is read as met by the conditioned accounting sink and the conserved cursor. The row is not flipped on that reading; REC.2 takes it.
  - The tariff is a typed input, and a run with none is refused `tariff_bound_missing`. A price-to-tariff mapping is owed to REC.2.
  - `operatorDirect` is read from `AuthorityConfig.operator.direct`, bound at admission.
- **Ruling 1** applied review round 1:
  - D-T70-8's decider-path clause and D-T82-4's `PlacementCredentials` clause route past T94j's order;
  - the model placement's `mint` at admission is this insert's;
  - the admission order inside the composition's `createRun`;
  - a composed run's bound record is never vacuous.
- **Ruling 2** was the revision before round 2. It:
  - moved the reading point to T94d's close;
  - made the spill revision and the preview's durable home firm here;
  - required this insert's `createRun` wrap to compose with T94d's `identify` wrap;
  - carried the letter map, in which T94n is the split's last insert and the shared overflow.
- **Ruling 3** came after that revision, at about 1,940 raw:
  - It took both plan-check cuts now, to T94n: the composed REQ-SEC-521 check, and REQ-SEC-440's credential handle with its operator-named `direct` run. Each is kept as text marked "Moved to T94n".
  - It ruled the lazy form of the model route: one handle object passed as `KernelDeps.credentials`, with the route built inside `createRun` after the model `mint` commits. No `kernel` change is needed.
  - The coordinator approved removing `ComposedRunSeams.model.credentials`, an `sdk` pre-1.0 major (0.3.0 to 0.4.0).
- **The later inserts now:**
  - T94f: resume and takeover;
  - T94g: context and instructions;
  - T94h: the engine;
  - T94i: eval, S0 and the census;
  - T94j: the broker's decider, `mint` and `revoke`, the reflection revocation, the approval flows and the egress ask;
  - T94k: skills, MCP and trust;
  - T94l: content release and governance;
  - T94m: the lease gate and the custody facts;
  - T94n: the docs page, T94d's real cells, the read side and the closes. It is the split's last insert and the shared overflow, and it holds this insert's two cuts.

The drafter, round 1 and the first revision read at e8b5a63. The later revisions and round 2 read at ea57d21, T94d's close (PR #124). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 6 advisory, one point for the coordinator) | `6bf8b9e0` |
| 2 | `review-2.md` | REVISE (2 blocking, 7 advisory), all exact text | `9127f3c5` |

- **Round 2's blocking findings:**
  - **The grants.** `RunAuthority`, whose view `compileBindings` reads, exists only once the kernel settles authority's header promise after `createRun` returns. So the broker's admission inside `createRun` would have waited on itself. The contract now has `createRun` reach the grants itself, with the form named in the ADR, and the `kernel` stop rule if no form avoids a `kernel` change.
  - **The settle adapter.** The effects adapter's `settle` dropped the dispatch's spill facts. It is now in the contract's seam list.
- **Round 2's advisory findings** covered:
  - the lazy handle on resume (T94f builds the route at its writer hand-over);
  - the settled revision's content slots;
  - the `sdk` major's full sizing;
  - the third cut, now deliverable 10 whole plus the validator's budget;
  - six moved citations;
  - the note on T94c's committed contract for the moved items;
  - the size.
- **The coordinator applied round 2's 19 replacements word for word.** Each old string occurred exactly once, and reversing every replacement gave back the pre-round-2 files byte for byte.
- **Round 2's size finding asked for no text change.** The centre is about 1,840 raw plus about 50. Given T94c's and T94d's overruns, the reviewer expects 2,700 to 3,400 landed, with the third cut (about 85, to T94n) ruled at the plan check.
- **The committed contract** is `9a844448`.
- **Round 2's validator dry run** gave 0 violations and 54 warnings:
  - the 52 accepted lines;
  - the insert's reqindex line for REQ-DX-110 (form A);
  - one BM-CLOCK-01 from the reviewer's own future placeholder stamp in its scratch copy.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 3. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Usage-limit stops.** The 5-hour limit stopped the drafter twice and the weekly limit once. It resumed by message each time, with its saved work intact. A validator run the weekly limit cut was redone in the foreground.
- **A placeholder hash.** The coordinator's first message for ruling 3 carried a placeholder instead of the ruling's SHA256. The drafter hashed the file but acted on it only after the corrected value arrived.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch. Both reviewers used only Bash and Read.
