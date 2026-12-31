# @heniochos/effects

The effects part records and recovers every action a run takes on the world. It holds the
vocabulary (the effect classes and the delivery table, the registry rule for idempotency modes, the
recovery plan recorded with every intent, the idempotency key's input and exclusion rule, the
failure classes, and the attempt cap over a durable attempt count) and the `EffectGate`, the one
path from a tool call to a durable effect. The one dependency is `@heniochos/contracts`; the ledger
arrives through the injected `RunWriter`, `LedgerReader` and `RunLease` seams. The gate's `recover`
is the in-doubt procedure after a takeover, and its `close` writes the run's closing group. The replay part's C0 slice is the
`@heniochos/effects/replay` subpath, with `inspect` and the resumer (`createResumer`). This page also
carries the hand-rolled adoption of `ledger` and `effects`, the crash matrix and the conformance kit
that runs them.

This package contains no third-party proprietary material.

## Classes and delivery

`effects` adopts `heniochos/effect-class@1` (`pure`, `observe`, `idempotent`, `compensable`,
`irreversible`) and the idempotency modes from `@heniochos/contracts/run` unchanged. Every intent
records its class under `EFFECT_CLASS_VOCABULARY`, so each run records the class set it ran under.
`DELIVERY` is the per-class table:

| class | dispatch | world change | outcome seen |
|---|---|---|---|
| `pure` | recompute | none | once |
| `observe` | at least once | none | once |
| `idempotent` | at least once | at most once | once |
| `compensable` | at most once | at most once | once |
| `irreversible` | at most once | at most once | once |

No part promises that an external action ran a single time: an attempt may run again across a
crash, and only the declared mode bounds what it does to the world.

`checkEffectSpec` is the registry rule: an `idempotent` tool declares `natural`, `precondition` or
`key`, and `none` is refused `idempotency_mode_required`. A `compensable` or `irreversible` tool may
declare `key` to forward the effect's key (`keyForwarding`), and its recovery never relies on it.

## The recovery plan

`derivePlan(spec, policy)` gives one intent's `RecoveryPlan`: its delivery, its doubt action (with a
fallback after an indeterminate probe), its `unknown` policy for the spec's boundary and its attempt
cap (default 3). It is pure and total over the class, mode, probe, compensation and boundary.
`effectDelivery` builds the `EffectDelivery` record an intent carries: the class, mode and boundary,
the key bound to the argument digest, and the plan. On resume, `resumePlan` keeps the recorded plan,
makes it more cautious through `mergePlans` only when the tool's current class rose, and surfaces,
never re-executes, an effect whose tool the registry no longer has. `planPolicy` checks a run's
policy (`unknown_policy_invalid`, `max_attempts_invalid`, `effect_boundary_unknown`).

## Keys

`effectKey({ runId, effect })` is the default idempotency key, `sha256(JCS({ runId, effect }))`,
through the one derivation in `contracts`. It is the same across every attempt, writer, takeover and
recovery of an effect. Any other member of the input, a provider call id, an attempt number or a
fence among them, is refused `key_input_excluded`. `bindKey` binds the key to the intent's argument
digest, and `checkKeyBinding` refuses a dispatch with other arguments (`key_args_mismatch`).

## Failures and the attempt cap

`classifyFailure` puts every failed attempt in one of `FAILURE_CLASSES`: `fatal`,
`retryable-after-delay` or `transient`. `attemptCount` reads an effect's attempts from its committed
`effects.effect.dispatched` markers, so an attempt killed before it records an outcome still counts.
`nextAttempt` and `admitAttempt` give the next attempt, or `capped` once the plan's cap is reached.

## The gate

`createEffectGate(config, { writer, reader, lease, decide, decisionDrafts, cancel? })` refuses to
exist without its decision point: every tool call that passes intake becomes an effect, and no
setting skips the journal.

- `begin` gives the call a run-local ordinal, asks the decision point, and commits
  `effects.effect.intended` with the decision's own authority drafts in one group. A deny settles in
  that group. An immediate permit of a `pure`, `observe` or `idempotent` (not precondition) call
  folds its first marker into the group.
