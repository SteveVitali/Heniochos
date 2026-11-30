# ADR-303: The composed run's decision point and real backend

- **Status:** Accepted
- **Date:** 2026-11-30
- **Ticket:** T94d
- **Requirement ids:** REQ-DX-110, as a part: the composed run's decision point and the composed run on the real backend, as `sdk` assembly code adding no mechanism, with one narrow additive `sandbox` member (worker ruling 3). It binds D-T55-6's three composition bindings, D-T87a-6's real-authority clause, D-T61-4's imported-secret refusal and D-T90a-2's command path.
- **Spec:** §3.2 and §12.6 (REQ-DX-110); S3 §3.5 (the floor's protected paths, REQ-SEC-211); SD-114. Builds on ADR-203, ADR-205 (the decision point), ADR-215 to ADR-217 (the macOS backend), ADR-221, ADR-222 (T64a), ADR-288 (K1's `any`), ADR-289 decision 3, ADR-299 (decisions 8–10), ADR-301 (decisions 3, 5, 6, 8, 9).

## Context

T94c's plan check took two cuts to this ticket (the coordinator's ruling 1 for T94c's worker, `2026-11-30-T94c-worker-ruling-1.txt`): its real-`sandbox-exec` case with D-T61-4's imported-secret refusal (cut 1), and its decision point with D-T55-6's three composition bindings and D-T87a-6's real-authority clause (cut 2). ADR-301 decision 6 bound a listed stand-in decide port in the point's place. Binding the real point showed a latent gap in T94c's materialise hook, settled by the worker's rulings 2 and 3 for T94d. These items land here by the coordinator's rulings 1 and 2 for T94d and ruling 1 for T94c's worker.

## Decision

1. **The decision point is `runDecisions(authority, config)`** (`sdk/src/defaults/run-decide.ts`): `authority`'s `createDecisionPoint` built once over the run's `RunAuthority`, when admission has taken it (a decision before that refuses `not_admitted`), with `grants` the authority's view, `bound` its `authority.grants.bound` record, and `facts` the proposal's facts the kernel handed `DecisionInputs.facts` for that effect (by its argument digest). **Its `config`:** `approvalDeadlineMs` is the resolved envelope's `timeouts.approvalDeadlineMs`; `permitTtlMs` is its `timeouts.stepMs`, since a permit lives at most the step it was decided in.
2. **Its three uses,** replacing ADR-301 decision 6's stand-in decide port (`ComposedRunSeams.decide` is removed):
   - **the run's `env.decide`**, which remembers each decision by its effect's argument digest;
   - **the effect gate's `decide` and `decisionDrafts`:** the gate answers a tool call with the kernel's remembered decision, and decides itself only an effect the kernel did not decide (the validator's test command, the materialisation's copy), as the harness's router did (`coding-run.mjs:445–452`). So each tool call's intent commits with the kernel's one decision, never a second (D-T55-6's 2026-11-19 note; `gate.ts:456`). The validator's command keeps the authorization its own effect was minted (ADR-301 decision 6), now by the real point (D-T87a-6's real-authority clause);
   - **the guard behind the sandbox core's `authorizations`,** through T94c's deferring guard, which answers `absent` until `RunAuthority` is taken.
   - A test holds that a tool call's committed decision binds the arguments and requirements its command's authorization carries; a mutant that makes the gate decide again fails it.
   - D-T55-6's `current` is T94f's, and its `requirements`, the decide-time ask's record and `approved` are T94j's.
3. **Which paths record a decision** (worker ruling 6). `authority.decision.recorded` is committed only through the point's `drafts`, as the gate's `decisionDrafts`, in the gate's `begin` group:
   - a tool call the kernel permitted, at the adapter's `begin` (the kernel's remembered decision);
   - a tool-initiated (nested) call, decided by `env.decide` and recalled by the gate;
   - the validator's test command, and the materialisation's copy, each decided by the gate itself;
   - a deny or ask the gate itself decides at `begin` (a deny settles in that group).

   **Not recorded:** a tool call the kernel's `env.decide` denies (the kernel begins no effect; the model's `denied` outcome names the run's `authority.grants.bound`, the grant set it was decided on); an `ask` with no approval wait bound, which the kernel turns into a deny the same way (T94j binds the waits); and a call refused before any decision (the mode's tool set, K1's `any` rule, an intake rejection, which is `tools.call.rejected`). **For REC.2:** T94c's AC5 "each decision commits one `authority.decision.recorded`" reads as each decision the point commits through its `drafts`.
