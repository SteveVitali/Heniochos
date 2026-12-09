# @heniochos/sdk

The sdk composition's default definitions, as data. What it holds today is the reference coding definition, built from the parts' public exports: its plan, its run settings, its values with their debt records and calibration obligations, its ablation overlays, the binding of its verification task and completion gate, and the explicitly unverified conversation definition. It adds no mechanism. Every value is the defining part's own, every refusal is a part's or the construction convention's, and importing it has no side effect. It is a private composition package.

This package contains no third-party proprietary material.

## The default coding definition

`referenceCodingDefinition({ model })` returns the definition `CODING_DEFINITION` names, `reference-coding` 0.1.0, frozen: its run settings, its authority mode, its strategy binding (`verify-retry` around `tool-loop`), the validator instance it stops on (`verify.stopOn: ["tests-pass"]`), its plan and its debt records. The model is bound by reference.

### Components

The plan binds U2:152's components, each filling its slot under the kind its part exports (`CODING_COMPONENTS`):

| component | kind | slot | placement |
|---|---|---|---|
| `control` | `@heniochos/strategies#VerifyRetry` | `kernel/control-strategy@1` | `in-process` |
| `assemble` | `@heniochos/context#assemble` | `context/assemble@1` | `in-process` |
| `compact` | `@heniochos/context#compact.summarizeOldest` | `context/compact@1` | `in-process` |
| `coding-tools` | `@heniochos/tools#codingTools` | `tools/provider@1` | `in-process` |
| `output` | `@heniochos/tools#present` | `tools/output@1` | `in-process` |
| `instructions` | `@heniochos/instructions#compileInstructions` | `instructions/source@1` | `in-process` |
| `tests-pass` | `@heniochos/verify#testCommand` | `verify/validator@1` | `sandboxed-exec` |

The kernel's three decision slots keep their owners' defaults. At C0 the tools' repair-then-strict argument chain is the tools intake's own order, not a slot filler.

### Run settings and values

`CODING_SETTINGS` binds the `default@1` execution envelope by profile, `authority`'s confined workspace-write preset, and the macOS sandbox backend with network `none`. `CODING_MODE` is that preset, attended, under the standing read-only command rules (`READONLY_COMMAND_RULES`). Compiling the plan resolves the profile through `budget`'s resolver, so the execution envelope has no absent-field infinity.

`CODING_VALUES` holds every value the definition binds, each resolved from the part that defines it: the execution envelope is `budget`'s `default@1`, the compaction values are `context`'s knob defaults, and the repair rounds are `verify-retry`'s `maxRounds` default. Two values are U2's own provisional ones (U2:169), held in `U2_COMPACTION_VALUES`: `minSavingsTokens` 1024 and `stateBlockBudgetTokens` 4096. They are the only values typed into the definition. A changed value is a new definition version and a new plan digest.