- `dispatch` re-checks an approved call (`recheck_required`, `digest_mismatch`, `input_invalid`,
  `authorization_mismatch`, `recheck_denied`), takes the next attempt from the durable count, runs
  the stage-C hook, re-checks the run's cancellation and, for an at-most-once class, the last third
  of the lease (`lease_low`). Only then does it commit the marker and hand out the permit.
- `settle` and `resolve` commit once each. The store's unique slots refuse a second marker for an
  attempt, a second settle and a second resolve. A settle about an earlier writer's attempt records
  `mediation: 'reconstructed'`.
- `wave` dispatches a batch: each entry is prepared as `dispatch` prepares it, the run's
  cancellation is re-read once after every wait, and the markers commit as one group. A pending
  cancel settles the whole wave `abandoned{cancelled}` in one group, with no marker. `dispatch` is a
  wave of one.
- `run` does all four. A `pure` call that completes before any other effect is intended commits as
  one group. `prepare` reads a preparation (a precondition) after the decide group; the marker then
  never folds. When an `idempotent` attempt's cooperative stop goes unacknowledged
  (`timeout{stop: 'cooperative', acknowledged: false}`), `run` re-executes it as attempt n+1 under
  its own key or the first marker's precondition and settles with that attempt's outcome, so the
  model never sees the doubt. Without a new attempt (a cancel, a lost lease, a denied re-check) it
  settles `unknown{stop_unacknowledged}`. Above `observe`, such a stop always settles `unknown`,
  never `timeout`.
- `view` is the fold (`foldEvent`, `viewOf`) over committed events. Until a settle commits, the
  outcome is `unknown`.

A never-dispatched effect settles `abandoned` with its reason: `cancelled`, `recheck_denied`,
`approval_expired` (only past the approval request's recorded deadline) or `run_ended` (only in the
closing group). `wordingOf` gives the model-facing wording: `abandoned` is "not started", and
`unknown` "may or may not have run" (`EFFECT_WORDING`).

An effect cut off after its marker reads `in_doubt`, and `dispatch` refuses it
(`effect_in_doubt`): only `recover` sends it again. A lost lease stops the gate. Each
permit's `signal` is aborted, then its `kill` signal after `graceMs`, and every later call is
refused `superseded` or `ledger_unavailable`. `GATE_REFUSALS` lists the codes, and
`EFFECT_EVENT_SCHEMAS` names the four committed bodies.

## Answering a pending approval (`EffectGate.answer`)

A tool call awaiting approval is the durable `pending_approval` state of its effect, inside its run, with its arguments sealed in the intent (REQ-POS-805; T42). `answer(effect, { context, actions })` resolves it from that record alone, from any surface and after any process loss: the call presented again must match the recorded arguments (`digest_mismatch` otherwise, with nothing written), and its authority is the revalidate seam's decision over the recorded approval (`recorded: { kind: 'pending-approval', approval, binding, deadline }`). An `ask` keeps it pending and writes nothing, a `deny` settles it `denied`, and a `permit` dispatches attempt 1 and settles it. At or past the recorded deadline the answer takes the typed default deny, `abandoned{approval_expired}`. A wake, a sweep or a resume never authorizes it: recovery leaves it pending.

## Recovery

`recover({ takeover, placements, context, actions, receipt? })` runs one procedure, in one order
(ADR-159), on a gate built over the writer and lease a takeover returned. The gate also takes
`fence` (a `ComputeFence`), `revalidator` (refused `revalidator_missing` without it) and
`reservations` (a `ReservationHold`).

1. **Acquire.** The writer holds the fence the takeover raised (`takeover_mismatch` otherwise), and
   the lease renews as held.
2. **Fence compute.** The previous holder generation is stopped on the run's placements. A stop
   counts only when it is `confirmed` by a stop mechanism, about that generation and a run
   placement, with no residual holder, and its proof is a committed record of this run (`stopOf`).
   Anything else is `unproven` with its reason: `fence_unavailable`, `fence_failed`, `stop_held`,
   `stop_unsupported` (a cooperative cancel), `stop_evidence_invalid`, `stop_evidence_mismatch`,
   `stop_evidence_unrecorded` or `previous_holder_unknown`. An elapsed attempt deadline never
   counts.
