# ADR-342: The resumed run's approved calls: the first attempt's precondition and the reopen over the restarted broker

- **Status:** Accepted
- **Date:** 2026-12-04
- **Ticket:** T94n.2b
- **Requirement ids:** REQ-DX-110, as a part: `sdk`'s binding of the resumed run's approved calls, the reopen over the restarted broker and the ordinal case, as assembly code adding no mechanism, with `effects`' first-attempt read. T94 and the other inserts stamp their own parts, and T94o closes the id. Bound, not stamped: REQ-RUN-307, REQ-RUN-308, REQ-RUN-309, REQ-SEC-416, REQ-SEC-442, REQ-SEC-620, REQ-KRN-131.
- **Spec:** answers ADR-339 decisions 3, 6 and 10. Amends ADR-339 decision 4's pre-check list (decision 5 below) and ADR-160's precondition step (decision 1). Builds on ADR-307, ADR-317, ADR-318, ADR-328, ADR-335, ADR-337 and ADR-340, and rewrites none of them.

## Context

T94n.2 moved four things here (ADR-339 decision 10):
- an approve committed before a stop, dispatched by the resume binding;
- F7's held approve, dispatched after its takeover;
- stage B's issue on a resumed run;
- the ordinal case (D-T94j-1 item 4).

Each failed on the landed build.
- **The approve.** The gate's re-attempt refused a `write` or `edit` approved before the stop with `precondition_required`. The effect had no marker, so there was no first precondition to carry (ADR-339 decision 3's pin).
- **Stage B.** The resumed run's authority was reopened with no broker endpoint, no egress enforcer and no backend. So stage B was refused `unenforceable_bound`, or `backend_dimension_missing` with the endpoint alone (ADR-339 decision 6's pin).
- **The window.** The recorder's window, which files each re-decided permit for its effect, was open only inside `recover`.

These rulings shaped the contract and the run. Each is in `docs/planning/work/_coordinator/`:
- **Worker ruling 2 for T94n.2:** `2026-12-04-T94n.2-worker-ruling-2.txt`, SHA256 `e18706d8c2641409a555c36e8e81609db1e951020fb8f4a1dc14be798c9cba63`. It moves stage B with the reopen fix, the egress retry with its watcher-only mutant, and the ordinal case here.
- **Ruling 1 for T94n.2b:** `2026-12-04-T94n.2b-ruling-1.txt`, SHA256 `a6ad2b9a6bad6946b898fa47edcd47d8bd4082495170cc748728fa9f672d9657`. It covers:
  - the first attempt's read (point 1), with sub-point (b), a failed own check settled `abandoned`;
  - the reopen and its constraints (point 2);
  - the retry's reach (point 3);
  - the rows (point 4);
  - `effects` 0.6.0.
- **Ruling 2 for T94n.2b:** `2026-12-04-T94n.2b-ruling-2.txt`, SHA256 `ea57417297645566dd70252db539b9f0779b1fd3bd17e20ef80288d7ddfa1a2e`. Point 3 covers a held approve whose read is impossible at the resume.
- **Worker ruling 1 for T94n.2b:** `2026-12-04-T94n.2b-worker-ruling-1.txt`, SHA256 `764904bebe3a977db1097a3359c03b603322b091ffc76ffcebd86908b344d247`. It covers commit 0's README mirror (ADR-343).
- **Worker ruling 2 for T94n.2b:** `2026-12-04-T94n.2b-worker-ruling-2.txt`, SHA256 `78381859c7b51a55a72d3c761f749613ed9512b786e6b3e651765cc5fc4c1edb`. It accepts finding W1, the window's mutant (decision 3).
- **Worker ruling 3 for T94n.2b:** `2026-12-04-T94n.2b-worker-ruling-3.txt`, SHA256 `888b4feb0cc772e29645cc49f7a8771937c94949e975749bafba1f418df34eb9`. It accepts finding W2, the egress retry (decision 6).

## Decision

