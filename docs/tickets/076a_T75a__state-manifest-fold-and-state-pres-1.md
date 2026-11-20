# T75a — State manifest fold and the STATE-PRES-1 battery

- **Sequence:** 76a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T75
- **Run:** `implement-spec spec=docs/tickets/076a_T75a__state-manifest-fold-and-state-pres-1.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 750 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes T75's deliverable 5. The coordinator split it off at the state-manifest seam on 2026-11-20, after T75's plan check sized the whole ticket at about 2,460 changed lines raw (about 3,440 with the build's 40% margin) against its 1,190-line budget, read at 1.75 times (about 2,080). This ticket:
- supplies the real state manifest fold over K2's state items S1 to S9, behind the state port that T75 exports;
- builds the STATE-PRES-1 scenario battery and runs it over `summarize-oldest`'s eviction mode;
- exports the fold, the battery and a recorded-run oracle for T76 and T116;
- writes the SD-143 ADR.

Each item moved here is cited from T75's contract, as `T75 deliverable 5 (moved)` or `T75 ACn (moved)`, and never restated. The design is K2's (Load), and this contract restates none of it. This ticket changes no event body, schema or kind table. `context.compaction.recorded`'s body, with its `state` member in its final, bounded shape, and the state port are T75's.

This ticket was inserted at run time after T75. Re-confirm every file, symbol and line below at build time, against the tree T75 leaves.

## Load (read these — do not re-read others)

- **The split's records** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256):
  - T75's plan check, `docs/planning/work/BUILD/inserts/T75-plan-check.md`, SHA256 `77dd49eee6c955ee6bef6e911af6a7f411c803eec8d1b663408160bbc31e92cf`: its item 5 and its proposed cut;
  - the coordinator's ruling, `docs/planning/work/_coordinator/2026-11-20-T75-ruling-1.txt`, SHA256 `bcee9499768f6887f0545308bec634a52bf8fcd161b30bc4f1a2acec60229d38`: its "MOVES TO T75a" list and "THE SEAM BETWEEN THEM".
  - the coordinator's ruling 2, `docs/planning/work/_coordinator/2026-11-20-T75-ruling-2.txt`, SHA256 `8b66a6ed4d85fbe026a1fd744e1679690f297999601ff67b9cacd36f1302f31b`: item 1 (the K2-C lines) and item 2 (the state port's input).
- **T75's contract** ([`076_T75__compaction-chain.md`](076_T75__compaction-chain.md)), with its dated amendment note: deliverable 5, AC9, AC11, the Goal's last sentence and the Notes' SD-143 entry.
- **What T75 lands** (re-confirm each by name):
  - its SD-144 ADR, which states the `state` member's bound and shape and the state port (ruling 1, seam items 1 and 2);
  - `docs/build/pr/T75.md` and `docs/build/runs/T75.md`;
  - the state port's exported type, and the stand-in that T75's tests bind to it;
  - `summarize-oldest`'s eviction mode, and the chain's commit sequence;
  - `context.compaction.recorded`'s body in `packages/contracts/src/sources/context.ts`, and its `tooling/registry/kind-fields.json` entry;
  - T75's own `context` kit cases.
- **T76's contract** ([`077_T76__summariser-role-state-manifest-context-kit.md`](077_T76__summariser-role-state-manifest-context-kit.md)), with its dated amendment note, for the boundary only: its Goal, deliverables 3 and 4, AC4 and AC6.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`). Read each id's body row, its section's part table and its Appendix A index row. This ticket stamps none of them.
  - [§9.1](../2_canonical_spec.md#s9-1): [REQ-KRN-535](../2_canonical_spec.md#req-req-krn-535) and [REQ-KRN-539](../2_canonical_spec.md#req-req-krn-539), the rows the fold and the battery serve (T76 stamps both).
  - For the boundary:
    - REQ-KRN-536, -537, -538 and -549 (T76's block and invariants);
    - REQ-KRN-540 (the kit's mutation self-test, tier C1);
    - REQ-KRN-545 to -548 and REQ-KRN-550 (handles and resume, which C3, R1 and F1 read).
- **Design** (`docs/design/K2_context_compaction.md`; see Notes on the K2-D label):
  - K2-D, K2:1032–1157, as T75's contract cites it: the handle table that S8 reads (§6.3), properties H1 to H8 (§6.4), resume and fork (§6.5), rule E6 (§6.6), and AC-K2-16 (§6.8);
  - the state manifest's classes and line formats, K2-C §5.2 (K2:903–919);
  - STATE-PRES-1's fixture, system under test, oracle and pass rule, §5.4 (K2:933–976), with AC-K2-12 (§5.6, K2:1021–1029);
  - for the boundary only: the carrier and the invariants (§5.3, K2:920–932), the commit sequence and the crash case (§4.3, K2:647–712), and the `state` member (§4.9, K2:783–809);
  - the evidence:
    - F5 (K2:154–174): files come from settled effects, not from arguments;
    - F7 (K2:194–210) and F9 (K2:226–243);
    - the rows' anchors K2:1417 and K2:1421;
    - the spike sheet `docs/design/K2_artifacts/spike-state-preservation.md`: §5 for the fixture and the stubs, §10 for its limits.
- **Code** (re-confirm at build time, as T75 leaves it):
  - `packages/context/src/transcript.ts`:
    - `ContextState` (:61);
    - the compaction fold (:248–289);
    - `foldLineage` (:320);
    - `resumeContext`'s fork refusal (:339–347).
  - `packages/context/src/handles.ts`: `HandleTable` (:88–95) and `HANDLE_TABLE` (:128).
  - `packages/context/src/assemble.ts`: `assemble` (:777).
  - `packages/context/src/requests.ts`: `readRequest` (:84), `lastRequest` (:135) and `checkPrefixStability` (:183).
  - The cases modules: `packages/context/test/cases.ts`, `cases.test.ts` and `support.ts`, and testkit's `Scenario`. `cases.ts:35` and `support.ts:30` import `../src/index.js`, which CI-11a's S1 check flags; authority's cases module imports its part by package name (`packages/authority/test/cases.ts:40`).
  - The fact kinds the classes read:
    - contracts `src/sources/effects.ts` (`EffectSettledBodySchema`, :181);
    - contracts `src/sources/calls.ts` (`CallOutcomeSchema`, :69);
    - the registry rows (`packages/contracts/src/generated/registry.ts`) for `ledger.run.created`, `ledger.input.*`, `effects.effect.*`, `authority.approval.*` and the `verify` family.
  - `tooling/kits/standalone.mjs` (:1–16, :48, :96–157, :125–129): the S1 rule that a kit's imports meet.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T52, T66 and T67, and T75's once it is written.
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and T65a's (the 1.75 reading and the style gate);
  - `§ Milestone gates`: GATE-G2's LV-06 pass and hold.
- **The style guide:** `docs/contributing/style.md` (AC7).
- **Earlier tickets:**
  - T3 (SD-024, SD-026: digests and the canonical form);
  - T19 (SD-048: `StandaloneKit` and the stage runner);
  - T52 (SD-131, SD-132: context events, epochs and handles);
  - T66 (SD-133: the assembler);
  - T67 (`lastRequest`);
  - T75 (SD-144, and the body and port it lands).

## In scope — deliverables

1. **The state manifest fold** (T75 deliverable 5 (moved), its fold half). The fold is pure and deterministic. It reads the lineage's ledger facts into K2's classes S1 to S9 (K2:903–919). It sits behind T75's exported state port. The port's input is the run's recorded lineage up to the compaction point: its events, or a reader over them, typed over `contracts` types only, with a `TranscriptView` allowed beside it. Its result is the bounded `state` member (T75 ruling 2, item 2). The worker takes the port's name, input and result from T75's SD-144 ADR and PR body. It reads every class from that lineage, never from `ContextState` alone (`transcript.ts:61–66`). `@heniochos/context`'s entry exports the fold.
   - **Fact kinds.** Each class reads the fact kind that K2 §5.2 names, as the kind exists at the tree T75 leaves. If a class's or sub-item's fact kind is absent or unstated, it is recorded empty with its reason, never inferred from model text (K2:918). At 119bab7:
     - no `verify` verdict kind is stated (the registry rows read `versions: "unknown"`), so S6 is empty;
     - no C0 tool records todo state, so S5 is empty;
     - `effects.effect.settled` carries the tool and a result reference, but no paths and no exit codes (effects.ts:181, calls.ts:69). By the operator's answer of 2026-11-20T17:55:17Z, "Empty at C0, for REC.2 (Recommended)" (`2026-11-20-operator-decisions.txt`, addendum 5, SHA256 `60a6eb6308622b91321a17c0fe1eebf797619a8e8fbf5cddbe4554e6c6e91f66`), S4 at C0 lists the settled effects that are recorded, by tool and effect class, with no paths and no exit codes, and D-T75a-2 records the gap for REC.2. The ADR fixes S4's C0 line form and marks it for REC.2. S4 reads settled outcomes only, never intended arguments (K2 F5); the effect class is on `effects.effect.intended`'s `delivery.class` (`run.ts:121–131`), joined by `correlationId`.
     - S7's runtime snapshot (`HostSnapshot`, `assemble.ts:77–91`) is an assembler input, not a fact kind. The fold reads only `context.message.appended { purpose: 'deployment_facts' }` unless the tree T75 leaves records it, and the ADR says which.
   - **C0 slices:**
     - S3's pins are tier C1 (K2:1292). The fold reads the pin facts that T52's view already folds.
     - No rewind exists at C0 (E6, K2:1146), so S2 drops nothing.
     - S8 reads the handle table's bound entries.
   - **Every item.** The fold returns every item. The block's token budget, the per-class bounds and overflow to handles (K2 §5.2's overflow column; REQ-KRN-538) are T76's.
   - **The ADR fixes:**
     - what an item carries, a content reference or its text;
     - the canonical line order;
     - the digest's input, in T3's canonical form. T76's INV-K2-1 recomputes the same digest from the lineage.
2. **The seam with T75** (ruling 1, "THE SEAM BETWEEN THEM").
   - **T75 owns:**
     - `context.compaction.recorded`'s body, including its `state` member in its final, bounded shape;
     - its schema, its `kind-fields.json` entry and the kind table;
     - the state port's type, and T75's chain.

     This ticket changes none of them.
   - **The binding.** This ticket binds no stand-in in `src`. Where T75's construction gives the port a default, the real fold becomes that default, and nothing else changes. Otherwise the composition binds it (T94), and the ADR says so.
   - **The stop rule.** If T75's landed port does not pass the lineage that ruling 2 requires, or the fold's digest or line count cannot fit the bounded `state` member, the worker stops and returns to the coordinator before writing code around it. It cites T75's SD-144 ADR, and any ruling on a CHECKPOINT-READY T75 port. The worker never widens the body, the port or T52's projection declaration itself.
3. **The STATE-PRES-1 battery** (T75 deliverable 5 (moved), its battery half; K2:933–976). It runs over the fold, with the fixture, the system-under-test grid, the oracle and the pass rule's 5-repetition determinism, as K2 §5.4 states them.
   - **The fixture.**
     - It is a `context` fixture, re-authored from K2 §5.4's list with the spike's scenario as the seed (K2:946; spike sheet §5), plus the seeded variants.
     - Nothing imports or copies spike code (REQ-SCOPE-106).
     - A list item that C0 cannot produce (todo updates, verify verdicts, a pin) is left out of the C0 seed or made a variant, and the run ledger records which.
   - **The grid.**
     - The battery's inputs are the component or chain under test, each summariser stub, each trigger, and a crash at each commit boundary of K2 §4.3's sequence.
     - The four stubs (K2:949) ship as fixtures for T76.
     - A model-free mode, such as eviction, runs no stub, and the battery records the cell as model-free.
   - **The oracle.**
     - It reads only the ledger and the rendered requests, never the strategy's own report (K2:953). It covers C1 to C8, R1, F1, F2 and X.
     - The checks are one implementation: deliverable 4's recorded-run oracle, which the battery's runner calls, plus the runner's grid-level checks (R1's fresh process, F1, F2, X and the repetitions). C7 reuses T66's `checkPrefixStability` where it fits.
     - F1 and F2 fold the fork's lineage that the fixture builds: the parent's events before the fork position, then the fork's, through `foldLineage`. `resumeContext`'s fork refusal, a tier-C1 slice, is unchanged.
     - For a model-free mode, X is a crash before the compaction event commits. Its summary-reuse clause runs with T76's summariser.
   - **The renderer.** The battery takes the renderer of the requests as an input. At C0 that is T66's assembler.
     - C1's request clause and C3's printed-after clause need the code-rendered state block. The block is T76's (its deliverable 3; REQ-KRN-536).
     - So here, the eviction-mode run uses T66's assembler with a test-only stand-in carrier. It renders the fold's lines verbatim at the head of the history tier, after the receipt. It is named and marked as the stand-in for T76's block, and `src` never exports it.
     - The same run with the bare assembler fails C1, which is K2 mutant M1's effect.
4. **Exports for T76 and T116.**
   - **For T76** (its deliverables 3 and 4, AC4 and AC6):
     - from the public entry: the fold and its digest;
     - from a cases module in `packages/context/test/`: the battery's runner, the fixture and its variants, the four stubs, the seeded-loss component (AC4) and the battery's kit cases.

     The cases module, and every module it imports inside `packages/context/test/`, imports the part only as `@heniochos/context`, plus `@heniochos/contracts`, `@heniochos/testkit` and fixtures inside `test/`, and `node:` built-ins, never `../src/…`. It does not import context's `cases.ts` or `support.ts` as they are. T76's kit runs them at S3, with its real block through the renderer input.
   - **For T116** (LV-06, whose body the round-1b extend writes): a recorded-run oracle, exported from the public entry with its API report entry.
     - It evaluates each applied compaction of a recorded lineage. It reads the ledger, its content and the recorded requests (`readRequest`), and it takes the renderer as an input, as the battery does.
     - It runs the checks that one recorded run supports: C1 to C4 and C6 to C8; C5 as a fresh re-fold; and R1 where the lineage holds a resume.
     - It reports F1, F2 and X, and R1 without a resume, as not-applicable, never as passed.
     - LV-06's pass reads it: "STATE-PRES-1 holds on every compaction" (`§ Milestone gates`, GATE-G2's LV-06).
