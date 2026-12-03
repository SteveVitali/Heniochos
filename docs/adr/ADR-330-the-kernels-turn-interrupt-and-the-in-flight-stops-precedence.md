# ADR-330: The kernel's turn interrupt and the in-flight stop's precedence

- **Status:** Accepted
- **Date:** 2026-12-03
- **Ticket:** T94m.2
- **Requirement ids:** none stamped here; REQ-DX-110's part is ADR-331's. Bound, not stamped: REQ-SEC-413 (T59's), its interrupt only; REQ-KRN-122 and REQ-KRN-121 (T65's); REQ-KRN-415 (T68's); REQ-KRN-114 (T64's), for the precedence's reading.
- **Spec:** spec:2159, :3007, :3013, :3014, :2819; K1 §3.3 (K1:347–367), §5.5 rule 4 (K1:775), §5.10 (K1:830–846), K1:1028; S4:472–473. Builds on ADR-210 (decision 7), ADR-225 (decisions 2 and 5), ADR-260 (decision 3), ADR-282 (decision 2), ADR-302 (decision 6), ADR-311, ADR-316 and ADR-328. **Amends ADR-311 decision 14.**

## Context

The broker counts each refusal per placement, turn and basis and posts `interrupt` at the third (ADR-210 decision 7), but the kernel had no member that stops one turn and leaves the run open: `cancel` ends the run, and a driver stop suspends it. Ruling 0 for T94j, point 4, asked for one narrow `kernel` member, checked against `cancel`. D-T94h-1's T94m clause owed the in-flight stop: a cancel or a host stop that lands during a model call ended the run `failed/budget_unpriced`, because the guard prices the aborted call unpriced (ADR-311 decision 14, pinned by `sdk/test/engine-access.test.ts`).

The items land here by the coordinator's rulings, each a gitignored work file in the main checkout's `docs/planning/work/_coordinator/`, cited with its SHA256 in the contract's § Load and in the run ledger: ruling 0 for T94j (point 4); worker ruling 2 for T94h (point 3); rulings 0 and 3 to 7 for T94m (ruling 4, point 2: the tool stop and `kernel` 0.12.0; ruling 6: this ticket); rulings 0 to 3 for T94m.2 (ruling 0: the interrupt fails closed, the next turn's bound, the landed cases; ruling 1: the summariser's bound and the landed hole routed to D-T94m.2-1; ruling 2: the `exec` push cut to T94n.1; ruling 3, `2026-12-03-T94m.2-ruling-3.txt`, SHA256 `51420940d42913f9e46a84e3f19889ac8d3b343987789806bfc496c3cff18195`, point 4: the kernel's outcome for an undispatched call).

Every reading marked **(REC.2)** is on D-T94m.2-2.

## Decision

1. **The member** (`kernel/src/kernel.ts`, `KernelRunHandle.interrupt(turn: number): void`).
   - It is synchronous, never throws and records nothing itself. It takes no reason, no operation and no input port, and ends nothing. That is its check against `cancel`, which ends the run, captures its reason and needs the port.
   - **It is inert** unless `turn` is the run's open turn and the run is driven: no terminal, no suspension, no host stop or lost lease, no cancel signalled. A number that is not the open turn's, `NaN`, a fraction or a string interrupts nothing.
   - **Its stale-event rule.** The open turn is held on the run's `Control` as `{ n, stop }`, set once the turn's opening commits and cleared once its close commits (`held`). A new turn takes a new `AbortController`, so an event that names a closed turn, or arrives after its close, reaches nothing, and no signal outlives its turn.
   - K1 §5.10 names no turn-level interrupt; the member is read from REQ-SEC-413's "interrupt the participant's turn" with ruling 0 for T94j (REC.2).
