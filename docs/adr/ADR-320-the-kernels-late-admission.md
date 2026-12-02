# ADR-320: The kernel's late admission

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94k.1
- **Requirement ids:** REQ-DX-110, as a part (its `sdk` half is ADR-321). Bound, not stamped: REQ-KRN-434's run refusal for a required MCP server (T82's), and the static prefix's refusal D-T67-3 names (T94k.2 binds it).
- **Spec:** K1 §3.3 (the admission order) and K1 row 40 (the admission facts). Amends ADR-193 (`KernelDeps` and the admission seam). Follows ADR-288's form (an admission fact ending the run from inside the loop) and ADR-301 decision 5's order (one admission per run, its `RunAuthority` taken after the header).

## Context

At 15ba663 (`kernel` 0.10.0) the kernel judges admission once, before its header commits: the environment and definition checks, the admission seam, then the closure (`kernel.ts:947–1018`). A refusal there is written in the header group (`:1023–1075`). The seam answers four causes (`wiring.ts:140–141`), none `budget_insufficient`, and the kernel has no admission step after the header.

Two refusals have their inputs only after the header:
- **A required MCP server's failure** (REQ-KRN-434). A server starts only under an authorization the run's decision point minted, which needs the run's `RunAuthority`, taken after the header commits (ADR-301 decision 5; ADR-305 decision 9), and its `tools.mcp.*` records go on the run's stream.
- **The static prefix** (D-T67-3, T94k.2's binding). `admitContext` needs a recorded surface and the run-start event, and the context tier holds the instruction set, which T94k compiles in the `createRun` wrap after the header (ADR-319 decision 2).

These items came here by the coordinator's ruling 0 for T94k (`docs/planning/work/_coordinator/2026-11-30-T94k-ruling-0.txt`, SHA256 `50958313bd1815db557035aecb3f35ac7a02166ccad3ff0cc924b0843f34d250`), point 1, which accepted the member and sized it major. Ruling 1 for T94k (`2026-11-30-T94k-ruling-1.txt`, SHA256 `76ce14ab23e3cd558b5e38c2d92abf78fa3ebce31eb6445a497cb38d12beaa8e`), point 4, pinned its call point and fault path. Rulings 3 and 6 for T94k.1 kept it (`2026-12-02-T94k.1-ruling-3.txt`, SHA256 `f080c6d1c551936c25f6975a3b98bc86c312300a1aaa1a732c16ecfec6008872`, point 4; `2026-12-02-T94k.1-ruling-6.txt`, SHA256 `b5c2eef5b5b4dc6290fef0511108ce94a918a77ecc9f4851cd725da0bf2191f4`, point 2). The coordinator's worker ruling 1 for T94k.1 (`2026-12-02-T94k.1-worker-ruling-1.txt`, SHA256 `acb22bde20baf79439ae88b5312b97fc8505806c2db519f54e21f389464b1666`), point 6, accepted the names below.

## Decision

1. **The member.** `KernelAdmission` gains one optional member, `late?(run: RunRef): Promise<LateAdmissionAnswer>` (`wiring.ts`). `LateAdmissionAnswer` is a new exported type: `{ kind: "admitted" }`, or `{ kind: "refused", cause, refusal }`, where `cause` is `unsupported_requirement` or `budget_insufficient` and `refusal` is a `Refusal`.

2. **When it runs.** The kernel awaits it once per fresh run: in `drive`, on the first turn, right after `openTurn` and before the turn's first boundary and model step (`kernel.ts`, `lateDue` and `lateAdmission`). By then the header has committed, `opened` has handed over the writer, and T94k's instruction set is committed, all in the `createRun` wrap (ADR-319 decision 2).
   - **A resumed run never calls it.** `lateDue` is false whenever the loop is given a `Resuming`, since the kernel calls no admission on a resume (`run-admission.ts`, `resumed`). A resumed run's bindings are `buildRun`'s (ADR-321).
   - **The mode's tool set** is fixed at the loop's start (`kept`, `kernel.ts:1149`), before the member runs.

3. **Its answers.**
   - **Admitted:** the turn goes on to its first boundary.
   - **A typed refusal** ends the run through the kernel's existing admission facts, `admission.unsupported_requirement` or `admission.budget_insufficient` (`table.ts:120–126`), by `ending(handle(fact), {}, [], refusal)`, as T90a's `any` rule ends a run inside the loop (ADR-288). The exit is `refused/<cause>` by `kernel` with cause `policy`, carrying the refusal and its path. The open turn closes in the terminal's group (`close`, `kernel.ts:2599`), and no model call is made.
   - **A throw, or an untyped answer,** ends the run `refused/enforcement_unavailable` by `sandbox`, through `sandbox.probe_none`, as the pre-header seam's fault does (`kernel.ts:801–823`). Its refusal is `enforcement_unavailable` at `["admission", "late"]`. It never admits. Four answers count as untyped: an unknown `kind`; a refusal whose cause is not one of the two (a pre-header cause among them); a refusal with no `Refusal`; and a throw.

4. **Without the member a run is exactly as at 15ba663.** `lateDue` is false, so no step runs and no record is written.

5. **The size.** `KernelAdmission` prints whole, so the gate sizes the member `signature-changed` (`semver.mjs:175–181`), 0.x's breaking minor (`:16–18`). The type is `export-added`. So `kernel` is 0.11.0, as ruling 0 for T94k (point 1) and ruling 6 for T94k.1 (point 2) approve. `sdk`, its only ranged dependent, moves its peer range to `^0.11.0`. The lockfile records no peer range for an importer, so it does not change.

## Consequences

- A required MCP server's failure and, at T94k.2, an over-budget static prefix both refuse the run `refused/<cause>`, as REQ-KRN-434 and -509 state, with no model call.
- Every case was red first at c728943 (`packages/kernel/test/late-admission.test.ts`, 8 tests): both refusals; admitted, and a run without the member as before; four untyped answers; and a resumed run that does not call it. A mutant that admits on a refusal fails the first case (the run ledger records the run).
- The `sdk` seam implements the member only when the run configures an MCP server (ADR-321). A run with none is unchanged.

### Points for REC.2 (where K1 is silent)
- **No record shows the member answered.** So a run that stops between `openTurn` and its answer resumes without it (`kernel.ts:2368–2370`). Its servers were never connected, or their placements were revoked before the suspension (ADR-321), so the resume reconnects nothing (T94n's cut 4).
- **The mode's tool set is fixed before the member runs.** So a read-only or plan run keeps no MCP tool: the kernel strips them from its requests (`kernel.ts:1606–1607`) and answers their calls `unknown_tool` (`:1814–1818`). It reads `KernelDeps.registry` only for a call's timeout (`:1802–1805`), so an MCP tool absent from it takes `toolCallMs`.

## Alternatives considered

- **(b) The MCP toolbox and the static prefix judged before the header, inside the admission seam.** Not taken: neither has its inputs there (Context).
- **(c) A refusal through the projection or a host seam at the first request.** Not taken: the kernel ends that `failed/seam_fault` (`seams.ts:5`) or with the projection's own outcome, never `refused/<cause>`, and REQ-KRN-434 and -509 say the run is refused.
- **(d) The work done inside the composition's `createRun` wrap after the header** (ADR-305 decision 9; ADR-319 decision 2). Not taken: a refusal there suspends the run `recording-degraded` (ADR-305 decision 10; D-T94e-1, for REC.2), never `refused/<cause>`.
- **Any other typed form.** Each reprints `KernelDeps`, `KernelAdmission` or `AdmissionAnswer` too, so none is lighter (review 1 for T94k, finding 4).

## Revisit trigger

- REC.2 rules that the late admission's answer is recorded, or that a resumed run is admitted again.
- A third cause, or an input known only after the first model step, needs refusing the run.
- A read-only or plan run needs MCP tools.
