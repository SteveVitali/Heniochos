# T75a insert: the drafter's choices and their evidence

Drafted 2026-11-20T17:31:01Z by the fresh-context drafter (`claude-code/claude-opus-5-5/xhigh`). The repository was read only at 119bab7, through `git -C /Users/stevenvitali/Heniochos-heniochos-spec1 show/ls-tree/grep 119bab7`. The work files the START names were read in the main checkout: the plan check and ruling 1 (both SHA256s matched the START), and the chain notes. Nothing was built, run or tested.

## 1. Placement and grammar

- **The file name.** `076a_T75a__state-manifest-fold-and-state-pres-1.md` matches the validator's `FNAME_RE` (`check-build-memory.sh:379–380`). Its sequence key is `076a`, its id `T75a` and its number `076` (:447–449).
- **Its dependencies.** `Depends on: T75` points backward: `076` is not greater than `076` (:518–521). T76's amendment adds T75a as a dependency in prose only; its header line is unchanged, and `077` is greater than `076`.
- **The chain row** goes under `### Round 1`, as V13 requires, between rows 76 and 77 (manifest :151–152).

## 2. The seam and the stop rule

These come from ruling 1, "THE SEAM BETWEEN THEM", items 1 to 3, and the START's seam paragraph. They are written into deliverable 2 and AC2.

T75's worker is building now, and its run ledger is uncommitted in the worktree, which the START forbids reading. So the port's name, its input (a lineage, a `TranscriptView`, or both) and its result are unknown here. The contract therefore names them by role and has the worker re-confirm them from T75's SD-144 ADR and `docs/build/pr/T75.md`.

The stop rule names the likely misfit. T52's `TranscriptView` has no S2 inputs, S4 outcomes or S9 open work (`transcript.ts:61–80`, where `ContextState` holds only `task`, `pins`, `facts` and `recorded`). So a port that hands the fold only a view could not carry those classes.

## 3. The export surface

| for | what | where | why |
|---|---|---|---|
| T76 (deliverable 3, AC4) | the fold and its digest | `@heniochos/context`'s public entry | T76 renders the block from the fold and recomputes its digest for INV-K2-1 (REQ-KRN-537). K2's own standalone story is `renderStateBlock(stateManifest(facts))` (K2:777–779), so the fold is a public function. |
| T76 (deliverable 4, AC6) | the battery's runner, the fixture and its variants, the four stubs, the seeded-loss component, and the kit cases | a cases module in `packages/context/test/` | A part's kit is its `test/kit.ts`, and CI-11a's S1 rule lets the kit import only exported entries and relative modules inside its directory (`tooling/kits/standalone.mjs:1–16, :48`). T52's cases module does not meet it as it stands: `cases.ts:35` and `support.ts:30` import `../src/index.js`, which S1 flags (`standalone.mjs:125–129`; review 1, finding 3). So the battery's module imports the part as `@heniochos/context`, as authority's does (`packages/authority/test/cases.ts:40`). T76 assembles the kit (T76 deliverable 4). |
| T116 (LV-06) | a recorded-run oracle, evaluated per applied compaction over a recorded lineage, with fork and crash checks reported not-applicable | `@heniochos/context`'s public entry, in the API report | LV-06's pass is "STATE-PRES-1 holds on every compaction" (manifest :308). T100's harness enters only through public seams (SD-171, T100 deliverable 3). The precedent for a public checker over recorded facts is T72's `checkLedger` in ledger's `api/policy.json` (:7). T116 is a skeleton whose body the round-1b extend writes (T116 :10–12), so the Plan extensions line, not a T116 note, carries the pointer. |

The battery's oracle checks are one implementation: the recorded-run oracle, which the test-side runner calls, plus the runner's grid-level checks (R1 in a fresh process, F1, F2, X and the repetitions). So the export for T116 adds about 40 lines, not a second oracle.

## 4. The carrier point (for the coordinator)

Without a state block in the request, C1's request clause and C3's printed-after clause cannot pass.
- C1 requires every manifest line "verbatim in the rendered request" (K2:957), and C3 requires that every handle printed before is printed after (K2:959).
- The block is T76's: "a code-rendered state block at the head of the history tier after every applied native compaction" (T76 deliverable 3; REQ-KRN-536).
- The spike's no-block mutant M1 was killed by C1, C3 and C8 (spike sheet §6, row M1).
- So T75's AC9, "summarize-oldest in eviction mode passes it", cannot be met by T75's chain alone. That was true of the unsplit T75 too.

