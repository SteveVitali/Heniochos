# ADR-301: The composed coding run's start

- **Status:** Accepted
- **Date:** 2026-11-30
- **Ticket:** T94c
- **Requirement ids:** REQ-DX-110, as a part: the composed coding run's start, its admission and its completion gate, as `sdk` assembly code adding no mechanism. It binds REQ-RUN-216 for `tests-pass` (T21's; D-T21-1).
- **Spec:** §3.2 and §12.6 (REQ-DX-110), §5.1 (REQ-RUN-216, spec:1501); S2 §4.8 (S2:535–552). Builds on ADR-296 (decisions 3, 4, 7, 10), ADR-297 (decisions 3, 5, 9), ADR-298 and ADR-299 (decisions 2, 6, 7, 10–13); ADR-287 (the binder), ADR-288 (K1's `any`), ADR-283 (the completion gate's binding), ADR-185 (materialisation) and ADR-176 (the sandbox core).

## Context

T94 ruling 1 gave T94c "the composed coding run's start", and T94 ruling 2 (item 1) added the instance producers. The coordinator's ruling 0 for T94c cut T94c's routed scope in three, and its ruling 1 applied review round 1, with D-T56-5's selection clause, the cut order and the in-place schema edit. The worker's plan check sized the kept scope at about 2,120 raw, so worker ruling 1 (`2026-11-30-T94c-worker-ruling-1.txt`, SHA256 `100ed17e1442517fe4d923563527eee53b981e5cfa0533dbc7b8f15ba602f6dc`) took both cuts to T94d. Worker ruling 2 (`2026-11-30-T94c-worker-ruling-2.txt`, SHA256 `3597fed36b69df4723c12fa06e700a1656191728d4df25287d95bfe2803402c1`) lifted the stop rule for one `SandboxHandle` member (decision 9). The rulings' paths and SHA256s are in the run ledger, `docs/build/runs/T94c.md`.

## Decision

1. **The start function is `startComposedRun(request, deps)`** (`sdk/src/defaults/composed-run.ts`), assembly code in ADR-296 decision 3's `ASSEMBLY` set, with its types `ComposedRunRequest`, `ComposedRunSeams`, `ComposedRunDeps` and `ComposedRun`. It:
   - compiles the definition through `compileDefinition` with `host.implDigests(kinds)` (ADR-299 decision 7), so the plan is `identified: true` when every owning package's `dist/` reads, and `identified: false`, with the unread names, otherwise. The composition does not refuse an unidentified plan: it starts, and the plan records it (for REC.2);
   - binds the plan through compose's `createPlanBinder` and assembles it with `definitionComponents`' fillers. verify's test command is the real validator. `tools` and `instructions` are listed stand-ins (decision 12);
   - builds the kernel through `createKernelFromAssembly`, and starts the run over the scope's SQLite store, the `store()` field.
2. **The plan store** is the composition's in-process store of each run's canonical plan text by its digest (`planStore`, `run-parts.ts`). Its `ContentRef` re-spells the plan digest under the store's scope, as compose's own fixtures do. A durable plan store, which a resume reads, is T94f's (with the resume binding).
3. **The run's command handle** (`placementHandle`, `run-parts.ts`) is `env.exec` from the start. Its `placement` is the request's placement id. Until admission has taken the run's `RunAuthority`, every call refuses `not_admitted`. After it, the handle compiles the placement's profile from `RunAuthority.compile()`, admits it on the run's sandbox core once, and dispatches to the core's handle. No kernel change was needed.
4. **The instance producers** (REQ-RUN-216's composed binding; T94 ruling 2, item 1).
   - The header gets one `{ part, instance, version }` for each non-silent instance of the compiled plan, through T90's binder option `producers`. The part is the instance's slot owner, and the version is the instance's `identity.version`. On the reference agent they are `compact`'s (`context`), `instructions`' and `tests-pass`'s (`verify`).
   - **`ledgerOf`'s precedence** (the coordinator's ruling 0 for T94c, point 3): a composition producer that names an instance is placed before the kernel's part-only producer of the same part. Every other order is kept. This amends ADR-287's binder by that precedence only. The kernel's test holds it red first (`kernel/test/binder.test.ts`). The kernel has no `ledger` edge, so that test holds the producer list handed to `createRun`, and `sdk`'s test holds the attribution over SQLite.
   - **Rejected: an `sdk` wrapper that reorders the header's producers inside the ledger seam.** §12.6 makes any hook `sdk` needs a typed public seam, so the wrapper would be `sdk` mechanism.
   - **One non-silent instance per part.** Attribution is by part, so a plan with two non-silent instances of one part is refused `producer_ambiguous` before it starts (for REC.2). The reference agent, A1, A3 and the conversation definition meet the rule.
   - `compact`'s and `instructions`' kinds land with T94g's bindings (D-T75-3, D-T66-5), and the census over all three is T94i's.
