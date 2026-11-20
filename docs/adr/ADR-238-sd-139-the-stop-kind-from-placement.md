# ADR-238: SD-139, the stop kind from placement

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T69
- **Requirement ids:** REQ-KRN-419, REQ-KRN-420; SD-139; SD-178 and SD-180 (T13's `STOP_KINDS` and `CallOutcome`) consumed
- **Spec:** §9.3; K3 §4.7 (K3:922–950)

## Context

K3 §4.7 says a tool declares `timeout: { defaultMs, maxMs }`, a model-supplied timeout is clamped to the maximum, and the stop is derived from the tool's placement, never declared by the tool, so no tool claims a hard stop it cannot deliver. A cooperative stop not acknowledged within the grace settles the call `unknown` when its class is above `observe`, and the kernel never re-dispatches it. T13 put `STOP_KINDS` (`hard`, `cooperative`) in `contracts/harness` and T68's intake already clamps a model-supplied `timeoutMs` (intake.ts). T68's `dispatch` read the stop from the executor's own `ToolRun`, and `ToolDefinition` had no placement.

## Decision

- **The vocabulary.** `TOOL_PLACEMENTS` in `tools` (src/stop.ts) holds K3 §4.7's rows: `sandboxed-exec`, `component-host`, `mcp-stdio`, `mcp-http`, `in-process`, `isolate` and `provider`. A definition states it as the optional `execution.placement`. Absent, `placementOf` reads an MCP tool as `mcp-stdio` (C0's only MCP transport), a provider tool as `provider`, and anything else as `in-process`, the reading with the weakest stop.
- **The table.** `stopKindOf`: `sandboxed-exec` and `isolate` are `hard`, because the sandbox kills the process group and an isolate is interrupted and its worker terminated. Every other placement is `cooperative`: a component host or an MCP server is cancelled per request, in-process code through its `AbortSignal`, and a provider-executed tool is bounded by the provider, so Heniochos delivers none of them by force.
- **The outcome.** `timeoutOutcome(definition, effectClass, acknowledged)`. A hard stop is `timeout{hard, acknowledged: true}`, because the kill acknowledges it. A cooperative stop not acknowledged above `observe` is `unknown`. Any other is `timeout{cooperative, acknowledged}`. `dispatch` calls it for every timeout, so the executor's `ToolRun.stop` is optional and ignored. Exactly one execute and one settle follow, so nothing is dispatched a second time.
- **The clamp** stays intake's. The built-ins pass the clamped `timeoutMs` to `ExecHandle.exec` with `stop: "hard"`.
- **No `contracts` move.** The placements are `tools`' own data. `STOP_KINDS` and `CallOutcome` are read unchanged.

## Consequences

- The built-ins are `sandboxed-exec`, apart from `submit` (`in-process`). A shell timeout is `hard` at the clamped value, which is INJ-10l's expectation for LV-10.
- T82's MCP client declares `mcp-stdio` (or reads the default), so an unacknowledged MCP cancel above `observe` is `unknown`.
- **The kernel's deadline (for T94 and REC.2).** ADR-225's kernel path reports the stop it applied: `cooperative` when the plane answers within the grace, and `hard` after its kill through `ExecHandle`. It also times a call by the tool's declared default, not the call's clamped timeout. Where the kernel's deadline fires first, its outcome differs from SD-139's for an in-process tool (reported `hard`) and for a sandboxed one that stops in the grace (reported `cooperative`). This ticket does not change the kernel. D-T69-6 hands T94 the binding of the kernel's timeout outcome through `timeoutOutcome` with the call's clamped timeout, or REC.2's ruling between the two readings.
- **REQ-KRN-420 and REQ-RUN-317.** `dispatch` settles `unknown` and never re-runs. The gate's `run` re-executes an idempotent effect whose cooperative stop went unacknowledged (ADR-160). That earlier deviation stands, and its reading is REC.2's.

## Alternatives considered

- **Take the executor's stop**, as T68 did. Rejected: REQ-KRN-419 forbids a tool declaring its stop.
- **Put the placements in `contracts`.** Rejected: only `tools` reads them at C0, and a new `contracts` vocabulary is no help to any consumer yet.
- **Default an undeclared placement to `sandboxed-exec`.** Rejected: that would claim a hard stop the tool may not have.

## Revisit trigger

Reopen when T82 lands the MCP client's cancel and kill, when T94 binds the kernel's tool deadline, when a C1 placement (code mode, a remote MCP server, a hosted participant) lands, or if LV-10 observes a stop kind other than its placement's.
