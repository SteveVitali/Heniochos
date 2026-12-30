# FIX.21 — A ceiling's typed exit when the broker refuses a lease the guard could not size

- **Sequence:** 109c of 148 (fix 21) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T105b, with the tickets that landed what it changes: T43 and T64 (the guard and the kernel's budget enforcement, ADR-220), T77a (the guard's records, ADR-257), T94e and T94m (the composed run's spend, the lease gate and the guard's renewal seams, the renewal's sizing by S4:471, ADR-328), T94m.2 (the kernel keeping the guard's verdict at a call's end, ADR-330), T101e (D-T101e-5's reading, ADR-415 to ADR-421) and T105 (P1's reading, ADR-453)
- **Run:** `implement-spec spec=docs/tickets/109c_FIX.21__lease-ceiling-exit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.21 is a fix at chain row 109c, directly after FIX.23 and before FIX.22 and T105c, so before LV-10's token and cost riders and its paid runs (T105i). T105's P1 confirmed that the lease refuses first (ADR-453 decision 7), and the operator chose (B) at 2026-12-30T00:47:23Z, "Fix it (Recommended)" (`docs/planning/work/_coordinator/2026-12-30-T105-operator-answers.txt`, SHA256 `2a8bd9f837658c52972cdb01124ae4af7e11552b489baf8f325769095e663082`, point 1; a gitignored work file). **The coordinator's ruling 1 for FIX.21** (`docs/planning/work/_coordinator/2026-12-30-FIX.21-ruling-1.txt`, SHA256 `dd906db161b604e44d2fb137d10a2b2a11d267baf465db8a2e432e6cbe696d56`) binds beside this contract; where they differ, it governs.

**What it fixes.** On the composed, brokered route each model call needs a lease the guard renews. `budget`'s renewal sizes a lease at the smaller of a tenth of what remains and five estimated calls per funded key, and answers none where that does not cover the call (`renewal.ts:24–26`, :83–103; S4:471). So once a token or cost ceiling's remainder falls under about ten calls' bound, the renewal answers no lease, the broker refuses the call with its provider-shaped 403 (`heniochos-refusal`), the call records usage `not_reported`, and under the enforced `cost_usd` the guard's `afterResponse` answers `failed("budget_unpriced")` (`guard.ts:1121–1122`), so the run ends `failed/budget_unpriced` at that first refusal (T94m.2; D-T101e-5; T101e's run 3 met it at call 22). The guard's own stop (`budget_exhausted{total_tokens}` or `{cost_usd}`) needs the remainder under one call's bound, so it is never reached first. T105's P1 computed this from the two rules and replayed it on T101e's records (ADR-453 decision 7). A ceiling the user set should exit as that ceiling (ruling 1 for T105, Q1), and REQ-KRN-129's tiny-budget clause, REQ-POS-200 and REQ-POS-700 read `budget_exhausted` on these ceilings; REQ-SCOPE-311 (INJ-10j) reads as the operator's answer at T105's checkpoint leaves it (ruling 2 for T105, point 2).

**The fix, in `budget` alone, with no kernel change** (ruling 2 for T105, point 3):
- `renewLease` records the funded key whose sized share could not cover the call: `sized` (`renewal.ts:83–103`) knows the key it stops on, and the renewal runs in the guard's serial order through `renewalSeamsOf` (`renewal.ts:117–159`), so it hands that key to the guard through its renewal seams (`RenewalSeams`, `guard.ts:298–313`, kept off `ExecutionGuard`).
- **It records it only for a refused call** (ruling 1 for FIX.21, points 2 and 3): the broker also asks for a renewal in the background while a covered call is in flight (`egress/src/broker.ts:450–454`), and a forwarded call cut before its first event carries the same empty usage as a refused one. So a short key counts only while no lease of the run is live on the account, and it is bound to the one attempt in flight.
- `afterResponse` answers `exhausted(dimension)` for that key's dimension, cause `subject`, in place of `failed("budget_unpriced", "policy")` for that attempt (`guard.ts:1121–1122`; the guard's `exhausted`, :490). It adds no stop where that verdict would not be given.
- The kernel already keeps the guard's verdict at the call's end (`kernel.ts:1531–1539`: "a lost lease's stop, the interrupt's cut and every other verdict stand"), so the run ends `budget_exhausted` naming the dimension, before any further model call, and `kernel` does not change.
- The broker's refusal itself is unchanged: the call is still refused with nothing forwarded and recorded, so INJ-10w's re-issued 403s, which ride the cost runs "at the first lease refusal" (`leg-amendments-r1.csv:106`), still reach the run.
- Nothing else changes: a lease refused for any other reason (the meter refuses its reservation, the granter fails, a revision conflict past its tries), a lease that covers its call, the renewal's sizing, the broker and every other verdict are as they were.

- **Re-anchored at 59ec0136** (FIX.23's close; ruling 1 for FIX.21, `docs/planning/work/_coordinator/2026-12-30-FIX.21-ruling-1.txt`, SHA256 `dd906db161b604e44d2fb137d10a2b2a11d267baf465db8a2e432e6cbe696d56`; a gitignored work file):
  - **No cited line moved.** T105b changed `reference-agent`'s tests alone. FIX.23 changed `sdk`'s `composed-engine.ts`, `composed-run.ts` and `composed-resume.ts`, two test files of `sdk`, and LV-02's test child with two of its leg files. `budget`, `kernel` and `egress` are as they were at `c329681e`, and so are `sdk`'s `run-leases.ts`, `run-budget.ts`, `composed-lease.test.ts` and `composed-interrupt.test.ts`.
  - **`sdk` is 0.21.1** (from 0.21.0, FIX.23's patch). This fix does not move it.
  - **The LV-10 fixture cases T105b's close adds** (`legs/lv10-guards.test.ts`) end by the guard's own stops; none ends at a lease refusal. These landed cases end `failed/budget_unpriced` with no lease the guard found short, and must keep that end: `legs/lv10-cancel.test.ts` "holds the job where the run's spend stays unknown, as a stream that threw leaves it", `legs/lv10.test.ts` "asks reasoning off on every request, and refuses a body over 90,000 bytes before dispatch", P5's and P8's in `lv10-prechecks.test.ts`, and `sdk/test/composed-lease.test.ts:230` and :457 (a killed broker, and another run's endpoint).
  - **A cancel that waits for a closing run's exit** (ADR-456) reads the exit this fix may change. The run's end is the kernel's either way; deliverable 5's cancel case is a driven run's.
  - **The numbers:** ADR-457 is this fix's; FIX.23 measured 1,038 lines.
- **Before this ticket in the chain:** FIX.23 (109c), an answer or a cancel sent while a held run is closing (ADR-456), after T105b (109b), LV-10's guard job (ADR-455).
- **Its insert:** at FIX.23's close, directly after FIX.23's row `109c` and before `110`; its insert sets `nextTicket` to it. FIX.22 (a composed run's closing records) is inserted at this fix's close, then T105c.
- **Re-anchored** on the code at `c329681e` (ruling 1 for FIX.21), and confirmed at `59ec0136`:
  - `budget` 0.4.1: `renewal.ts` (`SHARE`, `CALLS` and `TRIES` :25–28, `DIMENSIONS` :75, `sized` :83–103, `renewLease` :112–165, its `first` :122 and its size :123), `guard.ts` (`RenewalSeams` :298, `renewalSeamsOf` :313, `inFlight` :436, `exhausted` :490, `overshot` :749, `unpricedFails` :803, `charge` :806, `pending`'s read of the account's exposure :901, `afterResponse` :1109–1124, the seams :1372), `lease.ts` (the `lease-` reservation, in `grant`);
  - `sdk` (0.21.0 at `c329681e`; FIX.23 moves it), unchanged here: `defaults/run-leases.ts` (`closeOne`'s `lease_live`, `closeAll` :189, `renew` :203), `defaults/run-budget.ts` (`renew` :256);
  - `kernel` 0.13.1, unchanged: `kernel.ts` (`aborts` and `unpriced` :619–622, the guard's verdict kept at a call's end :1528–1545);
  - `egress` 0.6.2, unchanged: `broker.ts` (`gate` :418, the ask that refuses :440, the background ask :452);
  - ADR-457 is this fix's.
- **Drafted** at `11f59a87` under ruling 1 for T105, Q1, in the form ruling 2 for T105, point 3, gives, and corrected by ruling 1 for FIX.21.

## Load (read these — do not re-read others)

- **Rulings and readings:** ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`), Q1; ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`), points 1 to 3; the operator's answer at T105's checkpoint, point 1; ruling 1 for FIX.21; ADR-453's P1 reading.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.8 (the envelope enforced before each model call); the rows REQ-KRN-129, REQ-KRN-113, REQ-KRN-114, REQ-POS-200, REQ-POS-700 and REQ-SEC-413 with their Appendix A hooks (by script); S4:471's lease sizing as REQ-KRN-308's and REQ-SEC-413's hooks cite it.
- **Contracts:** T105's (`109_T105__lv-10-budget-ceilings-and-cancels.md`) and its 2026-12-03 note (T94m.2); T94m.2's (`095m_T94m.2__turn-and-interrupt.md`).
- **ADRs:** ADR-220, ADR-257, ADR-328, ADR-330, ADR-415, ADR-453.
- **Code:** the re-anchor's list, with `budget`'s `test/` cases for the guard and the renewal and `sdk`'s composed budget cases.
- **Chain notes** (living, no pin): T64, T77a, T94m, T94m.2, T101e, T105.

## In scope — deliverables

1. **Pa1, read first** (recorded in ADR-457; ruling 1 for FIX.21, points 2 and 3, answers it from the code, and the worker confirms both points by probes before building): where `sized`'s short key is known (`renewal.ts:89–100`), how `renewLease` hands it to the guard through the renewal seams in the guard's serial order (`renewal.ts:117–159`; `guard.ts:298–313`), and how `afterResponse` meets the refused call (`guard.ts:1109–1124`: the call's `not_reported` usage charged at its bound, then the unpriced verdict); and that the kernel keeps the guard's verdict at the call's end (`kernel.ts:1531–1539`) on the brokered fixture route; and the broker's two renewal asks (`egress/src/broker.ts:439–455`: the one that refuses the call, and the background one asked while a covered call proceeds, :450–454), since a short key the background ask records stands while a forwarded call is in flight, and the kernel yields to a cancel or a host stop only over an unpriced verdict (`kernel.ts:1531–1539`). The worker names the seam member. The record is bound to the attempt in flight, and goes when that attempt is charged or a renewal grants. A placement that needs a change outside `budget`, a `contracts` change or a new refusal code is a stop.
2. **The short key recorded** (`budget`'s `renewal.ts` and the guard's renewal seams): when `sized` answers no lease because a funded key's share does not cover the call, `renewLease` records that key, read as its dimension by the renewal's own table (`total_tokens` for a token key, `cost_usd` for `money:USD`, and so for each funded key, `renewal.ts:75–81`), on the guard through `renewalSeamsOf`, before it answers null. A renewal that answers no lease for any other reason records nothing. Nor does a short one while the account's exposure shows a `dispatched` `lease-` reservation after `first`, or cannot be read, or while the guard has no attempt in flight or more than one (ruling 1 for FIX.21, points 2 and 3).
3. **The exit** (`budget`'s `guard.ts`, `afterResponse`): for the attempt the broker refused for that short key (its usage `not_reported`, nothing forwarded), never for a forwarded attempt that a cancel or a host stop cuts while the key stands, the guard answers `exhausted(dimension, limit, observed)` for that key's dimension, cause `subject`, in place of `failed("budget_unpriced", "policy")` (`guard.ts:1121–1122`); the kernel keeps that verdict (`kernel.ts:1531–1539`), so the run ends `budget_exhausted` naming the dimension before any further model call. The refused call stays recorded with its refusal, and the reservations are conserved (the call's reservation settled at its bound, as the guard charges any unreported usage today, `guard.ts:836–866`, which this fix does not change; T105's spend reading counts the unforwarded call at zero by its deny record). Where two keys fall short together, the dimension is the first in the guard's own before-call order, stated in `budget`: `model_calls`, `input_tokens`, `output_tokens`, `total_tokens`, `cost_usd`. `observed` is the guard's consumption after the refused call is charged, so for `cost_usd` it reads below the limit (ruling 1 for FIX.21, point 4).
4. **Nothing else changes:** a renewal that answers no lease for another reason (the meter refuses the reservation, the granter fails, a conflict past `TRIES`), a covering lease, the renewal's sizing, the broker's refusal, the turn's refusal count and interrupt (T94m.2), the cancel's and a host stop's precedence (`kernel.ts:1531–1539`), held by deliverable 5's cases under a standing short key, every other verdict, and `sdk`'s and `kernel`'s source are unchanged.
5. **The cases** (each with its mutant, § Notes): `budget`'s renewal cases (the short key recorded for a token and a cost key; nothing recorded for a meter refusal, a failing granter or a conflict past its tries; nothing recorded while a lease is live, with no attempt in flight, or where the exposure cannot be read; the record gone at a grant and at its attempt's charge); `budget`'s guard cases (`afterResponse` with a short key and unpriced usage answers `exhausted` naming it; with none, `failed/budget_unpriced` as today; two short keys by the recorded order); one composed case each for a token and a cost ceiling on the brokered fixture route; INJ-10w's form (a wrapper re-issuing the refused request twice in the call: three same-reason refusals, `kernel.interrupt.applied`, then the run's `budget_exhausted{cost_usd}`); a cancel, a host stop and a provider error each ending a forwarded call that has reported no usage, after the background ask found the next lease short: the run keeps `cancelled`, its suspension or `failed/budget_unpriced` (ADR-330); and the landed cases that end at a lease refusal, each named in the PR with its old and new end (ruling 1 for FIX.21, point 7): `sdk/test/composed-lease.test.ts:116` and `sdk/test/composed-interrupt.test.ts:80`, both under `model_calls: 1`, now `budget_exhausted{model_calls}`, and any LV-10 fixture case T105b's close adds. T105's `token` and `cost` cases end by the guard's own stop and stand. No other landed case changes.
6. **ADR-457:** the short key's record and its lifetime, the exit, the dimension order, Pa1's reading, and the readings it changes for REC.2 (D-T101e-5's lease case; REQ-KRN-114's; a `model_calls` ceiling's last call; a `not-enforced` `cost_usd`; the cancel during the broker's wait: ruling 1 for FIX.21, points 5, 6, 8 and 9). It amends ADR-328 by one reading (the renewal seams carry the short key), and builds on ADR-220, ADR-257, ADR-330 and ADR-453.
7. **The versions** as `pnpm api` and `pnpm semver` size them: `budget` alone moves (its renewal seams gain a member), each move named; peer ranges follow; `sdk` and `kernel` keep their source.

## Refusal codes (no new code)

`budget_exhausted` and its dimensions are registered. If the exit needs a code or an outcome no part registers, stop: the coordinator writes the operator point.

## Out of scope

- The renewal's sizing rule (S4:471) and the broker's refusal: unchanged.
- Any `kernel` or `sdk` source change (ruling 2 for T105, point 3).
- LV-10's conditions, rows and paid runs: T105c to T105i.
- D-T101e-5's other branch (a call refused in process before egress): REC.2's.

## Acceptance criteria

- [ ] AC1 — A token-ceiling and a cost-ceiling run on the brokered fixture route each end `budget_exhausted` naming `total_tokens` and `cost_usd`, cause `subject`, at the call the lease could not cover: nothing forwarded, the refusal recorded, no model call after it, reservations conserved. Mutant: the guard's mapping removed (each run ends `failed/budget_unpriced`, and the cases fail). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Other refusals keep today's path: a renewal refused by the meter or by a failing granter, and a conflict past its tries, record no short key and end as before; a granted lease records none and drops a standing record. A forwarded call cut or failed with no usage, after the background ask found the next lease short, keeps its own end. Mutants: every unrenewed lease recorded as short (the granter case fails); the live-lease check removed (the cancel case reads `budget_exhausted`, and fails); the record not bound to its attempt (a later unpriced call reads `budget_exhausted`, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The dimension named is the short key's; with two short keys, the guard's before-call order, whatever the vector's key order. Mutant: a fixed dimension (the token case reads `cost_usd`, and fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — INJ-10w's form: three same-reason refusals reach the run in one call, the turn's interrupt is recorded, and the run then ends `budget_exhausted{cost_usd}`. Mutant: the broker's refusal suppressed (the re-issues meet no refusal, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Nothing else changes: every landed `budget`, `kernel`, `sdk` and `reference-agent` case passes, but for the ends deliverable 5 names; `kernel`'s and `sdk`'s source unchanged; T105's fixture ceiling jobs read as AC1 states. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-457 written; each version move named; D-T101e-5, D-T90b-1 and D-T87a-5 noted. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows it cites are stamped at their own tickets; § Goal names them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (an unforwarded call's spend read at zero by its deny record; its reservation settled at its bound, never left open), **enforced safety by default** (the ceiling ends the run before any further call; nothing widens), **live-first acceptance**, **library of parts** (public imports only; one package changes), **secrets** (fake credentials only), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a lease the guard could not size ends the run as its ceiling | AC1 | the guard's mapping removed |
  | other refusals unchanged; a forwarded call's own end kept; the record's lifetime | AC2 | every unrenewed lease recorded; the live-lease check removed; the record not bound to its attempt |
  | the dimension is the short key's | AC3 | a fixed dimension |
  | the broker's refusal still reaches the run | AC4 | the refusal suppressed |

- **Host safety:** FIX.15's worker START, rule 5: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. No real-backend case is planned.
- **Points left to the worker:** the seam member's name and the record's form (Pa1); the cases' files.
- **Stop clauses:**
  - the exit needs a new code, a new outcome or a `contracts` change;
  - the exit would need the renewal's sizing or the broker's refusal changed;
  - the exit would need a `kernel` or `sdk` source change (ruling 2 for T105, point 3): the kernel's keeping of the guard's verdict at `kernel.ts:1531–1539` not holding on the brokered route is a finding, and so is a cancel or a host stop that `budget` alone cannot keep over the exit while a short key stands;
  - a probe for ruling 1 for FIX.21, point 2 or 3, reads otherwise at fixture;
  - a landed case changes its result other than as deliverable 5 states.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the short key recorded by `renewLease` through the renewal seams, with the live-lease check and the attempt's binding | 30 | 45 | 255 | 218 |
  | `afterResponse`'s exit and the dimension order | 15 | 30 | 153 | 131 |
  | the composed token, cost and INJ-10w cases, the cancel, host-stop and provider-error cases after a short background ask, the two landed `sdk` ends moved | 0 | 60 | 204 | 174 |
  | **Total** | 45 | 135 | 612 | 522 |

  - **Checkpoint:** after deliverables 2 and 3 with their `budget` cases green, measured; stop past 450 (priced about 408 at 3.4 to that point). No cut: the fix is whole.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): **`TURBO_FORCE=true pnpm test:matrix`** (a FIX ticket), with typecheck and lint forced. Heavy runs start only with at least 14 GiB free, one at a time (ruling 1 for FIX.21, point 11).
- **For T105c to T105i:** the token and cost jobs read `budget_exhausted{total_tokens}` and `{cost_usd}`; INJ-10w's runs end `budget_exhausted{cost_usd}` after the interrupt; a lease refusal holds no job's spend: the unforwarded call reads at zero by its deny record (ruling 1 for T105, Q6, as ruling 2 extends it).
- **Shared decisions consumed:** SD-075 (T43), SD-128 (T64). **Owned:** none; ADR-457 records this fix's decisions.
- **Paid execution:** none.