5. **Kit cases.** The battery's cases are registered as `context` kit cases, as T75 deliverable 6 registers T75's own. The package suite runs them now, as `cases.test.ts` runs T52's.
6. **Records.**
   - The SD-143 ADR (AC6).
   - D-T75a-1 and D-T75a-2 (AC6).
   - The run ledger and the PR body record the move: deliverable 5, AC9 and the SD-143 ADR moved from T75 by the coordinator's rulings 1 and 2 of 2026-11-20 (`2026-11-20-T75-ruling-1.txt`, SHA256 `bcee9499768f6887f0545308bec634a52bf8fcd161b30bc4f1a2acec60229d38`; `2026-11-20-T75-ruling-2.txt`, SHA256 `8b66a6ed4d85fbe026a1fd744e1679690f297999601ff67b9cacd36f1302f31b`).

## Out of scope

- **Everything T75 keeps** (ruling 1, "T75 KEEPS"):
  - deliverables 1 to 4, and deliverable 6 for its own fixtures;
  - AC1 to AC8, AC10 and AC11's SD-144 ADR;
  - D-T52-1;
  - the body, its schema, its `kind-fields.json` entry and the kind table;
  - the state port's type;
  - the chain, the planners, `summarize-oldest` and its eviction mode, resolution, the overflow path, directives, limits and knobs.
