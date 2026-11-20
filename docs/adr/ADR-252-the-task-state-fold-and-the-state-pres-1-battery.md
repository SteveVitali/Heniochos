# ADR-252: The task-state fold and the STATE-PRES-1 battery

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T75a
- **Requirement ids:** none stamped (a run-time insert). It serves REQ-KRN-535 and REQ-KRN-539, which T76 stamps. SD-143 is owned here; SD-131 and SD-132 (ADR-194 to ADR-196), SD-133 (ADR-232), SD-144 (ADR-251), SD-179 and SD-048 are consumed.
- **Spec:** §9.1; K2-C §5.2 (K2:903–919), §5.3 (K2:920–932, for the carrier only), §5.4 (K2:933–976) and AC-K2-12 (K2:1021–1029); K2-D §6.3–§6.5 (K2:1032–1100) for S8, R1, F1 and F2; K2 §4.3 (K2:647–712) for the crash points; F5, F7 and F9 (K2:154–243); row anchors K2:1417 and K2:1421; the spike sheet `docs/design/K2_artifacts/spike-state-preservation.md` §5 and §10.

## Context

T75's contract owned SD-143: the state manifest fold and the STATE-PRES-1 scenarios. The coordinator moved it here, with T75's deliverable 5 and AC9, by rulings 1 and 2 of 2026-11-20:
- `docs/planning/work/_coordinator/2026-11-20-T75-ruling-1.txt`, SHA256 `bcee9499768f6887f0545308bec634a52bf8fcd161b30bc4f1a2acec60229d38`;
- `docs/planning/work/_coordinator/2026-11-20-T75-ruling-2.txt`, SHA256 `8b66a6ed4d85fbe026a1fd744e1679690f297999601ff67b9cacd36f1302f31b`.

T75 left the body, its bounded `state` member and an injected port. ADR-251 states the port: `StatePort.record({ lineage, view })`. The lineage is every recorded event up to the compaction point, and the result is `StateRecord`: the member plus an optional block text. The glossary lint bans a bare "manifest" in exported names and package prose, so the code says "task state". K2's own block tag is `<task-state>`.

## Decision

**The fold** (`foldTaskState`, `packages/context/src/state.ts`). The fold is pure. It reads each class from the lineage's own fact kinds, never from model text and never from `ContextState` alone. At the tree T75 left:

| Class | Fact kind and field | Line, and its order |
|---|---|---|
| S1 task | `ledger.run.created` `task`, else the first `ledger.input.received` `input` | `task: <content>` |
| S2 principal | each later `ledger.input.received` `input`. A `ledger.input.steered` names its input by `operationId` and adds no line. No rewind exists at C0 (E6), so nothing is dropped | `user: <content>`, newest first |
| S3 pins | `context.message.appended` `{ purpose: 'pin' }` `ref` (tier C1; T52's view folds the same facts) | `pin: <content>`, in recorded order |
| S4 workspace | each `effects.effect.settled` `outcome.tool` and `outcome.kind`, with `effects.effect.intended` `delivery.class` joined by `correlationId` | `settled: e<n> <tool> <class> <outcome>`, by ordinal |
| S5 plan | none: no C0 tool records todo state, and `kernel.plan.item_*` is C1 | empty |
| S6 verification | none: every `verify.*` row reads `versions: "unknown"` (D-T75a-1) | empty |
| S7 runtime facts | `context.message.appended` `{ purpose: 'deployment_facts' }` `ref`. The host snapshot (`HostSnapshot`) is an assembler input, not a recorded fact | `fact: <content>`, in recorded order |
| S8 handles | the handle table's bound entries, folded with `HANDLE_TABLE` over the same lineage | `handle: <id> <bytes> bytes`, then ` — <label>` when the binding has a `labelRef`, by kind and ordinal |
| S9 open work | `effects.effect.intended`, `.settled` and `.resolved`; `authority.approval.requested` and `.resolved` | `open: e<n> intended`, `unknown` (settled `unknown` and not resolved) or `awaiting_approval`, by ordinal |

- **Empty classes.** The fold lists what C0 cannot fill as `unfilled`, each with its reason: S4's paths and exit codes (D-T75a-2, by the operator's answer of 2026-11-20T17:55:17Z, "Empty at C0, for REC.2 (Recommended)"), S5, S6 and S7's snapshot. It never infers them (K2:918).
- **S4 is settled outcomes only** (K2 F5). Its C0 line form is decided here, marked for REC.2: the effect, its tool, the intent's class and the settled outcome kind, with no path and no exit code. An effect that is intended and never settled is not in S4; it is S9's.
- **What an item carries** (REC.2: K2 is silent). Each item has its line's structural text and, where K2's line is verbatim content, that content by its `ContentRef`, never a copy of the bytes. So the fold reads no content and is synchronous, and a later erasure of the content does not move the digest. `stateLines` renders the K2 lines. Erased, redacted or expired content renders as T52's typed placeholder, and a missing, corrupt or unreadable blob refuses.
- **The line order** (REC.2). Classes come in K2's order. Content lines keep their recorded order, newest first for S2, because sorting them would mean reading content. Structural lines are sorted by ordinal, or by kind and ordinal. K2 §5.3 says "sorted within each class".
- **The digest's input** (REC.2: K2 is silent). The digest is `sha256` of T3's canonical form of `{ v: "heniochos/context/task-state@1", items, unfilled }`. T76's INV-K2-1 recomputes it from the same lineage.

