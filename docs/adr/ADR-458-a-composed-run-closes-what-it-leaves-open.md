# ADR-458: A composed run closes what it leaves open, and an unanswered stop settles as one

- **Status:** Accepted
- **Date:** 2026-12-30
- **Ticket:** FIX.22, chain row 109c, under rulings 1 and 2 for FIX.22.
- **Requirement ids:** none stamped; the contract stamps none. Bound, not stamped: REQ-RUN-342 (T40's) and REQ-KRN-420 (T69's), each met on the composed run here at the fixture layer, and REQ-RUN-309 (T40's) by its run's-end clause alone, through the same closing code. REQ-KRN-419 (T69's) is read and unchanged. REQ-RUN-317 (T40's) is **not** met on the composed run (decision 11).
- **Spec:** spec:1593, :1600, :1614, :2823, :2824; R3 `:371`, `:786–787`, `:853`; K3 `:922–936`, `:1650`; S4 `:339`, `:492`. Nothing changes in the spec, a schema, the registry or `contracts`, and there is no new refusal code, record kind or field. Builds on ADR-160, ADR-225, ADR-238, ADR-322, ADR-328 and ADR-454. **Amends ADR-302 decision 6, ADR-321 (:94–95), ADR-345 (Consequences, :77) and ADR-448 (:48).**
- **Consumers:** T105c to T105i (LV-10), the part that builds INJ-10q, T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/FIX.22.md`.

## Context

T105a's probes found two defects on the composed run, and stopped.

- **A run's end left records open.** The effect gate builds the closing group (`EffectGate.close`, ADR-160), but the kernel appends a run's terminal itself, and nothing gave that group to the gate. So a run that ended `cancelled`, `budget_exhausted`, `failed`, `refused` or `completed` wrote nothing for an effect still dispatched or an `unknown` nobody had resolved. A dispatch held at the end also left its placement's credentials with no recorded revoke. LV-02/1's `mid` run r2 met this on the real backend: it ended `cancelled` with its `shell` unsettled. It is named here and not re-run.
- **A stop nobody answered was recorded as answered.** The kernel's kill reaches a call's commands, not its file operations. An `edit` held past both graces was recorded `hard` in `kernel.interrupt.applied`, then settled `timeout{cooperative, acknowledged: true}` when it returned. While it had not returned, it had no settle for the next request to answer the call with, and in this fix's fixture the run ended `failed`. The same line rewrote an MCP request's own `timeout`, `acknowledged: false`, as acknowledged.

No paid claim rests on the missing records. LV-05's three paid kill cells were read by a predicate that wanted them absent; they stand as recorded.

## Decision

**A run's last group goes through its effect gate.**

1. **`closeWith(gate, group, write)`,** one new export of `effects` (`gate.ts`). `group` ends with the run's terminal. `write` is the caller's own append, and is given the closing records and then `group`, to commit as one group:
   - they run effect by effect, in ordinal order. One still dispatched settles `unknown{run_closed}`, and one never dispatched `abandoned{run_ended}`;
   - every `unknown` nobody resolved is then listed `unresolved{by: run_close}`: one just settled directly after its settle, and one settled earlier by that record alone.

   `EffectGate` gains no member. `EffectGate.close` builds its group by the same code and keeps its refusals.
2. **Nothing settles twice.** A close waits for the groups the gate has already sent and folds them, then builds its records. While it writes, the gate commits nothing: a settle that comes later is refused `subject_terminal`. If the write fails, the gate is open again, and the effect can still settle.
3. **The store's error keeps its code.** What `write` throws passes through as the same object, so the kernel maps it as before (`superseded`, `lease_lost`, `unavailable`).
4. **Where it is called** (`closingBefore`, `sdk`'s `composed-run.ts`): the writer the kernel appends every last group through, on a fresh and on a resumed run. Only a group that holds a terminal goes through the gate. A suspension, a drain and a hand-over are not terminal, and their groups are unchanged.
5. **The terminal is always attempted** (`closedThrough`). The run's own group is appended alone, with nothing listed, in two cases only:
   - `closeWith` threw before it called `write`: the gate could not read the record, or `effects` did not build the gate;
   - the store refused the group **the closing records had grown** as `group_over_limit`.

   Any other refusal of the store is the kernel's to map. A run that has ended is never suspended `recording-degraded` by a fault in listing what it left.
6. **A held dispatch's credentials** are revoked `run-closed` (`closeDispatch`, `run-broker.ts`), after the run's leases end and before the terminal's group. The MCP servers' placements already take that cause (ADR-321); the `exec` placement's dispatch did not. A dispatch that settled is revoked `settled`, once, as before. A revoke that fails does not stop the terminal, and one that has not answered within the stop grace, on the run's timer, does not hold it. A resumed run ends no leases first, as before.

**A stop nobody answered is settled as one** (`sdk`'s `run-tools.ts`).

7. **The plane's own grace.** Once the kernel's stop is applied, a call that has not answered within `STOP_GRACE_MS`, on the run's timer, is **late**. If no command of it is running, the plane leaves it there: it settles `timeout`, `acknowledged: false` before the kernel goes on, and what its executor answers later is not read. The plane's grace starts a turn after the kernel's own, so it never ends first.
8. **A late call is never recorded acknowledged,** even where the kernel's kill then ended its wait. A command that ignores the kill and ends by itself is late too. The gate records an unacknowledged cooperative stop `unknown{stop_unacknowledged}` above `observe`, and `timeout` otherwise (ADR-160).
9. **An executor's own unacknowledged answer is kept.** An outcome `unknown`, or `timeout` with `acknowledged: false`, is never rewritten `acknowledged: true`. An MCP request's timeout and the kernel's deadline for the call both default to 120 s, so the two can meet.
10. **What is unchanged.** A call that answers within the grace settles `timeout{cooperative, acknowledged: true}`. A killed command settles `timeout{hard, acknowledged: false}`; D-T69-6's question on that value stays REC.2's.

**What this does not do.**

11. **REQ-RUN-317 is unmet on the composed run, and still owed before T121** (ruling 2 for FIX.22, points 1 and 2). An `idempotent` effect whose stop nobody acknowledged is not executed again. REQ-KRN-420 bars only the kernel's re-dispatch. R3's re-execution (§ 6.3, B8) stays in the gate's own `run` and in recovery (ADR-160). It needs its own path in `effects` and its own fix, and INJ-10o holds at GATE-LIVE-0 for it.

## What the amended records now read

- **ADR-302 decision 6:** a stopped call that is not killed settles `cooperative`, and `acknowledged` only where it answered within the grace and its executor did not say otherwise.
- **ADR-321 (:94–95):** the writer still acts before the first group that ends the drive. Before a terminal it also revokes a held dispatch's credentials and passes the group through the gate.
- **ADR-345 (:77), reading (6):** the run that completed over two `unknown` effects now lists each in its terminal's group. Refusing the success closure itself (REQ-SEC-717) stays REC.2's.
- **ADR-448 (:48):** the kill cell's "no `effects.*` record after it" excludes the closing group's own records. The dispatch is settled `unknown{run_closed}` and listed as the run fails.

## Consequences

- A run's last group says what the run left open. **A reader that takes "resolved" to mean settled while the run ran must exclude `by: run_close`,** as LV-02's conditions and LV-05's kill cell now do. LV-10's predicates (T105c to T105i) meet closing records before a ceiling's terminal.
- **A `shell` that ends at its own per-tool timeout settles `timeout{hard}`,** not `unknown`. INJ-10q's earlier `unknown`, if its part needs one, is a held `edit` or a `shell` recovered on a resume.
- **The moved landed cases** are the five rulings 1 and 2 name: `lv02-conditions.ts`, `lv02-kill.test.ts`, `lv05-custody.ts`' `killCell`, `lv10-prechecks.test.ts`' P4 (which cites the closing group by its lines, so an edit that moves it moves the case), and `composed-held-attempt.test.ts`. No other landed case changed.
- **The committed fixture reports,** re-run and compared, never regenerated. No claim, cell, reading or outcome moved. Each count that moved is a store's records, as the byte scan and the ledger check read them, and each added record was found in the re-run's own store:

  | Report | Records, committed to re-run | The added records |
  |---|---|---|
  | LV-02 `mid` | 663 to 666 | r2's held `shell` settled `run_closed`, listed, and its credentials revoked `run-closed` |
  | LV-02 `b3` | 1,962 to 683; FIX.20 read 677 (ADR-442) | six recovered `unknown` effects, each listed once |
  | LV-02 `c02c` | 252 to 253 | one recovered `unknown`, listed |
  | LV-05 `j1`, `j2`, `j3` | 1,608 to 1,610; 1,748 to 1,750; 1,408 to 1,410 | the kill's dispatch, settled `run_closed` and listed |

  LV-02's `b4` and `appr`, LV-05's `j4` and both claim reports moved no count.
- **The versions:** `effects` 0.6.2 for one additive export, and `sdk` 0.21.2 for its behaviour. No range moves.

**Readings for REC.2:**

- **K3 `:926` lists file tools under a hard stop.** The landed kill does not reach a file operation. An abandoned one can still land on disk after its settle, and so can the work of a command that ignores the kill. The settle says `unknown`, which is what is known.
- **The plane's grace is the constant** `STOP_GRACE_MS`, not `KernelDefinition.stopGraceMs`. The composed run sets no other, so the two agree today.
- **A call whose command the kill ends, and which then still does not answer,** is not settled by the plane, since a command was running as its grace ended. The closing group settles it.
- **A stop met while a dispatch's credentials open** can settle after the interrupt is recorded: the plane's grace covers the executor, not the mint before it.
- **Two records can name the stop differently.** A held `observe` call reads `timeout{cooperative, acknowledged: false}` beside the kernel's `hard`. An MCP call that answers with its own timeout reads `unknown` beside `cooperative`.
- **A nested call takes no stop,** as before, so the plane keeps no grace for one and the kernel's kill does not reach its command. Its parent is left as any call is.
- **A call that answers just as the grace ends** can settle acknowledged beside the kernel's `hard`, since its settle takes a moment to append. That was so before.
- **The kernel's deadline for an MCP tool is the envelope's `toolCallMs`,** not its server's `callMs`: the composed run gives the kernel the registry assembled before the servers connect. A server's `callMs` bounds its request alone, so a longer one is cut at the envelope's. Found by this fix's case, not changed, and recorded in `docs/build/LEDGER.md` § OPEN FINDINGS.
- **A settle in flight at the close** can find its dispatch revoked `run-closed` and not `settled`. A mint still in flight as the run closes is not covered. Where the run's broker has died, as in LV-05's kill cell, the revoke fails and nothing records it.
- **A group the store refuses as too large** ends the run with nothing listed, and a settle that comes after it is refused by the store.
- **The load facts of a `skill.read`** are held for its settle's group. Where the close settles that effect, they are not written; its record reads `unknown{run_closed}`.
- **While the revoke waits,** at most the stop grace, the run still holds its engine's drive, as it did while the leases ended. A late cancel is answered and changes nothing. A late input is refused, and no `ledger.input.received` is written. The controls, held where a landed run can already be held, answer the same.

## Alternatives considered

- **The kernel calls `gate.close`.** Refused (ruling 1): `close` answers `append_refused`, so the kernel would lose the append error's code and could not tell a lost lease from a failed store. It would also break every stand-in gate the kernel's cases use.
- **A `closeWith` member on `EffectGate`.** Refused: every implementation and stand-in would need it. The export finds the gate `effects` built, as `beginWithPreview` does (ADR-358).
- **Close at the run's exit, after the terminal.** A closed stream takes no record.
- **Drop the closing records on any refusal of the store.** Refused: a group refused for a lost lease must suspend the run, not end it.
- **Wait for a late call through the kernel's second grace.** The settle would then come after the interrupt, or never, and the model would be answered before the record.

## Revisit trigger

- REC.2 rules on D-T69-6, D-T94n.3-1's reading (6), or a reading above.
- REQ-RUN-317's fix, which adds a path from an unacknowledged stop to a new attempt.
- The kernel takes another stop grace on the composed run, or its kill comes to reach a file operation.
- A run may hold more than one dispatch at a time: `closeDispatch` revokes the one the broker holds.