3. **Fold** the run again from committed events.
4. **Act** on each effect by ordinal, by `RECOVERY_TABLE` (`recoveryAction`):
   - A pending approval stays pending.
   - A permitted effect with no marker is dispatched as attempt 1.
   - An in-doubt effect follows its recorded plan: recompute (`pure`), re-execute with the same key
     or recorded precondition (`observe`, `idempotent`), probe, compensate, or settle `unknown`
     (reconstructed).
   - A settled `unknown` nobody resolved is re-executed, probed or compensated, then resolved.
     Otherwise it stays surfaced.
   - Every new attempt presents the intent's recorded arguments (`propose`; `digest_mismatch`
     otherwise), is revalidated through the revalidate seam, admitted by the durable attempt count
     and marked before it runs. A precondition re-execution uses the precondition the first marker
     recorded, never one read now.
   - A first attempt of a precondition effect, one with no marker, reads its precondition through
     the gate's `firstPrecondition` after the lease is asserted (ADR-342): the read goes on its marker
     and permit, a failed own check settles it `abandoned` `cancelled` with nothing marked, and no
     reader, no read possible or a throw refuses it `precondition_required` with nothing written.
   - A permitted effect whose re-check is denied, or whose run is cancelled, settles `abandoned`
     with that reason.
   - An effect whose durable attempts reached the cap (`attempt_cap_reached`) settles typed, never
     crashing again: `tool_error{resource_limit, crash_loop}` for `pure`, `observe` and `idempotent`,
     `unknown{crash_loop}` for `compensable` and `irreversible`, and a capped re-execution of a
     settled `unknown` resolves it `unresolved`.
   - A probe or a compensation is a new decided helper effect. Only a read-your-writes
     `not_applied` probe allows a re-dispatch; any other answer takes the plan's fallback.
   - A probe, compensation or re-dispatch of a `compensable` or `irreversible` effect waits for a
     confirmed stop. Without one it is `quarantine`d and stays in doubt, with the stop's reason.
     Its recovery records name the stop's proof as their causes.
5. **Report** a `RecoveryReport`, which holds:
   - the steps, the takeover and the stop;
   - one row per effect (found state, action, state after, attempts and reason);
   - the interrupted effects with their attempt and stable key;
   - each uncertain effect with its `unknown` policy;
   - the effects whose reservation `reservations.hold` kept;
   - `end: failed/unresolved_effects` when a policy is `fail`;
   - `successClosure`, which is `refused` while anything stays uncertain.

The `ask` policy is C1: a gate refuses it (`ask_unsupported`), and a recorded `ask` is reported
refused. A later proposal with the tool and argument digest of an unresolved `unknown` effect carries
`repeatOf` to the decision point and on its intent. A delivery receipt never settles anything.

## Closing the run and after it

`close(terminal)` writes the closing group (ADR-160): a still-dispatched effect settles
`unknown{run_closed}`, a never-dispatched one `abandoned{run_ended}`, and every `unknown` nobody
resolved resolves `unresolved` with `by: 'run_close'`, all before `terminal`, the run's terminal
event, in one group (`terminal_invalid` for any other group). It resolves with the views of the
effects it closed, and stops every attempt still running. A caller that appends its run's terminal
itself uses `closeWith(gate, group, write)`, which hands `write` the same group to commit (ADR-458).

A terminal run takes nothing more on its run stream. The gate (a fresh one too, from the fold's
`TERMINAL_KINDS`) refuses every new effect, attempt, settle and recovery `subject_terminal`. A late
result or a principal's word about an effect it left uncertain is a reconciliation fact: `resolve`
writes it to the subject's recovery stream, the `recovery` sink the composer binds to the terminal
event (`recovery_stream_missing` without it). A probe, compensation or re-execution is refused
`recovery_work_required`: it runs in a separately admitted recovery-work run. `admitRecoveryWork`
admits one when the subject is terminal at exactly the named event, the effect is one it left
uncertain, its recorded plan declares the work, and the work runs in another run of the subject's
scope. The admitted run receives the subject's protected work account (`closure.protected.work`).
`reconcileWork` checks the admission again and records the work's finding, evidenced by a committed
settle of the work run, on the subject's recovery stream. `RECOVERY_WORK_REFUSALS` lists the codes.

