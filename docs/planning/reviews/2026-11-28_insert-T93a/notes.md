# T93a insert — drafter's notes

**Who and when.** The T93a insert drafter, a fresh context (Claude Code, claude-opus-5-5, xhigh), drafted this on 2026-11-28 from 03:23:55Z. It revised the draft under T93a ruling 1 from 04:05Z.

**What it read.** After T93 landed, the repository at 17f9720 (T93's close, PR #117), through `git show`, `ls-tree` and `grep` only. It never read the build worktree.

**Inputs checked.** Each matched its stated hash:
- the START file, `aeeb3788…acaab74`;
- the plan check, `6ddf2101…69951`;
- T93 ruling 1, `53fa7414…73944`;
- T93a ruling 0, `db00da16…7a33`;
- T93a ruling 1, `4920b8c8…71c0`;
- review 1, `134a7673…731e`.

## Choices

- **Place.** The ticket is `T93a` at sequence `94a`, in `094a_T93a__verification-binding-and-sdk-docs.md`, and depends on T93. The validator accepted the filename, the chain row and the backward dependency, with no violation.
- **Scope.** Exactly ruling 1 for T93's "MOVES TO T93a", which D-T93-3 also holds:
  - D2 becomes deliverables 1 to 3: the task binding; the pairing at compile and its refused variants; the conversation definition, its labels and the tooling run test.
  - D5 becomes deliverable 4.
  - T93's AC2 becomes AC1 to AC3, one per clause. AC5 becomes AC4. AC6's REQ-DX-303 row becomes AC5.
  - REQ-DX-305's docs clause comes as a part.
- **The seam is ADR-293 decision 12 (:48–53).** T93a builds on:
  - `referenceCodingDefinition`, with its `strategy` (`coding.ts:192`) and `verify.stopOn` (:193);
  - the `tests-pass` component (`coding.ts:152–158`);
  - `CODING_VALUES.repair.maxRounds` (`values.ts:54–57`);
  - `ABLATE_VALIDATOR.verify` (`overlays.ts:41`).

  It changes none of them. All new code goes under `src/defaults/`.
- **The requirement index is form A.** Both ids stay at T93. T93a stamps REQ-DX-303 whole and REQ-DX-305 as a part. The two reqindex warnings fall on T93a's file (`ledger-lines.md` § 7).
- **The budget is 650, about 1,140 at 1.75 times.** This is the size re-estimate finding 10 asked for (below).

## Review 1 and the rulings: disposition

1. **Finding 1, the validator's binding at compile: applied, with two adjustments.**
   - The text is a bullet in deliverable 2, with `codingWorld`'s binding option in deliverable 3 and a stop-rule item.
   - First adjustment: the pairing function also takes `snapshot` from its caller, because the constructor requires it (`gate.ts:146`).
   - Second adjustment: the `completion` option takes the caller's factory "over what the default factory binds" (the world's reader as `history`, and its clock), because the caller cannot reach `w.ledger.reader` before the world exists (`kernel-run.mjs:544–558`).
   - The draft:159 list leaves out `codingWorld`'s fixed task (:549). The pairing factory supplies the task, so that option is no longer needed.
2. **Finding 2, the policies: applied as worded, per ruling 1.** `onFail` `retry` and `validator.onNotScorable` `block` are data under `src/defaults/`, cited to U2:154. A configuration that differs is refused `config_invalid`. I added one clause: the requirement carries the same values, which `checkValidator` requires (`record.ts:134–136`, `policy_conflict`).
3. **Finding 3, ADR-293 decision 12's names: applied.**
   - The configuration's `instance` is the definition's `verify.stopOn`, and its kind and version are `tests-pass`'s. A differing `instance` or `version` is refused `config_invalid`, and `implDigest` is the configuration's until T94 (decision 5).
   - `maxRounds` is taken over the definition's `strategy`, and AC1 holds it equal to `CODING_VALUES.repair.maxRounds`.
   - Adjustment: in the § Load edges line I also wrote "no `ledger` edge", which is true at 17f9720 (`package.json:31–59`).
4. **Finding 4, no `kernel` edge: applied as worded.** The package test stops at the pairing function, and the kernel half is the tooling test's. AC2 now reads "refused when the pairing function is called, before it returns a factory".
5. **Finding 5, `src/defaults/`: applied.** AC7 and AC9 now also hold plat-410 reading no `sdk-non-reexport`.
6. **Finding 6, REQ-DX-305's leg: applied as worded.** AC5 points to D-T93-1. LV-13 (T119) is dropped from the page's owed legs, and T119 from the ADR's consumers.
7. **Finding 7, records: applied.**
   - D-T93-3 is named everywhere.
   - The PHASE LOG line reads "closes D-T93-3 or notes it met, not flipped".
   - The plan-extensions line adds D-T93-3's close and reads "nothing under …".
   - T93's note names D-T93-4 and decision 12's list.
   - Adjustment: T93's note uses the past tense ("did not stamp", "kept", "stamped"), because T93 has landed.
