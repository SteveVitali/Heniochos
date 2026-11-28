# ADR-294: The coding definition's verification binding, its pairing at compile, the conversation definition and the sdk docs page

- **Status:** Accepted
- **Date:** 2026-11-28
- **Ticket:** T93a
- **Requirement ids:** REQ-DX-303 whole, and REQ-DX-305's docs part, at fixture layer. REQ-DX-303's LV-01 leg is D-T93a-1; REQ-DX-305's leg stays D-T93-1's
- **Spec:** §12.1 (the product defaults live in the reference agent and `sdk`), §12.6 (`sdk` is a composition of re-exports; a hook it needs becomes a typed public seam). Anchors re-confirmed at build time: U2:150–182 (the binding list :152, the completion contract :154, the A3 overlay :156, the profile table :158–170, the debt records :174–181), U2:725 and :727.

## Context

T93's contract held these items. They land here by the coordinator's ruling 1 for T93 of 2026-11-28 (`docs/planning/work/_coordinator/2026-11-28-T93-ruling-1.txt`, SHA256 53fa741423cc01a5ed9545e73151b2960fefaa9bc9f7bf44b6b234caa4b73944; D-T93-3): T93's deliverable 2 (the verification binding, with its package test and the tooling run test over `commandWorld`), deliverable 5 (the `sdk` docs section and its docs test), AC2, AC5 and AC6's row for REQ-DX-303. The refusal at compile and the conversation definition follow T93a's ruling 0 (`docs/planning/work/_coordinator/2026-11-28-T93a-ruling-0.txt`, SHA256 db00da161e8a84a0c688badb14b8101ff23650aa57c72307f1de59ad45b67a33).

T93 landed the definition as data (ADR-293). Decision 12 names what this ticket builds on, and all of those names are present and behave as that ADR states: `referenceCodingDefinition`, with the definition's `strategy` and `verify.stopOn`; the `tests-pass` component in `CODING_COMPONENTS`; `CODING_VALUES.repair.maxRounds`; and `ABLATE_VALIDATOR.verify`. None of them changed. `sdk`'s `verify`, `strategies` and `compose` edges are in graph row 52 and in its `package.json`. It has no `kernel` edge. verify's `createCompletionGate` constructs without calling any seam, so the stop rule did not fire.

## Decision