1. **The first attempt's precondition** (`effects/src/gate.ts`; ruling 1, point 1). This amends ADR-160's precondition step.
   - **The member.** `EffectGateDeps` gains one optional member, `firstPrecondition(subject, options?)` (:195). Its answer union is written on the member, with no new exported type:
     - `{ kind: "read", precondition }`;
     - `{ kind: "check_failed" }`;
     - `{ kind: "unreadable" }`.
   - **The read point.** In `reattempt` (:1223) the order stays: digest, re-authorize, cancel, `admitAttempt`, the precondition step, the marker, `permitOf`, execute, settle. At the precondition step, an `idempotent` `precondition` effect whose first marker holds no precondition is handled so:
     - **a marked effect, or a gate with no reader,** answers `precondition_required`, as before;
     - **an effect with no marker** has its lease asserted first (`assertDispatchable`, answering `stopped ?? "lease_low"` with the reader never called and nothing appended), then the reader called;
     - **`read`** goes on the marker and the permit, as the first attempt's precondition (REQ-RUN-307);
     - **`check_failed`** settles the effect `abandoned` `cancelled` through the gate's `settle`, with the attempt's causes, no marker and no dispatch, and answers as settled;
     - **`unreadable`, or a throw,** answers `precondition_required`, with nothing written.

     A re-execution, an effect with a marker, still carries its first marker's precondition and never calls the reader (REQ-RUN-308; ADR-160).
   - **Gate-wide** (ruling 1, point 1(a)). Both `answer` (T42) and `recover`'s B1b reach the step. So a permitted `precondition` effect with no marker is dispatched as attempt 1 under the read precondition, or settled `abandoned` once, as ADR-160's CSV gives B1b. The crash matrix's harness binds no reader, so its B1b `Ip` deviation stays in `DEVIATIONS` and the matrix passes. The `effects` README's recovery section says so.
   - **A failed own check settles `abandoned`** (ruling 1, point 1(b)). A refusal would leave a committed approve refused on every resume, crashing the run until the crash-loop guard parks it. Gate-wide, it would refuse a whole resume over one `write` that was never dispatched. On a resume the model sees the call as not started (REQ-RUN-309). That is not the typed error the tool gives on the fresh path, so it is marked for REC.2.
   - **The binding** (`sdk/src/defaults/run-tools.ts:890`, `builtinPrecondition`, beside `builtinRecovery`). It is bound as the gate's `firstPrecondition` in the hand-over's gate (`composed-run.ts:1273`, :1353, :1502).
     - **`unreadable`:** a tool outside `REEXECUTED`, arguments the store cannot read or that are not an object, an aborted signal, or a throw.
     - **The read.** Otherwise it calls `coding.prepare(call, { exec, signal })`. A precondition answers `read`; none with a live signal answers `check_failed`.
     - **A refused read.** `prepare` answers nothing for any failed read (`tools/src/files.ts:290–298`). So a read the resumed placement refuses settles the call `abandoned` too, as on the fresh path (for REC.2).
   - **The version.** `effects` 0.5.4 → 0.6.0 (`signature-changed` on `EffectGateDeps`), a pre-1.0 major approved by ruling 1. `sdk`'s range is `^0.6.0`. The lockfile does not move: its `sdk` importer records only the dev link.
2. **The reopen over the restarted broker** (`composed-resume.ts`, `composed-run.ts`; ruling 1, point 2).
   - **The form.** On a resume the run's authority is made exactly as the start's admission makes it (`run-admission.ts:174–186`):
     - over `{ ...deps.authority, broker: [...(deps.authority.broker ?? []), endpoint] }`, with the restarted broker's endpoint;
     - with the broker's egress enforcer, `(policy) => checkEnforceability(policy, BROKER_ENFORCEMENT)`;
     - with the taken-over writer's `append`.

     It is then reopened with the run's own backend, read once at the reopen (`authority/src/admit.ts:598–609`).
   - **The order** (`resumedBuild`, `composed-resume.ts:123–285`):
     1. The secrets the restarted broker imports are read, as before, from a reopen of the recorded set and its revocations made with none of the three members, which records nothing (:158).
     2. R21's check is unchanged.
     3. The broker connects.
     4. The run's authority is made (:217).
     5. `Resumption.reopen(backend)`, an internal member replacing `Resumption.authority` (:250), reopens it with the same recorded `bound` and revocations, the placements and the backend.
   - **The sandbox made at the build** (`composed-run.ts:837–869`). On a resume `buildRun` makes the run's sandbox once, through the composition's `sandbox` field, over a part sink that refuses an append until the takeover binds it. This is construction only. The reopen's backend is that sandbox's provider (`capabilities`, `probe`).
     - The admission's `record` input binds the takeover's part sink and answers the recorder the sandbox was made with.
     - Its `sandbox` input answers that same sandbox.
     - So the backend a grant change is probed through is the one the run's commands dispatch through, and a run has one sandbox and one recorder.
     - `broker.admit` and `admission.resumed` take the reopened authority.
     - No exported type changes.
   - **Why R21's check is unchanged.** It compiles the bound version with no endpoint, and `egressDigest` does not carry the endpoint: the endpoint enters the compiled profile's `net` (`authority/src/compile.ts:183–190`), not the egress rules. R21's landed case passes unchanged.
   - **Nothing relaxes.** The reopened table keeps the following:
     - its recorded set and revocations;
     - its ceiling (`admit.ts:724`);
     - its single-use approvals.

     A grant change is compiled against the restarted endpoint, probed live under its pending profile through the run's backend, and judged by the broker's enforcer, as at a start. The recorded reports still serve the run's `any` offer (D-T94f-1 reading (1)).
