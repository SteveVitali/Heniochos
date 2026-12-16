# @heniochos/sdk

The sdk composition: the parts' default definitions as data, and the assembly code that runs them. It holds the reference coding definition, with its plan, run settings, values, debt records, ablation overlays and verification binding, and the explicitly unverified conversation definition. It assembles every part's public exports into one composition, `createLiveCoreComposition`, and starts, resumes, inspects and evaluates the reference coding run over it. It adds no mechanism: each namespace is its part's entry point itself, every other export is definition data or assembly code over the parts' exports, and importing the package has no side effect. It is a private composition package.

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

## What the package exports

Each namespace re-exports one entry point of a part, as the package's API report lists it:

| namespace | entry point |
|---|---|
| `contracts` | `@heniochos/contracts` |
| `contractsAuthority` | `@heniochos/contracts/authority` |
| `contractsCompose` | `@heniochos/contracts/compose` |
| `contractsCompute` | `@heniochos/contracts/compute` |
| `contractsCoordination` | `@heniochos/contracts/coordination` |
| `contractsEngine` | `@heniochos/contracts/engine` |
| `contractsHarness` | `@heniochos/contracts/harness` |
| `contractsMeasurement` | `@heniochos/contracts/measurement` |
| `contractsModel` | `@heniochos/contracts/model` |
| `contractsRun` | `@heniochos/contracts/run` |
| `authority` | `@heniochos/authority` |
| `budget` | `@heniochos/budget` |
| `compose` | `@heniochos/compose` |
| `context` | `@heniochos/context` |
| `deployment` | `@heniochos/deployment` |
| `documentsYaml` | `@heniochos/documents-yaml` |
| `effects` | `@heniochos/effects` |
| `effectsReplay` | `@heniochos/effects/replay` |
| `egress` | `@heniochos/egress` |
| `evals` | `@heniochos/evals` |
| `instructions` | `@heniochos/instructions` |
| `kernel` | `@heniochos/kernel` |
| `keystore` | `@heniochos/keystore` |
| `ledger` | `@heniochos/ledger` |
| `ledgerSqlite` | `@heniochos/ledger/sqlite` |
| `model` | `@heniochos/model` |
| `modelWire` | `@heniochos/model/wire` |
| `modelAisdk` | `@heniochos/model-aisdk` |
| `sandbox` | `@heniochos/sandbox` |
| `sandboxMacos` | `@heniochos/sandbox/macos` |
| `strategies` | `@heniochos/strategies` |
| `tools` | `@heniochos/tools` |
| `toolsMcp` | `@heniochos/tools-mcp` |
| `verify` | `@heniochos/verify` |

The named exports, by group:

- **The definitions:** `referenceCodingDefinition`, `CodingDefinition`, `CodingInputs`, `CODING_DEFINITION`, `CODING_COMPONENTS`, `CODING_SETTINGS`, `CODING_MODE`, `READONLY_COMMAND_RULES`, `CODING_VALUES`, `CodingValues`, `U2_COMPACTION_VALUES`, `valueAt`, `valuePaths`, `CODING_DEBT`, `DebtRecord`, `CalibrationObligation`, `CODING_OVERLAYS`, `DefinitionOverlay`, `ABLATE_COMPACTION`, `ABLATE_VALIDATOR`, `referenceConversationDefinition`, `ConversationDefinition`, `CONVERSATION_DEFINITION`.
- **The verification binding:** `bindCodingTask`, `CodingTaskFields`, `VERIFICATION_POLICIES`, `pairCompletionGate`, `CompletionInputs`, `CompletionGateFactory`.
- **Compiling:** `compileDefinition`, `CompiledDefinition`, `CompiledPlan`, `DefinitionCompileOptions`, `DefinitionFillers`, `definitionComponents`, `compileShipped`, `ShippedCell`, `PublishedDefinition`, `PublishedComponent`, `ImplementationDigests`, `COMPACTION_KNOBS`, `DECLARATION_VERSION`.
- **The composition:** `createLiveCoreComposition`, `LiveCoreComposition`, `LiveCoreConfig`, `LiveCoreDeps`, `LiveEngine`, `LiveStore`, `LiveClient`, `LiveRuns`, `LiveRunInputs`, `LiveRunLaunch`, `RunSandbox`, `RunSandboxRequest`, `EvalRequest`, `ExportDestination`, `RestoreSources`.
- **The host port and the policy files:** `createCompositionHost`, `CompositionHost`, `HostReaders`, `HostPolicies`, `HostPolicyLayer`, `compositionRoots`, `CompositionRoots`, `readPolicyFiles`, `PolicyFile`, `PolicyFileDeps`, `PolicyFileOptions`.
- **Custody and placement:** `startCustodySidecar`, `CustodySidecar`, `CustodySidecarOptions`, `SidecarChannel`, `AUTHORITY_PLACEMENTS`, `AuthorityPlacement`.
- **The model route:** `MODEL_ROUTE`, `modelRoutePolicy`, `ModelRoute`, `ModelRouteRequest`, `DirectModelRoute`.
- **The composed run:** `startComposedRun`, `ComposedRunRequest`, `ComposedRunDeps`, `ComposedRunSeams`, `ComposedRun`, `ComposedToolPlane`, `resumeComposedRun`, `composedSweeper`, `inspectComposedRun`, `ComposedRunView`.
- **The census:** `startCensusRun`, `ComposedRunCensus`.

## The composition

`createLiveCoreComposition(config, deps)` assembles the local composition from the parts' public exports. `config` names the deployment, the store scope and the names of the secrets the orchestrator imports; `deps` gives the host port, the transport the model route dials through, the runs the engine serves, and the optional export destinations and restore sources.

