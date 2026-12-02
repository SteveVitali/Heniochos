# ADR-323: The `sdk` census

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94k.3
- **Requirement ids:** REQ-DX-330, closed at fixture as a part: the `sdk` census over every shipped cell; its LV-11 leg is D-T94-3's (T106). REQ-DX-110, as a part: the census option, `sdk` assembly code adding no mechanism (T94o closes it). Bound, not stamped: REQ-KRN-224 and REQ-ARCH-917 (the gate; T26's and T90's), REQ-PLAT-408 (T26's; the reference agent's fixture census, D-T26-1) and REQ-SCOPE-301 (the call sites; T26's).
- **Spec:** §12.1 (REQ-DX-330, U2:752); K7 §6.5, L7 §5.3 (one semantic oracle per kind) and X3 §5.3, as `compose/src/census.ts:1–11` cites them. Builds on ADR-120 to ADR-124 (T26), ADR-287 (T90), ADR-296 decisions 3, 4, 5 and 10, ADR-310 decisions 2, 6 and 8, ADR-313, ADR-314 decision 3, ADR-316 decision 1, ADR-317, ADR-318 decisions 1 and 5, ADR-319 decisions 2, 4 and 6, ADR-320, ADR-321 and ADR-322 decisions 1, 3, 4 and 21 to 24. **Amends ADR-296 decision 4** (the coding tools' filler).

## Context

T94's deliverable 5 gave `sdk` a census of every shipped cell. It moved to the eval insert by T94 ruling 2, to T94k by the coordinator's ruling 2 for T94i (`docs/planning/work/_coordinator/2026-12-01-T94i-ruling-2.txt`, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`, point 3), and here by ruling 5 for T94k (`2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`, point 1). The contract adds rulings 0 to 2 for T94k.3 (`2026-12-02-T94k.3-ruling-0.txt`, `32f6665391aaa83a9aab0e27cbc2158cfddb7c6d94c1b99ef63d9dd55061a3b2`; `-ruling-1.txt`, `7e60a23bee376838d1254defe49f37fa4a80c673a1fdb1324c277704b2c59f06`; `-ruling-2.txt`, `df5f6f212205ba5bdc923628b649ed819b46b31bb535818742778d8596235fb3`) and ruling 4 for T94k (`2026-12-02-T94k-ruling-4.txt`, `a8864125b2d5c9f734dc1623a586eb4b5d76e7848acf42e0af37ba0e37164104`, point 4: the cap).

compose's census assembles each plan itself, before it calls the subject's `run`, and counts a call only on a function or method of a filler or a seam (`compose/src/census.ts:234–298`, `intercept.ts:20–45`). The composed run builds its fillers and its env only inside `buildRun`, after the awaited broker connection and trust.

Built first, the census found that two instances could never be exercised. The built-ins ran through the `CodingTools` object, while the `tools/provider@1` filler held the source as data only (`sdk/src/defaults/assembly.ts:192`, ADR-296 decision 4). And the built-ins presented through `tools`' own `present`, while the `tools/output@1` filler was never read. The coordinator's worker ruling 1 for T94k.3 (`docs/planning/work/_coordinator/2026-12-02-T94k.3-worker-ruling-1.txt`, SHA256 `450fd45e03b27c5e37f53a8015867cebc152b277cd6d403f6dac70507ad1ed85`) had it fixed here. It declined a REC.2 reading and a `compose` rule counting a data filler's reads.

## Decision

1. **The census option.** `buildRun`'s internal `BuildOptions` gains `census?: ComposedRunCensus`. The new export `startCensusRun(request, deps, census)` is `startRun(request, deps, { census })`, and the exported type is `ComposedRunCensus { assembly, seams, fillers(own), env(own) }` (`composed-run.ts:314`, `:387`). Both are classed as assembly code (ADR-296 decision 3). In `buildRun`:
   - the run's own fillers (the set holder, the coding tools, the validator) go to `census.fillers` before the assembly is first read, and compose's assembly stands in for the run's own `assemble`, so no filler is built twice (`:929–937`);
   - the five seams the run builds go to `census.env`, and the kernel's env is compose's instrumented seams with the run's own rejecting `sink`, never merged with the run's env (`:1703`).

   Everything else is the start's own code: the compile with the host's digests, the plan binder, the kernel over the assembly and `kernel.start`. There is no census-only copy of `buildRun`.
2. **The forwarders** live in the census's world (`test/census-world.ts`). The world hands compose forwarding fillers (through `definitionComponents`) and forwarding seams. Each forwarder binds once, through the world's own binders, which the option calls, so no binding is a call on an instance or a seam. A second binding throws, and a read before binding throws. Each census run's world holds its own forwarders, which compose takes through the subject's `components`, read after that run's `fixture()`.
3. **The cells.** These are `compileShipped`'s four: the reference agent, A1, A3 and the conversation definition. Each is compiled with the digests the census host answers, so the subject's bound plan has the digest `buildRun` compiles. No plan digest moves. The runs come to 13, 12, 12 and 12, so 49 composed runs and 45 mutants.
4. **The seams.** The kernel calls `decide`, `budget`, `model`, `effects` and `exec` of its `RunEnv`; each receives calls on every cell. **For REC.2:**
   - `sink` is never called, since the kernel appends through its writer and the composed env's `sink` rejects every call. The census binds the five, not `sink`.
   - A removed seam is absent from the run, and compose reads its calls from the fixture's full set as 0, so each seam mutant fails by compose's own form. This is REQ-ARCH-917's reading (ruling 0 for T94k.3, point 2).
5. **The run each cell drives** (`test/census.ts`, `answersOf`):
   - `shell` calls through the decide path, the gate and T94j.1's per-dispatch `load`, `mint` and `revoke`;
   - on a cell with `compact`, three outputs of 9,000 bytes under the 30,000-token window the world binds in the model's capability record (a seam input, never the plan), so the chain applies a threshold compaction;
   - the test command on a cell with `tests-pass`;
   - one in-memory `AGENTS.md`, which the compile binds under the `instructions` instance;
   - on every fresh run, T94k.2's late member: it connects no server, records the first surface and admits the static prefix once. That is one more counted `current()` call (ADR-322, Consequences).
6. **The oracles,** one per kind, over the run's committed records:
   - the strategies: `kernel.strategy.bound` and `ledger.run.completed`;
   - `assemble`: `model.call.requested` and `model.call.completed`;
   - `compact`: `context.compaction.recorded` with outcome `applied`, and nothing else, since `context.edit.recorded` carries `compact`'s instance by attribution (ADR-310 decision 8);
   - `codingTools` and `present`: a settled `shell` effect, read back by a later request;
   - `compileInstructions`: `instruction.discovered` with a bound source;
   - `testCommand`: `verify.task.verdict` deciding `allow`.

   A run that records any `compose.component.failed` fails every oracle, since a failed call is not a meaningful one (L7 §5.3). This is how a filler forwarder left unbound fails a census: a removable slot's guard swallows its throw and drops the filler.
7. **The registered entries** (REQ-SCOPE-301), 39, each with a production call site reachable from `src/index.ts`:
   - **ADR-296 decision 10's six:** `verifyRetry`, `toolLoop`, `assemble` and `summarizeOldest` (`context`), `present` and `toPlan`.
   - **The parts the start binds on the run:** `createAuthority`, `createPlanBinder`, `createKernelFromAssembly`, `createTestCommand`, `codingToolsWithOutput`, `createOutputCheck`, `createDecisionPoint`, `createExecutionGuard`, `compileBindings`, `createResumer`, `createApprovalMediator`, `createRevalidator`, `createEgressDecider` and `egressEffect`.
   - **The context plane and the instruction set:** `contextFromAssembly`, `createStatePort`, `compileInstructions`, `resumeInstructions` and `instructionsFromAssembly`.
   - **T94k.1's:** `scopeJournal`, `admissionReader`, `checkAdmissionStore`, `offersInstall` and `mcpToolbox`.
   - **T94k.2's:** `createSkills`, `catalogueChannel`, `treeDigest`, `checkStaticPrefix`, `createYamlParser`, `admitContext`, `toolSetChange`, `messageDraft` and `lastSurface`.

   `codingToolsWithOutput` replaces `codingTools`, which `sdk` no longer calls (decision 10).
8. **The world** is built whole in memory, since `test/live-support.ts` imports `vitest`:
   - the ledger's memory store, sealing through `ledger`'s test keystore;
   - a custody stand-in that releases fake raw MAC bytes and states a custody report. Its other members refuse `custody_unavailable`, because `scopeKeys` must give raw bytes, which the test keystore's keys cannot.
   - A stand-in for `EgressBrokerHandle`'s 14 members: `fingerprints`, `load`, `bind`, `mint` and `revoke` answer as egress's client does, and the four that record do so through the deps' `append` with egress's exported drafts before they answer. `extend`, `turn` and `routeBase` refuse `egress_unavailable`. `flush` and `close` record nothing. It records no `egress.broker.lifecycle`, which the client commits from the child's event, not from a member.
   - `sandbox`'s core over testkit's exec and probe fakes;
   - the composition's own `model` field, from a `createLiveCoreComposition` that is never started, over the scripted exchanges;
   - a host port with all seven readers injected and `implDigests` answering the census digest.

   It reads no real file, spawns no child and reaches no network. `test/census.ts` and the world join `live-safety.test.ts`'s `TESTS`.
9. **The caps.** One cell's 13 runs, timed first in the gate's own child, took 1.09 to 1.35 s for the whole child at load 2.6 (the stop is about 6 s). All 49 took about 2.0 to 2.1 s in the child. Each real-tree case took 3.4 to 3.9 s in development and 4.5 to 5.6 s in the gate's matrix, and LV-11's krn-224 check about 3.3 s. `CHILD_TIMEOUT_MS` and the describe's 60 s are unchanged.
10. **Worker ruling 1's fix (amends ADR-296 decision 4).**
    - **`tools` 0.4.2** adds one export, `codingToolsWithOutput(config, deps, output)`, and `codingTools` is it over `present`.
      - The built-ins present through the presenter that each call's context carries under a module-private symbol, beside `BuiltinContext`'s typed members. So no exported type changes, and the package keeps no module state.
    - **In `sdk`,** `runCodingTools` builds the built-ins with a presenter bound late to the assembly's `tools/output@1` filler, so every presentation is a counted call on that instance.
      - Their `source`, which fills `tools/provider@1`, is a live source carrying the built-ins' `run`, `prepare` and `executor`.
      - The tools plane takes its built-ins through that filler (`assembledBuiltins`), never around it, and without one the run is refused `seam_missing`.
      - `definitionComponents` and `ToolSource`'s printed type are unchanged. The filler is the live source the run uses, not data beside it.
11. **The bypass mutant** (AC3) is a `vi.mock` of `instructionsFromAssembly` whose filler answers `current()` with the guarded filler itself. Its getters pass compose's guard uncounted, as T94g.1's reference patch read the set. Every read, each request's and the static prefix's, reads past the guard, so the `instructions` row reads `unexercised`.
12. **The version.** `sdk` 0.12.1: the gate sizes two `export-added` (`ComposedRunCensus`, `startCensusRun`), minor-sized, with no changed signature. `tools` 0.4.2: one `export-added`. The semver gate passes.

## Consequences

- krn-224 reads `sdk` passed on the real tree. A new real-tree case, committed before `test/census.ts` (BM-TEST-01), holds every composition carrying a census, naming none.
- REQ-DX-330 closes at fixture, and its LV-11 leg stays D-T94-3's (T106). D-T26-1's fixture half, REQ-PLAT-408's census of the reference agent with compose's invariants and its mutants, is met. Its LV-01 legs stay.
- Each later insert's new `RunEnv` seam, registered entry or shipped component joins `test/census.ts` and keeps it under its cap (T94l to T94o).
- The facts a run records are unchanged by decision 10. A case on the reference cell compares the record against the earlier form (both mutants at once), and the record is the same.
- **For REC.2,** a built-in or presenter call that rejects now passes compose's guard. The removable provider would be dropped for the rest of the run, and a failed output strategy marks the assembly failed, which the composed run does not read. The built-ins answer typed results rather than reject, so no shipped run's record changes.
- **The repeated census runs** (ruling 0 for T94k.3, point 5): four real-tree cases on each Node line, LV-11's krn-224 and the `sdk` suite's census cases each rerun the 49 runs. Their times are in the run ledger.

## Alternatives considered

- **A member on `startComposedRun` or `BuildOptions` exported.** It would size `signature-changed`, a pre-1.0 major, with no gain over one new export.
- **Building the per-run fillers ahead and handing them to compose.** compose reads `components` synchronously before `run`, while `buildRun` builds them after the awaited broker and trust, so forwarders are the only order that holds (review 1, finding 1).
- **A REC.2 reading of the two tools rows, or a `compose` rule counting a data filler's reads.** Both were declined by worker ruling 1: either would let the census pass a composition that ignores its plan.
- **A `CodingToolsDeps` presenter member, or the provider filler built in `definitionComponents`.** The first sizes `signature-changed`. The second changes T94's `digests.test.ts` identity case, which must hold unchanged.
- **A module-level map from a call's context to its presenter.** `tools`' surface test forbids module state, and the symbol key holds none.

## Revisit trigger

- A new `RunEnv` seam, registered entry or shipped component in a later insert.
- A census child or real-tree case nearing its cap, or ADR-267's or ADR-271's triggers firing on the gate's total.
- REC.2's ruling on `sink`'s reading, the seam mutants' form, or a guarded call's rejection.
