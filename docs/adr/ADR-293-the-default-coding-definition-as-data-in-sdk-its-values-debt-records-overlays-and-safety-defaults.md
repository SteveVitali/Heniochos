# ADR-293: The default coding definition as data in sdk, its values, debt records, overlays and safety defaults

- **Status:** Accepted
- **Date:** 2026-11-28
- **Ticket:** T93
- **Requirement ids:** REQ-DX-305 (its values, versioned plan digests, debt records and calibration obligations; its docs clause is T93a's part), REQ-DX-307 (the C0 zero-spawn slice), REQ-POS-508, at fixture layer; their legs are D-T93-1 and D-T93-2. REQ-DX-303 moved whole to T93a (coordinator ruling 1 for T93)
- **Spec:** §12.1 (the reference agent and `sdk`: "The product defaults live here and in `sdk`"); §4.2 (product defaults live in compositions; declarative definitions are versioned data). Anchors re-confirmed at build time: U2:150–182 (§3.2's binding, profile table and debt records), U2:725, :727, :729, P5:711, K7 §5.8 (the reference agent and ablations A1 to A3, illustrative).

## Context

SD-165 owns the default coding definition and its `RunSettings`, and gap MAP-MS G6 asks which package exports it. The contract's five deliverables were cut at the consumer seam by the coordinator's ruling 1 for T93 (`docs/planning/work/_coordinator/2026-11-28-T93-ruling-1.txt`, SHA256 53fa741423cc01a5ed9545e73151b2960fefaa9bc9f7bf44b6b234caa4b73944): T93 keeps the package, the definition as data with its debt records and the overlays A1 and A3 (deliverable 1), zero spawns (3) and the sandbox, command policy and no-reviewer facts (4). The verification binding (2) and the docs section (5) moved to the T93a insert (D-T93-3).

No part exports a `ComponentDeclaration`, so a composition declares its components over the parts' exported kinds and knob registrations. The kernel's census (T90) and T76's `state-carrier.test.mjs` already declare components this way.

## Decision

1. **Where it lives (gap MAP-MS G6).** The definition is data in `packages/sdk` (package-graph.csv row 52: part `sdk`, Surfaces, `core`, `composition`, C0), under `src/defaults/`, which T8's graph gate reserves for default compositions. `src/index.ts` only re-exports. T94 adds the `sdk` re-exports of the parts, the composition, its census and its S0; `reference-agent` (row 47, whose one edge is `sdk`) re-exports the definition from `sdk` (T95). `sdk` is 0.1.0, `private`, on T21's template, and importing it does nothing (it deep-copies every value it takes from a part before freezing it).
2. **Its edges.** Every one is in row 52 and needed by the data. Peers, at the current minor:
   - `contracts` for the types, `SLOT_KEYS`, the capability vocabulary and `digest`;
   - `budget` for `default@1`;
   - `compose` for the `CodePlan` and `PlanOverlay` types;
   - `context` for the assembler's knobs, `SUMMARIZE_OLDEST` and the three compaction registrations;
   - `strategies` for `verifyRetry` and `toolLoop`, with their ids, versions and knobs;
   - `verify` for `TEST_COMMAND_KIND`, `TEST_COMMAND_PLACEMENT` and `VERDICT_KINDS`;
   - `tools` for `CODING_KNOBS`;
   - `instructions` for `INSTRUCTION_KINDS`;
   - `authority` for `C0_DEFAULT_PRESET` and `GRANT_PRESETS`;
   - `sandbox` for `MACOS_BACKEND_ID`, from `./macos`;
   - `effects` for `DEFAULT_PLAN_POLICY`;
   - `model-aisdk` for the bound backend's identity (`createAiSdkBackend().identity`, T45).

   `testkit` is a dev edge at `workspace:*`, for the guard test's fake ledger. Every peer is also a dev edge at `workspace:*`. `sandbox-local` (T108) and the `@C1` entries are not used. The lockfile gained only the `packages/sdk` importer (179 `packages` keys before and after).
3. **The definition.** `referenceCodingDefinition({ model })` (U2 §3.1's pseudo-signature) returns, frozen: `reference-coding@0.1.0`, `CODING_SETTINGS`, `CODING_MODE`, the strategy binding (`verify-retry` 0.1.0), `verify.stopOn: ["tests-pass"]`, the plan and the debt records.
   - **The plan's components (U2:152).** `control` (`verifyRetry`, its knobs); `assemble` (`@heniochos/context#assemble`, `CONTEXT_KNOBS`); `compact` (`SUMMARIZE_OLDEST`); `coding-tools` (`@heniochos/tools#codingTools`); `output` (`@heniochos/tools#present`); `instructions` (`@heniochos/instructions#compileInstructions`); and `tests-pass` (`TEST_COMMAND_KIND` at `sandboxed-exec`).
   - **The slots it leaves to their owners.** The kernel's three decision slots keep their owners' defaults. `tools/args@1` is unfilled: at C0, U2's repair→strict chain is the tools intake's own order (REQ-KRN-410), not slot fillers.
   - **The plan's bound records.** The model through `model-aisdk`'s identity; the authority mode's digest over its preset digests and the capability vocabulary; the sandbox settings' digest; the effect plan policy's digest; no secrets; and the envelope as the settings' profile, which compiling resolves through the injected `resolveExecutionEnvelope`.
4. **The values (readings 2 and 4 of the ruling).** Every value is imported from the part that defines it and held equal by a test. The only two typed values are U2's provisional `stateBlockBudgetTokens` 4096 and `minSavingsTokens` 1024 (U2:169), which differ from `context`'s defaults of 2,000 and 1; a test holds them to U2:169's text. The compaction component declares `summarize-oldest`'s, the compaction runner's and the state block's knobs (T76's composition reading). So every compaction value is in the plan and its digest, and `production: true` refuses this plan with `stateCarrier: 'off'`. T94 hands the runner's and the block's subsets to `createCompactionChain` and `createStatePort`.
5. **The versioned plan digest.** The plan is `heniochos/plan@1`, and its digest covers every value, every component's kind and version, the profile's versioned name `default@1` and every bound record's digest. The same data gives the same digest, and a changed value, version or binding gives a new one. A calibration is a new profile and a new definition version, never a hidden constant (U2 F3). The plan compiles unidentified (`identified: false`) until T94 binds each component's implementation digest from the installed release. A part that declares no component version gets `DECLARATION_VERSION` (0.1.0); a strategy's own version is used where it has one.
6. **Debt and calibration (U2:174–181).** `CODING_DEBT` holds AD-U2-01 (the envelope's ceilings, guards and timeouts; OBS-K1-004), AD-U2-02 (every compaction value) and AD-U2-03 (the repair rounds and the 16-input queue). Each has the assumption, `because: design-hypothesis`, its sources, a model and capability predicate, the digest of exactly the values it covers, `onModelChange: true`, a 90-day re-check and its calibration obligation. Every value path in `CODING_VALUES` is covered by exactly one record. AD-U2-04 is the C1 child-enabled profile's and is not adopted.
7. **The overlays (reading 1).** `ABLATE_COMPACTION` (A1) excludes `compact`. `ABLATE_VALIDATOR` (A3) is U2:156's compound treatment: it excludes `tests-pass`, sets `verify.stopOn` to `[]` and rebinds `control` to `toolLoop`, which declares `any` (T90a). Neither carries run settings, so every cell shares `CODING_SETTINGS`. **K7's A2, the edit-strategy knob, is not published:** it needs REQ-KRN-429's C1 knob (with REQ-POS-1311), which `tools` does not declare at C0. D-T93-4 hands it to T94's REQ-KRN-231 and to REC.2.
8. **Zero spawns and the safety defaults.** `default@1` binds spawns 0 and depth 0. No component needs the spawn seam, `verify-retry` declares no children, and budget's real guard refuses a spawn with `spawn_refused`.
   - **The settings.** The sandbox is on with `MACOS_BACKEND_ID` and network `none`. The mode is `C0_DEFAULT_PRESET`, attended, with the standing `readonly-commands@1` rules. Its only shell grant is in the workspace and has no network, and `authority`'s floor denies pushes and history rewrites under every preset.
   - **No automated reviewer.** Attended mediation gives human approvers only.
   - **The safety defaults.** `api/policy.json` declares them (sandbox `on`, network `none`, approval reviewer `none`, spawns `0`), so the semver gate sizes a loosening as breaking. The static check of AC4 is the package test's.
9. **The test argv (reading 3).** It sits outside the plan digest, in the task contract's oracle identity, as the digest of the test-command configuration that `createTestCommand` binds (T93a). Against K7 §5.8's illustrative `with: { argv }`, the argv is a per-task input, not a definition default. This is marked for REC.2.
10. **The census readings for T94 (reading 4).** `sdk` is private with no `test/census.ts`, so `krn-224.composition-census` lists it in `details.pending`, never run or passed. It runs the kernel's census and passes on that alone, and a tooling case holds that every such composition stays pending. `krn-221` reads parts through `partsOf`, which excludes compositions, so `sdk` has no entry; S2 fails any kit whose adopter loads it (`composition-module-loaded`). `arch-901` lists only `STANDALONE_REQUIRED` parts, which `sdk` is not, and fails any adopter that loads it (`adopter-loads-composition`). X1's census row is `public-surface-joins.csv:52` (DOC-051). T94's `test/census.ts` makes krn-224 run it.
11. **The coding tools' `environment` knob.** `CODING_KNOBS` declares the child-environment allowlist with the `exec-arguments` effect, but its value is an object, and compose admits an `exec-arguments` value only as argv data (`exec_not_argv`). The plan declares the tools' `output` knob alone, and the composition binds the allowlist at construction. This is marked for REC.2.
12. **The seam T93a builds over.** It uses these exports: `referenceCodingDefinition`, with the definition's `strategy` and `verify.stopOn`; the `tests-pass` component in `CODING_COMPONENTS` (its kind, its version, its placement); `CODING_VALUES.repair.maxRounds`; and `ABLATE_VALIDATOR.verify`. It changes none of them. T93a supplies:
    - the task contract, from the plan's validator and the strategy's resolved `maxRounds`;
    - the oracle's configuration digest;
    - the refused variant;
    - the explicitly unverified conversation definition and the labelling of its output;
    - the docs section with its test.

## Consequences

- One published definition, its two overlays and its values are data, so T94's census, its four-digest check and its hand-assembled digest build on them without a mechanism in `sdk`.
- A part's later change to a value it defines changes the definition's plan digest through the import, with no edit here. The `sdk` tests then show the new value against U2's table, so a silent change cannot pass.
- T94 owes the bindings: implementation digests, each declaration's runtime filler, `production: true` (D-T76-3), `RunSettings` to `RunAdmission.selection` (D-T56-5), and the policy files over the definition layer's mode.
- REC.2 receives the A2 reading, the argv reading, the `environment` knob, the declaration versions, the compaction component's combined knobs and the unfilled args chain (D-T93-5).

## Alternatives considered

- **Typing U2's values into the definition.** This would make a second declaration site for values `budget` and `context` already define. It was rejected by the START's rule, and the parts' own tests already hold their defaults to the design notes.
- **The test argv as a plan knob.** An `exec-arguments` knob needs a default that is valid argv, and the coding definition has none. The task contract's oracle identity pins it exactly instead.
- **A2 over an existing tools knob, such as `output`.** That would publish a different factor under A2's name. It was rejected.
- **A JSON import of each part's `package.json` for the component versions.** It adds a JSON module at runtime and couples the definition to every package bump. The implementation digest, bound by T94, is the code identity.

## Revisit trigger

Reopen this when any of these happens:
- `tools` declares an edit-strategy knob (REQ-KRN-429), which makes A2 publishable;
- a part exports its own component declarations or versions;
- compose admits object-valued `exec-arguments` knobs;
- a calibration moves `default@1` or a compaction default;
- T94's census finds a declaration's `emits` or `silent` wrong.
