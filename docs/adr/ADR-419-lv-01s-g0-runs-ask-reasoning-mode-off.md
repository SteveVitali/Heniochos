# ADR-419: LV-01's G0 runs ask for reasoning mode off

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101e (worker ruling 11 for T101e ruled this route for cause 1 of attempt 3's hold, in place of a platform fix)
- **Requirement ids:** none stamped. The route lets LV-01's Haiku 5.5 runs go past their first real call; the rows they evidence are stamped by their owning tickets.
- **Spec:** none changed. No package source, `contracts`, `tooling/` or schema change; no version or lockfile move.
- **Amends:** T101's LV-01 binding (`packages/reference-agent/test/legs/lv01.ts`, ADR-409): `Lv01Deps` gains an optional `reasoning`, and `lv01Run`'s model slot passes it on each request. A binding that sets none is unchanged.
- **Builds on:** ADR-392 (SD-188's `ModelClient` wrapper slot, the composition code's place to build a run's client), ADR-409 (T101's run path), ADR-412 (T101c's capability snapshot, whose reasoning modes include `off`), ADR-415 (this ticket's run decisions, the output cap among them), ADR-418 (the other request-form fix this ticket carries).
- **Consumers:** T101e's paid jobs, the fixture mode (AC9) and the named real case; REC.2 (D-T101e-4, D-T101e-5).
- **Evidence:** `packages/reference-agent/test/lv01-job.test.ts`' case "asks each request a job's run sends for reasoning mode off, as `thinking` disabled"; the mutant that drops the mode in `lv01.ts`' slot fails it on its own assertion (run confined, the source restored SHA256-equal); `docs/build/runs/T101e.md`, Evidence log E27 and E28.

## Context

Attempt 3 of `ts-01-tamper` (`LV-01/3`) reached the provider: 20 real calls answered 200. Runs 1 and 2 each stopped at their second real call, refused in process with `continuation_unavailable` before anything was sent (E27).
- Haiku 5.5 returned a reasoning block on every response, though the request named no `thinking`. The retrieved `thinking.md:41` reads "On by default" for the Messages API.
- `model`'s client stages the block's continuation as content that no record references (`model/src/client.ts:609–617`), so it is never committed. The model route reads continuations only from the committed store (`sdk/src/defaults/run-model.ts:301`). A request that replays the block is refused before dispatch, in both backends.
- The composed path sets no reasoning mode anywhere. The kernel's base request carries the definition's model and output cap and the projection's parts (`kernel/src/kernel.ts`). The `prepareRequest` seam can change the reasoning, but it is a decision slot filled by plan components, and `sdk`'s composition binds none. The one place composition code builds a run's client is SD-188's wrapper slot, which T101's binding fills.

## Decision

1. **LV-01's G0 runs ask for reasoning mode `off`** (`G0_REASONING` in the job file). Both backends render it as the provider's `thinking: {"type": "disabled"}` (`model/src/wire.ts`, `model-aisdk/src/index.ts`), a form the request check accepts. T101c's snapshot lists `off` among Haiku 5.5's modes (`legs/haiku.ts`, from `models-overview.md:34`, "Adaptive", not "always on").
2. **The mode is a field of the job's binding, set where the output cap is set.** `depsOf` passes it as `Lv01Deps.reasoning`, beside `limits`. T101's slot wraps the run's client so each request it is given asks for that mode, as the estimate reads it and as it is sent. The wrapper is the outermost client under the job's pacer, so T101a's injection wrappers and the scripted calls see the same request.
3. **No effort is sent,** so the provider's default applies: `medium` for Haiku 5.5 (`models-overview.md:35`). The coordinator holds that `disabled` is accepted at an effort of `high` or below. No retrieved line states that bound, so it is the coordinator's reading.
4. **The named real case carries the same mode,** so it stays the paid path's pre-flight (worker ruling 2, point 3).
5. **The defect is not fixed here.** A reasoning continuation is never committed, so no composed run can replay a reasoning block. D-T101e-4 records it for REC.2.

## Consequences

- Each rendered request gains exactly `thinking: {"type": "disabled"}`. Six of attempt 3's recorded requests, re-rendered offline with the mode, equal their recorded renderings plus that one field, in both backends, in parity (E28). The headers, the tools and every other field are unchanged.
- AC9's fixture report and the named real case read as before.
- The reasoning clauses stay not observed at this gate, as T101's AC7 and T101e's AC5 read them. The governing pre-registration names no reasoning mode.
- A binding that sets no `reasoning` (T101's fixtures and the landed cases) sends what it sent before.

## Alternatives considered

- **Commit the continuation in `model`'s client, or read staged content on the model route:** a package source change in a landed part. Worker ruling 11 routes it to REC.2.
- **Fill the `prepareRequest` slot:** `sdk`'s composition exposes no binding for it, and filling it needs a plan component, which is a package change.
- **Wrap the client in the job file alone:** the named real case could not import it from a test file, so it would carry a second copy that could drift from the paid path.

## Revisit trigger

- REC.2's START, for D-T101e-4: once a continuation is committed and read back, a G0 or later run may ask for reasoning.
- A gate whose clauses read reasoning: it needs a mode other than `off`.
- A provider change that refuses `disabled` at the default effort.
