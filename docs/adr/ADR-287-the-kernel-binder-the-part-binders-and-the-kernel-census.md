# ADR-287: The kernel binder, the part binders and the kernel's composition census (SD-145)

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T90
- **Requirement ids:** REQ-DX-146 (the kernel's census under REQ-KRN-224, REQ-ARCH-917 and REQ-SCOPE-301, T26's ids)
- **Spec:** §12.6 (REQ-DX-146, the `Assembly` hub and binders, U1:1395); §9.6 (the kernel as an optional composition); U1 §5.4 (U1:688–713, F13); K7 §3.3 and AC-A5; `package-graph.csv` row 33 (`kernel`: `contracts;budget;context;tools`)

## Context

SD-145 is T90's: the kernel binder and the kernel's census entry. T12 put `Assembly` in `contracts` (ADR-064), T26 put the census in `compose` (ADR-123), and T51 landed the kernel without its census (D-T51-5). U1 §5.4 sketches the binders: `contextFromAssembly`, `toolsFromAssembly`, `validatorsFromAssembly`, `withRequestChain`, and `createKernelFromAssembly(plan, a, env)`.

T90's size checkpoint cut the ticket at the seam between the composition closure and the acceptance records. Coordinator ruling 1 for T90 of 2026-11-27 (`docs/planning/work/_coordinator/2026-11-27-T90-ruling-1.txt`, SHA256 ac7af910983302172d8e545491d7199c7ba7f3838fd9fc88cbd1cd52fcbf5508) keeps D1 and D2 here and moves D3, D4, AC7, AC6's other rows and REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308 to the T90b insert (row 91b). It accepted two facts found before any code:

1. **The census cannot import compose.** The kernel's graph row has no `compose` edge. The graph gate reads every import in `packages/kernel/test/`, type-only and dynamic ones included (`tooling/scan/imports.mjs`), and refuses a `@heniochos/compose` import there (`undeclared-heniochos-import`, `r0.edge-not-in-graph`; `tooling/graph/isolation.mjs`). A non-literal dynamic import fails `non-literal-import`.
2. **The binder's form.** The kernel reads only its own slots, and takes the completion gate's composition hooks.

## Decision

1. **`createKernelFromAssembly(binding, assembly, deps)`** (`packages/kernel/src/assembly.ts`).
   - `binding` is the run's `PlanBinding`, and `assembly` is `contracts`' `Assembly`. An assembly whose `planDigest` is not the binding's is refused `digest_mismatch`.
   - It reads only the kernel's five slots: the control strategy, the three decisions and the outcome observers. An unfilled decision keeps the kernel's default (`defaultSeams`). The observers run in plan order behind one `afterOutcome`. A missing strategy is refused `seam_missing`, as `createKernel` refuses one.
   - `deps` (`AssemblyDeps`) is `KernelDeps` without `strategy` and `seams`, plus three members:
     - `definition`: the definition members no slot carries. Its strategy binding is checked against the slot's filler at admission, as `createKernel` checks it.
     - `producers`: added to `KERNEL_PRODUCERS` on every run's header, once each.
     - `opened(writer)`: handed each run's writer when its header commits. A throwing hook is the hook's fault, and the run goes on.
   - `completion` passes through unchanged as `KernelDeps.completion`.
   - Every other slot's object reaches the kernel injected. The kernel gains no dependency and imports no `context`, `model`, `verify`, `strategies`, `sandbox`, `ledger`, `evals` or `tools-mcp` module for it.
