# ADR-296: The sdk re-export surface, its default compositions' assembly code and the shipped cells' plan digests

- **Status:** Accepted
- **Date:** 2026-11-28
- **Ticket:** T94
- **Requirement ids:** REQ-KRN-231, whole at C0 (fixture-verified; its LV-01 leg is D-T94-2). REQ-DX-110, as a part: the re-exports and the default compositions. The inserts T94a to T94g hold the rest, and it closes at T94g. REQ-DX-330, as a part: the published component list. The census is T94g's (D-T94-1).
- **Spec:** §12.6 (`sdk` is a composition of re-exports and adds no mechanism), §4.2 (REQ-KRN-231), §12.1 (REQ-DX-330), §3.2, and §2.4 (compositions use public exports only). Anchors re-confirmed at build time: U1:1366 (REQ-DX-110), U1:279 (P10), K7:1316 (REQ-KRN-231), K7:355 (AC-A1, "assembled from its published component list by `compose`, and … by hand … without `compose`"), U2:752 (REQ-DX-330), and row 52 of `package-graph.csv`.
- **Shared decision:** SD-164, its re-export-surface half. The `LiveCoreComposition` assembly is T94b's.

## Context

T94's contract had six deliverables, but its raw size was about 8,600 lines. The coordinator's rulings cut it:
- Ruling 1 (`docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0) made eight slices. T94 keeps D1 and D5, and the run-time inserts T94a to T94g (rows 95a to 95g) take the rest.
- Ruling 2 (`docs/planning/work/_coordinator/2026-11-28-T94-ruling-2.txt`, SHA256 38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc) moved the census to T94g. compose's census passes a non-silent component only on an event naming its instance (`compose/src/census.ts:110–117`). At T94 no event can: T93's declarations have `needs: []`, and `KERNEL_PRODUCERS` are part-only. Ruling 2 sends the instance producers to T94c, under REQ-RUN-216. krn-224 keeps reading `sdk` as pending.

T93 and T93a landed the definition data: ADR-293, ADR-294, and the fenced plan digest of T93's definition. This ticket adds the re-export surface and the assembly code over that data, and changes none of it.

## Decision

1. **One namespace per C0 entry point of row 52.** `src/index.ts` re-exports each C0 part and satellite of row 52 as `export * as <name> from "<entry>"`. That covers 21 packages and 34 entry points, subpaths included. `sandbox-local` (T108) and the `@C1` edges are excluded. The names:
   - contracts: `contracts`, `contractsAuthority`, `contractsCompose`, `contractsCompute`, `contractsCoordination`, `contractsEngine`, `contractsHarness`, `contractsMeasurement`, `contractsModel` and `contractsRun`;
   - the other parts: `authority`, `budget`, `compose`, `context`, `deployment`, `documentsYaml`, `effects`, `effectsReplay`, `egress`, `evals`, `instructions`, `kernel`, `keystore`, `ledger`, `ledgerSqlite`, `model`, `modelWire`, `modelAisdk`, `sandbox`, `sandboxMacos`, `strategies`, `tools`, `toolsMcp` and `verify`.

   Each namespace *is* its entry point's module: the test holds `sdk.kernel` to be `@heniochos/kernel` itself. So the surface wraps nothing and copies nothing, and a program that uses the parts directly behaves identically. The nine edges the package lacked are added as peers at each part's current caret range, with `workspace:*` dev edges: deployment, documents-yaml, egress, evals, kernel, keystore, ledger, model and tools-mcp.

2. **The API report records a namespace re-export as itself.** For `export * as x from "<entry>"`, `tooling/api/report.mjs` writes `{ kind: "namespace", signature: ['* as x from "<entry>";'], doc, from: "<entry>" }`. It does not print or walk the target's declarations, because the owner's own report lists its exports. AC1's test holds three things:
   - every namespace names a row-52 entry point;
   - every entry point has its committed report;
   - every name a namespace carries at run time is one its owner's report lists.

   Printing each target in full would copy every part's surface into `sdk`'s report. Then every later addition to any part would read as `signature-changed` on `sdk` and need a major-sized bump. `tooling/test/api-report.test.mjs` holds the form. No other package exports a namespace.

3. **The export classes, for AC1's "no mechanism".** Every export that is not a namespace is definition data or assembly code. `test/reexports.test.ts` holds this table exactly, and holds that every function is assembly code or a published definition's constructor.

   | class | exports |
   |---|---|
   | definition data (T93, T93a, T94) | `ABLATE_COMPACTION`, `ABLATE_VALIDATOR`, `CODING_COMPONENTS`, `CODING_DEBT`, `CODING_DEFINITION`, `CODING_MODE`, `CODING_OVERLAYS`, `CODING_SETTINGS`, `CODING_VALUES`, `COMPACTION_KNOBS`, `CONVERSATION_DEFINITION`, `DECLARATION_VERSION`, `READONLY_COMMAND_RULES`, `U2_COMPACTION_VALUES`, `VERIFICATION_POLICIES`, `referenceCodingDefinition`, `referenceConversationDefinition`; types `CalibrationObligation`, `CodingDefinition`, `CodingInputs`, `CodingValues`, `ConversationDefinition`, `DebtRecord`, `DefinitionOverlay`, `PublishedDefinition`, `ShippedCell` |
   | assembly code (T93, T93a, T94) | `bindCodingTask`, `pairCompletionGate`, `valueAt`, `valuePaths`, `compileDefinition`, `compileShipped`, `definitionComponents`; types `CodingTaskFields`, `CompiledDefinition`, `CompletionGateFactory`, `CompletionInputs`, `CompiledPlan`, `DefinitionCompileOptions`, `DefinitionFillers`, `PublishedComponent` |

4. **The assembly code** (`src/defaults/assembly.ts`, pure, over the parts' public exports).
   - `compileDefinition(definition, { overlay?, implDigests? })` binds each component kind's implementation digest the caller gives, applies at most one overlay, and compiles through compose's `toPlan`. It passes budget's `resolveExecutionEnvelope` and `production: true`, so a research-only knob set away from its default is refused (D-T76-3's compile clause). It returns a `CompiledPlan` with these members:
     - the source plan, and compose's resolution for the binder;
     - the resolved plan and its digest;
     - the `RunSettings` and their digest (contracts' canonical digest, RFC 8785 then SHA-256);
     - the strategy binding and the validators it stops on, taken from the overlay where it changes them;
     - the published component list: each instance's id, kind, version and slot, read from the resolved plan.
   - `compileShipped(inputs)` compiles every shipped cell in order: the reference coding definition, A1, A3 and the conversation definition.
   - `definitionComponents(compiled, fillers)` builds the components that fill each kind the plan declares, one per kind:
     - `verifyRetry` and `toolLoop`;
     - context's `assemble`;
     - context's `summarizeOldest`, built for the plan's instance id over its `summarize-oldest` knobs;
     - tools' `present`.

     Three fillers hold host state, so they take the host's value:
     - the coding tools: the host builds `codingTools` over the placement. Its `source` fills the slot, and its `executor` serves T94c's tools plane;
     - the instruction set, which the host compiles before assembly, since a component's `create` does no I/O;
     - verify's test command over the run's seams.

     A plan with `tests-pass` and no test command is refused `config_invalid` at `["fillers", "validator"]`, before any run.

5. **AC5 at C0, and A2 (D-T93-4; for REC.2).** At C0, REQ-KRN-231's "four distinct plan digests" reads as three: the reference agent, A1 and A3, all sharing one `RunSettings` digest. A2, the edit-strategy knob, needs REQ-KRN-429's C1 knob, which `tools` does not declare at C0, so no overlay publishes it (ADR-293; T93a's dated note on the contract). The conversation definition compiles to a fourth digest, distinct from A3's, under the same instances (ADR-294). The hosted variant is C1 (H1). REC.2 rules on whether this C0 reading meets the row.

6. **The hand assembly has no `compose`** (K7 AC-A1). `test/hand.ts` builds the reference agent's plan from its published component list by K7 §4.3's identity rules, as `contracts` states them:
   - each knob takes its set value or its default;
   - the configuration digest covers those resolved knobs;
   - the instance id covers its domain, kind, slot, configuration digest and ordinal;
   - the envelope is resolved from the `RunSettings` profile through budget;
   - the plan digest is the canonical digest of the behaviour projection.

   It equals compose's resolved plan member for member, and its digest equals compose's. Its only imports are `contracts`, `contracts/compose`, budget's resolver and a type from `sdk`, and the test reads them.

7. **The implementation digests are caller input.** Computing a component's implementation digest needs the installed release's files, which means I/O. So T94 takes the digests by kind, and T94b's host port computes them (ruling 2, item 3). With every kind's digest given, and the model adapter's own, the plan is `identified`. A digest changes the plan digest and never the `RunSettings` digest.

8. **AC1's fixture program.** `test/program.ts` runs one turn of the conversation definition, written once over a `Parts` record:
   - Directly, it calls compose, budget and each part's filler itself.
   - Through `sdk`, it uses `compileDefinition`, `definitionComponents` and `sdk`'s namespaces.

   In both forms the kernel is built by `createKernelFromAssembly` over the ledger's memory store, with deterministic ids and clocks. The model is `model-aisdk`'s client replaying one synthetic Messages exchange through an injected fetch, with a fake credential (T3's convention). The guard, projection, call recorder and an unused tools plane are stand-ins of `contracts` types, shared by both forms. The two runs give equal plan digests, equal exits and whole-equal run records. A different model reference gives a different digest and different records. The program's definition leaves out the compaction component, for decision 9's reason.

9. **Finding: `context/compact@1` is a chain slot.**
   - compose's catalogue declares `context/compact@1` as a `chain` slot (`contracts/src/compose/vocabulary.ts:102`), and `assemble` refuses a chain filler that is not a stage function (`compose/src/assemble.ts:307–309`).
   - context's binder reads that slot as `CompactionStrategy` objects (`context/src/assembly.ts:27–29`), and `summarizeOldest` returns one. An interceptor-wrapped function would lose the strategy's members.
   - So no plan with the compaction component assembles through compose today: not the reference agent, not A3 and not the conversation definition. They are refused `create_failed`.
   - T90's binders test never filled the slot (`tooling/test/binders.test.mjs:217–221`, `compaction: []`).
   - The composed coding run (T94c) assembles the reference agent, so the fix is due before T94c starts. It is D-T94-4, for the coordinator to route: compose's catalogue, context's binder, or REC.2.
   - T94 tests the compaction filler's value directly, and assembles A1 through compose to show each part's binder reading its own filler.

10. **What the inserts take from here** (ruling 1, item 2).
    - **T94a and T94b** take the re-export surface (the namespaces of decision 1), `compileDefinition` and `compileShipped`, and `definitionComponents`. T94b's host port supplies `implDigests` and the three host-held fillers: the coding tools over the placement, the compiled instruction set and verify's test command.
    - **T94g's census** registers these production call sites: each filler's construction in `definitionComponents` (`verifyRetry`, `toolLoop`, `assemble`, `summarizeOldest`, `present`) and `compileDefinition`'s `toPlan`, all reachable from `src/index.ts`.
    - **The component list** that T94g's census must match is `CompiledPlan.components`.

11. **Versions.**
    - `sdk` 0.1.2 is additive, and the semver gate sizes it minor. The package is private, with no dependent.
    - No other package's version moves, and nothing changed under `contracts`, the kinds or the graph.
    - The lockfile gained only the nine new workspace links in `sdk`'s importer, and the 179 `packages` keys are unchanged. `lockfileSha256` is refreshed to bfb3f698….

## Consequences

- `sdk` names a tested combination of the parts, and its report changes only when its own surface does.
- A part's breaking change still moves `sdk`'s peer range, as for any dependent.
- T94b builds the `LiveCoreComposition` over `compileDefinition` and `definitionComponents`.
- T94c must first have D-T94-4 resolved before it can assemble the reference agent through compose.
- The census, its mutants and krn-224's conversion wait for T94g (D-T94-1).

## Alternatives considered

- **Named re-exports of each part's exports.** That means hundreds of names, clashes between parts, and a list that drifts from each part's own surface. Rejected.
- **The report printing each namespace's target in full.** It copies every part's surface into `sdk`'s report, and turns any part's addition into an `sdk` major. Rejected.
- **Computing the implementation digests in `sdk`.** It needs file I/O, so it is the host port's job (T94b).
- **Changing T93's declarations** to `needs: ["sink"]`, or marking them silent, so the census could pass. That changes T93's plan digests, and it misstates where those parts' events come from. Ruling 2 sends the instance producers to T94c instead.
- **Making the compaction filler a stage function.** The interceptor would strip the strategy's members, and context's binder would then read a function where it expects a strategy. So the mismatch is recorded (D-T94-4) and not papered over.

## Revisit trigger

- D-T94-4's resolution: the compaction filler and its test then go through compose.
- REC.2's ruling on decision 5.
- T94g's census, if it needs another call site.
- A part export that should not reach adopters through `sdk`'s namespace (REQ-DX-162's `@internal` rule already holds on each part's own surface).
