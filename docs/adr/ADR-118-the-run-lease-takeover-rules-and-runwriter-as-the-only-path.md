# ADR-118: The run lease on the run row, the takeover rules, and `RunWriter` as the only path to it (SD-061)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T25
- **Requirement ids:** REQ-RUN-330, REQ-RUN-331, REQ-ARCH-904, REQ-DX-148, REQ-DX-154, REQ-SCOPE-307
- **Spec:** §5.1 and §5.2 (responsibility text); R3 §5.1–§5.5, §5.8 and §5.9 (R3:1117, :1118); R2 §3.3 and §3.8; U1:1397, :1402; X3:1650; R4 §3.3 step 1 and §3.8 (`ResumeRefusal.held`); A4:574; ADR-111, ADR-112, ADR-116

## Context

SD-061 is this ticket's to decide: where the run lease lives, how it is renewed and lost, the takeover rules, and the reason recorded on `ledger.run.resumed`. REQ-RUN-330 lists the lease's fields: fence, holder host, pid, process start time and instance, and an expiry on the store's clock. It is renewed by a timer every `leaseMs / 3`, independent of loop iterations, and renewals are not ledger events. REQ-RUN-331 allows a takeover only on four conditions, raising the fence by compare-and-set. REQ-ARCH-904 and REQ-DX-154 make the ledger the implementer and the `RunLease` and `RunWriter` seams the only paths to it. T9 declared `RunLease` and `RunWriter` in `contracts/run`. T23 left the store's `raiseFence` as the bare takeover primitive, and T24 left its `runs` row without a lease. D-T24-2 needs a takeover refused as held for INJ-02l.

## Decision

- **The record.** A run's lease (`LeaseRecord`: holder, store-clock expiry in milliseconds, released) is on its run row, beside the writer fence on its stream row. In SQLite it is six columns on `runs` (`lease_host`, `lease_pid`, `lease_process_start`, `lease_instance`, `lease_expires_at`, `lease_released`), and in memory it is a field of the run stream. The holder is `heniochos/lease-holder@1` `{ host, pid, processStart, instance }`; `instance` is a `holder` id, the one `ComputeFence.stop` receives. The expiry is computed by the store from its own clock (`StoreAdapter.now()`, the store's `deps.clock`), never by the writer.
- **Taken with the header.** `createRun` commits the header group and the run's first lease in one commit, at fence 1, as R3 §5.2's "Acquire". The returned `LedgerWriter` carries `lease`, the `RunLease` the composer hands to `effects`. `contracts`' `RunWriter` stays `{ run, fence, head }` over `EventSink` (REQ-DX-148).
- **Renewal.** `holdLease` renews on an injected `LeaseTimers` (default an unreferenced interval) every `leaseMs / 3`, with local defaults of 30 s and 10 s. A renewal is `StoreAdapter.keep`, a compare-and-set on the fence and holder instance that extends the expiry and writes no event. One renewal runs at a time, and a tick during a slow one joins it.
- **Loss is a hard stop.** A lease is lost when a renewal or an append is refused `superseded`, or when a renewal fails and the store clock has passed the expiry. Its observers are told once, its timer stops, and its writer refuses every later append, through `tryAppend`, `append` and `transact` alike: `superseded` at the current fence, or `unavailable` `lease_lost`. A failed renewal before expiry keeps the lease; `renew` then returns `expiring`. `assertDispatchable(min)` renews first when less than `min` is left and returns `held` only with at least `min` left. A release (`lease.release()`) marks the row released and stops the writer with `unavailable` `lease_released`. A closed run's timer stops.
- **Takeover.** `Ledger.acquire(run, producers, request)` is added to the `contracts` seam. It reads the run's lease and takes it over only when one of these holds: the operator forced it (`request.force.operator`, recorded), the holder released it, it has expired on the store's clock, or its holder is a dead process on this host. Otherwise it refuses `{ code: 'held', holder, expiresAt }`, which T41 maps to `ResumeRefusal.held`. The reasons are checked in that order and recorded as `operator`, `released`, `lease_expired` or `holder_dead`. A takeover is one commit: the fence is raised by compare-and-set from the fence it read, the new lease replaces the lease it read, and `ledger.run.resumed` `{ fence, previousFence, reason, previous, holder, operator? }` is appended under the `ledger` producer. If the fence, head or lease moved since the read, the commit writes nothing, and `acquire` re-reads. A winner's live lease then refuses it `held`. After three lost races it returns `unavailable` `takeover_contended`. A force compares the fence only.
- **The dead-holder probe.** `LeaseHost` names this process and probes another holder's: `gone`, `running` (with a start time where one can be read), or `unknown`. A holder is dead only when it is on this host and its pid is gone, or now belongs to a process with another start time. The main entry's default host observes nothing (`opaqueHost`), because the main entry loads no built-in, so there a takeover waits for an expiry or a release. `localHost()` on `@heniochos/ledger/sqlite`, the local tier, uses `node:os`'s host name and `process.kill(pid, 0)`. It cannot read another process's start time, so it never finds a reused pid dead; that run waits for its expiry.
- **Records.** Four `contracts` sources (`lease-holder@1`, `takeover-reason@1`, `lease-request@1`, `takeover-refusal@1`), the body `heniochos/ledger/run-resumed@1`, `TAKEOVER_REASONS`, and the `LeasedRun` interface. `ledger.run.resumed` is stated in `kind-fields.json` (audit, C0), and `pnpm registry` derives its body cap. `contracts` moves to 0.10.0, with every peer range, `CONTRACTS_MAJOR` and the reference-part literal (ADR-052), and `ledger` to 0.4.0.
- **The graph rule.** `lease-outside-seam` (REQ-ARCH-904) fails `effects` and the driver parts (`kernel`, `engine-adapters`, `hosting`) depending on `ledger` or `ledger-postgres`, in the graph file, in a manifest or in an import. SD-080's store suites keep their ledger devDependency. A part takes `RunLease` and `RunWriter` from `contracts/run` instead.

