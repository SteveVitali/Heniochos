# ADR-284: The strategies part: tool-loop and verify-retry over the completion gate, and selection by data

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T88
- **Requirement ids:** REQ-DX-111, REQ-KRN-106, REQ-KRN-107, REQ-KRN-108, REQ-KRN-110
- **Spec:** §9.5 (rows 2933–2937, the part table and its section text); §3.4.2 and `leg-amendments-r1.csv`:2 (HOST-01h); K1 §4 (K1:470–656, rows K1:1412–1416), K1 §6.3 rows 11 and 18 and its state diagram (K1:593); U1:1367; X1 `public-surface-joins.csv`:32 (the census row)

## Context

T88 ships the `strategies` part on T13's `ControlStrategy` contract (ADR-071), which it does not change. Two of its seams were fixed by earlier tickets. The kernel already records `kernel.strategy.bound` with `{ id, version, family, knobsHash, knobs }`, where `knobsHash` is the digest of the binding's knob values (T51, `strategyBody`). It already checks a strategy's declared requirements at admission (T64), and it admits declared validators only with the completion gate bound (T87a). The `validate` directive stays unbound at C0, so `verify-retry` works through the gate's `retry` feedback (ADR-282 decision 9; D-T87-2). The coordinator's ruling 1 for T88 (`docs/planning/work/_coordinator/2026-11-27-T88-ruling-1.txt`, SHA256 d999857397ac2678059ecedcadddae92b259a03cd7c930461e34791c555b6691) accepted two readings, the second with a guard.

## Decision