- **Its fields.** Each is a call, live once its role has started or built per run: `engine()`, `model(request)`, `sandbox(request)`, `store()`, `keystore()`, `egress(start, deps)`, `eval(request)`, `governance()` and `erasure()`. Before its role is ready, each of `engine`, `store` and `keystore` answers a refusal naming that role.
- **The start order.** `start(profile)` runs one start at a time. It refuses an invalid profile before anything is made, makes the installation's directories, takes the imported secrets, and then starts custody, the store and the engine, in that order, never a role while an earlier one is not ready. `admit`, `recover`, `drain` and `status` are the deployment supervisor's.
- **The custody and broker sidecar.** `startCustodySidecar` forks one child process, which serves both `keystore`'s custody and `egress`' broker; the broker reads secrets inside that child. When the channel to the child closes, custody zero-fills its key, both ports are refused, and nothing falls back to the orchestrator.
- **Custody's loss.** Every keystore port that a custody start serves reaches the child through that start's one view of its channel, and a loss the deployment gate marks severs the view, so the ports fail closed.
- **The host port.** `createCompositionHost(readers?)` is the package's one module that reads the host: the platform, the home directory, the orchestrator's environment, the macOS facts and helper check, an installed package's directory, workspace files, a fresh workspace, the instruction files and the process's user id. Each reader can be injected, and the production one reads only when called. `compositionRoots` derives the installation's layout, the sandbox's roots, the temporary parent and the policy files from the host's facts. `installation(layout)` reads back the installation record in the layout's `trust/` directory, or writes it once when it is absent: a nonce of 32 random bytes and four ids, at mode 0600, created exclusively by linking a synced temporary file. It answers the nonce's SHA-256 digest and the four ids, never the nonce. `operatorFile(layout, name, maxBytes)` reads one JSON document from the same directory. `trust/` and each file read there must belong to the process's user, carry no group or other permission bit and never be a symbolic link. A malformed file is refused `config_invalid`, and no refusal names a path or a file's content.
- **The policy files.** `readPolicyFiles` reads the operator's and the user's policy files, in JSON or YAML, as data only. Each document passes `authority`'s policy parser before it is returned, a file over 1,048,576 bytes is refused, and a missing file is an absent layer. The package holds no grant of its own: a run's grants come from the policy layers.
- **The engine.** `engine()` is `kernel`'s in-process engine over the store's scope, its seams bound when the engine role starts, with each run submission's receipt journaled durably in the scope's ledger.
- **The model route.** `model(request)` builds a model client whose every call carries a brokered handle, under `modelRoutePolicy`'s deny-by-default route for the `anthropic-messages` dialect, so a call reaches the route's base and never an upstream origin directly. A run may instead name a `direct` route, described under "Containment, egress and credentials". The request's optional `wrapper` builds the client in place of `model`'s `createModelClient`, over the same configuration and dependencies; only composition code sets it, as a test harness does to script a call's answer.
- **The placements.** `AUTHORITY_PLACEMENTS` places each authority-bearing component in the orchestrator's own process or in the sidecar child, never in a sandbox, and a composed run's placements are checked against it:

| component | process | what fills it |
|---|---|---|
| `decision-point` | orchestrator | `authority`'s run authority from `createAuthority`: its admission and its decisions |
| `ledger` | orchestrator | `ledger`'s store and the run's writers |
| `budget-guard` | orchestrator | `budget`'s execution guard over the run's execution envelope |
| `broker` | sidecar | `egress`' broker, served in the sidecar child |
| `keystore` | sidecar | `keystore`'s custody, served in the sidecar child |
| `spawner` | orchestrator | none: a run admits zero spawns, and `budget`'s guard refuses a spawn |

## A composed run

`startComposedRun(request, deps)` starts one run of a definition over the composition's store, model route, sandbox, keystore and broker. Each plane below is bound on every fresh run.

