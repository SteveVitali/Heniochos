# ADR-099: The bare loop, the seam fakes and the plain-library adoption check live in `testkit`

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T18
- **Requirement ids:** REQ-POS-1305, REQ-KRN-200 (SD-047)
- **Spec:** §2.3 (the standalone-required set, adoption stories and the kit rule); §4.4 (kits: the hand-rolled loop as the reference adopter); §4.2 (standalone adoption); K7 Part K7-D (K7:934–1106; the `BareLoop` sketch at §6.3, stage S2 at §6.4); K7:1288 (REQ-KRN-200); P11:693 (REQ-POS-1305)

## Context

The spec names a hand-rolled loop of about 100 lines, with no kernel, as the reference adopter for the standalone-required kits and the `context` kit (REQ-POS-1305). K7 sketches the loop as a `BareLoop` with `model`, `tools`, `attach` hooks and `run(task, limits)`, and puts it in `testkit` together with in-memory implementations of any seam outside a part's declared dependencies (stage S2). REQ-KRN-200 asks that every part be a plain library: its constructor receives the `contracts` seam objects it needs and its typed configuration, with no registry, container, context object, environment variable or global lookup. The kits (T19), the part tickets, the R9 example runner (D-T8-3) and LV-09's hand-rolled adopter (T118) all need the loop, the fakes and a reusable check for that rule. Three constraints apply:
- the seams are `contracts`' declarations at 0.5.0, and `testkit` must never redeclare one (REQ-ARCH-113);
- results use T17's evidence vocabulary;
- core parts use no ambient async context (ADR-047).

## Decision

- **The loop** is `createBareLoop(config, deps)` in `src/loop.ts`, made by the factory convention.
  - `config` is the run's identities, as JSON data: the model, `maxTokens`, run, account, principal, generation, policy, fence and case.
  - `deps` holds seven seams (`model`, `sink`, `reader`, `exec`, `decisions`, `meter` and `scorer`), plus the attachment and the ambient clock and ids.
  - It imports only `contracts` entry points (`.`, `./run`, `./model`, `./compute`, `./authority` and `./measurement`), and never `./compose`.
  - On each step it offers the request to the hooks and reserves one model call (`model_calls: "1"`). It then streams the model, settles the reservation and appends the step as `_app.model.completed` and `_app.tool.completed` events.
  - Each tool call becomes a `ProposedEffect` that the `DecisionPoint` decides. Only a permit runs it, with its `Authorization`.
  - The run's outcome is one of T5's five values, appended as `_app.run.ended`. The run is then read back through the `LedgerReader` and scored by the `Scorer`.
- **Its size** is measured as the lines spanned by its top-level statements other than imports, interfaces and type aliases: 94 lines at landing, in a 182-line module. The public types (`LoopSeams`, `LoopTool`, `LoopHooks`, `LoopAttachment`, `BareLoopConfig`, `LoopResult`, `BareLoop`) are its contract and are counted apart. A test holds the implementation to 110 lines ("about 100").
- **Deviations from K7 §6.3's sketch** (recorded here for REC.2):
  - The loop is made by `createBareLoop(config, deps)`, so it follows the factory convention like every part. K7 shows an object literal.
  - `run` returns `LoopResult` (outcome, steps, terminal event reference and score), not a bare `RunOutcome`. The kits need the terminal reference and the score.
  - A tool is a `LoopTool` that names the `CapabilityRequirement` it asks the decision point for. K7 shows a bare function, which gives the decision point nothing to decide on.
  - The `attach` hooks are K7's five, and `onEnd` receives the `LoopResult`.
