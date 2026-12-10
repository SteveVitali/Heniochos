# ADR-370: The reference agent's call map, its `engine/feature_unavailable` refusal and the operation declarations (SD-166)

- **Status:** Accepted
- **Date:** 2026-12-09
- **Ticket:** T95a
- **Requirement ids:** REQ-DX-301 (spec :4098; Appendix A :5271), stamped whole at this ticket. REQ-DX-302 (spec :4099; Appendix A :5272), partial here: its declarations land here (AC2), and its stamp moves whole to T95a.1 with AC3 (decision 10).
- **Spec:** §12.1's REQ-DX-301 (U2:723) and REQ-DX-302 (U2:724); U2 §3.3 (the operations and their tiers), §3.4 (the call map) and §3.5's state diagram; Amendment 1's HOST-01q and INJ-02i. Amends ADR-367 decisions 5 and 6. Cites, never amends: ADR-256 and ADR-262 (the engine registry, receipts and the four mutation classes), ADR-161 (the Resumer's refusals, park and unpark), ADR-261 (`runs/resume` and `runs/unpark`), ADR-307 (the composed run's resume), ADR-311 (the composed engine's handlers), ADR-325 (governance on the composition), ADR-339 (the parked cancel), ADR-357 (the durable run receipt) and ADR-369 (the package's two peers).
- **Consumers:**
  - T95a.1, the run-time insert after this ticket: the resume and unpark declarations, `requestFlow`'s resume and unpark flows and `test/flow-support.ts`, for AC3 over the composed world (decision 10);
  - T95b: the `diff` declaration over `runs/events` and `content/read`, and the map's `sessions`, `diff` and `diff-workspace` entries;
  - T95c: the map and the registered commands as the package's command surface;
  - T96: the `headless` entry, and the `resume` flow its AC4 calls;
  - T110: the interactive flows (`start`, `explain`, `follow-up`, `close`) and the `approve` entry;
  - T101 and T121: HOST-01q's refused flow (D-T95a-1);
  - T103 and T121: INJ-02i's resume and unpark through the CLI, through T95a.1;
  - REC.2: decision 11.

## Context

T95a is the first of T95's three run-time inserts (the coordinator's ruling 1 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-1.txt`, SHA256 ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3). It takes SD-166's call map and refusal (REQ-DX-301) and REQ-DX-302's C0 slice: resume, unpark, diff, fork and idle activation declared by tier, authority, idempotency and recovery before the flow ships.

T95 left a started engine whose command tree was frozen data with no registration point (ADR-367 decision 6). No flow was mapped to a public method, nothing refused an unavailable flow by name, and resume and unpark had engine methods with no declared operation.

The contract's checkpoint 1 measured 1,130 changed lines against its stop at about 1,074. The coordinator's ruling 1 for T95a (`docs/planning/work/_coordinator/2026-12-09-T95a-ruling-1.txt`, SHA256 6e8b29e218b9ec6935df6c614c2b0232ccbd7799c1e677c993217455e777382c) closes the ticket as built. It moves the composed world, and the resume and unpark flows run over it (AC3), to a new insert, T95a.1.

## Decision

1. **The map is one table.** `FLOWS` (`src/call-map.ts`) is frozen data, one record per flow, in U2 §3.4's order.
   - **Each record** has `flow` (its command's name), `row` (the U2 row, or the T95 note that binds it), `methods` (registry names), an optional `capability` (what C0 serves no method for), an optional `governance` call, `tier` (`inProcess`, `wire`), an optional `owner`, and optional `operations` (the declarations, decision 3).
   - **Three U2 rows are split by operation,** each part being one declared operation with its own command: Resume / unpark into `resume` and `unpark`; Diff into `diff` (`recorded-effects`) and `diff-workspace` (`workspace-current`); ACP agent into `acp` (the `expose` adapter) and `idle` (`activation: await_input`). The other multi-verb rows stay one record each, since their surfaces are other tickets'.
   - **The table:**

   | flow | methods | capability or call | tier (in process / wire) | owner |
   |---|---|---|---|---|
   | start | `runs/start`, `runs/subscribe`, `content/read` | | C0 / C1 | T110 |
   | explain | `server/discover`, `runs/get`, `runs/events` | | C0 / C1 | T110 |
   | follow-up | `runs/send` | | C0 / C1 | T110 |
   | sessions | `runs/list`, `runs/get`, `runs/events`, `runs/subscribe`, `content/read` | | C0 / C1 | T95b |
   | close | `runs/close`, `runs/cancel` | | C0 / C1 | T110 |
   | resume | `runs/get`, `runs/resume` | | C0 / C1 | |
   | unpark | `runs/get`, `runs/unpark` | | C0 / C1 | |
   | fork | `runs/subscribe` | `runs.fork` | C1 / C2 | |
   | approve | `approvals/list`, `approvals/watch`, `content/read`, `approvals/answer` | | C0 / C1 | T110 |
   | diff | `runs/events`, `content/read` | | C0 / C1 | T95b |
   | diff-workspace | `content/read` | `runs/diff (workspace-current)` | C0 / C1 | T95b |
   | headless | `runs/start`, `runs/get`, `runs/subscribe`, `runs/events`, `content/export` | | C0 / C1 | T96 |
   | acp | `runs/send`, `runs/subscribe`, `approvals/list`, `approvals/answer` | `expose` | C1 / C1 | |
   | idle | `runs/start` | `activation: await_input` | C1 / C1 | |
   | serve | | `server` | C1 / C1 | |
   | research | `runs/get`, `runs/list`, `runs/events`, `content/read` | the research definition | C1 / C1 | |
   | notifications | | `server.sinks` | C1 / C1 | |
   | export | `content/export` | | C0 / C1 | |
   | retention | | `governance.override` | C0 / C1 | |
   | hold | | `governance.holdRestored` | C0 / C1 | |
   | release | | `governance.releaseHold` | C0 / C1 | |
   | erase | | `erasure.erase` | C0 / C1 | |
   | resume-approvals | `runs/get`, `runs/resume`, `approvals/list` | | C0 / C1 | |
   | resume-mcp | `runs/get`, `runs/resume` | | C0 / C1 | |

   Every wire tier is C1 or later, as `MethodSpec.tier`'s own text gives it ("every wire binding is C1"); `runs/resume` and `runs/unpark` are rpc-only there. The test reads `contractsEngine.ENGINE_METHODS` and finds every named method registered, and every C0 flow's methods at C0 by `MethodSpec.tier`.
2. **The C0 gaps a flow meets,** each mapped to the C0 methods and `sdk` exports that serve it:
   - **start's `definitions.validate/put/get`:** C0 has no definitions method. The engine stores each shipped definition under its tag at every start (`LiveRuns.definitions`), `compileDefinition` validated it at `createReferenceEngine`, and a run starts by tag through `runs/start`;
   - **explain's `definitions.get`:** served by T95's `DefinitionEntry` and the `definitions` leaves, with the run's plan and envelope references read through `runs/get` and `runs/events`;
   - **close's detach:** no method. It closes the subscription or the `ReferenceConnection`, and never calls `runs/cancel`;
   - **diff's `workspace-current`:** C0 has no `runs/diff` (gap MAP-MS G1, whose ADR is T95b's), so its refusal names the missing method, not a later tier;
   - **the governance flows:** C0 has no engine method, so each calls the started composition's governance module or erase coordinator (decision 7);
   - **export:** the reference engine configures no export destination, so the kernel refuses every export `export_unconfigured` before its release. The flow therefore checks first that the selection names one run's erasure scope, as the release's plaintext take does, refusing `bounds_exceeded` at `["selection"]` before any call;
   - **the two resume cases T95's notes bind:** a run with pending approvals resumes through `runs/resume`, whose engine passes them through `resumeApprovals` (`approvals/list` reads them); a resume whose configuration names a required MCP server is refused by the engine before its takeover (`unsupported_requirement`, ADR-336). Both are listed only: the `resume` flow serves them.
3. **The declarations.** `OperationDeclaration` has four parts:
   - `tier`;
   - `authority`;
   - `idempotency`: `key` (`operationId` or `none`), `precondition` (`expectedHead` or `none`) and `receipt` (`engine-life`, `durable` or `none`);
   - `recovery`: `classes`, `refusals`, and `unknown`, either `records-then-same-operation` or `none`.

   As built:
   - **`runs/resume` and `runs/unpark`:**
     - tier C0 / C1, authority `run.control`;
     - keyed by `operationId` at `expectedHead`, with a receipt for one engine's life (T94n.7);
     - recovery: the four `MUTATION_CLASSES`, refusals `RESUME_REFUSALS` with `not_found` and `conflict`. An `outcome-unknown` is reconciled by reading the run's records first, then retrying under the original `operationId`, since the receipt is gone after a restart (U2 §3.5).
   - **`runs/get`, `runs/events` and `content/read`:** reads, at C0 / C1, under `run.observe` or `content.read`, with no key, precondition or receipt, and no mutation class.
   - **`content/export`:**
     - `content.export`, keyed by `operationId` with no precondition, and a receipt for one engine's life;
     - refusals `export_unconfigured`, `plaintext_unavailable`, `bounds_exceeded` and `release_required`.
   - **Refused:** fork (C1 in process, C2 on the wire), idle activation (C1) and `workspace-current` (C0, missing `runs/diff`) are declared refused by their capability and carry no operation.
4. **The registration check reads the registry, never a second table.**
   - **The check.** `flowIssues(entry)` validates the entry's methods against the registry's names. It validates each declaration with `contracts`' validator against a schema derived from its method's `MethodSpec`:
     - the four parts required;
     - `tier.inProcess` the method's tier and `tier.wire` C1;
     - `authority` the method's `action`;
     - a mutation keyed by `operationId`, with its `receipt` `engine-life` or `durable`, all four classes and `records-then-same-operation`; a read keyed `none`, with no classes;
     - `precondition` `expectedHead` exactly where the method's params require it.

     Each issue is the validator's typed `Issue` (`required`, `const`, `enum`) at `[flow, "operations", n, …]`, so no refusal code is added.
   - **What registers.** `registerFlows(entries = FLOWS)` registers a flow only with no issue and a declaration: a capability (refused), a governance call, or at least one operation. A flow with no declaration yet is listed only, for its owner's ticket to register: start, explain, follow-up, sessions, close, approve, headless, resume-approvals and resume-mcp. The shipped map registers 15 flows with no issue.
5. **The refusal.** `FlowUnavailable` is a `Refusal` with:
   - `code` `engine/feature_unavailable`, the registry's own error (rpc -32017), so a client of the reference agent and a client of the engine read one refusal;
   - `flow`, `mapping` (`methods`, and `capability` or `governance`), `tier`, and `missing`, the method or capability not served.

   One refusal answers each of these, with no other call:
   - a registered flow naming a capability;
   - a flow that is not registered, which is refused the same way as a missing declaration (an unlisted flow names no mapping, at C1);
   - a declared method that `server/discover` does not list;
   - a read the engine answers with the protocol error `engine/feature_unavailable`;
   - a mutation the engine answers `unavailable`.

   Any other protocol error keeps its own code.
6. **The dispatch.** `requestFlow(host, session, flow, request)` (`src/flows.ts`) reaches the engine only through `host.commands`' registered command for `flow`, that is, its map entry. Its steps, in order:
   - an unregistered flow or a capability is refused;
   - a governance flow makes its call;
   - an export checks its bound;
   - a served flow reads `server/discover` once, then runs its operations over the Session, the schema-defined client.
   - **resume and unpark** read the head through `runs/get` and call `runs/resume` or `runs/unpark` at it, under the caller's `operationId`, with unpark's `reason`. Neither calls the other.
   - **diff** reads `runs/events`.

   The no-fallback trace is a recording Session (`test/flow-support.ts`). For fork, idle activation, serve, `workspace-current` and an unlisted flow over the real started engine, it shows no call at all, with the store's system stream, the runs list and the world's files unchanged. The fallback mutant (a refused fork answered by a `runs/start` of a copy) fails that check.

   **The evidence,** under `packages/reference-agent/test/`:
   - `call-map.test.ts` (AC1): the map against the registry, the refusals with their trace, the fixture engine's three forms, the governance and export cases, and the fallback and unlisted-method mutants;
   - `operations.test.ts` (AC2): the declarations and their eight mutants;
   - `commands.test.ts` and `scan.test.ts` (AC4): T95's two pins, extended.
7. **ADR-367 decision 5, amended: the started engine's governance calls.** `ReferenceEngine` now extends `FlowHost`: `governance()` and `erasure()` answer the started composition's governance module and erase coordinator, which `referenceOf` held alone. Its `commands` holds the registered flows. At C0, through the owner's session, each governance flow is refused before any record:
   - a retention change `method_not_found`;
   - a hold `seam_missing`, since the reference engine gives no restore sources;
   - a release `hold_missing`;
   - an erase `forbidden` (ADR-325 decision 5).
8. **ADR-367 decision 6, amended: the registration point.**
   - `CommandNode` gains an optional `flow`, the registered flow's map entry.
   - `commandTree(entries, flows = [])` adds one leaf per registered flow after `start` and `definitions`, in the map's order: `resume`, `unpark`, `fork`, `diff`, `diff-workspace`, `acp`, `idle`, `serve`, `research`, `notifications`, `export`, `retention`, `hold`, `release` and `erase`.
   - T95's shape pin (`test/commands.test.ts`) and its scan's file and import lists (`test/scan.test.ts`) are extended by exactly these additions, with every rule unchanged.
   - The tree still calls nothing.
9. **Versions and the boundary.**
   - `reference-agent` moves from 0.1.0 to 0.2.0, as `pnpm semver` requires for the changed signatures (`CommandNode`, `commandTree`, `ReferenceEngine`). No other package moves.
   - The manifest keeps its two peers and their dev links (ADR-369). No `testkit` edge is taken, and `pnpm-lock.yaml` is unmoved.
   - The composition census is unchanged: `reference-agent` stays pending at krn-224, with no `test/census.ts`.
10. **Moved to T95a.1 by ruling 1 for T95a.**
    - **What moves:** the composed world, and the resume and unpark flows run over it, in INJ-02i's order (AC3 and its two mutants). With them go D-T95a-2 (REQ-DX-302's INJ-02i leg), the choice of the composed world's fake exec and probe, and REQ-DX-302's whole stamp.
    - **The parking form is unprototyped,** and is the risk T95a.1 carries. A graceful drain while a model request is held writes `ledger.step.closed` and `ledger.turn.closed`, both progress facts under the Resumer's guard, so that drain never parks the run.
    - **The two forms the worker named:**
      - INJ-02i's restart form, with each restart's resume hand-over held so the stop lands before any step opens, and the fifth start-up sweep parking the run;
      - five `resumeComposedRun` takeovers in `sdk`'s test form, each stopped at once, over the composition `reference`'s wrapper captures.

      If neither parks the run through public exports only, that is T95a.1's stop.
11. **For REC.2.** No row is opened. The readings: the receipts of `runs/resume`, `runs/unpark` and `content/export` last one engine's life (T94n.7), so their declared recovery reads the run's records first; the reference engine configures no export destination, so every export through it is refused at C0, as T95's notes give.

## Consequences

- A later ticket registers a flow by adding its declarations to its `FLOWS` record. The registry check refuses a declaration that drifts from `MethodSpec`, so a registry change fails registration until the map agrees.
- A flow's command reaches the engine only through `requestFlow`, so a new flow adds no private path.
- The governance flows become usable only with C1's `data` namespace. Until then the composition refuses them, and the map does not.
- AC3 is not met here. Until T95a.1 lands, resume and unpark are declared and dispatched, and shown against a fixture engine, but are not run against a parked composed run.

## Alternatives considered

- **Separate modules for the map and the declarations.** Rejected: one table means a flow cannot register without its mapping, and a refused flow and a missing declaration fail the same way.
- **Typing the authority and tier from the registry, with no declared values.** Rejected: REQ-DX-302 asks for the declaration to state them. Checking the stated values against `MethodSpec` catches drift both ways.
- **A local refusal code.** Rejected: the registry's `engine/feature_unavailable` is the one code both clients read, and no code is added.
- **Answering an export of several runs by calling the engine.** Rejected: the reference engine's unconfigured destination is refused first, so the one-scope bound would never show. The flow's check happens before any call, and appends nothing.
- **Building the composed world here.** Rejected by ruling 1 for T95a, for the checkpoint and the unprototyped parking form.

## Revisit trigger

Reopen this decision when:
- a C1 or C2 slice adds `runs/fork`, `runs/diff`, idle activation, the `server` methods or the `data` namespace to the registry;
- `MethodSpec` gains a field a declaration should state;
- T95a.1's parking form needs a change to the declarations or the dispatch;
- REC.2 rules on the receipts' lifetime.