The contract's default is the renderer input with a test-only stand-in carrier (deliverable 3, AC3). The same run with the bare assembler fails C1, and T76's AC6 is the pass with the real block. The alternative is to move AC9's eviction-mode pass to T76 by amendment. In that case T75a's AC3 would show only the checks that need no block (C2, C4 to C8, R1, F1, F2 and X), and AC4's teeth tests would still cover C1 and C3. The coordinator decides.

## 5. The K2 label (for the coordinator)

T75's and T76's contracts cite "K2-D, the state manifest and STATE-PRES-1: K2:1032–1157" (T75 :29, :39, :94; T76 :23, :79). The START and ruling 1 repeat the citation.
- At 119bab7, K2:1030–1157 is "## 6. Part K2-D — off-context handles, resume, fork and rewinds".
- The state manifest (§5.2, K2:903) and STATE-PRES-1 (§5.4, K2:933) are in "## 5. Part K2-C" (K2:893).
- The spec's anchor list for §9.1 `context` names K2-A, K2-B and K2-D but not K2-C (spec:2607–2611). That is probably where the decomposition took the K2-D range.

The contract cites K2-D as T75 does, and adds K2-C's exact ranges. The ADR records the lines it used. No spec amendment is proposed, because the design text itself is consistent. This is a citation fix for REC.2 if the coordinator wants one recorded.

## 6. The classes at the tree (evidence for AC1 and D-T75a-1)

These were read at 119bab7. T75 may change none of them, but the worker re-confirms.

- **S1 task.** `ledger.run.created` carries `task` as a ref, and T52 folds `state.task` (`transcript.ts:129–139`). `ledger.input.received` is stated `[1]`.
- **S2 principal.** `ledger.input.received` and `ledger.input.steered` are stated `[1]`. No rewind exists at C0: `editDrafts` refuses `rewind` and `omit` (chain notes, T52).
- **S3 pins.** Pins are tier C1 (K2:1292; REQ-KRN-544 is tier C1). T52 already folds the `purpose: 'pin'` facts (`transcript.ts:202–221`).
- **S4 workspace.** `effects.effect.settled` holds `outcome` (`CallOutcome`: tool plus a `result` ref) and `mediation`, with no path, effect class or exit code (`sources/effects.ts:181–189`, `sources/calls.ts:69–96`). K2 F5 forbids taking files from arguments (K2:171–172). In r2, by the operator's answer of 2026-11-20T17:55:17Z ("Empty at C0, for REC.2 (Recommended)"), S4 lists the settled effects by tool and effect class (`delivery.class`, `run.ts:121–131`, joined by `correlationId`), and D-T75a-2 carries the gap to REC.2. T69 computes paths and exit codes (`files.ts:180`, `:214`; `shell.ts:139`), but `dispatch.ts:168–188` records only `content` and `label` (review 1, finding 2).
- **S5 plan.** No todo tool exists in `packages/tools/src` at 119bab7, and no spec row names one at C0. S5 is empty by REQ-KRN-535's rule, with no row needed, because no later C0 part owns the fact.
- **S6 verification.** Every `verify.*` row reads `versions: "unknown"` (`generated/registry.ts:535–553`), so S6 is empty now. The C0 verify tickets come later in the chain: T87 gives `verify` its task contract, validators and verdicts (T87 :14, :39). So D-T75a-1 routes the wiring to T87, to be re-confirmed.
- **S7 runtime facts.** T52 folds `purpose: 'deployment_facts'` (`transcript.ts:202–221`). Whether the run-start `HostSnapshot` (T66) records secret names and endpoints as a fact is re-confirmed at build time.
- **S8 handles.** `HandleTable.bound` (`handles.ts:88–95`); bindings are never removed.
- **S9 open work.** `effects.effect.intended`, `.settled` and `.resolved`, and `authority.approval.requested` and `.resolved`, are all stated `[1]`.

## 7. Forks, crash and the self-test