## Consequences

- Every run has a lease from its first commit, and the takeover rules hold on every store through `ledgerConformance`'s `holds-the-run-lease` and `takes-over-only-by-rule` cases.
- D-T24-2's "resume refused as held" branch is reachable. A second process's `acquire` of a run that a live child holds is refused `held`, and it takes the run over at once once the child is dead or has released it (`multiprocess.test.ts`).
- Every `createRun` starts an unreferenced timer. It stops on release, loss or close, and never keeps a process alive.
- A pid reused by another process on the local tier delays a takeover until expiry. That is conservative: it never takes over a live holder.
- The holder's `processStart` is computed once per `localHost()`, from the clock and `process.uptime()`. It identifies the process; it is not an observation date.

## Alternatives considered

- **The lease on the stream row, with the fence.** That would put lease columns on every control and recovery stream, which hold no lease. The run row is the spec's place ("on the run row beside the fence"), and the takeover writes both rows in one transaction.
- **Takeover through `raiseFence`, then a separate `ledger.run.resumed` append.** A crash between the two would leave a raised fence with no record of the takeover. One commit records it with the fence.
- **The holder chosen by the caller (R4's `ResumeOptions.holder`).** The lease names this process; letting a caller supply a host and pid would let it claim to be another process. The ledger takes the holder from its `LeaseHost`, with a fresh instance per acquisition.
- **`RunWriter` gaining `lease`.** REQ-DX-148 gives `RunWriter` exactly run id, fence and head over `EventSink`. The lease reaches `effects` as the separate `RunLease` seam (REQ-DX-154).
- **A `processStart` probe that spawns `ps`.** It is platform-specific, slow on a takeover path, and parses local-time text. The probe seam allows a reader that can, and the default stays conservative.

## Revisit trigger

Reopen when the server tier needs a database-clock expiry (C1, R3 §5.9) or remote compute fencing; when T41 extends `ledger.run.resumed` and needs `acquire` to carry its snapshot and code check; or when a probe that reads process start times portably is admitted.