## Replay (`@heniochos/effects/replay`)

`REPLAY_MODE_TABLE` publishes `heniochos/replay-mode@1`. Each of the six modes, and the hosted row,
states what is served, what is recomputed or re-executed, which effect classes may run, what is
guaranteed identical, its typed divergence or refusal codes, what erased content does, and its tier
(ADR-157).

- **C0 admission.** `admitReplay({ mode })` admits `inspect` and `resume` (the Resumer serves
  `resume`). It refuses `verify`, `fork`, `counterfactual` and `counterfactual-gated` with
  `replay_mode_not_served`, a restart from a step with `restart_not_served`, time travel with
  `time_travel_not_served`, and anything else with `replay_mode_unknown`. Each of those makes a new
  run linked to its source from C1, and no mode rewrites a source record.
- **Never re-executed.** Inside a recorded run nothing is re-executed against the world, except
  in-doubt recovery during resume. A recorded model response and a recorded effect outcome are
  served from the record, never sent again. Durability means event reconstruction, not a
  deterministic re-run of a model call.
- **`inspect(deps, run, { at, content })`** folds the run to position `at` (default its head). It
  first checks the chain through `deps.verify`, the ledger's `verify`, and refuses `chain_broken` at
  or after the first bad position. It also refuses `run_unknown` and `position_unavailable`. The view
  holds the effect table (`EFFECTS_PROJECTION`, the effect-state fold on the projection contract) and
  each injected projection: state, transcript, handles and budget. It also lists every content
  reference up to `at`. With `content: true`, each reference is read through `deps.content`, the
  ledger reader's content read with its injected `Keystore` port. A reference that cannot be read is
  its typed placeholder (`erased`, `redacted`, `expired`, `missing`, `corrupt` or `unavailable`).
  Without `content: true`, the view is metadata-only. It reads the same on every call, appends
  nothing, and holds no model client, tool or gate. `REPLAY_REFUSALS` lists the codes.

## The resumer (`createResumer`, `@heniochos/effects/replay`)

`createResumer(config, deps)` rebuilds a run from the ledger alone and hands it back to its
participant (ADR-161). Its seams are injected: `deps.ledger` (the `Ledger` seam's reader and
`acquire`), the run's `producers`, `effects` (the composer's gate factory over a taken-over writer),
`verify` (the ledger's chain check), `versions` (the reader's `decode` and the stamps it supports)
and `callFailed`, `model`'s `failedDraft` through the `ReconstructedCallBuilder` seam type (ADR-162).
It never imports `ledger` or `model`.

- **`resume(run, options)`** runs `RESUME_STEPS` in order. It reads and admits with nothing appended
  and no fence. Then it takes the run over: `ledger.run.resumed` records `ResumeFacts`, which are the
  snapshot used, the pinned code check with its `result`, and the resumes since the last progress
  fact. Next it calls the gate's `recover`, whose `guard` is the crash-loop guard. Then it closes
  each cut-off model call, re-validates approvals and permits, refolds the participant's
  projections, and hands back the state, the writer, the lease, the gate and a `ReplayJournal`.
  - **Refusals.** A refused resume returns one of the six `RESUME_REFUSALS` values (`closed`, `held`,
    `parked`, `schema_version_unsupported`, `resume_code_mismatch`, `history_unavailable`) and
    appends nothing. With `onRefusal: 'close'`, a version or code refusal takes the fence and ends
    the run `refused/<code>` after the closing group.
  - **Snapshots.** A snapshot is used only when its format, fold implementation digest, anchor hash
    and state digest all check. C0 writes none, so its resume is a full replay.
