# ADR-457: The ceiling a refused call's lease fell short of

- **Status:** Accepted
- **Date:** 2026-12-30
- **Ticket:** FIX.21, chain row 109c, under ruling 1 for FIX.21 as worker ruling 1 for FIX.21 amends it, and rulings 1 and 2 for T105.
- **Requirement ids:** none stamped, and none bound. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry or `contracts`. There is no new refusal code, outcome, export or dependency. Builds on ADR-220 (the guard's ceilings), ADR-257 (its records), ADR-330 (the kernel keeps the guard's verdict at a call's end, and the in-flight stop's precedence) and ADR-453 (decision 7, the operator's choice of this fix). **Amends ADR-328 decision 6** by one reading: a size below the call still asks for no grant, and the renewal seams now also carry the dimension that fell short.
- **Consumers:** T105c and T105i (LV-10's `token` and `cost` jobs), T121, and REC.2.
- **Evidence:** the run ledger `docs/build/runs/FIX.21.md`.

## Context

On the composed, brokered route each model call needs a lease on the run's budget. The guard's renewal sizes one at a tenth of what remains, and at most five calls (S4:471). When a tenth no longer covers one call, the renewal answers no lease and the broker refuses the call with its `budget_exhausted` 403. Nothing is sent, so the call reports no usage. The guard then could not price it, and under an enforced `cost_usd` the run ended `failed`, `budget_unpriced`. A run that had met its token or cost ceiling did not say so.

ADR-453 decision 7 found that this refusal comes before the guard's own stop wherever a ceiling serves a real call at all. So LV-10's live ceiling runs could not have ended as their conditions require. The operator chose to fix it in `budget`.

**Pa1, read first.** Probes over the landed source read these before anything was built on them:

| Asked | Read |
|---|---|
| the account when a refused call asks, its earlier leases closed | the guard's own reservation alone; one attempt in flight |
| the account when a covered call is at the provider and the broker asks for the next lease in the background | that call's `lease-` reservation too, `dispatched`; one attempt in flight |
| the usage each call then reports | the same for a refused call and for a forwarded one cut before its first event: `not_reported`, input and output `missing` |

So the usage cannot tell the two calls apart. The live lease can, until the broker settles the forwarded call's attempt. A later probe found that limit ("The accepted race" below).

## Decision

1. **The short key.** `renewLease` finds the dimension that fell short by sizing each of the call's keys alone (`shortOf`, `renewal.ts:108`). The size rule itself is unchanged.
2. **Which call it belongs to.** It is recorded only where the call that asked is the one the broker will refuse:
   - **No lease of the run is live** (`noneLive`, `renewal.ts:133`). After the renewal has closed what it can, an open `dispatched` reservation named `lease-…` belongs to a call that was forwarded and that the broker has not settled yet. Once it has settled it, the renewal closes that lease too, and the account no longer shows the call. An account that cannot be read records nothing.
   - **Exactly one attempt is in flight** at the guard (`guard.ts:1400`). With none (an `exec` placement's ask) or several, nothing is recorded.
   - A renewal refused for any other reason (the meter, the granter, a conflict past its tries) records nothing.
3. **Its lifetime.** The guard keeps the dimension with that attempt's id, through one new member of its internal renewal seams, `short` (`guard.ts:310`). It goes when that attempt is charged, or when a renewal grants a lease.
4. **The exit** (`unpricedStop`, `guard.ts:811`). Where `afterResponse` would answer `failed`, `budget_unpriced` for that attempt, it answers `budget_exhausted` with the dimension, cause `subject`. It adds no stop: the run ends at the same call as before, under its ceiling's name. The call keeps its refusal on the record and is still charged at its bound.
5. **The order.** Where several keys fall short together, the first in the guard's before-call order is named: `model_calls`, `input_tokens`, `output_tokens`, `total_tokens`, `cost_usd`. `budget` states it (`renewal.ts:77`), and the vector's own key order, which crosses a process, is never read.
6. **What `limit` and `observed` say.** `limit` is the run's ceiling, and `observed` is what the guard has consumed once the refused call is charged. **`observed` can read far below `limit`,** because the lease falls short at a tenth of what remains, not at the end of it. In the fixture cases, a `total_tokens` ceiling of 73,000 ends at 9,517, and a `cost_usd` ceiling of USD 0.07 at USD 0.000007. For `cost_usd` the refused call adds nothing, since its cost is unpriced.
7. **What keeps its own end.** A forwarded call that is cut or fails with no usage, after its background ask found the next lease short, ends as before: `cancelled`, suspended `host_shutdown`, or `failed`, `budget_unpriced` for a provider's error. The ask must have read the account before the broker settled the call; the other order is the accepted race.
8. **The third refusal's interrupt** (ADR-330 decision 8) still fails closed. Where the refusals are for a lease that fell short, the run now ends `budget_exhausted` on that ceiling, with `kernel.interrupt.applied` in the terminal's group as before.
9. **Two landed ends moved,** both under `model_calls: 1`, from `failed`, `budget_unpriced` to `budget_exhausted{model_calls}`: the refused call in `sdk/test/composed-lease.test.ts`, and the third refusal's interrupt in `sdk/test/composed-interrupt.test.ts`. No other landed case changed.
10. **The version.** `budget` 0.4.2, a patch: the published text of `renewLease` changed, and no signature did. No peer range moves.

## Consequences

- LV-10's `token` and `cost` runs can end live as `budget_exhausted` naming their ceiling. That is shown at fixture here, and T105i shows it live.
- **A reader of `budget_exhausted` can no longer take `observed` as close to `limit`** (decision 6). The record of the refused call, with its `budget_exhausted` denial, says why the run ended early.
- **`lv10-prechecks.test.ts:118` cites `renewal.ts` by line** (82 to 103, the size rule). An edit that moves the rule more than two lines further down fails that case, although the rule is unchanged.

**Readings for REC.2:**

- **D-T101e-5's lease case.** A call the broker denies for a short lease still records usage `not_reported`. Only its run's end changes. A call refused in process, before egress, keeps the row's reading.
- **A `model_calls` ceiling's last call.** The run counts the call in flight, so a tenth of what remains is nothing at the last call, and the broker refuses it unless a lease already covers it. Under `model_calls: 1` no call is ever forwarded; under 12, a probe saw 11 forwarded and the twelfth refused. That is S4:471's share as landed. It now ends `budget_exhausted{model_calls}`.
- **A `not-enforced` `cost_usd`.** An unpriced call does not end such a run, so a refused one does not either, and the token ceiling is not named there. The run ends or goes on as it did.
- **REQ-KRN-114 is not weakened.** It fails a run on usage that is unavailable, so that unpriced spend is never counted as zero. For a refused call nothing was forwarded, so there is no spend to price. The call stays charged at its bound, its cost stays recorded `unpriced`, and the run still ends. In the second form of the accepted race the call was forwarded: the charge, the `unpriced` record and the end are the same, but the end is named for the ceiling and not `budget_unpriced`, as the requirement names it.

### The accepted race

The guard names the ceiling for a call that ended for another reason, in two forms. In both, the run ends at the same call with the same charge, nothing more is let through, and the next call's lease had already fallen short of the ceiling it names. The window is the ask's round trip, at most 2 s (`BROKER_LIMITS.renewalMs`).

- **A call that was never forwarded** (ruling 1, point 8). A cancel lands while the broker still waits for the renewal the call needs. The guard cannot see the cut, so the run can end `budget_exhausted` where it ended `cancelled` before. Read from the code, not run.
- **A forwarded call that the broker has settled** before its own background ask reads the account (worker ruling 1). The ask then closes that call's lease, and the guard sees what a refused call shows. Each ending below was forced: the ask was held until the provider's answer had settled the attempt at the broker, and let go before the guard was told of the call's end.

  | The forwarded call's own end | Its end before | Its end when forced |
  |---|---|---|
  | the provider answers 500 | `failed`, `budget_unpriced` | `budget_exhausted{total_tokens}` |
  | a host stop, the provider's answer (500, then 200) not yet given to the kernel | suspended, `host_shutdown` | `budget_exhausted{total_tokens}`, terminal |
  | a cancel, the same | `cancelled` | `budget_exhausted{total_tokens}` |

  - **Not forced, it was never seen:** 0 of 50 provider errors with nothing held, on a quiet host. The lease was still live at each of those 50 asks. No host stop or cancel was sampled in that way: 16 cancels sent as a held ask was let go all kept `cancelled`, but there the provider had not answered, so by the next reading they could not have shown it.
  - **While the provider has not answered, it did not happen even when forced.** The lease of a call cut there was still live 4,000 event-loop turns after the cut, and a host stop and a cancel each kept its own end.
  - **The host stop is the one form that costs something:** a suspended run could have been resumed. So a run suspended with its next lease short was resumed. It ended `budget_exhausted{total_tokens}` at its first call, refused by the broker, with nothing forwarded. The forced form ends sooner what that resume ends anyway.
  - **That reading holds for a resumed request about as large as the cut one.** By the size rule, one at least about 9% smaller could still be leased. Computed, not run.

**What would close the second form,** named and not built (worker ruling 1, point 5): the sidecar child knows which call it refused. A frame sent on each lease reservation it makes would reach the engine before a background ask, and never before a refused call's. `sdk` would pass that on, and `budget`'s `LeaseRenewal` would take one optional member. `egress` and `kernel` would not change. It moves a public type for the name of a rare end, so it is REC.2's to weigh (`docs/build/LEDGER.md` § OPEN FINDINGS).

## Alternatives considered

- **Read the refused call by its usage.** Refused by ruling 1, and by Pa1's third reading: a cancelled call would have ended `budget_exhausted`.
- **Keep the short key until the next grant.** Refused: a later call that is unpriced for another reason would have been named for the ceiling.
- **Have the kernel read the broker's refusal.** Refused by ruling 2 for T105, point 3. The refusal says only `budget_exhausted`, and the guard knows which ceiling.
- **Size leases differently near the end of a budget.** Out of scope: S4:471's share is the spec's.
- **Record a refused call at a known zero cost.** That is D-T101e-5's own question, REC.2's.

## Revisit trigger

- The lease size rule changes, or a run may have more than one model attempt in flight.
- A lease's reservation id stops starting `lease-` (`lease.ts`' `grant`).
- REC.2 rules on D-T101e-5, or on the accepted race. A live run seen to end by it reopens it at once.