- **The start.** The run compiles its definition with `compileDefinition`, keeps the plan by its digest, records `compose.plan.bound`, and is admitted by `authority` before its header, with the plan's instance producers and its completion gate bound under the kernel. The plan's canonical text is committed with the header, as the structural artifact (`structural@1`) that `compose.plan.bound` names, so `checkLedger` reads it back by that ref (ADR-402).
- **The plan's trust.** A fresh start resolves its plan under the same options `compileDefinition` compiles with, and binds the plan's trust resolution, with the host's digests of the plan's own `@heniochos/*` components. A resumed run keeps the resolution it was compiled with.
- **Tools and the model.** The run's tools plane takes `tools`' intake and dispatch, with `tools`' output check and built-ins, and the model client's per-run ports record each call. The request body is stored, and the call's record references it. A response whose tool blocks repeat a call id within that one response is refused: it ends in one error, not retryable, and none of its tool calls is emitted.
- **The recorded request.** Each model request is recorded at its second revision, and `inspectComposedRun` reads it back from the store.
- **Chunk reuse and the prefix.** Each request reuses the earlier request's stable and context chunks by reference unless they are refreshed, and a resumed run confirms the stored chunks rather than storing them again.
- **Spend.** Each run has its own budget account and meter over the scope's ledger, and its request bound counts the model's estimate with its declared error. The guard records a warning as a limit nears, and `context`'s budget notice tells the model the run's last recorded warning.
- **Context and compaction.** The run's context plane projects each request through the plan's assembler, carrying earlier steps' text, calls and answers in the body, and applies the plan's compaction, recording each compaction.
- **The instruction set.** The run's instruction files are compiled at the start, after the workspace is materialised, through the host port's instruction files reader, and the set is rebound on a resume.
- **Trust and MCP servers.** The principal's configured extension admissions are reconciled at each fresh start through `ledger`'s journal. Each configured MCP server starts as one decided effect in the kernel's late admission, and its credentials are loaded and minted after the effect's marker and revoked before the run's terminal.
- **Skills.** Skills are selected by installed path and digested, indexed for the model, and loaded when activated. The run's static prefix is admitted once, in the kernel's late admission, and an MCP server's tool list change is recorded as a change of the tool set.
- **The mount and skill scripts.** An activated skill whose tree holds scripts is mounted read-only under the run's mount root. `skill.script` runs a script from that mount: its dispatch opens no placement credentials, its file's hash is checked on each call, and a malformed call is refused before any effect.
- **Flow facts and secret use.** Each run binds `authority`'s flow facts over its model requests, once per reference and chunk. Each request's context fact names only the facts no earlier context of the run joined since its start or resume, with the previous context as its prior, so its label is still the join of every source so far. On the broker's decider path a secret's use is checked against those facts, and an engine run's check reads the content release's coverage as the check runs.
- **The lease gate.** The broker's sidecar child keeps the run's leases. Each model attempt reserves its estimate within its lease and settles at it, the lease is renewed through the execution guard, and a call the lease cannot cover is refused.
- **The turn and its interrupt.** The run's turns are counted per participant, and a turn is stopped through its interrupt, which races the run's cancel and the turn's own signal and fails closed. A host stop already in flight takes precedence over it.
- **Custody facts.** Custody's operations are recorded as facts on one custody control stream of the store's scope, each committed before custody answers, and a store under recovery hold refuses them before custody is called.
- **The registered parts.** A composed run binds each of these exports, each reached from the package's own code, by module:

- `@heniochos/strategies`: `verifyRetry`, `toolLoop`
- `@heniochos/context`: `assemble`, `summarizeOldest`, `contextFromAssembly`, `createStatePort`, `admitContext`, `toolSetChange`, `messageDraft`, `budgetNotice`
- `@heniochos/tools`: `present`, `codingToolsWithOutput`, `createOutputCheck`, `lastSurface`
- `@heniochos/compose`: `toPlan`, `createPlanBinder`, `resolvePlan`
- `@heniochos/authority`: `createAuthority`, `createDecisionPoint`, `createApprovalMediator`, `createRevalidator`, `createFlowFacts`, `checkSecretUse`
- `@heniochos/kernel`: `createKernelFromAssembly`
- `@heniochos/verify`: `createTestCommand`
- `@heniochos/budget`: `createExecutionGuard`, `renewLease`
- `@heniochos/egress`: `compileBindings`, `createSecretUseDecider`, `secretUseEffect`
- `@heniochos/effects/replay`: `createResumer`
- `@heniochos/instructions`: `compileInstructions`, `resumeInstructions`, `instructionsFromAssembly`, `admissionReader`, `checkAdmissionStore`, `offersInstall`, `createSkills`, `catalogueChannel`, `treeDigest`, `checkStaticPrefix`
- `@heniochos/ledger`: `scopeJournal`
- `@heniochos/tools-mcp`: `mcpToolbox`
- `@heniochos/documents-yaml`: `createYamlParser`

## Resume

- **The takeover.** `resumeComposedRun` takes a stopped run over from its store alone. It reopens the run's authority from the recorded grant set, rebuilds the producers in the header's order, hands the run's writer over and restarts its broker. A changed definition is refused before the takeover, with the run's head unchanged.
- **The start-up sweep.** `composedSweeper` is `ledger`'s sweeper over the scope's store, with the generation gate and `resume` as its advance: a run the gate refuses is skipped, and so is a parked run's lineage.
- **The hand-over.** A crashed host's run is taken over with its stop reconstructed. The run's `exec` placement is re-attached to its recorded sandbox session at the taker's generation, so every command after the takeover carries the taker's fence. The run's MCP servers reconnect, and its flow facts are bound afresh.
- **The resumed turn.** The transcript tracks the open step's call across a retry, and a turn the stopped run left open is pushed once to the broker at the hand-over and bound again.
- **Approvals.** A resumed run takes over its answered approvals from their decision records, and a parked run's cancel goes through the recovery operations the composition keeps per run.
- **Proposed and approved calls.** The calls a stopped run had proposed are restored, each with its own outcome. An approved call's first attempt reads its precondition, and its credentials are reopened over the restarted broker.
- **Re-executions.** The recovery action table rebuilds a step a stop left in doubt from its stored arguments and executes it again at the takeover. A step it cannot rebuild refuses the resume, and nothing of its effect runs.
- **The resumed lease gate.** At the hand-over, the restart settles an earlier child's lease reservations once the run's account is open and before any recovery act, without asking the child. A dispatched reservation that a recorded model lease maps to is released when the run's head is accounted; every other lease's reservation is consumed whole; and a reservation that is not a lease's is left to its owner. The resume is refused if the settlement cannot complete, and no renewal is answered after the refusal. Only brokered routes take the lease gate.
- **The held attempt.** A test command in doubt at a takeover is held by the verification gate.
- **The durable receipt.** Each run's creation records its submission (`run-created` at revision 2), and `ledger`'s receipt journal reads the receipts back from the store.
- **The intended effect.** An effect decided on the decide path records its intent at revision 2, and a nested call is refused an id the run has already prepared.

## Containment, egress and credentials