| value | setting | from | debt record |
|---|---|---|---|
| `envelope.profile` | `"default@1"` | `budget` | AD-U2-01 |
| `envelope.budget.steps` | `100` | `budget` | AD-U2-01 |
| `envelope.budget.model_calls` | `150` | `budget` | AD-U2-01 |
| `envelope.budget.input_tokens` | `"not-enforced"` | `budget` | AD-U2-01 |
| `envelope.budget.output_tokens` | `"not-enforced"` | `budget` | AD-U2-01 |
| `envelope.budget.total_tokens` | `3000000` | `budget` | AD-U2-01 |
| `envelope.budget.cost_usd.coefficient` | `"200"` | `budget` | AD-U2-01 |
| `envelope.budget.cost_usd.scale` | `2` | `budget` | AD-U2-01 |
| `envelope.budget.turn_wall_ms` | `1800000` | `budget` | AD-U2-01 |
| `envelope.budget.run_wall_ms` | `"not-enforced"` | `budget` | AD-U2-01 |
| `envelope.budget.sandbox_ms` | `1200000` | `budget` | AD-U2-01 |
| `envelope.budget.tool_calls` | `300` | `budget` | AD-U2-01 |
| `envelope.budget.spawns` | `0` | `budget` | AD-U2-01 |
| `envelope.budget.recursion_depth` | `0` | `budget` | AD-U2-01 |
| `envelope.budget.ledger_events` | `"not-enforced"` | `budget` | AD-U2-01 |
| `envelope.onExhausted` | `"end"` | `budget` | AD-U2-01 |
| `envelope.guards.maxConsecutiveMalformed` | `3` | `budget` | AD-U2-01 |
| `envelope.guards.maxConsecutiveToolErrors` | `5` | `budget` | AD-U2-01 |
| `envelope.guards.maxIdenticalToolErrors` | `3` | `budget` | AD-U2-01 |
| `envelope.guards.noProgressMs` | `600000` | `budget` | AD-U2-01 |
| `envelope.guards.maxParallelCalls` | `4` | `budget` | AD-U2-01 |
| `envelope.timeouts.modelFirstChunkMs` | `60000` | `budget` | AD-U2-01 |
| `envelope.timeouts.modelCallMs` | `600000` | `budget` | AD-U2-01 |
| `envelope.timeouts.toolCallMs` | `120000` | `budget` | AD-U2-01 |
| `envelope.timeouts.stepMs` | `900000` | `budget` | AD-U2-01 |
| `envelope.timeouts.approvalDeadlineMs` | `900000` | `budget` | AD-U2-01 |
| `envelope.retry.retryable` | `["rate_limited","overloaded","transport","timeout"]` | `budget` | AD-U2-01 |
| `envelope.retry.maxAttempts` | `3` | `budget` | AD-U2-01 |
| `envelope.retry.backoff.initialMs` | `1000` | `budget` | AD-U2-01 |
| `envelope.retry.backoff.factor` | `2` | `budget` | AD-U2-01 |
| `envelope.retry.backoff.capMs` | `60000` | `budget` | AD-U2-01 |
| `envelope.retry.backoff.jitter` | `true` | `budget` | AD-U2-01 |
| `envelope.retry.backoff.honorRetryAfter` | `true` | `budget` | AD-U2-01 |
| `envelope.validation.maxRepairAttempts` | `1` | `budget` | AD-U2-01 |
| `envelope.steering.maxQueued` | `16` | `budget` | AD-U2-03 |
| `envelope.steering.followUpWhenIdle` | `true` | `budget` | AD-U2-01 |
| `envelope.streamRecovery` | `"retry_step"` | `budget` | AD-U2-01 |
| `compaction.trigger` | `"fraction"` | `context` | AD-U2-02 |
| `compaction.triggerFractionOfWindow` | `0.8` | `context` | AD-U2-02 |
| `compaction.reserve.share` | `0.15` | `context` | AD-U2-02 |
| `compaction.reserve.floorTokens` | `16000` | `context` | AD-U2-02 |
| `compaction.targetFractionOfWindow` | `0.45` | `context` | AD-U2-02 |
| `compaction.summaryMaxTokens` | `2000` | `context` | AD-U2-02 |
| `compaction.template.headings` | `["Goal","Constraints and Preferences","Progress","Key Decisions","Next Steps","Relevant Files","Critical Context"]` | `context` | AD-U2-02 |
| `compaction.maxSummaryAttempts` | `1` | `context` | AD-U2-02 |
| `compaction.keepRecent.tokens` | `20000` | `context` | AD-U2-02 |
| `compaction.keepRecent.maxFractionOfWindow` | `0.15` | `context` | AD-U2-02 |
| `compaction.stateCarrier` | `"immediate"` | `context` | AD-U2-02 |
| `compaction.maxCompactionsPerTurn` | `2` | `context` | AD-U2-02 |
| `compaction.minSavingsTokens` | `1024` | U2:169 | AD-U2-02 |
| `compaction.overflowAttempts` | `1` | `context` | AD-U2-02 |
| `compaction.overflowShrink` | `[0.7,0.5,0.35]` | `context` | AD-U2-02 |
| `compaction.stateBlockBudgetTokens` | `4096` | U2:169 | AD-U2-02 |
| `compaction.taskBudgetTokens` | `800` | `context` | AD-U2-02 |
| `compaction.principalBudgetTokens` | `1000` | `context` | AD-U2-02 |
| `compaction.maxPaths` | `100` | `context` | AD-U2-02 |
| `compaction.maxListedHandles` | `50` | `context` | AD-U2-02 |
| `repair.maxRounds` | `3` | `strategies` | AD-U2-03 |

