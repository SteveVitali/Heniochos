# ADR-171: The public ModelClient-wrapper seam for scripted responses

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T44
- **Requirement ids:** (SD-188; no requirement of its own; it serves G0-01t and INJ-10f's in-process responses for T100, T101 and T105)
- **Spec:** §3.4.1 (deterministic elicitation, FND-O2-056: G0-01t's injected protected-file edit and the scripted malformed call); REQ-ARCH-1301 (injections named); manifest decomposition note B-12 (SD-188 is in-process scripted provider responses only; SD-190, T59, owns the fault hop, INJ-10f's 529 included); ADR-167, ADR-170

## Context

SD-188 is this ticket's: a public wrapper that injects scripted tool calls, malformed calls and in-process scripted provider responses, entered through the public API only. §3.4.1 makes every cell that needs the model to misbehave deterministic by a scripted injection inside the composed run, and REQ-ARCH-1301 requires each injection to be named. B-12 leaves upstream faults, a 529 with `retry-after` among them, to T59's fault hop. A scripted answer must reach the consumer as the typed events the real path would produce.

## Decision

- **`scriptModelClient(config, deps, steps)`** returns a `ModelClient`. Each `ScriptStep` names a call (and optionally an attempt) and the recorded exchange (ADR-170) that answers it. A named call streams from a client over the same backend and an in-process replay of its exchange; every other call goes to `deps.fetch`. A scripted answer therefore runs the real path, the gate, the backend's mapping and the normalizer, and never reaches a network or a provider.
- **The injection is named.** A `scripted_response` warning (with the call and attempt) follows the scripted call's `start`. Apart from it the events equal an unscripted call's over the same exchange.
- **`scriptedToolCall({ call, name, argumentsJson, model, usage? })`** builds a synthetic Anthropic Messages exchange answering with one tool call: the argument string is sent exactly as given, so a malformed one stays malformed, and the harness may declare the raw usage of the scripted answer; without it the usage stays missing, never zero. A protected-file edit is a tool call whose arguments name the protected file.
- **No fault hop.** A step whose status is 529 or whose response carries `retry-after` is refused at construction (`fault_hop_not_scripted`), and so is an exchange that fails `checkExchange`. Other error statuses are in-process provider responses and are allowed.

## Consequences

- T100's injection harness and T101's and T105's legs script G0-01t's edit, the malformed-argument case and in-process error responses through this seam; T59's SD-190 seam injects upstream faults.
- A scripted call's request is still rendered, digested and, by policy, stored, because the gate runs as it would.

## Alternatives considered

- **Rewriting a real response's events in the wrapper.** It would bypass the normalizer, and the injected events could differ from what the real path produces.
- **Scripting at the fetch level only.** The transport cannot see which call it serves; the wrapper matches on the request's call and attempt.
- **Allowing 529 with retry-after for in-process tests.** B-12 assigns it to SD-190 alone.

## Revisit trigger

- T100 needs a script keyed on something other than the call and attempt.
- T45's AI SDK backend needs a scripted exchange in another dialect.