- **The real backend's cells.** On macOS a composed run's commands run in the composition's own per-run sandbox, through `/usr/bin/sandbox-exec`, and each denial is the child program's own.
- **The fence across takeovers.** A run taken over twice keeps its sandbox fence, and the fence's record is committed before the run is parked.
- **The fingerprints.** Every sandbox request a run makes carries the fingerprints its broker registered, and a refused fingerprint is answered rather than left open.
- **The validator's budget.** The run's validation budget admits each validator run through the run's guard.
- **The handle's protections.** The macOS handle's deny side reads each path by its on-disk spelling, case-folded, so a case-variant spelling of a protected path is denied on a case-insensitive volume. Every host-side open is link-free at every component and opens regular files only, a write's pre-image is read through the write's own descriptor, and the directory walk is link-free.
- **The floor's `git` reading.** `authority`'s floor reads a `git` alias from every command-line and environment source, and reads values and later `git` words as scripts.
- **The broker's checks.** Each composed run's broker has the run's decider. A placement's policy load, credential mint and revoke run at each dispatch, an egress approval passes the approval stages, and the broker consults the decider on each request over a permitted credentialed route.
- **The egress approval's mint.** When an egress ask comes from the policy's default rather than an `ask` grant, an approval answered for the run mints a grant for that one network connection, and the run's ceiling admits it.
- **The model request's authorization.** Each brokered model request is bound to its own authorization, and the broker's decider permits the request's credential only when that authorization names the same binding and the same request digest.
- **The `direct` route.** A run may name a `direct` route, which is admitted only when the operator layer recorded on the run names it. Its base must be an upstream origin that the model placement's policy declares, and a run whose model placement binds a secret's use refuses it. A refused route stops the start after the run's header, or the resume at its hand-over, with nothing sent. Every model call records its credential mode, and a brokered route never falls back to a direct dial. A `direct` run's model calls bypass the broker, so they take no lease gate, no consult and no request check, and the orchestrator dials the provider's origin itself through the composition's transport.
- **The operator's workspace include.** Each placement of a composed run, its `exec` placement, its oracle and each MCP server, is admitted with the operator binding the run's own first `authority.grants.bound` records: the operator layer's digest and `workspaceInclude` when that include is not empty, and none otherwise. The host's operator settings are never read at a placement's admission, so a resumed run admits under the layer its start bound. The workspace copy then takes a `local` entry at an excluded path only when that include covers its source, and only in an attended run; a `file` entry at such a path is still refused.
- **The credential stores in a copy.** The workspace copy, each skill mount and a resumed copy take the composition's credential-store roots, its home and its Heniochos stores, so `heniochos/credential-stores@1` applies beside the credential-file list. A `local` entry at a store path is refused `credential_path_forbidden`, and a store path inside a directory entry is excluded and counted. The operator layer's include still lets one in, attended only (ADR-402).
- **The placement check.** Over two composed runs and an eval verifier, each authority-bearing component is checked against `AUTHORITY_PLACEMENTS`.
- **Credentialed MCP egress.** An MCP server's egress is compiled with its credentialed routes, each grant bound over the first tier whose routes declare its destination. Each server's policy is loaded under its start's effect, the broker consults the decider for it, and the server's turn is pushed to the broker.
- **The raw-TCP preset.** A start whose `exec` placement takes a preset with a raw TCP destination is refused, through `egress`' enforceability check.

## Verification on a composed run

- **Strong verification.** When the test command declares `oracleFiles`, the run admits the oracle in its own `exec` placement, adds a forbid on those files to the run's policy, runs the validator in the oracle's box with no credentials minted, and places the subject and the oracle through a protection view. Custody is the run's erasure scope, and a resume that would execute a strong command again is refused.
- **On a case-insensitive volume.** On the macOS handle a write to a protected test file under another case spelling is refused on any volume, so each strong attempt judges the unchanged source.
- **The eval path's mapping.** The eval path maps each case's protected tests to its test command's `oracleFiles`, so each eval subject is verified strongly, and the oracle's forbid joins the request's repository layer.

## Records, data and export

- **The run's views.** `inspectComposedRun` shows a run's transcript and handle table at the position asked, from the store, with the recorder's strict value and the view's strict check.
- **Usage and the byte scan.** Each model call's usage and cost are recorded and charged, a summariser's under `compaction`, and a byte scan of the run's store files, every text column and every blob finds none of the run's captured content in plaintext: instruction text, command output and model replies are stored keyed.
- **Content release and export.** One release authority serves each store scope, a reference-only export goes to a configured destination, and an export carries its provenance.
- **Governance and erasure.** Governance and erasure run over custody's per-scope ports, and no scope's keys outlive a call.
- **Erasure and retention at this phase.** No user may erase data or change retention through the composition: no auth session the host opens carries either action, so such a request is refused before anything is recorded. Restoring into a fresh installation and an authorized override are later work.
- **The held store.** A restored store is held until a recorded release, and custody's restore of the keystore backup records its fact before the store's generation answers.
- **The disclosure gate.** A plaintext `content/export` by the owning principal, of one run, is delivered for a held run and an unheld one alike, as one disclosure over that run's own account. Governance's content-bearing export stays refused on the composed engine. A composed run's `compose.plan.bound` names its plan as a structural artifact, which is not captured content, so no principal's decision has to cover it. `drain` revokes every live disclosure and latches.
- **A held run's export.** A held run's plaintext export is charged to that run's own live meter.
- **The held orchestrator.** While the orchestrator's event loop is blocked, the sidecar child reads the upstream response on its own. After the block, the run completes, the lease's amounts equal the request's estimate, and its reservation is released, none left open.

## The eval path and the census

