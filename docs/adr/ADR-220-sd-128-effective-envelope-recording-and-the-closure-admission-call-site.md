# ADR-220: SD-128 — the effective execution envelope at run start, the closure admission call site, and each limit's tool-batch check point

- **Status:** Accepted
- **Date:** 2026-11-18
- **Ticket:** T64
- **Requirement ids:** REQ-KRN-111 (its requirement branch), REQ-KRN-112, REQ-KRN-113, REQ-KRN-114, REQ-KRN-116, REQ-POS-102, REQ-POS-200, REQ-POS-502, REQ-POS-700, REQ-POS-702, REQ-POS-1115 (shared decision SD-128, consumers T90 and T94; gap MAP-F G-1 and G-4; hand-offs D-T9-5, D-T23-5, D-T43-9)
- **Spec:** §9.6 (the kernel's C0 slice); K1 §5.5 rules 1–4 and 8 (K1:770–790); K1:1417–1422; X1r1 canonical-event-registry.csv:3535 (`ledger.run.created` carries `effectiveEnvelope`, every dimension a value or `not-enforced`); X3 §5.2 (the closure's protected events)

## Context

T51 left the kernel's admission to T64: its header refused only a missing run seam or an invalid strategy binding. Four things had no call site:
- **The effective envelope.** K1 §5.5 rule 1 and REQ-POS-1115 say the resolved vector is recorded at run start. X1's registry puts it on `ledger.run.created` as `effectiveEnvelope`. The coordinator's ruling of 2026-11-16 moved D-T23-5's last piece here. Neither `RunHeader` nor `heniochos/ledger/run-created@1` had the member.
- **The closure.** T9's pure `evaluateClosure` (packages/contracts/src/run/rules.ts:95) had no caller at run admission, the only C0 admitting part (gap MAP-F G-1). Every transition's `maxEncodedBytes` was `unknown` (D-T9-5, OBS-T3-002).
- **The tool-batch declaration.** REQ-POS-502 says each limit states whether it is checked before or after a tool batch (gap MAP-F G-4). Nothing stated it.
- **Unpriced spend and requirements at admission.** T43's guard refuses the first unpriced call `refused/budget_unpriced`, but only after `ledger.run.started` is committed. `StrategyDeclaration.requires` had no member for children, sub-calls or a code isolate (K1:1417).

## Decision

1. **The record** (`contracts` 0.28.0, breaking).
   - `heniochos/effective-execution-envelope@1` (`EffectiveExecutionEnvelope`, `./run`; sources/control.ts) holds `profile`, the 13-dimension `budget` (each a value or `not-enforced`), the five `guards`, and `toolBatch`, each limit's check point. Every member is bounded, so the generator derives the body size (ADR-105).
   - It is optional on `RunHeader` and on `ledger.run.created`'s body, under the same ids. `ledger` copies it from the header into the created body (header.ts), and its pinned schema digest moves. `ledger.run.created`'s `maxBodyBytes` regenerates from 2,511 to 5,306.
   - The glossary bans a bare "envelope", so the type and schema id say "execution envelope". The registry's member name `effectiveEnvelope` is kept.