- **Code identity.** `checkCode(recorded, running)` is the pinned check. A plan digest and strategy
  binding must equal the ones recorded at start. A hand-rolled loop's `codeIdentity`, or a hosted
  participant's package and version, is recorded on the run's first resume (`recorded`) and must
  match after that.
- **The crash-loop park.** After `maxResumesWithoutProgress` resumes (default 5) with no progress
  fact (`PROGRESS_KINDS`, or a settle with a definite outcome), the guard appends `ledger.run.parked`
  and releases the lease. The count is read back from durable records. Further resumes are refused
  `parked`, and `suspended(candidates)` skips a parked run.
  - **Unpark.** `unpark(run, { by, operation }, options)` records `ledger.run.unparked` first in the
    takeover group and resumes, with the count starting again from one. A repeat with the same
    operation id appends nothing.
  - **Cancel.** `cancel(run, terminal, options)` takes the run over and writes the closing group,
    with no recovery.
- **Model calls.** A `model.call.requested` with no terminal record is closed by a reconstructed
  `model.call.failed` (`aborted`, `driver_stop`), written under `model`'s producer before any new
  request. The retry policy may send it again only when its recorded `effectCeiling` is at most
  `observe`. Above that, the reconstruction carries `providerEffects: 'may_have_run'`, the call is
  never sent again, and the strategy gets it as a typed observation.
- **Approvals, permits and deadlines.** A permit with no marker is re-checked through `recover`'s
  dispatch action, against its recorded argument digest and current policy. It then runs as attempt
  1, or settles `abandoned{recheck_denied}`. An approval whose recorded deadline has passed takes the
  typed default deny, `abandoned{approval_expired}`. Each interrupted attempt's recorded deadline is
  compared as an instant. `inactivity(timeoutMs, deadline)` is a heartbeat timer whose beat resets
  only the tool's own inactivity timeout, and it records nothing.
- **The replay journal.** `journal.next({ name, kind })` checks the code's next intent against the one
  recorded at the next run-local ordinal. It serves a settled effect from the journal, or answers
  `live`. A different kind (effect class) or tool name is a typed `nondeterminism` answer: the run
  ends `failed/nondeterminism` and nothing is re-executed. One tool name at two ordinals replays
  without error. `RESUMER_ERRORS` lists the codes for the operational failures.

## Adopting `ledger` and `effects` by hand

A loop with no kernel, tools or authority part adopts the two parts together (R3 §3.5;
REQ-RUN-306). It opens its run on a store, takes the run over after any start and calls `recover`
first, and makes each tool call one durable effect through the six methods: `begin`, `dispatch`,
`settle`, `resolve`, `recover` and `run`. It gets durable intents and markers, a key from ledger
identity bound to the recorded arguments, a typed `unknown` instead of a silent duplicate, recovery
by class, and a run lease that refuses a second live holder and fences a superseded writer. It loses
enforced authority (its decision is recorded, not mediated), the call pipeline's typed classes (it
declares each class itself) and budgets. Without a ledger the gate cannot exist.

The loop below is `test/hand-rolled.ts`, as it is. The kit runs it on the bare loop over a memory store (S2), as the crash matrix's
`hand-rolled` target over SQLite, and in a case that checks each guarantee through the six methods.
It loads only `@heniochos/ledger` and `@heniochos/effects`, with types from `@heniochos/contracts`.