2. **What it stops.** Every stop a turn can be cut by races the run's cancel and the turn's own signal together (`cutBy`): the attempt's stream and its pull, a tool call's bounded race, and the retry wait.
   - **An in-flight stream** is cut. Its stop is recorded as `kernel.interrupt.applied` (`target: "stream"`, `cooperative` or `hard` as the stream stopped), committed with the step's close `error`.
   - **A `finish` that arrives in the drain** closes the step finished and records no stop. Its proposed calls are answered by the batch rule (decision 4).
   - **A running tool call** is stopped through the tool stop `execute` already has (`target: "tool"`, its outcome `cancelled`), recorded as that stop is.
   - **Nothing in flight** (a retry's wait, or a step not yet begun): the wait is cut, the step, if open, closes `error`, and nothing is recorded.
   - **A summariser's call** that is cut answers `refused`, so the compaction evicts as a refused summary does; a `finish` in its drain answers `completed`. No summary is started in a cut turn.
   - **Not reached:** the completion gate (the turn closes before it), a final output's repairs (a cut ends them, the finish refused), and children, which an interrupt does not stop (REC.2).
3. **A turn a resume keeps open** takes a fresh signal at `reenter`, so an interrupt of that turn cuts the re-entered step's attempt. On a composed run that binding is T94n's (ADR-331 decision 12).
4. **The batch's remaining calls.** Every call of the cut step is proposed and decided through one `dispatch` directive. A permitted call that has not run is not dispatched: the kernel answers it through the plane's landed `refused` with code `cancelled`, which settles a begun effect `abandoned` (ADR-316), and its kernel outcome is `{ kind: "cancelled", stop: "cooperative" }`, the coordinator's choice (ruling 3 for T94m.2, point 4), not the plane's answer. A denied call keeps its denial, and an `ask` takes its landed wait, which closes the turn itself, so what it approves and the calls after it run in the turn its answer opens (the contract's deliverable 1; an interrupt during that wait is inert, `control.test.ts`). So every proposed call is answered once. The interrupted call's own settled effect reads `timeout`, ADR-302 decision 6's reading for a stop whose cause the adapter does not see (REC.2).
5. **The turn's outcome.** The turn closes `awaiting_input` with no directive, in ADR-282 decision 2's form (K1:1028), and `reopen` follows: a pending input opens the next turn `input`, and with none it opens `continue`. The run goes on (REC.2: K1 §5.10 names no turn-level interrupt, and `continue` is the kernel's own trigger here).
6. **What bounds the turns that follow** (ruling 0 for T94m.2, point 2; ruling 1, the summariser's). Each is shown by a case in `kernel/test/interrupt.test.ts`: `steps` when every model step is interrupted; `tool_calls` when every dispatch is; `model_calls`, through the summaries, when every turn's summary is interrupted before any step, the summary the guard refuses never sent; and the guard's no-progress window on the manual clock when each turn is interrupted before its first step (REC.2).
7. **The in-flight stop's precedence** (worker ruling 2 for T94h, point 3; D-T94h-1).
   - **The predicate.** An attempt whose stream the run's cancel cut (`fired === "cancelled"`), that ended aborted (`aborted`, or an error of class `aborted`), while a cancel or a host stop (`evicted`, `host_shutdown`) is pending.
   - **The charge.** `afterResponse` still runs for it, so the guard charges the call at its bound, priced `unpriced`, the meter takes the reservation's money and no `budget.reservation.released` is written.
   - **The verdict.** For that attempt only, a `failed/budget_unpriced` verdict is set aside, and the stop ends the run as its kind says: a cancel `cancelled`, with its reason captured; a host stop suspended `host_shutdown`. A lost lease (`superseded`, `ledger_unavailable`) keeps the verdict.
   - **Unchanged:** a response with no usage, a call cut by its deadline, and a `finish` with no usage that arrives in a cancel's drain each still end `failed/budget_unpriced`.
   - **The reading (REC.2).** K1 §5.5 rule 4 and REQ-KRN-114 say an unpriced call ends the run `failed/budget_unpriced` and is never counted as zero. D-T94h-1 gives a cancel and a host stop precedence; the call is still charged, so it is not counted as zero.
   - **What holds the ceiling after a resumed host stop.** The guard's cost counter adds nothing for an unpriced charge (`budget/src/guard.ts:470–474`), so its own check does not see the aborted call. The account does: the charge consumes the reserved money, and a later reservation past the ceiling is refused `budget_exhausted`. An adopter whose account funds no money has no such hold (REC.2).
8. **The interrupt fails closed** (ruling 0 for T94m.2, point 1). It is not given the precedence. Under an enforced `cost_usd` an interrupt's cut of an in-flight call ends the run `failed/budget_unpriced`: `kernel.interrupt.applied` is committed in the terminal's group, ahead of the turn's close `run_ended` (`guarded`'s `before`), and the call is charged at its bound. Under a recorded override the turn closes and the run goes on. Any run that goes on past an unpriced call after an interrupt is a spec amendment, the operator's.
9. **The landed cases changed** (D-T94h-1's how-to-verify; each re-run):

   | case | before | after |
   |---|---|---|
   | `sdk/test/engine-access.test.ts:199–213`, turned red first | the cancel's receipt read `terminal: "failed"`, the terminal `budget_unpriced`, cause `policy` | the receipt reads `terminal: "cancelled"`, and the terminal is `ledger.run.cancelled` with its reason captured |
   | `engine-access.test.ts:215–238` | its set-up drained a held call, whose run ended `failed` | its two expectations are unchanged; its set-up cancels the held run before the drain, since a drained one now suspends and the restart's sweep would resume it |
   | `sdk/test/composed-engine.test.ts:154–189` | the drained inline run was terminal | it is suspended `host_shutdown`, its suspension the run's head; its expectations are unchanged, the restarted sweep is refused it `definition_unavailable` appending nothing (ADR-311 decision 7), and the next start waits out `sweep_pending` if it meets it |
   | `sdk/test/eval-path.test.ts:265` | its comment said the failed exchange ends `budget_unpriced` "until T94m" | the comment only: a failed provider exchange is no aborted call and still ends `failed/budget_unpriced` |

   ADR-311 decision 14 is amended: a stop during an in-flight model call now ends as the stop's kind says, by decision 7 here, and not through `estimate`'s pricing.
10. **Versions.** `kernel` 0.12.0 (`signature-changed`: `KernelRunHandle` gains `interrupt`), and `sdk`'s range on it `^0.12.0`. `kernel/README.md` gains one line beside "Cancellation".
11. **The cases** (`kernel/test/interrupt.test.ts`, and an approval wait's case in `control.test.ts`), each red first against the base: the stream cut with a follow-up and with none; a `finish` in the drain; inert for any other turn, after a cancel and after the end, a stale call reaching no later turn; a turn a resume keeps open; the running tool and the batch's three remaining calls; a retry's wait; the four bounds; the precedence for a cancel and a host stop, with the meter's money; the unchanged three; and the interrupt failing closed, and under an override. Hand-run source mutants each fail (the run ledger lists them): no turn check; a signal that outlives its turn; the open turn set at `openTurn` only; `cancel`'s path in its place; the rest of a batch, or a drained `finish`'s calls, left unanswered, or the plane's answer adopted; a stop recorded with nothing in flight; `afterResponse` skipped for a cut attempt; every `budget_unpriced` set aside; and the verdict set aside for the interrupt too.

## Consequences

- A composed run's third same-reason refusal can stop its turn and leave the run open (ADR-331).
- A cancel or a host stop during a model call ends as its kind says, and the call is still charged at its bound. A host stop now reaches ADR-328's suspension interim from an in-flight call.
- An interrupt under an enforced `cost_usd` ends the run, as a refused call already does.

## Alternatives considered

- **Reusing `cancel` with a turn flag:** it would capture a reason and need the input port, and its drain ends the run.
- **One signal per run, re-armed at each turn:** a late abort of the old turn could reach the next one.
- **Answering an undispatched call with the plane's `tool_error`:** the coordinator chose `cancelled` (ruling 3, point 4).
- **Setting the verdict aside for the interrupt too:** ruling 0 for T94m.2 keeps it closed.
- **Pricing an aborted call in `budget`:** out of scope; an aborted call stays `unpriced`.

## Revisit trigger

REC.2 rules on a reading marked above; K1 gains a turn-level interrupt; a hosted participant's interrupt (REQ-KRN-125) lands; or the operator amends the spec for a run that goes on past an unpriced call.