1. **The package.** `@heniochos/strategies` 0.1.0 is private, with graph row 32 (core, Harness, `standalone-required`, C0). Its only dependency is the `contracts` peer `^0.32.0`, with a `testkit` dev edge at `workspace:*`. It follows T21's template, and importing it does nothing. Its exports follow the census row's `toolLoop` and `verifyRetry`. No strategy imports the kernel. The kernel's row 33 gains no `strategies` edge: a composition hands the kernel the selected strategy as `deps.strategy` and the binding as the definition's `strategy`.
2. **`toolLoop`** (`@heniochos/strategies#ToolLoop`, 0.1.0, family `tool-loop`) follows K1 §4.4.
   - It dispatches every call a step proposed (`calls` 1 to n, capped at `ledger.step.closed@1`'s 4,096).
   - It steps again after a truncated step or a step that ended `error`.
   - It ends the turn when a step proposes none: `finish` with `answered`, or `yield_turn` under the knob `onFinal: "yield"`.
   - The kernel keeps the observation's `last` across a dispatch-free finish and across turns. So the state folds `ledger.turn.opened` (clearing it on `ledger.step.opened`), and a fresh turn steps first.
   - It requires `tools: "non-exec"`, T13's spelling of K1's `any`.
3. **`withVerification(inner, { id, version?, validator? })`** is the C0 combinator, and `verifyRetry` (`@heniochos/strategies#VerifyRetry`, 0.1.0, family `verify-retry`) is `toolLoop` inside it.
   - Its knobs are the inner strategy's plus `maxRounds` (1 to 64, default 3). An inner strategy that already declares `maxRounds` is refused `knob_conflict`.
   - It requires the inner strategy's requirements plus one declared validator, `TASK_VALIDATORS` (`task-contract`). That validator stands for the task contract's required validators, which the gate runs, so the kernel admits the strategy only with `deps.completion` bound.
   - The inner `finish` becomes `finish` with `submitted`.
   - Its state folds each committed `verify.task.verdict`. A `retry` or `escalate` decision counts a failed round, and the latest decision is kept.
   - When the observation carries `validations` (the gate's feedback, rebuilt from committed verdicts, T87a) and the latest decision is `retry`, it decides one of two things:
     - a repair `model_step` whose purpose is `retry`, while the failed rounds are at most `repairRounds(maxRounds)` (contracts' count convention, which counts the initial round);
     - otherwise `give_up`, with the code `verification_failed` under a part-local schema `heniochos/strategies/give-up@1`, whose digest is that of its code list. This follows `verify`'s `judged` precedent, and there is no committed schema.
   - After the first failed round, every model step it emits carries purpose `retry`, so the repair rounds are their own cost line (K1:558).
   - After an allow whose admission was refused, the strategy submits again, and that is not a failed round. After an escalation, the next turn's first step is a repair.
   - It never emits `validate`, which closes D-T87-2's work.
4. **Which bound ends the rounds** (ruling 1, reading 2, with its guard). The task contract's `maxRounds` bounds the gate's rounds, and the knob bounds the strategy's.
   - When the knob is at least the contract's rounds, the gate fires first: its final `block` ends the run `failed/verification_failed`, K1's row 18. This is the main path. `tooling/test/strategies-kernel.test.mjs` holds it over T87's real gate with the two bounds equal, and the run never ends `failed/strategy_gave_up`.
   - When the knob is smaller, the strategy fires first, after the knob's failed rounds: `give_up` ends the run `failed/strategy_gave_up`, K1's row 11 as the kernel maps a give-up today, with the error class `verification_failed`. This is only a fallback.
   - K1:593's `exhausted --> give_up → failed/verification_failed` is read at C0 as the gate's block (for REC.2).
5. **Knobs.** Each knob is a `KnobSpec` whose schema holds its bounds, with its default, its observable effect and its effect test, named for the kit's S4 case:
   - `onFinal`: `ledger.turn.closed`'s `directive`;
   - `maxRounds`: `ledger.step.opened`'s and `ledger.turn.closed`'s `directive`.

   A strategy reads its knobs only through `readStrategyKnobs`. The registered readers (`knobRegistration`) hand on a value only when that knob's own schema accepts it, through contracts' one validator (SD-154). An undeclared knob or a refused value throws `RefusedError` from `init` (`knob_unknown`, `knob_value_invalid`), never a silent default. A composition that bypasses selection therefore gets the kernel's `strategy_fault`.
6. **K1's `feedback` knob is not declared at C0** (ruling 1, reading 1). The knob chooses between the verifier's output and a summary of it. A strategy holds no content port: `fresh` needs a content reference, and a summary needs a span of the run's own event references, which the composed projection resolves. A knob with no reader and no effect would break AC3's rule. D-T88-4 hands the knob to the slice that gives a strategy a content port.
7. **Selection by data** (REQ-KRN-107, REQ-KRN-108). `selectStrategy(binding, catalogue = STRATEGIES)` returns the strategy with the binding's id and version, and the binding with every declared knob resolved (`readKnobs` over the registration). It refuses `strategy_unknown`, `strategy_version_mismatch` (an exact match at C0), `knob_unknown` and `knob_value_invalid`. A host builds its run from both values, so the kernel's existing `knobsHash` is the hash of resolved values with no kernel change, and swapping strategies changes the binding alone.
8. **The published conformance fixtures** are a TypeScript data module in the kit, `test/fixtures/strategies.fixture.ts` (T20's rule). Each fixture is a binding, then recorded facts and observations, each with the directive it must give. The module also holds the interpreter checklist. The kit's S3 replays each fixture and checks every directive, and S4 replays two of them under each knob value. At C0, "published" means committed and run by the kit and the docs page. Shipping the fixtures in the tarball for third-party strategies is AC-K1-10's public layer, at C1.
9. **The kit.** The configuration is the binding flattened (`strategy` and the knob values), and the construction is `selectStrategy`. S4's cases are `strategy` (the swap by data), `onFinal` and `maxRounds`. krn-221 runs the one member kit, `packages/strategies/test/kit.ts`, and reads `strategies` passed S0–S4 with a digest-bound plan, because the example is kernel-free.

## Consequences

- No kernel or `contracts` file changes, no kind is stated, and no other version moves. The lockfile gains only the importer.
- `arch-901` and R9 read `strategies` pass. With `strategies` landed, every C0 `standalone-required` part has landed.
- **Commands need a command-requiring strategy.** The kernel gives a permit's `ExecHandle` only to a strategy that declares `tools: "exec"` (T64a; ADR-221). So a run of `toolLoop` or `verifyRetry`, which declare `non-exec` (K1's `any`), is offered no command path. A coding composition (T94, the reference default `verify-retry` around `tool-loop`) needs a strategy that declares `exec`, under an id of its own, or REC.2's ruling on the kernel's rule. D-T88-5 records it.
- **For REC.2:**
  - K1:593 read as the gate's block;
  - `feedback` not declared;
  - the fixtures not packaged;
  - the give-up reason's part-local schema;
  - an escalation counted as a failed round;
  - the `retry` purpose shared between the kernel's re-attempts and the strategy's repair steps, so the two cost lines are one;
  - the declared validator naming the task contract rather than an instance;
  - the exact version match;
  - the `non-exec` exec path above.

## Alternatives considered

- **Bind `validate` with its own ADR.** Rejected: that is a kernel change under START rule 3, and the gate's `retry` feedback already delivers the outcomes (D-T87-2).
- **The strategy re-applies the pass rule from `validations`.** Rejected: an outcome record carries no threshold or direction. The pass rule is T87's (`passes` over the scorer declaration), and its decision reaches the strategy as the committed task verdict.
- **Delegate the repair to the inner strategy.** Rejected: after a `retry`, the kernel's `last` is still the finished step's, so `tool-loop` would finish again at once. The combinator decides the repair step itself.
- **`maxRounds` only from the task contract.** Rejected: K1 declares the knob. It also bounds a composition whose contract allows more rounds than the strategy should spend, and its effect test shows it.
- **Declare `tools: "exec"` on `toolLoop`.** Rejected: every `tool-loop` run, coding or not, would then need the sandbox probe, against K1's `any`.

## Revisit trigger

- T94's coding composition needs a command path from a C0 strategy (D-T88-5).
- A slice gives strategies a content port (D-T88-4's `feedback`).
- REC.2 rules on K1:593's give-up mapping, or the kernel maps a strategy's give-up to `failed/verification_failed`.
- A C1 family lands (`plan-execute`, `state-graph`, `code-mode`), or third-party strategies need the fixtures packaged (AC-K1-10).