5. **The admission** (`runAdmission`, `run-admission.ts`; D-T49-4; D-T90a-2's admission clause).
   - The seam builds one `createAuthority` per run, because neither `deps.header` nor `deps.append` carries a run id.
   - **Its config** is the host's `AuthorityConfig`: `policies` (`readPolicyFiles`' `policies` over `CompositionRoots.policyFiles`), `roots` (the custody and keystore roots), `broker` and `operator`, all from `ComposedRunDeps.authority`.
   - **Its deps:** `store` is the scope; `ids` is the ambient ids; `identity` is the host's `LocalIdentity` (authority's `bootstrapLocalIdentity`), so `policyDigests` names the operator layer; and `append` appends a mid-run grant change through the handed writer. `egress` is egress's `checkEnforceability` over `BROKER_ENFORCEMENT`. No `hitl` is bound, because `CODING_MODE` names no approval wait.
   - **The `RunAdmission`** carries the run's id and facts, its definition and repository layers, its one `exec` placement, and the definition's `mode` as `selection` (D-T56-5's selection clause). Its `backend` is a factory over `sandbox(request)`, given the request's `run`, `mode`, the recorder's `sink`, the `record` of decision 7 and the deferring guard of decision 6.
   - **The order:**
     1. The kernel calls `admit` before its header. Authority probes the backend, and the seam keeps each probe report as the probes pass through the wrapped provider. These are the answer's probe reports, read before `RunAuthority` exists.
     2. Authority calls `deps.header` with `authority.grants.bound`, and the seam answers `admitted` from inside it, with those reports and that body.
     3. The kernel commits the header group, and `recorded` settles `deps.header` with the committed record.
     4. Authority's `admit` then returns the run's `RunAuthority`.
   - A refusal before the header is authority's, by its K1 cause. A test holds that admission answers within one bounded wait.
6. **The decision point is cut to T94d** (worker ruling 1, cut 2). A listed stand-in decide port, `ComposedRunSeams.decide`, takes its place, naming T94d:
   - its `point` is the run's `env.decide` and the effect gate's `decide`, with its `drafts` as `decisionDrafts`;
   - its `guard` stands behind the sandbox core's `authorizations`, through a deferring guard that answers `absent` until `RunAuthority` is taken and defers to the stand-in after.
   The effect gate's permits are kept per effect ordinal, and the validator's command carries the authorization its own effect was minted, stamped as T64a's permit handle stamps a tool call's (verify's test command sends none).
7. **The recorder** (`runRecorder`, `run-records.ts`; D-T46-7).
   - **The map from fact to kind:**
     - an admission is `sandbox.probe.recorded`;
     - a placement's reference is `sandbox.session.created` (sandbox's draft builders);
     - a materialised workspace is `sandbox.workspace.materialized`;
     - a refused weakening is authority's `authority.decision.recorded` deny with the refusal's code (`weakeningDecisionDraft`, D-T31-4's form). It goes through the run's handed writer, never the part sink, which takes only the sandbox's own kinds. `sandbox.weaken` is a `capability@2` value, not a kind.
   - **The switch:** the sandbox's kinds, and the fence recorder's, go through the run's part sink, except while the completion section (`beforeFinish`, `admit`) is open, when they go through the writer `opened` handed over (D-T87a-6).
   - **The two bodies against S2 §4.8:**
     - `heniochos/sandbox-probe-recorded@1` takes S2's "per-dimension result, facts", plus the placement, the backend, its record, the profile and admission digests, the enforcement and the custody section. Its facts are at most 16 short values, a bound S2 leaves open. S2's `netEffective` digest is no C0 local probe fact, so the profile digest stands in for it (for REC.2).
     - `heniochos/sandbox-session-created@1` takes S2's backend, provider id, placement, fence, capabilities digest and isolation (as the admitted enforcement). Size, lifetime, egress attachment and tags are not facts of a C0 local reference, so they are omitted (for REC.2).
     - The derived bounds, 27,571 B and 2,000 B, each fit one store record.
8. **The materialise hook** (`materializeHook`, `run-parts.ts`; D-T48-3's start clause).
   - It opens the placement through `SandboxHandle.open` (decision 9), then calls `materializeWorkspace` through the run's effect gate. Its deps:
     - `prior` reads the run's records: the materialisation intent's ordinal, and the latest fact under the key;
     - `propose` stores the intent as the proposal's arguments, with an `fs.write` requirement on the placement's root;
     - `result` stores the fact's body as content;
     - `record` is the run's recorder;
     - `admission` is the placement's.
   - It runs once, memoised, before the placement's first command, whichever path calls first: the kernel's permit handle or the validator's command. A refusal from `open` or the materialisation holds every command. The resumed-run clause is T94f's.
9. **The seam gap and its member** (worker ruling 2).
   - `materializeWorkspace` keys on the placement's `SandboxSessionRef`, but the core created and recorded that reference only inside the placement's first command. No call opened a placement without a command, so no hook could be bound.
   - `SandboxHandle.open(options?)` now runs the lazy handle's one opening (create, record the reference, set up; or resume an attached one), answers the recorded reference, and runs no command. It shares that opening with the first command.
   - The tests were red first at 99fd78f (`sandbox/test/open.test.ts`: the reference with no command, one create and setup with a later command, resume, `handle_closed`, a create refusal and `not_recorded`).
   - A grep found no `SandboxHandle` implementer outside `sandbox`.
10. **The completion gate** (D-T87a-6's and D-T89-5's start clauses).
    - The kernel's `completion` is `pairCompletionGate(definition, { run, assembly }, inputs)`'s factory. Its inputs:
      - `task` is `bindCodingTask`'s;
      - `limits` is the request's, or verify's defaults;
      - `history` is the run's ledger reader;
      - `clock` is the run's own clock, the kernel's;
      - `snapshot` is the workspace manifest's digest, or the plan digest when no workspace is materialised.
    - The validator's seams are the run's: the effect gate over the handed writer, its own decision context (stand-in, T94f), the run's command handle with the stamped authorization, the placement's fence, its budget admission (stand-in, T94e), and `propose` and `capture` through the run's content writer.
    - `{ part: "effects" }` is among the run's producers. The section wrapper sends the sandbox's records through the handed writer.
11. **The kernel definition values no published data carries at C0,** the closure reserve and the output cap, are request inputs (`ComposedRunRequest.limits`, for REC.2).
12. **The listed stand-ins,** each a `contracts` type, none exported from `sdk` (`ComposedRunSeams` names each):

    | stand-in | insert |
    |---|---|
    | `definitionComponents`' `tools` filler (`codingTools` over the placement) | T94d (D-T69-5) |
    | its `instructions` filler (the set compiled before assembly) | T94g (D-T66-5) |
    | the tools plane, the output check and the registry | T94d (D-T68-5, D-T69-5, D-T69-6, D-T90b-5) |
    | the model route's `identify` and content port, and the call recorder | T94d (D-T44-8) |
    | the guard's journal sink, warn fraction and funding (tests: budget's real guard over its memory journal) | T94e (D-T36-6, D-T77a-1) |
    | the broker's per-run deps and the credential admission (tests mint over stand-in broker deps) | T94e and T94j (D-T59-5) |
    | the decision contexts and the long-HITL check | T94f (D-T56-5) |
    | the decide port (decision 6) | T94d (D-T55-6, D-T87a-6's real-authority clause) |
    | the input port, approvals, timer and resume binding | T94f (D-T65-5, D-T78-4) |
    | the admission bound and the tariff (tests: the conservative bound and a fixture tariff) | T94e |
    | the message projection | T94g (D-T66-5, D-T75-3) |
    | the engine's seams | T94h (D-T77-4) |
    | the sandbox's `fingerprints` | T94e (D-T61-4) |

    **The `sdk` suite's stand-in for `sandbox(request)`** is sandbox's own `createSandbox`, given the request's `record`, `authorizations` and `spawnGuard`, over a test-local `SandboxProvider` on testkit's exec and probe fakes. Its probe reports every custody target unreachable, as the macOS probe does. One case calls the real `sandbox(request)` with off-macOS facts injected, and admission refuses with no command. **The real-backend case is T94d's** (worker ruling 1, cut 1), with D-T61-4's imported-secret refusal.
13. **Versions** (the semver gate, `semver: pass`):
    - `contracts` 0.35.0 (ADR-300);
    - `sandbox` 0.6.0, sized major by `SandboxHandle`'s changed signature (decision 9), with `sdk`'s `sandbox` peer range at `^0.6.0`, its only ranged dependent. `MACOS_BACKEND_VERSION` follows the package version, as `test/macos/surface.test.ts` holds, so it reads `"0.6.0"` and the macOS capability record's version with it;
    - `sdk` 0.2.0, sized major by the new internal declarations in its report, beside five `export-added` (`startComposedRun` and its four types);
    - `compose` 0.4.1 and `kernel` 0.8.1, patch moves for source changes with no API change.
    The lockfile is unchanged.

## Consequences

- The reference coding definition's composed run records `compose.plan.bound` with `compileDefinition`'s digest, and completes `{ required: true, status: "passed" }`. A3 and the conversation definition complete with no gate, all on the one sidecar in turn (ADR-297 decision 3).
- Every `verify.*` verdict carries `tests-pass`'s instance, and every other event a part-only producer.
- The admission, the reference and the materialisation commit before the placement's command runs. A failing recorder places nothing.
- These items land here by T94 rulings 1 and 2, the routing of D-T94-4, and rulings 0 and 1 for T94c (paths and SHA256s in the run ledger and the PR body).

## Alternatives considered

- **`sdk` opening the placement itself through `RunSandbox.provider`.** Rejected: that is core mechanism in `sdk`, and the macOS `resume` needs setup's stored state.
- **Moving the materialise hook to T94d.** Rejected by worker ruling 2: it would move the same gap.
- **Refusing an unidentified plan at start.** Deferred to REC.2: the plan already records `identified: false` with the unread names.

## Revisit trigger

T94d's real decision point and tools plane, T94e's spend and secrets, and T94f's resume each replace their stand-ins here. Also a part with two non-silent instances.
