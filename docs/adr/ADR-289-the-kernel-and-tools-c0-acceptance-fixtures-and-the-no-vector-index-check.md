# ADR-289: The kernel and tools C0 acceptance fixtures, the no-vector-index check and the Linux record

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T90b
- **Requirement ids:** REQ-KRN-129 (fixture layer), REQ-KRN-446 (fixture layer; its Linux half routed), REQ-POS-1308
- **Spec:** §9.3 (REQ-KRN-446, K3:1822), §9.6 (REQ-KRN-129, K1:1435; REQ-POS-1308, P11:696), §3.4.2 with `leg-amendments-r1.csv` lines 5 (INJ-01k) and 111 (REQ-KRN-129 on LV-10), §3.5 (SR-03), §3.7 (LV-12 and the Linux claim), §3.11 (REQ-ARCH-1502 (2)), spec line 419 (OL-107)

## Context

T90's contract held these items: D3 (the deterministic acceptance fixtures, AC3 and AC4), D4 (the vector-index check, AC5), AC7's Linux record, AC6's rows for REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308, and those three ids whole. They land here by the coordinator's ruling 1 for T90 of 2026-11-27 (`docs/planning/work/_coordinator/2026-11-27-T90-ruling-1.txt`, SHA256 ac7af910983302172d8e545491d7199c7ba7f3838fd9fc88cbd1cd52fcbf5508; D-T90-2). T90b ruling 0 (90256cb9…e4f6) settled seven points: binder only, alignment with T90a, the `full` probe, the check's breadth, the one-decision stand-in, `tools` among the producers, and no T82a note. Worker ruling 1 (2354166f…df33) accepted two facts found before any code: the kernel writes no call outcome to the ledger, and the gate and validator can only be built when the writer arrives.

The fixtures build over ADR-287's seam (`createKernelFromAssembly`, `AssemblyDeps`, the part binders) and ADR-288's (`any`, the offer rule, `commandWorld`).

## Decision

