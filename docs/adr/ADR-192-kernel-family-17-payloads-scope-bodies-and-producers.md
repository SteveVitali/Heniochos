# ADR-192: The kernel's family-17 payloads, the scope bodies, directives in payloads and the producers

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T51
- **Requirement ids:** REQ-KRN-130, REQ-KRN-133, REQ-POS-109, REQ-DX-147, REQ-KRN-104 (SD-127); D-T23-5
- **Spec:** §9.6; K1 §7.1; R2 §3.5; ADR-103, ADR-105, ADR-112

## Context

SD-127 is this ticket's: the `kernel.*` family-17 payloads, the rule that a directive rides in the payload of the event that executes it, and lifecycle through the ledger's producers. Every kernel kind and the scope kinds the loop appends (`ledger.turn.*`, `ledger.step.*`) had `unknown` kind-table fields, and a real store refuses an unstated kind (`kind_unloaded`). D-T23-5 asked T51 for `kernel.strategy.bound`'s bounded body and fields: K1's body carries the knob values themselves, which are unbounded, and a cap is never typed in by hand (ADR-105). ADR-103 lets no first-party part append another part's kinds under its own producer.

## Decision

- **Nine bounded bodies** in `packages/contracts/src/sources/loop.ts` (`contracts` 0.26.2, additive), registered after every other source, each stated through `tooling/registry/kind-fields.json` so `pnpm registry` derives its cap:
  - `kernel.strategy.bound` (`heniochos/kernel/strategy-bound@1`, eval, 28,910 bytes): `id`, `version`, `family`, `knobsHash` and `knobs`, at most 32 knob values, each a JSON scalar (a string at most 128 characters). The kernel refuses `definition_invalid` a binding whose knobs are not bounded scalars, or that is not the bound strategy's id and version, and then records no strategy body.
  - `kernel.seam.faulted` (`seam` slot key, `fault` threw or malformed, `errorClass`), `kernel.retry.scheduled` (`call`, `attempt`, `delayMs`, `errorClass`), `kernel.retry.abandoned` and `kernel.interrupt.applied` (`target`, `stop`), all audit. T51 emits the first three; T65 emits the interrupt.
  - `ledger.turn.opened` (`turn`, `trigger`: task, input or continue), `ledger.turn.closed` (`turn`, the `TurnOutcome`, and the closing directive's kind and reason), `ledger.step.opened` (`turn`, `step`, the `model_step` directive) and `ledger.step.closed` (`turn`, `step`, `stop`, `proposed`, `truncated`), all eval. `ledger.step.opened` is 26,767 bytes, with a fresh view's `prompt` as its content slot.
  - Exports: the five `kernel.*` bodies and `StepOpenedBody` from `./harness`, with admission records. The other three scope bodies are not exported: every `./run` record id is flat, and the kernel does not need their types.
- **Directives in payloads.** A `model_step` rides in `ledger.step.opened`; `yield_turn`, `await_input`, `finish` and `give_up` ride in `ledger.turn.closed`; `dispatch` and `invoke` go to the bound tool dispatch, whose effect intents carry them (K1 §7.1, `effects.effect.intended`). There is no `kernel.directive.issued` kind (the registry rejects it). At C0 the step body bounds the tool set to 64 names of at most 64 characters, and it does not carry a declared final output: `output` is a content field, never metadata (ADR-104). So a `model_step` declaring `output` is refused `strategy_invalid_directive` until REQ-KRN-120's final-output path lands.
- **Producers.** The kernel's run writer is opened with `KERNEL_PRODUCERS`: `ledger`, `compose`, `kernel`, `model` and `budget`. Each draft is appended under its kind's registry owner: the ledger's lifecycle and scope kinds, compose's plan binding, the kernel's family 17, the model's call records (built by the model plane, never by the kernel), and budget's `budget.usage.consumed`, which the guard appends. T64 adds `authority` when admission binds the grants.
- **One envelope.** Every record is an `EventDraft` on the run's one stream through the one `RunWriter`, carrying its run-local `turn` and `step` ordinals in `scope` (REQ-POS-109). The guard's records ride the same stream.
- **Judge spend.** A `judge` step runs on its own guard, which the composition binds over the judge's account and its own stream. budget's guard folds every `budget.usage.consumed` on its run's stream, so a judge guard on the subject's stream would count against the subject's ceilings. A judge step without a judge guard is not admissible. A retry attempt is tagged purpose `retry`.

## Consequences

- D-T23-5's `kernel.strategy.bound` piece is closed: the ledger's conformance header case now uses the real entry. Its `effectiveEnvelope` piece goes to T64, which owns SD-128 (coordinator ruling, 2026-11-16).
- Two ledger tests named `ledger.turn.opened` as their example of an unloaded kind. They were converted to invariants over every still-unstated ledger kind, in their own commit (BM-TEST-01).
- A knob value that is not a scalar, a knob named after a content field, or more than 32 knobs is refused at C0. T88's strategies declare scalar knobs.

## Alternatives considered

- **Knob values by content reference.** It would need a content port the kernel does not have at C0, and K1 records the values themselves.
- **Exporting every scope body from `./run`.** The flat-id rule for `./run` records refuses `heniochos/ledger/…` ids. Moving them to `./harness` would make `TurnOutcome` reachable from a second subpath, which sizes as breaking.
- **A judge guard on the subject's stream.** Its spend would count against the subject's ceilings.

## Revisit trigger

- REQ-KRN-120's declared final output, or a strategy whose knobs are not scalars.
- R2 chooses a `kernel.directive.issued` kind after all.
- budget's guard folds by account, so a judge guard can share the run's stream.