2. **The admission order** (packages/kernel/src/admission.ts and kernel.ts `drive`). Each check runs only when the ones before it pass, and a failure ends the header with its typed refusal:
   1. a missing run seam;
   2. the strategy binding;
   3. the execution envelope: every dimension a value or `not-enforced` (`config_invalid`), and no C0-required ceiling removed (`limit_not_finite`, budget's `C0_FINITE_DIMENSIONS`), both `refused/definition_invalid`;
   4. the strategy's declared requirements, `refused/unsupported_requirement` with no fallback strategy. The C0 kernel drives no child, sub-call, code isolate, declared final output or validator, so declaring one is refused whatever is bound. Tools need the bound dispatch, and exec an `ExecHandle`;
   5. a cost ceiling over a model whose `tariff` dep gives none, with no `unpricedOverride` recorded in the definition: `refused/budget_unpriced`, refusal `tariff_bound_missing`;
   6. the closure, last and exactly once.

   The guard factory now receives the run's admitted `policy` and any `unpricedOverride`, so the guard enforces the recorded envelope.
3. **The closure call site** (`admitClosure`, exported for T90 and T94). The composition supplies the reserve (`KernelDefinition.closure`: the profile without `limits` and `transitions`). The kernel takes `limits` from `Ledger.describe().capabilities`.
   - **The demand.** It is the kernel's closing commit with an empty frontier: the open step's `ledger.step.closed`, the turn's `ledger.turn.closed` and the terminal outcome, each with multiplicity 1. Those are X3 §5.2's three protected events with no frontier. This ADR reads the closure summary and the recovery anchor, which have no C0 kinds, as the turn and step closes. That reading goes to REC.2.
   - **Each transition's maximum.** It is the whole encoded record, envelope overhead included, so a bound is never under-counted. That reading is the coordinator's ruling 1 on OBS-T3-002 (2026-11-18), recorded here and open for REC.2.
     - The committed event-envelope schema bounds neither `schema.id`, `kind`, `causes`, `evidence.coverage` nor `attrs`, measured with `tooling/registry/bound.mjs`. So no sum of envelope and body is derivable.
     - The bound used is the store's declared per-record limit, which every appended record already meets. It applies when every kind the transition commits is stated in the generated `kindTable` with a body that fits that limit; otherwise the maximum is `unknown`, and `evaluateClosure` refuses it with `closure_maximum_unknown`.
   - **The refusal.** A refused closure is `refused/budget_insufficient`, carrying the closure code.
4. **Each limit's tool-batch check point** (`LIMIT_CHECKS`, recorded in every `effectiveEnvelope` and tabled in the kernel README):
   - `before`: `steps`, `tool_calls`, `spawns`, `recursion_depth` and `maxParallelCalls`. The batch's tool-call total is checked against the remainder before any call dispatches, and then each call is admitted.
   - `after`: `model_calls`, the token totals, `cost_usd`, `sandbox_ms`, `ledger_events` and the three outcome guards.
   - `both`: `turn_wall_ms`, `run_wall_ms` and `noProgressMs`. Each call's admission checks the clock, and the kernel calls the guard's `tick` before every decision, so tool time counts and a batch that overran ends the run even when the strategy would finish.
5. **The loop-shape counters across a resume** (D-T43-9's kernel half). The guard folds its counters from its own `budget.usage.consumed` records. These are written under producer `budget` through the run's writer, which the kernel opens with `KERNEL_PRODUCERS`. A fresh guard over the run reads the counters the live guard holds at each record, and a model retry never resets them. Outcomes after the guard's last record are folded at T78's resume, from the effects' settlements.

## Consequences

- Every peer range moves to `^0.28.0`, together with `CONTRACTS_MAJOR` and the reference-part literal. `ledger` moves to 0.10.0, because `HEADER_SCHEMAS`' digest literal changed, and `kernel` to 0.2.0.
- A real store commits the record (`packages/ledger/test/header.test.ts`, memory and SQLite). The kernel's suite proves the order, the record, the closure call and each exit over T51's stand-ins.
- The generated types reprint some members of other types in a new order. That is a side effect of the new registered source and sizes as breaking, inside the same move.
- A closure transition is bounded by the record limit, not by its body. On today's stores the protected reserve must cover three 64 KiB records (196,608 bytes) for a run with nothing open.
- AC1's probe-none and component-dependency branches, AC2, AC7–AC11, and the A-11 ADR moved to T64a by ruling 1. This ADR decides none of them.

## Alternatives considered

- **An additive form.** Adding a member to `RunHeader` or to `RunCreatedBody` changes a declaration, which the classifier sizes as breaking (T33 and T49 took the same move). A new kind would have been invented, which the rules forbid. `kernel.strategy.bound`'s body is also a contracts type. So no additive form holds.
- **Envelope overhead plus body maximum.** That would be tighter, but the envelope schema is unbounded, so it would have to be typed in by hand. ADR-105 and D-T9-5 forbid that.
- **Leaving unpriced admission to the guard's first call.** That refuses only after `ledger.run.started`, which is not "at admission" (K1 §5.5 rule 4).
- **Checking the tool-call ceiling per call only.** The guard counts a call at its outcome, so per-call admission alone lets a batch overshoot by its size less one.

## Revisit trigger

- REC.2 rules on the closure-transition reading or on OBS-T3-002.
- The event-envelope schema gains bounds on its open members.
- A ticket adds children, sub-calls, a code isolate, final outputs or validators to the kernel (C1).
- T78's resume lands the post-record counter fold.