- **Forks.** Forks are "C0; fork C1" in AC-K2-16 (K2:1161), and `resumeContext` refuses a fork lineage (`transcript.ts:339–347`). REQ-KRN-539 (C0) still names F1 and F2. So the battery builds the fork's lineage itself and folds it through `foldLineage`, which takes any event array (:320). The spike did the same (spike sheet §10: "Fork lineage folds through the parent (by reference)").
- **X.** K2 places the crash "at each commit boundary of the §4.3 sequence" (K2:951). Eviction mode makes no summary call, so its only boundary before the event is group 3's commit.
- **The self-test.** M1 to M7 is REQ-KRN-540 at tier C1, round 2 (spec Appendix A row: "context conformance kit in round 2"). It is out of scope. AC4's per-check seeded violations are the oracle's own tests, under "every new behaviour has a test that fails if it is removed".

## 8. The budget

| item | raw lines | source |
|---|---|---|
| plan check item 5: the fold (S1 to S9) and STATE-PRES-1 | 620 (180 src + 440 tests, kit cases and fixtures included) | T75-plan-check.md, item 5 |
| the recorded-run oracle's export for T116 | about 40 | this draft |
| the stand-in carrier (test-only) | about 25 | this draft |
| the kit-case registration in the package suite | about 20 | this draft; `cases.test.ts` is 19 lines |
| the surface and API-report tests | about 15 | this draft |
| **total** | **about 720** | |
| with the build's 40% margin | about 1,010 | the margin ruling 1 uses |

- **Budget (r2):** 750 changed lines excl. generated/fixtures, read at up to 1.75 times (about 1,310), by T75a ruling 1 on review 1's finding 9. The r1 proposal was 650.
- **Context headroom:** ruling 1 accepts about 2,580 per context, against tickets that landed 2,255 to 2,840 (T68 to T74). This ticket's about 1,010 is well inside.
- **Scale check (corrected in r2):** the spike's fold is 43 dense lines and its oracle 77 (`spikes/K2-state-preservation/lib/state.mjs`, `lib/oracle.mjs`). At about three times, that is about 130 and 230, so about 360 source lines with the oracle in `src`. That is above the plan check's 180 source lines plus this draft's 40, not consistent with them as r1 said; the test side shrinks by part of the oracle. The contract's estimate is now about 720 to 800 raw, about 1,010 to 1,120 with the margin.
- **Over budget (r2):** the r1 fallback cut saved only about 40 lines, because the battery calls the same oracle (review 1, finding 9). The contract now says: if the plan check sizes it over, the worker returns the per-deliverable breakdown and the coordinator rules.

## 9. Points for the coordinator

1. The carrier (section 4): the stand-in carrier as drafted, or AC9's eviction-mode pass moved to T76.
2. The K2-D label (section 5): whether to record the citation fix for REC.2.
3. The PHASE LOG line's last two fields depend on when the insert is committed (`ledger-lines.md` §3).
4. If T75's SD-144 ADR gives the port an input that cannot carry S2, S4 or S9 (section 2), T75a's worker stops by contract. A ruling before START would save a round.

## 10. Revision 2 (2026-11-20T17:58:59Z)

Review 1 (`review-1.md`, SHA256 `eb0fa0f4…08ed`) returned REVIEW REVISE. T75a ruling 1 (`2026-11-20-T75a-ruling-1.txt`, SHA256 `41da477c…db44`) accepted all eleven findings as worded. Its choices: D-T75a-2 goes to REC.2, by the operator's answer of 2026-11-20T17:55:17Z, and the budget is 750. All four input SHA256s matched before editing.

Each finding is applied as the review words it:
- 1: ruling 2 is in Load, deliverable 1 (the lineage port), the stop rule, deliverable 6 and AC6, the T75 note, and the Plan extensions and PHASE LOG lines.
- 2: S4 lists the settled effects at C0 by tool and effect class, with no paths or exit codes (AC1). D-T75a-2 has the ruling's "unblocked by" cell. D-T75a-1 now covers S6 only.
- 3: the cases-module import rule is set, and AC5's closure test added.
- 4: the T76 note gains the K2-C sentence and D-T75a-2.
- 5 to 11: D-T75a-1's `why`; S7; AC2's empty `overflow`; the carrier kept; the budget and the over-budget rule; the T75 note's stamping; SD-179.

Section 9's points 1, 2 and 4 are settled:
- the carrier is kept (finding 8);
- the K2 label is ruling 2, item 1;
- the port input is ruling 2, item 2.

Point 3 is open: the PHASE LOG line's last two fields depend on when the insert is committed.

The PHASE LOG line is now 1,183 bytes with the placeholders in.