8. **Finding 8, docs form: applied.**
   - `scanPublishedText` reads every line, code blocks and spans included.
   - The glossary hints add "arm", "thread", "Lab", a bare H1 to H8, and θβΔκΨ.
   - The sentence now reads "cannot omit a value the data holds".
9. **Finding 9, the lines ruling 0 changes: applied.**
   - **Point 1.** The alternative mechanism is deleted, in deliverable 2 and in AC8. Variant (e) cites `packages/kernel/test/completion.test.ts:445–461`, in deliverable 2 and in AC2. Ruling 1 drops run (iii).
   - **Point 2.** The conversation definition has "its own name and version, distinct from A3 by identity; its plan digest may equal A3's". The ADR records whether the two digests are equal, and if they are, why that is sound.
   - **Point 4.** The stop rule now names the three edges, all present at 17f9720.
   - **Point 5.** T94's note carries the A2 sentence.
   - **Point 6.** Every fact known at 17f9720 is filled: ADR-293, 17f9720, PR #117, about 1,103 lines, D-T93-1 to D-T93-4. What remains is `<stamp>`, `<date>` and `<rounds>`.
   - **Adjustment.** The three remaining runs are named instead of numbered: the verified run, the conversation run, and the rounds run, which was the draft's run (iv).
10. **Finding 10, the size: applied.** The re-estimate and the budget are below.

**Other changes.**
- I removed one stop-rule item, "T93 landed `packages/sdk/README.md`". At 17f9720 T93 has no README, no docs test and no `test/no-network.ts`, and § Load now says so.
- The Goal and § Load are re-pinned to 17f9720. T93 changed no part's source and no tooling file but `composition-census.test.mjs`, so every part and harness line cited earlier still holds.

## The size

**Re-estimate.** About 950 to 1,250 changed lines raw, with a centre near 1,100. By file:
- `src/defaults/`: the binding with its checks and U2:154's policy data, about 110; the pairing function, about 45; the conversation definition, about 35; the re-exports, about 10;
- the package test: about 290. T93's AC1 test alone is 297 lines;
- the tooling test: about 150, plus about 40 for the three harness options;
- the README: about 220;
- the snippet: about 40;
- the docs test: about 160.

Dropping run (iii) took out about 30. Finding 1's three options and finding 2's data added about 60.

**Budget.**
- At 600 (about 1,050), the centre sits above the read budget. So the cut would be expected at the plan check.
- I propose 650 (about 1,140), which covers the centre.
- The first cut stays ready: the rounds run with its mutant, about 60. T88's real-kernel cases already hold the gate's block under equal rounds.
- For comparison: T93 landed about 1,103 against 885 (`docs/build/pr/T93.md:174`), and T92a about 1,393 against its own plan check's 1,190 (`docs/build/pr/T92a.md:130`).

## The questions

### Q1a — How the compile binds a task and a strategy that agree

The binding sets the oracle's instance, and the contract's required set and `stopOn`, to the definition's `verify.stopOn` (`coding.ts:193`). The oracle's kind and version are `tests-pass`'s (`coding.ts:152–158`). Its `configDigest` is the digest of the task's test-command configuration (`test-command.ts:265–271`), which sits outside the plan digest (ADR-293 decision 9).

`maxRounds` is the knob `selectStrategy` resolves over the definition's `strategy` (`coding.ts:192`; `catalogue.ts:29–52`). For the published definition it equals `CODING_VALUES.repair.maxRounds`. The binding has no rounds input, and `verifyRetry` declares only `task-contract` (`verify-retry.ts:29`, :90).

The policies are U2:154's data, and `checkValidator` holds the validator to them (`record.ts:134–136`).

### Q1b — How a variant without its required verification is refused, and where that is tested

The refusal is at compile (ruling 0, point 1). The pairing function constructs `createCompletionGate` before it returns the kernel's factory. Construction is pure, reading only the validator's `binding` (`gate.ts:136–297`, :180, :189). The variants:
- (a) no `tests-pass` component: `validator_missing` at `["deps", "validator"]`;
- (b) a validator that is not the exact oracle: `oracle_mismatch`;
- (c) an emptied required set: `task_invalid`, from `required_empty`;
- (d) no test command: a construction code;
- (e) the gate unbound: the kernel's own `unsupported_requirement`, held by `packages/kernel/test/completion.test.ts:445–461`.

Variants (a) to (d) are in the `sdk` package test, with a mutant that builds the gate lazily. A lazily built gate would end the run `failed/verification_unavailable` (`kernel.ts:2020–2026`, :2079–2082).

