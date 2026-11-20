# ADR-253: The state block, its budget and overflow bindings, and the context kit

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T76
- **Requirement ids:** REQ-KRN-535, REQ-KRN-536, REQ-KRN-537, REQ-KRN-538, REQ-KRN-539, REQ-KRN-549. REQ-KRN-523, -524, -529 and -557 (the summariser role, usage and charging) moved to the insert T76a by coordinator ruling 1 for T76 (`docs/planning/work/_coordinator/2026-11-20-T76-ruling-1.txt`, SHA256 `97f28406bf01a8208e5dce1a58218b2d0c2828dc6e2fbf43dfb49e1bbeddc541`). SD-143 (ADR-252), SD-144 (ADR-251), SD-048, SD-131 and SD-132 are consumed.
- **Spec:** §9.1 (rows 2645–2654); K2-C §5.2–§5.4 and §5.6 (K2:903–1029), by the contract's amendment note of 2026-11-20; K2 §4.3, §4.8 and §4.9 (K2:647–810); K2-D §6.3 and §6.4 (K2:1054–1096); row anchors K2:1417–1421 and K2:1433; §3.4.2 with `leg-amendments-r1.csv` HOST-06d.

## Context

T75 left the chain recording the body's `state` member through an injected `StatePort`, and T75a gave the port its fold, with a test-only stand-in carrier for the block. T76 owes the code-rendered block, its token budget with overflow moved to handles, the carrier that strategies cannot omit, the research-only `stateCarrier: 'off'`, INV-K2-1 and INV-K2-2, and the `context` kit with STATE-PRES-1 at S3. Five forces shaped the design:
- `heniochos/context/compaction-recorded@1` bounded `handles` at 1 (ADR-251). But an overflow handle must be bound for C3 (every printed handle resolves) and for INV-K2-2.
- K2's overflow column names `in:<n>` for S1 and S2, a `hist:<n>` listing for S4's paths, and `list_handles()` for S8. At C0 an `in` handle has no binding site (`ledger.input.received.handles` is C1), and no `list_handles` tool exists.
- K2's C1 and C3 read "verbatim in the request" and "printed after", and overflow moves lines out of the request by design.
- `context` has no `compose` edge (package-graph.csv row 25). So the production refusal of a research-only knob cannot be shown inside the part.
- A kit runs from a transpiled copy in a temporary directory (CI-11a), so a case module cannot read a file relative to itself.

## Decision