```ts
// A hand-rolled loop that adopts only `ledger` and `effects` (R3 §3.5; REQ-RUN-306). No kernel, tools or
// authority part: the loop opens its run on a store, takes it over after any start and recovers first,
// and makes each tool call one durable effect through the `EffectGate`. It gets durable intents and
// markers, a key bound to the recorded arguments, a typed `unknown` instead of a silent duplicate,
// recovery by class and a run lease that fences a second process. Its decision is its own, recorded as
// `authority.decision.recorded`, and is not enforced authority.
import type { RunRef } from "@heniochos/contracts";
import type { DecisionContext, DecisionPoint, Revalidator } from "@heniochos/contracts/authority";
import type { ComputeFence, FenceTarget } from "@heniochos/contracts/compute";
import type {
  DecisionDrafts,
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectProposal,
  EffectSpec,
  EffectView,
  LedgerReader,
  RecoveryActions,
  RecoveryReport,
  ReservationHold,
  RunHeader,
} from "@heniochos/contracts/run";
import { createEffectGate } from "@heniochos/effects";
import {
  type KeystoreProvider,
  type KindRegistry,
  type LeaseHost,
  type LedgerWriter,
  type StoreAdapter,
  createLedger,
} from "@heniochos/ledger";

export interface LoopDeps {
  readonly store: StoreAdapter;
  readonly host: LeaseHost;
  readonly keystore: KeystoreProvider;
  readonly registry?: KindRegistry;
  /** The loop's own decision and its record. */
  readonly decide: DecisionPoint;
  readonly decisionDrafts: DecisionDrafts;
  /** What recovery needs over a taken-over run: the compute fence, the revalidate seam, the reservation hold. */
  recovery(
    writer: LedgerWriter,
    reader: LedgerReader,
  ): {
    readonly fence?: ComputeFence;
    readonly revalidator: Revalidator;
    readonly reservations?: ReservationHold;
  };
}
export interface Loop {
  readonly writer: LedgerWriter;
  readonly gate: EffectGate;
  /** What recovery found and did when this process took the run over. */
  readonly recovered?: RecoveryReport;
  /** One tool call as one durable effect: its arguments captured, then begin, dispatch, the tool, settle. */
  call(
    tool: string,
    spec: EffectSpec,
    args: Uint8Array,
    context: DecisionContext,
    exec: (permit: DispatchPermit) => Promise<EffectOutcome>,
  ): Promise<EffectView>;
}
export interface Recovery {
  readonly placements: FenceTarget["placements"];
  readonly context: DecisionContext;
  readonly actions: RecoveryActions;
}
const PRODUCERS = [{ part: "_loop" }, { part: "effects" }];

function loopOver(deps: LoopDeps, writer: LedgerWriter, reader: LedgerReader): Loop {
  const gate = createEffectGate(
    {},
    {
      writer,
      reader,
      lease: writer.lease,
      decide: deps.decide,
      decisionDrafts: deps.decisionDrafts,
      ...deps.recovery(writer, reader),
    },
  );
  return {
    writer,
    gate,
    async call(tool, spec, args, context, exec) {
      const captured = await writer.content.capture({ bytes: args, mediaType: "application/json" });
      if (!captured.ok) {
        throw Object.assign(new Error(`capture refused: ${captured.error.code}`), {
          code: `capture_refused_${captured.error.code}`,
        });
      }
      const ref = captured.value.ref;
      const proposal = {
        tool: { id: tool, version: "1.0.0" },
        spec,
        args: ref,
        preview: ref,
        requirements: [{ kind: "net.connect", scope: {} }],
        origin: "model",
        mediation: { origin: "mediated" },
        timeoutMs: 60_000,
      } as unknown as EffectProposal;
      const view = await gate.run(proposal, context, exec);
      if (!view.ok) {
        throw Object.assign(new Error(`effect refused: ${view.error.code}`), {
          code: `effect_refused_${view.error.code}`,
        });
      }
      return view.value;
    },
  };
}

/** Opens a new run: its header group under a fresh lease. */
export async function startLoop(deps: LoopDeps, header: RunHeader): Promise<Loop> {
  const { store, host, keystore, registry } = deps;
  const ledger = createLedger({}, { store, host, keystore, ...(registry ? { registry } : {}) });
  const created = await ledger.createRun(header, PRODUCERS);
  if (!created.ok) {
    throw Object.assign(new Error(`run refused: ${created.error.code}`), {
      code: `run_refused_${created.error.code}`,
    });
  }
  return loopOver(deps, created.value, ledger.reader);
}

/** After any start: takes the run over (a live holder is refused `held`), then recovers first. */
export async function resumeLoop(deps: LoopDeps, run: RunRef, recovery: Recovery): Promise<Loop> {
  const { store, host, keystore, registry } = deps;
  const ledger = createLedger({}, { store, host, keystore, ...(registry ? { registry } : {}) });
  const taken = await ledger.acquire(run, PRODUCERS);
  if (!taken.ok) {
    throw Object.assign(new Error(`takeover refused: ${taken.error.code}`), {
      code: `takeover_refused_${taken.error.code}`,
    });
  }
  const loop = loopOver(deps, taken.value.writer as LedgerWriter, ledger.reader);
  const recovered = await loop.gate.recover({ takeover: taken.value.resumed, ...recovery });
  if (!recovered.ok) {
    throw Object.assign(new Error(`recovery refused: ${recovered.error.code}`), {
      code: `recovery_refused_${recovered.error.code}`,
    });
  }
  return { ...loop, recovered: recovered.value };
}
```