1. **The harness** (`tooling/test/coding-run.mjs`, `codingWorld`) extends T90a's `commandWorld` (`tooling/test/kernel-run.mjs`). It never duplicates it.
   - **The helper's additive options.** `commandWorld` gains `validator`, `task`, `producers`, `opened`, `files`, `sandbox`, `env`, `definition`, `keystore` and `completion: false`, and resolves `fake`. `world` gains `keystore`, because the ledger refuses content capture without a keystore port. Each option is absent by default, so T90a's own test and every earlier caller are unchanged and pass.
   - **The `Assembly` and `AssemblyDeps`.** Every fixture kernel is `createKernelFromAssembly(binding, assembly, deps)` over the one plan compose assembles. Its control-strategy slot holds the strategy `selectStrategy` returns: `tool-loop` (deliverable 2) or `verify-retry` around `tool-loop` (deliverable 3), each declaring `any`. Its validator slot holds verify's test command. `deps` carries:
     - `definition`, with the envelope and `stopGraceMs`;
     - the memory store's ledger, with testkit's in-memory test keystore;
     - `producers: [{ part: "effects" }, { part: "tools" }]` (`tools` per D-T82-4; ruling 0, point 6);
     - `opened(writer)`;
     - the tools plane, the decision inputs, the admission seam, the guard, the `timer` and, for deliverable 3, `completion`.
   - **Built when the writer arrives** (fact 2). In `opened`, the run's effect gate is built (effects' `createEffectGate` over the writer, as `verify-run.mjs` builds one), and so is the test command over that gate. `env.effects` delegates to the gate, and the validator filler resolves the test command when it validates. The MCP connection opens at the plane's first proposal, after the hand-over, so its `record` goes through the writer.
   - **The guard** is budget's real `ExecutionGuard` over its memory journal, in the kernel suite's `guards` form. It is built from the envelope the kernel passes, over the meter the kernel passes. That meter is `env.budget`, opened before the run. The envelope is `default@1` with `cost_usd` `not-enforced`, because testkit's model reports its usage unknown (HOST-10r).
   - **The model plane's builders** are `kernel-run.mjs`'s `calls` and `bound` stand-ins, unchanged. The model is testkit's `createFakeModel`, its turns scripted per run.
   - **The admission probe** is T90a's `KernelAdmission` stand-in over testkit's `createFakeProbe` at `full`. That is a probe above `none`, so T90a's rule offers the handle (ruling 0, point 3). No profile is compiled, and the fake's isolation is `emulated`: a fixture, never enforcement.
   - **The sandbox fake's two programs.** The harness wraps testkit's `createFakeExec`, whose workspace holds the case's repository in memory:
     - `/fixture/bin/check` exits 0 with a passing receipt line when `src/answer.txt` holds 42, and 1 otherwise;
     - `/fixture/bin/hang` never completes until its own call's signal aborts. It records whether that signal aborted, then reports a killed exit with `ms` 0.

     Every other command is the fake's own.
   - **The tools plane** implements the kernel's `ToolPlane` over the built `tools`, in `mcp-packed.test.mjs`'s form:
     - the registry holds `codingTools`' source (its absolute root is the test's temp root) and the MCP connection's source;
     - `compileSurface`, `intake` and the intake's classification make each proposal. Its effect identity names the run, and its arguments and preview are content captured through the writer;
     - `dispatch` runs each permitted call through `codingTools(...).executor(permit.exec)` or the connection's `execute`.
   - **The effects adapter.** `dispatch`'s effects seam becomes `EffectGate` calls on `permit.effects`:
     - `begin` takes the decision context;
     - `dispatch` takes `prepare`'s precondition, which a `write` or `edit` effect needs;
     - `settle` goes by the gate's ordinal.

     `ordinals` reconciles the plane's propose-time identity with the gate's ordinal.
   - **The decision stand-in** (ruling 0, point 5). Each call is decided once, by the kernel's `env.decide`, testkit's `createFakeDecisionPoint`. The plane answers `dispatch`'s own `decide` with that permit. The gate's decide port answers a kernel call (matched by its argument digest) with the same decision, and the test command's effect with testkit's decision point and `standInDecisionDrafts`. The real authority meets these runs at T94's composed run.
   - **The local-child MCP stand-in.** It is an `InteractiveExec` in T82's `childExec` form. It starts T82's stdio stub with `process.execPath` (the toolchain's Node, by absolute path) under exactly the request's environment, in the temp root, and keeps every child it spawned. Teardown closes the connection and kills only those children, by their handles. The test's own process dials nothing: the connecting entry points throw, in `mcp-sandbox.test.mjs`'s form.
2. **The kernel fixture** (`tooling/test/kernel-acceptance.test.mjs`, AC1, REQ-KRN-129):
   - **The case.** Under `tool-loop` with no gate, the model reads the file, edits it, runs the check through `shell` and finishes `completed`. That is the terminal read back from the store, with every command carrying its permit's `Authorization`.
   - **The eval.** It runs in a separate run: T86's `createMeasurement` scores the case into a scoring run on testkit's fake ledger, as `completion-gate.test.mjs` does. Its target is the subject run's last `ledger.step.closed` before the final answer, the judged step. The subject's records are byte-identical after scoring.
   - **The tiny budget's dimension is `steps`.** Under a step ceiling of 1, the real guard ends the run `budget_exhausted` (`steps`, limit 1, `subject`), with one model call and no command. With the stand-in guard that admits everything, that assertion fails.
3. **The tools fixture** (`tooling/test/tools-acceptance.test.mjs`, AC2, REQ-KRN-446). It is `commandWorld`'s run extended. The model reads, runs the check (exit 1), edits, runs it again (exit 0), calls the stub's `echo`, runs `/fixture/bin/hang` through `shell`, calls `echo` again, and finishes. The real gate's test command passes, so the run ends `completed` with `{ required: true, status: "passed" }`. Every effect record is on the subject run under producer `effects`.
   - **The revision the test fixed** is `2025-06-18`, through the stub's `initialize` behaviour. It is in `tools.mcp.connected` (producer `tools`) and in each MCP intent's tool version, `0.0.0-2025-06-18`, which the plane takes from the registry definition's version, never a literal. The stub's tool has no admitted mapping, so its effect is `irreversible`.
   - **The hard stop's deadline, grace and timer.**
     - The deadline is the envelope's `toolCallMs`, 60,000 ms through `resolveExecutionEnvelope`'s `timeouts`, with no `deps.registry`. That is well above the MCP call's latency and under the tooling bound.
     - The run's `timer` (`deps.timer`) is the host's, except that the never-ending program, at its start, ends that call's pending 60,000 ms deadline at once. Nothing else is released, and no test sleeps.
     - `stopGraceMs` is 1,000, waited on the host's timer.
   - **The cooperative stop is passed to no command.** The plane notes the kernel's cooperative stop and hands it to neither `dispatch` nor the executor. So the grace passes unacknowledged, only the permit's kill reaches the command, and the kernel records `kernel.interrupt.applied { tool, hard }`.
   - **The reading of the hard stop: the kernel's applied stop** (ADR-225), not the placement's (fact 1).
     - The kernel writes no call outcome to the ledger. Only the effect gate's settle types it on the run's stream, and the plane drives that settle.
     - For a call the kernel stopped, the adapter settles the kernel's applied stop: `timeout`, `hard`, `acknowledged: false`, since the plane withholds the cooperative stop and so never acknowledges it. The test cross-checks that settle against `kernel.interrupt.applied`.
     - tools' SD-139 rule would read the same timeout `acknowledged: true`, because a hard placement's stop is acknowledged by the kill (`stop.ts`'s `timeoutOutcome`). That is beside D-T69-6, which holds that the kernel's deadline reports the stop it applied. The composition's adapter is T94's, in D-T90b's row.
   - **Only its own command.** No other command's signal aborted. The stub's child still answers the second `echo` and closes cleanly at teardown. The never-ending program's own record shows its signal aborted.
   - **The mutants.**
     - A handle that drops the call's signal fails the check on that record. The kernel still records `hard`, so only the command's record shows it.
     - Passing the cooperative stop to the command gets it recorded `cooperative`, and the check fails.
4. **The no-vector-index check** (`tooling/scan/vector-index.mjs`; LV-11 `pos-1308.no-code-vector-index`):
   - **Scope.** Every workspace member (`listMembers`) whose `package-graph.csv` row has tier `C0`, joined by package name.
   - **The manifest clause.** A listed package in `dependencies`, `peerDependencies` or `optionalDependencies`. `devDependencies` do not ship, so they are not read.
   - **The lock clause.** A listed package in the member's runtime closure in the committed lock: every artifact reached from `importer:<member>` by a non-dev edge of `buildClosure`, then by any edge onward.
   - **The module clause.** In product source (src/ without tests; rules.mjs's `productFiles` filter, re-stated), any of three matches:
     - an import of a listed package: static, dynamic, `require` or type-only, through `scanSource`;
     - a file base name a listed pattern matches;
     - an exported declaration name a listed pattern matches, parsed by the check (`exportedNames`).
   - **The list** is the check's data, each entry with its basis:
     - 16 vector-index, approximate-nearest-neighbour and embedding-store packages;
     - five name patterns, each naming an index, a store or a nearest-neighbour search, never a bare vector. So testkit's `vectors.ts` and `*_VECTORS`, and contracts' `vector`, `boundedVector`, `AccountVector` and `BudgetVector`, pass.
   - **Codes.** `vector-index-dependency` (the manifest and lock clauses) and `vector-index-module`, in the LV-11 finding form.
   - **No exception at C0.** A code-retrieval part is admissible only after the recorded experiment REQ-POS-1308 names, which C0 has not run. So there is no allow list, and adding one is a later round's change.
   - **The conservative reading of "over code"** (ruling 0, point 4). A corpus cannot be known statically, so any vector-index package or module in a C0 package's shipped graph fails. For REC.2.
5. **The Linux record** (AC5). REQ-KRN-446's Linux half has no composed round-1 path: it is bound to LV-12's recorded-stream host cell (T120, 1b; INJ-01k; MAP-LEGS gap 11), and reported `platform-held` if Linux is not claimed (REQ-ARCH-1502 (2)). It is never passed on macOS evidence, and the macOS claim is not withheld.
   - `roundOneExit` holds one status per requirement, so the half is keyed apart (`REQ-KRN-446#linux`), and `tooling/test/linux-record.test.mjs` routes it over testkit's built helpers.
   - The row is D-T90b-4.

## Consequences

- REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308 are met at fixture layer. Their legs are owed in DEFERRALS.md:
  - D-T90b-1: REQ-KRN-129 on LV-01, with its tiny-budget clause on LV-10;
  - D-T90b-2: REQ-KRN-446 on LV-01 by INJ-01k;
  - D-T90b-3: REQ-POS-1308 on LV-11;
  - D-T90b-4: REQ-KRN-446's Linux half.
- D-T90b-5 hands T94 the effects adapter's settle of a kernel-stopped call with the kernel's applied stop, beside D-T69-6.
- D-T87a-6, D-T89-5 and D-T82-4 gain notes naming this fixture's evidence and what T94 still owes. D-T90-2 is closed.
- **For REC.2,** where the spec, K1, K3, P11, ADR-287 or ADR-288 is silent:
  - the kernel types no call outcome itself, and a kernel-stopped call is settled with the kernel's applied stop, not SD-139's;
  - the one-decision stand-in answers the gate's port by the argument digest;
  - the test command's handle is the raw handle the completion gate gets (ADR-288);
  - the conservative "over code" reading, the devDependency reading, and the lock closure's non-dev first edge;
  - SD-183's record holds one status per requirement, so a platform half is keyed apart from its requirement;
  - the eval's scorer reads the fixture's workspace, since C0 scores are offline (T87a) and the scoring-run shape is T91's (SD-161).

## Alternatives considered

- **A test-only `exec` strategy.** Ruled out by T90 ruling 1. T90a's `any` strategies are the fixtures' strategies.
- **Building the kernel around the binder,** with `createKernel` and hand-set seams. Ruled out by ruling 0, point 1. A source scan holds the new tooling files free of a direct `createKernel` call.
- **Settling the hard-stopped call with tools' own outcome** (`timeout`, `hard`, acknowledged). The ledger would then disagree with the kernel's applied stop and its `kernel.interrupt.applied`, and with what the model saw.
- **`toolCallMs` set low with the host's timer.** Under the matrix's load, the MCP call over its real child could itself pass that deadline. The releasing timer ends only the never-ending call's deadline.
- **`shell` in `deps.registry`.** Its declared 120,000 ms default would become the deadline, which is the tooling bound itself.
- **An allow list in the check.** There is no C0 experiment to admit a retrieval part.
- **Exporting `productFiles` from rules.mjs.** That would change another check's module. The filter is three lines, so it is re-stated.

## Revisit trigger

- T94's composed run binds the effects adapter, the real authority, the real probe or the MCP placement's admitted handle, and finds a call outcome typed differently from the kernel's applied stop.
- A C0 package gains a retrieval or similarity-search dependency that the list or patterns miss or wrongly match.
- REC.2 rules on the "over code" reading or on the one-status-per-requirement record.
- LV-12 claims Linux.
