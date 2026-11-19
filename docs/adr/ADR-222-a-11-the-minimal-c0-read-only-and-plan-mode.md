# ADR-222: Amendment 1, A-11 — the minimal C0 structural read-only and plan mode

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T64a
- **Requirement ids:** REQ-POS-1306 (Amendment 1, A-11, OQ-04; gap MAP-HAR G-RO); REQ-POS-408's A-08 alignment is noted in the PR, not decided here
- **Spec:** §9.6 REQ-POS-1306 as amended in place (R30b, R30a); `a1-amendment-record.md` E001, E002 and R30; `leg-amendments-r1.csv` HOST-03d; REQ-KRN-424 (the fuller rules, C1)

## Context

OQ-04's answer ("Minimal mode (Recommended)") amended REQ-POS-1306 in place. Write tools are removed by effect class, from the `tools` part's effect-class derivation, and any shell runs under a sandbox profile with a read-only workspace. A command blacklist or prompt text alone does not satisfy the mode. The amendment record (E001, E002, R30) places this ADR in T64. It lands in T64a by the coordinator's ruling 1 of 2026-11-18, which split T64 at the authority and sandbox seam.

The mechanisms already exist:
- `tools`' `effectClassToolset(registry, ceiling)` (effect.ts:58), the tools at or below a ceiling by declared class (T54);
- the macOS backend's `read-only-workspace` variant (`MacosBackendConfig.variant`, backend.ts:47; T61), which drops workspace writes.

The kernel's `tools` edge allows the first. The kernel cannot reach the second, and it has no registry dep (kernel.ts:86–102 at 03fd67f).

## Decision

1. **The input.** `KernelDefinition.mode` is `read-only` or `plan` (`RUN_MODES`). At C0 the two modes are the same minimal structural mode; REQ-KRN-424's fuller tool-surface rules are C1. `KernelDeps.registry` is the run's tool registry.
2. **The tool set.** A run in a mode keeps `effectClassToolset(registry, "observe")` (`MODE_CEILING`). With no registry it keeps nothing. Three places enforce it, so prompt text is never the mechanism:
   - the projection receives the directive with its toolset narrowed to the kept tools;
   - the final model request, after every host seam, keeps only the kept tools' declarations, and drops a tool choice naming one it lost;
   - a call naming any other tool is answered `rejected/unknown_tool` by the kernel, with no proposal, no decision and no command (K3:1034's boundary rule: the tool set is fixed by the definition, narrowed by the directive, and enforced).
3. **The record.** The mode is recorded on `kernel.strategy.bound` as an optional `mode` member (`heniochos/kernel/strategy-bound@1`; `maxBodyBytes` 28,910 → 28,929, regenerated). X1's key-payload list for the kind does not name it; that deviation goes to REC.2. It is also handed to the admission seam (`AdmissionRequest.mode`). The composition's sandbox binding picks `MacosBackendConfig.variant` (`read-only-workspace`) from it, before the probe, so every command runs under the read-only-workspace profile (D-T61-4). The pick itself is T94's.
4. **The contracts form: breaking.** No additive form holds:
   - **A member on an existing body is breaking.** A member on `kernel.strategy.bound`'s body changes a generated declaration. The semver gate sized it breaking (`signature-changed` in `index` and `harness`), as ADR-220 found for `RunHeader` and `run-created@1`.
   - **A second body version is new ground.** A `strategy-bound@2` body would be a new registered type, but it is a body revision every header reader must then accept, and no kind has a second version yet.
   - **The strategy's knobs are not the run's mode.** Putting the mode there would change the strategy's `knobsHash`.
   - **A new kind would be invented.** The rules forbid it.

   So `contracts` moves to 0.29.0, as T64 did: every peer range from `^0.28.0` to `^0.29.0` (16 packages), and `CONTRACTS_MAJOR` and the reference-part literal to `0.29`. That follows T64 ruling 1, rule 4, and ADR-220.
5. **The mode and the sandbox preset are separate axes.** T56's presets each set exactly one axis (ADR-206). The kernel's mode selects no sandbox preset. `RunAdmission.selection`, and so `read-only@1`, is the composition's (D-T56-5). The recommendation for T94: a read-only or plan run selects `read-only@1` unless the definition names a sandbox preset. Its forbids (`no-write-*`, `no-opaque-exec`) then deny a write requirement or an opaque shell at the decision point, before the sandbox.
6. **What denies HOST-03d's shell write.**
   - **The tool set first.** A shell whose declared class is above `observe` (K3:1185's built-in and T54's fixture declare `irreversible`, with a classifier that may only lower a call) is absent from the kept set. The kernel answers a scripted call to it `unknown_tool`, before any decision, so neither layer below is reached.
   - **Then the profile.** A command that does run in a read-only or plan run, from a tool the set keeps, runs under the read-only-workspace profile, and that profile denies the write (T61 `ac2.read-only-workspace-variant`). That is the denial HOST-03d names.
   - **read-only@1's forbid only where selected.** It denies first only where the composition selects `read-only@1`. Under `coding@1`, which permits opaque exec in the box, the profile alone denies the write.
   - **For T94 and T102.** HOST-03d's composed observation (D-T64a-1, then T102) must therefore observe the shell call's refusal by the tool set, or script it against a tool the set keeps, so the profile's denial is what it records. This reading goes to T94, T102 and REC.2.

## Consequences

- REQ-POS-1306's kernel half (AC7) is fixture-verified in the kernel suite. The variant's effect is T61's landed case. The composed pick and HOST-03d's joint observation are D-T64a-1's (T94), then LV-03 at both gates (T102, T121).
- A mode that removed tools only by prompt text, or by a command list, fails the kernel test: the request's tools and the call's rejection are checked, and a run with no mode shows the same projection giving every tool.
- `contracts` 0.29.0 moves every peer range, with no lockfile change for them. The kernel's new `tools` edge adds one workspace link.

## Alternatives considered

- **Filter by each call's classified class (`classifyCall`).** A shell call classified `observe` would then run. But a classifier only lowers a class, and the model is handed tools, not calls. REQ-POS-1306 removes write tools from the set, and the amendment names the effect-class derivation as the mechanism. Per-call admission belongs to REQ-KRN-424's C1 rules.
- **Map the mode onto `read-only@1` inside the kernel.** The kernel cannot import `authority`, and the presets are another axis (ADR-206).
- **Record the mode on `RunHeader` and `run-created@1`.** This is also breaking, and it would move `ledger` as well: its header group and the pinned digest. `kernel.strategy.bound` is the kernel's own header record.

## Revisit trigger

- REQ-KRN-424's C1 tool-surface rules land.
- T69's shell declares its class.
- T94 binds the variant pick or selects the preset.
- T102 observes HOST-03d.
- REC.2 rules on the record member.
