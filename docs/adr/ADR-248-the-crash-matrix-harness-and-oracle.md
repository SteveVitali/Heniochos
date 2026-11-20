# ADR-248: The crash-matrix harness and oracle (SD-077)

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T73
- **Requirement ids:** REQ-RUN-343, REQ-POS-821, REQ-RUN-344, REQ-RUN-306, REQ-RUN-360
- **Spec:** §5.2; R3 §6.3 to §6.6 and `docs/design/R3_artifacts/crash-matrix.csv` (R3:1130, F4); R3 §3.5; P7:694; SR-11 (REQ-POS-821 → REQ-RUN-343, REQ-RUN-314)

## Context

REQ-RUN-343 asks the effects kit to run R3's crash matrix (every executable boundary × class cell, with SIGKILL at the boundary), its mutants and the lease, fence and concurrent-resume tests, against every store adapter and a hand-rolled adoption of `ledger` and `effects`. REQ-POS-821 asks for a crash-during-effect test and a concurrent-resume storm on every adapter. SR-11 records that REQ-POS-821's "re-run with the same idempotency key" is superseded by the design rows: REQ-RUN-343 and REQ-RUN-314 restrict a re-run per class, so an at-most-once effect is never simply re-run. T103 applies the same oracle to the live leg (REQ-RUN-344, LV-02).

R3's CSV has 99 cells: eleven boundaries by nine variants. Six are n/a by rule (B3h `P` and `Ip`, B6 and B7 `X`, B8 `P` and `O`). The spike ran the other 93. The landed parts set four limits:
- B3h needs a durable remote handle (`accept`), which is C1;
- a memory store dies with its process;
- recovery acts on one effect at a time in ordinal order, so a cut-off recovery stops at its first effect;
- the kit runs under CI-11a's 60 s cap on its child, from a transpiled copy of its own directory.

## Decision

- **The cells** (`packages/effects/test/crash/matrix.ts`). `CELLS` enumerates all 99, each executable or carrying why not. 86 are executable at C0; B3h's seven are C1. `expected(b, v)` is R3's row: the action T39's table gives the state recovery finds, the final state, the attempt count and the world. `DEVIATIONS` names each cell a landed decision reads differently, with its ADR (below).
- **The harness** (`harness.ts`, `child.ts`, `rig.ts`, `remote.ts`, `world.ts`).
  - Each crash child is a fresh Node process. A resolve hook maps the first-party specifiers to the build through `import.meta.resolve` in the kit's process, and falls back to the `.ts` source where no `.js` was emitted. So the same code runs from the package suite (Node strips the types) and from CI-11a's copy.
  - A `seed` child opens one run per seed and drives each effect to its boundary through `begin`, `dispatch`, `settle` and `run`. B1a asks; B1b stops at the permit; B2 and B8 use `dispatch`, B8 then settling the caller's own `unknown`; B3, B4 and B5 use `run`. The child reports, then stays inside its actions until SIGKILL.
  - B6 and B7 are seeded at B4, one run per variant, because a cut-off recovery stops at its first effect. `cut` children take them over and stop inside the recovery attempt, after its marker: once for B6, then once more for B7, and a fourth time for B7's helper-recovered variants (`C`, `Cp`, `Xp`).
  - The process that recovers takes every run over with the world's actions, finishes each B0 run on the normal path, and shows every outcome.
  - A SQLite store is a file every process opens. The memory store stays in the harness's process and is lent to each child over its IPC channel (`serialization: "advanced"`), so the kill never takes the store. Only a read's range crosses, never a caller's options.
  - Every reference a record carries is content captured in the run's own erasure scope, so `checkLedger` holds the whole store, `content-resolves` included.
- **The targets.** The matrix runs on the memory store, on SQLite, and on the hand-rolled loop of `test/hand-rolled.ts` over SQLite, with the three in parallel.
- **The oracle.**
  - For each cell: the report row's action, and that it equals `recoveryAction` (T39's table) for the found state and recorded plan; the final state, settle outcome and reason, and resolution; the distinct attempts.
  - For the world: its applications, that every attempt sent the effect's recorded key, its compensation, observe's reads, testkit's `CLASS_BOUNDS`, and that an outcome is shown only once settled.
  - For every effect, helpers included: one intent, at most one settle and one resolve, attempts dense and in order, and records in order. A marker after a settle is allowed only for a settled `unknown`'s re-execution (B8).
  - Per store: `checkLedger` reports no violation, and every recovery's stop is confirmed.
