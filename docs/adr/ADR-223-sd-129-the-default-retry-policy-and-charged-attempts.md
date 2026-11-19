# ADR-223: SD-129, the default retry policy and its charged, recorded attempts

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65
- **Requirement ids:** REQ-KRN-117, REQ-POS-202, REQ-POS-327, REQ-POS-402 (consumers T94, T105, T118, T121)
- **Spec:** §9.6 (REQ-KRN-117, REQ-POS-202, REQ-POS-327, REQ-POS-402); K1 §5.7 (K1:808–815); `leg-amendments-r1.csv` INJ-10u, HOST-10v, INJ-09e

## Context

T13 gave the `decideRetry` contract and `RetryPolicy` (retryable classes, `maxAttempts`, a backoff with jitter and `honorRetryAfter`). T51 put a default behind `HostSeams.decideRetry` and recorded `kernel.retry.scheduled` and `.abandoned` (revision 1: call, attempt, delay and class). Three of the rows were not yet met. REQ-POS-402 asks the default to cap a provider's retry-after (15 minutes at most), to cap timeout retries apart from the others, and to record each hook-modified decision on the ledger. REQ-POS-327 asks that the policy be switchable off. Revision 1 could not tell a host hook's decision from the default's. T51 also waited out the backoff with a wall-clock `setTimeout`.

## Decision

1. **The default (`policyRetry(policy, limits)`, `packages/kernel/src/seams.ts`).**
   - Only a class `RetryPolicy.retryable` lists retries, up to `maxAttempts`.
   - The delay is a jittered exponential backoff (`initialMs · factor^(attempt−1)`, capped at `capMs`), drawn from the recorded jitter that the injected randomness gives `AttemptInfo`.
   - A retry-after is honoured, when the policy says so, up to `DEFAULT_RETRY_LIMITS.retryAfterCapMs` = 900,000 ms (REQ-POS-402's 15 minutes).
   - At most `maxTimeoutRetries` = 1 retry follows a `timeout`. It is counted from the step's own recorded `kernel.retry.scheduled` decisions and passed to the seam as `RetryCounts.timeouts`, apart from every other class. A second timeout gives up while other attempts remain (HOST-10v).
   - Both bounds are `RetryLimits`, injectable through `policyRetry`'s second argument.
2. **The switch.** `noRetry` is the host's off switch, passed as `seams.decideRetry`: every failure gives up at once, and only one attempt is made (INJ-09e's kernel half).
3. **The seam's third argument.** `decideRetry(failure, attempt, counts)` adds `RetryCounts`. A host hook written to T13's two-argument contract still fits.
4. **The records** (contracts 0.29.1, additive). `kernel.retry.scheduled` and `.abandoned` gain revision 2 (`heniochos/kernel/retry-scheduled@2`, `-abandoned@2`; `RetryScheduledBodyV2`, `RetryAbandonedBodyV2`, exported from `./harness`). Revision 2 adds `decision`: `{ by: "policy" }`, or `{ by: "hook", policy: { kind, delayMs? } }` with the default's own decision beside the hook's. The scheduled body also carries the provider's `retryAfterMs` as sent, so a capped wait reads from the record (INJ-10u). The kernel writes revision 2 only; the kind table lists versions [1, 2]. Both stay `audit`, C0, with no content slot. Their `maxBodyBytes` are 223 and 164.
5. **Every attempt is a ledger event charged to the budget.** Each attempt is its own `model.call.requested` and `.completed` or `.failed` pair, admitted by the guard's `beforeModelCall` and charged by `afterResponse` under its own attempt id. Each decision is `kernel.retry.*`.
6. **No side-effect retry.** Only the model call is retried. A tool call that dispatched before a failed model call is never re-dispatched (K1 §5.7; R3's delivery rules).
7. **No wall-clock sleep.** The backoff waits on the injected `Timer` (`packages/kernel/src/control.ts`), and the host's timer is the default.

## Consequences

- **The additive form.** The policy's decision inside `decision` is one object, `{ kind, delayMs? }`, not T13's `RetryDecision` union. The union, printed in `./harness`, would have made `RetryDecision` reachable there, and `pnpm semver` sized that as breaking (`signature-changed`). The `./run` subpath, where `RetryDecision` is exported, takes only flat `@1` record ids (`run-seams.test.ts`). The object form keeps contracts additive, so no peer range moves. It admits a `delayMs` beside `give_up`, which the kernel never writes. This is for REC.2.
- **The timeout cap's default, 1, is this ADR's choice.** No source names a number. The bound keeps a call that already waited its whole deadline from waiting it twice more.
- **The live legs are owed.** INJ-10u's 529 and hook, and HOST-10v's withheld first chunk, run on LV-10 (T105, T121), and INJ-09e's embedded-retry switch on LV-09 (T118). The kernel's halves are fixture-verified here (`packages/kernel/test/control.test.ts`, "the retry policy").

## Alternatives considered

- **Record a hook's decision through revision 1.** Its `delayMs` is the hook's delay, but nothing shows that a hook decided, or what the policy would have done. That does not meet REQ-POS-402's "records each hook-modified decision".
- **Add a member to the revision-1 bodies.** That changes `@1`'s committed schema, which history rules out, and it sizes as breaking.
- **A breaking contracts move (0.30.0).** An additive form held, so the build rule rules this out.
- **Count timeout retries in memory.** The counts come from the step's own recorded decisions, so a resume (T78) re-folds the same counts.

## Revisit trigger

Reopen if a live leg (INJ-10u, HOST-10v, INJ-09e) observes a wait or a retry count the record does not explain; if a provider's documented retry-after exceeds 15 minutes for a call the operator wants honoured; or if REC.2 rules that the policy's decision should carry T13's `RetryDecision` type.
