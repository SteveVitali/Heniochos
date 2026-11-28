# T92a drafter's notes (revision 1)

These notes record the choices behind the T92a contract, the answers to START's five questions, and the disposition of each review 1 finding. They also list the points the coordinator must decide.

The revision follows the coordinator's ruling 1 for the drafter. Every code line is cited at 5c9ab0b, T92's close, and was read with `git show 5c9ab0b:<path>`. The build worktree was not read.

Inputs, each re-hashed equal before it was read:
- START `7aa0e1e9…9731`; T92's plan check `0201c91a…b92b`; T92 ruling 1 `68b20db1…063d`;
- T92a ruling 0 `2404db8c…5485`; T92a ruling 1 `0adbf351…5c34c`;
- review 1 `297fabac…92b3`; T92 ruling 2 `caf69719…ac11`.

`git diff --stat 6efc355 5c9ab0b` touches only `packages/evals/`, `tooling/test/evals-custody.test.mjs` and the records. Every other cited file is unchanged, so its line numbers stand.

## Review 1 and the rulings: each finding

1. **Applied.** `ledger-lines.md` now has two placeholders:
   - `<stamp>` (`date -u +%FT%TZ`) for the plan-extensions timestamp, the "line of <stamp>" citation in T92's note, and `updatedAt`;
   - `<date>` (`+%F`) for the PHASE LOG line, the `> Amended` note and the reviews directory.
2. **Adjusted, on the landed fact.** T92's partial kit already runs `VERIFIER_CASES` in S3 (`packages/evals/test/kit.ts:20`). T92's note on D-T91-5 says T92's part is met, and that T94's and T100's parts remain.
   - So D-T91-5 owes T92a nothing, and it needs no routing note. The contract's deliverable 5 says so, and AC6 says T92a does not touch it.
   - T92's note on D-T86-2 names T92a ("this row's close are T92a's (D-T92-4)"), so it needs no coordinator note either (ruling 0, point 2).
   - `ledger-lines.md` §7 now records that no DEFERRALS note is needed at insert. Lines §2 and §3 say the rows route their items through T92's own records.
3. **Applied.** The adopter's checks add "each trial has exactly one recorded outcome per scorer, scored or not-scorable". AC2 and AC3 carry it too.
4. **Adjusted, to the second option.** The landed case lists take no context: each `run()` builds its own `world()` over stand-ins (`runner-cases.ts:46–50`, `identity-cases.ts:60–64`, `verifier-cases.ts:362–366`). `KitContext`'s seams are `LoopSeams` (`packages/testkit/src/loop.ts:54–62`: model, sink, reader, exec, decisions, meter, scorer), with no `engine`, `open`, `datasets` or `verifier`. So the runner, and with it `IDENTITY_CASES`, cannot run over the hook's context.
   - S6 maps no case list. Instead, `live` holds `lv01.` scenarios that read the hook's `KitContext`, never a fresh fixture or a stand-in, and the ADR records how each reads it, for T101.
   - At least one scenario scores the leg's own run through `ctx.seams.scorer`, the sandboxed verifier in the composed run. It uses T86's `createMeasurement` over the context's `reader` and `sink`, which is `score.ts`'s shape over the live seams.
   - AC5 closes REQ-ARCH-1501's part through S6 under the leg's hook, and REQ-EVAL-501's part on T101's composed run.
   - The evidence that S6 is the leg's is T106's AC2 (`110_T106__lv-11-local-runner-pipeline.md:39`: "S6 stages are evidenced by their own legs (T101, T107)").
5. **Applied.** Deliverable 3 adds the hand-rolled custody stand-in: a `keyed-content@1` `ContentRef` with an `hmac-sha256:` digest and the store's scope as origin (`runner.ts:194–199`), or the runner refuses `task_not_in_custody` (:290–299). It has no `keystore` import. The stop rule names "(such as `keystore` for custody)".
   - Adjusted: the adopter needs no stand-in of its own, because T92's `world()` already carries one (`runner-support.ts:126–130`).