## The crash matrix

The kit runs R3 §6.3's crash matrix (SD-077, ADR-248; REQ-RUN-343, REQ-POS-821): eleven lifecycle
boundaries by nine class variants, 99 cells. Six are n/a by R3's rule. B3h's seven need a durable
remote handle (`accept`), which is C1, so 86 cells are executable at C0. The variants are `P` pure,
`O` observe, `In`, `Ik` and `Ip` idempotent by its natural, key or precondition mode, `C` and `Cp`
compensable without and with a probe, and `X` and `Xp` irreversible without and with a probe.

- **The kill.** A crash child drives each cell's effect to its boundary through the real gate and is
  killed with SIGKILL there. B6 and B7 are seeded at B4, and their recoveries are then cut off inside
  their attempt by SIGKILL, once for B6 and until the cap for B7. Another process then recovers.
- **The targets.** The memory store, kept in the harness's process and lent to each child over its
  IPC channel so the kill never takes the store; SQLite; and the hand-rolled loop above on SQLite.
- **The oracle.** For each cell, the recovery row's action is the (class × state) action table's
  (`recoveryAction`), and the final state, attempt count and world are the cell's. The world counts
  applications, the keys each attempt sent, compensations and reads, and holds each class to its bound.
  For every effect, helpers included, there is one intent and at most one settle and one resolve, and
  the attempts are dense and in order. The ledger's `checkLedger` reports no violation.

Each cell reads `action → ending ×attempts`:

| | P | O | In | Ik | Ip | C | Cp | X | Xp |
|---|---|---|---|---|---|---|---|---|---|
| **B0** | normal → ok ×1 | normal → ok ×1 | normal → ok ×1 | normal → ok ×1 | normal → ok ×1 | normal → ok ×1 | normal → ok ×1 | normal → ok ×1 | normal → ok ×1 |
| **B1a** | leave_pending → pending approval ×0 | leave_pending → pending approval ×0 | leave_pending → pending approval ×0 | leave_pending → pending approval ×0 | leave_pending → pending approval ×0 | leave_pending → pending approval ×0 | leave_pending → pending approval ×0 | leave_pending → pending approval ×0 | leave_pending → pending approval ×0 |
| **B1b** | dispatch → ok ×1 | dispatch → ok ×1 | dispatch → ok ×1 | dispatch → ok ×1 | dispatch → permitted ×0 † | dispatch → ok ×1 | dispatch → ok ×1 | dispatch → ok ×1 | dispatch → ok ×1 |
| **B2** | recompute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | compensate → unknown, compensated ×1 | probe → ok ×2 | surface → unknown ×1 | probe → ok ×2 |
| **B3** | recompute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | compensate → unknown, compensated ×1 | probe → ok ×2 | surface → unknown ×1 | probe → ok ×2 |
| **B3h** | n/a | C1 | C1 | C1 | n/a | C1 | C1 | C1 | C1 |
| **B4** | recompute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | reexecute → ok ×2 | compensate → unknown, compensated ×1 | probe → ok ×1 | surface → unknown ×1 | probe → ok ×1 |
| **B5** | none → ok ×1 | none → ok ×1 | none → ok ×1 | none → ok ×1 | none → ok ×1 | none → ok ×1 | none → ok ×1 | none → ok ×1 | none → ok ×1 |
| **B6** | recompute → ok ×3 | reexecute → ok ×3 | reexecute → ok ×3 | reexecute → ok ×3 | reexecute → ok ×3 | compensate → unknown, compensated ×1 | probe → ok ×1 | n/a | probe → ok ×1 |
| **B7** | recompute → tool_error{crash_loop} ×3 | reexecute → tool_error{crash_loop} ×3 | reexecute → tool_error{crash_loop} ×3 | reexecute → tool_error{crash_loop} ×3 | reexecute → tool_error{crash_loop} ×3 | compensate → unknown, compensated ×1 † | probe → ok ×1 † | n/a | probe → ok ×1 † |
| **B8** | n/a | n/a | reexecute → unknown, applied ×2 | reexecute → unknown, applied ×2 | reexecute → unknown, applied ×2 | compensate → unknown, compensated ×1 | probe → unknown, applied ×1 | none → unknown ×1 | probe → unknown, applied ×1 |