3. **The recorder's window over the binding's answers** (`composed-run.ts:1915–1922`; ADR-339 decision 3's last point; ADR-335 decision 6).
   - **The window.** `recovering` is also set while `answerResolved` calls `gate.answer`, with the same reset in a `finally` and the same `settleRecovered()` after it. `gate.answer` dispatches both:
     - an answer committed before the stop;
     - F7's held approve, which `heldAnswer` commits through the run's mediator.

     So each permit the revalidator answers there is filed under `redecided`, and the dispatched call carries the authorization minted for its effect.
   - **Finding W1.** The window's mutant cannot be observed on the composed build (worker ruling 2):
     - a built-in `write` or `edit` writes through `ExecHandle.writeFile` with no authorization (`tools/src/files.ts:199–202`);
     - the sandbox core's point guard checks only `exec` commands (`sandbox/src/sandbox.ts:440–449`, :500);
     - no answered call the table rebuilds runs a command.

     A temporary probe at the rebuilt edit's `execute` (reverted, never committed) read `redecided.get(effect)`. It held the re-decision's authorization with the window, and `null` without it. The edit succeeded either way.
   - **What the ruling replaces.** The window is kept as built, and its mutant is recorded as unobservable. This replaces deliverable 3's "refused `absent`" clause, AC3's and AC4's mutant clauses and the security invariant's. The mutant becomes observable once a resume rebuilds an answered command-path step, and that unit owes the case (D-T94n.2b-1 reading (i)).
4. **Stages B and C on the answer path.**
   - **On a fresh run,** the waits' revalidator issues stage B for a permit on a pending approval, and stage C commits its use in the marker's group (ADR-317).
   - **On the resume binding's `gate.answer`,** the revalidator re-decides the approved call through stage A's check and mints a single-use authorization with basis `revalidated`. The recorder files it for that effect (decision 3). `reattempt` carries no stage-C hook. Nothing the re-decision mints outlives the dispatch.
   - **An egress approval's stage B** is the binding's own issue: `heldAnswer`'s `uses.issue(approval, false)`, then `broker.push()` (ADR-339 decision 6). `runEgress` arms no watcher for an ask recorded before the stop.
   - This reading changes no behaviour of the revalidator or the approval flows. It is marked for REC.2.
5. **The pre-check's precondition check removed** (`composed-engine.ts:247`; ruling 1, point 1(c)). This amends ADR-339 decision 4's pre-check list.
   - **Why it goes.** After decision 1, the gate refuses a held `write` or `edit` approve that the table holds only when no read is possible. The pre-check cannot know that before a takeover. Its only static refusal, a `precondition` tool with no reader, is a tool outside `REEXECUTED`, which the table check before it already refuses `recovery_unsupported`.
   - **A held approve whose read is impossible at the resume** (the reader throws, or the run's signal is aborted):
     1. it passes the pre-check;
     2. it commits after a new `ledger.run.resumed`;
     3. `answerResolved`'s `gate.answer` refuses it `precondition_required` and throws;
     4. the resume ends `suspended` `crashed` (`kernel.ts:3064–3073`) and counts toward the crash-loop park (`effects/src/resume.ts:653–683`).

     T94n.2's parked `runs/cancel` closes it. This is ADR-339's Alternatives' reading (ruling 2 for T94n.2b, point 3). No case drives it, and it is marked for REC.2.
   - **A held approve whose own check fails** is answered `success`. Its effect is settled `abandoned` `cancelled` after the takeover, and the run goes on with a result for the call in its next request.
6. **The pins converted and the retry's reach** (BM-TEST-01). Each conversion is its own commit before the change, red there:
   - **The answered-resume case** (`2bb6aeaa`). The edit approved before the kill is dispatched once after re-validation, under the window, with the precondition read after the takeover, and the run completes. F3's mutant fails it.
   - **The parked cancel** asks a `shell` call (`8f7b4bd6`, green there).
   - **The egress case** (`5626bfee`). Finding W2 (worker ruling 3): stage B mints its grant from the asked requirement, origin included (`continuation.ts:752–762`, `capability: r0`). A requirement's `origin` is the effect `{run, ordinal}`, compared by equality (`scopes.ts:167`, :693). An egress ask never offers `once` (`decide.ts:389–391`; REQ-SEC-620 C0). So the approval answered before the stop issues a grant bound to effect 1, which settled before the kill, and no later effect matches it. The case asserts two legs:
     - **Leg 1.** Stage B issues once for the run's own approval and origin 1, through the reopened authority, and pushes it. The resumed run's next command (effect 2) reaches the restarted broker, is decided at the pushed version, and is asked again under its own origin: 403 `approval_required`, a new approval, the kept turn's first refusal, nothing accepted.
     - **Leg 2.** That approval is answered `approve` through the run's own channel while the engine holds the run. Stage B issues once for origin 2 and pushes the next version. The retry inside the same dispatch passes, 200, with `t.accepted()` 1. ADR-318 decision 4's test-only origin-scoped `ask` grant names ordinal 2 for this leg, and without it stage B is refused `mint_without_ask`.
     - **No lease in either span.** Neither span, from stage B's push to the kernel guard's next record, records a model-placement lease or renewal (ADR-335 decision 10). No lease reservation is released (ADR-328 decision 9, T94n.9's).
     - **The mutants.** Five fail the case: the three members, the watcher-only mutant and T94n.2's origin mutant.

     The contract's "the retry passes through the restarted broker under the kept turn" is read as leg 2's retry, by worker ruling 3. The restarted listener is read in test support only, from the last probed profile whose `net` is `broker` (`probedListener`), with no `LiveRunInputs` member.
   - **Deliverable 2's constraints** are on the answered-resume case through its resume's `deps`, with test wraps only:
     - at the store's `acquire`, nothing follows the stop, and the backend's calls and commands and the restarted broker's mints have gained nothing;
     - the first record after the stop is `ledger.run.resumed`;
     - the `sandbox` field is called once;
     - the restarted broker fingerprints exactly the reopened authority's `secret.use` names, without a second secret revoked before the kill.

     Their mutants fail it: early placement, a second sandbox, and the secrets' reopen without the revocations.
   - **The parity case.** The fresh and the resumed run's stage B is refused `backend_dimension_missing` from the same degraded probe reports. The issuance record carries the code only, so the issue list is read from the reports the check judged. A reopen backend that answers from its capability record without probing admits the issue on the resume and fails.
   - **The ordinal case.** The resumed step's call is call 6, past the summariser's call 4, never the step number 5, and its request's blocks equal the killed request's. The step-number mutant fails it.
7. **The census.** The census drives fresh starts only. The reopen, the window and the pre-check run only on a resume or an engine method. A fresh run's gate holds the reader, but only `reattempt` calls it, which no fresh start reaches. The reader is a gate dependency, not a filler or one of the five `RunEnv` seams compose counts (ADR-323 decision 4). So the census files are unchanged.

## Consequences

- **What the resume now does.**
  - A resume dispatches an approve committed before its stop, and F7's held approve, with the precondition read under the taken-over lease and the authorization re-decided for the effect.
  - Stage B on a resumed run is judged as at a start.
  - A resumed step's call takes the ordinal past a summariser's.
- **D-T94j-1 and D-T78-4** are met, and the date rule leaves each to the coordinator's later flip.
- **Observation O1.** It is landed code, not changed here: `connectRunBroker`'s `await broker.close()` after a refused `fingerprints` (`run-broker.ts:278–281`) did not settle in a fixture whose resuming host lacked a granted secret. That resume would hang rather than answer its refusal. For the coordinator and REC.2.
- **The mutant runs.** No mutant run is committed. They are named in the run ledger.

## Alternatives considered

- **Refuse a failed own check `precondition_required`** (the drafted form). Rejected by ruling 1, point 1(b). It crashes every resume of a run with a committed approve, until the park.
- **Read the precondition only on the answer path, not gate-wide.** Rejected by ruling 1, point 1(a). ADR-160's CSV gives B1b as attempt 1, and two forms of one step would diverge.
- **Keep the pre-check's precondition check.** Rejected. After decision 1 it would refuse approves the gate dispatches or settles. Its kept-check mutant fails the dispatch case.
- **Probe the recorded reports at the reopen, or answer grant changes from the capability record.** Rejected. A grant change would then be admitted on a resume that a start refuses. The parity case's mutant fails it.
- **Move the kill inside the asking dispatch, or relax the origin binding** (W2's options (b) and (c)). Rejected by worker ruling 3. The first changes the kept set-up, and the second is an `authority` and spec change.
- **Make the window's mutant observable through a `tools` or `sandbox` change, or a test-only `src` member.** Rejected by worker ruling 2.

## Revisit trigger

- A resume rebuilds an answered command-path step: the window's mutant becomes observable, and that unit owes the case (D-T94n.2b-1 reading (i)).
- REQ-SEC-620's C1 slice (a durable single-use retry and origin binding) lands: the egress retry on a later dispatch is reread (D-T94n.2b-1 reading (iii)).
- T94n.9 lands the resumed lease gate (ADR-328 decision 9).
- REC.2 rules the readings in D-T94n.2b-1.
