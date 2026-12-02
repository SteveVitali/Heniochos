# ADR-325: The composed engine's governance and erasure

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94l
- **Requirement ids:** REQ-DX-110, as a part: the composed build's governance and erasure bindings, as `sdk` assembly code adding no mechanism (T94o closes it). Bound, not stamped: REQ-RUN-222, REQ-RUN-225, REQ-RUN-227 and REQ-ARCH-929 (T71's); REQ-PLAT-527, -528, -529, -531 and -533 (T83's); REQ-PLAT-530 (T50's).
- **Spec:** §2.6, §5.1 and §8.5; L6 §6.3 and §6.5; spec §9.6's C0 method rows. Builds on ADR-136 (T31), ADR-189 (T50), ADR-241 to ADR-243 (T71), ADR-275 and ADR-276 (T83), ADR-311 decisions 1, 3, 4 and 8, ADR-323 and ADR-324.

## Context

D-T71-6 and D-T83-3 owe the composition's bindings of T71's governance module and T83's erase coordinator, and D-T50-4 owes `erasureBody`. They came here by the rulings ADR-324's Context names.

Building the coordinator, the worker found that no C0 session can be authorized for `data.erase`. C0's closed principal-method registry has no `data` namespace (`contracts/src/authority/vocabulary.ts:291–295`; SD-110; REQ-PLAT-505). So `openAuthSession` refuses any ceiling holding `data.erase` (`authority/src/identity.ts:273–279`), `authorize` refuses that action `method_not_found` (`:337–352`), and the coordinator refuses `forbidden` a session whose own ceiling lacks it (`ledger/src/erase.ts:287`). The worker returned TICKET-BLOCKED T94l (`docs/planning/work/BUILD/returns/T94l-blocked-1.md`, SHA256 `a1d899aea4bd957f69d07a505804f8f008dd3530e7bf38be0c38de26a3950c3d`). The coordinator's **worker ruling 1 for T94l** (`docs/planning/work/_coordinator/2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`) gave GO with form (b): the erase half proven under a test-only identity.

## Decision

1. **Governance** (`sdk/src/defaults/engine-governance.ts`, `engineGovernance`) is T71's `createGovernance`, built once in the engine plane over the started store:
   - `keystore`: custody's per-scope provider, `CustodyStart.scoped`, which the engine plane's custody input gains (`Pick<CustodyStart, "keystore" | "retire" | "scoped">`). It destroys through the same port the scope's writer and reads hold, so the port releases its own lease first and the destroy is not blocked `scope_in_use` (ADR-311 decision 4; `keystore.ts:479–500`);
   - `erasureBody`: keystore's `erasureAppliedBody` (D-T50-4's clause), so `ledger.erasure.applied` carries custody's own receipt digest, ratchet and KEK epoch, recorded before custody answers;
   - `stop`: the run host's `held(run)` handle's `cancel("erasure requested", "operator")`, the kernel's cancel. It asks and does not wait, so the quiesce stays `blocked` until the stop is observed. A run this engine does not drive is left to its lease;
   - `release`: ADR-324's one authority's `covers`;
   - **no `authorize`**: its binding is T94m's (D-T84-5), so until then `override` and `restrict` are refused `authority_unavailable`, and `holdRestored` `seam_missing`, appending nothing.
