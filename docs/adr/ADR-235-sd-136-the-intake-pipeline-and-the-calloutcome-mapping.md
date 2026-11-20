# ADR-235: SD-136, the intake pipeline and its `CallOutcome` mapping

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T68
- **Requirement ids:** REQ-KRN-404, REQ-KRN-410 to REQ-KRN-415, REQ-POS-104, REQ-POS-210, REQ-POS-304, REQ-POS-507 (pipeline clauses), REQ-POS-602, REQ-SCOPE-306; SD-136; SD-178 (ADR-073) and SD-135 (ADR-201) consumed
- **Spec:** §9.3 and §9.6; K3 §4.3–§4.5, §4.7–§4.8, §4.10, §4.12

## Context

T13 typed the closed `CallOutcome`, its rejection codes and the guard mapping (ADR-073). T54 built the registry, the effect classes, the requirement derivation and the surface (ADR-201). K3 §4 sketches the pipeline between them as a `ToolRuntime` with `intake`, `plan` and `dispatch`.

Four forces shaped this decision:
- `tools` imports `contracts` only, so it cannot import the kernel, `authority` or `effects`.
- The kernel already decides each call through `RunEnv.decide`. Its `ToolPlane` seam (ADR-221) is what the composition binds to `tools` (T94).
- `effects.effect.intended` has no `repairs` member. Adding one would be a breaking `contracts` move, and an additive form exists.
- T54's `ToolDefinition` declares `validation.repairs` but gives it no reading, and it has no alias, timeout-behaviour or concurrency member.

## Decision

- **The stages** (`intake`, packages/tools/src/intake.ts). Each call goes through these in order:
  0. A `max_tokens` step rejects every call `truncated_arguments`.
  1. The surface name map resolves the name. A miss is retried under N1 (case-folding), N2 (the MCP prefix a model dropped) and N3 (a declared alias), but only when exactly one tool matches. Otherwise the call is `unknown_tool`, with up to five nearest surface names by edit distance.
  2. The parse takes the model part's parsed object. Malformed text goes through S4, S1 and S2, each kept only if it changed the text, then S3.
  3. Validation runs T2's one engine over the canonical schema. A call that validates keeps the parsed object itself.
  4. After a failure only, R1–R7 run, then the opt-in model repair.
  5. The strict re-validation runs against the same schema.
  6. Derivation then gives the class, the requirements, the concurrency classification, the timeout (clamped to the tool's maximum) and the approval preview.

  A requirement refusal after stage 5 rejects the call `invalid_arguments`, with the refusal code as its expected kind: the call cannot state its authority, so it fails closed.
- **The rules** (`REPAIR_RULES`). There are 15 named, versioned rules in `heniochos/repair-rules@1`, recorded as `<name>@<version>`. `DEFAULT_REPAIRS` is every rule but `model-repair@1`.
  - A call runs a rule only when the run's `rules` (default `DEFAULT_REPAIRS`) and its tool's `validation.repairs` both list it. This is the reading T54 left open. A definition listing none, as every T54 fixture does, gets no syntactic or schema repair. Name rules need only the run's list.
  - A schema rule applies only at a location whose value is invalid there and whose subschema names exactly one type with no composition keyword.
  - R6 applies only with exactly one case-insensitive enum match.
  - R5 drops nothing when any extra member is within edit distance 2 of a declared one.
  - The ambiguous case keeps its value, so the strict stage rejects it.
- **The record of a call.** `PreparedValid` carries the applied rules, the model id, the profile, the parent call id and the depth. `countRepairs` counts per profile, falling back to the model id. The preview lists the rules. The durable record for a valid call rides on the stored preview the proposal references; the intent body is unchanged (REC.2).
- **Rejections.** A `PreparedRejected` carries the typed code, at most five `ArgError`s and the text answered on its call id, from one template per code. An error is a pointer with the expected kind (the subschema's types, `present`, `absent` or the failed keyword) and the received JSON kind. `rejectedDraft` builds `tools.call.rejected` (T54's stated kind: eval, C0, slot `call`, 59,792 B).
- **The dispatch path** (`dispatch`, `dispatchAll`; packages/tools/src/dispatch.ts).
  - A rejection goes to the `reject` recorder only.
  - For a valid call, the effect's identity and content come from the `refs` seam, and its requirements, class and origin from intake. So no tool metadata and no binder can widen them.
  - The call is decided per call, at execution. An `ask` goes to the `approve` seam for that call only, and its typed outcome (`ESCALATION_OUTCOMES`) is recorded on the `CallRecord`. A deny whose reason is `route_unavailable` or `enforcement_unavailable` reads `unavailable`.
  - Only a permit reaches `effects.begin` and the executor. Every decided call settles once.
  - The executor's run maps into the closed set. A throw is `execution_failed`, and an unregistered class reads as `execution_failed`. A structured result outside `output.schema` is `output_invalid`. A timeout is `timeout`, except that an unacknowledged cooperative stop above `observe` is `unknown` (K3 §4.7 rule 3). A `fail_run` tool's timeout marks the record `failRun`.
- **Definition members added** (optional; `tools` 0.2.0): `validation.aliases`, `execution.onTimeout` (`error_as_result`, the default, or `fail_run`), `execution.concurrency` (ADR-237) and `output.schema`.
- **Nesting.** `intakeNested` runs a tool-initiated call through the same stages with origin `nested`, its parent's call id and one more level. Past `NESTING_LIMIT` (5, the default sub-agent depth P3 records at P3:421 and :682, taken as the tool-nesting default) it is refused `bounds_exceeded`, which the parent tool receives.
- **SR-11.** REQ-POS-602's error-class names (validation, timeout, refused, crashed) are superseded by REQ-KRN-415's closed set. They read as `rejected`/`invalid_arguments`, `timeout`, `denied` and `tool_error`/`execution_failed`.

## Consequences

- REQ-POS-507's pipeline clauses are verified here. Its edit and spill clauses are T69's built-ins.
- T94 binds `ToolPlane.propose` over `intake`, its `execute` over the executor mapping, and records each valid call's repairs and parent durably. T117 and T82 carry the nested path on LV-07.
- The run's `rules` list is an intake input, not a declared tools knob. REQ-KRN-409's knob for it is T54's row and goes to REC.2.
- Model repair is opt-in at C0 through an injected seam, which K3 §4.15 places at C1.

## Alternatives considered

- **Repair before validation.** Rejected: it can change a valid call's meaning (K3 F4).
- **A `repairs` member on `effects.effect.intended`.** Rejected: a breaking `contracts` move where an additive form holds.
- **`validation.repairs` as the rules a tool disables.** Rejected: the member names the rules a call may run, and an opt-in list keeps every T54 fixture unrepaired.
- **The escalation outcome as a new event kind.** Rejected: X1r1 registers none for `tools`. The decision and settle records carry it.

## Revisit trigger

Reopen this if any of these happens: K4 records a provider's strict subset; REQ-KRN-409's repair-rule knob is declared; a contracts move adds `repairs` to the intent; or code mode (K3-F) adds a nesting origin.
