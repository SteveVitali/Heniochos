# ADR-128: The attempt cap over the durable dispatch-marker count, and the failure classes (SD-197)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T28
- **Requirement ids:** REQ-POS-803, REQ-RUN-312
- **Spec:** §5.2 (REQ-POS-803, revised by O3 FND-O2-001); §3.4.2 (Amendment 1: INJ-02j); R3 §3.4 (`Attempt`), §6.2 step 6, §6.3 B7; P7 F27; manifest § Decomposition decisions (A-D5)

## Context

REQ-POS-803 has `effects` classify failures as fatal, retryable-after-delay or transient. It also requires the attempt cap to be enforced from a durable attempt count, so that a killed attempt still counts. A-D5 gives T28 the cap rule and the durable count (SD-197); T40 settles an effect on the cap over the dispatch markers (REQ-RUN-341). R3 §3.4 defines an attempt as "1-based, durable: the count of dispatch markers for the effect". `effects` may depend only on `contracts`, and takes the ledger as injected seams. P7 F27's source classifies an error as fatal when marked so, retryable with a delay when it carries a retry-after, and transient otherwise. Heniochos's tool errors are K3's closed classes.

## Decision

1. **The count.** `attemptCount(reader, run, effect)` reads the run's committed `effects.effect.dispatched` events through the injected `LedgerReader`. It filters them to `scope.effect === effect` and counts the distinct `payload.attempt` values. A marker without a valid attempt counts on its own, so a malformed record only brings the cap closer. No counter is held in memory. Because the marker is durable before the attempt's external action (REQ-RUN-301), an attempt killed before it records an outcome is still counted by the next process.
2. **The rule.** `nextAttempt(count, { maxAttempts })` allows attempt `count + 1` while `count < maxAttempts`, and returns `capped { attempts, maxAttempts }` otherwise. `admitAttempt` applies the rule over the durable count. `createAttemptCap({ maxAttempts }, { reader })` binds it to a run's reader, and refuses `seam_missing` without one and `config_invalid` without a cap of at least 1 (REQ-DX-131). The plan's `maxAttempts` (default 3, ADR-127) is the cap. T40 settles `tool_error{resource_limit, crash_loop}` on `capped`. T37 writes each marker with the attempt `admitAttempt` gives.
3. **The failure classes.** `FAILURE_CLASSES` are `fatal`, `retryable-after-delay` and `transient`. `classifyFailure` is total over three failures:
   - a typed tool error;
   - a timeout;
   - `cut_off`, an attempt killed, crashed or whose lease was lost before it recorded an outcome.
4. **The tool-error mapping.**
   - `output_invalid`, `precondition_failed`, `sandbox_refused` and `resource_limit` are `fatal`, and stay fatal even with a retry-after: a repeat fails the same way.
   - `provider_unavailable` is `retryable-after-delay`.
   - `execution_failed` and `remote_protocol_error` are `transient`. A stated retry-after makes either one `retryable-after-delay`.
   - A timeout and a cut-off attempt are `transient`. An unregistered error class is `fatal`.

   Classifying a failure never retries it. A settled tool error reaches the model unless the tool declares a retry policy (REQ-RUN-316, C1), and every attempt counts against the cap.

## Consequences

- The cap holds across processes and takeovers by construction: a fixture test kills three real processes with SIGKILL, each after its marker commits on the SQLite store. The fourth process is refused at the cap, while the key stays the same and the fence rises (INJ-02j's and INJ-02g's shape at the fixture layer).
- The count reads only the envelope's `scope.effect` and the body's `attempt`. T37 must keep `attempt`, a positive integer, in the marker body (D-T28-1). At C1 the round-keyed markers of one attempt still count once.
- `effects.effect.dispatched`'s kind fields are T37's. T28's tests state fixture fields for it, as T23 did for `kernel.strategy.bound` (D-T23-5).

## Alternatives considered

- **An in-memory attempt counter.** Rejected: it restarts at 1 in each new process, which is AC-R3-3's "attempt cap in memory" mutant.
- **The highest attempt number instead of distinct attempts.** Rejected: a gap or a malformed number would under-count. Distinct attempts, with an invalid marker counted separately, never under-count.
- **The P7 source's rule as is** (fatal only when marked, everything else transient). Rejected: K3's closed classes already name refusals and invalid results, and retrying those wastes attempts on a fixed outcome.
- **The failure classes in `contracts`.** Rejected for now: no record carries them, and they are `effects`' declaration (REQ-POS-803). A record that needs them moves them with its own ADR.

## Revisit trigger

- T37 or T40 needs the count to include a kind other than `effects.effect.dispatched`.
- A C1 retry policy (REQ-RUN-316) or round-keyed markers change what counts as one attempt.
- The ledger gains a count query the reader seam should use instead of a scan.