- **The fakes** are in `src/fakes.ts`. Each is made by `createFakeX(config, deps)`, typed by its `contracts` declaration, and deterministic under the injected clock, ids and randomness:
  - `createFakeLedger`: `EventSink` and `LedgerReader`. A group commits whole; a bad kind, an empty group or another scope refuses. Events are recorded as `reported` from an `offline` placement.
  - `createFakeModel`: replays scripted turns, with exactly one terminal event per stream. Usage and cost are explicit unknowns (`unsupported`), and unknown capabilities refuse.
  - `createFakeExec`: an emulated workspace (`isolation: "emulated"`) with a built-in `echo`. A stale fence refuses, and a write checks its pre-image.
  - `createFakeDecisionPoint`: permits or asks by requirement kind, and denies by default.
  - `createFakeBudget`: reserves within integer allocations, refusing `budget_exhausted` past them. A repeated operation returns its first outcome. Settling commits the whole reservation, because the fake proves no capacity unused. Transfer, accounting advance and correction refuse with `fake_unsupported`; T36 owns the real meter.
  - `createFakeScorer`: scores a run by its case's verdict after reading the terminal event. A missing event or verdict is `not-scorable`, with codes from the registered `outcome.not-scorable-reason@1` domain. A failed read is `errored`.

  Fake records name schema ids under `heniochos/testkit/` (T17's precedent). Keyed digests use one fixed, public 32-byte key, which seals nothing.
- **Deterministic sources** (`steppedClock`, `sequentialIds`, `seededRandom`: Mulberry32) and **`createLoopFixture`** (the six fakes wired for one synthetic run, its clock at the Unix epoch) are exported for kits, examples and tests. T20's fixtures, oracles and timing record extend them; they do not replace them.
- **The adoption check** is `checkPlainLibrary(construct, config, deps)` in `src/adoption.ts`. It returns `passed` or `failed` (T17's `EvidenceOutcome`), a reason, and findings that name a lookup and its location, never a value. It constructs the part once. `config` must be I-JSON, and each `deps` member an object or a function. The five lookups are made operational as follows:
  - `environment-variable`: a read of `process.env`.
  - `global`: a read of a non-built-in global name, present or absent. Present names are trapped as accessors; absent ones through a proxy on the global object's prototype. Node's enumerable built-ins are listed.
  - `registry`: `Symbol.for`, or a symbol-keyed global slot.
  - `container`: a collaborator resolved by calling an injected object.
  - `context-object`: a collaborator read from a member of an injected object.

  A collaborator is an object with methods that is not a promise, an array or a byte view. Reading data from a seam and calling a seam for data stay allowed. Every trap is removed before the check returns. Ambient async context is not trapped, because the graph rules refuse it statically in every core part (REQ-DX-121).
- **The module-load probe** for AC1 is a `testkit` test. It registers a `load` hook in a fresh process, runs the loop over the fixture, and refuses any module of the kernel, `compose` or a composition package (from `package-graph.csv`), and `async_hooks` or `diagnostics_channel`. A planted module checks the probe itself. T19's S2 stage may promote the probe into the kit runner.

## Consequences

- Every standalone-required kit (T19 and the part tickets), the R9 runner (ADR-100) and LV-09's adopter (T118) share one loop and one set of fakes. A part ticket supplies its own implementation in place of the matching fake.
- `testkit`'s public surface grows. It stays a core part with `contracts` as its only graph dependency.
- The fakes refuse what they do not model rather than approximate it, so a kit that needs a transfer or an accounting advance waits for T36 or extends the fake.
- The adoption check sees what crosses into a part at construction. A collaborator that a module keeps in its own scope can only be filled by an import-time effect, and the import probe and the static rule refuse those (spec §2.4 invariant 5).

## Alternatives considered

- **The loop in `contracts`.** It would put behaviour and I/O-shaped orchestration in the inert package (REQ-DX-113).
- **One fake per method, or a mocking library.** These would not be typed by the seam declarations, and `testkit` admits no third-party runtime dependency.
- **The adoption check as a static scan only.** It would miss a lookup through an injected container or context object, and an environment read reached through a computed key.
- **Counting the whole module against "about 100 lines".** The public types are the contract the kits compile against, not the loop's logic. Splitting them into another module only to meet a count would add an import the AC rules out.

## Revisit trigger

- T19 lands the stage runner and S2: decide whether the module-load probe moves into `testkit`'s source.
- T36 lands the real meter, or a kit needs transfers or accounting advances from the fake.
- The spec or R2 names the `_app.*` extension convention differently.
- The loop's implementation passes 110 lines.
