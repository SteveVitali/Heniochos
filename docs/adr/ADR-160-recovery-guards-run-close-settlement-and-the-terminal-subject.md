# ADR-160: Recovery guards, run-close settlement and the terminal subject

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T40
- **Requirement ids:** REQ-ARCH-802, REQ-RUN-308, REQ-RUN-309, REQ-RUN-317, REQ-RUN-335, REQ-RUN-341, REQ-RUN-342 (consumes SD-072, T39's procedure, and SD-197, T28's cap rule and durable count)
- **Spec:** §5.2 (delivery semantics: cancellation checked again before each batch; recovery); §2.6 (the per-subject recovery stream); §3.4.2 (Amendment 1: INJ-02j, INJ-10o, INJ-10p, INJ-10q; REQ-ARCH-802 undefined on LV-02); R3 §4.3, §5.7, §6.1–§6.3; X1 §5 (X1:306); X2 F1

## Context

T39 left two things reported but not done: an effect whose attempts reached the cap, and a permitted effect whose re-check was denied on resume. T40 completes them and adds the guards that bound every new attempt, the closing group and the rule for a terminal subject. Six facts shape the design:
- The gate's `RecoveryActions.propose` let the caller present a call, but T39 overwrote its arguments with the intent's, so a caller's different arguments went unnoticed.
- T39 took a re-execution's precondition from the last marker. Every marker the gate writes copies the first, but a marker written another way could carry one read from the current state.
- `EffectOutcome`'s `tool_error` member is K3's: its `message` is captured content a tool wrote. A crash-loop settle has no tool text, and the gate has no content store.
- An unacknowledged cooperative stop may leave the attempt running (K3 §4.7 rule 3; detection is T69's, REQ-KRN-420). The executor that could re-execute it is in hand only inside `run`, and `run` had no way to read a precondition.
- T37's `dispatch` re-checked cancellation before every single marker, but a K3 batch's markers had no common re-read and no common commit.
- The ledger already refuses any append after a run's terminal event and admits recovery-stream facts only when bound to that exact event (T23). No `contracts` seam reaches a recovery stream, and no recovery-decision kind is stated.

## Decision

- **Every new attempt** (recovery's dispatch, re-execution and re-dispatch, and `run`'s live retry) goes through one `reattempt` path, in this order:
  1. The presented call's argument digests must equal the intent's recorded ones (REQ-RUN-308). A mismatch is refused `digest_mismatch` before any authority, marker or execution. The caller's presentation is checked, never replaced.
  2. Current authority: the revalidate seam in recovery, and the live decision's `revalidate` re-check in `run`.
  3. The run's cancellation.
  4. The durable cap, through T28's `admitAttempt` only.
  5. The precondition the **first** marker recorded, never one read now.
  6. For an at-most-once class, the lease's last third.
  7. The marker, then the action.
- **The cap settles typed** (REQ-RUN-341) through `admitAttempt`'s `capped`. There is no second cap rule.
  - A re-executable class (`pure`, `observe`, `idempotent`) settles `tool_error{resource_limit, crash_loop}`. This is a new `EffectOutcome` member, `{ kind: 'tool_error', tool, errorClass: 'resource_limit', reason: 'crash_loop' }`, written by the gate, so it carries the typed reason instead of a message.
  - An at-most-once class settles `unknown{crash_loop}`.
  - A settled `unknown` whose re-execution is capped resolves `unresolved` with `by: 'reexecution'`.
- **Never-dispatched effects** (REQ-RUN-309) settle `abandoned` with one of four reasons:
  - `cancelled`: a wave's re-read, or recovery under a cancel.
  - `recheck_denied`: `dispatch`'s re-check, or recovery's revalidation of a permitted effect.
  - `approval_expired`: accepted by `settle` only past the approval request's recorded deadline, which the fold now keeps.
  - `run_ended`: written only by the closing group; `settle` refuses it.

  `wordingOf` and `EFFECT_WORDING` give the model-facing words: "not started" for `abandoned`, "may or may not have run" for `unknown`.
- **Waves** (REQ-RUN-335): `EffectGate.wave(entries)` prepares each entry as `dispatch` does (re-check, precondition, cap, stage-C hook). After every wait it re-reads the run's cancellation once. Then it commits all the markers as one group. A pending cancel settles every prepared effect `abandoned{cancelled}` in one group, with no marker and no permit. `dispatch` is a wave of one. The cancellation state is the injected run signal, which the kernel aborts when it records a cancel (T65); the interrupt queue is the kernel's.
- **Unacknowledged stops** (REQ-RUN-317):
  - `run` gains `prepare`, which reads a preparation after the decide group; the marker then never folds. This lets a precondition effect use `run`.
  - When an `idempotent` attempt comes back `timeout{stop: 'cooperative', acknowledged: false}`, `run` re-executes it as attempt n+1 under its key or the first marker's precondition. It settles the effect once, with that attempt's outcome.
  - No `unknown` is committed first, so no consumer, the model included, ever sees the doubt.
  - Without a new attempt (a cancel, a lost lease, a denied re-check), the effect settles `unknown{stop_unacknowledged}`. On the cap it settles typed.
  - On the settle side, the gate reads K3 rule 3: above `observe`, an unacknowledged cooperative stop always settles `unknown{stop_unacknowledged}`, never `timeout`.
- **The closing group** (REQ-RUN-342): `EffectGate.close(terminal)` builds one group:
  - `unknown{run_closed}` (reconstructed when the attempt was an earlier writer's) for each still-dispatched effect;
  - `abandoned{run_ended}` for each never-dispatched effect;
  - `unresolved` with `by: 'run_close'` for every `unknown` nobody resolved, including those it just settled;
  - and last, the caller's terminal event. Any other group shape is refused `terminal_invalid`.

  The close then stops every live attempt.
- **The terminal subject** (REQ-ARCH-802):
  - A gate learns terminality from its own close or from its fold. `recover` uses a head read, so nothing is folded before the fence. Every later begin, dispatch, wave, run, settle, close and recover is then refused `subject_terminal`.
  - `resolve` becomes a reconciliation. A `late_result` or `principal` resolution of an effect the run left uncertain is appended to the subject's recovery stream through the injected `recovery: EventSink` (the composer binds it to the terminal event), never to the run stream.
  - A `probe`, `compensation` or `reexecution` resolution is refused `recovery_work_required`.
  - `admitRecoveryWork` admits a separate recovery-work run. The subject must be terminal at exactly the named event, the effect must be one it left uncertain, its recorded plan must declare the probe or compensation, and the work run must be another run of the subject's scope. The admission carries the subject's protected work account (`ClosureProfile.protected.work`) as the run's funding.
  - `reconcileWork` re-checks the admission and requires the evidence to be a committed settle of the work run. Only then does it append the subject's resolution to its recovery stream.

## Consequences

- REQ-RUN-308's check now covers the caller's presentation. A caller that rebuilt different arguments is refused rather than silently corrected. T39's tests present the recorded arguments, so they are unchanged.
- The crash-loop member widens `heniochos/effect-outcome@1` and the settled body, so the settled body's schema digest moves. `contracts` takes a breaking minor-position bump to 0.21.0 and every peer range moves to `^0.21.0`.
- The no-hand-off guarantee of REQ-RUN-317 holds on `run`, which holds the executor. A caller that settles an unacknowledged stop itself gets K3's `unknown`, which recovery's B8 row resolves later by re-execution.
- After its close, a run's own gate is read-only, apart from reconciliations to its recovery stream. Recovery work is a separate run with its own effects and authority. Its admission is checked again at each reconciliation, not recorded: no recovery-decision kind exists at C0. X1's `RecoveryDecision` on the operations stream is the composer's (T94) or a later slice's.
- REQ-ARCH-802's part is `contracts`. It adds no record there: the recovery-stream reference (`RecoveryRef`) and the protected account were already contracts types, and `effects` enforces the rule over them.

## Alternatives considered

- **Settle `unknown`, then resolve by re-execution, for an unacknowledged idempotent stop** (R3's table reading, §6.3 B8). This was rejected for the live path. The `unknown` settle is visible as soon as it commits (REQ-RUN-303), so the model could see the doubt before the resolution. One settle with the re-execution's outcome keeps one observed outcome per effect. B8 stays the recovery rule for a settled `unknown`.
- **A message `ContentRef` on the crash-loop `tool_error`.** This would need a content store, or caller-supplied content for a fact the gate alone knows. Rejected.
- **A `settle` that refuses an unacknowledged idempotent stop and asks the caller to dispatch again.** This would put the re-dispatch in the kernel's hands, which K3 rule 3 forbids. Rejected.
- **Recording a recovery-work admission as a fact.** No kind is stated for it, and stating one belongs to the operations stream's owner. Re-checking the admission at each reconciliation keeps the rule without one.

## Revisit trigger

Reopen this decision when any of these lands:
- T69 states a different outcome for an unacknowledged stop;
- T65 records cancellation and interrupts as ledger facts that the gate should read instead of the run signal;
- a recovery-decision kind is stated (T94 or a later slice);
- a C1 probe or compensation needs its own cap outcome (R3 §6.3 B7 for capped compensations).