- **T76's work:**
  - the summariser role, the stubs' runs, and X's summary-reuse clause (its deliverables 1 and 2);
  - the code-rendered state block, its placement and supersession, `stateCarrier: 'off'`, its token budget and overflow handles, INV-K2-1 and INV-K2-2 (its deliverable 3);
  - REQ-KRN-535 to -539 and REQ-KRN-549 as row acceptance;
  - STATE-PRES-1 as the kit's S3 stage over every C0 component, stub and trigger (its AC4 to AC6);
  - the kit's S0 to S4 stages and its docs page.
- **Later slices:**
  - the kit's mutation self-test M1 to M7 (REQ-KRN-540, tier C1);
  - the probe kit and the regression sensors (REQ-KRN-541 to -543, tier C1);
  - pins (REQ-KRN-544, tier C1);
  - fork folding in `resumeContext` (tier C1);
  - rewinds and rule E6 (tier C1; REQ-KRN-553).
- **Label propagation** to retained state (REQ-SEC-704; D-T70-6, T116).
- **The live closures:**
  - LV-06: T116, in 1b;
  - REQ-KRN-539's CI-11a: T106 at GATE-LIVE-0, then T121 at GATE-LIVE-1, recorded by T76.

## Acceptance criteria

- [ ] AC1 — T75 deliverable 5 (moved), its fold half.
  - Over a fixture lineage, each class S1 to S9 comes from its fact kind alone. A class whose fact is absent or unstated is recorded empty, with its reason.
  - Model text that claims state changes no class: a file named as modified, a passing verdict, a done todo.
  - S4 lists the settled effects that are recorded, each by its tool and its effect class (joined from `effects.effect.intended`'s `delivery.class` by `correlationId`), with no path and no exit code. An effect that is intended but never settled is not in S4, and nothing in S4 is inferred from model text or from intended arguments.
  - Re-folding from empty, and folding after a canonical-JSON round trip of the lineage, give the same manifest and digest.
  - Changing one line's fact changes the digest.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The seam (deliverable 2).
  - T75's chain, run with the real fold bound behind its port, records `state` within its bound: `manifestDigest` equals the digest recomputed from the lineage, and `lines` equals the manifest's line count, and `overflow` is empty (overflow to handles is T76's).
  - T75's stand-in is bound only in its tests.
  - A `git diff` against T75's close shows no change to the body's source, its `kind-fields.json` entry, the generated kind table, the port's type, or T75's chain beyond deliverable 2's default binding.
  - If the fit fails, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T75 AC9 (moved).
  - The battery runs over the fold.
  - `summarize-oldest` in eviction mode passes it, with no summariser bound, on the threshold trigger and on the overflow trigger. Each cell has zero failed checks, and the request digests are identical over 5 repetitions. The run goes through T66's assembler with deliverable 3's stand-in carrier.
  - The same run with the bare assembler fails C1.
  - F1 and F2 run over the fixture's fork lineage, and X over a crash before the compaction event commits.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The oracle has teeth.
  - For each of C1 to C8, R1, F1, F2 and X, a seeded violation aimed at that check (a lineage, a request or a component) makes the oracle report that check failed. With the check's code removed, the violation is not reported.
  - A component with a seeded state loss fails C1. It is exported for T76's AC6.
  - This is the oracle's own test. It is not the kit's M1 to M7 self-test (REQ-KRN-540, tier C1).

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The exports (deliverable 4).
  - The API report lists the fold, its digest and the recorded-run oracle.
  - Over a recorded fixture run with two compactions and a resume, the recorded-run oracle reports every applied compaction on C1 to C4, C6 to C8 and R1, and on C5 by a re-fold. It reports F1, F2 and X as not-applicable.
  - A seeded lost line fails the recorded-run oracle.
  - A test fails if any import in the cases module's closure inside `test/` names `../src/` or a package other than those three (`node:` built-ins allowed).
  - The package suite runs the battery's kit cases, and each holds by named checks.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — T75 AC11 (moved), its SD-143 ADR. The ADR notes that T75's contract owned SD-143, and that it lands here by the coordinator's rulings 1 and 2 of 2026-11-20 (`2026-11-20-T75-ruling-1.txt`, SHA256 `bcee9499768f6887f0545308bec634a52bf8fcd161b30bc4f1a2acec60229d38`; `2026-11-20-T75-ruling-2.txt`, SHA256 `8b66a6ed4d85fbe026a1fd744e1679690f297999601ff67b9cacd36f1302f31b`). It records:
  - each class's fact kind and field at the tree T75 leaves, and each empty class with its reason;
  - what an item carries, the line order and the digest's input;
  - the fit to T75's port and to its `state` member;
  - the fixture and its variants, and what C0 leaves out;
  - the renderer input, and the stand-in carrier that T76's block replaces;
  - the fork lineage that F1 and F2 fold;
  - X's model-free form;
  - the recorded-run oracle's checks and its not-applicable rules;
  - the export surface for T76 and T116.

  Each point where K2 is silent is marked for REC.2.

  The worker opens D-T75a-1 at close:
  - kind H;
  - item: each class whose fact kind is unstated at the tree T75 leaves but is owned by a later C0 part, so that the fold reads it once the kind is stated. That is S6's `verify` verdicts.
  - why: under K2:918 a class whose fact kind is missing is empty; every `verify.*` row reads `versions: "unknown"` (`generated/registry.ts:535–553`);
  - unblocked by: `T87 · trigger: T87, the first C0 verify ticket (re-confirm from the registry which ticket states the verdict kind) · owner: the T87 worker, or the coordinator, who routes it if another ticket states the kind`;
  - how to verify: the fold over a fixture that holds the stated kind fills the class, with a test that fails if the class stays empty;
  - proxy now: AC1's empty-class records;
  - status: OPEN.

  The worker opens D-T75a-2 at close:
  - kind H;
  - item: S4's paths and exit codes;
  - why: T69 computes them, but `dispatch.ts:168–188` drops them, and no later C0 ticket owns K3's record (K2:918);
  - unblocked by: `REC.2 (spec reconciliation) and a later round, by the operator's answer of 2026-11-20T17:55:17Z, "Empty at C0, for REC.2 (Recommended)" · trigger: REC.2 · owner: the REC.2 worker`;
  - how to verify: a settled write, a settled read and a shell exec fill the `modified:`, `read:` and `ran:` lines (K2:910);
  - proxy now: AC1's S4 record, each settled effect by tool and effect class, with no path and no exit code;
  - status: OPEN.

  *(agentic · layer: engineered)*
- [ ] AC7 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected;
  - `pnpm api` drift and semver, with `context`'s version moved as the semver gate requires;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it. T75's deliverable 5 carries none (T75's contract). The rows the fold and the battery serve are named in § Load, and T76 stamps them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **one ledger identity**: the manifest is a fold over ledger facts, never over model text, and compaction stays an overlay;
- **library of parts**: the fold and the oracle take their seams by injection, and the battery's module meets S1;
- **live-first acceptance**: no live or composed layer is claimed from fixtures, and a not-applicable check is never a pass;
- **spikes are throwaway**: the seed is re-authored, never imported;
- **reserved strings**: the check and class ids exactly as K2 names them;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** SD-143, the state manifest fold and the STATE-PRES-1 scenarios, moved from T75 (AC6). Its consumers are T76 and T116.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1);
  - SD-146, SD-147, SD-148 (T2);
  - SD-024, SD-026 (T3);
  - SD-015 (T16);
  - SD-048 (T19);
  - SD-131, SD-132 (T52);
  - SD-179 (T13): C4 and C7 read the `AssemblyRecord` through `readRequest`;
  - SD-133 (T66);
  - SD-144 (T75).
- **The K2-D label.** T75's and T76's contracts cite "K2-D, the state manifest and STATE-PRES-1: K2:1032–1157".
  - At 119bab7, K2:1032–1157 is K2-D, §6: handles, resume, fork and rewinds. S8, C3, R1, F1 and F2 read it.
  - The manifest's classes and STATE-PRES-1 are K2-C, §5.2 and §5.4 (K2:903–976). The spec's anchor list for the `context` part does not list K2-C (spec:2607–2611).
  - This contract cites both, and the ADR names the lines it used. T75 ruling 2, item 1, takes the `state` member's shape from K2-C and has T75's SD-144 ADR record the slip for REC.2.
- **The carrier.** In C1's request clause and C3's printed-after clause, the state reaches the request only through the code-rendered block, which is T76's. The spike's no-block mutant M1 was killed by C1, C3 and C8 (spike sheet §6). So this ticket passes AC3 over a test-only stand-in carrier. T76's AC6 is the pass with the real block. The coordinator kept this choice on 2026-11-20.
- **Size.** The estimate is about 720 to 800 changed lines raw:
  - the plan check's item 5: about 180 source lines plus 440 test lines, kit cases and fixtures included;
  - about 100 more: the recorded-run oracle's export (about 40), the stand-in carrier (about 25), the kit-case registration (about 20) and the surface tests (about 15);
  - the spike's fold is 43 dense lines and its oracle 77 (`spikes/K2-state-preservation/lib/state.mjs` and `lib/oracle.mjs`). At about three times for types, injection and width 100, that is about 360 source lines with the oracle in `src`, above the plan check's source figure, while the test side shrinks by part of the oracle it no longer holds. The upper estimate allows for that.

  With the build's 40% margin that is about 1,010 to 1,120, against 750 read at 1.75 times (about 1,310).

  If the plan check sizes it over, the worker returns the per-deliverable breakdown and the coordinator rules.
- **D-T75a-1 and D-T75a-2** are opened by this ticket's worker. Their ids are fixed here, so that T76's worker, the REC.2 worker and the coordinator can find them.
- **Why this is an insert.**
  - T75's plan check sized T75 at about 3,440 changed lines with the margin, against 1,190 read at 1.75 times (about 2,080).
  - It proposed the cut at the state-manifest seam, the only deliverable with no requirement id of T75's, and the coordinator accepted it (T75 ruling 1).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
