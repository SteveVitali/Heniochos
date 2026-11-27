# ADR-282: SD-140 validator records, the pass rule and the completion gate, with the task contract's C0 slice and A-10's boundary

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T87
- **Requirement ids:** REQ-KRN-600, REQ-KRN-608, REQ-KRN-609, REQ-KRN-610, REQ-KRN-618 (whole); REQ-KRN-612, REQ-KRN-613, REQ-KRN-617, REQ-SCOPE-311 (gate-side parts; the kernel parts are T87a's)
- **Spec:** §9.4 (`verify`: its section text, REQ-KRN-600, -608, -609, -610, -612, -613, -617, -618), §9.6 (the kernel's terminal outcomes), §13.7 (REQ-SCOPE-311); amendment record R33a and R33b (A-10; OQ-03 item 5); `leg-amendments-r1.csv` (INJ-01n, INJ-10j); `package-graph.csv` row 31; K6:563, :571–:573, :575, :576, :580, :581; K6 §3.1–§4.5; K3 FO-10 (K3:1636); A4:578

## Context

T87 owns SD-140: the validator records, the pass rule and the verification summary, which T88, T89 and T91 consume. `verify` (row 31: Harness, core, `standalone-next-tier`, C0, `contracts` only) did not exist. T12 had landed the verification `TaskContract` (`heniochos/verification/task-contract@1`) and its binder-set check, T86 the shared `ScoreRecord`, the scorer and validator declarations and `outcome.not-scorable-reason@1`, T13 the terminal outcome whose `completed` member already carries `verification {required, status}`, and T37 the `EffectGate`. The kernel's row (33) has no `verify` edge.

At the size checkpoint the coordinator's ruling 1 (`docs/planning/work/_coordinator/2026-11-27-T87-ruling-1.txt`, SHA256 6d14714d425528fc89cad9e0518162e494f006e0ee587d51e95e425f4466a9a7) cut T87 at the record-and-bind seam. T87 keeps the task contract, the shared record, the pass rule and policy, the test-command validator and the gate's verify side, with decisions as values. A T87a insert takes D5's recording (the two verdict kinds, commit-first, the terminal-run refusal, offline scores), the kernel's binding and summary, and D-T75a-1's fold. T87 states no kind and changes no kernel file.

## Decision

1. **The seam, in `contracts/harness` (`contracts` 0.32.5, additive).** The semver gate sized four `export-added` changes minor, recorded minor; no peer range moves. `CompletionGate` is homed at `./harness` in `seamTypeHomes`, and the four types are admitted with users `verify` and `kernel`. The seam has three types and one interface:
   - `FinishCandidate {run, reason, result?, head}`: the run's proposed finish, with the `finish` directive's reason and the committed head it was proposed at.
   - `CompletionToken {run, task, head, snapshot, digest}`: what an `allow` binds, with T3's digest over the four.
   - `CompletionDecision`: five values, each with `feedback` (the validators' `OutcomeRecord`s, T5's shared record, for the strategy's next `Observation.validations`) and `drafts` (the verdict records the caller commits before it acts):
     - `allow {verification, token}`. `verification` is exactly `completed`'s existing member.
     - `retry {round, rounds}`: the candidate stays a candidate, and the run stays active for a repair round.
     - `escalate`: the principal is asked.
     - `block {reason: verification_failed | verification_unavailable}`: K1's two reasons.
     - `exhausted {outcome}`: the budget ceiling's own `budget_exhausted` terminal.
   - `CompletionGate {required, beforeFinish(candidate, options?), admit(token, {head}, options?)}`.
2. **What T87a must supply (and may rely on).** T87a's kernel calls `beforeFinish` at each of its two completion paths, the `finish` directive after the final-output check and the `finishTurn` end.
   - It acts on the decision only after committing `drafts`: in the terminal's group for `allow`, `block` and `exhausted`, or first, before `feedback` reaches the next observation, for `retry` and `escalate`.
   - It calls `admit` immediately before the terminal commit, and refuses completion on any refusal.
   - It maps `block` to `failed/<reason>` (table rows 18 and 19) and `exhausted` to the decision's own outcome. It maps `escalate` to an `awaiting_input` turn close, which is T87a's reading to record.
   - It never completes a run whose gate is `required` without an `allow`.
   - T87a states `verify.requirement.verdict` and `verify.task.verdict` and fills `drafts`. Until then verify's gate returns `drafts: []`.
   - The `completed` summary stays additive. At C0 one required predicate is admitted, so the terminal's existing `verification {required, status}` is that validator's status and required flag, and `allow` carries it verbatim. No `contracts` declaration moves.
3. **The task contract's C0 slice (`bindTaskContract`; REQ-KRN-600).**
   - Each field REQ-KRN-600 names is checked by path, and a missing or invalid one is a typed issue naming it (`verify/field_missing`, `verify/field_invalid`). The fields are each predicate's kind and version (`predicate.definition`, an `ImmutableRef`), the exact oracle identity (component kind, version and `implDigest`, the config digest and the instance), evidence, scope, freshness `exact-generation`, coverage, and the accepted adequacy limits.
   - `contracts`' binder-set rules then apply. C0's caps are 128 requirements, 256 evidence refs, and **one required predicate**: multi-predicate admission is C1 (REQ-KRN-612's later slice), refused `feature_unavailable`.
   - The bound contract is a deep-frozen copy. Its identity is T3's digest of the canonical form, so a changed predicate is a new identity.
   - The fabric binding beyond this slice (C1) and evidence admission (REQ-KRN-604) are not built, so a record's `evidence` is empty at C0.
4. **The shared record and two control contracts (REQ-KRN-608).**
   - `shareRecord(declaration, target, observed)` emits T86's `ScoreRecord`, never a redeclared one. A scored value sits under the declaration's reference. A not-scorable outcome carries its K6 reason beside it. An instrument failure is `errored` with a part-local code (`receipt_invalid`, `command_killed`, `validator_threw`) under `heniochos/verify/instrument-error@1`, whose schema digest is that of its code list, the same convention as `evals`.
   - A **scorer** is its `ScorerDeclaration` alone: it judges a frozen subject with no task binding, and its result is the record only.
   - A **validator** (`ValidatorBinding`) adds the pass rule (T86's gating threshold), `onNotScorable` (T86's declaration) and `onFail`, and must be its requirement's exact oracle with the requirement's policies. Otherwise it refuses `pass_rule_missing`, `pass_rule_invalid`, `policy_missing`, `oracle_mismatch` or `policy_conflict`.
   - `tooling/test/verify-shared-record.test.mjs` holds `evals`' own `checkScoreRecord` admitting every record `verify` emits. The two parts have no edge between them.
5. **The pass rule, policies and verdicts (REQ-KRN-609, REQ-KRN-610).**
   - A verdict is one of three:
     - `demonstrated`, with the coverage adequacy it is limited to;
     - `refuted`, the only behavioural failure: a scored value the pass rule rejects;
     - `unproven`, with a detail of `unsupported`, `inconclusive`, `not-scorable`, `not-run` or `instrument-error`, each with its own reason.
   - A failure takes `onFail`, and every non-behavioural verdict takes `onNotScorable`.
   - An unsupported predicate, a step that did not run, and an outcome held in doubt are unrecoverable, so they block whatever the policy says.
   - The test command demonstrates only its assertion group within admitted coverage:
     - exit 0, and its receipt (the output's last line, a JSON object with the declared executed and failed keys) reporting at least `minExecuted` executed assertions and no failure;
     - exit 0 with fewer assertions is not-scorable `evidence_incomplete`: not demonstrated within coverage, never a pass;
     - an exit code and a receipt that disagree are `inconclusive`;
     - no receipt is an instrument error;
     - a timeout is `verifier_timeout`.
6. **The test-command validator under the gates (REQ-KRN-618).**
   - Its effect `verify.test-command` runs through the injected `EffectGate.run` with the validator's own `DecisionContext`. The gate's decision point alone confers authority, so the decision record is the validator's and the subject's grants are never asked.
   - The command runs in the validator's own `ExecHandle` placement. A placement that does not sandbox (`isolation: none`) runs nothing: not-run `sandbox_unavailable`.
   - Its one capability requirement is `exec` of exactly the protected argv. The proposal must be exactly that call, and the budget admits each attempt first, as purpose `validation` (or `judge` for the scorer face).
   - Each attempt makes exactly one `exec` call and no other handle call, so no cleanup runs outside the recorded effect.
   - The default class is `irreversible` (`idempotency: none`). An `unknown` or `timeout` outcome of a class other than pure, observe or idempotent is held, and its round blocks `verification_unavailable`, so it is never run again.
   - An `ask` leaves the effect pending; the validation reads not-run `validation_pending` and awaits no approval.
7. **The completion gate (REQ-KRN-612, -613, -617, REQ-SCOPE-311; the gate-side parts).**
   - `createCompletionGate({task}, {run, validators, snapshot})` binds the contract and pairs each required requirement with its validator.
   - `beforeFinish` reads the snapshot, runs the required predicate on it, and reads the snapshot again. A moved snapshot is not-scorable `evidence_stale`, never an allow.
   - Only `pass` on an unmoved snapshot allows, with a token over the run, the contract's identity, the candidate's head and that snapshot. `admit` refuses a token the gate did not issue, or one already admitted (`token_invalid`), and a moved head or snapshot (`completion_stale`).
   - Rounds are finite: `maxRounds` counts the initial round. Exhaustion blocks `verification_failed` after a refutation and `verification_unavailable` otherwise, and a block is final: no later passing run is executed to override it.
   - A budget admission that stops with the ceiling's exit is `exhausted` with that outcome, and is final: a required verifier the budget removed never yields success, whatever the final message claims (INJ-10j's branch).
   - The candidate's result is never repaired (K3 FO-10): a valid submission before the tests pass is a `retry`.
   - An unverified task allows with `{required: false, status: "not-run"}`. A candidate of another run is blocked.
8. **A-10's boundary (REQ-SCOPE-311; OQ-03 item 5).** No required-tool preflight and no reserved verification-budget floor is built at C0. The row closes on its removal-by-budget-exhaustion branch: the gate side here, the kernel side in T87a.
9. **The `validate` directive stays unbound** (the kernel answers `validate_unbound`). T88's `verify-retry` works through the gate's `retry` feedback instead (D-T87-2).
10. **For REC.2 (D-T87-4).**
    - Rounds are counted in memory per gate. Durable, unreplenished attempts are T89's (REQ-KRN-616).
    - The two part-local schema references (`heniochos/verify/validation-target@1` and `heniochos/verify/instrument-error@1`) have no committed schema.
    - The receipt format is part-local. T91 fixes the benchmark's executed-assertion key.
    - `escalate` is a decision value with no domain-input channel at C0.
    - An exit-0, zero-assertion record is not-scorable with cause `task`.
    - The token's fence is the head, under T87a's writer CAS. It carries no generation field.

## Consequences

- T87a and T89 build over public exports only: the `contracts` seam, `createCompletionGate`, `createTestCommand`, `bindTaskContract`, `shareRecord`, `checkValidator`, `verdictOf` and `handlingOf`. The kit-ready cases are `packages/verify/test/cases.ts` (`VERIFY_CASES`, 14) over `packages/verify/test/support.ts`. They import `@heniochos/verify` by name and read no file.
- `verify` is `standalone-next-tier`, so arch-901 asks no kit of it yet. The `examples/index.csv` row stays planned.
- REQ-KRN-612, -613, -617 and REQ-SCOPE-311 are met at the gate only. A run can still complete without the gate until T87a binds it in the kernel.

## Alternatives considered

- **A per-validator summary list on `completed`.** This is a breaking `contracts` move: every peer range would move. No C0 contract admits more than one required predicate, so the existing member already says each required validator's status.
- **Recording verdicts inside the gate through its own sink.** This needs `verify` kinds and a writer seam into the subject run, which ruling 1 gave to T87a. Decisions as values with `drafts` keep the commit-first rule with the caller that holds the writer.
- **Importing `evals`' checks.** There is no edge, so `verify` keeps a small pass-rule and threshold check of its own over T86's types, and the tooling test holds the two parts in agreement.
- **Running the validator through the subject's decision context.** That would let validation borrow the subject's grants. REQ-KRN-618 asks for separate explicit authority.

## Revisit trigger

- T87a's kernel binding needs any member the seam lacks.
- A C1 slice admits more than one required predicate. The summary then needs a per-validator form, as a new ADR with the semver gate's verdict.
- T89's durable attempts or T91's receipt key change how rounds or coverage are read.
