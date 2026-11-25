# T77a — Budget warning, guard-trip and reservation-release kinds

- **Sequence:** 78a of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T36, T43, T64, T65, T67
- **Run:** `implement-spec spec=docs/tickets/078a_T77a__budget-warned-tripped-and-released-kinds.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (ADRs and records not counted). From T66 on it reads as up to 1.75 times that figure, by the operator's answer of 2026-11-19T03:58:28Z.

## Goal

Make the `budget` part produce the three `budget.*` kinds that K1 adds and the X1r1 registry lists, which nothing produced until now. Each gets a stated, bounded body, under spec Amendment 2's new rows:
- `budget.limit.warned` (REQ-KRN-134), when a charge brings a dimension's remainder to the declared warn fraction;
- `budget.guard.tripped` (REQ-KRN-135), when a loop-shape guard trips;
- `budget.reservation.released` (REQ-KRN-136), when a resumed run's guard reconciles a reservation whose call never completed.

The operator asked for this ticket on 2026-11-20 (answer 3, "Insert one ticket (Recommended)"). It is placed after T77 and before T78. T78's resume path calls this ticket's reconciliation, and T94 binds T67's budget-notice reader to the produced warning (D-T67-3); the operator's "before T94" holds.

All the producers live in the `ExecutionGuard` (T43), over T36's `BudgetMeter`. The kernel's call sites (T64, T65) are unchanged: the kernel already calls `admit`, `beforeModelCall`, `afterResponse`, `onToolOutcome` and `tick`, and appends the guard's records through the run writer under producer `budget` (`KERNEL_PRODUCERS`). `budget`'s source keeps its one graph edge, `contracts` (`package-graph.csv` line 9).

**The boundary this ticket starts from** (A2 ruling 1). Amendment 2, `a2-c0-paths.txt` and this contract are one coordinator commit on T77's landed tip. The amended spec moves every line from base line 1771 down by 3, and from base line 5826 down by 6. So that commit's tree is expected to fail six checks:
- `tooling/test/registry.test.mjs` (drift, and cited lines), and `pnpm registry:check`, which runs the same drift function;
- `tooling/test/evidence.test.mjs`;
- `tooling/test/release-gates.test.mjs`, its case "passes over the real tree" (`checkGeneratedDrift` runs the registry drift);
- the LV-11 check `arch-121.registry-drift`;
- the LV-11 check `plat-401.coverage-join`;
- the LV-11 check `plat-411.generated-drift`.

They are the expected reds at that boundary, recorded in the PHASE LOG line. Deliverable 0 makes them green, and this ticket's own gate, and the coordinator's boundary at its landing, must be fully green.

This ticket was inserted at run time. Re-confirm every file, symbol and line below at build time, against the tree T77 leaves; the lines cited are at be015b1.

## Load (read these — do not re-read others)

- **Amendment 2** (`docs/2_canonical_spec_artifacts/a2-amendment-record.md`, with `a2-operator-answers.md` and `a2-c0-paths.txt`):
  - § "What the amendment commit turns red";
  - § "A2-01 — the budget kinds": the choices table (choices 1–12) and the recorded decisions OQ-1 to OQ-5;
  - entries N01 and N02 (the three rows), N03 (`a2-c0-paths.txt`) and E01/E02, which place A2-01's ADR here.
- **Spec rows** (`docs/2_canonical_spec.md` at the Amendment 2 digest the manifest's Identity bullet pins). Read each id's body row, its section's part table and its Appendix A index row:
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-KRN-134](../2_canonical_spec.md#req-req-krn-134), [REQ-KRN-135](../2_canonical_spec.md#req-req-krn-135) and [REQ-KRN-136](../2_canonical_spec.md#req-req-krn-136) (this ticket's); for context, [REQ-KRN-124](../2_canonical_spec.md#req-req-krn-124), [REQ-OBS-316](../2_canonical_spec.md#req-req-obs-316), [REQ-OBS-322](../2_canonical_spec.md#req-req-obs-322) and [REQ-POS-618](../2_canonical_spec.md#req-req-pos-618);
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-116](../2_canonical_spec.md#req-req-krn-116), [REQ-KRN-130](../2_canonical_spec.md#req-req-krn-130) and [REQ-KRN-131](../2_canonical_spec.md#req-req-krn-131);
  - [§9.1](../2_canonical_spec.md#s9-1): [REQ-KRN-511](../2_canonical_spec.md#req-req-krn-511) (the notice that reads the warning).
- **Spec sections:** [§5.3](../2_canonical_spec.md#s5-3), the section text above its table.
- **Design anchors** (re-confirm at build time; `docs/design/K1_loop_control_envelope.md`):
  - K1:695–742 (§5.3, the guard's interface);
  - K1:770–789 (§5.5, the budget and guard rules);
  - K1:866–891 (§5.12–§5.13, the data model and the per-dimension state machine);
  - K1:908–913 (§5.15, failure and recovery; :911 the crash between a reservation and its response);
  - K1:923 (one event per tool outcome only when a guard trips);
  - K1:976 and :1025 (the loop-shape reasons; row 16);
  - K1:1073–1107 (§7.1's event table and ordering).
- **The registry:** `docs/design/X1r1_artifacts/canonical-event-registry.csv` lines 69, 89 and 110 (the three rows), and `docs/design/X1r1_artifacts/event-body-contracts.md` at `#budget-guard-tripped`, `#budget-limit-warned` and `#budget-reservation-released`.
- **ADRs:** ADR-036 and ADR-037 (the registry and `KindSpec`); ADR-052 (contracts compatibility in 0.x); ADR-103 (owner enforcement); ADR-105 (stated kinds need a bounded committed body); ADR-134 (the body convention: bounded `contracts` sources, declared content slots, drafts naming the committed schema); ADR-151 and ADR-152 (the meter and the ledger-backed journal); ADR-165 (the guard); ADR-166 (`default@1`); ADR-220 (the effective envelope); ADR-223 (charged attempts); ADR-227 (the reference-loop bound); ADR-234 (the budget notice).
- **Code** (re-confirm at build time):
  - for deliverable 0:
    - `tooling/kits/evidence.mjs` lines 3, 17 and 69 (`PATH_COUNTS`, `a1-c0-paths.txt`) and its `pathCountFindings`;
    - `tooling/test/evidence.test.mjs` lines 2–3, 23, 44 and 104;
    - `tooling/lv11/registry.mjs` line 410 (the `plat-401.coverage-join` entry's comment);
    - `tooling/registry/generate.mjs`, with `tooling/test/registry.test.mjs` lines 31 and 88;
    - `tooling/release-gates/gates.mjs` (`GENERATORS`, line 44: its `registry` entry), with `tooling/test/release-gates.test.mjs` lines 26–37 and `tooling/lv11/registry.mjs` line 189 (`plat-411.generated-drift`);
    - `packages/contracts/src/generated/registry.ts` and `glossary.ts` (generated: regenerate, never hand-edit);
    - `packages/authority/src/custody.ts` lines 22–32 (the spec cites of lines 2030, 2033 and 2415);
  - `packages/budget/src/guard.ts`: `GUARD_EVENT_SCHEMAS` (70–75); `ExecutionGuardConfig` (149–165) and its `CONFIG` (172–200); `sync` (339–368); `wall` (412–431); `record` (534–543); `admit` (599–622); `beforeModelCall`, whose reservation id is `ids.next()` and whose attempt lives only in `inFlight` (623–731); `afterResponse` (732–820); `onToolOutcome` (821–869); `onSpawn` (870–899); `onChildUsage` (900–932); `reconcileMeter` (455–519);
  - `packages/budget/src/meter.ts`: `reserve`, `settle`, `hold` and `exposure` (867–1021);
  - `packages/budget/src/dimensions.ts` (`DIMENSION_LAWS`);
  - `packages/budget/src/index.ts`;
  - `packages/contracts/src/sources/bodies.ts`: the budget bodies (325–470), including the `reserve` step and `heniochos/budget-usage-consumed@1`;
  - `tooling/registry/kind-fields.json`, the four `budget.*` lines;
  - `packages/ledger/test/fixtures/drafts.fixture.ts` (`STATED_DRAFTS`) and `packages/ledger/test/append.test.ts`;
  - `packages/ledger/test/registry.test.ts`, the owner test (`budget.guard.tripped` with owner `accounting/guard` is `owner_unresolved`);
  - `packages/budget/test/guard.test.ts`, `guard-cases.ts`, `kit.ts`, `limits.ts`, `hand-loop.ts` and `ledger-journal.test.ts`;
  - read only, for the seams this ticket must fit:
    - `packages/context/src/budgets.ts` lines 100–138 (`BudgetWarning`: `event`, `dimension`, `consumed`, `remaining`);
    - `packages/kernel/src/kernel.ts` lines 199–208 (`KERNEL_PRODUCERS`), 266–275 (`GuardFactory`), 1162–1265 (the reserve, call and charge sequence) and 1033–1035 (`onToolOutcome`).
- **`DEFERRALS.md` rows:** D-T67-1 and D-T67-3 (this ticket's dated notes); D-T43-9 (the counters across a resume); D-T36-6, for the boundary only (it names `budget.reservation.made`, which this ticket does not produce).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, `§ Spec amendments applied` (the Amendment 2 lines) and `§ Plan extensions` (the T65a line's style gate and its 1.75× reading).
- **Earlier tickets:** T21 (SD-056, the kind registry); T36 (SD-066, the meter); T43 (SD-075 and SD-076, the guard and `default@1`); T64 (SD-128, the kernel's guard wiring); T65 (SD-129, charged attempts); T67 (ADR-234, the notice and its reader).

## In scope — deliverables

0. **The tree on the amended spec** (A2 ruling 1, finding 1). This comes first, so every later commit runs on a green tree.
   - Point `PATH_COUNTS` at `docs/2_canonical_spec_artifacts/a2-c0-paths.txt`, with the comments and test names that name `a1-c0-paths.txt`: `tooling/kits/evidence.mjs` lines 3, 17 and 69, `tooling/test/evidence.test.mjs` lines 2–3, 44 and 104, and `tooling/lv11/registry.mjs` line 410. `a1-c0-paths.txt` stays as Amendment 1's record.
   - Run `pnpm registry`, so `registry.ts` and `glossary.ts` cite Appendix D at its amended lines (base 7727–7833, amended 7733–7839).
   - Move `custody.ts`'s spec cites from 2030, 2033 and 2415 to 2033, 2036 and 2418, the same text at the amended lines.
   - `tooling/test/registry.test.mjs`, `pnpm registry:check`, `tooling/test/evidence.test.mjs`, `tooling/test/release-gates.test.mjs`, `arch-121.registry-drift`, `plat-411.generated-drift` and `plat-401.coverage-join` then pass. No other change is made to them.
1. **Three stated bodies** (ADR-105, ADR-134).
   - Each is a bounded `contracts` source beside `heniochos/budget-usage-consumed@1`, named `heniochos/budget-limit-warned@1`, `heniochos/budget-guard-tripped@1` and `heniochos/budget-reservation-released@1` (or ids the ADR states).
   - The members follow K1:1090 and X1r1's body contracts (the record's choice 12):
     - **warned:** the dimension, its ceiling, the consumed and remaining figures, and the fraction as an exact decimal. The dimension is typed as `BudgetDimension`, and the figures as `number | Decimal`, which are the types T67's `BudgetWarning` reads.
     - **tripped:** X1r1's members, guard, counter, reason, admission and policy (the `EnvelopeProfileRef`). The reason is one of `malformed_output_limit`, `tool_error_limit` and `no_progress`.
     - **released:** the reservation, the attempt (deliverable 4's link), the charge with its basis, and a closed reason.
     - Each body also carries the guard's `counters` snapshot, as `budget.usage.consumed` does (D-T43-9: step and tool counters are durable at the next record).
   - Each kind is stated in `kind-fields.json`: versions `[1]`, retention `audit`, `contentSlots: []`, tier `C0`, `intent: false` and `owner: "budget"`. X1's semantic owner `accounting/guard` names no part, and the ledger refuses it as `owner_unresolved`, so budget states the owner, as T36 and T43 did. The `basis` cites K1, X1r1 and Amendment 2.
   - `pnpm registry` derives each `maxBodyBytes`. Each must be under the stores' 65,536-byte record limit.
   - `GUARD_EVENT_SCHEMAS` names each body by its committed schema id and digest, and a test holds them equal to the files.
   - `STATED_DRAFTS` gains one conforming draft of each kind. (REQ-KRN-134, REQ-KRN-135, REQ-KRN-136)
2. **`budget.limit.warned`** (REQ-KRN-134; choices 1–7).
   - `ExecutionGuardConfig` gains `warnFraction`. It is optional, defaults to 0.8 and is validated by `CONFIG`; a value outside the open interval (0, 1) is refused `config_invalid`.
   - After each charge, the guard checks every dimension the charge moved:
     - `admit`'s step;
     - `onToolOutcome`'s tool call and sandbox time;
     - `afterResponse`'s and `onChildUsage`'s model calls, tokens and cost;
     - `onSpawn`'s spawn.
     - deliverable 4's reconciliation charge (its model calls, tokens and cost).
   - The check is on the consumed amount, with no reservation in flight counted: ceiling − consumed ≤ (1 − `warnFraction`) × ceiling. The comparison is exact: `warnFraction` is held as an exact decimal and the test is consumed × denominator ≥ numerator × ceiling, never a float product. The record is appended after the charge's own record, where the charge has one (a model call's or a child's `budget.usage.consumed`; a step, tool-call, sandbox or spawn charge has none, D-T43-9). It goes before the method returns, in `BUDGET_DIMENSIONS` order when one charge crosses several dimensions. Each new body carries the counters snapshot that `budget.usage.consumed` carries.
   - These never warn:
     - `turn_wall_ms`, `run_wall_ms` and `recursion_depth`, which are never charged;
     - a `not-enforced` dimension;
     - a dimension already at or below its threshold before the run's first charge, such as a ceiling of 0.
   - The guard folds the run's warned records, so a dimension warns at most once in a run, including across a resume.
   - A warning never changes the method's `Admission`.
3. **`budget.guard.tripped`** (REQ-KRN-135; choices 8–9).
   - When `onToolOutcome` trips `maxConsecutiveMalformed`, `maxConsecutiveToolErrors` or `maxIdenticalToolErrors`, or `wall` trips `noProgressMs` (reached from `admit`, `beforeModelCall` and `tick`), the guard appends one tripped record before it returns the stop. The record carries the counter, which for `noProgressMs` is the milliseconds since the last progress.
   - The returned `Admission` is T43's, unchanged.
   - A guard built over a run whose tripped record is committed returns that trip's stop at its first call and appends no second record (K1 §5.5 rule 8: counters come from ledger facts).
   - `maxParallelCalls`' `wait` records nothing.
4. **The resume reconciliation and `budget.reservation.released`** (REQ-KRN-136; choices 10–11).
   - **The operation.** The guard gains a reconciliation, whose name and shape the ADR states. A resumed run calls it before its next model call; T78's resume path is that caller (D-T77a-1). It reconciles each open reservation whose id is the guard's derivation (below):
     - **(a)** one that no consumption record names, when the caller supplies the attempt's recorded usage and its tariff bound (or the ADR states how it is priced), because its `model.call.completed` exists: that usage is charged as `afterResponse` would charge it, and no released record is written. The resumed guard holds no tariff of its own, since `inFlight` lives only in memory (guard.ts:722–729);
     - **(b)** one that no consumption record names, otherwise: the reservation's bound is charged with basis `estimated`: its tokens, and its cost priced at the bound, never `unpriced` when the bound was priced and never zero. The meter closes the reservation with that charge on the ADR's path (below), so no capacity is released as free (REQ-OBS-322). One released record is appended;
     - **(c)** one that a consumption record already names, left open by a crash between `afterResponse`'s record and `reconcileMeter`'s settle (the settled list is in memory only): such a reservation is accounted and settled from that record, with no new record.
   - **Idempotent.** The guard folds released and consumption records, so a second resume reconciles nothing twice, and a fresh run's guard finds nothing to reconcile.
   - **The durable link.** At be015b1 the guard keeps each attempt's reservation id (`ids.next()`) and bound in memory only (guard.ts:698–729). The meter's `reserve` step records the reservation id, the owner run, the binding digest and the funded amounts durably before dispatch, and `exposure` lists open reservations (bodies.ts, the `reserve` step; meter.ts:994–1020). The kernel's attempt id is deterministic, `${run.run}:${call}:${attempt}` (kernel.ts:1163), and fits `ID_PATTERN` (`packages/contracts/src/sources/identity.ts:14`), so the derivation has to fit 128 characters of `[A-Za-z0-9._~:-]`.
     - The link is made durable without a new kind, from records written before dispatch: the guard derives the reservation id deterministically from the run and the attempt id, in a form the guard recognises and from which it recovers the attempt id, and the reconciliation lists open reservations through `meter.exposure` and reconciles the open reservations whose id is the guard's derivation (exposure carries no pool or owner, meter.ts:1003–1010). If the id grammar cannot carry the derivation, the worker stops and returns.
     - The ADR states the meter path against REQ-OBS-322 (a spine row): `hold` (cause `crash`) then `reconcile` (consumed = the bound, unused 0, evidence = the released record), or `account` then `settle`. The hold path needs the guard's meter widened to `AccountMeter` or a contracts change; `account` then `settle` needs neither. (`hold` and `reconcile` are on budget's `AccountMeter`, meter.ts:204–213; the guard's deps and the kernel's `GuardFactory` take contracts' `BudgetMeter`, `packages/contracts/src/run/budget.ts`:25–61.)
     - The meter refuses a reused reservation id (meter.ts:709), so the derivation never reuses one: a resumed run never reuses the attempt id of a reconciled reservation (T78's note).
     - The ADR also states how a dimension the account does not fund is charged. If none can be charged soundly, it names the composition's funding rule T94 must apply.
     - `budget.reservation.made` is not this ticket's to add (D-T36-6's coordinator annotation).
5. **The fold.** `sync` reads all four guard kinds, so a guard built again over the run has the same consumed totals (each released record's charge included), counters, warned set, trip and reconciled set (K1 INV-10).
6. **The kit.** T43's kit gains one case per kind on its existing stage. The hand-rolled loop (`test/hand-loop.ts`) still passes inside the 280 formatted lines (ADR-227).
7. **Versions.** `contracts` and `budget` move as `pnpm semver` sizes them. A new body type has sized as breaking (ADR-052; T43, T67). If it does, every `contracts` peer range moves, `CONTRACTS_MAJOR` and the reference literal with them. Take an additive form if one holds.
8. **Records.**
   - The ADR (Notes).
   - Dated notes on D-T67-1 and D-T67-3: `budget.limit.warned` now has a producer and a stated body, and T94's binding reads the run's last committed warned record.
   - D-T77a-1 and D-T77a-2, opened at close (AC8).
   - The leg-closure record (AC7).

## Out of scope

- **The kernel's half.** T78's resume path calls deliverable 4's operation and supplies the completed call's usage (D-T77a-1; T78's dated note). T64's and T65's call sites stay as they are.
- **The composition's half.** T94 binds `budgetNotice`'s reader to the produced warning, passes `warnFraction` 0.8 (this ticket's ADR default), and funds the account if the ADR requires it (D-T67-3; T94's dated note). D-T36-6's commit of the guard's records with the accounting record also stays T94's, without its `budget.reservation.made` clause (the coordinator's annotation on D-T36-6).
- **Other kinds.** `budget.reservation.made` and `budget.limit.exhausted` stay unproduced, since answer 3 names three kinds (Amendment 2, OQ-5, a recorded decision). `budget.lease.*`, `budget.child.charged` and `budget.window.*` stay as they are.
- **The envelope.** `ExecutionEnvelopePolicy` and `default@1` gain no member (Amendment 2, choice 2; OQ-2, a recorded decision).
- **The notice itself.** The notice and the static-prefix admission are T67's, landed.
- **Reservations closed by a run's end.** A run that ends `failed` between a reservation and its charge (kernel.ts:1254, :1258, :1262) gets no released record here (Amendment 2, OQ-4). The worker records in the ADR what T40's run-close settlement does with such a reservation.
- **Later slices.** Extension, `yield_to_principal` and a warning's reset after a raised ceiling; `ledger_events`; children's carves; the SDK adapters.
- **The live closures.** LV-10: T105 at GATE-LIVE-0, then T121. LV-02: T103 at GATE-LIVE-0, then T121.

## Acceptance criteria

- [ ] AC0 — On the amended spec, the first commit of this ticket makes these pass: `tooling/test/registry.test.mjs` (the drift case and the cited-lines case), `pnpm registry:check`, `tooling/test/evidence.test.mjs`, `tooling/test/release-gates.test.mjs` (its case "passes over the real tree"), and the LV-11 checks `arch-121.registry-drift`, `plat-411.generated-drift` and `plat-401.coverage-join`.
  - `PATH_COUNTS` names `a2-c0-paths.txt`, and the join reproduces its figures: 2,336 ids, C0 956, COMPOSED 634, HOST 90, CI 169, NONE 63, LV-12 15, HOST+CI 259 and 244, NONE groups 13/12/16/22.
  - `registry.ts` and `glossary.ts` equal a regeneration, with no hand edit.
  - Each of `custody.ts`'s spec cites names the line that holds its cited text.

  *(deterministic · layer: fixture-verified)*
- [ ] AC1 — The kind table lists the three kinds as deliverable 1 states, with a derived `maxBodyBytes` each under 65,536, and `pnpm registry` and `pnpm schemas` show no drift. Each `STATED_DRAFTS` draft appends to the SQLite store under producer `budget`. A draft with an unknown member, a float fraction or inline content is refused, and a kind stated without `owner: "budget"` is refused `owner_unresolved`. (REQ-KRN-134, REQ-KRN-135, REQ-KRN-136) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — In budget's suite, over the meter and a ledger reader, each charged dimension is driven past its threshold:
  - one warned record per dimension, after the charge's record where the charge has one. Its `consumed` equals `view().consumed` for that dimension at that point, and its `remaining` is the ceiling less it, with no bound in flight subtracted;
  - with 0.8, a ceiling of 10 warns at exactly 8 (and 100 at exactly 80), and with 0.5 at half;
  - none for `turn_wall_ms`, `run_wall_ms`, `recursion_depth`, a `not-enforced` dimension or a ceiling of 0;
  - the method still returns `admit`, and the run reaches the ceiling's own typed exit;
  - a guard rebuilt over the same ledger warns no dimension again;
  - a fraction of 0, of 1 or above is refused `config_invalid`;
  - a mutant that counts reservations in flight, or warns twice, fails.

  (REQ-KRN-134) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The warned body's `dimension`, `consumed` and `remaining` have the types T67's `BudgetWarning` reads (context/src/budgets.ts:104–109), held by the committed schema. The ADR maps each member to the field it feeds, so T94's reader is a projection with no conversion. (REQ-KRN-134; D-T67-3) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Each of the four guards is driven to its threshold:
  - one tripped record, at a lower sequence than any terminal record, with the guard, its counter, its reason, the stop admission and the profile reference;
  - the returned `Admission` is T43's, unchanged;
  - a guard rebuilt after the trip returns the same stop and appends nothing;
  - a `maxParallelCalls` wait appends nothing.

  (REQ-KRN-135) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A guard reserves a call and is dropped before its response; a guard is then built over the same meter and ledger. With no usage supplied:
  - the reconciliation charges the reservation's bound with basis `estimated` (cost priced at the bound, never zero, never `unpriced` for a priced bound);
  - the meter closes the reservation on the ADR's REQ-OBS-322 path (`hold`, cause `crash`, then `reconcile` with unused 0; or `account` then `settle`), and the meter's view shows that reservation's amount committed and none of it free;
  - one released record is appended;
  - its consumed model calls and tokens then equal those of a run charged at its bound, and its cost is the bound's price, never `unpriced`;
  - a reservation whose consumption record is committed but which the meter still holds open is accounted and settled from that record, with no new record.

  With the attempt's recorded usage supplied, that usage is charged and nothing is released. A second rebuild reconciles nothing, and its `view().consumed` still includes the released charge. A fresh run's guard finds nothing. A `beforeModelCall` on a resumed guard before the reconciliation is refused with a typed reason, or reconciles first, as the ADR states. (REQ-KRN-136) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — T43's kit with its three new cases, and the hand-rolled loop inside 280 formatted lines (ADR-227), pass with no kernel import. Every T43 and T36 test passes unchanged, except where the ADR records a reservation-id change. (REQ-KRN-134, REQ-KRN-135, REQ-KRN-136) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs, closed only by the leg tickets' evidence:
  - REQ-KRN-134 on LV-10, in the cell REQ-KRN-511 uses (the budget warning threshold crossed);
  - REQ-KRN-135 on LV-10, in the guard condition (INJ-10k for the tool-error guards);
  - both by T105 at GATE-LIVE-0 and T121 at GATE-LIVE-1;
  - REQ-KRN-136 on LV-02, in the kill during a model call (REQ-OBS-322's cell), by T103 at GATE-LIVE-0 and T121 at GATE-LIVE-1.

  The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket. *(agentic · layer: engineered)*
- [ ] AC8 — Records:
  - the ADR;
  - dated notes on D-T67-1 and D-T67-3;
  - **D-T77a-1** opened at close: kind H; item: the kernel's resume calls the reconciliation before the resumed run's next model call, supplying a completed call's recorded usage, and the composition binds `warnFraction` and any funding rule the ADR names; unblocked by: T78 (the kernel's call) and T94 (the bindings) · trigger: T78 · owner: the T78 worker, then the T94 worker; how to verify: T78's resume fixture and T94's composed run, per their dated notes; proxy now: AC5 in budget's suite; status: OPEN;
  - **D-T77a-2** opened at close: kind V; the LV-10 and LV-02 legs of AC7; status: OPEN.

  *(agentic · layer: engineered)*
- [ ] AC9 — The style gate: the final gate runs `pnpm format:check` and the whole-tree `pnpm lint`, and both exit 0 before the PR opens (the 2026-11-19 plan extension, from T66 on). No style configuration is loosened. *(deterministic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-134
REQ-KRN-135
REQ-KRN-136

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **one ledger identity**: durable before visible; every guard counter, warning, trip and reconciliation a fold over ledger facts; an unknown cost never zero;
- **library of parts**: `budget` imports `contracts` only, and the guard stays usable by a hand-rolled loop with no kernel;
- **live-first acceptance**: no LV-10 or LV-02 cell is claimed from fixtures;
- **reserved strings**: the three kind names exactly as the registry spells them, and the reasons exactly;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** Amendment 2's A2-01 ADR. It covers:
  - the three bodies and their members;
  - each producer point;
  - the warn fraction's home and default (Amendment 2, choices 1–2);
  - the dimensions warned (choice 6);
  - the trip's ordering;
  - the reconciliation's operation and its durable reservation-to-attempt link, with the unfunded-dimension rule and the meter path against REQ-OBS-322;
  - the version sizing.

  Amendment 2's entries E01 and E02 place it here.
- **Shared decisions consumed:** SD-056 (T21); SD-066 (T36); SD-075, SD-076 (T43); SD-128 (T64); SD-129 (T65).
- **Why here, and not at 094a.** The operator said "before T94". Of the unbuilt tickets T69 to T94, only T78 and T94 bind a seam these kinds need:
  - T78's resume path is the caller of deliverable 4's reconciliation;
  - T94 binds D-T67-3's reader, the warn fraction and the account.

  No ticket from T69 to T77 consumes or binds the kinds or their guard seams. T68 wires tool-outcome guard counting and T76 a refused summariser reservation, both through T43's existing methods. So the insert goes after its own dependencies, all landed, and immediately before T78, the earliest binder.

  At 094a it would have to edit T78's landed kernel resume itself, crossing the `kernel` seam this budget ticket otherwise keeps.
- **Size.** About 725 changed lines:
  - deliverable 0, about 25, plus the regenerated files, which are not counted;
  - the bodies and their sources, about 110;
  - `kind-fields.json`, 3;
  - the guard, about 280: the fraction about 20, the warnings about 60, the trips about 40, the reconciliation about 130 and the fold about 30;
  - exports, about 10;
  - tests, about 280;
  - peer-range moves, about 20, if `contracts` sizes as breaking.

  If the plan check sizes it over the budget, the cut is at deliverable 4. A further insert before T78 would take the reconciliation and REQ-KRN-136, and this ticket would keep deliverables 0–3, 5 and 6 for REQ-KRN-134 and -135.
- **Recorded decisions** (Amendment 2's record; A2 ruling 1, item 6; none went to the operator):
  - OQ-1: round 1 is 956 C0 rows, as answer 3's consequence;
  - OQ-2: the warn fraction, 0.8 at guard construction;
  - OQ-3: only the consumable counters warn;
  - OQ-4: released covers the resume reconciliation only, with the REQ-OBS-322 meter path in the ADR;
  - OQ-5: `budget.reservation.made` is not produced, and D-T36-6 carries the coordinator's annotation.

  This ticket's ADR states OQ-2 to OQ-4. If this ticket stops at deliverable 4's id-grammar rule, a fourth kind goes back to the operator.
- **Why this is an insert.** The operator's answer 3 of 2026-11-20. Fresh-context reviews of this contract and of Amendment 2 are recorded under `docs/planning/reviews/` with the insert.
