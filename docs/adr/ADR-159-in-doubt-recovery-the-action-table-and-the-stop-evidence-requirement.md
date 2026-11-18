# ADR-159: In-doubt recovery, the (class × state) action table and the stop-evidence requirement

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T39
- **Requirement ids:** REQ-ARCH-801, REQ-ARCH-919, REQ-POS-802, REQ-POS-901, REQ-RUN-313, REQ-RUN-314, REQ-RUN-315, REQ-RUN-333, REQ-RUN-340, REQ-RUN-607, REQ-RUN-608, REQ-SEC-717 (shared decision SD-072; consumed by T40, T41, T73, T78)
- **Spec:** §5.2 (recovery: re-dispatch of an in-doubt at-most-once effect only on a nonterminal subject, a determinate not-applied probe, a compute fence proven by observed stop evidence and fresh current authorization); §2.10 ADR-06 and ADR-08; R3 §4.2, §4.6, §5.5, §6.1–§6.3

## Context

T37's gate refuses to dispatch an effect that an earlier writer began (`recovery_required`, `effect_in_doubt`). One procedure must resolve those effects after a crash or a takeover, and T39 owns it (SD-072): its report shape, its action table and its stop-evidence requirement. Five constraints shape it:
- The ledger fence stops a stale writer's appends, not its in-flight call (R3 §5.5).
- The fence implementation (T61) and the revalidate implementation (T63) do not exist yet.
- `effects` may append only its own kinds (ADR-103), and no `effects.*` kind records a stop.
- REQ-RUN-333 is revised: an elapsed attempt deadline alone never permits a probe or re-dispatch, which is stricter than R3 §5.5's deadline wait.
- The run lease and takeover are T25's, and `Ledger.acquire` returns the writer at the raised fence.

## Decision