4. **The real-backend harness** (cut 1; `tooling/test/sdk-composed-macos.test.mjs`, in T89a's pattern over the built packages and `sdk`'s composed-run test support). Each case is a world of its own over the composition's own per-run macOS sandbox (`sandbox(request)`, ADR-299 decision 10) on real `/usr/bin/sandbox-exec`:
   - the run is admitted under the real probe (ADR-301 decision 5), whose `sandbox.probe.recorded` reads every custody target unreachable; the `any` run's permits carry the run's command handle (ADR-301 decision 3), and both the model's `/bin/echo` (D-T90a-2's command path, `verify-retry` around `tool-loop`) and the gate's test command run in the box, each recorded in the fence registry;
   - with the probe stubbed to `none`, the run is refused at admission with no command;
   - **the imported-secret refusal** (D-T61-4): after start-up, an imported name is put back into the host's injected environment; the run's next command reaches the macOS backend through the admission seam and `sandbox(request)`, with ADR-299 decision 9's names in `MacosBackendConfig.importedSecrets`, and is refused `secret_in_environment` naming it (`backend.ts:419–426`), answered to the model as `tool_error`/`sandbox_refused`, with no fence-registry row and no process.
   - **For REC.2:** the real sandbox reads a permit's expiry on the host clock, so these cases record the stand-in decision contexts (T94f's) at the current time.
5. **The materialise hook's write scope** (worker rulings 2 and 3). The hook asked for `fs.write` `include: ["<root>/**"], except: []` (ADR-301 decision 8), which overlaps the floor's protected paths inside every writable root (`authority/src/floor.ts:43–67`), so the real point denied every materialisation. Both halves of the fix:
   - **the scope:** `include: ["<root>/**"]`, with `authority`'s `PROTECTED_PATHS` under the root as `except`; the one object is both the decided requirement and the request's `scope`, so they cannot diverge;
   - **the `sandbox` member:** `MaterializeRequest.scope`, the decided write scope as host path patterns, matched by `sandbox`'s own glob compiler (`credentials.ts`'s `compile`, the general form ruling 3 prefers). After the staged tree is built and before it is recorded or renamed into the root, every staged path, `local` sources' files included, is checked; one the scope does not allow refuses the attempt `forbidden` at `["scope"]`, removes the staging directory and records nothing, and `materializeWorkspace` answers `workspace_partial`, whose fault holds every command. `sandbox` 0.7.0 by the gate.
   - Without the member, the `except` alone would have let the permitted copy write a protected file the manifest holds (a mutant shows it).
   - **For REC.2, T100 and T101:** a workspace manifest that holds a floor-protected file (`AGENTS.md`, `.git/config`, `.claude/**` and the rest) cannot be materialised under the floor, so a leg case's workspace must hold none. Whether materialisation should run as a privileged host step is REC.2's (D-T94d-1).

## Consequences

- Every composed command carries an authorization the run's real point minted, and each tool call's intent commits with the kernel's one decision.
- A composed run can materialise a workspace under real authority, and never writes a floor-protected path doing it.
- A denied call leaves its basis only as its outcome's reference to the grant set; a durable deny record on the kernel path is REC.2's reading.

## Alternatives considered

- **An operator layer lifting `floor/protected-paths` for the test:** rejected; it weakens the floor (worker ruling 2).
- **The `except` without the `sandbox` check:** rejected; the host-side copy is not confined to the decided scope, so it would write protected files the floor denies (worker ruling 3).
- **The protected patterns as the `sandbox` member:** not needed; `sandbox`'s existing glob compiler matches the decided scope's patterns directly.
- **The gate deciding every effect itself:** rejected; a second decision would not be the one the command's authorization carries.

## Revisit trigger

Reopen when T94f binds `current` and the resumed run's decision contexts, when T94j binds the approval flows (asks recorded through the point), when REC.2 rules on the denied-call record or on materialisation as a privileged host step, or when a leg's workspace needs a floor-protected file.