6. **Applied.** S4's rule for a key with one valid C0 value cites the keystore kit, `constructs` at `kit.ts:68–71` and the cases at :88–89, and names `runner` as that key.
   - Adjusted: with ADR-291 landed, S4 now names the six keys (decision 10) and likely observations for each.
   - `policy` is optional: it takes a case if kept, else a reason.
   - `RUNNER_LIMITS.replicates` is read as taking no limit case.
7. **Met by T92 ruling 2.** The factory binds the engine only at the first subject start (`runner.ts:264`). `credential` is a function seam, and `evals.runner.plain-library` runs `checkPlainLibrary` (ADR-291 decision 10). The stop rule keeps a guard case, citing ruling 2.
8. **Applied.** T92 has landed, so the T92 clauses are now taken from `docs/build/pr/T92.md`, ADR-291 and DEFERRALS at 5c9ab0b, not predicted.
   - `ledger-lines.md` keeps the re-confirm exception ("re-confirms each clause … and amends any clause that differs").
   - The moved-items row is named: D-T92-4.
   - T92's PR (#115), its close (5c9ab0b), its size (about 2,398) and ADR-291 are filled. Only `<stamp>`, `<date>` and `<rounds>` remain.
9. **Applied, with a new budget proposal.** The re-estimate comes to about 1,250–1,600 raw, centre near 1,400:
   - T92 ran about 76% over its plan check (2,398 against 1,360), and that overrun on 750 gives about 1,320;
   - bottom-up, the kit grows about 170, the kit test is about 140, the adopter about 100, the README about 330, the docs test about 170, and the example about 450–550.
   - The example is large because it must hand-roll the store and placements that `runner-support.ts` takes from testkit's fake ledger and exec (`runner-support.ts:43`; that file is 398 lines with them).
   - The proposed budget is **900, read at up to 1.75×, about 1,575**. That reverses ruling 0, point 5 (800, about 1,400), which now sits at the centre, so the first cut would likely fire.
   - Cut order: first `local-task.ts`, about 450–550. AC3, AC4's example clause and deliverable 5's D-T86-2 example item are then restated, with that item still owed, and D-T86-2 and D-T92-4 take notes and do not flip. No second cut is proposed.
10. **Applied.** Three wording changes:
    - "using no comma";
    - the glossary list now starts "Among its rules (`lint.mjs:34–147`)", with the unqualified-id rule (:106–111), "artefact", "trace store" and "planning ledger";
    - "Each `evals` name the page gives".

**The lines ruling 0 changes:**
- **Notes' alternative** is replaced by "The construction is the runner, by T92a ruling 0, point 1. The alternative, keeping `createMeasurement`, was rejected."
- **The date rule** now reads "A close on 2026-11-28, or on any date the row then holds, writes 'met, not flipped'". It covers D-T92-4 as well, which was opened on 2026-11-28, and "a row opened and closed on the same UTC date cannot flip" (chain notes, "Records").
- **`ledger-lines.md` §2 and §3** name the D-T86-2 resolution: T92's note routes it, so there is no coordinator note.

## Choices that changed with T92's landing

- **Construction.** `createLocalTaskRunner`, with `required` set to the schema's six required keys (`runner.ts:153–171`) and the eight `SEAMS` (:172–181). Refusals are `config_invalid` at `["config", …]` and `seam_missing` at `["deps", <seam>]` (`packages/contracts/src/factory.ts:49–84`).
- **Synchronous deps.** `StandaloneKit.deps` is synchronous (`testkit/src/kit.ts:113`), but `world()` is async (`runner-support.ts:217`). So the kit takes construction-only deps from one world built when the module loads, and each run builds its own. This is a new hint.
- **S3.** T92 wired all four lists (`kit.ts:20`, `SCENARIOS`), so T92a wires none (ruling 0, point 3) and adds only `evals.measurement.construction` and `s3.teardown`.
- **Deferrals.** T92a closes D-T86-2 and D-T92-4 under the same date rule.

## The five questions (updated)

1. **The kit's stages.**
   - Construction is the runner, and T86's refusals become an S3 case.
   - S2 is the adopter over `world()`.
   - S3 runs `SCENARIOS`, all four lists, already wired by T92.
   - S4 has one knob per ADR-291 key, with `runner` observed by refusal.
   - S6 holds `lv01.` scenarios over the hook's `KitContext`.
   - The kit test asserts S0–S4 passed, `summary.required` with S6, and `blocked`.