A composition's validator filler must answer `binding` before a run opens. `codingWorld`'s does not (`coding-run.mjs:445–478`, :501–506), so the tooling test adds an option.

### Q2 — How the labels are told apart

The label is the `completed` terminal's `verification` (`terminal-outcome.1.json:42–95`):
- a verified run ends `{ required: true, status: "passed" }`, reason `submitted`, with its verdicts committed first;
- a conversation run ends `{ required: false, status: "not-run" }`, reason `answered`, with no `verify.*` record. The conversation definition is `toolLoop`, with no validator, no gate and an empty `stopOn`.

Sources: `kernel.ts:2012–2014`, :606–622 and :1983–1989; `gate.ts:371–391`.

The tooling run test holds both labels, and the rounds run holds the agreement.

**The turn-level `not-run`, stated plainly.** U2:154 says "an ordinary conversational answer may end a turn with `verification.not-run`". At C0 there is no such turn-level label:
- the `verification` member exists only on the `completed` terminal, and no `turn*` schema in `contracts` carries one;
- every completion of a verified run passes the gate (`kernel.ts:37–40`).

So a verified run never ends `not-run`, and a conversation run's label is its own terminal's. Interactive turn lifetimes are REQ-DX-306's, built by T110 in round 1b, and the surfaces are T95's. The contract records this in deliverable 3's labels and in Notes. It changes no AC, because every AC here reads labels at the run level.

### Q3 — What the README covers, and how its snippet compiles

T93a creates `packages/sdk/README.md`, which T94 completes. It holds:
- the title, a scope paragraph and the neutral phrase;
- the section, covering:
  - `CODING_COMPONENTS`;
  - every `CODING_VALUES` value with its source part, with U2's two provisional values named (U2:169);
  - `CODING_DEBT`'s AD-U2-01 to -03, with their calibration obligations;
  - zero spawns, the sandbox and no reviewer;
  - A1 and A3, and A2 not at C0;
  - the binding, the policies and the refusals;
  - the conversation definition and the labels;
- a claims table, at most `fixture-verified`, whose owed legs are LV-01 (T101, then T121) and LV-03 (T102, then T121).

The snippet module compiles the definition with `toPlan` and budget's resolver (`test/definition.test.ts:57–61`), and binds its task. The docs test reads every value from the exports. The page must pass the glossary lint and `scanPublishedText`, which reads every line.

### Q4 — Does T93a change krn-224's pending reading?

No. `sdk` stays `private` with no `test/census.ts` (`census.mjs:154–165`; ADR-293 decision 10), and AC7 holds both. T94's census must cover the conversation definition, and T94's note says so.

## The amendment notes and DEFERRALS

- **T93's note** (`ledger-lines.md` § 5) fills in 17f9720, PR #117, about 1,103 lines, D-T93-1 to D-T93-4, and decision 12's list.
- **T94's note** (§ 6) adds:
  - the pairing function's caller-supplied seams;
  - the validator binding answered before a run opens;
  - the conversation definition, distinct from A3 by identity;
  - A2's effect on its AC5 (T93a ruling 0, point 5).
- **No other later contract needs a note.** At 17f9720, T95, T96 and T101 name T93 only as SD-165. T119, T121, the HUMAN and GATE markers and the tail name neither T93 nor the ids.
- **DEFERRALS.** D-T93-3 closes under the date rule. It was opened 2026-11-28, so a close on that date is "met, not flipped". D-T87a-6 takes a dated note.

## The validator run

The check ran `check-build-memory.sh` in tree mode on a fresh `mktemp -d` copy of `git archive 17f9720`, under the scratch directory, with `TMPDIR` and `--json` inside it.

1. **Baseline:** exit 0, no violations, 46 warnings, identical to `accepted-warnings.txt`.
2. **With the drafts applied:**
   - what was applied: the contract file, the chain row after row 94, the plan-extensions line, T93's and T94's notes, the PHASE LOG line after T93's `done` line, and `nextTicket` T94 → T93a with a current `updatedAt`;
   - the placeholders were filled with the clock's stamp, its date and 2 rounds;
   - the result: exit 0, no violations, 48 warnings. The two new warnings are exactly the reqindex lines of § 7, with no `ledger` or `clock` warning.

The copy was then deleted. The PHASE LOG line is 1,969 bytes with its placeholders, under 2 KiB.

## Points for the coordinator

1. **The budget, 650 rather than 600.** The re-estimate's centre is about 1,100. At 600 the first cut would likely fire at the plan check.
2. **The `completion` option's shape.** It takes the caller's factory over the world's reader and clock, so the option is a little more than `factory | false`. The worker records its form, and the ADR names it.
3. **The rest is settled by the rulings.** The policy source, run (iii), the turn-level reading, the edges and the placeholders: only `<stamp>`, `<date>` and `<rounds>` remain.
