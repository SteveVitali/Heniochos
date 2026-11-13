# ADR-112: The run header group, its order, and the `RunHeader` shape

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T23
- **Requirement ids:** REQ-RUN-202, REQ-RUN-201, REQ-RUN-105 (SD-058)
- **Spec:** §5.1; R2 §3.3 (`RunHeader`), §3.5 (the run header, ordering rules); K1 §5.3, §7.1; K7 §3.5; ADR-103, ADR-105

## Context

REQ-RUN-202 fixes a run's first commit group: `ledger.run.created` at seq 1, then `compose.plan.bound` whenever the run has a plan, then `kernel.strategy.bound` for native kernel runs, then `ledger.run.started` or the terminal refusal. Any other first group is refused `header_order`. REQ-RUN-201 makes a run a line: a branch is a fork into a new run whose header records the source run and the exclusive source position. The header group mixes three owners' kinds (ledger, compose, kernel), and ADR-103 lets no first-party part append another part's kinds. Only `ledger.run.created` was stated in the kind table, and its body slice left the header links to this ticket.

## Decision

- **`RunHeader`.** A `contracts/run` record with its own source, `heniochos/run-header@1`, because `Ledger.createRun` carries it (ADR-050, ADR-111). It holds the run id (a UUIDv7, or minted), conversation, principal, participant class, correlation keys, the header links, an optional `PlanBinding`, an optional strategy body (`{ schema, payload }`, whose shape is the kernel's), and `start: "started" | { refused }`. `headerGroup(header, run)` builds the group, and `createRun` commits it atomically and returns the run's writer.
- **The order rule.** `headerOrderBreak(kinds, first)` returns the first breaking draft, or -1. On a run stream's first group, the rule is the REQ-RUN-202 sequence exactly. On a later group, any of `ledger.run.created`, `compose.plan.bound`, `kernel.strategy.bound` and `ledger.run.started` breaks it: no mid-run rebinding at C0 (K1 §5.3; K7). The rule is checked in the commit path for every group, so `transact` on a raw run stream is held to it too, not only `createRun`. The run's terminal event is the last of its group (`after_terminal` otherwise) and closes the run.
- **Producers per draft.** The ledger is the producer of `ledger.run.created`, `.started` and `.refused`, because it writes them. `compose.plan.bound` and `kernel.strategy.bound` go under the writer's `compose` and `kernel` producers, or a hand-rolled loop's `_<owner>`. Otherwise they are refused `owner_mismatch`. Each draft is validated against its own producer.
- **Links.** `heniochos/ledger/run-created@1` gains `parent: { run }`, `forkOf: { run, before }` and `continues: { run }`. `before` is the exclusive source position: the fork holds the source's events before it. `createRun` refuses (`ref_unresolved`) a link to a run of this scope that has no events, and a fork position past the source's head plus one. Copying a fork's prefix is recovery and fork policy (R4), not the ledger's. The writer offers no branch, parent pointer or position. A draft cannot name one, because T21 refuses members beyond the envelope's.
- **Kinds stated** through `tooling/registry/kind-fields.json` and `pnpm registry`, with every `maxBodyBytes` derived:
  - `ledger.run.started`. Body `heniochos/ledger/run-started@1`, `{ fence }`: the writer fence the run starts under.
  - The five terminal kinds, `ledger.run.{completed,failed,cancelled,budget_exhausted,refused}`. Body `heniochos/terminal-outcome@1`, the `TerminalOutcome` R2 §3.5 and K1 put on the terminal event. Each kind's content slots are its member's: `result`, `detail` and `reason`. The outcome's `seam` gains `maxLength: 256` so the body is bounded.
  - `compose.plan.bound`. Body `heniochos/compose/plan-bound@1` (T12), content slot `plan`, so a header with a plan commits. T26 emits it.
  - All are `audit` retention: R1 §5.2 family 1, and K7 for `compose.plan.bound`.
- **`kernel.strategy.bound` is left to its owner.** K1's body carries the knob values themselves, which are unbounded, and the kernel writes them (T51). The conformance suite states a fixture entry for it while the table leaves it unstated, and uses the real entry once T51 states it.
- **Schema references.** `HEADER_SCHEMAS` records each header body's schema id with the canonical digest of its committed schema. A test holds each equal to the committed file, so a regenerated schema moves the digest.

## Consequences

- T51's kernel calls `createRun` with its `PlanBinding` and strategy body, and its `compose` and `kernel` producers. T26 emits `compose.plan.bound` through the same group.
- R2's `effectiveEnvelope` and `task` are not on `ledger.run.created` here. The envelope binding is the kernel's (T51, with T13's policy), and the task is captured content, which needs T33's content store. Their owners add them under the same schema id while the package is unreleased (ADR-026's rule).
- The terminal kinds share one body schema. A reader tells the kind from the event's `kind`, and the conformance kit checks that a body's meaning matches it.

## Alternatives considered

- **Checking the order only in `createRun`.** A writer or a raw transaction could open a run with any group.
- **Stating `kernel.strategy.bound` with a digest-only body.** That would redesign K1's body for the kernel, which owns it.
- **A fork as a branch inside the run, with a parent pointer.** REQ-RUN-201 and R2 F15 rule it out.

## Revisit trigger

- T51 states `kernel.strategy.bound`, or the kernel needs mid-run rebinding.
- A terminal kind needs a body other than its `TerminalOutcome` member.
- REQ-RUN-202's order gains a member.
