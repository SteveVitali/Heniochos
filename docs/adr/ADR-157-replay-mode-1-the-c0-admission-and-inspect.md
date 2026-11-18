# ADR-157: `heniochos/replay-mode@1`, the C0 admission and `inspect`

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T38
- **Requirement ids:** REQ-RUN-440, REQ-RUN-441, REQ-RUN-442, REQ-RUN-446, REQ-RUN-447, REQ-POS-902, REQ-SCOPE-319 (shared decision SD-070; consumed by T41, T94, T95)
- **Spec:** §5.2 (`effects`); R4 §5.1–§5.8, §5.13; R4:1134–1141; P1r1:207; A4:586

## Context

R4 §5.2 tables six replay modes and a hosted row. C0 serves `inspect` (the fold at a position) and `resume`. The other modes, restart-from-step and time travel all make a new run linked to the source, from C1. R4 §5.8 puts the replay service on an `effects` subpath, needing only `ledger` seams and a fold. `effects` depends on `contracts` alone, so the chain check (T24) and the content read (T33) are `ledger`'s.

## Decision

- **The table.** `heniochos/replay-mode@1` is a `contracts` source with `REPLAY_MODES`. `@heniochos/effects/replay` publishes `REPLAY_MODE_TABLE`, one entry per mode plus the hosted row. Each entry states what is served, what is recomputed or re-executed, the effect classes that may run, what is guaranteed identical, its typed divergence or refusal codes, what erased content does, its tier, and whether C0 serves it.
- **The admission.** `admitReplay` is pure. It admits `inspect` and `resume`, and refuses `verify`, `fork`, `counterfactual` and `counterfactual-gated` with `replay_mode_not_served`. It refuses a restart from a step with `restart_not_served`, time travel with `time_travel_not_served`, and anything else with `replay_mode_unknown`. No mode writes, so the source run's records stay byte-identical.
- **`inspect`.** It is M0 over injected seams: the `LedgerReader`, `verify` (the ledger's chain check), and `content` (the ledger reader's content read, which opens captured content only through its injected `Keystore` port).
  - It refuses `run_unknown` and `position_unavailable`, and `chain_broken` when the first bad position is at or before the inspected one.
  - The view holds the effect table and each injected projection: state, transcript, handles and budget. The effect table is T37's fold, wrapped unchanged as `EFFECTS_PROJECTION`, and every fold runs through `projectEvent`.
  - The view lists every content reference up to the position. With `content: true` each is read, and an unreadable one is its typed `ContentResult` placeholder. Otherwise the view is metadata-only.
  - It holds no model client, tool, gate or writer, reads no clock or randomness, and appends nothing.
- **The deterministic shell (REQ-RUN-446).** `tooling/scan/shell.mjs` lists the shell's landed components: `projectEvent`, P-search's reducer, the effect fold, the recovery plan and `inspect`. The LV-11 check `run-446.deterministic-shell` fails one that reads the wall clock, unseeded randomness, a file or the environment, or the network. Strategies' position order is the projection runner's, held by `ledger`'s reduce-order fixture. Later shell components (strategies, the guard, the assembler, tool intake, the decision point) append to the list.
- **A deviation from the sketch.** R4's `RunView.state` is the P-replay fold. Here it is whichever projection the caller injects, because P-replay, P-transcript and the handle table are T78's and T52's (gap MAP-RUN G-11).

## Consequences

- The Resumer (T41) uses `admitReplay` for `resume` and serves it. T94 and T95 compose `inspect` with `ledger.verify`, the reader's content read and the owners' reducers.
- A recorded model response is served from the content store and never re-sent inside its lineage. Durability is event reconstruction.
- `effects` moves to 0.1.2 with a new `./replay` entry point.

## Alternatives considered

- **`inspect` in `ledger`, with the effect fold injected.** Rejected: §5.2 is `effects`'s, the replay part's table belongs beside it, and the effect fold would have to be re-wired by every caller.
- **Verifying the chain inside `effects`.** Rejected: it would re-derive T24's chain rule outside `ledger`.
- **One refusal code for every non-served request.** Rejected: restart-from-step and time travel are not modes, and callers branch on them.

## Revisit trigger

C1's `verify`, `fork` and counterfactual modes, the hosted row's adapters, or T71's erasure giving `erased` reads.
