# ADR-285: Finite, durable verification attempts, holds until resolution, and the verify kit

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T89
- **Requirement ids:** REQ-KRN-616, REQ-KRN-619, REQ-KRN-630; REQ-KRN-628 and REQ-KRN-632 as T89's parts
- **Spec:** §9.4 (rows 2887–2895, the part table and its section text); §3.4.1 (G0-01t), §3.4.2 and `leg-amendments-r1.csv` rows INJ-02t (:30) and INJ-04j (:43); §3.8 (GATE-LIVE-0's share); K6 §4.3–§4.5 (K6:271–405), the rows K6:579, :582, :591–:595, and K6:641

## Context

T87 (ADR-282) and T87a (ADR-283) gave `verify` its completion gate. The gate counted rounds in memory, so a gate built on a resumed drive started again at round 1. An `allow` whose admission was refused could be asked again in any round, so a run vetoed at every admission was bounded only by the envelope's guards (ADR-283, for REC.2). A lost response was judged at once: not-scorable `evidence_missing`, then a final block. D-T87-4 left durable, unreplenished attempts to T89 (REQ-KRN-616).

T89's contract also asks for protected-oracle isolation and verification content custody. The size checkpoint cut those at the isolation-and-custody seam. Coordinator ruling 1 for T89 (`docs/planning/work/_coordinator/2026-11-27-T89-ruling-1.txt`, SHA256 ca8e41a95422d0b6f8ef5b193261d9caaf9ed0130e4e252597887881f2bbbc09) keeps D1, D2, D5, D6 without two of its controls, and D7's kit. It moves D3, D4, the tampered-evidence and outside-the-executor controls, the docs page and the kit's protected cases to a T89a insert. It accepts three readings, recorded below. The contract's graph row 31 allows `verify` the `contracts` edge only, and no kernel or `contracts` change was needed.

## Decision

1. **The bounded quantities, and where each counter lives.** Every count is a fact of the run, read back from its committed records before each decision through an injected history reader, `CompletionGateDeps.history` (contracts' `LedgerReader.events`). `foldAttempts` is the fold, and `VerificationState` its result.
   - **Rounds**, the contract's `maxRounds`, with the initial round counted. A round is judged when its `verify.task.verdict` carries a requirement verdict.
   - **Repairs and retries** are the rounds after the first. A `retry` decision is a repair request, and each spends one.
   - **Attempts**: `limits.attempts`, by default the contract's `maxRounds`, at most `VERIFICATION_LIMITS.attempts` (64). An attempt is one validation effect, counted from the effect gate's own `effects.effect.intended` record for `verify.test-command`, which is durable before the command is dispatched (T37's CG-1 and CG-2).
   - **The deadline**: `limits.deadlineMs`, by default and at most K6's 180,000 ms. It is absolute: the first attempt's commit time plus the limit, read on the injected `clock`.
   - **Reservations**: one budget admission per attempt (`ValidationBudget.admit`). A held attempt is never admitted again.
   - **Replans** have no C0 operation in `verify`. A strategy's replan or a new finish candidate is asked against the same record, so it spends the same rounds. This is a C0 reading, for REC.2.

   Each spent bound gives a final block: `verification_failed` when the last verdict refuted the predicate, else `verification_unavailable`. `stopped()` names the bound. A refused admission is a veto. Its allow's drafts commit first (T87a), so the veto spends its round, and the gate never runs past the contract's rounds. That closes ADR-283's note for REC.2. Without `history`, the counters live in the gate's own process. That gate is ephemeral (K6:203): it continues no count after a restart and resolves no hold.
2. **No `verify.attempt.*` kind at C0** (ruling 1, reading 1). The record that exists before dispatch is the validator's own effect record, and K6 §4.5 says `verify` mints no substitute receipt. So `verify.attempt.requested` and `.finished`, at X1r1 registry rows :4584 and :4579, stay unstated, with the rest of X1's unstated `verify` kinds. D-T89-6 names them, for REC.2.
3. **Holds until resolution** (REQ-KRN-619). The test command now treats two outcomes as held, with no record and no verdict: an `unknown` outcome (a lost response, or output that could not be captured) and a `timeout` whose cooperative stop nobody acknowledged. The result keeps the effect's identity as `contracts`' own `AttemptRef` (`heniochos/attempt-ref@1`: the validator's `EffectRef` and its durable attempt), so `verify` declares no attempt type of its own. This amends ADR-282's reading of a lost response.
   - **The held decision** is an `escalate` with no feedback and no drafts. The kernel closes the turn `awaiting_input`, and the run stays open.
   - **The open attempt** is the latest validation effect with no verdict after it. Asked again, the gate reads it back. While it has no resolution, or a settle still in doubt, the gate holds again. It makes no new attempt and no admission.
   - **Ending the hold.** Only an authoritative resolution ends it. A `not_applied` or `compensated` resolution frees one fresh attempt in the same round. An `applied` or `unresolved` resolution, or a definite settle with no verdict after it, is the round's verdict: not-scorable `evidence_missing`, with cause `infrastructure`, and the step is never re-run. A hard stop acknowledged at the timeout is still judged `verifier_timeout`, and it blocks an irreversible step.
4. **No critic satisfies a principal action** (REQ-KRN-630).
   - **Pending approvals.** A subject effect with an approval request and no marker or settle is pending its principal. While one is, the gate validates nothing and allows nothing; it holds.
   - **No answer path.** The validator's gate seam is `Pick<EffectGate, "run">`, and `verify`'s source answers, resolves and recovers nothing (a package test scans it).
   - **Presence.** Authority's real `eligibleAnswer` refuses a validator's pass carried as an automated answer. For a `principal` ask the refusal is `ineligible`. For a `human-interactive` ask it is `presence_verifier_not_admitted`, since C0 admits no presence verifier.
5. **One validator seam, and a held result type.** `CompletionGateDeps.validators` (a list the gate searched) becomes `validator`, the required predicate's one validator. C0 admits one required predicate, and the kit's S2 plain-library check found the list search: `container` at `deps.validators.find()`. `ValidationResult` is now `JudgedValidation | HeldValidation`, with `isHeld`. `handlingOf`'s third parameter is renamed `unrepeatable`, an irreversible step that may have partly run.
6. **The oracle controls** (REQ-KRN-632, T89's part). `ORACLE_CONTROLS` holds `positive`, `negative`, `stale`, `semantic-output` and `finite-recovery`. Each names the subject a harness stages and states expectations over the gate's decisions, read from their own verdict drafts. `checkControl` checks a run's decisions and names the first expectation it missed. A composed run's committed records are therefore checked by the same rule as the fixture's.
7. **The kit** (`packages/verify/test/kit.ts`, part `verify`, S0–S4).
   - Its construct is `createCompletionGate`. Its configuration is `{ task, attempts, deadlineMs }`, and it refuses without `task`, `run`, `snapshot` or `validator`.
   - Its deps are a validator's own world of stand-ins: the validator's decision point, effect gate, placement and budget, never the loop's seams (REQ-KRN-618).
   - S2 adopts the gate on the bare loop's finish (`test/adopter.ts`). It commits a decision's drafts before acting, and admits an allow at the head its validation left.
   - S3 runs `VERIFY_CASES`, which now holds T89's `INTEGRITY_CASES` among T87's and T87a's. The `sandboxed-exec` path case runs over a stand-in placement. The intent names `TEST_COMMAND_PLACEMENT`, and the case checks one command per decided effect, and that nothing runs without a sandbox, under a deny, or on a sandbox refusal.
   - S4 has the knob `task` and the limits `attempts` (boundary 3) and `deadlineMs` (boundary 1,001).
   - krn-221 reads `verify` passed, with plan `plan-without-example` (ruling 1, reading 2). `examples/index.csv` row 17 stays planned, because it names `sandbox-local`, which arrives with T108 (reading 3). arch-901 asks no kit of a next-tier part.
8. **The seam T89a builds on.** T89a extends these exports without changing their behaviour: the kit's `construct`, `kit` and `VERIFY_CASES`, which its protected cases join; `ORACLE_CONTROLS` and `checkControl`, which its tampered-evidence and outside-the-executor controls join; `foldAttempts`, `VerificationHistory` and `VerificationState`; and the gate's injected seams.
   - **What T89a supplies.** The protected oracle's paths and digests, with the subject placement's profile and capabilities, as injected `contracts` types. The captured output's custody scope and a scoped reader. Their typed refusals. The docs page.
   - **What it must not change.** It must not change how a held attempt or a bound decides.
9. **Versions.** `verify` 0.3.0 is breaking-sized by the semver gate, and it has no ranged dependent. `contracts`, the kernel and the lockfile are unchanged, and no graph edge was added. `foldAttempts` is in `api/policy.json`. Tooling's `kernel-run.mjs` binds the one `validator`, and with `durable` its run's ledger reader as `history`.

## Consequences

- A restart, a resumed drive or a run of vetoes can no longer buy another validation round: the real kernel's veto case ends `failed/verification_unavailable` at the contract's rounds, on the record or in memory (`tooling/test/completion-gate.test.mjs`).
- A validation killed mid-command and resumed keeps its effect's identity. The resumed gate holds, makes no attempt or admission, and records no verdict until a resolution arrives (`tooling/test/verify-integrity.test.mjs`, a child its own test starts and kills with SIGKILL).
- Durability needs the composition to bind `history` and `clock` (T90, T94; D-T89-5). Without them the gate is ephemeral, and a held attempt stays held.
- A held decision closes the turn `awaiting_input`. With no pending input, the kernel's loop continues and the strategy decides again. The hold then repeats, and the run is bounded by the envelope's guards, never ended by a verdict the gate invented. This is a C0 reading, for REC.2.
- An `applied` resolution is judged `evidence_missing`, because the resolution carries no exit code, and C0 reads no captured content. T89a's scoped reader does not change that rule.
- The protected oracle, content custody and the docs page are owed by T89a (D-T89-8).

## Alternatives considered

- **Stating `verify.attempt.requested` and `.finished`, committed in the decision's drafts.** Refused. They would commit after the attempt, not before dispatch, so the effect record stays the pre-dispatch fact. They would also have needed a `contracts` source, kind fields and a fixture.
- **A mid-decision commit seam on the kernel's `CompletionFactory`.** Refused. It is a kernel change no deliverable needs: the effect gate's records already commit inside the completion section.
- **A new `hold` member of `CompletionDecision`.** Refused. It is a `contracts` change the semver gate would size major. `escalate` with no drafts already keeps the run open and records nothing.
- **Re-running at once after a lost response for retryable classes.** Refused. It would discard the first attempt's hold, which REQ-KRN-619 keeps until resolution, so the hold is uniform across classes.
- **Keeping `validators` and adapting the kit's construct.** Refused. The adapter would hide S2's finding rather than fix it.
- **A pending-approval check after validating.** Refused. It would spend a round on a decision that can never allow.

## Revisit trigger

- REC.2 rules on D-T89-6 or D-T89-7.
- T89a needs to change a held attempt's or a bound's decision.
- T94's composed run cannot bind `history` and `clock`, or finds the effect gate's records do not land on the subject run before the decision.
- LV-02's INJ-02t or LV-10's CELL-10b observes a hold or a bound that differs from this fixture's.