1. **The block.** `createStatePort(config, { content, counter })` is the real `StatePort`, and the composition binds it, not `TASK_STATE_PORT`. It folds the lineage (`foldTaskState`) and records the digest and the line count. It renders `<task-state v="1" source="ledger" digest="…">`, the state's lines in K2's class order and `</task-state>`, through `renderStateBlock`, from the fold alone. The chain places the block after the receipt, at the head of the history tier, so the next applied compaction covers and supersedes it. `TranscriptItem.compaction` names each compaction item's place (`summary`, `receipt` or `state`).
2. **No strategy omits it.** With `stateCarrier` at its default, `immediate`, an applied compaction whose port gives no block is refused `state_block_missing`. `stateCarrier` is a runner knob in `COMPACTION_CHAIN_KNOBS`, marked `researchOnly`, so compose's resolver refuses a production plan that sets it `off` (`research_only_refused`). `tooling/test/state-carrier.test.mjs` shows the refusal over the built packages. With the carrier off the record carries `stateCarrier: 'none'` and no block. That is H-K2-1's arm and K2's mutant M1, and C1 fails on it.
3. **The budget** (`STATE_BLOCK_KNOBS`, K2's `default@1`: `stateBlockBudgetTokens` 2,000, `taskBudgetTokens` 800, `principalBudgetTokens` 1,000, `maxPaths` 100, `maxListedHandles` 50).
   - A class over its own limit keeps its head (S1), its newest-first prefix (S2) or its newest lines (S4, S8).
   - Then, while the block is over its budget, whole classes move in the order S8, S4, S7, S9, S2. S1's head and S3's pins never move.
   - Each class that moved lines gets one listing of those lines, bound as a `hist` handle in the same record, after the span's, in class order. A count line in the block, `… <k> <class> lines moved to hist:<n>; page it with read_handle`, names the handle.
   - At C0 every overflow handle is a `hist` listing, including S1's, S2's and S8's. This is a C0 reading of K2's `in:<n>` and `list_handles()`, for REC.2.
4. **The bound (amends ADR-251).** `handles` in `compaction-recorded@1` is at most 10: the span's handle and up to 9 overflow listings, which matches `state.overflow`'s 9. It stays `@1`, because the kind was stated on 2026-11-20 and no store holds a record of it. The semver tool classes the change `schema-changed` (minor), so contracts is 0.30.4, additive, and peer ranges stay `^0.30.0`. `pnpm registry` re-derives `maxBodyBytes` as 56,864, within the stores' 65,536-byte limit.
5. **The port and the chain agree on the handles.** The chain passes `overflowFrom`, one past the span's ordinal. The port gives each listing's text under its id. The chain binds them and refuses `state_overflow_unbound` on any mismatch.
6. **INV-K2-1** (`checkStateInvariant(lineage, request, { stateCarrier? })`) runs before the next main request is dispatched. The last applied compaction's `state.manifestDigest` must equal the digest recomputed from the lineage before it, and the request's history tier must hold that record's block chunk. Otherwise it returns `STATE_INVARIANT_VIOLATED` (`failed/invariant_violated`, `invariant: 'INV-K2-1'`, cause `subject`). The kernel's handling of that end is T51's, and its call site is the composition's (D-T76-3).
7. **INV-K2-2** (`checkCompactionBindings(body)`). An applied record binds its covered span to its first handle, a `hist` handle, and binds every overflow handle after it. A record that applied nothing binds none. `finish` runs the check before it returns a draft. Refusing it at append is the ledger's, which has no `context` edge (D-T76-3).
8. **The oracle's reading of overflow** (for REC.2):
   - C1 passes a line that is not verbatim in the request when an overflow listing the request names holds it.
   - C3 counts a handle listed in such a listing as still printed.
   - Neither reading applies without overflow. The default budget does not overflow on STATE-PRES-1's fixture, so the grid's cells never use them, and a small-budget run passes with them.
9. **The exclusion option for T76a.** `AssemblyInput.excludeStateBlock` leaves every compaction's state block out of the history a request renders. The summariser's request (REQ-KRN-523) passes it, so it carries no previous block. Only T76a uses it, and a `full` request never does.
10. **The S3 grid.** `STATE_PRES_GRID` holds the components and the summariser stubs, `{ subjects: [EVICTION], stubs: {} }` at T76, and `gridCases` gives one S3 case per subject over the real block. T76a adds the summarising subject and K2's four stubs with no change to the runner (ruling 1).
11. **The kit** (`test/kit.ts`).
    - Construction builds the real port and the chain over `summarize-oldest`. It is refused without a resolvable `window` (`window_unresolved`, path `window`) or without the `content`, `capture` or `counter` seam (`seam_missing`, path `deps.<name>`).
    - S2 runs the docs page's adopter: assemble, then compact a synthetic transcript.
    - S3 runs the T52, T66, T67, T75, T75a and T76 cases.
    - S4 runs the `window`, `limits` and `block` keys.
    - Every case module imports `@heniochos/context` only. `committedSchema` finds a schema beside the `contracts` entry the module resolves, so the kit's transpiled copy reads it too.

## Consequences

- REQ-KRN-536 to -538 and -549 hold at the fixture layer on the real block. STATE-PRES-1's eviction grid passes every check in 6 cells over 5 repetitions, and the seeded state loss fails C1.
- The block costs one fold, one render and, at most, six listings per compaction. INV-K2-1 costs one fold and one digest.
- `handles` grows to 10, so the record's bound grows from 26,768 to 56,864 bytes, still within one store record.
- `TASK_STATE_PORT` stays exported as the fold alone, for the research arm. A composition that binds it with the carrier on is refused at the first applied compaction.
- The kit's time in CI-11a's child is measured at the final gate against its 60 s cap.

## Alternatives considered

- **A revision `@2` with the wider bound.** Rejected by ruling 1: no store holds `@1` yet.
- **One overflow handle for every class.** Rejected: `state.overflow` names one per class (ADR-251), and the count lines would lose the class.
- **Overflow folded into the span's `hist` blob.** Rejected: it mixes the span's bytes with state lines, and C8 reads the span's handle.
- **The block rendered by the chain from a bare fold.** Rejected: T75's port seam already carries the block text, and keeping rendering in the port leaves the chain's record unchanged.
- **Proving the production refusal inside `context`.** Rejected: the part has no `compose` edge, and a hand-copied resolver check would not be compose's.

## Revisit trigger

- A C1 `in` binding site, or a `list_handles` tool, lands: S1's, S2's and S8's overflow then move to K2's own forms.
- REC.2 rules on the C1 and C3 overflow readings or the C0 `hist` listings.
- The context kit's time in CI-11a's child reaches 80% of its cap.
