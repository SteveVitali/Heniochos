# Run-time insert T94d: fresh-context review record

Recorded 2026-11-30 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095d_T94d__tools-plane-and-model-ports.md` is the fourth of the run-time inserts that split T94 (`sdk`, `LiveCoreComposition` and the sidecar entry). Its scope:
- the composed run's tools plane, its final-output check, the built-ins, and the stop signal on the effect gate's `dispatch`;
- the model client's per-run `content` and `identify` ports, the call recorder, and a narrow `kernel` request-body capture member;
- the composed cells on the real backend.

T94c's two plan-check cuts are firm here:
- the real-`sandbox-exec` case, with the imported-secret refusal;
- the decision point, with D-T55-6's three composition bindings and D-T87a-6's real-authority clause.

## The split and the decisions

- **Ruling 0 for T94c** cut T94c's drafted scope in three, and gave this insert the tools plane.
- **T94d's rulings:**
  - **Ruling 0:**
    - D-T69-5's spill revision was this insert's, additive first;
    - a narrow `kernel` request-body member;
    - D-T89a-4 moved on (it is now T94j's);
    - D-T65-5's stop-signal clause moved in;
    - `identify` is taken whole.
  - **Ruling 1** applied review round 1.
  - **Ruling 2** was the revision before round 2. It moved the reading point to T94c's close, made T94c's two cuts firm, took this insert's spill cut, and carried the collisions later reviews found. Three later amendments, sent by message, changed only routing:
    - the spill revision goes to T94e (ruling 2 for T94g);
    - T94l is new (ruling 0 for T94h);
    - T94m is new, with the closes and the docs page (ruling 0 for T94i).
  - **Ruling 3** accepted two additive seams (`startComposedRun`'s `output` and `registry`, and the run's mode on its request), and sent the remaining plan-check cut to T94m.
- **The later inserts now:**
  - T94e: spend and secrets, with the spill revision;
  - T94f: resume and takeover;
  - T94g: context and instructions;
  - T94h: the engine;
  - T94i: eval, S0 and the census;
  - T94j: the broker's gates and the approval flows;
  - T94k: skills, MCP and trust;
  - T94l: content release and governance;
  - T94m: the docs page and the lease gate. It is the split's last insert, and it closes D-T94-1 and REQ-DX-110.

The drafter, round 1 and the first revision read at e8b5a63. The second revision and round 2 read at 1eb1297, T94c's close (PR #123). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 8 advisory, 3 collisions with T94c's draft) | `17d3ecb3` |
| 2 | `review-2.md` | REVISE (3 blocking, 3 advisory), all exact text | `321c5fd9` |

- **Round 2's blocking findings:**
  - ruling 3 was not yet in the text;
  - the plan-check cut still named T94e;
  - the decision point's cut missed two of D-T55-6's bindings. `env.decide` and the effect gate's `decide` must defer to the point until `RunAuthority` exists, and the gate must not decide a tool call a second time.
- **The coordinator applied round 2's 17 replacements word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **Round 2's size finding asked for no change.** About 1,710, at the read budget, with the real cells' cut to T94m ready for the plan check.
- **The committed contract** is `c0486b03`.
- **Round 2's validator dry run** gave 0 violations and 52 warnings: the 51 accepted lines, plus the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 2 and its amendments. Round 2's changes are this record's, not the notes'.

## Disclosures

- **The drafter was stuck once.** A background validator run it started never ran, and it waited about an hour. The coordinator stopped that wait and resumed the same agent by message, with the three amendments consolidated. Its saved work was intact.
- **Usage-limit stops.** API usage limits stopped the drafter twice. It resumed by message each time, with its work intact.
- **A validator race.** Two validator runs in parallel gave a spurious `DEFERRALS.md` violation. Run alone, the same edit gave none. Later runs were one at a time.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch. Both reviewers used only Bash and Read.
