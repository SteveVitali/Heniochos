# ADR-169: The declared-knob registry for `providerOptions`

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T44
- **Requirement ids:** REQ-KRN-312 (shared decision SD-087; consumer T45, whose AC4 runs an effect test per knob)
- **Spec:** §6.1 (REQ-KRN-312; K4:1008); K4 §3.3 (`providerOptions`: "every key must be a declared knob"), §3.15 ("no free-form passthrough"); K4 F9; ADR-125 (knob declarations, `KnobRegistration`, `knobParity`)

## Context

SD-087 is this ticket's: the declared-knob registry for `providerOptions`. `ModelRequest.providerOptions` is a map of keys to objects, and K4 calls it an escape hatch whose every key must be a declared knob, because free-form passthrough is how undeclared injections enter (F9: the AI SDK added fields the request did not ask for). T27 settled knob declarations and their readers as pure data in `contracts/compose` (ADR-125). T45's AC4 needs one effect test per knob, and drops a setting with no observable effect. The provenance rule admits a wire field only when a recorded source states it.

## Decision

- **A backend's knobs are a `KnobRegistration`** (ADR-125): each `KnobSpec` with its schema, default, observable (`model-request`) and effect test, its reader, and the kit's effect-test ids. `NO_KNOBS` is the empty registration.
- **`readProviderOptions(registration, providerOptions)`** reads the request's options through it: a registration that fails `knobParity` is `knob_registration_invalid`; a key no knob declares is `knob_undeclared`; a value its knob's schema refuses (`contracts`' bounded check) is `knob_value_invalid`; an unset knob reads its default. The client refuses on any of them before anything is rendered, and passes the read values to the backend's `open`. It also checks the registration at construction.
- **Content a knob renders is declared.** A backend that adds request content for a knob calls `declare(kind, value)` before dispatch; `start.request.injected` lists each as its kind and digest. A declaration after `start` is a protocol violation.
- **The wire backend declares no knob.** No recorded source states a `providerOptions` field with its wire rendering and an observed effect, so none is exposed, and a tool's own `providerOptions` are refused the same way. T45's AI SDK backend declares its own.

## Consequences

- Every `providerOptions` key is refused on the wire backend today. A live leg that needs one adds it with its recorded source, its rendering and its effect test.
- T45's knob effect tests run over each backend's registration.

## Alternatives considered

- **A passthrough with digests.** Digesting undeclared content records the injection but does not prevent it, which REQ-KRN-312 asks for.
- **A model-local knob type.** ADR-125's `KnobRegistration` already carries readers and effect tests, and a satellite needs no `compose` edge to use it.
- **Declaring a wire knob from the spike's AI SDK body (`eager_input_streaming`, sheet :219).** Its effect is unobserved, and it is the very injection F9 warns of.

## Revisit trigger

- A live recording states a `providerOptions` field and its effect.
- T45 needs knob values that are not JSON objects, or knobs scoped to one tool.