- **The storm.** On the memory and SQLite stores:
  - a B4 crash of all nine variants;
  - R3 §6.4's L4 and L1: a live lease refuses a second takeover, and an operator's takeover supersedes the live writer, whose next append is refused `superseded`;
  - a released lease is taken over at once;
  - then three resumes at once.

  One resume recovers and the others are refused `held` or find nothing. The last resume finds nothing to act on, and the cells, the records and the ledger check as above.
- **The mutants** (testkit's `MutantSuite`, the kit's `mutants`). One SQLite crash with two cut-offs is snapshotted. Each subject recovers its own copy:
  - M1 re-reads an irreversible intent's plan as re-executable;
  - M3 sends a key per attempt;
  - M4 shows an outcome before its settle;
  - M6 drops the declared compensation;
  - M7 acts with no marker;
  - M8 hides earlier holders' markers, as an attempt count in memory would.

  These are R3 F4's six. The oracle passes the unmutated subject and kills each mutant through the check its rule names.
- **The shell and the edit** (REQ-RUN-344, fixture layer). T69's specs are `shell` (irreversible, none, workspace) and `edit` (idempotent, precondition, workspace). Each is killed at B3 and at B4 and resumed through T41's `createResumer`, under the same oracle.

**Deviations from R3's CSV, held as the landed reading** (for REC.2):
- **B1b `Ip`** (ADR-160): a new attempt takes its first marker's precondition, so a never-dispatched precondition effect stays `permitted` with `precondition_required`. R3: dispatched as attempt 1.
- **B7 `C`, `Cp`, `Xp`** (ADR-159, ADR-160): each recovery's compensation or probe is a new helper effect with its own durable count, so three cut-off helpers never cap the original, and the fourth recovery compensates (`C`) or probes (`Cp`, `Xp`; applied at B4, so settled with the probe's outcome). R3: `C` resolves `unresolved`, `Cp` compensates, and `Xp` settles `unknown`. ADR-160's revisit trigger names this.
- **A lone `pure` call through `run`** commits nothing until it completes (CG-6, ADR-153), so a kill inside it is B0. The matrix reaches `P`'s B2, B3 and B4 evidence through `dispatch`.
- **B6 and B7 helpers.** When an earlier recovery's helper is left in doubt, the next recovery begins a new helper for the original and then re-executes the old helper as itself. The CSV re-runs the same compensation. The world and the original's state are R3's.

## Consequences

- The kit's S3 runs the whole matrix on every C0 store adapter and on the hand-rolled adoption, with 3 to 4 crash children per target, 8 for the storm, 3 for the mutants and 1 for the shell and the edit. The kit took 18.3 s in the package suite and 31.8 s through CI-11a's `runKit`, at load 40 to 53 on 12 CPUs. That is inside the child's 60 s cap; the margin narrows at the highest loads the build records.
- `matrixTable()` renders the docs page's table from the cells, and the docs test holds the page to it.
- The deviations go to REC.2 through a DEFERRALS row. The crash matrix proves fixture-verified only: REQ-RUN-343's CI-11a leg and REQ-POS-821's and REQ-RUN-344's LV-02 legs stay owed (AC5).

## Alternatives considered

- **An in-process crash for the memory store** (abandoning the writer). Rejected: REQ-RUN-343 asks for SIGKILL on every adapter.
- **One run per cell.** Rejected: 86 runs per target add time for no evidence. Only B6 and B7 need one run per variant.
- **The CSV's own outcomes for the deviating cells.** Rejected: the gate's landed rules are ADR-159 and ADR-160's. Asserting R3's reading would fail the real gate, and changing the gate is T39's and T40's scope, not this ticket's.
- **Mutating observations instead of the system.** Rejected: each mutant here is a real recovery under one seeded fault, so the oracle is shown sensitive to what a broken implementation would do.

## Revisit trigger

Reopen when `accept` lands (B3h becomes executable), when a helper cap lands (ADR-160's trigger: B7 `C`, `Cp`, `Xp`), when the gate dispatches a never-dispatched precondition effect from a fresh preparation (B1b `Ip`), when a new store adapter lands (it joins the targets), or when the kit's CI-11a run nears its 60 s cap.