1. **The exports, classed for T94's AC1.** All are under `packages/sdk/src/defaults/` and re-exported from `src/index.ts`.

   | export | file | class |
   |---|---|---|
   | `VERIFICATION_POLICIES` | `task.ts` | definition data |
   | `CodingTaskFields` | `task.ts` | assembly code (the binding's input type) |
   | `bindCodingTask` | `task.ts` | assembly code |
   | `pairCompletionGate` | `completion.ts` | assembly code |
   | `CompiledDefinition`, `CompletionInputs`, `CompletionGateFactory` | `completion.ts` | assembly code (types) |
   | `CONVERSATION_DEFINITION` | `conversation.ts` | definition data |
   | `ConversationDefinition`, `referenceConversationDefinition` | `conversation.ts` | definition data |

   `sdk` is 0.1.1. The semver gate sizes the change minor (ten `export-added`), and the package stays private with no dependent. Its first form added internal declarations: the `Requirement` alias, and a second `name` and `version` member pair that renamed T93's internal keys. The gate sized that form major. The landed form inlines the requirement type and gives `CONVERSATION_DEFINITION` its interface's `Pick`, so no internal declaration changes.

2. **The task binding (REQ-DX-303).** `bindCodingTask(definition, config, fields)` takes three inputs:
   - the published verified definition, which fixes the instance it stops on (`verify.stopOn`), that instance's component and the strategy;
   - the task's `TestCommandConfig`;
   - the task's own fields, which a composition captures: id, revision, author, instruction, workspace scope, aggregation reference, and the requirement's id, statement, predicate, evidence and coverage.

   It returns a frozen `TaskContract`:
   - One requirement. Its oracle is computed from the configuration as `tooling/test/verify-run.mjs` does: kind `TEST_COMMAND_KIND`, the configuration's version and implementation digest, the configuration's digest and its instance. The package test holds this equal to the binding verify's `createTestCommand` derives. The kind and version are checked against `tests-pass`'s, and `implDigest` is the configuration's until T94 binds the release's (ADR-293 decision 5).
   - `acceptance` `{ required: [that id], mode: "all", class: "verified" }`, and `binding.stopOn` naming that instance alone.
   - `maxRounds`, the value `selectStrategy` resolves for the definition's strategy. The binding has no rounds input of its own, so the task and the strategy cannot disagree. It equals `CODING_VALUES.repair.maxRounds` (3) for the published definition, and follows the knob when it changes.
   - **U2:154's policies as data.** `VERIFICATION_POLICIES` is `{ onFail: "retry", onNotScorable: "block" }`, cited to U2:154 ("A failing test allows at most two repair rounds after the first test; an errored/not-scorable validator blocks completion with `verification_unavailable`"). The requirement carries both, and `checkValidator` requires the validator to carry them too.

   `verify-retry` declares only `task-contract` (`TASK_VALIDATORS`), so it requests no validator absent from the contract. The argv sits outside the plan digest: it enters the oracle identity as the configuration's digest. Two configurations that differ only in argv give one plan digest and two contract identities (AC1).

3. **The binding's refusals.** Each is `RefusedError("sdk", …)` with the construction convention's `config_invalid`, thrown before anything is compiled:
   - no configuration: `["config"]` (variant (d); U2:154's headless "refuses admission when the test command is missing");
   - a differing `instance`, `version`, `onFail` or `validator.onNotScorable`: `["config", "instance"]`, `["config", "version"]`, `["config", "onFail"]` and `["config", "validator", "onNotScorable"]`;
   - a definition that stops on no validator, as the conversation definition and A3 do: `["definition", "verify", "stopOn"]`;
   - a stopped-on instance that is not the plan's test command: `["definition", "verify"]`;
   - a strategy that declares a validator other than the task contract's, or resolves no `maxRounds` (`tool-loop`): `["definition", "strategy"]`;
   - a strategy binding `selectStrategy` refuses: `["definition", "strategy", …its path]`;
   - a configuration with no canonical form: `["config"]`.

4. **The pairing at compile.** Compiling a definition means compose's `toPlan`, `createPlanBinder(...).bind` and `assemble`, then `pairCompletionGate(definition, { run, assembly }, inputs)`.
   - For a strategy that declares validators, `pairCompletionGate` first refuses a task whose class is not `verified` (variant (f): `sdk/config_invalid` at `["config", "task", "acceptance", "class"]`). Unrefused, verify's constructor would accept that contract, because it pairs no requirement, and the run would complete `{ required: false, status: "not-run" }`.
   - It then constructs `createCompletionGate` once, over the task, `validatorsFromAssembly(assembly)[0]`, the bound plan's run and the caller's `snapshot`, `history`, `clock` and `limits`, before it returns the per-run factory. That construction calls no seam.
   - The factory builds each run's gate from the same task and validator, adding the kernel's head reader. Its type, `CompletionGateFactory`, is structural over `contracts` and `verify` types, so `sdk` imports nothing from the kernel. It is the kernel's `deps.completion`, and the tooling run test passes it to `createKernelFromAssembly`.
   - For a strategy that declares none (`tool-loop`), the pairing returns no factory, and it refuses a task given to it (`config_invalid` at `["config", "task"]`).

   The variants each change the published definition once:
   - (a) `tests-pass` removed: `verify/validator_missing` at `["deps", "validator"]`;
   - (b) a validator that is not the contract's exact oracle, by configuration digest, version or implementation digest: `verify/oracle_mismatch` at `["oracle"]`;
   - (c) the required set emptied with the class still `verified`: `verify/task_invalid` at `["config", "task", "acceptance", "required"]`, from `verify/required_empty`;
   - (d) no configuration: the binding's refusal (decision 3);
   - (e) the gate unbound under `verify-retry`: the kernel's own `refused/unsupported_requirement` at `["strategy", "requires", "validators"]`, at admission, held by `packages/kernel/test/completion.test.ts` ("admits a strategy that declares a validator only with the gate bound"); this ticket adds no test for it;
   - (f) reclassed `unverified`: above.

   None is a new code.

   **Why a gate built lazily is not a refusal.** A gate built only inside the kernel's factory turns each variant into a run that starts, calls the model and ends `failed/verification_unavailable` (errorClass `gate_threw`) at its first finish. A mutant that drops the construction at compile fails variant (a)'s case.

5. **The validator binding before a run opens, for T94 (D-T87a-6).** The constructor reads the validator's `binding` at compile. verify's test command derives it from its configuration (`test-command.ts`), but `createTestCommand` checks every seam first, and its seams are the run's. A composition's validator filler must therefore answer `binding` before any run opens.
   - `sdk`'s `src` uses no stand-in seam. Deliverable 1 computes the oracle from the configuration.
   - The tooling harness's `earlyBinding` option derives the binding through `createTestCommand` over seams no run has opened, none of them called.
   - The seams the pairing takes from its caller are `snapshot`, `history`, `clock` and `limits`. The validator's own seams (its effect gate, decision context, `ExecHandle`, fence, budget, proposal and capture) stay the composition's.

6. **The conversation definition.** `referenceConversationDefinition({ model })` is `reference-conversation` 0.1.0. It is data over T93's definition: the same `RunSettings`, mode, debt records and plan bindings, and every component except two. `tests-pass` is removed, and `control` is rebound to `toolLoop` through T93's `strategyComponent`, as A3 does, so the kernel's strategy binding is its slot's filler. Its `verify.stopOn` is `[]`, and it binds no task contract and no gate.
   - **Its identity is its own, apart from A3's,** and its plan digest differs from A3's. A3's resolved plan records its overlay, while the conversation definition has no overlay. The two plans resolve to the same instances. This is sound because the label is the terminal's `verification`, not the digest (coordinator ruling 1 for T93a's worker, fact 1).

7. **The two labels.** The label is the `completed` terminal's `verification`.
   - **Verified:** a run of the coding definition completes only on a demonstrated pass, `{ required: true, status: "passed" }`, with reason `submitted`, and its verdicts are committed before the terminal.
   - **Unverified:** a run of the conversation definition completes `{ required: false, status: "not-run" }`, with reason `answered`, and no `verify.*` record is on it.

   The schema admits `required: true` only with `passed`. At C0 a turn close carries no verification member, so the label is the run's.

8. **The harness options** (ADR-289's form; each absent by default, and the existing tests over both harnesses pass unchanged):
   - `commandWorld`'s `completion` also takes a function of the compile, `{ run, assembly, history, clock }` (the bound plan's run, the assembly, and the world's reader and stepped clock that the default factory binds). It is called once when the world is built, so its refusals come before any run. The factory it returns is bound, and none is bound when it returns `undefined`.
   - `codingWorld`'s `config` is a function over its fixed test-command configuration, which the test uses to carry U2:154's policies.
   - `codingWorld`'s `earlyBinding` is decision 5's option.
   - `codingWorld`'s `completion` function also receives the world's `config`.

   The tooling run test, `tooling/test/sdk-verification.test.mjs`, has three runs:
   - the verified run: the test fails, the file is edited, the test passes, and two task verdicts, `retry` then `allow`, are committed before the terminal;
   - the conversation run: the pairing gives no gate;
   - the rounds run: `failed/verification_failed` after `maxRounds` task verdicts. With the contract's rounds one above the strategy's, the run ends `failed/strategy_gave_up` instead.

9. **The docs page.** `packages/sdk/README.md` is created with the default definition's section: its components, run settings, every value with its source and debt record, the three debt records with U2:181's fields and calibration obligations, the safety defaults, the overlays, the verification binding with its refusal table, and the conversation definition with the two labels.
   - The section's tables were written from the data, and `test/docs.test.ts` reads every value, debt record, component and overlay from `sdk`'s exports. So the page cannot omit one, and the test pins no literal.
   - The snippet is `test/compile.snippet.ts`, shown as it is. The docs test runs it, to the plan digest `toPlan` gives over the exported definition and to a task that passes `bindTaskContract`.
   - Each claim names its layer in BM-STATUS-01's words, none above `fixture-verified`, and the claims name the owed legs: REQ-DX-303, -305 and -307 on LV-01 (T101, then T121), and REQ-POS-508 on LV-03 (T102, then T121).
   - The page passes the glossary lint and the published-text scan, and carries the neutral phrase.

10. **REQ-DX-305's split.** T93's part is AC1's values, digests, debt records and overlays (D-T93-1's leg). This ticket's part is the docs section, which opens no leg row of its own, because its LV-01 leg is D-T93-1's.

11. **What T94 binds:**
    - `pairCompletionGate` as `deps.completion` on the composed run, with the caller's seams, and a validator filler that answers `binding` before any run opens;
    - no gate for the conversation definition;
    - the census of both shipped definitions;
    - the rest of the page.

    T95 and T96 own the onboarding (the test argv asked for, or the conversation definition presented) and the headless refusal (D-T93a-2).

## Consequences

- A definition missing its required verification never starts a run: the refusal is typed and comes at compile. A conversation run cannot carry the verified label.
- `sdk` still adds no mechanism. Every refusal is verify's, the kernel's or the construction convention's code, and the factory is verify's own constructor.
- These readings, where the spec and U2 are silent, are marked for REC.2 (D-T93a-3):
  1. The binding fixes the requirement's `trigger` to `pre-finish` and its `freshness` to `exact-generation`, the only C0 value.
  2. The definition-level refusal paths start at `["definition", …]`, beside the convention's `config` and `deps`.
  3. The pairing refuses a task given to a definition that declares no validator.
  4. A composition derives the validator's binding before a run opens. A `verify` export that derives a test command's binding from its configuration alone would remove the harness's unopened seams.
  5. The conversation definition carries the coding definition's debt records, AD-U2-03's repair rounds among them, though `tool-loop` binds no rounds.
  6. U2:154's turn-level `verification.not-run` has no C0 carrier, because no `turn*` schema has a verification member, so the label is the run's terminal (REQ-DX-306, T110).

## Alternatives considered

- **Building the gate only inside the kernel's factory.** It is simpler, but each variant would start a run and end `failed/verification_unavailable` at its first finish. T93a's ruling 0 rejects that.
- **Taking the policies from the configuration and marking U2:154 for REC.2.** The coordinator's ruling 1 for T93a's drafter rejected this, because the spec states the policies.
- **Defining the conversation definition as the base definition with the A3 overlay applied.** Its digest would then equal A3's, and it would be A3 by another name. A definition of its own keeps the identities apart.
- **A rounds input on the binding.** It would let a caller make the task's rounds and the strategy's disagree. The rounds run shows what that does.
- **Deriving the oracle in `src` through `createTestCommand` over stand-in seams.** The contract forbids it, so `src` uses no stand-in seam.

## Revisit trigger

Reopen this when any of these happens:
- `verify` exports a binding derivation that needs no seam;
- the kernel or `contracts` gains a turn-level verification member;
- a second required predicate is admitted (C1);
- `tool-loop` or a new strategy declares a validator;
- T94's composed run finds the pairing's seams insufficient.