† A landed decision reads the cell differently from R3's CSV, and the matrix holds the landed reading:

- **B1b `Ip`** (ADR-160): a new attempt takes the precondition its first marker recorded. With no
  marker, recovery leaves the effect `permitted` with `precondition_required`, for the caller's own
  dispatch with a fresh preparation. The matrix's gate binds no `firstPrecondition`, so the cell
  holds; a gate that binds one dispatches the effect as attempt 1 under the precondition it reads, or
  settles it `abandoned` where the call's own check fails (ADR-342).
- **B7 `C`, `Cp` and `Xp`** (ADR-159, ADR-160): each recovery's compensation or probe is a new helper
  effect with its own durable count, so three cut-off helpers never cap the original, and the fourth
  recovery compensates or probes. R3's capped-helper outcomes are ADR-160's revisit trigger.

A lone `pure` call through `run` commits nothing until it completes (CG-6), so a kill inside it is B0.
The matrix reaches `P`'s B3 and B4 through `dispatch`.

- **The storm.** On the memory and SQLite stores, a B4 crash of every variant, then R3 §6.4's lease and
  fence rows: the killed holder is taken over at once, a live lease refuses a second takeover, an
  operator's takeover supersedes the live writer and its next append is refused `superseded`, and a
  released lease is taken over at once. Then three resumes start at once. One recovers and the others
  are refused by the live lease or find nothing left. No effect is duplicated or out of order, and the
  ledger checks clean.
- **The mutants.** Each seeds one fault that R3's spike named, and the oracle must reject each one
  while it passes the unmutated run: M1 re-executes an irreversible effect, M3 derives a key per
  attempt, M4 shows an outcome before its settle, M6 drops a compensation, M7 acts with no marker, and
  M8 counts attempts in memory.
- **The shell and the edit** (REQ-RUN-344, fixture layer). A `shell` call (irreversible, an opaque
  command) and an `edit` (idempotent by precondition) are killed in flight (B3) and after their write
  (B4), resumed through `createResumer`, and checked by the same oracle. The shell settles `unknown`
  and is never sent again, and the edit is re-executed once under its recorded precondition. The live
  leg on the reference agent is LV-02's.

## The conformance kit

`test/kit.ts` exports `kit`, which T19's runner runs from S0 to S4 (SD-048):

- **Construction.** `createEffectGate`, refused without its writer, reader, lease, decision point or
  decision drafts.
- **S2.** The hand-rolled loop above, on the bare loop over a memory store, with each of the loop's
  calls one durable effect. CI-11a's module-load probe admits `@heniochos/ledger` beside `effects`
  only, because the part's adoption is the two together (ADR-247). It still refuses a kernel, a
  composer, a composition and every other undeclared part.
- **S3.** Every case the part's earlier slices handed the kit, T28's ledger cases over the memory and
  SQLite stores, the hand-rolled loop's guarantees, the crash matrix with its storm and its shell and
  edit kills, and the mutants.
- **S4.** Each configuration key takes effect: `maxAttempts` (a cut-off attempt capped at 1 and
  re-executed at 2), `foldMarkers`, `onUnknown`, `leaseMs`, `fenceMs` and `graceMs`.
- **S6** is not applicable: `effects` has no real backend.