2. **No scope's keys outlive a call.** The exposed module wraps `quiesce`, `erase`, `redact`, `copy` and `exportRuns`. After each, it retires the port of each scope the call opened, a copy's target scope among them, unless a driven run holds it.
   - **One order.** Governance calls and every port retirement in the engine plane (a run's exit, the engine's content read, a release's decrypt) run in one serial order (`serially`). The worker found that a run's exit retired its scope's port after its terminal had committed, closing the port an erase begun at once was using (`keystore_closed`).
3. **The in-store copy grep.** No composition code writes one erasure scope's content into another, so nothing is routed through `copy`; the list is empty.
   - Every capture goes through its own run's writer into the run's scope (`composed-run.ts`, `run-broker.ts`, `run-parts.ts`, `run-decide.ts`; the scoring run's own writer in `eval-scorer.ts`).
   - The eval path seals each case's texts from its fixture into its own scope, `heniochos.evals.tasks` (`eval-path.ts:226–238`). That is original content, not a copy.
   - The engine's request scope, `heniochos.engine.requests`, holds no content.
   - T94k.2's skill deliveries and T94k.1's server identities are run content in the run's own scope.
4. **The erase coordinator** is T83's `createEraseCoordinator` over the store and the wrapped module:
   - **`authorize`**, over the engine's guarded identity, so a closed session is refused `not_authenticated` first (ruling 3 for T94l, point 2). Then:
     - `authorize(session, { method: action, action })`;
     - the session's record must be current in the host identity's records: same id, `active`, same generation, else `forbidden`;
     - the principal must own every scope by the engine's owner index, else `forbidden`.
   - **`compute`**: the run's recorded placements (`sandbox.session.created`), `none` only for a run that placed none. Otherwise the run sandbox's `fence`, kept by the engine from the run's start or resume through a new internal `StartedRun.fence` member, past the run's exit. It stops the recorded placements from the first placement's holder generation, with a 30 s deadline. **A run this engine never drove** has no fence here and answers `unsupported`, so its erase blocks `compute_stop_unobserved` (for REC.2).
   - **`destinations`**: each configured export destination, kind `destination`, with its `erase` adapter, or `unsupported` without one. The coordinator itself reports `recipient_copy` as `out_of_control`. The composed build has **no backup, cache or raw batch** at C0, so none is listed (for REC.2).
5. **At C0 no principal session can erase or change policy.** No session the host's identity opens carries `data.erase` or `data.policy`, so the production binding refuses every erase before any record: `forbidden` for the host's own session, whose ceiling lacks the action, and `not_authenticated` for a copy its client widened.
   - The coordinator's bindings (the phases in order, the unobserved stop, the `none` mutant) are proven under a **test-only identity** in `sdk/test/erasure-support.ts`. It is the host's identity, except that a session it widens with `data.erase` authorizes that action inside the test's own policy, as T94j.1's test-only grants are. It never reaches a production default or an exported value.
   - The `data` namespace is a C1 item against ADR-136's revisit trigger ("T77's engine registry needs a namespace or action that `PRINCIPAL_METHODS` lacks"). The coordinator records it for the operator; it is not taken in round 1.
6. **The export reservation** (REQ-PLAT-528). The `ReleasePort` adapter's `decide` reserves the selection's source scopes, with class `export` and the destination's id as its external destination. It does so under the call's own credential as its session, after the plaintext and bound checks and **before** T70's `decide`. A frozen scope refuses it `scope_frozen` with nothing recorded, and no decision needs revoking. No credential is kept for `open`. The reservation runs under the engine's real guarded identity, since `content.export` is a registered action.
7. **The exposed members** are `LiveCoreComposition.governance()` and `.erasure()` (`live.ts`), each the engine plane's bound instance over the started store. Each is refused `store_unavailable` before the store role starts and `engine_unavailable` before the engine role. Neither has a C0 engine method (`ENGINE_METHODS`); T95's flows call them. No new export type is needed: `Governance` and `EraseCoordinator` are `ledger`'s.
8. **The census reading** (ADR-323). `test/census.ts` is unchanged, and the census passes:
   - no shipped cell gains a component;
   - no `RunEnv` seam is added;
   - no stand-in member is needed in the census world;
   - no registered entry is added.

   Every binding here is made in the engine plane at the engine role's start, and the census drives `startCensusRun` over `startRun` and `buildRun`, never the engine plane. `StartedRun.fence` is an internal member: no `RunEnv` seam and no counted call.

## Consequences

- An erase after a run exits destroys through the scope's port with the real receipt; a main-port mutant is blocked `scope_in_use` while the scope's port holds its lease; with custody lost nothing is destroyed (`sdk/test/engine-governance.test.ts`).
- Under the test-only identity, a composed erase holding a parked run, a live run with compute and an export records each phase in order (`sdk/test/engine-erasure.test.ts`). The parked run is T83's kit form: its header and `ledger.run.parked` on the store, its lease released. A run evicted before any placement and resumed fails closed `enforcement_unavailable` at its first command (T90a), and re-attaching a recorded placement is T94n's.
- T95's erase flow cannot run under a principal session until C1 registers `data.*`.
- **For REC.2:**
  - the production refusal of every erase and policy change at C0;
  - the compute stop of a run not driven here;
  - the destination kinds with no C0 instance (backups, caches, raw batches);
  - the reservation's order before the decision;
  - one serial order of governance calls and port retirements.

## Alternatives considered

- **Fix (a): register a `data` namespace now.** That changes the spec's C0 method rows and moves `contracts`, so the coordinator declined it for round 1 (worker ruling 1, point 1).
- **Fix (c): cut the erase half to T94o.** T94o would meet the same gap; form (b) proves the bindings now.
- **Reserving after T70's decision, revoking it on `scope_frozen`.** The decision record would stay committed, since a revocation is in memory only. Reserving first records nothing for a frozen scope.
- **Waiting on the held run's cancel in `stop`.** The quiesce would never read `blocked`, and a cancel that never settles would hold the governance call.

## Revisit trigger

C1 registers a `data` namespace in the principal-method registry (ADR-136's trigger), so a principal session can erase. Or T94m binds `authorize` and the restore ports. Or T94n re-attaches a recorded placement on a resume, so a run not driven here gets a fence. Or a backup, cache or raw-batch instance joins the composed build.