2. **What the checks read.**
   - krn-221 reads `evals` blocked only by S6's `live-leg-not-run`, with S0–S4 passed and a digest plan (`standalone.mjs:463–491`, :505–529). It stays `kit-not-run` overall (:613–619).
   - arch-901 and R9 read pass. T92's PR records this as today's reading, with `plan-not-kernel-free` until T92a.
3. **The adoption example.** `local-task.ts` hand-rolls:
   - an `Engine` (`seams.ts:25–34`) bound as `engineClient(engine.bind(credential()))`;
   - a custody stand-in;
   - a sealing store, a `wake` hint, `open` and a verifier placement.

   It has no `testkit`, `keystore` or `node:` import. `score.ts`'s `adopt` awaits it. R9's `exampleImports` follows the relative import (`examples.mjs:24–47`), so the row stays `contracts;evals`.
4. **The docs page.** A new `packages/evals/README.md` covers T86, T91, T92 and T92a, in `verify`'s and `strategies`' docs-test form:
   - the adopter verbatim and both example files;
   - claims at most `fixture-verified`;
   - the owed legs: LV-01 (T101, T121), HOST-01s, G0-01t, LV-09 (T118) and CI-11a (T106, T121);
   - "the identity closure" as the record's name;
   - the glossary lint and `scanPublishedText`.
5. **D-T86-2.** Deliverables 1–4 meet it, with D-T92-4 alongside.
   - The row holds 2026-11-28 (T91's and T92's notes, `DEFERRALS.md:443`), and D-T92-4 was opened on 2026-11-28 (:491).
   - So a T92a close on 2026-11-28 writes "met, not flipped", and a later close flips both.
   - Correction to START: the row never held 2026-11-27.

## Requirement-index form

Form A, as before: the index keeps all three ids at T92. T92a stamps REQ-ARCH-1501 and REQ-EVAL-501 as parts, and the two reqindex warnings fall on its file (`ledger-lines.md` §8). The `## Requirement IDs` section names only those two ids, so no third warning arises.

## Validator run (revision 1)

The run used a fresh `mktemp -d` under the scratch directory, holding `git -C /Users/stevenvitali/Heniochos archive 5c9ab0b`, with TMPDIR and `--json` inside it. The directory was deleted afterwards.

| run | exit | violations | warnings |
|---|---|---|---|
| baseline, unmodified | 0 | 0 | 44, equal line for line to `accepted-warnings.txt` |
| drafts applied (see below) | 0 | 0 | 46: the 44 plus exactly the two `reqindex` lines; no `ledger` warning |

The drafts applied:
- the contract;
- the chain row after row 93;
- the plan-extensions line;
- T92's note;
- `nextTicket` T93 → T92a, and `updatedAt`;
- the PHASE LOG line, filled with the real `date -u` stamp at 2026-11-28T01:59:20Z and `two`.

Also measured:
- the PHASE LOG line is 1,702 bytes filled, under the 2 KiB limit;
- the plan-extensions line is 4,131 bytes. The manifest sets no limit, and recent lines run 2–4 KB.

History mode (`--staged`) was not run, because the archive has no git history.

## Points for the coordinator

1. **The budget:** 900, read at up to 1.75×, about 1,575, against ruling 0's 800 (about 1,400). The re-estimate's centre is about 1,400. At 800 the first cut, the example, would likely fire.
2. **S6's form:** `lv01.` scenarios that score the leg's own run through `ctx.seams.scorer`. The live-hook contract is an inference from T106 AC2 and `KitContext`'s shape. T101's contract names no kit hook, so T101's worker must supply `LiveLeg.context()` with the composed run's seams. The ADR records the reading for T101.
3. **AC5's split:** REQ-ARCH-1501's part closes on S6, and REQ-EVAL-501's part on T101's composed run. That second part sits beside D-T92-1's evidence for T92's part.
4. **D-T92-4:** T92a closes it with D-T86-2. Both obey the date rule, so a close on 2026-11-28 writes "met, not flipped" on both.