- **The eval path.** `eval(request)` runs one eval at a time over the engine and the store. Each subject starts on a fresh workspace holding its case's files, and is scored in a scoring run of its own, whose verifier runs in its own placement. The request's `testEnvironment`, `PATH` alone, is each subject's in-loop test command's whole environment: it is checked before any subject starts, and without it that environment is empty.
- **The scoring run's guard.** The verifier's one effect runs its two commands under one single-use permit, through the run's guard.
- **The static stage.** The package's static stage checks its one package against its graph row.
- **The census.** `startCensusRun` runs a shipped cell with its census, so each cell's census passes with `compose`'s invariants, every slot is exercised, and a missing binder or a bypassed part fails.

## Starting a composed run

This module builds the composition through `createLiveCoreComposition`, starts it, starts the reference coding definition's run on it through `startComposedRun`, and returns the run's exit. Its fixtures are its parameter: the caller supplies the host port, the transport, the roots and custody the composition takes, the run's request and deps, and the run's sandbox, so the module reads no host of its own and holds no secret:

```ts
// The sdk docs page's second snippet, shown there as it is (REQ-DX-110): it builds the composition through
// `createLiveCoreComposition`, starts it, starts the reference coding definition's run on it through
// `startComposedRun`, and returns the run's exit, draining the composition after the run. Its fixtures
// are its parameter: the host port, transport, roots and custody the composition takes, the run's
// request and deps, and the run's sandbox, so it reads no real host and holds no secret.
// `test/docs.test.ts` runs it over the composed world.
import type { DeploymentProfile } from "@heniochos/deployment";
import {
  type ComposedRun,
  type ComposedRunDeps,
  type ComposedRunRequest,
  type LiveCoreConfig,
  type LiveCoreDeps,
  createLiveCoreComposition,
  referenceCodingDefinition,
  startComposedRun,
} from "@heniochos/sdk";

/** What the run is started from: the composition's configuration and fixtures, and the run's own. */
export interface RunFixtures {
  readonly config: LiveCoreConfig;
  readonly deps: LiveCoreDeps;
  readonly profile: DeploymentProfile;
  /** The model the definition binds, by reference. */
  readonly model: { readonly endpoint: string; readonly model: string };
  readonly request: Omit<ComposedRunRequest, "definition">;
  readonly run: Omit<ComposedRunDeps, "composition" | "host">;
  /** The run's sandbox; on a host, the composition's own `sandbox` field. */
  readonly sandbox: ComposedRunDeps["composition"]["sandbox"];
  /** The instant the composition's drain must finish by. */
  readonly deadline: string;
}

/** Starts the reference coding run on a fresh composition and resolves the run's exit. */
export async function startReferenceRun(
  fixtures: RunFixtures,
): Promise<Awaited<ComposedRun["handle"]["exit"]>> {
  const composition = createLiveCoreComposition(fixtures.config, fixtures.deps);
  const started = await composition.start(fixtures.profile);
  if (started.kind !== "started") {
    throw new Error("the composition did not start");
  }

  try {
    const definition = referenceCodingDefinition({ model: fixtures.model });
    const run = await startComposedRun(
      { ...fixtures.request, definition },
      {
        ...fixtures.run,
        host: fixtures.deps.host,
        composition: {
          store: () => composition.store(),
          model: (request) => composition.model(request),
          keystore: () => composition.keystore(),
          egress: (start, deps) => composition.egress(start, deps),
          sandbox: fixtures.sandbox,
        },
      },
    );
    if (!run.ok) {
      throw new Error("the run was refused");
    }
    return await run.value.handle.exit;
  } finally {
    await composition.drain(fixtures.deadline);
  }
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
| The package holds the default definitions as data, assembles every part's public exports into one composition, and starts, resumes, inspects and evaluates the reference coding run over it | fixture-verified | `test/live-start.test.ts`, `test/composed-run.test.ts`, `test/composed-resume.test.ts`, `test/composed-views.test.ts`, `test/eval-path.test.ts` | REQ-DX-110 on LV-01 |
| It adds no mechanism: each namespace is its part's entry point itself, every other export is definition data or assembly code, and importing it has no side effect | fixture-verified | `test/reexports.test.ts` | REQ-DX-110 on LV-01 |
| Every namespace and named export of the API report is listed under "What the package exports" | fixture-verified | `test/docs.test.ts`, `test/reexports.test.ts` | REQ-DX-110 on LV-01 |
| `createLiveCoreComposition(config, deps)` assembles the local composition from the parts' public exports, over the configuration and dependencies it takes | fixture-verified | `test/live-fields.test.ts` | REQ-DX-110 on LV-01 |
| The composition's fields are calls, and `engine`, `store` and `keystore` each refuse before their role is ready | fixture-verified | `test/live-fields.test.ts`, `test/live-start.test.ts`, `test/eval-path.test.ts`, `test/engine-governance.test.ts` | REQ-DX-110 on LV-01 |
| `start` refuses an invalid profile before anything is made, and starts custody, the store and the engine in that order, never a role while an earlier one is not ready | fixture-verified | `test/live-start.test.ts` | REQ-DX-110 on LV-01 |
| One sidecar child serves custody and the broker, the broker reads secrets inside it, and with the child's channel closed custody zero-fills its key and both ports are refused, with no fallback | fixture-verified | `test/sidecar.test.ts` | REQ-DX-110 on LV-01 |
| Every keystore port reaches the child through the custody start's one view of its channel, and a loss the gate marks makes them fail closed | fixture-verified | `test/custody-view.test.ts`, `test/custody-gate-loss.test.ts` | REQ-DX-110 on LV-01 |
| The host port is the one module that reads the host, each reader can be injected, and the roots derive from the host's facts | fixture-verified | `test/host-port.test.ts`, `test/host-safety.test.ts`, `test/live-safety.test.ts` | REQ-DX-110 on LV-01 |
| The policy files are read as data, parsed by `authority` before they are returned, refused over the size cap and absent when missing, and the package holds no grant of its own | fixture-verified | `test/policy-files.test.ts`, `test/composed-defaults.test.ts` | REQ-DX-110 on LV-01 |
| The engine is bound when its role starts, and each run submission's receipt is journaled in the scope's ledger | fixture-verified | `test/composed-engine.test.ts`, `packages/ledger/test/receipts.test.ts` | REQ-DX-110 on LV-01 |
| The model route's every call carries a brokered handle under a deny-by-default route, and reaches only the route's base | fixture-verified | `test/model-route.test.ts` | REQ-DX-110 on LV-01 |
| Each authority-bearing component runs in the orchestrator or the sidecar child, never in a sandbox, as the placement table lists | fixture-verified | `test/placement.test.ts`, `test/composed-placements.test.ts`, `test/docs.test.ts` | REQ-DX-110 on LV-01 |
| A composed run compiles its definition, keeps and records its plan, and is admitted before its header, with its producers and completion gate bound | fixture-verified | `test/composed-run.test.ts`, `test/composed-admission.test.ts` | REQ-DX-110 and REQ-KRN-231 on LV-01 |
| A fresh start binds its plan's trust resolution under the compile's own options, and a resumed run keeps its compiled resolution | fixture-verified | `test/run-plan.test.ts`, `test/composed-plan-trust.test.ts`, `test/composed-plan-trust-mutant.test.ts` | REQ-DX-110 on LV-01 |
| The run's tools plane takes `tools`' intake, dispatch, output check and built-ins, each model call is recorded with its stored request body, and a response repeating a tool-call id within itself ends in one error with no call emitted | fixture-verified | `test/composed-tools.test.ts`, `test/composed-model.test.ts`, `test/composed-output.test.ts`, `packages/model/test/client.test.ts` | REQ-DX-110 on LV-01 |
| Each model request is recorded at its second revision and read back from the store | fixture-verified | `test/composed-recorded-request.test.ts`, `test/composed-recorded-request-mutant.test.ts` | REQ-POS-204 on LV-01 |
| Each request reuses the earlier request's stable and context chunks by reference, and a resumed run confirms the stored chunks | fixture-verified | `test/composed-recorded-request.test.ts` | REQ-KRN-507 on LV-02; REQ-KRN-503 and REQ-POS-324 on LV-06 |
| Each run has its own account and meter, its request bound counts the estimate's error, and the budget notice gives the model the run's last warning | fixture-verified | `test/composed-spend.test.ts`, `test/composed-notice.test.ts`, `test/composed-notice-mutant.test.ts` | REQ-DX-110 on LV-01 |
| The context plane projects each request through the plan's assembler with earlier steps in the body, and records each compaction | fixture-verified | `test/composed-context.test.ts` | REQ-DX-110 on LV-01 |
| The instruction set is compiled after the workspace is materialised, through the host port's reader, and rebound on a resume | fixture-verified | `test/composed-instructions.test.ts`, `test/composed-handover.test.ts` | REQ-KRN-704 and REQ-SEC-328 on LV-07 |
| Configured admissions are reconciled at each fresh start, and each MCP server starts as one decided effect whose credentials are minted after its marker and revoked before the terminal | fixture-verified | `test/composed-trust.test.ts`, `test/composed-mcp.test.ts`, `test/composed-revoke-mutant.test.ts` | REQ-DX-110 on LV-01 |
| Skills are selected by installed path, digested, indexed and loaded on activation, the static prefix is admitted once, and a tool list change is recorded | fixture-verified | `test/composed-skills.test.ts`, `test/composed-static-prefix.test.ts`, `test/composed-list-change.test.ts` | REQ-DX-616 on LV-07 |
| A script-holding skill is mounted read-only, and `skill.script` opens no credentials, checks the script's hash on each call and refuses a malformed call before any effect | fixture-verified | `test/composed-mount.test.ts`, `test/composed-script.test.ts` | REQ-DX-616 on LV-07 |
| Each run binds its flow facts once per reference and chunk, a secret's use is checked on the decider's path, and an engine run's check reads the release's coverage | fixture-verified | `test/composed-flow.test.ts`, `test/composed-flow-fanin.test.ts`, `test/composed-secret-use.test.ts` | REQ-DX-110 on LV-01 |
| Each model attempt reserves and settles within its lease in the sidecar child, the lease renews through the guard, and an uncovered call is refused | fixture-verified | `test/composed-lease.test.ts` | REQ-SEC-413 on LV-10; REQ-OBS-319 on LV-05 |
| The run's turns are counted per participant, a turn's interrupt fails closed, and a host stop in flight takes precedence | fixture-verified | `test/composed-interrupt.test.ts`, `test/composed-exec-turn.test.ts` | REQ-SEC-413 on LV-10 |
| Custody's operations are recorded on the custody stream before custody answers, and a store under recovery hold refuses them first | fixture-verified | `test/custody-facts.test.ts`, `test/custody-recorder.test.ts` | REQ-DX-110 on LV-01 |
| A composed run binds each registered part's export from the package's own code, as listed under "A composed run" | fixture-verified | `test/census.test.ts`, `test/docs.test.ts` | REQ-DX-330 on LV-11 |
| `resumeComposedRun` reopens the run's authority from its recorded grant set, rebuilds its producers, hands its writer over and restarts its broker, and refuses a changed definition before the takeover | fixture-verified | `test/composed-resume.test.ts`, `test/composed-grant-set.test.ts` | REQ-DX-110 on LV-01 |
| `composedSweeper` resumes the runs the generation gate admits and skips a refused run and a parked run's lineage | fixture-verified | `test/composed-resume.test.ts` | REQ-DX-110 on LV-01 |
| A crashed host's run is taken over with its stop reconstructed, its `exec` placement re-attached at the taker's fence, its MCP servers reconnected and its flow facts bound afresh | fixture-verified | `test/composed-takeover-cases.test.ts`, `test/composed-reattach.test.ts`, `test/composed-mcp-reconnect.test.ts`, `test/composed-rebind.test.ts` | REQ-DX-110 on LV-01 |
| The transcript tracks the open step's call, and a turn left open is pushed once at the hand-over and bound again | fixture-verified | `test/composed-resumed-turn.test.ts` | REQ-SEC-413 on LV-10 |
| A resumed run takes over its answered approvals from their decision records, and a parked run's cancel goes through the operations kept per run | fixture-verified | `test/composed-resume-approvals.test.ts`, `test/composed-answered-resume.test.ts`, `test/composed-recovery-operations.test.ts` | REQ-DX-110 on LV-01 |
| Proposed calls are restored with their outcomes, and an approved call's first attempt reads its precondition over the restarted broker | fixture-verified | `test/composed-restored-calls.test.ts`, `test/composed-answered-resume.test.ts`, `test/builtin-precondition.test.ts` | REQ-DX-110 on LV-01 |
| A step in doubt is rebuilt and executed again at the takeover, and a step that cannot be rebuilt refuses the resume with nothing run | fixture-verified | `test/composed-reexecute.test.ts`, `test/recovery-steps.test.ts` | REQ-DX-110 on LV-01 |
| The hand-over settles an earlier child's lease reservations before any recovery act, releasing a dispatched model lease's on an accounted head, consuming every other lease's whole and leaving the rest to their owners, and refuses the resume when it cannot, answering no renewal after | fixture-verified | `test/resumed-leases.test.ts`, `test/composed-resumed-lease.test.ts` | REQ-SEC-413 on LV-10; REQ-OBS-319 on LV-05 |
| A test command in doubt at a takeover is held by the verification gate | fixture-verified | `test/composed-held-attempt.test.ts` | REQ-DX-110 on LV-01 |
| A run's creation records its submission at revision 2, and the receipt journal reads it back | fixture-verified | `test/composed-engine.test.ts`, `packages/ledger/test/receipts.test.ts` | REQ-DX-110 on LV-01 |
| An intent on the decide path is recorded at revision 2, and a nested call is refused an id the run has prepared | fixture-verified | `test/composed-tools.test.ts`, `test/composed-restored-calls.test.ts`, `packages/effects/test/intent-revision.test.ts` | REQ-DX-110 on LV-01 |
| On the real macOS backend, a composed run's commands run in its own per-run sandbox through `/usr/bin/sandbox-exec`, each denial the child program's own | fixture-verified | `tooling/test/sdk-composed-macos.test.mjs`, `tooling/test/sdk-composed-containment.test.mjs`, `test/composed-cells.test.ts` | REQ-POS-209 and REQ-POS-1306 on LV-03 |
| On the real macOS backend, a run taken over twice keeps its fence, and the fence's record commits before the park | fixture-verified | `tooling/test/sdk-composed-containment.test.mjs`, `test/composed-stand-in-fence.test.ts` | REQ-POS-209 and REQ-POS-1306 on LV-03 |
| Every sandbox request carries the run's registered fingerprints, and a refused fingerprint is answered | fixture-verified | `test/composed-sandbox-fingerprints.test.ts`, `test/composed-refused-fingerprints.test.ts` | REQ-DX-110 on LV-01 |
| The run's validation budget admits each validator run through the run's guard | fixture-verified | `test/composed-validation-budget.test.ts` | REQ-DX-110 on LV-01 |
| The macOS handle denies by the case-folded on-disk spelling, opens link-free and regular files only, reads a write's pre-image through its own descriptor, and walks link-free | fixture-verified | `packages/sandbox/test/case-folding.test.ts`, `packages/sandbox/test/macos/case-variants.test.ts`, `packages/sandbox/test/macos/handle-opens.test.ts`, `test/handle-pre-image.test.ts` | REQ-SEC-100 and REQ-SEC-104 on LV-03 |
| The floor reads a `git` alias from every command-line and environment source, and reads values and later words as scripts | fixture-verified | `packages/authority/test/git-config.test.ts` | REQ-SEC-211 on LV-03 |
| The broker runs each placement's load, mint and revoke at dispatch, passes egress approvals through the stages, and consults the decider on a permitted credentialed route | fixture-verified | `test/composed-egress.test.ts`, `test/run-egress.test.ts`, `test/composed-exec-credential.test.ts`, `packages/egress/test/credential-consult.test.ts` | REQ-DX-110 on LV-01 |
| An approval of an egress ask from the policy's default mints a grant for that one connection, within the run's ceiling | fixture-verified | `packages/authority/test/default-ask.test.ts`, `test/composed-default-ask.test.ts` | REQ-DX-110 on LV-01 |
| A brokered model request's credential is permitted only under its own authorization, naming the same binding and request digest | fixture-verified | `test/composed-request-check.test.ts`, `test/composed-request-attempts.test.ts` | REQ-OBS-319 on LV-05 |
| A `direct` route is admitted only when the operator layer recorded on the run names it, with its base a declared upstream origin and no secret use bound for the model, a refused route stops the start or the resume with nothing sent, every call records its mode, a brokered route never falls back to a direct dial, and a `direct` run's calls bypass the broker's lease gate, consult and request check | fixture-verified | `test/composed-credential-mode.test.ts`, `test/composed-lease.test.ts` | REQ-DX-110 on LV-01 |
| Over two composed runs and an eval verifier, each authority-bearing component is checked against the placement table | fixture-verified | `test/composed-placements.test.ts` | REQ-DX-110 on LV-01 |
| An MCP server's credentialed egress binds each grant over its tiers, loads per server under its start's effect, consults the decider and pushes the server's turn | fixture-verified | `test/composed-mcp-credential.test.ts`, `test/binding-tiers.test.ts` | REQ-DX-110 on LV-01 |
| A start whose `exec` placement takes a raw TCP preset destination is refused through the enforceability check | fixture-verified | `test/composed-egress-raw.test.ts`, `test/composed-egress-raw-mutant.test.ts` | REQ-DX-110 on LV-01 |
| With `oracleFiles`, the oracle runs in its own placement under a forbid on its files, minting nothing, through the protection view, and a resume that would execute it again is refused | fixture-verified | `test/composed-strong.test.ts`, `test/composed-strong-recovery.test.ts` | REQ-DX-110 on LV-01 |
| On the real macOS backend, a write to a protected test file under another case spelling is refused on any volume | fixture-verified | `tooling/test/sdk-composed-containment.test.mjs`, `packages/authority/test/exec-case.test.ts` | REQ-SEC-100 and REQ-SEC-104 on LV-03 |
| The eval path maps each case's protected tests to `oracleFiles`, and the oracle's forbid joins the request's repository layer | fixture-verified | `test/eval-oracle.test.ts`, `test/eval-oracle-mutant.test.ts`, `test/oracle-layer.test.ts` | REQ-DX-110 on LV-01 |
| `inspectComposedRun` shows the run's transcript and handle table at a position, with the strict value and its check | fixture-verified | `test/composed-views.test.ts`, `test/composed-views-mutant.test.ts`, `test/composed-strict.test.ts`, `test/composed-strict-mutant.test.ts` | REQ-DX-110 on LV-01 |
| Each call's usage and cost are recorded and charged, and the byte scan finds no captured content in plaintext | fixture-verified | `test/composed-usage.test.ts`, `test/composed-scan.test.ts` | REQ-DX-110 on LV-01 |
| One release authority serves each store scope, a reference-only export goes to a configured destination, and an export carries its provenance | fixture-verified | `test/engine-export.test.ts` | REQ-DX-110 on LV-01 |
| Governance and erasure run over custody's per-scope ports, and no scope's keys outlive a call | fixture-verified | `test/engine-governance.test.ts`, `test/engine-erasure.test.ts` | REQ-PLAT-530 on LV-08 |
| No auth session the host opens carries the erase or retention action, so a user's request to erase data or change retention is refused before anything is recorded | fixture-verified | `test/engine-governance.test.ts`, `test/engine-erasure.test.ts` | REQ-PLAT-530 on LV-08 |
| Restoring into a fresh installation and an authorized override are later work | engineered | ADR-366, the `sdk` docs page over the composed run, and REQ-DX-110 stamped whole | REQ-PLAT-530 on LV-08 |
| A restored store is held until a recorded release, and custody's restore records its fact before the store's generation answers | fixture-verified | `test/engine-restore.test.ts` | REQ-PLAT-530 on LV-08 |
| The owning principal's plaintext export of one run is delivered for a held run and an unheld one alike, governance's content-bearing export is refused, the plan is a structural artifact no export gates, and `drain` revokes every live disclosure and latches | fixture-verified | `test/engine-disclosure.test.ts` | REQ-DX-110 on LV-01 |
| A held run's plaintext export is charged to that run's own live meter | fixture-verified | `test/engine-disclosure.test.ts` | REQ-DX-110 on LV-01 |
| With the orchestrator's event loop blocked, the sidecar child reads the upstream response, and after the block the run completes with its lease's reservation released | fixture-verified | `test/composed-held-orchestrator.test.ts` | REQ-OBS-319 on LV-05 |
| `eval` runs one eval at a time, each subject on a fresh workspace, scored in its own scoring run with its verifier in its own placement | fixture-verified | `test/eval-path.test.ts` | REQ-DX-110 on LV-01 |
| Each subject's in-loop test command takes the eval request's `testEnvironment`, `PATH` alone, checked before any subject starts, and an unset one leaves its environment empty | fixture-verified | `test/eval-environment.test.ts`, `tooling/test/sdk-composed-containment.test.mjs` | REQ-EVAL-527 on LV-01 |
| The verifier's two commands run under one single-use permit, through the run's guard | fixture-verified | `test/eval-guard.test.ts` | REQ-DX-110 on LV-01 |
| The package's static stage checks its one package against its graph row | fixture-verified | `tooling/test/sdk-s0.test.mjs` | REQ-DX-110 on LV-01 |
| Each shipped cell's census passes with `compose`'s invariants, every slot is exercised, and a missing binder or a bypassed part fails | fixture-verified | `test/census.test.ts`, `test/census-bypass-mutant.test.ts`, `test/census-tools-mutant.test.ts`, `tooling/test/composition-census.test.mjs` | REQ-DX-330 on LV-11 |
| The run snippet starts the reference coding run on a fresh composition over the fixtures it is given, to a completed run whose verification passed | fixture-verified | `test/docs.test.ts`, `test/run.snippet.ts` | REQ-DX-110 and REQ-KRN-231 on LV-01 |