2. **The part binders.** Each slot owner reads only its own slots, once, and does no I/O:
   - `contextFromAssembly(a)`: the `context/assemble@1` filler (the part's `assemble` when none is bound), the `context/compact@1` strategies and the `context/notice@1` providers.
   - `toolsFromAssembly(a)`: the `tools/provider@1` fillers (`ToolSource`s) in one registry through `createToolRegistry`, which may refuse; the `tools/args@1` chain over a `ProposedCall`; and the `tools/output@1` filler (`ToolOutputStrategy`, the part's `present` when none is bound).
   - `withRequestChain(model, a)`: the client with the `model/request@1` chain in front of each stream. The chain is read once, and runs only when a stream is pulled. `capabilities` and `estimate` are the client's own, over the request as given.
   - `validatorsFromAssembly(a)`: the `verify/validator@1` fillers.
   - `instructionsFromAssembly(a)`: the `instructions/source@1` fillers (`BoundInstructions`).
3. **The static check** (`tooling/test/binders.test.mjs`). Each binder module may import only `contracts` and its own package's modules. Its top level runs nothing. It names no ambient global, makes no dynamic import and constructs nothing but a thrown error. The binder never awaits, and touches its assembly only through `slot`, `chain` and `planDigest`. Six seeded mutants each fail. A walk over every package's `src` finds `Assembly` declared only in `packages/contracts/src/compose/seams.ts`.
4. **The census injects compose.** `tooling/kits/census.mjs`'s child now calls `census.run(compose)`, with the built compose module. That is additive: a census that ignores the argument, as T26's synthetic one does, runs as before. `packages/kernel/test/census.ts` types the compose surface it uses (`toPlan`, `createPlanBinder`, `runCensus`) structurally and imports none of it. T8's graph rules are unchanged.
   - **This corrects ADR-123.** ADR-123's Decision reads "The two consumers, `kernel` (T90) and `sdk` (T94), already depend on `compose`". That holds for `sdk` only: `kernel`'s row has no `compose` edge. ADR-123 is not edited (BM-ADR-01).
5. **The kernel's census.** Its plan fills seven slots:
   - the kernel's five slots;
   - the two required slots its composition reads, `context/assemble@1` (rendered as the step's messages) and `tools/output@1` (read through `toolsFromAssembly` by a tools plane).

   Every instance is `silent`, because each filler is pure and the kernel records what it decides. Each has an oracle over the run's kinds. The run binds `decide`, `budget` and `model`, and drives `createKernelFromAssembly` over a model error, a retry, a tool call and a yielded turn.
   - Its stand-ins are of `contracts` types. The guard asks the run's meter before each model call, as budget's does. testkit's fake ledger records the run.
   - The run's `sink` is bound outside the census's seams, because the kernel appends through its ledger's writer and never through `RunEnv.sink` (ADR-193). That is a REC.2 reading.
   - The registered entries are `createKernel` (part), `defaultSeams` (hook) and `mangle` (tool). Each has a production call site reachable from `src/index.ts`.

   The census passes, and all ten mutants fail: seven slots and three seams. `krn-224.composition-census` now runs it. D-T51-5 is closed.

## Consequences

- **What T90b builds on** (ruling 1, the seam): `createKernelFromAssembly` and `AssemblyDeps`, the five part binders, the kernel's census (`packages/kernel/test/census.ts`, `census.run(compose)`) and the kernel docs page's binder section. T90b supplies the acceptance fixtures (AC3, AC4) over T90a's `any` strategies, the vector-index check (AC5), AC7's Linux record and the leg rows of REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308.
- **What T94 still owes** (D-T87a-6, D-T89-5):
  - binding `completion` to `verify`'s gate on the composed run, with its validator from `validatorsFromAssembly`, `head`, the run's ledger reader as `history`, and the run's clock;
  - `producers: [{ part: "effects" }]`;
  - an `opened` hook that gives the run's effect gate and the validator's sandbox recorder the writer, never the part sink;
  - `KERNEL_PRODUCERS` and the writer hand-off on a resumed run's takeover, which goes through the resume binding and not through `createRun`;
  - the held decision through `escalate` on the composed run.
- **Versions.** All are breaking-sized only where the gate said so, and the lockfile is unchanged.
  - Additive: `kernel` 0.7.1, `tools` 0.4.1, `context` 0.6.2, `verify` 0.4.1 and `instructions` 0.2.2. No range moves.
  - `model` 0.5.0 is breaking-sized. Its API report carries `WIRE_VERSION`'s literal, which follows the package version, so any `model` bump changes that signature. `model-aisdk`'s `model` peer range is `^0.5.0`.
- **For REC.2:**
  - `model/request@1` runs after the kernel's `prepareRequest` and the guard's estimate, so the estimate is over the unchained request.
  - The kernel's `MessageProjection` is synchronous while `context`'s `assemble` is asynchronous. Binding one to the other on the composed run is T94's.
  - A data filler (a `ToolSource`, a `BoundInstructions`) gets no call that compose's census counts. So a census can exercise only callable fillers in those slots.
  - The kernel's run requires a `sink` it never calls.

## Alternatives considered

- **The kernel importing the `context` and `tools` binders.** Both parts are in the kernel's row, but `context` is not a declared dependency, so the lockfile would change. It would also make the kernel read other parts' slots, which U1's table leaves to their owners.
- **A census devDependency exception in the graph rules.** It would change T8's rules for one test file. Injection keeps the rules as they are.
- **`createKernelFromAssembly(plan: ResolvedPlan, a, env)`, as U1 sketches it.** The contract and START name T12's `PlanBinding`. `env` stays `start`'s argument, as `createKernel` takes it.
- **Writing the extra producers into `KERNEL_PRODUCERS`.** Every kernel run would then carry `effects`, whether or not its composition binds an effect gate.

## Revisit trigger

Reopen when T94's composed run finds a binder that must read another part's slot, or a validation record that reaches the run only through the part sink while the completion section is open. Reopen when a second composition without a `compose` edge needs more than compose injected into its census.
