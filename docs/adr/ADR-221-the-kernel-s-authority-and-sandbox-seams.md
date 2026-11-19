# ADR-221: The kernel's authority and sandbox seams

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T64a
- **Requirement ids:** REQ-KRN-126, REQ-DX-151, REQ-POS-106, REQ-POS-209, REQ-POS-221, REQ-POS-323, REQ-POS-408, REQ-POS-411 (consumers T65, T90, T94; hand-offs D-T43-9, D-T48-3, D-T49-4, D-T55-6, D-T56-5, D-T61-4)
- **Spec:** §9.6 (REQ-KRN-126: the kernel holds no authority; every effect passes `DecisionPoint` and every command runs through `ExecHandle`); §12.6 (REQ-DX-151); §2.5 invariant 2 (current authority); §3.4.1 INJ-04f; K1 §6.3 rows 20–26; `leg-amendments-r1.csv` HOST-01j and HOST-03a

## Context

T64 was split at the authority and sandbox seam (the coordinator's ruling 1 of 2026-11-18). T51's kernel handed a whole dispatch to an injected `ToolDispatch` together with the raw `RunEnv`. So nothing showed that every effect passed the decision point, or that a command carried its `Authorization`. The kernel's graph row (`package-graph.csv:33`) is `contracts;budget;context;tools`. It may not import `authority`, `sandbox`, `effects` or `ledger`. Everything it uses from them must arrive through seams typed in `contracts`.

Six owed rows needed a kernel half:
- the materialise hook (D-T48-3);
- the admission seam that records `authority.grants.bound`, with the `GRANTS_BOUND_LIMITS` check (D-T49-4);
- each proposal's command and facts (D-T55-6);
- the decision context from a provider (D-T56-5);
- a `sandbox` producer and the run's mode for the fence recorder (D-T61-4);
- the guard's sandbox-time charge (D-T43-9; T64 passed no `measured`, kernel.ts:288 at 03fd67f).

## Decision

1. **The admission seam** (`KernelAdmission`, `packages/kernel/src/wiring.ts`). It is called once per run, after T64's unpriced check and before the closure, which stays last. It is given the run, its spec, its mode and the run's part sink, and it answers with the probe reports and the `authority.grants.bound` body to record. It never answers with a profile.
   - A command-requiring strategy (`requires.tools: "exec"`) is refused `refused/enforcement_unavailable` by `sandbox`, cause `infrastructure` (K1 row 25, `sandbox.probe_none`), in either of two cases: no probe report, or a report at level `none`. C0 records no named weaker grant, because every weaker mode is refused at C0 (ADR-179). The same refusal applies with no seam bound, or when the seam throws: enforcement cannot be established, so admission fails closed.
   - Authority's own refusal ends the header by its K1 reason (S3 §3.7): `denied`, `enforcement_unavailable`, `definition_invalid` or `unsupported_requirement`.
   - Grants past any `GRANTS_BOUND_LIMITS` bound are refused `refused/definition_invalid` with code `bounds_exceeded` before the header commits, as `admit` refuses an over-bound `presets` (admit.ts:180).
   - Otherwise `RunHeader.grantsBound` is set, and the header records `authority.grants.bound` after `compose.plan.bound` under producer `authority`.
   - **Two phases.** Authority's `AuthorityDeps.header` must resolve with the committed record, but the kernel commits the header only after its own remaining checks. So the seam answers first, and `recorded` settles authority's header seam once: with the committed record, read back from the run, or with the refusal on every path that commits none.
2. **Effects, call by call** (`ToolPlane`, `DecisionInputs`). For each call:
   - the plane proposes the effect, its tool and any command;
   - the kernel hands `decisions.facts` the proposal's facts, with an exec call's command (D-T55-6);
   - it decides through `RunEnv.decide` with the context `decisions.context` gives (D-T56-5).

   The verdict's fact is the handling table's `authority.permit`, `authority.deny` or `authority.ask`:
   - A deny is the call's typed `denied` outcome, carrying the decision's record.
   - Only a permit reaches the plane's `execute`, with a `Permit` of the effect and its `Authorization`.
   - A command-requiring strategy's permit also carries the run's `ExecHandle` under that authorization. The kernel stamps the authorization on every `ExecRequest` and replaces whatever the plane set. It passes the request through otherwise unchanged. A strategy that declares no exec is offered no exec path.
   - The kernel never mints, checks or reuses an authorization: the enforcement point does (AUTHORIZATION_VECTORS).
3. **An `ask`** dispatches nothing: no command reaches `ExecHandle`, and no later call of the batch runs. Until T65 builds the durable wait, the interim uses only existing values:
   - the outcomes of the calls before it are observed;
   - the turn closes with `TurnOutcome` `awaiting_decision`;
   - the kernel stops with a new `KernelExit` variant, `awaiting_decision` with the approval id;
   - no terminal is written, and `done` stays pending.

   No kind or table row is added. T65 replaces this interim (D-T57-5's kernel half; T64a ruling 1).
4. **A faulting decision point.** A new fact class, `authority.fault` (K1 rows 20 and 29), ends the run `failed/seam_fault` with cause `infrastructure` (REQ-DX-151; HOST-01j). A host seam's fault stays row 29's, with cause `subject` (table.ts:68). It covers a decision point that throws, one that answers no typed decision, and a context provider that throws. The error class is `decision_point_threw` or `decision_malformed`, and the fault ends the run at its first occurrence, with no retry. The run seam has no slot key, so no `kernel.seam.faulted` is recorded and the terminal names no `seam`.
5. **No weaker sandbox mode.** A call whose requirements include `sandbox.weaken` (running a command outside the sandbox is `sandbox.weaken{mode: "none"}` under `capability@2`) is decided like any other. On a permit or an ask it is still never dispatched or offered as a prompt. Instead the plane's `refused` renders it as the call's typed tool result, with the reason `presence_verifier_not_admitted` (REQ-ARCH-1500; INJ-04f: with and without a grant, nothing runs unsandboxed). A deny stays the decision's own outcome.
6. **The workspace and the backend.** The `Materialize` hook runs once per run, before the placement's first command (or file call), and its refusal holds every command (D-T48-3). A hook that throws is `recovery_required`. An `ExecHandle` that throws, or answers a completion with no measured time, is the backend lost: `failed/sandbox_unavailable`, cause `infrastructure` (K1 row 26). Unmeasured time is never charged as zero.
7. **Sandbox time** (D-T43-9). Each command's `ExecCompletion.ms` is summed per call, and the sum reaches `onToolOutcome(outcome, { sandboxMs })`. The guard's own check then ends a run past `sandbox_ms` with `budget_exhausted`.
8. **The run's part sink** (D-T61-4, D-T46-7). It is an `EventSink` that appends only kinds the registry gives the owner `sandbox`. It appends on the run's stream through the run's writer, after the header and before the terminal. Otherwise it refuses `header_order`, `owner_mismatch` or `after_terminal`. `KERNEL_PRODUCERS` gains `authority` and `sandbox`. The kernel states no new kind.
9. **Budget extensions** (REQ-DX-151). `budgetExtension(dimension, by)` phrases one as `capability@2`'s `budget.extend` over the dimension's meter (`BUDGET_METERS`). The C0 kernel requests none: exhaustion ends the run (`onExhausted: 'yield_to_principal'` is C1, K1:709), and no ceiling is raised.
10. **REQ-POS-221's property** (`tooling/api/capabilities.mjs`, LV-11 `pos-221.capability-broker`). Over the committed API reports, no function, const or class export outside `@heniochos/authority` yields `Authorization`, `Decision`, `DecisionPoint` or `Revalidator` in a positive position. A positive position is a return type, a member's type or a method's return, never a parameter, followed through the package's own declarations. testkit's stand-ins pass only while every edge to testkit is a dev edge.
11. **The static check** (`packages/kernel/test/wiring.test.ts`). It reads kernel source and fails on any of these: the name `SandboxProfile`, a settings or policy layer function, `process`, a `node:` import, or a profile field read or written (`fs`, `net`, `environment`, `allowlist`, `deny`, `allow`, `write`, `forbid`, `extensions`).

## Consequences

- **Versions.** `kernel` 0.3.0 is breaking-sized: `ToolDispatch` is replaced by `ToolPlane`, `KernelDeps` and `KernelExit` gain members, and the `tools` edge (`^0.1.0`, dev `workspace:*`) joins its peers. `testkit` 0.8.0 gains `createFakeProbe`, an `EnforcementBackend`-shaped probe over contracts types (HOST-03a's seam fake); its `KIT_VERSION` moves, so it sizes as breaking, and every testkit edge stays `workspace:*`.
- **T94's bindings.**
  - `admit` over `createAuthority().admit` with the run's `SandboxProvider`. `recorded` resolves authority's `header` promise.
  - `decisions.context` from `mediationContext`, and `facts` as the store `createDecisionPoint`'s `facts` reads by effect.
  - The plane over tools' intake and output and `RunEnv.effects`.
  - The part sink as `MacosBackendDeps.record`, and the sandbox recorder's (D-T46-7).
- **The gate.** `EffectGate.begin` decides with its own decision point. T94 must commit the intent with the kernel's decision, not a second one, or bind the gate's decide to answer with the decision the kernel already made for that effect. This is recorded for T94 and REC.2.
- **Records.** A deny's and a refusal's typed outcomes are not appended by the kernel. The gate settles a denied effect, and the sandbox records its own refusal on the part sink (D-T46-7), both at T94.
- Every composed half stays T94's (D-T64a-1). The kernel suite proves each kernel half over stand-ins.

## Alternatives considered

- **Keep `ToolDispatch` with the raw `RunEnv`.** Nothing would show that every effect passed the decision point or that a command carried its authorization.
- **Decide inside the gate only (`RunEnv.effects.begin`).** The gate's ticket carries no `Authorization`, so the kernel could not hand one to `ExecHandle`, and a run with no gate would have no decision path.
- **A separate probe seam.** It would probe twice. The probe-none refusal and D-T49-4's seam are one admission step.
- **Answer an `ask` with a typed `denied`.** That fabricates a denial the decision point did not make.
- **Make the `ask` a driver stop.** `DriverStop` is a closed `contracts` set with no such value.
- **Retry a faulting decision point.** A retried decision on a faulting authority is never safer, so admission and dispatch fail closed.

## Revisit trigger

- T65 builds the durable `awaiting_decision` wait and replaces decision 3's interim.
- T94's composition binds these seams, the gate's decision above included.
- C1 adds `onExhausted: 'yield_to_principal'` (the first `budget.extend` request), or an admitted presence verifier (weaker modes).
- REC.2 rules on the gate's decision, the part sink's scope, or the seam-fault naming.