- **Where it lives.** `EffectGate.recover(request, options)` is on the gate (contracts 0.20.0), so recovery uses the gate's own commit path, fold and permits, and every write goes through the `RunWriter` under the lease. The gate takes three more optional seams:
  - `fence: ComputeFence` (T9's type);
  - `revalidator: Revalidator` (T13's seam); `recover` refuses `revalidator_missing` without it;
  - `reservations: ReservationHold`, a new `contracts/run` port with `hold` only.
- **One order** (REQ-RUN-340): acquire, fence, fold, act, report. `RECOVERY_STEPS` names them, and the report lists them in the order they ran.
  - Acquire is not a second takeover. `Ledger.acquire` has already raised the fence and committed `ledger.run.resumed`. `recover` checks that its writer holds that fence (`takeover_mismatch`) and that the lease renews as held.
  - The fold is rebuilt after the fence, from committed events only.
  - Effects are acted on by ordinal (R3 §6.2 step 3). Helper effects begun during recovery are not acted on again.
- **The action table** (`RECOVERY_TABLE`, `recoveryAction`; `RECOVERY_ACTIONS` in contracts) maps the folded state and the recorded plan's doubt action to one action:

  | folded state | action |
  |---|---|
  | `pending_approval` | `leave_pending` |
  | `permitted` (no marker) | `dispatch`: attempt 1 after revalidation (purpose `resume`) |
  | `in_doubt` | the plan's doubt action: `recompute`, `reexecute` (also for the keyed and precondition plans), `probe`, `compensate` or `surface` |
  | `settled_unknown`, unresolved | `reexecute`, `probe` or `compensate`, each ending in a resolve; `none` for `recompute` and `surface` |
  | any other state | `none`: a committed outcome is never executed again (REQ-POS-901) |

  REQ-RUN-313's order is the plan's, recorded by `derivePlan` at intent time and never recomputed. An at-most-once effect whose plan says recompute or re-execute is read as surfaced.
- **Every new attempt** goes through the same steps:
  1. Revalidation through the `Revalidator`, with `recorded: none`, so a recorded permit is never reused. Deny gives `recheck_denied`, and ask gives `recheck_pending`.
  2. The cancellation check.
  3. The durable attempt count (`attempt_cap_reached` is reported; settling on the cap is T40's).
  4. The recorded precondition for precondition mode (`precondition_required` when none was recorded).
  5. The last-third lease rule for at-most-once classes.
  6. The marker, before the action.

  The proposal presented keeps the intent's identity, argument reference, argument digest and class.
- **Probes and compensations are new decided helper effects** (R3 §3.10 rule 1), run through the gate's `run` with `parent` set to the original.
  - Only a read-your-writes `not_applied` probe is determinate and allows the re-dispatch (REQ-RUN-314). An eventual `not_applied`, a refused or failed probe, or no probe is indeterminate and takes the plan's fallback.
  - A compensation is preceded by a reconstructed `unknown` settle and followed by `resolved{compensated}`.
- **The stop-evidence requirement** (REQ-RUN-333, REQ-RUN-607, REQ-ARCH-919; ADR-08). Before any effect is acted on, the previous holder generation (`resumed.previous.instance` at `previousFence`) is stopped on the request's placements. `stopOf` accepts the result only when all of these hold:
  - it is `confirmed`, by a `STOP_MECHANISMS` member;
  - it has proof, no residual holder, and release proof for any key holder;
  - it is about that generation and one of the run's placements.

  Each proof must then be a committed record of this run (`reader.get`, hash equal). Anything else is `unproven` with a reason:
  - `fence_unavailable`, `fence_failed` or `previous_holder_unknown`;
  - `stop_held` or `stop_unsupported` (the result a cooperative-only fence returns);
  - `stop_evidence_invalid`, `stop_evidence_mismatch` or `stop_evidence_unrecorded`.

  The marker deadline is never consulted. Without a confirmed stop, a probe, compensation or re-execution of a `compensable` or `irreversible` effect becomes `quarantine`:
  - nothing is written for it;
  - it stays `in_doubt`, its reservation held, with the stop's reason.

  `surface` (a reconstructed `unknown` settle) needs no stop. Re-executable classes proceed at once. Every recovery record of an at-most-once effect names the stop's proof records as its `causes`, so the ledger's own cause check refuses it if they are not committed.
- **`unknown` is appended only by `surface`**, when the plan has no action left that yields a definite outcome, or before a compensation. It is never written for a quarantined effect whose plan still offers a probe or compensation, and never inferred from an absent event. A hidden marker reads as `permitted`, and the store's unique slots refuse a second marker or settle.
- **The unknown policy** (REQ-RUN-315) applies to every effect left uncertain (`in_doubt` or `settled_unknown`).
  - `surface` lists it.
  - `fail` adds `end: { kind: "failed", reason: "unresolved_effects" }`, which the kernel ends the run with. `ledger.run.failed` is `ledger`'s kind.
  - `ask` is C1. A gate configured with it throws `ask_unsupported`, and a recorded `ask` is reported with `refused: "ask_unsupported"` and surfaced.
  - `begin` sets `repeatOf` on a proposal whose tool and argument digest match a `settled_unknown` effect. It carries it on `ProposedEffect` (a new optional member of `heniochos/proposed-effect@1`) to the decision point, and on the intent.
- **Reservations and closure** (REQ-SEC-717, REQ-RUN-608).
  - Every uncertain effect's reservation is passed to `reservations.hold` with up to four of its committed marker or settle records as evidence. The port has no release, refund or success path. The composer binds it to the budget meter's `hold` (T36, cause `crash`), whose release is refused while held.
  - `successClosure` is `refused` while anything stays uncertain.
  - `RecoveryRequest.receipt`, the wake's delivery receipt, is never read as evidence that an effect applied.
- **`RecoveryReport`** (`heniochos/recovery-report@1`) carries:
  - the run, the steps and the takeover (fence, previous fence, reason);
  - the stop: confirmed with its evidence, or unproven with its reason;
  - one row per effect: tool, class, key, found state, action, state after, attempts and reason;
  - `interrupted`: effect, tool, attempt and key (REQ-POS-802);
  - `unknown`, `held`, `end` and `successClosure`.
- **Kit cases.** `EFFECTS_RECOVERY_CASES` in `packages/effects/test/recovery-cases.ts` run in the package suite until T73's kit admits SD-080's stores (D-T28-3).

## Consequences

- T40 builds on the table and report:
  - settle on the cap and `crash_loop`;
  - never-dispatched settlement (`recheck_denied` on a permitted effect is reported and left);
  - the re-dispatch digest check, cancel re-reads, unacknowledged stops, run-close settlement;
  - the recovery stream, so stop proof on a control or recovery stream can count. At C0 such proof reads `stop_evidence_unrecorded`.
- T41's Resumer calls `Ledger.acquire`, builds the gate over the leased writer and calls `recover`.
- T61 implements `ComputeFence`. It records `sandbox.fence.applied` on the run stream and returns its record as proof. The tests use a fake that does that, under fixture fields for the kind.
- T63 implements `Revalidator`. T94 binds `ReservationHold` to the meter (D-T36-6).
- The `contracts` minor moves to 0.20, with every peer range `^0.20.0`; `effects` moves to 0.2.0.

## Alternatives considered

- **A standalone `recoverRun(deps)` that acquires the run itself.** That is the Resumer's API (T41). It would also need a second gate inside recovery, outside the gate's own commit path.
- **Recovery writes its own stop record.** No `effects.*` kind exists for one, and a stop observed by the fence belongs to its owner (ADR-103). Checking that the fence's proof is committed, and citing it as the cause, keeps one owner per fact.
- **Waiting out the marker's deadline when no fence exists** (R3 §5.5, L5). Revised REQ-RUN-333 forbids it, so the deadline only informs; the effect is quarantined or surfaced.
- **Settle `unknown` for every quarantined effect.** The plan still offers a definite action (a probe or a compensation), so REQ-RUN-340 forbids it. The effect stays in doubt, held, and is recovered again once a stop is proven.

## Revisit trigger

- T40 adds the recovery stream or the cap settlement.
- T61's fence lands with a proof shape other than a run-stream record.
- C1 adds remote fenced sessions or the `ask` policy.
- A store offers multi-stream reads to `effects`.
