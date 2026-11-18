# @heniochos/contracts

`contracts` is the Foundation part every other Heniochos part depends on. It holds inert types, the JSON Schemas they are generated from, the contract registry, and a few pure contract functions (`canonicalize`, `digest`, `keyedDigest`, the idempotency key, the plan's behaviour projection, the task contract's binder check, and type guards). It performs no I/O: TypeBox is its one dependency, and it imports nothing else but `node:crypto`'s hash functions.

Adopters import types, never behaviour. A hand-rolled loop can use any seam below with no kernel, no `compose` and no other Heniochos package.

This package contains no third-party proprietary material.

## Subpaths

Each subpath has its own API report under `api/`, so every addition is a reviewed diff.

| Import | Plane | What it holds |
|---|---|---|
| `@heniochos/contracts` | Foundation | Identifiers and their grammars, `Digest` and `Instant`, `Result`, `Refusal` and the `HeniochosError` family, the event envelope and outcome records, the registry, `CallOptions` (also named `CommonCallOptions`), and the factory conventions (`createX(config, deps)`, `requireContractsMajor`). The canonical accounting values, as pure functions: exact `Decimal` and `Money` arithmetic with rounding only on request (`parseDecimal`, `addDecimal`, `divideDecimal`, `roundDecimal`, `addMoney`, `convertMoney`), the typed value states and their unknown-propagating fold (`knownValue`, `missingValue`, `unknownValue`, `observeCount`, `foldValues`, `sumCounts`, `sumMoney`), the quantity operand rule at run time (`addQuantity`, `subtractQuantity`, `compareQuantity`), and the timing intervals (`TIMING_INTERVALS`, `timingOf`, `elapsedTotal`). |
| `@heniochos/contracts/run` | Run | `EventSink`, `RunWriter`, `LedgerReader`, `RunLease`, `StoreProfile`, `BudgetMeter`, the effect lifecycle records, accounting records, `Mediation`, closure admission, and `PlanBinding`, the plan binding on a run's header; `TerminalOutcome` with its reason and cause domains, `TurnOutcome` and `DriverStop`; the execution envelope (`ExecutionEnvelopePolicy`, its overrides, `BudgetVector`, `Ceiling`, `RetryPolicy` and the `DecideRetry` contract); the `ResumeGate` seam; and the run lease's records: `LeaseHolder`, `LeaseRequest`, `TakeoverReason` with `TAKEOVER_REASONS`, `TakeoverRefusal`, and `LeasedRun`, which the `Ledger` seam's `acquire` returns; and the bodies of `budget`'s accounting control-stream kinds (`BudgetAccountOpenedBody`, `BudgetAccountReconciledBody`, `BudgetReservationHeldBody`) and of its guard's run-stream kind (`BudgetUsageConsumedBody`, T43); and the `EffectGate` seam (`DispatchPermit`, `EffectPreparation`, `EffectRecheck`, the stage-C `MarkerHook` with its `MarkerSlot`, and `DecisionDrafts`) with its records (`EffectProposal`, `EffectTicket`, `EffectView`, `EffectOutcome`, `EffectResolution`) and the four C0 `effects` bodies (`EffectIntendedBody`, `EffectDispatchedBody`, `EffectSettledBody`, `EffectResolvedBody`); and the projection contract: `Projection` with `projectEvent`, `ProjectionDeclaration`, `ProjectionCursor` and `PROJECTION_DROPPABLE_FIELDS`, and `ReplayMode` (`heniochos/replay-mode@1`) with `REPLAY_MODES`; and in-doubt recovery: `EffectGate.recover` with its request (`RecoveryRequest`, `RecoveryActions`, `RecoveringEffect`, `HelperEffect`, `ProbeAction`, `ProbeVerdict`, `ReservationHold`), its `RecoveryReport` (`heniochos/recovery-report@1`), `RECOVERY_STEPS`, `RECOVERY_ACTIONS` and `STOP_MECHANISMS`, and `ProposedEffect.repeatOf`; and the recovery guards and run close: `EffectGate.wave` (one wave of markers after one cancellation re-read), `EffectGate.close` (the closing group), `run`'s `prepare`, and the crash-loop member of `EffectOutcome` (`tool_error{resource_limit, crash_loop}`); and the resumer's records: `CodeIdentity`, `ResumeFacts` (what a resume's `ledger.run.resumed` adds), `ResumeRefusal` with `RESUME_REFUSALS`, `RESUME_STEPS`, `LeaseRequest`'s `resume` and `unpark`, `RecoveryRequest.guard`, and the `ReconstructedCallBuilder` seam `model`'s builder fills; and the persisted wait (T42): `TriggerSpec` (`heniochos/trigger@1`) with `TRIGGER_SOURCES`, `C0_TRIGGER_SOURCES`, `WAIT_TIERS`, `C0_WAIT_TIERS` and `TRIGGER_REFUSALS`, `WaitRecord`, `WaitCounters`, the `ledger.run.suspended` body `RunSuspendedBody`, `EffectGate.answer`, and SD-199's `LongHitlRefusal` with `LONG_HITL_REFUSAL` and `HITL_CLOCKS`. |
| `@heniochos/contracts/compute` | Compute | `ExecHandle`, `Command`, `ExecRequest` and `ExecCompletion`, the spawn-environment contract and `PlacementCredentials`; the probe report `ProbeReport` with `DimensionProbe`, `PROBE_DIMENSIONS`, `PREREQUISITES` and the REQ-SEC-438 `CUSTODY_TARGETS` (T49). |
| `@heniochos/contracts/model` | Model | `ModelClient` with `ModelRequest`, `ModelCallOptions` (with its `CredentialHandle`, `CredentialMode` and `DirectSecret`, T44) and the closed `ModelEvent` union; the `CallContent` port a call stores and reads content through; `heniochos/stop@1` and `heniochos/model-error@1` (`StopReason`, `ModelErrorClass`) and `ModelError`; `UsageRecord`, `CostRecord`, `PriceTable`, `CallEstimate` and `ModelCapabilities`; the canonical usage semantics over them: `USAGE_PURPOSES` with `checkPurpose`, `normalizeInput`, `combineIterations`, `usageProvenance`, `usageBreakdown`, `usageCharge`, `purposeLines`, `checkCost`, and the request provenance `callMetadata`, `captureReceipt` and `callTiming`; the `model.call.*` bodies (`ModelCallRequestedBody`, `ModelCallCompletedBody`, `ModelCallFailedBody`, `ModelCallDeltaBody`) with `ENDPOINT_CLASSES` and `MODEL_DIALECTS`. |
| `@heniochos/contracts/authority` | Authority | `DecisionPoint`, its context, the proposed effect, the decision and `Authorization`; the `heniochos/capability@2` vocabulary; approval continuations, mediation evidence, the trust evaluator, content and erasure types, the `Keystore` port and `SandboxProfile`; the flow label with `joinFlowLabels` and `untrustedSinceTrustedInput`; the `Revalidator` seam; the `AuthorizationGuard` the enforcement points check a presented `Authorization` with (`AUTHORIZATION_REFUSALS`) and `authority.decision.recorded`'s body `DecisionRecorded`; and the local identity model (`TenantRef`, `PrincipalRef`, `PrincipalAuthSession`, `IdentityRecord`), `ScopedPrincipalPort`, the principal actions with the closed `PRINCIPAL_METHODS` registry, and `PRESENCE_VERIFIER_NOT_ADMITTED`, the refusal C0 gives for want of a presence verifier; and the presets' records (T56): the grant preset document `GrantPreset` (`heniochos/grant-preset@1`), `GRANTS_BOUND_LIMITS`, and `READONLY_COMMAND_FORMS`, K3's read-only command forms that `authority`'s preset and `tools`' classifier both read; and `AUTHORITY_EVENT_KINDS`, REQ-SEC-223's six kinds by exact name, the only kinds whose kind-table entry may state `structuralPositions` (T56a); and approval stage A's records (T57): `authority.approval.resolved`'s body `ApprovalResolved`, the v4 `SubmissionRefusal` (`SUBMISSION_REFUSALS`, SR-08's answer-stage values, `answer-binding-mismatch` among them), `APPROVER_KINDS` and `SYSTEM_DECIDERS`. |
| `@heniochos/contracts/compose` | Foundation | The component model: slot keys and the slot catalogue, `SlotContract`, `Ordering`, `KnobSpec`, `ComponentDeclaration`, `ComponentIdentity`, `ComponentInstance`, `ResolvedPlan` (`heniochos/plan@1`) with `behaviorProjection`, `RunSettings`, `Component` and the `CreatedComponent` its factory returns (the filler and its disposer), `Assembly`, the knob readers with `KnobRegistration`, `knobParity` and `readKnobs`, the YAML parse seam `YamlParser` with `YAML_REFUSAL_CODES`, and the bodies of the C0 `compose.*` events: `PlanBound`, `PlanResolved` (at most `PLAN_INSTANCE_LIMIT` instances), `ComponentPlaced` and `ComponentFailed`. |
| `@heniochos/contracts/harness` | Harness | `Participant` and the ports it runs over (`RunEnv`, `RunHandle`, `RunSpec`, `PrincipalInput`); the C0 replace-and-refresh subset of `ContextControl`; instruction and skills-index items; and the verification `TaskContract` with `checkTaskContract` and `repairRounds`; `ControlStrategy` with `Directive`, `Observation` and `StrategyBinding`; the closed `CallOutcome` with its guard mapping, the assembly record and its segments, final output, concurrency and stop kinds; lineage-qualified handles, the rewind receipt, and the reveal, revocation, memory and import records. |
| `@heniochos/contracts/coordination` | Coordination | `Spawner` and `SpawnRequest`, and `DelegationTaskContract`, a delegated assignment that is never the verification `TaskContract`. |
| `@heniochos/contracts/measurement` | Measurement | `Scorer` and `ScoringSubject`: an offline scorer returns the shared outcome record, scored, not-scorable or errored. |

## The seams

The seam interfaces are declared here and nowhere else: `EventSink`, `LedgerReader`, `ModelClient`, `ExecHandle`, `DecisionPoint`, `BudgetMeter`, `Participant`, `Spawner` and `Scorer`, with `ContextControl`, `Assembly` and `YamlParser` beside them. A part implements a seam by injection: its factory takes the seams it needs and refuses at construction when one is missing. Every record a seam carries has one TypeBox source and a committed schema under `schemas/`; a drift between the two fails the build.

Some rules the types encode:

- **Model calls.** The common options (`signal`, `timeoutMs`) control a method's execution; `ModelCallOptions` controls one model call. The two never merge. Model capabilities are stated facts, each unknown spelled `unknown`, and none is derived from a vendor or dialect name.
- **Slots.** A slot key is package-scoped and versioned, `<part>/<name>@<major>`, never a bare string. The constants live in `SLOT_KEYS`, so a component package needs nothing but `contracts`. The parts that only provide components (`context`, `tools`, `instructions`, `verify`) never depend on `compose`.
- **Plans.** `heniochos/plan@1` names every value that selects behaviour, with every knob's default applied. A reported value, such as a hosted participant's reported version, is outside the behaviour projection the plan digest covers.
- **Run endings.** A run ends with exactly one `TerminalOutcome`, whose kind is one of the five run outcomes and whose cause is always stated; a driver stop suspends a run and never ends it. Every budget dimension of a resolved execution envelope is a value or `not-enforced`, and money is an exact decimal.
- **Labels.** A flow label is stored only as an encrypted reference. A join keeps the least trusted integrity, the intersection of readers and every origin edge, so joining in an untrusted input never makes a label more trusted. A new principal input resets `untrustedSinceTrustedInput`, never a label.
- **Verification.** `acceptance.required` is a task's one required set, and `binding.stopOn` lists exactly the validator instances bound to it. `maxRounds` counts the initial round plus repairs, so 3 allows two repairs. A not-scorable outcome is neither a failure nor an error.

## Example

[`examples/contracts/seams.ts`](../../examples/contracts/seams.ts) imports only the public entry points above. It declares a component for `context/notice@1`, wraps a `ModelClient` through the seam, and checks a task contract's binder set and a plan's behaviour projection before a run:

```ts
import { SLOT_KEYS, type ComponentDeclaration } from "@heniochos/contracts/compose";
import { checkTaskContract, repairRounds, type TaskContract } from "@heniochos/contracts/harness";

export const budgetNotice: ComponentDeclaration = {
  kind: "@example/notices#budgetNotice",
  version: "1.0.0",
  fills: [SLOT_KEYS.contextNotice],
  knobs: [{ name: "thresholdPercent", schema: { type: "integer", minimum: 1, maximum: 100 }, default: 80, effect: [{ observable: "model-request" }], effectTest: "notices.budget.threshold" }],
  needs: ["budget"],
  emits: [],
  placement: "in-process",
};

export const ready = (task: TaskContract) => checkTaskContract(task).ok && repairRounds(task.maxRounds) >= 0;
```

The example is compiled against the built declarations by the package's tests. Its `adopt` export attaches the wrapped client to a hand-rolled loop, and rule R9 runs it against `testkit`'s bare loop.

## Versions

Before 1.0 the minor version is the compatibility unit: a breaking change moves `0.y` to `0.(y+1)`, and every part's peer range is `^0.y.0`. `requireContractsMajor` refuses a part built against another unit. Each subpath's API report and the bump gate size every change.