### Debt records and calibration obligations

Every value is a useful bound, not a calibrated optimum, so `CODING_DEBT` covers each one with exactly one record, carrying U2:181's fields. Publishing a hypothesis does not satisfy its observation obligation.

#### AD-U2-01

- **Assumption** (`because: design-hypothesis`): All adopted K1 ceilings, guards and timeouts are useful bounds, not calibrated optima; the upstream proposal is kept to avoid unsupported tuning.
- **Sources:** U2:160–167, U2:176, K1 §5.11.
- **Predicate:** models `any`; capability facts: none.
- **Values:** the 36 rows the values table assigns to it, under profile `default@1` with digest `sha256:bfff9f7585abfb04ee0d517b2aa6ce1a7fd3fabc399ad3e14cb8594dedd4ad82`.
- **Re-check:** `onModelChange: true`, and at most every 90 days.
- **Calibration obligation:** owner L7 with X4, preserving E2's accepted design and history; readout: the distribution of each consumed dimension and the knob-effect cases on the coding trials; observation `OBS-K1-004`; revisit: on a model or profile change, and before the default profile freezes.

#### AD-U2-02

- **Assumption** (`because: design-hypothesis`): K2's compaction values preserve useful history; the 4096 state-block tokens and the 1024 minimum saving are U2's provisional values, not measurements.
- **Sources:** U2:168–169, U2:177, K2 §4.4, K2 §4.6.
- **Predicate:** models `any`; capability facts: `context-window`.
- **Values:** the 20 rows the values table assigns to it, under profile `reference-coding/compaction` with digest `sha256:03937c7d5f9d59351053d8ece872f437709e3cc9de5433d0d2915e57ac496e30`.
- **Re-check:** `onModelChange: true`, and at most every 90 days.
- **Calibration obligation:** owner L7 with X4; readout: an L7 fixture for every knob and a forced overflow, then X4's live compaction comparison before any public performance claim; revisit: a model, window or template change invalidates the evidence.

#### AD-U2-03

- **Assumption** (`because: design-hypothesis`): Two repair rounds after the first test and a 16-input steering queue bound useful interactive work.
- **Sources:** U2:154, U2:165, U2:178.
- **Predicate:** models `any`; capability facts: none.
- **Values:** the 2 rows the values table assigns to it, under profile `reference-coding/repair` with digest `sha256:6b282015ab2d58d4fc89e057810918ed801a863b9d9b33fd9b48c52e2ce49a75`.
- **Re-check:** `onModelChange: true`, and at most every 90 days.
- **Calibration obligation:** owner L7 with X4; readout: L7 effect tests plus X4 coding trials; the three verification attempts are charged as validation; revisit: before the public default freezes.

### Safety defaults

- **Zero spawns.** `default@1` binds spawns 0 and recursion depth 0, and `budget`'s guard refuses a spawn request with `spawn_refused`.
- **The sandbox is on,** with network `none`, and the command policy is not empty: the confined preset's one shell grant is in the workspace, the standing read-only command rules apply, and `authority`'s floor denies a push and a history rewrite under every preset.
- **No automated reviewer at C0.** Attended mediation gives human approvers only.

The package's API policy declares these defaults, so a change that loosens one sizes as breaking.

### Ablation overlays