**The fit to T75's port.** `TASK_STATE_PORT` is the real `StatePort`.
- It folds the lineage it is given and records `{ manifestDigest, lines: items.length, overflow: [] }`. These fit the bounded member: a `sha256` digest, a safe integer, and no overflow, which is T76's.
- It renders no block, so the chain records `stateCarrier: 'none'` until T76's renderer supplies a block.
- `ChainDeps.state` is required and has no default, so nothing in `src` binds the port. T94's composition binds the real port, through D-T75-3.
- No body, schema, kind table, port type or chain changed. The stop rule was not met.

**The state is the lineage strictly before the compaction event.** That is the lineage the chain passes. So the compaction's own `hist` handle is printed by its receipt, and S8 lists it from the next compaction on.

**The battery** (`packages/context/test/state-pres.ts`). It imports the part only as `@heniochos/context`, with `contracts`, `testkit`, `test/` modules and `node:` built-ins (CI-11a's S1 rule; `state.test.ts` holds the closure).
- **The fixture** is `test/fixtures/state.fixture.ts`, re-authored from K2 §5.4's list with the spike's scenario as the seed. Nothing from the spike is imported or copied (REQ-SCOPE-106). It holds:
  - a task;
  - two principal inputs with constraints, one of them steered;
  - two deployment facts;
  - reads and settled writes;
  - three spilled test outputs, the third after the first compaction;
  - an effect left waiting on an approval;
  - turns that a compaction splits;
  - 30 steps in a 12,000-token window, with two compactions on each trigger.

  The variants are `pinned` (a pin in the first span) and `in-doubt` (one effect settles `unknown`). C0 leaves out the todo updates and the failed verdicts.
- **The grid** is subject × summariser stub × trigger (threshold, or the reactive overflow path at a fake model's 7,600-token limit) × crash (none, before the record, after the record). Each cell runs 5 repetitions on a deterministic rig. A model-free subject runs one `model-free` cell and no stub. The four stubs (faithful, empty, lossy, hallucinating) ship as fixtures for T76, and a summarising subject records the stub's answer as a `compaction`-purpose call.
- **The renderer is an input.** At C0 it is T66's assembler over the lineage: its view, its last recorded `full` request and its last step.
- **The stand-in carrier.** `standInCarrier` is test-only, and `src` never exports it. It returns the real fold's lines, verbatim, as the record's block in a `<task-state v="1" source="ledger" digest="…">` tag, which the chain places after the receipt at the head of the history tier. T76's code-rendered block replaces it. With the bare port, C1 fails, which is K2 mutant M1's effect.
- **The fork lineages** (F1, F2). Each is the parent's events strictly before the fork position, folded with `foldLineage`; `resumeContext`'s fork refusal (C1 tier) is unchanged.
  - F1 forks at the first request after the compaction. Its first request must equal the parent's, the parent's handles must bind the same blobs, and its next `out` handle must not collide.
  - F2 forks before the compaction event. It must see no overlay, and its request must show every item, so every pair stays whole (REC.2's reading of "keeps pairs").
- **X, model-free** (REC.2). A takeover after the plan and before the record re-folds, builds new components, re-plans and finishes. The record and the next request must equal those of the twin that did not crash. With a summariser, the resumed process must also reuse the recorded summary and call no stub. The summary-reuse clause is T76's to run.
- **R1's twin.** A takeover just after the record must send the same next request as the twin.

**The recorded-run oracle** (`checkStatePreservation`, `packages/context/src/oracle.ts`). For each applied compaction, it reads only the ledger, its content and the recorded requests (`readRequest`), with the renderer injected.
- **C1.** Every item before the compaction is in the state after it, and every line is verbatim in the next request.
- **C2.** No tool result is shown without its call, and no call without its result. The pairing is by position: the nearest earlier model item (REC.2; an intent carries no call reference).
- **C3.** Every handle printed before is printed after, every printed handle resolves `available` (`checkPrinted`, `resolveHandle`), and the table has no conflict.
- **C4.** The stable and context tiers' chunk digests are equal across the compaction.
- **C5.** The canonical-JSON round trip of the lineage re-renders the next request byte for byte.
- **C6.** History tokens are at or below the target less the request's other tiers (REC.2).
- **C7.** Within the epoch, `checkPrefixStability`'s `prefix_changed_without_record` is found nowhere.
- **C8.** Every item no longer shown is inside a handle the request prints: its own spill, or its compaction's `hist`.
- **R1.** After each resume, a re-render gives the request sent, and no handle collides.
- **Not-applicable.** F1, F2 and X are not-applicable in a recorded run, never passed. So are C4 and C7 without a request to compare, and R1 without a resume. A request that does not read back refuses the whole report.

**The export surface.**
- From `@heniochos/context`: `foldTaskState` with its digest (`TaskState.digest`), `stateLines`, `TASK_STATE_PORT`, `STATE_CLASSES`, `TASK_STATE_FORMAT`, `checkStatePreservation` and `STATE_CHECKS`, with their types.
- From `test/state-pres.ts`, for T76: `runBattery`, `SCRIPT`, `VARIANTS`, `STUBS`, `EVICTION`, `STAND_IN`, `standInCarrier`, `seededLoss` (AC4, for T76's AC6) and `STATE_PRES_CASES`.
- T116's LV-06 reads `checkStatePreservation`.

## Consequences

- `context` is 0.4.1, an additive move that `pnpm semver` sized minor. `contracts` is unchanged, and no peer range, graph edge or lockfile entry moved.
- Three landed test modules (`test/support.ts`, `test/harness.ts` and `test/fixtures/assembly.fixture.ts`) now import the part as `@heniochos/context`, under the coordinator's ruling 1 for T75a. The context suite ran 60 of 60 before and after.
- The battery's eviction cells pass on both triggers. The kit's S3 run of them is T76's (AC4 to AC6), with T76's real block through the state input.
- D-T75-4 is closed. D-T75a-1 (S6, for T87) and D-T75a-2 (S4's paths and exit codes, for REC.2) are opened.

## Alternatives considered

- **Lines as copied text.** Copying would put captured content into the digest's input and make the fold read content. An erasure would then move the digest, and INV-K2-1 would fail on a correct run.
- **Reading the view for S3 and S7.** The view already folds the same facts, but ruling 2 requires the lineage, and the digest must be recomputable from the lineage alone.
- **Binding the fold as `ChainDeps.state`'s default.** T75's construction has no default, and adding one would change T75's chain, which the contract forbids.
- **A separate rig for the battery,** about 200 more lines. The coordinator preferred switching the three landed modules' imports.

## Revisit trigger

- T87, or whichever ticket states a `verify` verdict kind, fills S6 (D-T75a-1).
- A later round records S4's paths and exit codes (D-T75a-2, REC.2).
- T76's block replaces the stand-in carrier and adds the overflow to handles.
- REC.2 rules on the points marked here: the item form, the line order, the digest's input, S4's C0 line, C2's positional pairing, C6's reading, F2's reading and X's model-free form.