`CODING_OVERLAYS` holds two overlays, each changing only what it names, over the one shared run settings:

- `ABLATE_COMPACTION`, `ablate-compaction` (cell A1), excludes `compact`.
- `ABLATE_VALIDATOR`, `ablate-validator` (cell A3), is U2:156's one compound treatment: it removes `tests-pass`, clears `verify.stopOn` and rebinds `control` to `toolLoop`.

A2, the edit-strategy knob, needs a tools knob that C0 does not declare, so it does not ship at C0.

## The verification binding

- **The task contract.** `bindCodingTask(definition, config, fields)` binds the run's task contract from the definition's `verify.stopOn`, its `tests-pass` component, the task's test-command configuration and the task's own fields. Its one requirement is required, with the class `verified`. Its exact oracle is the test command the configuration configures: the kind and version are `tests-pass`'s, the configuration digest is the configuration's, and the instance is the one `stopOn` names alone.
- **The task and the strategy agree by construction.** `maxRounds` is the strategy's resolved `maxRounds` knob (3: the first test and two repairs), and the binding has no rounds input of its own. `verify-retry` declares only the task contract's validators, so it requests no validator absent from the contract.
- **U2:154's policies, as data.** `VERIFICATION_POLICIES` holds them: a failing test is repaired (`onFail: "retry"`), and an errored or not-scorable validator blocks completion with `verification_unavailable` (`onNotScorable: "block"`).
- **The test argv sits outside the plan digest.** It enters the contract's oracle identity as the configuration's digest. Two configurations that differ only in their argv give one plan digest and two task identities.
- **The pairing at compile.** `pairCompletionGate(definition, compiled, inputs)` takes the bound plan's run and its assembly, and the gate's task, bounds, snapshot, history and clock from its caller. For a definition whose strategy declares validators, it constructs `verify`'s completion gate once, over the assembly's validator, before it returns the per-run factory, `CompletionGateFactory`, which the kernel takes as its completion seam. So a definition missing its required verification is refused before any run starts, and the validator's `binding` must be answered before a run opens. A definition whose strategy declares none gets no factory.

| refused | code | path |
|---|---|---|
| no test-command configuration | `sdk/config_invalid` | `["config"]` |
| a configuration whose instance, version, `onFail` or `validator.onNotScorable` is not the definition's | `sdk/config_invalid` | that member's own, such as `["config", "version"]` |
| a definition that stops on no validator | `sdk/config_invalid` | `["definition", "verify", "stopOn"]` |
| `tests-pass` removed from the plan | `verify/validator_missing` | `["deps", "validator"]` |
| a validator that is not the contract's exact oracle | `verify/oracle_mismatch` | `["oracle"]` |
| the contract's required set emptied | `verify/task_invalid` | `["config", "task", "acceptance", "required"]` |
| the contract reclassed `unverified` | `sdk/config_invalid` | `["config", "task", "acceptance", "class"]` |
| the gate left unbound under `verify-retry` | the kernel's `unsupported_requirement`, at admission | `["strategy", "requires", "validators"]` |

## The conversation definition and the two labels

`referenceConversationDefinition({ model })` returns the explicitly unverified conversation definition, `reference-conversation` 0.1.0 (`CONVERSATION_DEFINITION`). It keeps the coding definition's run settings, mode, debt records and every component except two: `tests-pass` is removed, and `control` is rebound to `toolLoop`, which declares no validator. Its `verify.stopOn` is empty, so it binds no task contract and no completion gate. Its identity is its own. Its plan digest differs from A3's, because A3's resolved plan records its overlay, while the two plans resolve to the same instances.

The label is the `completed` terminal's `verification` member, on the run's record:

- **Verified.** A run of the coding definition completes only on a demonstrated pass, `{ required: true, status: "passed" }`, with reason `submitted`, and its verdicts are committed before the terminal. A failing or unavailable verification ends `failed/verification_failed` or `failed/verification_unavailable`, never `completed`.
- **Unverified.** A run of the conversation definition completes `{ required: false, status: "not-run" }`, with reason `answered`, and no verification verdict is on its record.

The terminal's schema admits `required: true` only with `passed`, so no unverified run carries the verified label. The model's text is the result's content, never the label.

## Compiling the definition

This module compiles the definition to its plan digest and binds its verification task over a stand-in test-command configuration:

```ts
// The sdk docs page's snippet, shown there as it is (REQ-DX-305): it compiles the reference coding
// definition to its plan and plan digest through compose, with budget's resolver, and binds its
// verification task over a stand-in test-command configuration. `test/docs.test.ts` runs it.
import { resolveExecutionEnvelope } from "@heniochos/budget";
import { toPlan } from "@heniochos/compose";
import {
  type CodingTaskFields,
  VERIFICATION_POLICIES,
  bindCodingTask,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import type { TestCommandConfig } from "@heniochos/verify";

/** The model the definition binds, by reference. */
export const MODEL = { endpoint: "local-endpoint", model: "example-model" };
/** A stand-in test command for one task: its argv, its workspace, and U2:154's policies. */
const TESTS: TestCommandConfig = {
  instance: "tests-pass",
  version: "0.1.0",
  implDigest: `sha256:${"9".repeat(64)}`,
  argv: ["/usr/bin/make", "test"],
  cwd: "/workspace",
  timeoutMs: 30_000,
  receipt: { executed: "executed", failed: "failed" },
  minExecuted: 1,
  validator: {
    declaration: {
      scorer: { id: "@heniochos/verify#testCommand", version: "0.1.0" },
      scale: { kind: "binary" },
      direction: "higher",
      gating: true,
      threshold: true,
    },
    onNotScorable: VERIFICATION_POLICIES.onNotScorable,
  },
  onFail: VERIFICATION_POLICIES.onFail,
};

/** Compiles the definition to its plan digest, and binds the run's task contract from `fields`. */
export function compileReference(fields: CodingTaskFields) {
  const definition = referenceCodingDefinition({ model: MODEL });
  const compiled = toPlan(definition.plan, {
    resolveEnvelope: resolveExecutionEnvelope,
    production: true,
  });
  if (!compiled.ok) {
    throw new Error("the definition does not compile");
  }
  const task = bindCodingTask(definition, TESTS, fields);
  return { plan: compiled.value.plan, planDigest: compiled.value.planDigest, task };
}
```

## Claims and their evidence layers

Each claim names the layer its evidence reached. `engineered` means built and recorded in a decision record, with no case that runs it; `fixture-verified` means a passing case shows it over fixtures, stand-ins and synthetic model exchanges, on the real macOS sandbox backend where the claim says so. No claim here is above `fixture-verified`. The last column names the live check each claim still owes, by the spec's requirement id and the live-validation scenario it runs in, or says that nothing live is owed.

| claim | layer | evidence | the rest is owed to |
|---|---|---|---|
| The definition binds the `default@1` execution envelope and U2's compaction values, with versioned plan digests and a debt record for every value | fixture-verified | `test/definition.test.ts` | REQ-DX-305 on LV-01 |
| The definition admits zero spawns | fixture-verified | `test/safety.test.ts` | REQ-DX-307 on LV-01 |
| The sandbox is on with a non-empty command policy, and no automated reviewer is bound | fixture-verified | `test/safety.test.ts` | REQ-POS-508 on LV-03 |
| The verified definition binds a consistent task and strategy, and a definition missing its required verification is refused before any run | fixture-verified | `test/verification.test.ts` | REQ-DX-303 on LV-01 |
| A verified run completes only on a demonstrated pass, and an unverified conversation run is labelled apart | fixture-verified | `tooling/test/sdk-verification.test.mjs` | REQ-DX-303 on LV-01 |
| This page, its values and its snippet, as shown | fixture-verified | `test/docs.test.ts` | REQ-DX-305 on LV-01 |
